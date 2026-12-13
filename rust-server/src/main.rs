mod state;
mod playlist;

use axum::{
    extract::{ws::{Message, WebSocket, WebSocketUpgrade}, State},
    body::Body,
    http::{HeaderMap, HeaderValue, StatusCode},
    response::{IntoResponse, Redirect, Response},
    routing::{get, head, post},
    Json, Router,
};
use serde_json::{json, Value};
use futures_util::StreamExt;
use sha1::{Digest, Sha1};
use tokio::io::AsyncWriteExt;
use chrono::Datelike;
use state::{AppState, StateEvent};
use std::{collections::HashMap, env, io::{Cursor, Read}, net::SocketAddr, path::PathBuf, sync::Arc, time::Duration};
use tokio::sync::{broadcast, Mutex};
use tower_http::{services::ServeDir, trace::TraceLayer};
use tracing::{error, info};

#[derive(Clone)]
struct ServerContext {
    app: AppState,
    events: broadcast::Sender<StateEvent>,
    catalog_refresh_lock: Arc<Mutex<()>>,
    media_download_lock: Arc<Mutex<()>>,
    playlist_staging: Arc<Mutex<HashMap<String, (Vec<Value>, PathBuf)>>>,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(env::var("RUST_LOG").unwrap_or_else(|_| "meetingpanel_server=info,tower_http=info".into()))
        .init();

    let root = PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
    let state_path = PathBuf::from(env::var("MEETINGPANEL_STATE_FILE").unwrap_or_else(|_| root.join("storage/state.json").to_string_lossy().into_owned()));
    let web_dir = PathBuf::from(env::var("MEETINGPANEL_WEB_DIR").unwrap_or_else(|_| root.join("src/web").to_string_lossy().into_owned()));
    let cache_dir = PathBuf::from(env::var("MEETINGPANEL_CACHE_DIR").unwrap_or_else(|_| root.join("cache").to_string_lossy().into_owned()));

    let app_state = AppState::load(state_path).await?;
    let (events, _) = broadcast::channel::<StateEvent>(64);
    let context = ServerContext { app: app_state, events, catalog_refresh_lock: Arc::new(Mutex::new(())), media_download_lock: Arc::new(Mutex::new(())), playlist_staging: Arc::new(Mutex::new(HashMap::new())) };
    let ticker_context = context.clone();
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(std::time::Duration::from_secs(1));
        loop {
            interval.tick().await;
            match ticker_context.app.tick_timer().await {
                Ok(Some(snapshot)) => publish_state(&ticker_context, &snapshot),
                Ok(None) => {},
                Err(error) => tracing::error!(%error, "falha ao atualizar temporizador"),
            }
        }
    });

    let app = Router::new()
        .route("/", get(|| async { Redirect::temporary("/panel.html") }))
        .route("/api/health", get(health).head(head_ok))
        .route("/api/state", get(get_state).head(head_ok).post(post_state))
        .route("/api/video/state", get(get_video_state).head(head_ok))
        .route("/api/video", post(post_video))
        .route("/api/media", post(post_media))
        .route("/api/media/upload", post(post_media_upload))
        .route("/api/video/upload", post(post_video_upload))
        .route("/api/import-playlist", post(post_playlist_path_unsupported))
        .route("/api/import-playlist/upload", post(post_playlist_upload))
        .route("/api/import-playlist/commit", post(post_playlist_commit))
        .route("/api/timer", post(post_timer))
        .route("/api/speaker", post(post_speaker))
        .route("/api/action", post(post_action))
        .route("/api/program", post(post_program))
        .route("/api/settings", post(post_settings))
        .route("/api/notification", post(post_notification))
        .route("/api/preflight", get(preflight))
        .route("/api/languages", get(get_languages))
        .route("/api/sources/status", get(get_sources_status))
        .route("/api/catalog/status", get(get_catalog_status))
        .route("/api/catalog/refresh", post(post_catalog_refresh))
        .route("/api/songs/catalog", get(get_song_catalog).post(post_song_catalog_refresh))
        .route("/api/song-catalog", get(get_legacy_song_catalog))
        .route("/api/meeting-type", post(post_meeting_type))
        .route("/api/refresh", post(post_refresh_not_supported))
        .route("/api/media/download", get(get_media_download_status).post(post_media_download))
        .route("/api/media/library", get(get_media_library).post(post_media_library_rebuild))
        .route("/api/meeting/preview", post(post_meeting_preview))
        .route("/api/ws", get(websocket))
        .nest_service("/cache", ServeDir::new(cache_dir))
        .fallback_service(ServeDir::new(web_dir))
        .layer(TraceLayer::new_for_http())
        .with_state(context.clone());

    let host = env::var("MEETINGPANEL_HOST").unwrap_or_else(|_| "127.0.0.1".into());
    let port: u16 = env::var("MEETINGPANEL_PORT").ok().and_then(|v| v.parse().ok()).unwrap_or(3210);
    let address: SocketAddr = format!("{host}:{port}").parse()?;
    let listener = tokio::net::TcpListener::bind(address).await?;
    // Reconcile the persisted meeting after the listener is ready. This closes
    // the restart gap: a meeting restored from state.json gets its official
    // media library rebuilt and eligible missing videos re-enqueued without
    // requiring the operator to edit a program item or press a refresh button.
    if context.app.snapshot().await.get("meeting").map(Value::is_object).unwrap_or(false) {
        match post_media_library_rebuild(State(context.clone())).await {
            Ok(result) => {
                let queued = result.0.get("downloadQueue").and_then(|v| v.get("fileCount")).and_then(Value::as_u64).unwrap_or(0);
                info!(queued, "Biblioteca de mídia reconciliada na inicialização");
            }
            Err((status, body)) => {
                tracing::warn!(%status, error = %body.0, "Não foi possível reconciliar a biblioteca de mídia na inicialização");
            }
        }
    }
    info!(%address, "Painel OBS Reunião — servidor Rust iniciado");
    axum::serve(listener, app).await?;
    Ok(())
}

async fn health() -> Json<Value> {
    let port = env::var("MEETINGPANEL_PORT").ok().and_then(|v| v.parse::<u16>().ok()).unwrap_or(3210);
    let root=PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
    let app_info=std::fs::read_to_string(root.join("config/app.json")).ok().and_then(|raw|serde_json::from_str::<Value>(&raw).ok()).unwrap_or_else(||json!({}));
    let release_version=app_info.get("version").and_then(Value::as_str).unwrap_or("unknown");
    let api_version=app_info.get("apiVersion").and_then(Value::as_u64).unwrap_or(0);
    let app_id=app_info.get("id").and_then(Value::as_str).unwrap_or("painel-obs-reuniao");
    let app_name=app_info.get("displayName").and_then(Value::as_str).unwrap_or("Painel OBS Reunião");
    Json(json!({
        "ok": true,
        "appId": app_id,
        "appName": app_name,
        "port": port,
        "releaseVersion": release_version,
        "apiVersion": api_version,
        "schemaVersion": 9,
        "backend": "rust",
        "backendVersion": env!("CARGO_PKG_VERSION"),
        "websocket": true,
        "capabilities": {
            "languages": true,
            "sourceFallbacks": true,
            "cacheLayout": "week-language-type",
            "videoEngines": ["native", "plyr"],
            "wolCatalog": true,
            "wolCatalogRefresh": true,
            "songCatalog": true,
            "songCatalogRefresh": true,
            "officialMediaDownload": true,
            "officialMediaLibrary": true,
            "operation": ["search", "nextCue", "timeline", "multiview", "preflight", "touch-gestures"]
        }
    }))
}


async fn head_ok() -> StatusCode { StatusCode::OK }

async fn post_media(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let result=ctx.app.media_action(&incoming).await.map_err(api_error)?;
    if let Some(snapshot)=result.get("state") { publish_state(&ctx,snapshot); }
    Ok(Json(result))
}

async fn post_playlist_path_unsupported() -> (StatusCode, Json<Value>) {
    (StatusCode::BAD_REQUEST, Json(json!({"ok":false,"code":"playlistPathNotAccepted","error":"Envie o arquivo pelo endpoint /api/import-playlist/upload; caminhos locais do computador cliente não são acessíveis ao servidor."})))
}

async fn post_playlist_upload(State(ctx): State<ServerContext>, headers: HeaderMap, body: Body) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let snapshot=ctx.app.snapshot().await;
    if snapshot.pointer("/settings/sourceOptions/allowPlaylist").and_then(Value::as_bool)==Some(false) {
        return Err((StatusCode::FORBIDDEN,Json(json!({"ok":false,"code":"playlistImportDisabled","error":"A importação de playlists está desativada em Configurações > Fontes."}))));
    }
    let raw_name=headers.get("x-filename").and_then(|v|v.to_str().ok()).unwrap_or("playlist.jwlplaylist");
    let filename=percent_decode_filename(raw_name);
    let bytes=axum::body::to_bytes(body,512*1024*1024).await.map_err(|e|api_error(format!("Upload inválido: {e}")))?;
    let cache=PathBuf::from(env::var("MEETINGPANEL_CACHE_DIR").unwrap_or_else(|_|"cache".into()));
    let owned=bytes.to_vec();
    let mut preview=tokio::task::spawn_blocking(move || playlist::inspect_and_stage(owned,&filename,&cache)).await.map_err(|e|api_error(format!("Falha ao analisar playlist: {e}")))?.map_err(api_error)?;
    // Resolve only official JW references; local playlist assets remain untouched.
    let root=PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_|".".into()));
    if let Ok(config)=read_language_config(&root).await {
        let language=selected_language(&snapshot,&config);
        if let Some(profile)=config.pointer(&format!("/profiles/{language}")) {
            let quality=snapshot.pointer("/settings/videoQuality").and_then(Value::as_str).unwrap_or("1080p");
            resolve_playlist_official_items(&mut preview.staged_items,profile,quality).await;
        }
    }
    preview.payload["items"]=Value::Array(preview.staged_items.clone());
    preview.payload["itemCount"]=json!(preview.staged_items.iter().filter(|i|i["available"]==true).count());
    preview.payload["onlineReferencesPending"]=json!(preview.staged_items.iter().any(|i|i["officialReference"].is_object() && i["available"]!=true));
    let token=preview.token.clone();
    ctx.playlist_staging.lock().await.insert(token,(preview.staged_items,preview.staging_dir));
    Ok(Json(preview.payload))
}

async fn resolve_playlist_official_items(items: &mut [Value], profile: &Value, quality: &str) {
    let written=profile.get("writtenLanguage").and_then(Value::as_str).unwrap_or("T");
    let mut languages=vec![written.to_string()];
    if let Some(aliases)=profile.get("mediaLanguageAliases").and_then(Value::as_array) {
        for alias in aliases.iter().filter_map(Value::as_str) { if !languages.iter().any(|v|v==alias) { languages.push(alias.to_string()); } }
    }
    let client=match reqwest::Client::builder().timeout(Duration::from_secs(25)).user_agent("MeetingPanel/1.1 (JW playlist media resolver)")
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            let host=attempt.url().host_str().unwrap_or("");
            if attempt.url().scheme()=="https" && attempt.url().port_or_known_default()==Some(443)
                && (host=="b.jw-cdn.org" || host.ends_with(".jw-cdn.org")) && attempt.previous().len()<4 { attempt.follow() } else { attempt.stop() }
        })).build() { Ok(v)=>v, Err(_)=>return };
    for item in items.iter_mut() {
        let Some(reference)=item.get("officialReference").cloned() else { continue; };
        let key=reference.get("keySymbol").and_then(Value::as_str).unwrap_or("");
        let track=reference.get("track").and_then(Value::as_i64).unwrap_or(0);
        let issue=reference.get("issueTagNumber").and_then(Value::as_i64).unwrap_or(0);
        if (key.is_empty() || track<=0) && reference.get("documentId").and_then(Value::as_str).unwrap_or("").is_empty() { continue; }
        let mut request_url=reqwest::Url::parse("https://b.jw-cdn.org/apis/pub-media/GETPUBMEDIALINKS").unwrap();
        {
            let mut q=request_url.query_pairs_mut();
            q.append_pair("langwritten",written).append_pair("txtCMSLang",written).append_pair("alllangs","0").append_pair("output","json").append_pair("fileformat","MP4");
            if let Some(doc)=reference.get("documentId").and_then(Value::as_str).filter(|v|!v.is_empty()) { q.append_pair("docid",doc); }
            else { q.append_pair("pub",key).append_pair("track",&track.to_string()); }
            if issue>0 { q.append_pair("issue",&issue.to_string()); }
        }
        let response=match client.get(request_url).header(reqwest::header::ACCEPT,"application/json").send().await { Ok(v)=>v, Err(_)=>continue };
        let final_url=response.url().clone();
        let host=final_url.host_str().unwrap_or("");
        if final_url.scheme()!="https" || !(host=="b.jw-cdn.org" || host.ends_with(".jw-cdn.org")) || !response.status().is_success() { continue; }
        if response.content_length().map(|n|n>12*1024*1024).unwrap_or(false) { continue; }
        let bytes=match response.bytes().await { Ok(v) if v.len()<=12*1024*1024=>v, _=>continue };
        let body:Value=match serde_json::from_slice(&bytes) { Ok(v)=>v, Err(_)=>continue };
        let mut candidates:Vec<&Value>=Vec::new();
        for language in &languages {
            if let Some(found)=body.pointer(&format!("/files/{}/MP4",language.replace('~',"~0").replace('/',"~1"))).and_then(Value::as_array) { if !found.is_empty() { candidates=found.iter().collect(); break; } }
        }
        if candidates.is_empty() { continue; }
        let order=["1080p","720p","480p","360p","240p"];
        let start=order.iter().position(|v|*v==quality).unwrap_or(0);
        let selected=order.iter().skip(start).find_map(|q|candidates.iter().find(|v|v.get("label").and_then(Value::as_str)==Some(*q)))
            .or_else(||candidates.iter().find(|v|!v.get("title").and_then(Value::as_str).unwrap_or("").to_lowercase().contains("audiodescri")));
        let Some(selected)=selected else { continue; };
        let raw_video=selected.pointer("/file/url").or_else(||selected.get("url")).and_then(Value::as_str).unwrap_or("");
        let Some(video)=official_absolute_url("https://b.jw-cdn.org/",raw_video) else { continue; };
        let raw_poster=selected.pointer("/trackImage/url").or_else(||selected.pointer("/TrackImage/url")).and_then(Value::as_str).unwrap_or("");
        let official_poster=official_absolute_url("https://b.jw-cdn.org/",raw_poster).unwrap_or_default();
        let local_poster=item.get("poster").and_then(Value::as_str).unwrap_or("").to_string();
        item["url"]=json!(video);
        item["available"]=json!(true);
        item["warning"]=json!("");
        item["sourceUrl"]=json!(final_url.as_str());
        item["canonicalUrl"]=json!(video);
        item["posterSource"]=json!(if !local_poster.is_empty() {"playlist-thumbnail"} else {"official-track-image"});
        if local_poster.is_empty() && !official_poster.is_empty() { item["poster"]=json!(official_poster); }
        if let Some(duration)=selected.get("duration") { item["duration"]=duration.clone(); }
        if let Some(title)=selected.get("title").and_then(Value::as_str).filter(|v|!v.is_empty()) { item["resolvedTitle"]=json!(title); }
        item["resolved"]=json!(true);
    }
}

async fn post_playlist_commit(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let token=incoming.get("token").and_then(Value::as_str).unwrap_or("").to_string();
    let selected=incoming.get("itemIds").and_then(Value::as_array).ok_or_else(||api_error("Informe os IDs selecionados.".to_string()))?.iter().filter_map(Value::as_str).map(str::to_string).collect::<std::collections::HashSet<_>>();
    if selected.is_empty() { return Err(api_error("Selecione ao menos uma mídia disponível.".to_string())); }
    let (items,staging)=ctx.playlist_staging.lock().await.remove(&token).ok_or_else(||api_error("A revisão expirou. Envie a playlist novamente.".to_string()))?;
    let cache=PathBuf::from(env::var("MEETINGPANEL_CACHE_DIR").unwrap_or_else(|_|"cache".into()));
    let target=cache.join("external").join("playlists").join(&token);
    tokio::fs::create_dir_all(&target).await.map_err(|e|api_error(e.to_string()))?;
    let mut saved=0usize;
    for mut item in items.into_iter().filter(|item| selected.contains(item.get("id").and_then(Value::as_str).unwrap_or("")) && item.get("available").and_then(Value::as_bool)==Some(true)) {
        let old_url=item.get("url").and_then(Value::as_str).unwrap_or("").to_string();
        let new_url=if old_url.starts_with("/cache/external/playlist-staging/") {
            let filename=old_url.rsplit('/').next().unwrap_or("");
            if filename.is_empty() || filename.contains("..") { continue; }
            let source=staging.join(filename); let dest=target.join(filename);
            if !tokio::fs::try_exists(&source).await.unwrap_or(false) { continue; }
            tokio::fs::copy(&source,&dest).await.map_err(|e|api_error(e.to_string()))?;
            format!("/cache/external/playlists/{token}/{filename}")
        } else if is_official_media_url(&old_url) { old_url.clone() }
        else { continue; };
        item["url"]=json!(new_url);
        let old_poster=item.get("poster").and_then(Value::as_str).unwrap_or("").to_string();
        if old_poster.starts_with("/cache/external/playlist-staging/") {
            if let Some(poster_name)=old_poster.rsplit('/').next() {
                if !poster_name.contains("..") { let ps=staging.join(poster_name); if tokio::fs::try_exists(&ps).await.unwrap_or(false) { let _=tokio::fs::copy(&ps,target.join(poster_name)).await; item["poster"]=json!(format!("/cache/external/playlists/{token}/{poster_name}")); } }
            }
        } else if item.get("type").and_then(Value::as_str)==Some("image") { item["poster"]=json!(new_url); }
        item["id"]=Value::Null;
        let result=ctx.app.media_action(&json!({"action":"save","source":"playlist","sourceId":item.get("sourceId").cloned().unwrap_or(Value::Null),"title":item.get("title").cloned().unwrap_or(json!("")),"type":item.get("type").cloned().unwrap_or(json!("video")),"url":new_url,"poster":item.get("poster").cloned().unwrap_or(json!("")),"sortOrder":item.get("sortOrder").cloned().unwrap_or(json!(saved))})).await.map_err(api_error)?;
        if let Some(state)=result.get("state") { publish_state(&ctx,state); }
        saved+=1;
    }
    let _=tokio::fs::remove_dir_all(&staging).await;
    if saved==0 { let _=tokio::fs::remove_dir_all(&target).await; return Err(api_error("Nenhum item selecionado pôde ser importado. A revisão foi descartada.".to_string())); }
    let snapshot=ctx.app.snapshot().await;
    Ok(Json(json!({"ok":true,"state":snapshot,"importedCount":saved,"warnings":[],"message":"Itens locais selecionados importados. Referências oficiais não resolvidas permanecem fora do commit."})))
}

async fn post_media_upload(headers: HeaderMap, body: Body) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    save_uploaded_media(headers, body, false).await.map(Json).map_err(api_error)
}
async fn post_video_upload(headers: HeaderMap, body: Body) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    save_uploaded_media(headers, body, true).await.map(Json).map_err(api_error)
}
async fn save_uploaded_media(headers: HeaderMap, body: Body, video_only: bool) -> Result<Value, String> {
    let raw_name=headers.get("x-filename").and_then(|v|v.to_str().ok()).unwrap_or("upload.bin");
    let filename=percent_decode_filename(raw_name);
    let extension=std::path::Path::new(&filename).extension().and_then(|v|v.to_str()).unwrap_or("").to_ascii_lowercase();
    let video_ext=["mp4","m4v","webm","ogv","ogg"];
    let image_ext=["jpg","jpeg","png","webp","gif"];
    if !video_ext.contains(&extension.as_str()) && !( !video_only && image_ext.contains(&extension.as_str())) { return Err("Formato de arquivo não permitido.".into()); }
    let content_length=headers.get(axum::http::header::CONTENT_LENGTH).and_then(|v|v.to_str().ok()).and_then(|v|v.parse::<u64>().ok()).unwrap_or(0);
    if content_length==0 || content_length>2_147_483_648 { return Err("O arquivo deve ter entre 1 byte e 2 GB.".into()); }
    let root=PathBuf::from(env::var("MEETINGPANEL_CACHE_DIR").unwrap_or_else(|_|"cache".into()));
    let folder=root.join("external").join("manual"); tokio::fs::create_dir_all(&folder).await.map_err(|e|format!("Não foi possível criar a pasta de mídia: {e}"))?;
    let name=format!("upload-{}.{}",chrono::Utc::now().timestamp_micros(),extension); let destination=folder.join(&name); let temporary=folder.join(format!(".{name}.part"));
    let mut file=tokio::fs::File::create(&temporary).await.map_err(|e|format!("Não foi possível iniciar o upload: {e}"))?;
    let mut stream=body.into_data_stream(); let mut total=0u64; let mut header=Vec::with_capacity(32); let mut failure=None;
    while let Some(chunk)=stream.next().await {
        match chunk {
            Ok(bytes)=>{ total=total.saturating_add(bytes.len() as u64); if total>2_147_483_648 { failure=Some("O arquivo excede 2 GB.".to_string()); break; } if header.len()<32 { let take=(32-header.len()).min(bytes.len()); header.extend_from_slice(&bytes[..take]); } if let Err(e)=file.write_all(&bytes).await { failure=Some(format!("Falha ao gravar upload: {e}")); break; } },
            Err(e)=>{ failure=Some(format!("Upload interrompido: {e}")); break; }
        }
    }
    let _=file.flush().await; drop(file);
    if let Some(error)=failure { let _=tokio::fs::remove_file(&temporary).await; return Err(error); }
    let kind=if video_ext.contains(&extension.as_str()) { "video" } else { "image" };
    let valid=if kind=="video" { valid_video_signature(&header) } else { image::guess_format(&header).map(|format| matches!(format,image::ImageFormat::Jpeg|image::ImageFormat::Png|image::ImageFormat::WebP|image::ImageFormat::Gif)).unwrap_or(false) };
    if total==0 || !valid { let _=tokio::fs::remove_file(&temporary).await; return Err("O conteúdo enviado não corresponde a um arquivo de mídia válido.".into()); }
    tokio::fs::rename(&temporary,&destination).await.map_err(|e|{let _=std::fs::remove_file(&temporary);format!("Não foi possível concluir o upload: {e}")})?;
    Ok(json!({"ok":true,"url":format!("/cache/external/manual/{name}"),"filename":filename,"size":total,"type":kind}))
}
fn percent_decode_filename(value:&str)->String {
    let bytes=value.as_bytes(); let mut out=Vec::with_capacity(bytes.len()); let mut i=0;
    while i<bytes.len() { if bytes[i]==b'%' && i+2<bytes.len() { if let Ok(hex)=u8::from_str_radix(&value[i+1..i+3],16) { out.push(hex); i+=3; continue; } } out.push(if bytes[i]==b'+' {b' '} else {bytes[i]}); i+=1; }
    String::from_utf8_lossy(&out).chars().filter(|c| !c.is_control() && *c!='/' && *c!='\\').take(180).collect()
}

async fn post_video(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let action = incoming.get("action").and_then(Value::as_str).unwrap_or("");
    let updated = ctx.app.video_action(&incoming).await.map_err(api_error)?;
    // Telemetria é observacional e não incrementa a revisão; comandos persistidos
    // alteram a revisão e são publicados para painel e overlay.
    if !matches!(action, "sync") { publish_state(&ctx, &updated); }
    Ok(Json(updated))
}

async fn get_video_state(State(ctx): State<ServerContext>, headers: HeaderMap) -> Response {
    let snapshot = ctx.app.snapshot().await;
    let revision = snapshot.get("revision").and_then(Value::as_u64).unwrap_or(0);
    let etag = format!("\"video-{revision}\"");
    if headers.get("if-none-match").and_then(|v| v.to_str().ok()).map(|v| v == etag || v == "*").unwrap_or(false) {
        return StatusCode::NOT_MODIFIED.into_response();
    }
    let payload = json!({
        "ok": true, "revision": revision, "video": snapshot.pointer("/overlay/video").cloned().unwrap_or_else(|| json!({})),
        "serverNow": chrono::Utc::now().timestamp_millis(),
        "visible": snapshot.pointer("/overlay/visible").and_then(Value::as_bool).unwrap_or(false),
        "mode": snapshot.pointer("/overlay/mode").and_then(Value::as_str).unwrap_or("cover")
    });
    let mut response = Json(payload).into_response();
    if let Ok(value) = HeaderValue::try_from(etag.as_str()) { response.headers_mut().insert("etag", value); }
    response
}

async fn get_legacy_song_catalog(State(ctx): State<ServerContext>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let mut result = get_song_catalog(State(ctx)).await?;
    if let Some(object) = result.0.as_object_mut() { object.insert("legacyAlias".into(), json!(true)); }
    Ok(result)
}

async fn post_meeting_type(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let mode = incoming.get("mode").and_then(Value::as_str).unwrap_or("");
    if !["auto", "midweek", "weekend"].contains(&mode) {
        return Err((StatusCode::BAD_REQUEST, Json(json!({"ok":false,"code":"invalidMeetingType","error":"Tipo de reunião inválido."}))));
    }
    let updated = ctx.app.settings_action(&json!({"settings":{"meetingMode":mode}})).await.map_err(api_error)?;
    publish_state(&ctx, &updated);
    Ok(Json(json!({"ok":true,"state":updated,"meetingMode":mode,"previewRequired":true,"activated":false,"message":"Preferência salva. A prévia do tipo selecionado ainda precisa ser carregada e validada antes de qualquer ativação."})))
}

async fn post_refresh_not_supported() -> (StatusCode, Json<Value>) {
    (StatusCode::NOT_IMPLEMENTED, Json(json!({"ok":false,"code":"legacyRefreshNotImplemented","error":"A preparação/ativação automática do legado ainda não foi portada. Use /api/meeting/preview para obter uma prévia sem alterar a reunião ativa.","safeAlternative":"/api/meeting/preview","activationAllowed":false})))
}

async fn get_state(State(ctx): State<ServerContext>, headers: HeaderMap) -> Response {
    let snapshot = ctx.app.snapshot().await;
    let revision = snapshot.get("revision").and_then(Value::as_u64).unwrap_or(0);
    let etag = format!("\"state-{revision}\"");
    if headers.get("if-none-match").and_then(|v| v.to_str().ok()).map(|v| v == etag || v == "*").unwrap_or(false) {
        return StatusCode::NOT_MODIFIED.into_response();
    }
    let mut response = Json(snapshot).into_response();
    if let Ok(value) = HeaderValue::try_from(etag.as_str()) { response.headers_mut().insert("etag", value); }
    response
}

async fn post_state(
    State(ctx): State<ServerContext>,
    Json(incoming): Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let updated = ctx.app.update_from_panel(&incoming).await.map_err(|message| {
        (StatusCode::BAD_REQUEST, Json(json!({"ok": false, "code": "invalidState", "error": message})))
    })?;
    publish_state(&ctx, &updated);
    Ok(Json(updated))
}

async fn post_speaker(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let updated = ctx.app.speaker_action(&incoming).await.map_err(api_error)?;
    publish_state(&ctx, &updated);
    Ok(Json(json!({"ok":true,"state":updated})))
}

async fn post_timer(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let updated = ctx.app.timer_action(&incoming).await.map_err(api_error)?;
    publish_state(&ctx, &updated);
    Ok(Json(json!({"ok":true,"state":updated})))
}

async fn post_action(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let action = incoming.get("action").and_then(Value::as_str).unwrap_or("");
    let updated = if ["nextCue", "timelineStart", "timelineReset"].contains(&action) {
        ctx.app.operation_action(&incoming).await
    } else if action.starts_with("timer-") {
        let mut timer_request=incoming.clone();
        timer_request["action"]=json!(action.trim_start_matches("timer-"));
        ctx.app.timer_action(&timer_request).await
    } else if ["speaker-toggle", "toggle-speaker", "speaker-set"].contains(&action) {
        ctx.app.speaker_action(&incoming).await
    } else {
        ctx.app.presentation_action(&incoming).await
    }.map_err(api_error)?;
    publish_state(&ctx, &updated);
    Ok(Json(json!({"ok":true,"state":updated})))
}

async fn post_settings(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let previous_enabled = ctx.app.snapshot().await.pointer("/settings/mediaDownloadEnabled").and_then(Value::as_bool).unwrap_or(true);
    let updated = ctx.app.settings_action(&incoming).await.map_err(api_error)?;
    publish_state(&ctx, &updated);
    // Reativar o download automático reconcilia a biblioteca já carregada,
    // sem exigir edição de parte ou reconstrução manual.
    let enabled = updated.pointer("/settings/mediaDownloadEnabled").and_then(Value::as_bool).unwrap_or(true);
    if enabled && !previous_enabled {
        return post_media_library_rebuild(State(ctx)).await;
    }
    Ok(Json(json!({"ok":true,"state":updated})))
}

async fn post_program(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let updated = ctx.app.program_action(&incoming).await.map_err(api_error)?;
    publish_state(&ctx, &updated);
    // Toda inclusão/edição/exclusão de parte reconstrói a biblioteca e aciona
    // a seleção automática de vídeos, sem exigir uma segunda ação manual.
    post_media_library_rebuild(State(ctx)).await
}

async fn post_notification(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let notification = ctx.app.add_notification(&incoming).await.map_err(api_error)?;
    let state = ctx.app.snapshot().await;
    publish_state(&ctx, &state);
    Ok(Json(json!({"ok":true,"notification":notification})))
}


async fn get_languages(State(ctx): State<ServerContext>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let root = PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
    let config = read_language_config(&root).await?;
    let profiles = config.get("profiles").and_then(Value::as_object).expect("validated profiles");
    let default_language = config.get("defaultLanguage").and_then(Value::as_str).unwrap_or("pt");
    let snapshot = ctx.app.snapshot().await;
    let selected = selected_language(&snapshot, &config);
    let languages: Vec<Value> = profiles.iter().map(|(code, profile)| {
        let name = profile.get("displayName").and_then(Value::as_str).unwrap_or(code);
        let locale = profile.get("interfaceLocale").and_then(Value::as_str).unwrap_or(if code == "en" { "en-US" } else { "pt-BR" });
        let has_workbook = ["meetingWorkbookPaths", "legacyMeetingWorkbookPaths"].iter()
            .any(|key| profile.get(*key).and_then(Value::as_array).map(|items| !items.is_empty()).unwrap_or(false));
        json!({
            "code": code, "name": name, "interfaceLocale": locale,
            "writtenLanguage": profile.get("writtenLanguage").and_then(Value::as_str).unwrap_or(""),
            "locale": locale,
            "catalog": if code == "pt" || code == "en" { "local" } else { "official-content" },
            "status": "available", "workbook": has_workbook,
            "watchtower": profile.pointer("/semantic/watchtowerStudyPatterns")
                .and_then(Value::as_array).map(|items| !items.is_empty()).unwrap_or(false)
        })
    }).collect();
    Ok(Json(json!({"ok": true, "defaultLanguage": default_language, "selectedLanguage": selected, "languages": languages})))
}

async fn get_sources_status(State(ctx): State<ServerContext>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let root = PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
    let config = read_language_config(&root).await?;
    let profiles = config.get("profiles").and_then(Value::as_object).expect("validated profiles");
    let snapshot = ctx.app.snapshot().await;
    let language = selected_language(&snapshot, &config);
    let profile = profiles.get(&language).expect("selected profile exists");
    let options = snapshot.pointer("/settings/sourceOptions");
    let catalog = catalog_status(&root, &language, options);
    let diagnostics = snapshot.get("sourceDiagnostics").and_then(Value::as_array)
        .map(|items| items.iter().skip(items.len().saturating_sub(20)).cloned().collect::<Vec<_>>()).unwrap_or_default();
    let source_profile = json!({
        "code": language,
        "displayName": profile.get("displayName").and_then(Value::as_str).unwrap_or(&language),
        "writtenLanguage": profile.get("writtenLanguage").and_then(Value::as_str).unwrap_or(""),
        "jwPath": profile.get("jwPath").and_then(Value::as_str).unwrap_or(""),
        "wolPath": profile.get("wolPath").and_then(Value::as_str).unwrap_or(""),
        "wolLibrary": profile.get("wolLibrary").and_then(Value::as_str).unwrap_or("")
    });
    Ok(Json(json!({
        "ok": true,
        "resolverVersion": "2026.09.8.2",
        "sourceLanguage": language,
        "sourceProfile": source_profile,
        "jwLibrary": {
            "available": false,
            "enabled": false,
            "mode": options.and_then(|v| v.get("jwLibraryMode")).and_then(Value::as_str).unwrap_or("off"),
            "message": "A integração local com o JW Library ainda não foi portada para o servidor Rust."
        },
        "wolCatalog": catalog,
        "diagnostics": diagnostics
    })))
}

async fn get_catalog_status(State(ctx): State<ServerContext>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let root = PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
    let config = read_language_config(&root).await?;
    let snapshot = ctx.app.snapshot().await;
    let language = selected_language(&snapshot, &config);
    Ok(Json(catalog_status(&root, &language, snapshot.pointer("/settings/sourceOptions"))))
}

async fn post_catalog_refresh(State(ctx): State<ServerContext>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let _refresh_guard = ctx.catalog_refresh_lock.lock().await;
    let root = PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
    let config = read_language_config(&root).await?;
    let snapshot = ctx.app.snapshot().await;
    let language = selected_language(&snapshot, &config);
    let profile = config.get("profiles").and_then(|profiles| profiles.get(&language)).cloned().ok_or_else(|| api_error("Perfil de idioma não encontrado.".into()))?;
    let cache_root = env::var("MEETINGPANEL_CACHE_DIR").map(PathBuf::from).unwrap_or_else(|_| root.join("cache"));
    let path = cache_root.join("shared/wol-catalog").join(format!("{language}.json"));
    let previous = tokio::fs::read_to_string(&path).await.ok()
        .and_then(|raw| serde_json::from_str::<Value>(&raw).ok())
        .filter(|value| value.get("language").and_then(Value::as_str) == Some(language.as_str())
            && value.get("schemaVersion").and_then(Value::as_i64) == Some(1));
    let result = refresh_catalog_language(&language, &profile, previous).await;
    match result {
        Ok(catalog) => {
            if let Some(parent) = path.parent() { tokio::fs::create_dir_all(parent).await.map_err(|e| api_error(format!("Não foi possível criar o cache do catálogo: {e}")))?; }
            let serialized = serde_json::to_vec_pretty(&catalog).map_err(|e| api_error(format!("Falha ao serializar catálogo: {e}")))?;
            let temporary = path.with_extension("json.tmp");
            tokio::fs::write(&temporary, serialized).await.map_err(|e| api_error(format!("Não foi possível gravar catálogo temporário: {e}")))?;
            replace_catalog_file(&temporary, &path).await.map_err(|e| api_error(format!("Não foi possível concluir gravação do catálogo: {e}")))?;
            Ok(Json(json!({"ok":true,"language":language,"catalog":catalog,"status":catalog_status(&root,&language,snapshot.pointer("/settings/sourceOptions"))})))
        }
        Err(message) => Err((StatusCode::BAD_GATEWAY, Json(json!({"ok":false,"code":"catalogRefreshFailed","error":message}))))
    }
}

async fn get_song_catalog(State(ctx): State<ServerContext>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let root = PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
    let config = read_language_config(&root).await?;
    let snapshot = ctx.app.snapshot().await;
    let language = selected_language(&snapshot, &config);
    let path = song_catalog_path(&root, &language);
    let cached = tokio::fs::read_to_string(&path).await.ok().and_then(|raw| serde_json::from_str::<Value>(&raw).ok());
    let valid = cached.as_ref().filter(|value| value.get("language").and_then(Value::as_str) == Some(language.as_str())
        && value.get("songs").and_then(Value::as_array).is_some());
    let age_seconds = tokio::fs::metadata(&path).await.ok().and_then(|m| m.modified().ok())
        .and_then(|time| time.elapsed().ok()).map(|age| age.as_secs() as i64).unwrap_or(-1);
    Ok(Json(json!({"ok":true,"language":language,"available":valid.is_some(),"fresh":age_seconds >= 0 && age_seconds < 6*3600,"ageSeconds":age_seconds,"songs":valid.and_then(|v|v.get("songs")).cloned().unwrap_or_else(||json!([])),"source":"jw-cdn","refreshSupported":true})))
}

async fn post_song_catalog_refresh(State(ctx): State<ServerContext>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let _refresh_guard = ctx.catalog_refresh_lock.lock().await;
    let root = PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
    let config = read_language_config(&root).await?;
    let snapshot = ctx.app.snapshot().await;
    let language = selected_language(&snapshot, &config);
    let profile = config.pointer(&format!("/profiles/{language}")).cloned()
        .ok_or_else(|| api_error("Perfil de idioma não encontrado.".into()))?;
    let path = song_catalog_path(&root, &language);
    let previous = tokio::fs::read_to_string(&path).await.ok().and_then(|raw| serde_json::from_str::<Value>(&raw).ok())
        .filter(|value| value.get("language").and_then(Value::as_str) == Some(language.as_str()))
        .and_then(|value| value.get("songs").and_then(Value::as_array).cloned());
    let quality = snapshot.pointer("/settings/videoQuality").and_then(Value::as_str).unwrap_or("1080p");
    match refresh_song_catalog(&profile, quality).await {
        Ok(songs) if !songs.is_empty() => {
            if let Some(parent) = path.parent() { tokio::fs::create_dir_all(parent).await.map_err(|e| api_error(format!("Não foi possível criar cache de cânticos: {e}")))?; }
            let value = json!({"schemaVersion":1,"language":language,"updatedAt":chrono::Utc::now().to_rfc3339(),"songs":songs});
            let temp = path.with_extension("json.tmp");
            tokio::fs::write(&temp, serde_json::to_vec_pretty(&value).map_err(|e|api_error(e.to_string()))?).await.map_err(|e|api_error(format!("Não foi possível gravar cache de cânticos: {e}")))?;
            replace_catalog_file(&temp, &path).await.map_err(|e|api_error(format!("Não foi possível publicar cache de cânticos: {e}")))?;
            Ok(Json(json!({"ok":true,"language":language,"available":true,"fresh":true,"songs":songs,"count":songs.len(),"source":"jw-cdn"})))
        }
        Ok(_) => {
            if let Some(songs) = previous { if !songs.is_empty() { return Ok(Json(json!({"ok":true,"language":language,"available":true,"fresh":false,"stale":true,"songs":songs,"error":"A fonte oficial não retornou cânticos válidos.","source":"cache"}))); } }
            Err((StatusCode::BAD_GATEWAY, Json(json!({"ok":false,"code":"emptySongCatalog","error":"A fonte oficial não retornou cânticos válidos."}))))
        }
        Err(error) => {
            if let Some(songs) = previous { if !songs.is_empty() { return Ok(Json(json!({"ok":true,"language":language,"available":true,"fresh":false,"stale":true,"songs":songs,"error":error,"source":"cache"}))); } }
            Err((StatusCode::BAD_GATEWAY, Json(json!({"ok":false,"code":"songCatalogRefreshFailed","error":error}))))
        }
    }
}

fn song_catalog_path(root: &PathBuf, language: &str) -> PathBuf {
    let cache_root = env::var("MEETINGPANEL_CACHE_DIR").map(PathBuf::from).unwrap_or_else(|_| root.join("cache"));
    cache_root.join("shared/runtime").join(format!("song-catalog-{}.json", language.to_lowercase()))
}

async fn refresh_song_catalog(profile: &Value, quality: &str) -> Result<Vec<Value>, String> {
    let written = profile.get("writtenLanguage").and_then(Value::as_str).unwrap_or("");
    if written.is_empty() || !written.chars().all(|c| c.is_ascii_alphanumeric()) { return Err("Código de idioma escrito inválido no perfil.".into()); }
    let mut language_codes = vec![written.to_string()];
    for field in ["mediaLanguageAliases", "legacyMediaLanguageAliases"] {
        if let Some(aliases) = profile.get(field).and_then(Value::as_array) {
            for alias in aliases.iter().filter_map(Value::as_str) {
                if !language_codes.iter().any(|v|v==alias) { language_codes.push(alias.to_string()); }
            }
        }
    }
    let client = reqwest::Client::builder().timeout(Duration::from_secs(25))
        .user_agent("MeetingPanel/1.1 (official song catalog resolver)")
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            let host = attempt.url().host_str().unwrap_or("");
            if attempt.url().scheme()=="https" && attempt.url().port_or_known_default()==Some(443)
                && (host=="b.jw-cdn.org" || host.ends_with(".jw-cdn.org")) && attempt.previous().len()<5 { attempt.follow() } else { attempt.stop() }
        })).build().map_err(|e|format!("Não foi possível preparar cliente HTTP: {e}"))?;
    let url = format!("https://b.jw-cdn.org/apis/pub-media/GETPUBMEDIALINKS?langwritten={}&txtCMSLang={}&alllangs=0&output=json&fileformat=MP4&pub=sjjm", written, written);
    let response = client.get(&url).header(reqwest::header::ACCEPT,"application/json").send().await.map_err(|e|e.to_string())?;
    let final_url = response.url();
    if final_url.scheme()!="https" || !(final_url.host_str().unwrap_or("")=="b.jw-cdn.org" || final_url.host_str().unwrap_or("").ends_with(".jw-cdn.org")) { return Err("Redirecionamento para host não autorizado.".into()); }
    if !response.status().is_success() { return Err(format!("HTTP {} ao consultar catálogo de cânticos",response.status())); }
    if response.content_length().map(|n|n>10*1024*1024).unwrap_or(false) { return Err("Resposta do catálogo excede 10 MiB.".into()); }
    let bytes=response.bytes().await.map_err(|e|e.to_string())?;
    if bytes.len()>10*1024*1024 { return Err("Resposta do catálogo excede 10 MiB.".into()); }
    let body:Value=serde_json::from_slice(&bytes).map_err(|e|format!("JSON de mídia inválido: {e}"))?;
    Ok(parse_song_catalog(&body,&language_codes,quality))
}

fn parse_song_catalog(response: &Value, languages: &[String], requested_quality: &str) -> Vec<Value> {
    let files = match response.get("files") { Some(v)=>v, None=>return Vec::new() };
    let mut variants:Vec<&Value>=Vec::new();
    for language in languages {
        if let Some(items)=files.pointer(&format!("/{}/MP4",language.replace('~',"~0").replace('/',"~1"))).and_then(Value::as_array) {
            if !items.is_empty() { variants=items.iter().collect(); break; }
        }
    }
    let mut tracks:std::collections::BTreeMap<u64,Vec<&Value>>=std::collections::BTreeMap::new();
    for item in variants {
        let track=item.get("track").and_then(Value::as_u64).unwrap_or(0);
        if (1..=999).contains(&track) { tracks.entry(track).or_default().push(item); }
    }
    let quality=["1080p","720p","480p","360p","240p"];
    let start=quality.iter().position(|q|*q==requested_quality).unwrap_or(0);
    let mut entries=Vec::new();
    for (number,candidates) in tracks {
        let selected=quality.iter().skip(start).find_map(|q|candidates.iter().find(|v|v.get("label").and_then(Value::as_str)==Some(*q)))
            .or_else(||candidates.iter().find(|v|!v.get("title").and_then(Value::as_str).unwrap_or("").to_lowercase().contains("audiodescri")));
        let Some(item)=selected else {continue};
        let title=item.get("title").and_then(Value::as_str).unwrap_or("");
        let numbered=regex::Regex::new(&format!(r"^\s*{}\s*[.\-:)]",number)).unwrap().is_match(title);
        let duration=item.get("duration").and_then(Value::as_f64).unwrap_or(0.0).max(0.0);
        let video_url = item.pointer("/file/url").or_else(|| item.get("url")).and_then(Value::as_str)
            .and_then(|raw| official_absolute_url("https://b.jw-cdn.org/", raw)).unwrap_or_default();
        let poster_url = item.pointer("/trackImage/url").or_else(|| item.pointer("/trackImage/Url"))
            .or_else(|| item.pointer("/TrackImage/url")).and_then(Value::as_str)
            .and_then(|raw| official_absolute_url("https://b.jw-cdn.org/", raw)).unwrap_or_default();
        entries.push((number,title.to_string(),numbered,duration,video_url,poster_url));
    }
    if entries.is_empty(){return Vec::new();}
    let strict=entries.iter().filter(|e|e.2).count()*2>=entries.len();
    let mut contiguous=0u64;
    for entry in &entries { if entry.0==contiguous+1 {contiguous=entry.0;} else {break;} }
    entries.into_iter().filter(|e|if strict{e.2}else{e.0<=contiguous})
        .map(|(number,title,_,duration,video_url,poster_url)|json!({"number":number,"track":number,"title":if title.is_empty(){format!("Cântico {number}")}else{title},"duration":duration,"videoUrl":video_url,"videoPoster":poster_url,"posterSource":"official-track-image","resolved":!video_url.is_empty()})).collect()
}

async fn post_meeting_preview(State(ctx): State<ServerContext>, Json(incoming): Json<Value>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let root = PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
    let config = read_language_config(&root).await?;
    let snapshot = ctx.app.snapshot().await;
    let language = selected_language(&snapshot, &config);
    let profile = config.pointer(&format!("/profiles/{language}")).cloned()
        .ok_or_else(|| api_error("Perfil de idioma não encontrado.".into()))?;
    let today = chrono::Utc::now().date_naive();
    let default_week = today.iso_week();
    let year = incoming.get("year").and_then(Value::as_i64).unwrap_or(default_week.year() as i64);
    let week = incoming.get("week").and_then(Value::as_i64).unwrap_or(default_week.week() as i64);
    let meeting_type = incoming.get("type").and_then(Value::as_str).unwrap_or("midweek");
    let force = incoming.get("force").and_then(Value::as_bool).unwrap_or(false);
    if !valid_iso_week(year, week) {
        return Err(api_error("Ano ou semana ISO inválidos para o calendário solicitado.".into()));
    }
    if meeting_type != "midweek" && meeting_type != "weekend" {
        return Err((StatusCode::BAD_REQUEST, Json(json!({"ok":false,"code":"invalidMeetingType","error":"Tipo de reunião inválido.","supportedTypes":["midweek","weekend"]}))));
    }
    let cache_root = env::var("MEETINGPANEL_CACHE_DIR").map(PathBuf::from)
        .unwrap_or_else(|_| root.join("cache"));
    let cache_path = meeting_preview_cache_path(&cache_root, year as i32, week as u32, &language, meeting_type);
    let cached = read_meeting_preview_cache(&cache_path, year as i32, week as u32, &language, meeting_type).await;
    if !force {
        if let Some(mut response) = cached.clone() {
            let opening_selection_current = meeting_type != "weekend" || weekend_opening_song_cache_matches(&response, snapshot.pointer("/settings").unwrap_or(&Value::Null), year as i32, week as u32, if profile.get("jwPath").and_then(Value::as_str) == Some("pt") { "pt" } else { "en" });
            if meeting_preview_cache_is_fresh(&response) && opening_selection_current {
                response["cache"] = json!({"hit":true,"stale":false,"path":cache_path.to_string_lossy()});
                return Ok(Json(response));
            }
        }
    }
    let meeting_result = if meeting_type == "weekend" {
        resolve_weekend_meeting_preview(year as i32, week as u32, &profile, snapshot.pointer("/settings").unwrap_or(&Value::Null), &cache_root).await
    } else {
        resolve_weekly_meeting_preview(year as i32, week as u32, &profile, &cache_root).await
    };
    match meeting_result {
        Ok(meeting) => {
            let limitations = if meeting_type == "weekend" {
                json!(["O parser de fim de semana ainda não demonstrou paridade completa com Get-WeekendMeeting; tema/orador do discurso dependem de metadados explícitos e podem permanecer ausentes.","A resolução de cânticos, posters e capas depende da disponibilidade dos catálogos e das APIs oficiais; URLs resolvidas não equivalem a teste real de reprodução.","A identificação da edição de A Sentinela e a extração da capa precisam ser verificadas com capturas reais da mesma semana e idioma.","A prévia permanece não ativável até passar por comparação real com o PowerShell e validação em execução."])
            } else {
                json!(["A extração de partes, referências de estudo, imagens e referências de vídeo ainda precisa ser comparada com capturas reais do parser PowerShell.","A resolução de mídia oficial depende de catálogo/API disponível; não há garantia de reprodução sem teste real no ambiente OBS.","A validação documental completa do catálogo WOL e o fluxo de ativação ainda não foram liberados."])
            };
            let response = json!({"ok":true,"language":language,"year":year,"week":week,"type":meeting_type,"complete":false,"canActivate":false,"limitations":limitations,"cache":{"hit":false,"stale":false},"meeting":meeting});
            write_meeting_preview_cache(&cache_path, &response).await.map_err(|error| {
                tracing::warn!(%error, "Não foi possível persistir o cache da prévia semanal");
            }).ok();
            Ok(Json(response))
        }
        Err(message) => {
            if let Some(mut response) = cached {
                response["cache"] = json!({"hit":true,"stale":true,"path":cache_path.to_string_lossy(),"refreshError":message});
                response["warning"] = json!("A fonte oficial não respondeu; foi preservada a última prévia em cache. Ela continua incompleta e não pode substituir a reunião ativa.");
                return Ok(Json(response));
            }
            Err((StatusCode::BAD_GATEWAY, Json(json!({"ok":false,"code":"meetingResolveFailed","error":message,"cacheAvailable":false}))))
        }
    }
}

fn valid_iso_week(year: i64, week: i64) -> bool {
    (2000..=2100).contains(&year) && (1..=53).contains(&week)
        && chrono::NaiveDate::from_isoywd_opt(year as i32, week as u32, chrono::Weekday::Mon).is_some()
}

fn normalize_week_label(value: &str) -> String {
    value.to_lowercase()
        .replace('á', "a").replace('à', "a").replace('â', "a").replace('ã', "a")
        .replace('é', "e").replace('ê', "e").replace('í', "i")
        .replace('ó', "o").replace('ô', "o").replace('õ', "o")
        .replace('ú', "u").replace('ç', "c")
}

fn date_range_matches_iso_week(label: &str, year: i64, week: i64, profile: &Value) -> bool {
    let Some(monday) = chrono::NaiveDate::from_isoywd_opt(year as i32, week as u32, chrono::Weekday::Mon) else { return false; };
    let sunday = monday + chrono::Duration::days(6);
    let normalized = normalize_week_label(&html_to_plain_text(label));
    let number_re = regex::Regex::new(r"\d+").unwrap();
    let numbers = number_re.find_iter(&normalized).filter_map(|m|m.as_str().parse::<u32>().ok()).filter(|day| *day <= 31).collect::<Vec<_>>();
    if numbers.len() < 2 || numbers[0] != monday.day() || numbers[1] != sunday.day() { return false; }
    let Some(months) = profile.get("monthNames").and_then(Value::as_object) else { return false; };
    let found_months = months.keys().filter(|name| normalized.contains(&normalize_week_label(name)))
        .map(|name| months.get(name).and_then(Value::as_u64).unwrap_or(0) as u32)
        .filter(|month| *month > 0).collect::<Vec<_>>();
    let expected = if monday.month() == sunday.month() { vec![monday.month()] } else { vec![monday.month(), sunday.month()] };
    expected.iter().all(|month| found_months.contains(month))
}

fn meeting_preview_cache_path(cache_root: &PathBuf, year: i32, week: u32, language: &str, meeting_type: &str) -> PathBuf {
    let safe_language: String = language.to_ascii_lowercase().chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-').collect();
    let safe_type = if meeting_type == "weekend" { "weekend" } else { "midweek" };
    cache_root.join("weeks").join(format!("week-{year}-{week:02}"))
        .join(if safe_language.is_empty() { "unknown" } else { &safe_language })
        .join(safe_type).join("preview.json")
}

fn preview_cache_identity_valid(envelope: &Value, year: i32, week: u32, language: &str, meeting_type: &str) -> bool {
    envelope.get("year").and_then(Value::as_i64) == Some(year as i64)
        && envelope.get("week").and_then(Value::as_u64) == Some(week as u64)
        && envelope.get("language").and_then(Value::as_str) == Some(language)
        && envelope.get("type").and_then(Value::as_str) == Some(meeting_type)
}

fn meeting_preview_cache_is_fresh(response: &Value) -> bool {
    let fetched_at = response.pointer("/meeting/fetchedAt").and_then(Value::as_str).unwrap_or("");
    let Ok(parsed) = chrono::DateTime::parse_from_rfc3339(fetched_at) else { return false; };
    let age = chrono::Utc::now().signed_duration_since(parsed.with_timezone(&chrono::Utc));
    age.num_seconds() >= 0 && age.num_hours() < 6
}

async fn read_meeting_preview_cache(path: &PathBuf, year: i32, week: u32, language: &str, meeting_type: &str) -> Option<Value> {
    let raw = tokio::fs::read(path).await.ok()?;
    if raw.len() > 8 * 1024 * 1024 { return None; }
    let envelope: Value = serde_json::from_slice(&raw).ok()?;
    if !preview_cache_identity_valid(&envelope, year, week, language, meeting_type) { return None; }
    let response = envelope.get("response")?.clone();
    if response.get("complete").and_then(Value::as_bool) != Some(false)
        || response.get("canActivate").and_then(Value::as_bool) != Some(false) { return None; }
    Some(response)
}

async fn write_meeting_preview_cache(path: &PathBuf, response: &Value) -> std::io::Result<()> {
    if let Some(parent) = path.parent() { tokio::fs::create_dir_all(parent).await?; }
    let year = response.get("year").and_then(Value::as_i64).unwrap_or_default();
    let week = response.get("week").and_then(Value::as_u64).unwrap_or_default();
    let language = response.get("language").and_then(Value::as_str).unwrap_or("");
    let meeting_type = response.get("type").and_then(Value::as_str).unwrap_or("midweek");
    let envelope = json!({"schemaVersion":1,"year":year,"week":week,"language":language,"type":meeting_type,"savedAt":chrono::Utc::now().to_rfc3339(),"response":response});
    let bytes = serde_json::to_vec_pretty(&envelope)
        .map_err(|error| std::io::Error::new(std::io::ErrorKind::Other, error))?;
    let temporary = path.with_extension("json.tmp");
    tokio::fs::write(&temporary, bytes).await?;
    replace_catalog_file(&temporary, path).await
}

fn parse_weekly_study_details(html: &str, source_url: &str) -> Value {
    let input_re = regex::Regex::new(r"(?is)<input\b[^>]*>").unwrap();
    let mut document_description = String::new();
    let mut chapter = String::new();
    let mut input_doc_id = String::new();
    for item in input_re.find_iter(html) {
        let tag = item.as_str();
        let id = html_attribute(tag, &["id"]).unwrap_or_default();
        let value = html_attribute(tag, &["value"]).unwrap_or_default();
        match id.as_str() {
            "documentDescription" => document_description = value,
            "chapNo" => chapter = value,
            "docId" => input_doc_id = value,
            _ => {}
        }
    }
    if chapter == "-1" { chapter.clear(); }
    let card_book_re = regex::Regex::new(r#"(?is)<div\b[^>]*class=["'][^"']*\bcardLine2\b[^"']*["'][^>]*>(?P<v>.*?)</div>"#).unwrap();
    let card_book = card_book_re.captures(html).and_then(|c|c.name("v")).map(|m|html_to_plain_text(m.as_str())).unwrap_or_default();
    let meta_re = regex::Regex::new(r#"(?is)<meta\b[^>]*(?:name|property)=["'](?:description|og:description)["'][^>]*content=["'](?P<v>[^"']+)"#).unwrap();
    let meta_book = meta_re.captures(html).and_then(|c|c.name("v")).map(|m|html_to_plain_text(m.as_str())).unwrap_or_default();
    let book = if !document_description.trim().is_empty() { html_to_plain_text(&document_description) } else if !card_book.is_empty() { card_book } else { meta_book };
    let doc_re = regex::Regex::new(r#"(?i)/d/[^/]+/[^/]+/(?P<id>\d+)(?:#p\d+|[?#]|["'])"#).unwrap();
    let class_doc_re = regex::Regex::new(r"(?i)\bdocId-(?P<id>\d+)\b").unwrap();
    let document_id = doc_re.captures(html).and_then(|c|c.name("id")).map(|m|m.as_str().to_string())
        .or_else(||class_doc_re.captures(html).and_then(|c|c.name("id")).map(|m|m.as_str().to_string()))
        .or_else(||if input_doc_id.chars().all(|c|c.is_ascii_digit()) && !input_doc_id.is_empty() {Some(input_doc_id)} else {None});
    let context_re = regex::Regex::new(r#"(?is)<(?:p|div|span|h2)\b[^>]*class=["'][^"']*\bcontextTtl\b[^"']*["'][^>]*>(?P<v>.*?)</(?:p|div|span|h2)>"#).unwrap();
    let context = context_re.captures(html).and_then(|c|c.name("v")).map(|m|html_to_plain_text(m.as_str())).unwrap_or_default();
    let h1_re = regex::Regex::new(r"(?is)<h1\b[^>]*>(?P<v>.*?)</h1>").unwrap();
    let mut title = h1_re.captures(html).and_then(|c|c.name("v")).map(|m|html_to_plain_text(m.as_str())).unwrap_or_default();
    let mut chapter = chapter;
    if chapter.is_empty() && regex::Regex::new(r"(?i)^Seção\s+\d+").unwrap().is_match(&title) { chapter = title.clone(); title.clear(); }
    let mut subject = regex::Regex::new(r"^\s*(?:\d+\s*)+").unwrap().replace(&context, "").trim().to_string();
    if !chapter.is_empty() && subject.eq_ignore_ascii_case(&format!("capítulo {chapter}")) { chapter = subject.clone(); subject.clear(); }
    if !chapter.is_empty() && !subject.is_empty() && subject != chapter {
        let suffix = regex::Regex::new(&format!(r"(?i)\s+{}$", regex::escape(&chapter))).unwrap();
        subject = suffix.replace(&subject, "").to_string();
        let prefix = regex::Regex::new(&format!(r"(?i)^{}\s+", regex::escape(&chapter))).unwrap();
        subject = prefix.replace(&subject, "").to_string();
    }
    let mut chapter_image = String::new();
    let figure_re = regex::Regex::new(r"(?is)<figure\b(?P<attrs>[^>]*)>(?P<inner>.*?)</figure>").unwrap();
    let image_re = regex::Regex::new(r"(?is)<img\b[^>]*>").unwrap();
    for figure in figure_re.captures_iter(html) {
        let attrs = figure.name("attrs").map(|m|m.as_str()).unwrap_or("");
        let inner = figure.name("inner").map(|m|m.as_str()).unwrap_or("");
        let signature = format!("{attrs} {}", &inner[..inner.len().min(200)]).to_ascii_lowercase();
        if ["flipbook", "gallery", "flip-page", "suppresszoom", "pm-flipbook"].iter().any(|v|signature.contains(v)) { continue; }
        for img in image_re.find_iter(inner) {
            let tag = img.as_str();
            let raw = html_attribute(tag, &["data-img-large-src", "data-img-src", "src"]).unwrap_or_default();
            let lower = raw.to_ascii_lowercase();
            if lower.contains("/wol/mp/") && !["spacer", "pixel", "sprite", "logo", "icon", "thumbnail", "wp16", "/2016/"].iter().any(|v|lower.contains(v)) {
                chapter_image = official_absolute_url(source_url, &raw).unwrap_or_default();
                if !chapter_image.is_empty() { break; }
            }
        }
        if !chapter_image.is_empty() { break; }
    }
    if chapter_image.is_empty() {
        for img in image_re.find_iter(html) {
            let tag = img.as_str();
            let raw = html_attribute(tag, &["data-img-large-src", "data-img-src", "src"]).unwrap_or_default();
            let lower = raw.to_ascii_lowercase();
            if lower.contains("/wol/mp/") && !["spacer", "pixel", "sprite", "logo", "icon", "thumbnail", "wp16", "/2016/", "flipbook", "flip-page", "suppresszoom"].iter().any(|v|lower.contains(v)) {
                chapter_image = official_absolute_url(source_url, &raw).unwrap_or_default();
                if !chapter_image.is_empty() { break; }
            }
        }
    }
    let resolved = !book.is_empty() || document_id.is_some() || !chapter.is_empty() || !title.is_empty() || !subject.is_empty();
    json!({"book":book,"chapter":chapter,"subject":subject,"title":title,"sourceUrl":source_url,"documentId":document_id,"chapterImageUrl":chapter_image,"imagePath":"","images":[],"media":[],"resolved":resolved,"imageValidated":false})
}

fn normalized_catalog_text(value: &str) -> String {
    value.chars().filter(|c| c.is_alphanumeric()).flat_map(char::to_lowercase).collect()
}

fn resolve_weekly_publication(listing_html: &str, year: i32, week: u32, profile: &Value) -> Value {
    let paths = ["meetingWorkbookPaths", "legacyMeetingWorkbookPaths"]
        .iter().filter_map(|key| profile.get(*key).and_then(Value::as_array))
        .flatten().filter_map(Value::as_str).collect::<Vec<_>>();
    let href_re = regex::Regex::new(r#"(?is)href\s*=\s*[\"'](?P<url>[^\"']+)[\"']"#).unwrap();
    let mut selected_year = year;
    let mut month_name = String::new();
    for capture in href_re.captures_iter(listing_html) {
        let href = html_escape::decode_html_entities(capture.name("url").map(|m|m.as_str()).unwrap_or("")).to_string();
        if !paths.iter().any(|path| href.to_lowercase().contains(&path.to_lowercase())) { continue; }
        if let Some(year_match) = regex::Regex::new(r"20\d{2}").unwrap().find(&href) {
            selected_year = href[year_match.start()..year_match.end()].parse().unwrap_or(year);
        }
        if let Some(months) = profile.get("monthNames").and_then(Value::as_object) {
            for (name, _) in months {
                if regex::Regex::new(&format!(r"(?i)(?:^|[-/]){}(?:[-/]|$)", regex::escape(name))).unwrap().is_match(&href) {
                    month_name = name.clone(); break;
                }
            }
        }
        if !month_name.is_empty() { break; }
    }
    let midpoint = chrono::NaiveDate::from_isoywd_opt(year, week, chrono::Weekday::Thu)
        .unwrap_or_else(|| chrono::NaiveDate::from_ymd_opt(year, 1, 1).unwrap());
    let mut month_number = if month_name.is_empty() {
        selected_year = midpoint.year(); midpoint.month()
    } else {
        profile.pointer(&format!("/monthNames/{}", month_name)).and_then(Value::as_u64).unwrap_or(midpoint.month() as u64) as u32
    };
    if month_number > 1 && profile.pointer(&format!("/periodPairs/{}", month_number)).is_none()
        && profile.pointer(&format!("/periodPairs/{}", month_number - 1)).is_some() {
        month_number -= 1;
        if let Some((name, _)) = profile.get("monthNames").and_then(Value::as_object).and_then(|months| months.iter().find(|(_, value)| value.as_u64() == Some(month_number as u64))) {
            month_name = name.clone();
        }
    }
    // Prefer the display spelling (e.g. "março") over transliteration aliases ("marco").
    if let Some(canonical) = profile.get("monthNames").and_then(Value::as_object).and_then(|months| {
        months.iter().filter(|(_, value)| value.as_u64() == Some(month_number as u64))
            .map(|(name, _)| name).find(|name| !name.is_ascii()).or_else(|| months.iter().find(|(_, value)| value.as_u64() == Some(month_number as u64)).map(|(name, _)| name))
    }) { month_name = canonical.clone(); }
    let issue = format!("{selected_year}{month_number:02}");
    let period = profile.pointer(&format!("/periodPairs/{}", month_number)).and_then(Value::as_str)
        .map(|value| format!("{value} {selected_year}"))
        .unwrap_or_else(|| format!("{month_name} {selected_year}").trim().to_string());
    let title = profile.pointer("/labels/workbookTitle").and_then(Value::as_str).unwrap_or("Meeting Workbook");
    let language = profile.get("writtenLanguage").and_then(Value::as_str).unwrap_or("");
    json!({"symbol":format!("mwb{:02} {}", selected_year % 100, month_name),"issue":issue,"period":period,"title":title,"coverPath":"","coverResolved":false,"theme":null,"sourceUrl":format!("https://www.jw.org/{}/{}", profile.get("jwPath").and_then(Value::as_str).unwrap_or(""), paths.first().copied().unwrap_or("")),"writtenLanguage":language,"metadataResolved":!month_name.is_empty()})
}

fn enrich_weekly_with_wol_catalog(program: &mut [Value], catalog: &Value) -> usize {
    let publications = catalog.get("publications").and_then(Value::as_array).cloned().unwrap_or_default();
    let mut enriched = 0usize;
    for part in program {
        let study = match part.get_mut("study") { Some(value) if value.is_object() => value, _ => continue };
        let book = study.get("book").and_then(Value::as_str).unwrap_or("");
        if book.trim().is_empty() { continue; }
        let normalized = normalized_catalog_text(book);
        // Preferência documental: um ID de documento exato é evidência mais
        // forte do que uma semelhança de título. O fallback textual agora exige
        // igualdade normalizada (não prefixo), evitando associar livros com
        // nomes parecidos por acidente.
        let part_document_id = study.get("documentId").and_then(Value::as_str).unwrap_or("");
        let exact_document = if part_document_id.is_empty() { None } else {
            publications.iter().find(|entry| entry.get("documentId").and_then(Value::as_str) == Some(part_document_id))
        };
        let title_match = publications.iter().find(|entry| {
            ["shortTitle", "fullTitle", "mnemonic"].iter().filter_map(|key| entry.get(*key).and_then(Value::as_str))
                .any(|candidate| {
                    let candidate = normalized_catalog_text(candidate);
                    normalized.len() >= 4 && !candidate.is_empty() && candidate == normalized
                })
        });
        let matched = exact_document.or(title_match);
        if let Some(entry) = matched {
            let confidence = if exact_document.is_some() { "document-id-exact" } else { "title-exact" };
            let reference = json!({"language":catalog.get("language").cloned().unwrap_or(Value::Null),"publicationId":entry.get("publicationId").cloned().unwrap_or(Value::Null),"mnemonic":entry.get("mnemonic").cloned().unwrap_or(Value::Null),"normalizedMnemonic":entry.get("normalizedMnemonic").cloned().unwrap_or(Value::Null),"mediaPubCode":entry.get("mediaPubCode").cloned().unwrap_or(Value::Null),"documentId":entry.get("documentId").cloned().unwrap_or(Value::Null),"shortTitle":entry.get("shortTitle").cloned().unwrap_or(Value::Null),"fullTitle":entry.get("fullTitle").cloned().unwrap_or(Value::Null),"source":"wol-catalog","sourceUrl":entry.get("sourceUrl").cloned().unwrap_or(Value::Null),"recognized":true,"confidence":confidence});
            study["catalogReference"] = reference.clone();
            if let Some(object) = part.as_object_mut() { object.insert("catalogReference".into(), reference); }
            enriched += 1;
        }
    }
    enriched
}

fn find_weekend_article(html: &str, wol_path: &str, library: &str) -> Option<String> {
    let prefix = regex::escape(&format!("/{wol_path}/d/{library}/"));
    let links = regex::Regex::new(&format!(r#"(?is)<a\b[^>]*href=[\"'](?P<href>{prefix}\d+)[\"'][^>]*>(?P<body>.*?)</a>"#)).ok()?;
    let headings = ["watchtower study", "watchtower", "estudo de a sentinela", "a sentinela", "étude de la tour de garde", "estudio de la atalaya", "atalaya"];
    for caps in links.captures_iter(html) {
        let body = html_to_plain_text(caps.name("body")?.as_str()).to_lowercase();
        if headings.iter().any(|term| body.contains(term)) {
            return caps.name("href").map(|m| m.as_str().to_string());
        }
    }
    // Alguns templates colocam o título no cabeçalho anterior ao link. Examine
    // apenas uma janela curta em torno de links WOL da biblioteca solicitada.
    let href_re = regex::Regex::new(&format!(r#"(?is)href=[\"'](?P<href>{prefix}\d+)[\"']"#)).ok()?;
    for caps in href_re.captures_iter(html) {
        let m = caps.get(0)?;
        let start = m.start().saturating_sub(700);
        let end = (m.end() + 300).min(html.len());
        let context = html_to_plain_text(html.get(start..end).unwrap_or("")).to_lowercase();
        if headings.iter().any(|term| context.contains(term)) {
            return caps.name("href").map(|v| v.as_str().to_string());
        }
    }
    None
}

fn parse_weekend_article_preview(html: &str, year: i32, week: u32, profile: &Value, source_url: &str) -> Option<Value> {
    let h1 = regex::Regex::new(r"(?is)<h1\b[^>]*>(.*?)</h1>").ok()?;
    let title = h1.captures(html).and_then(|c| c.get(1)).map(|m| html_to_plain_text(m.as_str())).unwrap_or_default();
    if title.trim().is_empty() { return None; }
    let article_re = regex::Regex::new(r"(?is)<article\b[^>]*>(.*?)</article>").ok()?;
    let article = article_re.captures(html).and_then(|c| c.get(1)).map(|m|m.as_str()).unwrap_or(html);
    let plain = html_to_plain_text(article);
    let paragraphs = regex::Regex::new(r"(?is)<p\b[^>]*>(.*?)</p>").ok()?;
    let paras = paragraphs.captures_iter(article).filter_map(|c|c.get(1)).map(|m|html_to_plain_text(m.as_str())).collect::<Vec<_>>();
    let objective_label = profile.pointer("/labels/objective").and_then(Value::as_str).unwrap_or("OBJECTIVE");
    let objective = paras.iter().position(|p| p.eq_ignore_ascii_case(objective_label)).and_then(|i|paras.get(i+1)).cloned().unwrap_or_default();
    let scripture = paras.iter().find(|p| p.starts_with('“') || p.starts_with('"')).cloned().unwrap_or_default();
    let (media, images, image_path, video_url, video_poster, _) = extract_weekly_part_media(article, source_url, "watchtower");
    let watchtower_media = media.iter().map(|item| {
        let mut value=item.clone();
        if value.get("type").and_then(Value::as_str)==Some("image") { value["role"]=json!("watchtower-article"); }
        value
    }).collect::<Vec<_>>();
    let watchtower_images = images.iter().map(|item| {
        let mut value=item.clone(); value["role"]=json!("watchtower-article"); value
    }).collect::<Vec<_>>();
    let song_re = regex::Regex::new(r"(?i)(?:song|c[aâ]ntico|cantique|c[aá]ntico)\s*(?:n[ºo.]?\s*)?(\d{1,3})").ok()?;
    let mut songs=Vec::new();
    for (index,caps) in song_re.captures_iter(&plain).enumerate() {
        if let Some(number)=caps.get(1).and_then(|m|m.as_str().parse::<u32>().ok()) {
            songs.push(json!({"number":number,"occurrence":index+1,"title":format!("{} {number}",profile.pointer("/labels/song").and_then(Value::as_str).unwrap_or("Cântico")),"duration":0,"videoUrl":"","videoPoster":"","sourceUrl":source_url,"resolved":false}));
        }
    }
    let date = chrono::NaiveDate::from_isoywd_opt(year,week,chrono::Weekday::Mon)?;
    let end = date + chrono::Duration::days(6);
    let english = profile.get("writtenLanguage").and_then(Value::as_str).map(|v|v.eq_ignore_ascii_case("E")).unwrap_or(false);
    let month = |m:u32| -> &'static str {
        let pt=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
        let en=["January","February","March","April","May","June","July","August","September","October","November","December"];
        if english { en.get((m-1) as usize).copied().unwrap_or("") } else { pt.get((m-1) as usize).copied().unwrap_or("") }
    };
    let date_range = if english {
        format!("{} {}–{} {}, {}",month(date.month()),date.day(),end.day(),month(end.month()),end.year())
    } else {
        format!("{} de {} a {} de {} de {}",date.day(),month(date.month()),end.day(),month(end.month()),end.year())
    };
    let prefix=format!("weekend-{year}-{week}");
    let public_talk_label=profile.pointer("/labels/publicTalk").and_then(Value::as_str).unwrap_or("DISCURSO PÚBLICO");
    let study_label=profile.pointer("/labels/watchtowerStudy").and_then(Value::as_str).unwrap_or("ESTUDO DE A SENTINELA");
    let program=json!([
        {"id":format!("{prefix}-talk"),"number":1,"section":public_talk_label,"sectionKey":"neutral","title":public_talk_label,"duration":"30 min","detail":"","imagePath":"","study":null},
        {"id":format!("{prefix}-study"),"number":2,"section":study_label,"sectionKey":"neutral","title":title,"duration":"60 min","detail":objective,"imagePath":image_path,"study":{"book":profile.pointer("/labels/watchtowerName").and_then(Value::as_str).unwrap_or("A Sentinela"),"chapter":"","subject":"","title":title,"sourceUrl":source_url,"documentId":regex::Regex::new(r"/d/[^/]+/[^/]+/(\d+)").ok().and_then(|r|r.captures(source_url)).and_then(|c|c.get(1)).map(|m|m.as_str().to_string()),"imagePath":image_path,"images":watchtower_images,"media":watchtower_media},"images":watchtower_images,"media":watchtower_media,"resourceUrl":source_url,"resourceTitle":title}
    ]);
    Some(json!({"year":year,"week":week,"type":"weekend","dateRange":date_range,"bibleReading":scripture,"sourceUrl":source_url,"program":program,"songs":songs,"openingSong":null,"openingCommentsSeconds":0,"publication":{"symbol":"w","period":study_label,"issue":"","coverPath":"","coverResolved":false,"editorialColor":null,"sourceUrl":""},"watchtower":{"docId":regex::Regex::new(r"/d/[^/]+/[^/]+/(\d+)").ok().and_then(|r|r.captures(source_url)).and_then(|c|c.get(1)).map(|m|m.as_str().to_string()),"title":title,"sourceUrl":source_url,"issueUrl":"","scripture":scripture,"objective":objective,"imagePath":image_path,"images":watchtower_images,"media":watchtower_media,"coverPath":"","editorialColor":null,"songs":songs},"fetchedAt":chrono::Utc::now().to_rfc3339(),"language":profile.get("writtenLanguage").cloned().unwrap_or(Value::Null),"mediaResolved":false,"songsResolved":false,"resolver":"rust-weekend-preview-v1","diagnostics":{"articleParagraphs":paras.len(),"imagesFound":images.len(),"videosFound":watchtower_media.iter().filter(|m|m.get("type").and_then(Value::as_str)==Some("video")).count(),"videoUrlCandidate":video_url,"videoPosterCandidate":video_poster}}))
}

fn enrich_weekend_songs(meeting: &mut Value, catalog: &[Value]) -> usize {
    let mut resolved = 0usize;
    let mut enrich_group = |songs: &mut Vec<Value>| {
        for song in songs.iter_mut() {
            let number = song.get("number").and_then(Value::as_u64).unwrap_or(0);
            if number == 0 { continue; }
            if let Some(entry) = catalog.iter().find(|entry| entry.get("number").and_then(Value::as_u64) == Some(number)) {
                if let Some(title) = entry.get("title").and_then(Value::as_str) { song["catalogTitle"] = json!(title); }
                if let Some(duration) = entry.get("duration").and_then(Value::as_f64) { song["duration"] = json!(duration); }
                // Older catalog cache stores metadata only; never fabricate a media URL.
                if let Some(url) = entry.get("videoUrl").and_then(Value::as_str).filter(|v| !v.is_empty()) {
                    if let Some(safe) = official_absolute_url("https://b.jw-cdn.org/", url) {
                        song["videoUrl"] = json!(safe);
                        song["resolved"] = json!(true);
                        resolved += 1;
                    } else {
                        // Keep the public contract stable when a catalog entry
                        // contains an untrusted URL: unresolved media is "".
                        song["videoUrl"] = json!("");
                        song["resolved"] = json!(false);
                    }
                }
                if let Some(poster) = entry.get("videoPoster").and_then(Value::as_str).filter(|v| !v.is_empty()) {
                    if let Some(safe) = official_absolute_url("https://b.jw-cdn.org/", poster) {
                        song["videoPoster"] = json!(safe);
                        song["posterSource"] = json!("official-track-image");
                    }
                }
            }
        }
    };
    if let Some(songs) = meeting.get_mut("songs").and_then(Value::as_array_mut) { enrich_group(songs); }
    if let Some(songs) = meeting.pointer_mut("/watchtower/songs").and_then(Value::as_array_mut) { enrich_group(songs); }
    resolved
}

fn extract_watchtower_issue_reference(html: &str, article_url: &str) -> Option<Value> {
    let anchors = regex::Regex::new(r"(?is)<a\b(?P<attrs>[^>]*)>(?P<body>.*?)</a>").ok()?;
    let href_re = regex::Regex::new(r#"(?is)href\s*=\s*[\"']([^\"']+)[\"']"#).ok()?;
    for caps in anchors.captures_iter(html) {
        let Some(attrs) = caps.name("attrs").map(|m| m.as_str()) else { continue; };
        let Some(href) = href_re.captures(attrs).and_then(|c| c.get(1)).map(|m| m.as_str()) else { continue; };
        let Some(url) = official_absolute_url(article_url, href) else { continue; };
        if url == article_url { continue; }
        let Some(parsed) = reqwest::Url::parse(&url).ok() else { continue; };
        let path = parsed.path().to_ascii_lowercase();
        let label = caps.name("body").map(|m| html_to_plain_text(m.as_str())).unwrap_or_default();
        let normalized = label.to_lowercase();
        let watchtower_label = ["a sentinela", "the watchtower", "tour de garde", "atalaya"]
            .iter().any(|term| normalized.contains(term));
        // WOL/JW localizes the library path; Portuguese uses /biblioteca/.
        let library_path = path.contains("/library/") || path.contains("/biblioteca/");
        let issue_path = library_path && path.contains("a-sentinela-");
        let labeled_library = library_path && watchtower_label;
        if !issue_path && !labeled_library { continue; }
        let doc_id = regex::Regex::new(r"/d/[^/]+/[^/]+/(\d+)").ok()
            .and_then(|re| re.captures(&url)).and_then(|m| m.get(1)).map(|m| m.as_str().to_string());
        return Some(json!({"url":url,"documentId":doc_id,"label":label,"source":"official-issue-link-candidate","resolved":false}));
    }
    None
}

fn watchtower_issue_identity(issue_url: &str, profile: &Value) -> Option<(String, String)> {
    let url = reqwest::Url::parse(issue_url).ok()?;
    let host = url.host_str()?.to_ascii_lowercase();
    if url.scheme() != "https" || !(host == "jw.org" || host.ends_with(".jw.org")) { return None; }
    let path = url.path().to_ascii_lowercase();
    let re = regex::Regex::new(r"(?i)/a-sentinela-(20\d{2})/(?:[^/]+/)*([^/]+)/?$").ok()?;
    let captures = re.captures(&path)?;
    let year = captures.get(1)?.as_str();
    let month_slug = captures.get(2)?.as_str();
    let normalize = |value: &str| -> String {
        value.to_lowercase().replace('á',"a").replace('à',"a").replace('â',"a").replace('ã',"a")
            .replace('é',"e").replace('ê',"e").replace('í',"i").replace('ó',"o").replace('ô',"o").replace('õ',"o")
            .replace('ú',"u").replace('ç',"c").replace(' ',"-")
    };
    let months = profile.get("monthNames")?.as_object()?;
    let month = months.iter().find_map(|(name, value)| {
        if normalize(name) == month_slug { value.as_u64().map(|v| v as u32) } else { None }
    })?;
    if !(1..=12).contains(&month) { return None; }
    Some((format!("{year}{month:02}"), month_slug.to_string()))
}

fn extract_public_talk_details(html: &str, source_url: &str) -> Value {
    let title = regex::Regex::new(r"(?is)<h1\b[^>]*>(?P<v>.*?)</h1>").ok()
        .and_then(|re| re.captures(html)).and_then(|c| c.name("v"))
        .map(|m| html_to_plain_text(m.as_str())).unwrap_or_default();
    let meta_tags = regex::Regex::new(r"(?is)<meta\b[^>]*>").ok();
    let speaker = meta_tags.as_ref().and_then(|re| re.find_iter(html).find_map(|m| {
        let tag = m.as_str();
        let name = html_attribute(tag, &["name", "property"]).unwrap_or_default();
        if !name.eq_ignore_ascii_case("author") && !name.eq_ignore_ascii_case("article:author") { return None; }
        html_attribute(tag, &["content"]).map(|value| html_to_plain_text(&value))
    })).unwrap_or_default();
    let parsed_url = reqwest::Url::parse(source_url).ok();
    let official_wol = parsed_url.as_ref().and_then(|url| url.host_str()).map(|host| host == "wol.jw.org" || host == "www.jw.org" || host.ends_with(".jw.org")).unwrap_or(false);
    let valid_article = !title.is_empty() && official_wol && source_url.contains("/wol/d/");
    json!({"title":if valid_article {title.clone()} else {String::new()},"speaker":speaker,"sourceUrl":source_url,
        "resolved":valid_article,"detailsSource":if valid_article {"official-article-heading"} else {"unresolved"}})
}

fn extract_public_talk_candidate(listing_html: &str, profile: &Value) -> Value {
    let plain = html_to_plain_text(listing_html);
    let labels = if profile.get("jwPath").and_then(Value::as_str) == Some("pt") {
        vec!["discurso público"]
    } else { vec!["public talk"] };
    let lower = plain.to_lowercase();
    for label in labels {
        if let Some(index) = lower.find(label) {
            let start = index.saturating_sub(120);
            let end = (index + label.len() + 260).min(plain.len());
            let context = plain.get(start..end).unwrap_or("").to_string();
            let block_re = regex::Regex::new(r"(?is)<(?:h2|h3)\b[^>]*>.*?(?:discurso público|public talk).*?</(?:h2|h3)>(?P<block>.{0,3000})").ok();
            let block = block_re.as_ref().and_then(|re| re.captures(listing_html)).and_then(|c| c.name("block")).map(|m| m.as_str()).unwrap_or("");
            let link_re = regex::Regex::new(r"(?is)<a\b(?P<attrs>[^>]*)>(?P<body>.*?)</a>").ok();
            let href_re = regex::Regex::new(r#"(?is)href\s*=\s*[\"']([^\"']+)[\"']"#).ok();
            let mut source_url = String::new();
            let mut linked_title = String::new();
            if let (Some(links), Some(hrefs)) = (link_re, href_re) {
                for caps in links.captures_iter(block) {
                    let attrs = caps.name("attrs").map(|m|m.as_str()).unwrap_or("");
                    let href = hrefs.captures(attrs).and_then(|c|c.get(1)).map(|m|m.as_str()).unwrap_or("");
                    if let Some(url) = official_absolute_url("https://wol.jw.org/", href) {
                        if url.contains("/wol/d/") {
                            source_url = url;
                            linked_title = caps.name("body").map(|m|html_to_plain_text(m.as_str())).unwrap_or_default();
                            break;
                        }
                    }
                }
            }
            return json!({"title":"","speaker":"","label":label,"context":context,"source":"weekly-listing-context","sourceUrl":source_url,"linkedTitleCandidate":linked_title,"resolved":false});
        }
    }
    json!({"title":"","speaker":"","context":"","source":"not-found","sourceUrl":"","linkedTitleCandidate":"","resolved":false})
}

fn is_official_media_url(raw: &str) -> bool {
    let Ok(url) = reqwest::Url::parse(raw) else { return false; };
    let host = url.host_str().unwrap_or("").to_ascii_lowercase();
    url.scheme() == "https" && url.port_or_known_default() == Some(443)
        && (host == "b.jw-cdn.org" || host.ends_with(".jw-cdn.org"))
}

fn weekend_opening_song_cache_matches(response: &Value, settings: &Value, year: i32, week: u32, language: &str) -> bool {
    let key = weekend_opening_song_key(year, week, language);
    let pointer = format!("/weekendOpeningSongs/{}", key.replace('~', "~0").replace('/', "~1"));
    let selected = settings.pointer(&pointer).and_then(|v| v.get("number").or_else(|| v.get("track"))).and_then(Value::as_u64).unwrap_or(0);
    let cached = response.pointer("/meeting/openingSong/number").and_then(Value::as_u64).unwrap_or(0);
    selected == cached
}

fn weekend_opening_song_key(year: i32, week: u32, language: &str) -> String {
    format!("{year}-{week:02}-{}", language.to_ascii_lowercase())
}

fn apply_weekend_opening_song(meeting: &mut Value, settings: &Value, catalog: &[Value], language: &str) -> bool {
    let year = meeting.get("year").and_then(Value::as_i64).unwrap_or_default() as i32;
    let week = meeting.get("week").and_then(Value::as_u64).unwrap_or_default() as u32;
    let key = weekend_opening_song_key(year, week, language);
    let selection = settings.pointer(&format!("/weekendOpeningSongs/{}", key.replace('~', "~0").replace('/', "~1")));
    let number = selection.and_then(|v| v.get("number").or_else(|| v.get("track"))).and_then(Value::as_u64).unwrap_or(0);
    if number == 0 {
        meeting["openingSong"] = Value::Null;
        meeting["diagnostics"]["openingSongSelectionConfigured"] = json!(false);
        meeting["diagnostics"]["openingSongResolved"] = json!(false);
        return false;
    }
    let catalog_song = catalog.iter().find(|song| song.get("number").or_else(|| song.get("track")).and_then(Value::as_u64) == Some(number));
    let Some(song) = catalog_song else {
        meeting["openingSong"] = Value::Null;
        meeting["diagnostics"]["openingSongSelectionConfigured"] = json!(true);
        meeting["diagnostics"]["openingSongResolved"] = json!(false);
        meeting["diagnostics"]["openingSongNumber"] = json!(number);
        return false;
    };
    let video_url = song.get("videoUrl").and_then(Value::as_str).filter(|v| is_official_media_url(v)).unwrap_or("");
    if video_url.is_empty() {
        meeting["openingSong"] = Value::Null;
        meeting["diagnostics"]["openingSongSelectionConfigured"] = json!(true);
        meeting["diagnostics"]["openingSongResolved"] = json!(false);
        meeting["diagnostics"]["openingSongNumber"] = json!(number);
        return false;
    }
    let title = song.get("title").cloned().or_else(|| selection.and_then(|v| v.get("title")).cloned()).unwrap_or(json!(format!("Cântico {number}")));
    let duration = song.get("duration").cloned().or_else(|| selection.and_then(|v| v.get("duration")).cloned()).unwrap_or(Value::Null);
    let poster = song.get("videoPoster").and_then(Value::as_str).filter(|v| is_official_media_url(v)).unwrap_or("");
    meeting["openingSong"] = json!({"number":number,"track":number,"title":title,"duration":duration,"videoUrl":video_url,"videoPoster":poster,"sourceUrl":song.get("sourceUrl").cloned().unwrap_or(Value::Null),"sourceOrder":-100,"occurrence":0,"selectionSource":"persisted-week-language-setting"});
    meeting["diagnostics"]["openingSongSelectionConfigured"] = json!(true);
    meeting["diagnostics"]["openingSongResolved"] = json!(true);
    meeting["diagnostics"]["openingSongNumber"] = json!(number);
    true
}

fn meeting_parity_audit(meeting: &Value) -> Value {
    let meeting_type = meeting.get("type").and_then(Value::as_str).unwrap_or("unknown");
    let required: &[&str] = if meeting_type == "weekend" {
        &["year", "week", "dateRange", "bibleReading", "program", "watchtower.title", "watchtower.sourceUrl", "watchtower.images", "watchtower.media", "publication.symbol", "publication.issue", "publication.coverPath"]
    } else {
        &["year", "week", "dateRange", "bibleReading", "program", "publication.symbol", "publication.period", "publication.sourceUrl"]
    };
    let missing: Vec<String> = required.iter().filter(|path| meeting.pointer(path).map(|v| !v.is_null()).unwrap_or(false) == false).map(|path| (*path).to_string()).collect();
    json!({"schema":"meetingpanel-parity-audit-v1","meetingType":meeting_type,"requiredFields":required,"missingFields":missing,"presentCount":required.len()-missing.len(),"requiredCount":required.len(),"parityReady":false,"activationAllowed":false,"note":"Auditoria estrutural preliminar; não substitui comparação de conteúdo com uma saída PowerShell da mesma semana e idioma."})
}

async fn resolve_weekend_meeting_preview(year:i32, week:u32, profile:&Value, settings:&Value, cache_root:&std::path::Path) -> Result<Value,String> {
    let wol_path=profile.get("wolPath").and_then(Value::as_str).unwrap_or("").trim_matches('/');
    let library=profile.get("wolLibrary").and_then(Value::as_str).unwrap_or("").trim_matches('/');
    if !valid_source_path(wol_path)||!valid_source_path(library){return Err("O perfil de idioma contém caminho WOL inválido.".into());}
    let client=reqwest::Client::builder().timeout(Duration::from_secs(25)).user_agent("MeetingPanel/1.1 (weekend resolver)")
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            let host = attempt.url().host_str().unwrap_or("").to_ascii_lowercase();
            let official = host == "wol.jw.org" || host == "www.jw.org" || host == "jw.org" || host.ends_with(".jw.org")
                || host == "jw-cdn.org" || host.ends_with(".jw-cdn.org") || host == "jwpub.org" || host.ends_with(".jwpub.org");
            if attempt.url().scheme() == "https" && attempt.url().port_or_known_default() == Some(443) && official && attempt.previous().len() < 5 { attempt.follow() } else { attempt.stop() }
        }))
        .build().map_err(|e|format!("Não foi possível preparar o cliente HTTP: {e}"))?;
    let mut listing=None; let mut failures=Vec::new();
    for host in ["https://wol.jw.org","https://www.jw.org"] { for suffix in ["","/","?output=1"] {
        let url=format!("{host}/{wol_path}/meetings/{library}/{year}/{week}{suffix}");
        match fetch_official_html(&client,&url).await {Ok(html) if weekly_listing_valid(&html,year,week,wol_path,library)=>{listing=Some((html,url));break},Ok(_)=>failures.push(format!("{url}: listagem não validada")),Err(e)=>failures.push(format!("{url}: {e}"))}
    } if listing.is_some(){break;} }
    let (listing_html,listing_url)=listing.ok_or_else(||failures.last().cloned().unwrap_or_else(||"Listagem semanal oficial indisponível.".into()))?;
    let article_path=find_weekend_article(&listing_html,wol_path,library).ok_or_else(||"A listagem foi localizada, mas o artigo de estudo de A Sentinela não foi identificado com segurança.".to_string())?;
    let article_url=format!("https://wol.jw.org{article_path}");
    let article_html=fetch_official_html(&client,&article_url).await?;
    let mut meeting=parse_weekend_article_preview(&article_html,year,week,profile,&article_url).ok_or_else(||"O artigo de fim de semana não apresentou título e estrutura reconhecíveis.".to_string())?;
    let weekend_date_range = meeting.get("dateRange").and_then(Value::as_str).unwrap_or("");
    if !date_range_matches_iso_week(weekend_date_range, year as i64, week as i64, profile) {
        return Err(format!("O artigo de fim de semana apresenta a semana '{}', que não corresponde à semana ISO {year}-W{week:02}. A prévia foi rejeitada.", weekend_date_range));
    }
    meeting["listingUrl"]=json!(listing_url);
    let mut issue_reference = extract_watchtower_issue_reference(&article_html, &article_url);
    let mut talk_candidate = extract_public_talk_candidate(&listing_html, profile);
    let mut watchtower_cover_downloaded = false;
    let mut watchtower_cover_available = false;
    let mut watchtower_theme_resolved = false;
    let mut watchtower_issue_resolved = false;
    let issue_url_candidate = issue_reference.as_ref().and_then(|v| v.get("url")).and_then(Value::as_str).map(str::to_string);
    if let Some(issue_url) = issue_url_candidate.as_deref() {
        if let Some((issue_code, month_slug)) = watchtower_issue_identity(issue_url, profile) {
            watchtower_issue_resolved = true;
            if let Some(reference) = issue_reference.as_mut() { reference["resolved"] = json!(true); reference["issue"] = json!(issue_code); reference["identitySource"] = json!("official-library-url-year-month"); }
            meeting["publication"]["issue"] = json!(issue_code);
            meeting["publication"]["period"] = json!(month_slug);
            meeting["publication"]["sourceUrl"] = json!(issue_url);
            meeting["watchtower"]["issue"] = json!(issue_code);
            meeting["watchtower"]["issueIdentityResolved"] = json!(true);
            let publication = json!({"issue":issue_code,"symbol":"w","period":month_slug,"title":"A Sentinela"});
            match resolve_publication_cover(&client, cache_root, &publication, profile, "w").await {
                Ok(Some((cover_path, cover_bytes, cover_type, theme, cache_hit))) => {
                    meeting["watchtower"]["coverPath"] = json!(cover_path);
                    meeting["watchtower"]["coverBytes"] = json!(cover_bytes);
                    meeting["watchtower"]["coverContentType"] = json!(cover_type);
                    meeting["watchtower"]["coverSource"] = json!("official-watchtower-jwpub");
                    meeting["watchtower"]["coverCacheHit"] = json!(cache_hit);
                    meeting["watchtower"]["editorialColor"] = theme.get("primary").cloned().unwrap_or(Value::Null);
                    meeting["watchtower"]["editorialTheme"] = theme.clone();
                    meeting["publication"]["issue"] = json!(issue_code);
                    meeting["publication"]["coverPath"] = json!(cover_path);
                    meeting["publication"]["coverResolved"] = json!(true);
                    meeting["publication"]["sourceUrl"] = json!(issue_url);
                    meeting["publication"]["editorialColor"] = theme.get("primary").cloned().unwrap_or(Value::Null);
                    meeting["publication"]["theme"] = theme.clone();
                    watchtower_cover_downloaded = !cache_hit;
                    watchtower_cover_available = true;
                    watchtower_theme_resolved = !theme.is_null();
                }
                Ok(None) => {}
                Err(error) => tracing::warn!(%error, %issue_url, "Capa de A Sentinela não pôde ser resolvida"),
            }
        }
    }
    if !talk_candidate.get("sourceUrl").and_then(Value::as_str).unwrap_or("").is_empty() {
        let talk_url = talk_candidate["sourceUrl"].as_str().unwrap_or("").to_string();
        if let Ok(talk_html) = fetch_official_html(&client, &talk_url).await {
            let details = extract_public_talk_details(&talk_html, &talk_url);
            if details["resolved"] == true {
                talk_candidate["title"] = details["title"].clone();
                talk_candidate["speaker"] = details["speaker"].clone();
                talk_candidate["detailsSource"] = details["detailsSource"].clone();
                talk_candidate["resolved"] = json!(true);
            }
        }
    }
    meeting["watchtower"]["issueReference"] = issue_reference.clone().unwrap_or(Value::Null);
    meeting["watchtower"]["issueUrl"] = issue_reference.as_ref().and_then(|v| v.get("url")).cloned().unwrap_or(Value::Null);
    meeting["publicTalk"] = talk_candidate.clone();
    meeting["program"][0]["talkCandidate"] = talk_candidate;
    meeting["publication"]["coverResolved"] = json!(watchtower_cover_available);
    meeting["publicationResolved"] = json!(watchtower_issue_resolved);
    meeting["diagnostics"]["watchtowerIssueIdentityResolved"] = json!(watchtower_issue_resolved);
    meeting["diagnostics"]["watchtowerCoverAvailable"] = json!(watchtower_cover_available);
    meeting["diagnostics"]["watchtowerCoverDownloaded"] = json!(watchtower_cover_downloaded);
    meeting["diagnostics"]["watchtowerThemeResolved"] = json!(watchtower_theme_resolved);
    meeting["studyDetailsResolved"]=json!(true);
    meeting["complete"]=json!(false);
    meeting["canActivate"]=json!(false);
    meeting["limitations"]=json!(["O tema do discurso público é obtido do título do artigo vinculado; o orador só é preenchido quando há metadado explícito de autoria.","Cânticos são identificados no texto, mas áudio, vídeo, duração e posters ainda não são resolvidos.","A edição de A Sentinela é identificada pela URL oficial; a capa depende da disponibilidade do pacote JWPUB para o idioma."]);
    let mut program=meeting.get("program").and_then(Value::as_array).cloned().unwrap_or_default();
    let language=if profile.get("writtenLanguage").and_then(Value::as_str)==Some("E"){"en"}else{"pt"};
    let catalog_path=cache_root.join("shared/wol-catalog").join(format!("{language}.json"));
    let catalog=tokio::fs::read(&catalog_path).await.ok().and_then(|b|serde_json::from_slice::<Value>(&b).ok());
    let enriched=catalog.as_ref().map(|c|enrich_weekly_with_wol_catalog(&mut program,c)).unwrap_or(0);
    meeting["program"]=json!(program);
    meeting["wolCatalog"]=json!({"available":catalog.is_some(),"enrichedParts":enriched,"mode":"document-id-or-exact-title"});
    let song_language = if profile.get("jwPath").and_then(Value::as_str) == Some("pt") { "pt" } else { "en" };
    let song_path = cache_root.join("shared/runtime").join(format!("song-catalog-{song_language}.json"));
    let song_cache = tokio::fs::read(&song_path).await.ok().and_then(|bytes| serde_json::from_slice::<Value>(&bytes).ok());
    let mut song_entries = song_cache.as_ref().and_then(|v| v.get("songs")).and_then(Value::as_array).cloned().unwrap_or_default();
    let needs_song_refresh = song_entries.is_empty()
        || !song_entries.iter().any(|song| song.get("videoUrl").and_then(Value::as_str).map(|url| !url.is_empty()).unwrap_or(false))
        || !song_entries.iter().any(|song| song.get("videoPoster").and_then(Value::as_str).map(|url| !url.is_empty()).unwrap_or(false));
    if needs_song_refresh {
        if let Ok(fresh_songs) = refresh_song_catalog(profile, "1080p").await {
            if !fresh_songs.is_empty() {
                if let Some(parent) = song_path.parent() { let _ = tokio::fs::create_dir_all(parent).await; }
                let envelope = json!({"schemaVersion":1,"language":song_language,"updatedAt":chrono::Utc::now().to_rfc3339(),"songs":fresh_songs});
                let temporary = song_path.with_extension("json.tmp");
                if let Ok(bytes) = serde_json::to_vec_pretty(&envelope) {
                    if tokio::fs::write(&temporary, bytes).await.is_ok() && replace_catalog_file(&temporary, &song_path).await.is_ok() {
                        song_entries = fresh_songs;
                    }
                }
            }
        }
    }
    let songs_resolved = enrich_weekend_songs(&mut meeting, &song_entries);
    let mut posters_downloaded = 0usize;
    let mut poster_urls = std::collections::HashMap::<String, String>::new();
    if let Some(songs) = meeting.get_mut("songs").and_then(Value::as_array_mut) {
        posters_downloaded += download_song_posters_in_array(&client, cache_root, songs, &mut poster_urls).await;
    }
    if let Some(songs) = meeting.pointer_mut("/watchtower/songs").and_then(Value::as_array_mut) {
        posters_downloaded += download_song_posters_in_array(&client, cache_root, songs, &mut poster_urls).await;
    }
    let opening_song_language = if profile.get("jwPath").and_then(Value::as_str) == Some("pt") { "pt" } else { "en" };
    let opening_song_resolved = apply_weekend_opening_song(&mut meeting, settings, &song_entries, opening_song_language);
    if opening_song_resolved {
        if let Some(opening) = meeting.get_mut("openingSong").and_then(Value::as_object_mut) {
            let mut one = vec![Value::Object(opening.clone())];
            posters_downloaded += download_song_posters_in_array(&client, cache_root, &mut one, &mut poster_urls).await;
            if let Some(updated) = one.into_iter().next() { meeting["openingSong"] = updated; }
        }
    }
    meeting["songsResolved"] = json!(songs_resolved > 0);
    meeting["diagnostics"]["songCatalogAvailable"] = json!(!song_entries.is_empty());
    meeting["diagnostics"]["songPostersDownloaded"] = json!(posters_downloaded);
    meeting["diagnostics"]["songsMatched"] = json!(meeting.get("songs").and_then(Value::as_array).map(|v| v.iter().filter(|song| song.get("catalogTitle").is_some()).count()).unwrap_or(0));
    meeting["diagnostics"]["watchtowerIssueCandidateFound"] = json!(issue_reference.is_some());
    meeting["diagnostics"]["publicTalkContextFound"] = json!(meeting.pointer("/publicTalk/context").and_then(Value::as_str).map(|v| !v.is_empty()).unwrap_or(false));
    meeting["diagnostics"]["openingSongResolved"] = json!(opening_song_resolved);
    meeting["parityAudit"] = meeting_parity_audit(&meeting);
    meeting["resolver"]=json!("rust-weekend-preview-v5");
    Ok(meeting)
}

async fn resolve_weekly_meeting_preview(year: i32, week: u32, profile: &Value, cache_root: &std::path::Path) -> Result<Value, String> {
    let wol_path = profile.get("wolPath").and_then(Value::as_str).unwrap_or("").trim_matches('/');
    let library = profile.get("wolLibrary").and_then(Value::as_str).unwrap_or("").trim_matches('/');
    if !valid_source_path(wol_path) || !valid_source_path(library) {
        return Err("O perfil de idioma contém caminho WOL inválido.".into());
    }
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(25))
        .user_agent("MeetingPanel/1.1 (weekly meeting resolver)")
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            let host = attempt.url().host_str().unwrap_or("");
            if attempt.url().scheme() == "https" && attempt.url().port_or_known_default() == Some(443)
                && (host == "wol.jw.org" || host == "www.jw.org" || host == "jw.org" || host.ends_with(".jw.org")
                    || host == "jw-cdn.org" || host.ends_with(".jw-cdn.org") || host == "jwpub.org" || host.ends_with(".jwpub.org"))
                && attempt.previous().len() < 5 {
                attempt.follow()
            } else { attempt.stop() }
        }))
        .build().map_err(|e| format!("Não foi possível preparar o cliente HTTP: {e}"))?;
    let mut listing = None;
    let mut failures = Vec::new();
    for host in ["https://wol.jw.org", "https://www.jw.org"] {
        for suffix in ["", "/", "?output=1"] {
            let url = format!("{host}/{wol_path}/meetings/{library}/{year}/{week}{suffix}");
            match fetch_official_html(&client, &url).await {
                Ok(html) if weekly_listing_valid(&html, year, week, &wol_path, &library) => { listing = Some((html, url)); break; }
                Ok(_) => failures.push(format!("{url}: página não corresponde à semana solicitada ou não contém artigos da reunião")),
                Err(error) => failures.push(format!("{url}: {error}")),
            }
        }
        if listing.is_some() { break; }
    }
    let (listing_html, listing_url) = listing.ok_or_else(|| failures.last().cloned().unwrap_or_else(|| "Nenhuma rota oficial WOL respondeu.".into()))?;
    let article_path = find_weekly_article(&listing_html, &wol_path, &library)
        .ok_or_else(|| "A página semanal não apresentou um artigo de reunião reconhecível.".to_string())?;
    let article_url = format!("https://wol.jw.org{article_path}");
    let article_html = fetch_official_html(&client, &article_url).await?;
    let meeting = parse_weekly_meeting_preview(&article_html, year, week, profile, &article_url)
        .ok_or_else(|| "A página oficial foi localizada, mas sua estrutura não contém data, leitura bíblica e partes reconhecíveis.".to_string())?;
    if !date_range_matches_iso_week(&meeting.0, year as i64, week as i64, profile) {
        return Err(format!("A página encontrada apresenta a semana '{}', que não corresponde à semana ISO {year}-W{week:02}. A prévia foi rejeitada para evitar misturar reuniões de semanas diferentes.", meeting.0));
    }
    let mut program = meeting.2;
    let mut study_pages_resolved = 0usize;
    let mut study_images_downloaded = 0usize;
    for part in &mut program {
        let study_url = part.pointer("/studyReference/sourceUrl").and_then(Value::as_str).map(str::to_string);
        if let Some(url) = study_url {
            if let Ok(study_html) = fetch_official_html(&client, &url).await {
                let details = parse_weekly_study_details(&study_html, &url);
                if details.get("resolved").and_then(Value::as_bool) == Some(true) {
                    let document_id = details.get("documentId").cloned().unwrap_or(Value::Null);
                    let mut details = details;
                    let image_url = details.get("chapterImageUrl").and_then(Value::as_str).filter(|v| !v.is_empty()).map(str::to_owned);
                    if let Some(image_url) = image_url {
                        match download_study_image(&client, cache_root, &image_url).await {
                            Ok(Some((relative_path, bytes, content_type))) => {
                                details["imagePath"] = Value::String(relative_path.clone());
                                details["imageValidated"] = Value::Bool(true);
                                details["imageBytes"] = json!(bytes);
                                details["imageContentType"] = Value::String(content_type);
                                let image_title = details.get("title").and_then(Value::as_str).unwrap_or("").to_string();
                                let image_book = details.get("book").and_then(Value::as_str).unwrap_or("").to_string();
                                details["images"] = json!([{"path":relative_path,"sourceUrl":image_url.clone(),"title":image_title,"description":image_title,"caption":image_title,"groupTitle":image_book,"role":"study-image","sourceOrder":0,"displayOrder":0,"occurrence":1}]);
                                study_images_downloaded += 1;
                            }
                            Ok(None) => {}
                            Err(error) => tracing::warn!(%error, %image_url, "Imagem de estudo oficial não pôde ser validada/armazenada"),
                        }
                    }
                    part["imagePath"] = details.get("imagePath").cloned().unwrap_or(Value::String(String::new()));
                    part["study"] = details;
                    part["studyReference"]["resolved"] = Value::Bool(true);
                    part["studyReference"]["documentId"] = document_id;
                    study_pages_resolved += 1;
                }
            }
        }
    }
    let mut publication = resolve_weekly_publication(&listing_html, year, week, profile);
    let mut publication_cover_downloaded = false;
    let mut publication_theme_resolved = false;
    if publication.get("metadataResolved").and_then(Value::as_bool) == Some(true) {
        match resolve_publication_cover(&client, cache_root, &publication, profile, "mwb").await {
            Ok(Some((cover_path, cover_bytes, cover_type, cover_theme, cache_hit))) => {
                publication["coverPath"] = Value::String(cover_path);
                publication["coverResolved"] = Value::Bool(true);
                publication["coverBytes"] = json!(cover_bytes);
                publication["coverContentType"] = Value::String(cover_type);
                publication["coverSource"] = Value::String("official-jwpub".into());
                publication["coverCacheHit"] = Value::Bool(cache_hit);
                publication["theme"] = cover_theme.clone();
                publication_cover_downloaded = !cache_hit;
                publication_theme_resolved = !cover_theme.is_null();
            }
            Ok(None) => {}
            Err(error) => tracing::warn!(%error, issue = %publication.get("issue").and_then(|value| value.as_str()).unwrap_or(""), "Capa oficial da publicação não pôde ser resolvida"),
        }
    }
    let publication_resolved = publication.get("metadataResolved").and_then(Value::as_bool).unwrap_or(false);
    let catalog_language = if profile.get("writtenLanguage").and_then(Value::as_str).map(|value| value.eq_ignore_ascii_case("E")).unwrap_or(false) { "en" } else { "pt" };
    let catalog_path = cache_root.join("shared/wol-catalog").join(format!("{catalog_language}.json"));
    let catalog = tokio::fs::read(&catalog_path).await.ok().and_then(|bytes| serde_json::from_slice::<Value>(&bytes).ok());
    let wol_catalog_enriched = catalog.as_ref().map(|value| enrich_weekly_with_wol_catalog(&mut program, value)).unwrap_or(0);
    let wol_catalog_available = catalog.is_some();
    let wol_catalog_checksum = catalog.as_ref().and_then(|value| value.get("checksum")).cloned().unwrap_or(Value::Null);
    Ok(json!({"listingUrl":listing_url,"sourceUrl":article_url,"fetchedAt":chrono::Utc::now().to_rfc3339(),"language":profile.get("displayName").and_then(Value::as_str).unwrap_or(""),"year":year,"week":week,"type":"midweek","dateRange":meeting.0,"bibleReading":meeting.1,"program":program,"songs":meeting.3,"openingCommentsSeconds":meeting.4,"publication":publication,"watchtower":null,"mediaResolved":false,"publicationResolved":publication_resolved,"studyDetailsResolved":false,"studyPagesResolved":study_pages_resolved,"studyImagesDownloaded":study_images_downloaded,"publicationCoverDownloaded":publication_cover_downloaded,"publicationThemeResolved":publication_theme_resolved,"wolCatalog":{"available":wol_catalog_available,"enrichedParts":wol_catalog_enriched,"checksum":wol_catalog_checksum,"mode":"metadata-only"},"resolver":"rust-preview-v9"}))
}

fn extract_jwpub_cover(package: &[u8], written_language: &str) -> Result<(Vec<u8>, &'static str, &'static str), String> {
    const MAX_PACKAGE_BYTES: usize = 512 * 1024 * 1024;
    const MAX_CONTENTS_BYTES: u64 = 512 * 1024 * 1024;
    const MAX_COVER_BYTES: u64 = 128 * 1024 * 1024;
    if package.len() < 4 || !(package.starts_with(b"PK\x03\x04") || package.starts_with(b"PK\x05\x06") || package.starts_with(b"PK\x07\x08")) {
        return Err("A resposta JWPUB não possui assinatura ZIP válida.".into());
    }
    if package.len() > MAX_PACKAGE_BYTES { return Err("O pacote JWPUB excede 512 MiB.".into()); }
    let mut outer = zip::ZipArchive::new(Cursor::new(package)).map_err(|e| format!("Pacote JWPUB inválido: {e}"))?;
    let mut contents_entry = outer.by_name("contents").map_err(|_| "O pacote JWPUB não contém a entrada interna contents.".to_string())?;
    if contents_entry.size() > MAX_CONTENTS_BYTES { return Err("O conteúdo interno do JWPUB excede 512 MiB.".into()); }
    let mut contents = Vec::with_capacity(contents_entry.size().min(MAX_CONTENTS_BYTES) as usize);
    contents_entry.take(MAX_CONTENTS_BYTES + 1).read_to_end(&mut contents).map_err(|e| format!("Falha ao ler contents do JWPUB: {e}"))?;
    if contents.len() as u64 > MAX_CONTENTS_BYTES { return Err("O conteúdo interno do JWPUB excede 512 MiB.".into()); }
    let mut inner = zip::ZipArchive::new(Cursor::new(contents)).map_err(|e| format!("Arquivo interno contents inválido: {e}"))?;
    let lang = written_language.to_ascii_lowercase();
    let mut preferred: Option<usize> = None;
    let mut fallback: Option<usize> = None;
    for index in 0..inner.len() {
        let entry = inner.by_index(index).map_err(|e| format!("Entrada interna JWPUB inválida: {e}"))?;
        if entry.is_dir() || entry.size() == 0 || entry.size() > MAX_COVER_BYTES { continue; }
        let name = entry.name().replace('\\', "/").to_ascii_lowercase();
        let extension_ok = name.ends_with(".jpg") || name.ends_with(".jpeg") || name.ends_with(".png");
        if !extension_ok { continue; }
        if name.ends_with(&format!("_{}_cvr.jpg", lang)) || name.ends_with(&format!("_{}_cvr.jpeg", lang)) || name.ends_with(&format!("_{}_cvr.png", lang)) {
            preferred = Some(index); break;
        }
        let base = name.rsplit('/').next().unwrap_or(&name);
        if (base.contains("cover") || base.contains("cvr")) && fallback.is_none() { fallback = Some(index); }
    }
    let selected = preferred.or(fallback).ok_or_else(|| "Não foi encontrada uma capa compatível dentro do JWPUB.".to_string())?;
    let mut entry = inner.by_index(selected).map_err(|e| format!("Não foi possível abrir a capa JWPUB: {e}"))?;
    if entry.size() > MAX_COVER_BYTES { return Err("A capa extraída excede 128 MiB.".into()); }
    let mut bytes = Vec::with_capacity(entry.size().min(MAX_COVER_BYTES) as usize);
    entry.take(MAX_COVER_BYTES + 1).read_to_end(&mut bytes).map_err(|e| format!("Falha ao extrair capa JWPUB: {e}"))?;
    if bytes.len() < 1024 || bytes.len() as u64 > MAX_COVER_BYTES { return Err("A capa JWPUB está vazia, truncada ou excede o limite.".into()); }
    let (extension, mime) = image_format(&bytes).ok_or_else(|| "A capa JWPUB não contém JPEG ou PNG válido.".to_string())?;
    if extension != "jpg" && extension != "png" { return Err("Formato de capa JWPUB não suportado.".into()); }
    Ok((bytes, extension, mime))
}

async fn resolve_publication_cover(
    client: &reqwest::Client, cache_root: &std::path::Path, publication: &Value, profile: &Value, pub_code: &str,
) -> Result<Option<(String, u64, String, Value, bool)>, String> {
    let issue = publication.get("issue").and_then(Value::as_str).unwrap_or("");
    if issue.len() != 6 || !issue.starts_with("20") || !issue.chars().all(|c| c.is_ascii_digit()) || !(1..=12).contains(&issue[4..6].parse::<u32>().unwrap_or(0)) {
        return Err("Identificador da edição inválido para consulta JWPUB.".into());
    }
    let written = profile.get("writtenLanguage").and_then(Value::as_str).unwrap_or("");
    if written.is_empty() || !written.chars().all(|c| c.is_ascii_alphanumeric()) { return Err("Idioma escrito inválido para consulta JWPUB.".into()); }
    let language = if profile.get("jwPath").and_then(Value::as_str).unwrap_or("") == "pt" { "pt" } else { "en" };
    let cache_dir = cache_root.join("shared/covers");
    tokio::fs::create_dir_all(&cache_dir).await.map_err(|e| format!("Não foi possível criar cache de capas: {e}"))?;
    for extension in ["jpg", "png"] {
        let name = format!("cover-{language}-{pub_code}-{issue}-jwpub.{extension}");
        let path = cache_dir.join(&name);
        if let Ok(bytes) = tokio::fs::read(&path).await {
            if let Some((detected_extension, mime)) = image_format(&bytes) {
                if bytes.len() >= 1024 && detected_extension == extension {
                    let theme = publication_theme(&bytes);
                    return Ok(Some((format!("/cache/shared/covers/{name}"), bytes.len() as u64, mime.into(), theme, true)));
                }
            }
            let _ = tokio::fs::remove_file(&path).await;
        }
    }
    let aliases = profile.get("mediaLanguageAliases").and_then(Value::as_array).cloned().unwrap_or_default();
    let mut languages = vec![written.to_string()];
    for alias in aliases.iter().filter_map(Value::as_str) { if !languages.iter().any(|v| v == alias) { languages.push(alias.to_string()); } }
    let mut package_url = None;
    for code in &languages {
        let url = format!("https://b.jw-cdn.org/apis/pub-media/GETPUBMEDIALINKS?issue={issue}&output=json&pub={pub_code}&fileformat=JWPUB&alllangs=0&langwritten={code}&txtCMSLang={code}");
        let response = client.get(&url).header(reqwest::header::ACCEPT, "application/json").send().await.map_err(|e| format!("Falha ao consultar pacote JWPUB: {e}"))?;
        if !response.status().is_success() { continue; }
        if response.content_length().map(|n| n > 10 * 1024 * 1024).unwrap_or(false) { return Err("Resposta de metadados JWPUB excede 10 MiB.".into()); }
        let body_bytes = response.bytes().await.map_err(|e| format!("Falha ao receber metadados JWPUB: {e}"))?;
        if body_bytes.len() > 10 * 1024 * 1024 { return Err("Resposta de metadados JWPUB excede 10 MiB.".into()); }
        let body: Value = serde_json::from_slice(&body_bytes).map_err(|e| format!("JSON JWPUB inválido: {e}"))?;
        if let Some(files) = body.get("files").and_then(|v| v.get(code)).and_then(|v| v.get("JWPUB")).and_then(Value::as_array) {
            for item in files {
                if let Some(raw) = item.pointer("/file/url").and_then(Value::as_str) {
                    if let Ok(candidate) = reqwest::Url::parse(raw) {
                        let host = candidate.host_str().unwrap_or("");
                        if candidate.scheme() == "https" && candidate.port_or_known_default() == Some(443) && (host == "jw-cdn.org" || host.ends_with(".jw-cdn.org")) {
                            package_url = Some(candidate.to_string()); break;
                        }
                    }
                }
            }
        }
        if package_url.is_some() { break; }
    }
    let Some(package_url) = package_url else { return Ok(None); };
    let response = client.get(&package_url).header(reqwest::header::ACCEPT, "application/octet-stream").send().await.map_err(|e| format!("Falha ao baixar pacote JWPUB: {e}"))?;
    if !response.status().is_success() { return Err(format!("Download JWPUB respondeu HTTP {}.", response.status())); }
    if response.content_length().map(|n| n > 512 * 1024 * 1024).unwrap_or(false) { return Err("Pacote JWPUB excede 512 MiB.".into()); }
    let final_url = response.url();
    let final_host = final_url.host_str().unwrap_or("");
    if final_url.scheme() != "https" || !(final_host == "jw-cdn.org" || final_host.ends_with(".jw-cdn.org")) { return Err("Redirecionamento do pacote JWPUB para host não autorizado.".into()); }
    let mut package_stream = response.bytes_stream();
    let mut package = Vec::new();
    while let Some(chunk) = package_stream.next().await {
        let chunk = chunk.map_err(|e| format!("Falha ao receber pacote JWPUB: {e}"))?;
        if package.len().saturating_add(chunk.len()) > 512 * 1024 * 1024 { return Err("Pacote JWPUB excede 512 MiB.".into()); }
        package.extend_from_slice(&chunk);
    }
    let (cover, extension, mime) = extract_jwpub_cover(&package, written)?;
    let theme = publication_theme(&cover);
    let name = format!("cover-{language}-{pub_code}-{issue}-jwpub.{extension}");
    let path = cache_dir.join(&name);
    let temp = path.with_extension(format!("{extension}.tmp"));
    tokio::fs::write(&temp, &cover).await.map_err(|e| format!("Não foi possível gravar capa temporária: {e}"))?;
    if image_format(&tokio::fs::read(&temp).await.unwrap_or_default()).map(|v| v.0) != Some(extension) {
        let _ = tokio::fs::remove_file(&temp).await;
        return Err("A capa gravada não passou na validação final.".into());
    }
    replace_catalog_file(&temp, &path).await.map_err(|e| format!("Não foi possível publicar capa no cache: {e}"))?;
    Ok(Some((format!("/cache/shared/covers/{name}"), cover.len() as u64, mime.into(), theme, false)))
}

fn publication_theme(bytes: &[u8]) -> Value {
    let defaults = ("#4f2b0f", "#577375", "#577375", "#686868");
    let dimensions = image::ImageReader::new(Cursor::new(bytes)).with_guessed_format().ok()
        .and_then(|reader| reader.into_dimensions().ok());
    let Some((source_width, source_height)) = dimensions else { return Value::Null; };
    if source_width == 0 || source_height == 0 || (source_width as u64).saturating_mul(source_height as u64) > 80_000_000 { return Value::Null; }
    let Ok(image) = image::load_from_memory(bytes) else { return Value::Null; };
    let rgb = image.to_rgb8();
    let (width, height) = rgb.dimensions();
    if width == 0 || height == 0 { return publication_theme_from_colors(defaults); }
    let sample = |x1: f64, y1: f64, x2: f64, y2: f64, fallback: &str, prefer_dark: bool| -> String {
        let step = ((width.min(height) as f64 / 300.0).floor() as u32).max(1);
        let sx = (width as f64 * x1).floor() as u32; let ex = ((width as f64 * x2).ceil() as u32).min(width - 1);
        let sy = (height as f64 * y1).floor() as u32; let ey = ((height as f64 * y2).ceil() as u32).min(height - 1);
        let mut counts = std::collections::HashMap::<(u8,u8,u8),u64>::new();
        let mut y = sy;
        while y <= ey { let mut x = sx; while x <= ex {
            let p = rgb.get_pixel(x.min(width-1), y.min(height-1)).0;
            let max = *p.iter().max().unwrap_or(&0); let min = *p.iter().min().unwrap_or(&0);
            if max >= 24 && min <= 226 { let key = ((p[0]/8)*8+4, (p[1]/8)*8+4, (p[2]/8)*8+4); *counts.entry(key).or_insert(0) += 1; }
            x = x.saturating_add(step); if x == u32::MAX { break; }
        } y = y.saturating_add(step); if y == u32::MAX { break; } }
        if counts.is_empty() { return fallback.to_string(); }
        let max_count = *counts.values().max().unwrap_or(&0) as f64;
        let mut candidates = counts.into_iter().filter(|(_, count)| !prefer_dark || (*count as f64) >= (max_count * 0.08).max(2.0));
        let mut values = candidates.by_ref().collect::<Vec<_>>();
        values.sort_by(|a,b| { if prefer_dark { let la = a.0.0 as f64*0.299+a.0.1 as f64*0.587+a.0.2 as f64*0.114; let lb = b.0.0 as f64*0.299+b.0.1 as f64*0.587+b.0.2 as f64*0.114; la.partial_cmp(&lb).unwrap_or(std::cmp::Ordering::Equal).then_with(||b.1.cmp(&a.1)) } else { b.1.cmp(&a.1) } });
        let c = values.first().map(|v|v.0).unwrap_or((0,0,0)); format!("#{:02x}{:02x}{:02x}",c.0,c.1,c.2)
    };
    let title = sample(0.05,0.055,0.80,0.235,defaults.0,false);
    let line = sample(0.05,0.235,0.36,0.258,defaults.1,true);
    let meta = sample(0.05,0.265,0.46,0.315,defaults.3,false);
    let accent = sample(0.55,0.91,0.96,0.985,&title,false);
    publication_theme_from_colors((&title,&line,&accent,&meta))
}

fn publication_theme_from_colors(colors: (&str,&str,&str,&str)) -> Value {
    let blend = |hex: &str, target: (u8,u8,u8), amount: f64| -> String {
        let raw = hex.trim_start_matches('#');
        if raw.len()!=6 { return hex.to_string(); }
        let parse = |i| u8::from_str_radix(&raw[i..i+2],16).unwrap_or(0) as f64;
        let values = [parse(0),parse(2),parse(4)];
        let out = [values[0]+(target.0 as f64-values[0])*amount, values[1]+(target.1 as f64-values[1])*amount, values[2]+(target.2 as f64-values[2])*amount];
        format!("#{:02x}{:02x}{:02x}",out[0].round() as u8,out[1].round() as u8,out[2].round() as u8)
    };
    json!({"primary":colors.0,"title":colors.0,"line":colors.1,"accent":colors.2,"meta":colors.3,"soft":blend(colors.0,(255,255,255),0.87),"muted":blend(colors.0,(255,255,255),0.64),"ink":colors.0,"lineSoft":blend(colors.1,(255,255,255),0.84),"accentSoft":blend(colors.2,(255,255,255),0.84)})
}

fn image_format(bytes: &[u8]) -> Option<(&'static str, &'static str)> {
    if bytes.starts_with(&[0xff,0xd8,0xff]) { Some(("jpg", "image/jpeg")) }
    else if bytes.starts_with(b"\x89PNG\r\n\x1a\n") { Some(("png", "image/png")) }
    else if bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a") { Some(("gif", "image/gif")) }
    else if bytes.len() >= 12 && &bytes[..4] == b"RIFF" && &bytes[8..12] == b"WEBP" { Some(("webp", "image/webp")) }
    else { None }
}

async fn download_study_image(
    client: &reqwest::Client, cache_root: &std::path::Path, raw_url: &str,
) -> Result<Option<(String, u64, String)>, String> {
    const MAX_IMAGE_BYTES: u64 = 32 * 1024 * 1024;
    let url = reqwest::Url::parse(raw_url).map_err(|e| format!("URL de imagem inválida: {e}"))?;
    let host = url.host_str().unwrap_or("");
    if url.scheme() != "https" || url.port_or_known_default() != Some(443)
        || !(host == "wol.jw.org" || host == "www.jw.org" || host == "jw.org" || host.ends_with(".jw.org")
            || host == "jw-cdn.org" || host.ends_with(".jw-cdn.org") || host == "jwpub.org" || host.ends_with(".jwpub.org"))
        || !url.path().contains("/wol/mp/") {
        return Err("A imagem não pertence a um caminho oficial de ilustração WOL autorizado.".into());
    }
    let response = client.get(url).header(reqwest::header::ACCEPT, "image/avif,image/webp,image/png,image/jpeg,image/gif;q=0.9,*/*;q=0.1")
        .send().await.map_err(|e| format!("Falha ao baixar imagem de estudo: {e}"))?;
    let final_url = response.url();
    let final_host = final_url.host_str().unwrap_or("");
    if final_url.scheme() != "https" || !(final_host == "wol.jw.org" || final_host == "www.jw.org" || final_host.ends_with(".jw.org")
        || final_host == "jw-cdn.org" || final_host.ends_with(".jw-cdn.org") || final_host == "jwpub.org" || final_host.ends_with(".jwpub.org")) {
        return Err("Redirecionamento da imagem para domínio não autorizado.".into());
    }
    if !response.status().is_success() { return Err(format!("Servidor de imagem respondeu HTTP {}.", response.status())); }
    if response.content_length().map(|n| n > MAX_IMAGE_BYTES).unwrap_or(false) { return Err("Imagem excede o limite de 32 MiB.".into()); }
    let content_type = response.headers().get(reqwest::header::CONTENT_TYPE).and_then(|v| v.to_str().ok()).unwrap_or("").split(';').next().unwrap_or("").trim().to_ascii_lowercase();
    let bytes = response.bytes().await.map_err(|e| format!("Falha ao receber imagem: {e}"))?;
    if bytes.len() < 12 * 1024 || bytes.len() as u64 > MAX_IMAGE_BYTES { return Ok(None); }
    let (extension, detected_type) = image_format(&bytes)
        .ok_or_else(|| "O conteúdo recebido não possui assinatura binária de imagem JPEG, PNG, GIF ou WebP.".to_string())?;
    if !content_type.is_empty() && content_type != detected_type && content_type != "application/octet-stream" {
        return Err(format!("Tipo MIME divergente: servidor informou {content_type}, conteúdo é {detected_type}."));
    }
    let mut hasher = Sha1::new();
    hasher.update(raw_url.as_bytes());
    let digest = hasher.finalize();
    let file_name = format!("study-{}.{}", hex::encode(&digest[..10]), extension);
    let directory = cache_root.join("study-images");
    tokio::fs::create_dir_all(&directory).await.map_err(|e| format!("Não foi possível criar cache de imagens: {e}"))?;
    let destination = directory.join(&file_name);
    if let Ok(existing) = tokio::fs::read(&destination).await {
        if existing.len() == bytes.len() && image_format(&existing) == Some((extension, detected_type)) {
            return Ok(Some((format!("/cache/study-images/{file_name}"), bytes.len() as u64, detected_type.into())));
        }
    }
    let temporary = directory.join(format!("{file_name}.part"));
    tokio::fs::write(&temporary, &bytes).await.map_err(|e| format!("Não foi possível gravar imagem temporária: {e}"))?;
    if tokio::fs::metadata(&destination).await.is_ok() { tokio::fs::remove_file(&destination).await.map_err(|e| format!("Não foi possível substituir imagem inválida no cache: {e}"))?; }
    tokio::fs::rename(&temporary, &destination).await.map_err(|e| { let _=std::fs::remove_file(&temporary); format!("Não foi possível publicar imagem no cache: {e}") })?;
    let sidecar = json!({"sourceUrl":raw_url,"bytes":bytes.len(),"contentType":detected_type,"downloadedAt":chrono::Utc::now().to_rfc3339(),"validated":true});
    let _ = tokio::fs::write(destination.with_extension(format!("{extension}.json")), serde_json::to_vec_pretty(&sidecar).unwrap_or_default()).await;
    Ok(Some((format!("/cache/study-images/{file_name}"), bytes.len() as u64, detected_type.into())))
}

async fn download_song_posters_in_array(
    client: &reqwest::Client, cache_root: &std::path::Path, songs: &mut [Value], known: &mut std::collections::HashMap<String, String>,
) -> usize {
    let mut downloaded = 0usize;
    for song in songs {
        let raw = song.get("videoPoster").and_then(Value::as_str).unwrap_or("").to_string();
        if raw.is_empty() { continue; }
        if let Some(local) = known.get(&raw) { song["videoPoster"] = json!(local); continue; }
        match download_song_poster(client, cache_root, &raw).await {
            Ok(Some(local)) => { known.insert(raw, local.clone()); song["videoPoster"] = json!(local); song["posterDownloaded"] = json!(true); downloaded += 1; }
            Ok(None) => {}
            Err(error) => tracing::warn!(%error, "Poster oficial de cântico não pôde ser armazenado"),
        }
    }
    downloaded
}

async fn download_song_poster(client: &reqwest::Client, cache_root: &std::path::Path, raw_url: &str) -> Result<Option<String>, String> {
    const MAX_POSTER_BYTES: usize = 12 * 1024 * 1024;
    let url = reqwest::Url::parse(raw_url).map_err(|e| format!("URL de poster inválida: {e}"))?;
    let host = url.host_str().unwrap_or("");
    if url.scheme() != "https" || url.port_or_known_default() != Some(443)
        || !(host == "b.jw-cdn.org" || host.ends_with(".jw-cdn.org")) {
        return Err("Poster fora do domínio oficial JW CDN.".into());
    }
    let response = client.get(url).header(reqwest::header::ACCEPT, "image/jpeg,image/png,image/webp,image/gif").send().await.map_err(|e| e.to_string())?;
    let final_url = response.url();
    let final_host = final_url.host_str().unwrap_or("");
    if final_url.scheme() != "https" || !(final_host == "b.jw-cdn.org" || final_host.ends_with(".jw-cdn.org")) {
        return Err("Redirecionamento do poster para domínio não autorizado.".into());
    }
    if !response.status().is_success() { return Err(format!("Download do poster respondeu HTTP {}.", response.status())); }
    if response.content_length().map(|n| n as usize > MAX_POSTER_BYTES).unwrap_or(false) { return Err("Poster excede 12 MiB.".into()); }
    let bytes = response.bytes().await.map_err(|e| e.to_string())?;
    if bytes.len() < 512 || bytes.len() > MAX_POSTER_BYTES { return Ok(None); }
    let (extension, mime) = image_format(&bytes).ok_or_else(|| "Poster não possui assinatura binária de imagem aceita.".to_string())?;
    if !["jpg", "png", "gif", "webp"].contains(&extension) { return Err("Formato de poster não suportado.".into()); }
    let mut hasher = Sha1::new(); hasher.update(raw_url.as_bytes());
    let name = format!("song-poster-{}.{}", hex::encode(&hasher.finalize()[..10]), extension);
    let directory = cache_root.join("shared/song-posters");
    tokio::fs::create_dir_all(&directory).await.map_err(|e| e.to_string())?;
    let destination = directory.join(&name);
    if let Ok(existing) = tokio::fs::read(&destination).await {
        if image_format(&existing).map(|v| v.0) == Some(extension) { return Ok(Some(format!("/cache/shared/song-posters/{name}"))); }
    }
    let temporary = destination.with_extension(format!("{extension}.part"));
    tokio::fs::write(&temporary, &bytes).await.map_err(|e| e.to_string())?;
    replace_catalog_file(&temporary, &destination).await.map_err(|e| e.to_string())?;
    let sidecar = json!({"sourceUrl":raw_url,"bytes":bytes.len(),"contentType":mime,"validated":true,"downloadedAt":chrono::Utc::now().to_rfc3339()});
    let _ = tokio::fs::write(destination.with_extension(format!("{extension}.json")), serde_json::to_vec_pretty(&sidecar).unwrap_or_default()).await;
    Ok(Some(format!("/cache/shared/song-posters/{name}")))
}

async fn fetch_official_html(client: &reqwest::Client, url: &str) -> Result<String, String> {
    let parsed = reqwest::Url::parse(url).map_err(|e| format!("URL inválida: {e}"))?;
    if parsed.scheme() != "https" || !["wol.jw.org", "www.jw.org"].contains(&parsed.host_str().unwrap_or("")) {
        return Err("URL fora da lista de fontes oficiais autorizadas.".into());
    }
    let response = client.get(parsed).header(reqwest::header::ACCEPT, "text/html,application/xhtml+xml;q=0.9").send().await.map_err(|e| e.to_string())?;
    let final_url = response.url();
    if final_url.scheme() != "https" || !["wol.jw.org", "www.jw.org"].contains(&final_url.host_str().unwrap_or("")) {
        return Err("Redirecionamento para domínio não autorizado.".into());
    }
    if !response.status().is_success() { return Err(format!("HTTP {}", response.status())); }
    if response.content_length().map(|n| n > 8 * 1024 * 1024).unwrap_or(false) { return Err("Resposta excede 8 MiB.".into()); }
    let bytes = response.bytes().await.map_err(|e| e.to_string())?;
    if bytes.len() > 8 * 1024 * 1024 { return Err("Resposta excede 8 MiB.".into()); }
    Ok(String::from_utf8_lossy(&bytes).into_owned())
}

fn valid_source_path(value: &str) -> bool {
    !value.is_empty() && value.split('/').all(|part| !part.is_empty() && part != "." && part != ".."
        && part.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' )))
}

fn weekly_listing_valid(html: &str, year: i32, week: u32, wol_path: &str, library: &str) -> bool {
    let article_prefix = format!("/{wol_path}/d/{library}/");
    if !html.contains(&article_prefix) { return false; }
    let plain = html_to_plain_text(html);
    let week_re = regex::Regex::new(r"(?i)\b(?:week|semana)\s*0*(\d{1,2})\b").unwrap();
    if let Some(caps) = week_re.captures(&plain) {
        if caps.get(1).and_then(|m|m.as_str().parse::<u32>().ok()) != Some(week) { return false; }
        let year_re = regex::Regex::new(r"\b(20\d{2})\b").unwrap();
        if let Some(year_caps) = year_re.captures(&plain) {
            if year_caps.get(1).and_then(|m|m.as_str().parse::<i32>().ok()) != Some(year) { return false; }
        }
    }
    true
}

fn find_weekly_article(html: &str, wol_path: &str, library: &str) -> Option<String> {
    let prefix = regex::escape(&format!("/{wol_path}/d/{library}/"));
    let preferred = regex::Regex::new(&format!(r#"(?is)<a\b[^>]*href=[\"'](?P<href>{prefix}\d+)[\"'][^>]*class=[\"'][^\"']*\btoday\b[^\"']*[\"']"#)).ok()?;
    if let Some(caps) = preferred.captures(html) { return caps.name("href").map(|m|m.as_str().to_string()); }
    let fallback = regex::Regex::new(&format!(r#"(?is)href=[\"'](?P<href>{prefix}\d+)[\"']"#)).ok()?;
    fallback.captures(html).and_then(|caps|caps.name("href").map(|m|m.as_str().to_string()))
}

fn html_to_plain_text(html: &str) -> String {
    let tags = regex::Regex::new(r"(?is)<(?:script|style)\b[^>]*>.*?</(?:script|style)>|<[^>]+>").unwrap();
    html_escape::decode_html_entities(&tags.replace_all(html, " ")).split_whitespace().collect::<Vec<_>>().join(" ")
}

fn official_absolute_url(base: &str, raw: &str) -> Option<String> {
    let base_url = reqwest::Url::parse(base).ok()?;
    let candidate = base_url.join(html_escape::decode_html_entities(raw.trim()).as_ref()).ok()?;
    let host = candidate.host_str().unwrap_or("").to_ascii_lowercase();
    if candidate.scheme() != "https" || !(host == "jw.org" || host.ends_with(".jw.org") || host == "jw-cdn.org" || host.ends_with(".jw-cdn.org") || host == "jwpub.org" || host.ends_with(".jwpub.org")) { return None; }
    Some(candidate.to_string())
}

fn html_attribute(tag: &str, names: &[&str]) -> Option<String> {
    let re = regex::Regex::new(r#"(?is)([a-z_:][a-z0-9_:.-]*)\s*=\s*(?:\"([^\"]*)\"|'([^']*)'|([^\s>]+))"#).ok()?;
    for caps in re.captures_iter(tag) {
        let name = caps.get(1)?.as_str();
        if names.iter().any(|wanted| name.eq_ignore_ascii_case(wanted)) {
            return Some(caps.get(2).or_else(||caps.get(3)).or_else(||caps.get(4))?.as_str().to_string());
        }
    }
    None
}

fn extract_weekly_part_media(body: &str, source_url: &str, part_id: &str) -> (Vec<Value>, Vec<Value>, String, String, String, Value) {
    // WOL commonly places the poster on <video poster="..."> and the actual
    // media URL on a nested <source src="...">. Keep that parent context so
    // the video remains selectable with its real poster in the media panel.
    let tags = regex::Regex::new(r"(?is)<(?P<close>/)?(?P<tag>img|video|source)\b(?P<attrs>[^>]*)>").unwrap();
    let mut media = Vec::<Value>::new();
    let mut images = Vec::<Value>::new();
    let mut image_path = String::new();
    let mut video_url = String::new();
    let mut video_poster = String::new();
    let mut pending_video_poster = String::new();
    let mut pending_video_title = String::new();
    let mut inside_video = false;
    for caps in tags.captures_iter(body) {
        let tag = caps.name("tag").map(|m|m.as_str()).unwrap_or("");
        let attrs = caps.name("attrs").map(|m|m.as_str()).unwrap_or("");
        let closing = caps.name("close").is_some();
        if closing {
            if tag.eq_ignore_ascii_case("video") { pending_video_poster.clear(); pending_video_title.clear(); inside_video = false; }
            continue;
        }
        if tag.eq_ignore_ascii_case("video") {
            inside_video = true;
            pending_video_poster = html_attribute(attrs, &["poster", "data-poster", "data-poster-url"])
                .and_then(|value|official_absolute_url(source_url, &value)).unwrap_or_default();
            pending_video_title = html_attribute(attrs, &["title", "aria-label"]).unwrap_or_default();
        }
        let raw = if tag.eq_ignore_ascii_case("img") {
            html_attribute(attrs, &["data-img-large-src", "data-img-src", "data-src", "data-original", "src"])
        } else {
            html_attribute(attrs, &["src", "data-video", "data-media-url", "data-src"])
        };
        let Some(raw) = raw else { continue; };
        let Some(url) = official_absolute_url(source_url, &raw) else { continue; };
        let title = html_attribute(attrs, &["alt", "title", "aria-label"])
            .filter(|value| !value.is_empty()).unwrap_or_else(|| if tag.eq_ignore_ascii_case("source") { pending_video_title.clone() } else { String::new() });
        let poster_raw = html_attribute(attrs, &["poster", "data-poster", "data-poster-url"]);
        let poster = poster_raw.and_then(|value|official_absolute_url(source_url, &value))
            .unwrap_or_else(|| if tag.eq_ignore_ascii_case("source") { pending_video_poster.clone() } else { String::new() });
        let is_image = tag.eq_ignore_ascii_case("img");
        let lower_url = url.to_ascii_lowercase();
        let path_without_query = lower_url.split('?').next().unwrap_or("");
        let is_video = tag.eq_ignore_ascii_case("video")
            || (tag.eq_ignore_ascii_case("source") && (inside_video || path_without_query.ends_with(".mp4") || path_without_query.ends_with(".webm")))
            || path_without_query.ends_with(".mp4") || path_without_query.ends_with(".webm");
        if !is_image && !is_video { continue; }
        let item = json!({"id":format!("{part_id}-media-{}",media.len()+1),"partId":part_id,"type":if is_image {"image"} else {"video"},"url":url.clone(),"sourceUrl":source_url,"canonicalUrl":url.clone(),"title":title,"poster":poster.clone(),"sourceOrder":caps.get(0).map(|m|m.start()).unwrap_or(0)});
        if is_image {
            if image_path.is_empty() { image_path = url.clone(); }
            images.push(item.clone());
        } else {
            if video_url.is_empty() { video_url = url.clone(); video_poster = poster.clone(); }
        }
        media.push(item);
    }
    let study_re = regex::Regex::new(r#"(?is)<a\b[^>]*href\s*=\s*[\"'](?P<href>[^\"']*/wol/pc/[^\"']+)[\"'][^>]*>(?P<label>.*?)</a>"#).unwrap();
    let study = study_re.captures(body).and_then(|caps| {
        let raw = caps.name("href")?.as_str();
        let url = official_absolute_url(source_url, raw)?;
        let label = caps.name("label").map(|m|html_to_plain_text(m.as_str())).unwrap_or_default();
        Some(json!({"sourceUrl":url,"title":label,"resolved":false,"documentId":Value::Null}))
    }).unwrap_or(Value::Null);
    (media, images, image_path, video_url, video_poster, study)
}

fn parse_weekly_meeting_preview(html: &str, _year: i32, _week: u32, profile: &Value, source_url: &str) -> Option<(String,String,Vec<Value>,Vec<Value>,u64)> {
    let h1 = regex::Regex::new(r"(?is)<h1\b[^>]*>(?P<v>.*?)</h1>").unwrap();
    let date_range = h1.captures(html).and_then(|c|c.name("v")).map(|m|html_to_plain_text(m.as_str())).unwrap_or_default();
    let headings = regex::Regex::new(r"(?is)<h(?P<level>[23])\b[^>]*>(?P<v>.*?)</h[23]>").unwrap();
    let sections = profile.pointer("/semantic/sections").and_then(Value::as_object);
    let mut current_section = String::new();
    let mut current_key = "neutral".to_string();
    let mut bible = String::new();
    let mut parts = Vec::new();
    let matches = headings.captures_iter(html).collect::<Vec<_>>();
    for (index, caps) in matches.iter().enumerate() {
        let level = caps.name("level").map(|m|m.as_str()).unwrap_or("");
        let heading = caps.name("v").map(|m|html_to_plain_text(m.as_str())).unwrap_or_default();
        let mut section_match = false;
        if let Some(groups) = sections {
            for (key, patterns) in groups {
                if let Some(patterns) = patterns.as_array() {
                    for pattern in patterns.iter().filter_map(Value::as_str) {
                        if regex::Regex::new(&format!("(?i){pattern}")).map(|r|r.is_match(&heading)).unwrap_or(false) {
                            current_section = heading.clone(); current_key = key.clone(); section_match = true; break;
                        }
                    }
                }
                if section_match { break; }
            }
        }
        if section_match { continue; }
        let is_non_program = profile.pointer("/semantic/nonProgramPatterns").and_then(Value::as_array).map(|patterns| {
            patterns.iter().filter_map(Value::as_str).any(|pattern| {
                regex::Regex::new(&format!("(?i)^(?:{pattern})")).map(|re|re.is_match(&heading)).unwrap_or(false)
            })
        }).unwrap_or(false);
        if is_non_program { continue; }
        if level == "2" { if bible.is_empty() { bible = heading; } continue; }
        let number_re = regex::Regex::new(r"^\d+\.\s+").unwrap();
        if !number_re.is_match(&heading) { continue; }
        let number = parts.len()+1;
        let start = caps.get(0).map(|m|m.end()).unwrap_or(0);
        let end = matches.get(index+1).and_then(|c|c.get(0)).map(|m|m.start()).unwrap_or(html.len());
        let body = html.get(start..end).unwrap_or("");
        let paragraph = regex::Regex::new(r"(?is)<p\b[^>]*>(?P<v>.*?)</p>").unwrap();
        let raw_detail = paragraph.captures(body).and_then(|c|c.name("v")).map(|m|html_to_plain_text(m.as_str())).unwrap_or_default();
        let duration_re = regex::Regex::new(r"^\((?P<duration>[^)]+)\)\s*(?P<detail>.*)$").unwrap();
        let (duration, detail) = if let Some(c)=duration_re.captures(&raw_detail) { (c.name("duration").map(|m|m.as_str()).unwrap_or("").to_string(), c.name("detail").map(|m|m.as_str()).unwrap_or("").to_string()) } else { (String::new(),raw_detail) };
        let part_id = format!("part-{number}");
        let (media, images, image_path, video_url, video_poster, study_reference) = extract_weekly_part_media(body, source_url, &part_id);
        parts.push(json!({"id":part_id,"number":number,"editorialOrder":caps.get(0).map(|m|m.start()).unwrap_or(0),"section":current_section,"sectionKey":current_key,"title":heading,"duration":duration,"detail":detail,"imagePath":image_path,"study":null,"studyReference":study_reference,"images":images,"media":media,"videoUrl":video_url,"videoPoster":video_poster}));
    }
    if date_range.is_empty() || bible.is_empty() || parts.is_empty() { return None; }

    // Mirror the legacy semantic song patterns and preserve every occurrence in editorial order.
    let song_patterns = profile.pointer("/semantic/songPatterns").and_then(Value::as_array).cloned().unwrap_or_default();
    let song_label = profile.pointer("/labels/song").and_then(Value::as_str).unwrap_or("Song");
    let song_number_re = regex::Regex::new(r"\d+").unwrap();
    let song_tags = regex::Regex::new(r"(?is)<(?:p|h[23])\b[^>]*>(?P<v>.*?)</(?:p|h[23])>").unwrap();
    let mut songs = Vec::new();
    for tag in song_tags.captures_iter(html) {
        let Some(raw) = tag.name("v") else { continue; };
        let text = html_to_plain_text(raw.as_str());
        let matched = song_patterns.iter().filter_map(Value::as_str).any(|pattern| {
            regex::Regex::new(&format!(r"(?i){pattern}\s*\d+")).map(|re|re.is_match(&text)).unwrap_or(false)
        });
        if !matched { continue; }
        let Some(number) = song_number_re.find(&text).and_then(|m|m.as_str().parse::<u32>().ok()) else { continue; };
        if !(1..=1000).contains(&number) { continue; }
        let occurrence = songs.len()+1;
        songs.push(json!({"number":number,"occurrence":occurrence,"sourceOrder":tag.get(0).map(|m|m.start()).unwrap_or(0),"title":format!("{song_label} {number}"),"duration":0,"videoUrl":"","videoPoster":"","sourceUrl":source_url,"canonicalUrl":""}));
    }

    let comment_patterns = profile.pointer("/semantic/openingCommentsPatterns").and_then(Value::as_array).cloned().unwrap_or_default();
    let comment_tags = regex::Regex::new(r"(?is)<(?:p|h[1-4])\b[^>]*>(?P<v>.*?)</(?:p|h[1-4])>").unwrap();
    let mut opening_comments_seconds = 0u64;
    for tag in comment_tags.captures_iter(html) {
        let Some(raw) = tag.name("v") else { continue; };
        let text = html_to_plain_text(raw.as_str());
        for pattern in &comment_patterns {
            let Some(pattern) = pattern.as_str() else { continue; };
            let Ok(re) = regex::Regex::new(&format!(r"(?i){pattern}[^()]{{0,120}}\(\s*(?P<minutes>\d+)\s*(?:min|minutos|minutes)")) else { continue; };
            if let Some(caps) = re.captures(&text) {
                opening_comments_seconds = caps.name("minutes").and_then(|m|m.as_str().parse::<u64>().ok()).unwrap_or(0).saturating_mul(60);
                break;
            }
        }
        if opening_comments_seconds > 0 { break; }
    }
    Some((date_range,bible.to_uppercase(),parts,songs,opening_comments_seconds))
}

async fn replace_catalog_file(temporary: &PathBuf, destination: &PathBuf) -> std::io::Result<()> {
    if cfg!(windows) && tokio::fs::try_exists(destination).await? {
        let backup = destination.with_extension("json.bak");
        if tokio::fs::try_exists(&backup).await? { tokio::fs::remove_file(&backup).await?; }
        tokio::fs::rename(destination, &backup).await?;
        match tokio::fs::rename(temporary, destination).await {
            Ok(()) => { let _ = tokio::fs::remove_file(backup).await; Ok(()) }
            Err(error) => {
                let _ = tokio::fs::rename(&backup, destination).await;
                Err(error)
            }
        }
    } else {
        tokio::fs::rename(temporary, destination).await
    }
}

async fn refresh_catalog_language(language: &str, profile: &Value, previous: Option<Value>) -> Result<Value, String> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(20))
        .user_agent("MeetingPanel/1.1 (official publication metadata resolver)")
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            let host = attempt.url().host_str().unwrap_or("");
            if attempt.url().scheme() == "https" && attempt.url().port_or_known_default() == Some(443) && ["wol.jw.org", "www.jw.org"].contains(&host) && attempt.previous().len() < 5 {
                attempt.follow()
            } else { attempt.stop() }
        }))
        .build().map_err(|e| format!("Não foi possível preparar o cliente HTTP: {e}"))?;
    let mut all_entries = Vec::<Value>::new();
    let mut indexes = serde_json::Map::new();
    let mut diagnostics = Vec::<Value>::new();
    let mut successful = 0usize;
    for scope in ["current", "historical"] {
        let ids = catalog_document_ids(profile, scope);
        let mut scope_entries = Vec::<Value>::new();
        let mut selected_url = String::new();
        let mut selected_id = String::new();
        let mut attempts = Vec::<String>::new();
        let guide_ids = catalog_guide_document_ids(profile, scope);
        let mut guide_urls = Vec::<String>::new();
        for guide_id in guide_ids {
            for (url, _) in catalog_candidate_urls(profile, &guide_id) {
                if !guide_urls.contains(&url) { guide_urls.push(url); }
            }
        }
        'candidate: for id in ids {
            for (url, host) in catalog_candidate_urls(profile, &id) {
                let response = match client.get(&url).header(reqwest::header::ACCEPT, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5").send().await {
                    Ok(response) => response,
                    Err(error) => { attempts.push(format!("{url}: {error}")); continue; }
                };
                let final_url = response.url().clone();
                if final_url.scheme() != "https" || final_url.port_or_known_default() != Some(443) || !["wol.jw.org", "www.jw.org"].contains(&final_url.host_str().unwrap_or("")) {
                    attempts.push(format!("{url}: redirecionamento para domínio não autorizado")); continue;
                }
                if !response.status().is_success() { attempts.push(format!("{url}: HTTP {}", response.status())); continue; }
                if response.content_length().map(|length| length > 12 * 1024 * 1024).unwrap_or(false) {
                    attempts.push(format!("{url}: resposta excede o limite de 12 MiB")); continue;
                }
                let bytes = match response.bytes().await { Ok(bytes) => bytes, Err(error) => { attempts.push(format!("{url}: {error}")); continue; } };
                if bytes.len() > 12 * 1024 * 1024 { attempts.push(format!("{url}: resposta excede o limite de 12 MiB")); continue; }
                let html = String::from_utf8_lossy(&bytes).into_owned();
                if !catalog_document_identity_valid(&html, &id, profile) {
                    attempts.push(format!("{url}: a página retornada não corresponde ao documento ou idioma solicitado")); continue;
                }
                let parsed = parse_catalog_html(&html, scope, language, &id, final_url.as_str());
                if parsed.is_empty() { attempts.push(format!("{url}: índice sem abreviaturas reconhecíveis")); continue; }
                scope_entries = parsed;
                selected_url = final_url.to_string();
                selected_id = id.clone();
                let _ = host;
                break 'candidate;
            }
        }
        if !scope_entries.is_empty() {
            let checksum = checksum_json(&Value::Array(scope_entries.clone()));
            let fallback = profile.pointer(&format!("/wolCatalog/{}FallbackAbbreviationsDocumentIds", if scope == "historical" { "historical" } else { "current" })).and_then(Value::as_array).map(|items| items.iter().filter_map(Value::as_str).any(|id| id == selected_id)).unwrap_or(false);
            indexes.insert(scope.into(), json!({"status":"ready","sourceUrl":selected_url,"sourceDocumentId":selected_id,"guideUrls":guide_urls,"fetchedAt":chrono::Utc::now().to_rfc3339(),"count":scope_entries.len(),"checksum":checksum,"fallback":fallback,"attempts":attempts}));
            all_entries.extend(scope_entries);
            successful += 1;
        } else {
            let old_entries = previous.as_ref().and_then(|v| v.get("publications")).and_then(Value::as_array)
                .map(|items| items.iter().filter(|item| item.get("coverage").and_then(Value::as_str)==Some(scope)).cloned().collect::<Vec<_>>()).unwrap_or_default();
            let cached_count = old_entries.len();
            all_entries.extend(old_entries);
            let message = attempts.last().cloned().unwrap_or_else(|| "Nenhuma rota WOL/JW foi configurada para este índice.".into());
            let source_url = ids_for_scope_first_url(profile, scope);
            indexes.insert(scope.into(), json!({"status":if cached_count > 0 {"cached"} else {"error"},"sourceUrl":source_url.clone(),"sourceDocumentId":"","guideUrls":guide_urls,"fetchedAt":"","count":cached_count,"checksum":"","fallback":false,"error":message.clone(),"attempts":attempts}));
            let severity = if scope == "historical" && successful > 0 { "info" } else { "warning" };
            diagnostics.push(json!({"at":chrono::Utc::now().to_rfc3339(),"scope":scope,"source":"wol","route":source_url,"severity":severity,"message":message,"attempts":indexes.get(scope).and_then(|v|v.get("attempts")).cloned().unwrap_or_else(||json!([]))}));
        }
    }
    if successful == 0 && previous.is_none() { return Err(diagnostics.iter().filter_map(|d|d.get("message").and_then(Value::as_str)).collect::<Vec<_>>().join("; ")); }
    let now = chrono::Utc::now().to_rfc3339();
    let last_success = if successful > 0 { now.clone() } else { previous.as_ref().and_then(|v|v.get("lastSuccess")).and_then(Value::as_str).unwrap_or("").to_string() };
    let last_error = if successful > 0 { "" } else { diagnostics.first().and_then(|d|d.get("message")).and_then(Value::as_str).unwrap_or("") };
    let mut catalog = json!({"schemaVersion":1,"language":language,"resolverVersion":"2026.09.8.2","fetchedAt":now,"lastSuccess":last_success,"lastError":last_error,"indexes":indexes,"publications":all_entries,"diagnostics":diagnostics,"source":{"provider":"wol","mode":"metadata-only","indexPath":profile.pointer("/wolCatalog/indexPath").and_then(Value::as_str).unwrap_or("")}});
    let checksum = checksum_json(catalog.get("publications").unwrap_or(&Value::Null));
    catalog["checksum"] = Value::String(checksum);
    Ok(catalog)
}

fn ids_for_scope_first_url(profile: &Value, scope: &str) -> String {
    catalog_document_ids(profile, scope).first().and_then(|id| catalog_candidate_urls(profile, id).first().map(|(url, _)| url.clone())).unwrap_or_default()
}

fn catalog_document_ids(profile: &Value, scope: &str) -> Vec<String> {
    let key = if scope == "current" { "currentAbbreviationsDocumentId" } else { "historicalAbbreviationsDocumentId" };
    let mut ids = Vec::new();
    if let Some(id) = profile.pointer(&format!("/wolCatalog/{key}")).and_then(Value::as_str) { if !id.is_empty() { ids.push(id.to_string()); } }
    if scope == "historical" {
        if let Some(extra) = profile.pointer("/wolCatalog/historicalFallbackAbbreviationsDocumentIds").and_then(Value::as_array) {
            for id in extra.iter().filter_map(Value::as_str) { if !ids.iter().any(|v|v==id) { ids.push(id.into()); } }
        }
    }
    ids
}


fn catalog_guide_document_ids(profile: &Value, scope: &str) -> Vec<String> {
    let key = if scope == "current" { "currentGuideDocumentId" } else { "historicalGuideDocumentId" };
    let mut ids = Vec::new();
    if let Some(id) = profile.pointer(&format!("/wolCatalog/{key}")).and_then(Value::as_str) {
        if !id.is_empty() { ids.push(id.to_string()); }
    }
    if scope == "historical" {
        if let Some(extra) = profile.pointer("/wolCatalog/historicalFallbackGuideDocumentIds").and_then(Value::as_array) {
            for id in extra.iter().filter_map(Value::as_str) {
                if !ids.iter().any(|value| value == id) { ids.push(id.into()); }
            }
        }
    }
    ids
}

fn catalog_candidate_urls(profile: &Value, id: &str) -> Vec<(String, String)> {
    let wol_path = profile.get("wolPath").and_then(Value::as_str).unwrap_or("").trim_matches('/');
    let library = profile.get("wolLibrary").and_then(Value::as_str).unwrap_or("").trim_matches('/');
    let written = profile.get("writtenLanguage").and_then(Value::as_str).unwrap_or("");
    let mut urls = Vec::new();
    let valid_segment = |value: &str| value.split('/').all(|part| !part.is_empty() && part != "." && part != ".." && part.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_')));
    let valid_id = !id.is_empty() && id.chars().all(|c| c.is_ascii_digit());
    if valid_id && !wol_path.is_empty() && !library.is_empty() && valid_segment(wol_path) && valid_segment(library) {
        for host in ["https://wol.jw.org", "https://www.jw.org"] {
            urls.push((format!("{host}/{wol_path}/d/{library}/{id}"), host.into()));
        }
    }
    if valid_id && !written.is_empty() && written.chars().all(|c| c.is_ascii_alphanumeric() || c == '-') { urls.push((format!("https://www.jw.org/finder?wtlocale={}&docid={id}&srctype=wol&srcid=share", urlencoding_simple(written)), "https://www.jw.org".into())); }
    urls
}

fn urlencoding_simple(value: &str) -> String { value.replace('%', "%25").replace(' ', "%20") }

fn catalog_document_identity_valid(html: &str, document_id: &str, profile: &Value) -> bool {
    // A response is accepted only when it carries an authoritative identity
    // for the requested publication. Do not treat a page with no identity as a
    // successful match, and parse input attributes independent of their order.
    let input_re = regex::Regex::new(r"(?is)<input\\b[^>]*>").unwrap();
    let input_identity = input_re.find_iter(html).find_map(|tag| {
        let tag = tag.as_str();
        let id = html_attribute(tag, &["id"])?;
        if !id.eq_ignore_ascii_case("docId") { return None; }
        html_attribute(tag, &["value"])
    });
    let url_re = regex::Regex::new(r#"(?i)/d/[^/]+/[^/]+/(?P<id>\\d+)(?:#p\\d+|[?#]|["'])"#).unwrap();
    let url_identity = url_re.captures(html).and_then(|caps| caps.name("id")).map(|value| value.as_str().to_string());
    let identity = input_identity.or(url_identity);
    if identity.as_deref() != Some(document_id) { return false; }

    let lang = regex::Regex::new(r#"(?is)<html\\b[^>]*\\blang\\s*=\\s*[\"'](?P<lang>[A-Za-z-]+)"#).unwrap();
    if let Some(caps) = lang.captures(html) {
        let actual = caps.name("lang").unwrap().as_str().to_lowercase();
        let expected = profile.get("jwPath").and_then(Value::as_str).unwrap_or("").to_lowercase();
        if !actual.starts_with(&expected) { return false; }
    }
    true
}

fn parse_catalog_html(html: &str, scope: &str, language: &str, document_id: &str, source_url: &str) -> Vec<Value> {
    let row_re = regex::Regex::new(r"(?is)<tr\b[^>]*>(?P<cells>.*?)</tr>").unwrap();
    let cell_re = regex::Regex::new(r"(?is)<t[dh]\b[^>]*>(?P<value>.*?)</t[dh]>").unwrap();
    let tag_re = regex::Regex::new(r"(?is)<(?:script|style)\b[^>]*>.*?</(?:script|style)>|<br\s*/?>|<[^>]+>").unwrap();
    let mut entries = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for row in row_re.captures_iter(html) {
        let raw = row.name("cells").map(|m|m.as_str()).unwrap_or("");
        let cells = cell_re.captures_iter(raw).map(|c| {
            let stripped = tag_re.replace_all(c.name("value").unwrap().as_str(), " ");
            html_escape::decode_html_entities(&stripped).split_whitespace().collect::<Vec<_>>().join(" ")
        }).collect::<Vec<_>>();
        if cells.len() < 2 { continue; }
        let mnemonic = cells[0].trim();
        let mnemonic_label = mnemonic.to_lowercase();
        if matches!(mnemonic_label.as_str(), "abbreviation" | "abreviatura" | "mnemonic" | "sigla" | "símbolo" | "symbol") { continue; }
        let short = cells[1].trim();
        let full = cells.get(2).map(|v|v.trim()).filter(|v|!v.is_empty()).unwrap_or(short);
        if mnemonic.is_empty() || short.is_empty() || !mnemonic.chars().next().map(|c|c.is_ascii_alphabetic()).unwrap_or(false) || !mnemonic.chars().all(|c|c.is_ascii_alphanumeric()||matches!(c,'.'|'-')) { continue; }
        let normalized = mnemonic.to_lowercase().replace('.', "");
        let key = format!("{scope}|{normalized}|{short}|{full}");
        if !seen.insert(key.clone()) { continue; }
        let identity = checksum_json(&Value::String(key)).chars().take(12).collect::<String>();
        entries.push(json!({"publicationId":format!("{scope}:{normalized}:{identity}"),"language":language,"mnemonic":mnemonic,"normalizedMnemonic":normalized,"mediaPubCode":"","documentId":document_id,"shortTitle":short,"fullTitle":full,"format":cells.get(3).map(String::as_str).unwrap_or(""),"copyright":"","coverage":scope,"kind":"publication","source":"wol-catalog","sourceUrl":source_url,"resolverVersion":"2026.09.8.2"}));
    }
    if entries.is_empty() {
        let paragraph_re = regex::Regex::new(r"(?is)<p\b(?P<attrs>[^>]*)>(?P<value>.*?)</p>").unwrap();
        let class_re = regex::Regex::new(r#"(?i)class\s*=\s*[\"'][^\"']*\bsh\b[^\"']*[\"']"#).unwrap();
        let title_re = regex::Regex::new(r"^(?P<mnemonic>[A-Za-z][A-Za-z0-9.-]*(?:-[A-Za-z0-9]+)?)\s*[-–—]\s*(?P<title>.+)$").unwrap();
        for paragraph in paragraph_re.captures_iter(html) {
            let attrs = paragraph.name("attrs").map(|m|m.as_str()).unwrap_or("");
            if !class_re.is_match(attrs) { continue; }
            let raw = paragraph.name("value").unwrap().as_str();
            let stripped = tag_re.replace_all(raw, " ");
            let text = html_escape::decode_html_entities(&stripped).split_whitespace().collect::<Vec<_>>().join(" ");
            let Some(caps) = title_re.captures(&text) else { continue; };
            let mnemonic = caps.name("mnemonic").unwrap().as_str();
            let title = caps.name("title").unwrap().as_str().trim();
            let normalized = mnemonic.to_lowercase().replace('.', "");
            let key = format!("{scope}|{normalized}|{title}|{title}");
            if !seen.insert(key.clone()) { continue; }
            let identity = checksum_json(&Value::String(key)).chars().take(12).collect::<String>();
            entries.push(json!({"publicationId":format!("{scope}:{normalized}:{identity}"),"language":language,"mnemonic":mnemonic,"normalizedMnemonic":normalized,"mediaPubCode":"","documentId":document_id,"shortTitle":title,"fullTitle":title,"format":"Historical","copyright":"","coverage":scope,"kind":"publication","source":"wol-catalog","sourceUrl":source_url,"resolverVersion":"2026.09.8.2"}));
        }
    }
    entries
}

fn checksum_json(value: &Value) -> String {
    use sha2::{Digest, Sha256};
    hex::encode(Sha256::digest(serde_json::to_vec(value).unwrap_or_default()))
}

async fn read_language_config(root: &PathBuf) -> Result<Value, (StatusCode, Json<Value>)> {
    let path = root.join("config/source-languages.json");
    let raw = tokio::fs::read_to_string(&path).await.map_err(|error| {
        (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({"ok":false,"code":"languageConfigUnavailable","error":format!("Não foi possível ler config/source-languages.json: {error}")})))
    })?;
    let config: Value = serde_json::from_str(&raw).map_err(|error| {
        (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({"ok":false,"code":"invalidLanguageConfig","error":format!("Configuração de idiomas inválida: {error}")})))
    })?;
    if !config.get("profiles").and_then(Value::as_object).map(|p| !p.is_empty()).unwrap_or(false) {
        return Err((StatusCode::INTERNAL_SERVER_ERROR, Json(json!({"ok":false,"code":"invalidLanguageConfig","error":"A configuração não contém profiles válidos."}))));
    }
    Ok(config)
}

fn selected_language(snapshot: &Value, config: &Value) -> String {
    let profiles = config.get("profiles").and_then(Value::as_object).expect("validated profiles");
    let default = config.get("defaultLanguage").and_then(Value::as_str)
        .filter(|code| profiles.contains_key(*code))
        .or_else(|| profiles.keys().next().map(String::as_str)).unwrap_or("pt");
    let requested = snapshot.pointer("/settings/sourceLanguage").and_then(Value::as_str)
        .map(str::to_lowercase);
    requested.as_deref().filter(|code| profiles.contains_key(*code))
        .unwrap_or(default).to_string()
}

fn catalog_status(root: &PathBuf, language: &str, options: Option<&Value>) -> Value {
    let refresh_days = options.and_then(|v| v.get("wolCatalogRefreshDays")).and_then(Value::as_i64).unwrap_or(7).clamp(1, 30);
    let cache_root = env::var("MEETINGPANEL_CACHE_DIR").map(PathBuf::from).unwrap_or_else(|_| root.join("cache"));
    let path = cache_root.join("shared/wol-catalog").join(format!("{language}.json"));
    let catalog = std::fs::read_to_string(&path).ok().and_then(|raw| serde_json::from_str::<Value>(&raw).ok())
        .filter(|value| value.get("language").and_then(Value::as_str) == Some(language)
            && value.get("schemaVersion").and_then(Value::as_i64) == Some(1));
    let available = catalog.is_some();
    let last_success = catalog.as_ref().and_then(|v| v.get("lastSuccess")).and_then(Value::as_str).unwrap_or("");
    let fresh = chrono::DateTime::parse_from_rfc3339(last_success).ok()
        .map(|date| (chrono::Utc::now() - date.with_timezone(&chrono::Utc)).num_seconds() < refresh_days * 86_400)
        .unwrap_or(false);
    let publications = catalog.as_ref().and_then(|v| v.get("publications")).and_then(Value::as_array).map(Vec::len).unwrap_or(0);
    let indexes = catalog.as_ref().and_then(|v| v.get("indexes")).and_then(Value::as_object).map(|v| v.len()).unwrap_or(0);
    let diagnostics = catalog.as_ref().and_then(|v| v.get("diagnostics")).and_then(Value::as_array)
        .map(|items| items.iter().skip(items.len().saturating_sub(10)).cloned().collect::<Vec<_>>()).unwrap_or_default();
    json!({
        "ok": true, "available": available, "fresh": fresh, "refreshing": false,
        "language": language, "lastSuccess": last_success,
        "lastError": catalog.as_ref().and_then(|v| v.get("lastError")).and_then(Value::as_str).unwrap_or(""),
        "publicationCount": publications, "indexCount": indexes, "refreshDays": refresh_days,
        "diagnostics": diagnostics,
        "refreshSupported": true,
        "refreshMessage": "A atualização remota do catálogo WOL está disponível no servidor Rust."
    })
}

async fn preflight(State(ctx): State<ServerContext>) -> Json<Value> {
    let state=ctx.app.snapshot().await;
    let meeting=state.get("meeting");
    let program_count=meeting.and_then(|m|m.get("program")).and_then(Value::as_array).map(|a|a.len()).unwrap_or(0);
    let media=meeting.and_then(|m|m.get("mediaLibrary")).and_then(Value::as_array).cloned().unwrap_or_default();
    let missing=media.iter().filter(|m|m.get("available").and_then(Value::as_bool)==Some(false) || m.get("url").and_then(Value::as_str).unwrap_or("").is_empty()).count();
    let speakers=state.pointer("/overlay/speakers").and_then(Value::as_array).cloned().unwrap_or_default();
    let named=speakers.iter().filter(|s|!s.get("name").and_then(Value::as_str).unwrap_or("").trim().is_empty()).count();
    let online=state.pointer("/activity/onlineStatus").and_then(Value::as_str).unwrap_or("unknown");
    let source_status=match online {"online"=>"ok","cached"=>"warning","offline"=>"error",_=>"unknown"};
    Json(json!({"ok":true,"checkedAt":chrono::Utc::now().to_rfc3339(),"checks":[
      {"id":"meeting","status":if program_count>0{"ok"}else{"error"},"label":"Dados da reunião","detail":if program_count>0{format!("{program_count} parte(s) carregada(s)")}else{"Nenhuma semana carregada".into()}},
      {"id":"cache","status":if media.is_empty(){"unknown"}else if missing>0{"warning"}else{"ok"},"label":"Mídias oficiais","detail":format!("{} mídia(s); {missing} indisponível(is)",media.len())},
      {"id":"source","status":source_status,"label":"Fonte e cache","detail":format!("Estado da fonte: {online}")},
      {"id":"speakers","status":if named>0{"ok"}else{"warning"},"label":"Oradores","detail":format!("{named} pessoa(s) cadastrada(s)")},
      {"id":"server","status":"ok","label":"Servidor local","detail":"Painel e API disponíveis"},
      {"id":"obs","status":"unknown","label":"OBS Studio","detail":"A conexão do OBS não é verificável por esta instalação"}
    ]}))
}


#[derive(serde::Deserialize)]
struct MediaDownloadRequest { items: Vec<MediaDownloadItem> }

#[derive(serde::Deserialize)]
struct MediaDownloadItem { id: Option<String>, title: Option<String>, url: String }

async fn get_media_library(State(ctx): State<ServerContext>) -> Json<Value> {
    let snapshot = ctx.app.snapshot().await;
    let official = snapshot.pointer("/meeting/mediaLibrary").and_then(Value::as_array).cloned().unwrap_or_default();
    let custom = snapshot.get("mediaItems").and_then(Value::as_array).cloned().unwrap_or_default();
    let count = official.len() + custom.len();
    Json(json!({"ok":true,"official":official,"custom":custom,"count":count,"source":"state"}))
}

async fn post_media_library_rebuild(State(ctx): State<ServerContext>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let snapshot = ctx.app.snapshot().await;
    let meeting = snapshot.get("meeting").ok_or_else(|| api_error("Nenhuma reunião está carregada.".into()))?;
    let library = build_official_media_library(meeting);
    let count = library.len();
    let updated = ctx.app.set_official_media_library(library.clone()).await.map_err(api_error)?;
    publish_state(&ctx, &updated);

    // A biblioteca oficial é a fonte da seleção automática. Só vídeos HTTPS
    // hospedados na CDN oficial entram na fila; imagens e URLs externas ficam
    // disponíveis remotamente sem serem baixadas por este worker.
    let auto_download_enabled = updated.pointer("/settings/mediaDownloadEnabled").and_then(Value::as_bool).unwrap_or(true);
    let mut seen_urls = std::collections::HashSet::new();
    let download_items = library.iter().filter(|item| {
        auto_download_enabled
            && item.get("type").and_then(Value::as_str) == Some("video")
            && item.get("localUrl").and_then(Value::as_str).unwrap_or("").is_empty()
            && item.get("url").and_then(Value::as_str).and_then(|raw| reqwest::Url::parse(raw).ok())
                .map(|url| is_jw_cdn_url(&url)).unwrap_or(false)
    }).filter_map(|item| {
        let url = item.get("url").and_then(Value::as_str).unwrap_or("");
        if !seen_urls.insert(url.to_string()) { return None; }
        Some(MediaDownloadItem {
            id: item.get("id").and_then(Value::as_str).map(str::to_string),
            title: item.get("title").and_then(Value::as_str).map(str::to_string),
            url: url.to_string(),
        })
    }).take(100).collect::<Vec<_>>();
    let queue = if download_items.is_empty() {
        json!({"ok":true,"status":"idle","fileCount":0,"message":if auto_download_enabled {"Nenhum vídeo oficial elegível precisa ser baixado."} else {"Download automático desativado nas configurações."}})
    } else {
        match post_media_download(State(ctx.clone()), Json(MediaDownloadRequest { items: download_items })).await {
            Ok(response) => response.0,
            Err((status, body)) => json!({"ok":false,"status":status.as_u16(),"error":body.0}),
        }
    };
    Ok(Json(json!({"ok":true,"state":updated,"mediaLibrary":library,"count":count,"resolver":"rust-media-library-v2","downloadQueue":queue})))
}

fn build_official_media_library(meeting: &Value) -> Vec<Value> {
    if !meeting.is_object() { return Vec::new(); }
    let meeting_type = meeting.get("type").and_then(Value::as_str).unwrap_or("midweek");
    let publication_title = meeting.pointer("/publication/title").or_else(|| meeting.pointer("/publication/period")).and_then(Value::as_str).unwrap_or("");
    let collection_title = if meeting_type == "weekend" { "A Sentinela" } else { publication_title };
    let mut items: Vec<Value> = Vec::new();
    let mut seen = std::collections::HashSet::<String>::new();

    let mut add = |id: String, source_id: String, title: String, url: String, media_type: &str, poster: String,
                   part_id: String, material_id: String, document_id: String, role: &str, source_url: String,
                   canonical_url: String, source_order: i64, duration: f64, mut context: Value| {
        let canonical = if !canonical_url.is_empty() { canonical_url.as_str() } else { url.as_str() };
        let dedupe = if role == "song" { format!("song|{id}") } else { format!("media|{media_type}|{canonical}") };
        if id.is_empty() || url.is_empty() { return; }
        if !seen.insert(dedupe) {
            // A normalized media record can be followed by a compatibility
            // field carrying metadata (especially videoPoster). Merge useful
            // metadata instead of dropping it with the duplicate URL.
            if role != "song" {
                if let Some(existing) = items.iter_mut().find(|entry| {
                    entry.get("type").and_then(Value::as_str) == Some(media_type)
                        && entry.get("canonicalUrl").and_then(Value::as_str).filter(|v| !v.is_empty()).unwrap_or_else(|| entry.get("url").and_then(Value::as_str).unwrap_or("")) == canonical
                }) {
                    if existing.get("poster").and_then(Value::as_str).unwrap_or("").is_empty() && !poster.is_empty() { existing["poster"] = json!(poster); }
                    if existing.get("title").and_then(Value::as_str).unwrap_or("").is_empty() && !title.is_empty() { existing["title"] = json!(title); }
                    if existing.get("duration").and_then(Value::as_f64).unwrap_or(0.0) <= 0.0 && duration > 0.0 { existing["duration"] = json!(duration); }
                }
            }
            return;
        }
        if !context.is_object() { context = json!({}); }
        let sort_order = items.len();
        let mut entry = json!({
            "id":format!("official-{id}"),"sourceId":source_id,"type":media_type,"source":"official",
            "url":&url,"poster":if poster.is_empty() && media_type == "image" { url.clone() } else { poster },
            "title":title,"duration":duration.max(0.0),"sortOrder":sort_order,"displayOrder":sort_order,
            "partId":part_id,"materialId":material_id,"documentId":document_id,"role":role,
            "available":true,"warning":"","sourceUrl":source_url,
            "canonicalUrl":canonical_url,"collectionTitle":collection_title,"meetingType":meeting_type,
            "publicationTitle":publication_title,"editorialOrder":source_order,"sourceOrder":source_order,
            "resolvedAt":meeting.get("fetchedAt").and_then(Value::as_str).unwrap_or(""),
            "resolverVersion":"rust-media-library-v1"
        });
        if let Some(obj) = entry.as_object_mut() {
            if let Some(ctx) = context.as_object() { for (key,value) in ctx { obj.insert(key.clone(),value.clone()); } }
        }
        items.push(entry);
    };

    if let Some(program) = meeting.get("program").and_then(Value::as_array) {
        for part in program {
            let part_id = part.get("id").and_then(Value::as_str).unwrap_or("").to_string();
            let part_title = part.get("title").and_then(Value::as_str).unwrap_or("").to_string();
            let document_id = part.pointer("/study/documentId").and_then(Value::as_str).unwrap_or("").to_string();
            let source_url = part.pointer("/study/sourceUrl").and_then(Value::as_str).or_else(||meeting.get("sourceUrl").and_then(Value::as_str)).unwrap_or("").to_string();
            let part_order = part.get("editorialOrder").or_else(||part.get("sourceOrder")).and_then(Value::as_i64).unwrap_or_else(||part.get("number").and_then(Value::as_i64).unwrap_or(0)*100_000);
            let has_part_media = part.get("media").and_then(Value::as_array).map(|a| !a.is_empty()).unwrap_or(false);
            let has_study_media = part.pointer("/study/materials").and_then(Value::as_array).map(|materials| materials.iter().any(|m| {
                m.get("images").and_then(Value::as_array).map(|a| !a.is_empty()).unwrap_or(false)
                    || m.get("media").and_then(Value::as_array).map(|a| !a.is_empty()).unwrap_or(false)
                    || m.get("imagePath").and_then(Value::as_str).map(|v| !v.is_empty()).unwrap_or(false)
                    || m.get("videoUrl").and_then(Value::as_str).map(|v| !v.is_empty()).unwrap_or(false)
            })).unwrap_or(false);
            let base_context = json!({"sectionKey":part.get("sectionKey").cloned().unwrap_or(Value::Null),"sectionTitle":part.get("section").cloned().unwrap_or(Value::Null),"partNumber":part.get("number").cloned().unwrap_or(Value::Null),"partTitle":&part_title,"paragraph":""});
            if let Some(study) = part.get("study") {
                if let Some(materials) = study.get("materials").and_then(Value::as_array) {
                    for (mi, material) in materials.iter().enumerate() {
                        let material_id = format!("{part_id}-material-{}",mi+1);
                        let material_title = ["book","chapter","subject","title"].iter().filter_map(|k|material.get(*k).and_then(Value::as_str)).filter(|s|!s.is_empty()).collect::<Vec<_>>().join(" - ");
                        let material_title = if material_title.is_empty() { part_title.clone() } else { material_title };
                        let material_source = material.get("sourceUrl").and_then(Value::as_str).unwrap_or(&source_url).to_string();
                        if let Some(images) = material.get("images").and_then(Value::as_array) {
                            for (ii,image) in images.iter().enumerate() {
                                let url = ["path","imagePath","url","src","dataSrc","largeUrl","highResolutionUrl"].iter().find_map(|k|image.get(*k).and_then(Value::as_str)).unwrap_or("").to_string();
                                if url.is_empty() { continue; }
                                let canonical = image.get("canonicalUrl").and_then(Value::as_str).unwrap_or("").to_string();
                                let title = image.get("title").or_else(||image.get("caption")).and_then(Value::as_str).unwrap_or(&material_title).to_string();
                                let context=json!({"sectionKey":base_context["sectionKey"],"sectionTitle":base_context["sectionTitle"],"partNumber":base_context["partNumber"],"partTitle":&part_title,"bookTitle":material.get("book").cloned().unwrap_or(Value::Null),"materialTitle":&material_title,"materialKind":if material.get("chapter").is_some(){"chapter"}else{"material"},"materialIndex":mi+1,"groupId":&material_id,"groupTitle":&material_title,"groupOrder":mi+1,"paragraphId":image.get("paragraph").or_else(||image.get("dataPid")).cloned().unwrap_or(Value::Null),"description":image.get("description").or_else(||image.get("alt")).cloned().unwrap_or(Value::Null),"referenceText":image.get("referenceText").or_else(||image.get("reference")).cloned().unwrap_or(Value::Null),"occurrence":ii+1});
                                add(format!("{material_id}:image:{}",ii+1),format!("{material_id}:image:{}",ii+1),title,url,"image",String::new(),part_id.clone(),material_id.clone(),material.get("documentId").and_then(Value::as_str).unwrap_or(&document_id).to_string(),"study-image",material_source.clone(),canonical,part_order+1000+(mi as i64)*100+ii as i64,0.0,context);
                            }
                        }
                        let has_material_images = material.get("images").and_then(Value::as_array).map(|a| !a.is_empty()).unwrap_or(false);
                        if !has_material_images {
                            if let Some(url) = material.get("imagePath").and_then(Value::as_str).filter(|v| !v.is_empty()) {
                                let context=json!({"sectionKey":base_context["sectionKey"],"sectionTitle":base_context["sectionTitle"],"partNumber":base_context["partNumber"],"partTitle":&part_title,"bookTitle":material.get("book").cloned().unwrap_or(Value::Null),"materialTitle":&material_title,"materialKind":"material","materialIndex":mi+1,"groupId":&material_id,"groupTitle":&material_title,"groupOrder":mi+1,"occurrence":1});
                                add(format!("{material_id}:image:1"),format!("{material_id}:image:1"),material_title.clone(),url.to_string(),"image",String::new(),part_id.clone(),material_id.clone(),material.get("documentId").and_then(Value::as_str).unwrap_or(&document_id).to_string(),"study-image",material_source.clone(),String::new(),part_order+1000+(mi as i64)*100,0.0,context);
                            }
                        }
                        let mut has_material_video = false;
                        if let Some(media) = material.get("media").and_then(Value::as_array) {
                            for (vi,video) in media.iter().filter(|v|v.get("type").and_then(Value::as_str)==Some("video")).enumerate() {
                                has_material_video = true;
                                let url=video.get("url").or_else(||video.get("videoUrl")).and_then(Value::as_str).unwrap_or("").to_string();
                                let canonical=video.get("canonicalUrl").and_then(Value::as_str).unwrap_or("").to_string();
                                let title=video.get("title").or_else(||video.get("description")).and_then(Value::as_str).unwrap_or(&material_title).to_string();
                                let context=json!({"sectionKey":base_context["sectionKey"],"sectionTitle":base_context["sectionTitle"],"partNumber":base_context["partNumber"],"partTitle":&part_title,"materialTitle":&material_title,"materialIndex":mi+1,"groupId":&material_id,"groupTitle":&material_title,"groupOrder":mi+1,"paragraphId":video.get("paragraph").or_else(||video.get("dataPid")).cloned().unwrap_or(Value::Null),"description":video.get("description").or_else(||video.get("caption")).cloned().unwrap_or(Value::Null),"occurrence":vi+1});
                                add(format!("{material_id}:video:{}",vi+1),format!("{material_id}:video:{}",vi+1),title,url,"video",video.get("poster").and_then(Value::as_str).unwrap_or("").to_string(),part_id.clone(),material_id.clone(),material.get("documentId").and_then(Value::as_str).unwrap_or(&document_id).to_string(),"study-video",material_source.clone(),canonical,part_order+(mi as i64)*10000+5000+vi as i64,0.0,context);
                            }
                        }
                        if !has_material_video {
                            if let Some(url) = material.get("videoUrl").and_then(Value::as_str).filter(|v| !v.is_empty()) {
                                let context=json!({"sectionKey":base_context["sectionKey"],"sectionTitle":base_context["sectionTitle"],"partNumber":base_context["partNumber"],"partTitle":&part_title,"materialTitle":&material_title,"materialIndex":mi+1,"groupId":&material_id,"groupTitle":&material_title,"groupOrder":mi+1,"occurrence":1});
                                add(format!("{material_id}:video"),format!("{material_id}:video"),material_title.clone(),url.to_string(),"video",material.get("videoPoster").and_then(Value::as_str).unwrap_or("").to_string(),part_id.clone(),material_id.clone(),material.get("documentId").and_then(Value::as_str).unwrap_or(&document_id).to_string(),"study-video",material_source.clone(),String::new(),part_order+(mi as i64)*10000+5000,0.0,context);
                            }
                        }
                    }
                }
            }
            if let Some(media) = part.get("media").and_then(Value::as_array) {
                for (mi,item) in media.iter().enumerate() {
                    let raw_type= item.get("type").and_then(Value::as_str).or_else(||item.get("kind").and_then(Value::as_str)).unwrap_or("image");
                    let media_type=if raw_type=="video"{"video"}else{"image"};
                    let url=["path","imagePath","url","src","dataSrc","largeUrl","highResolutionUrl","videoUrl"].iter().find_map(|k|item.get(*k).and_then(Value::as_str)).unwrap_or("").to_string();
                    let canonical=item.get("canonicalUrl").and_then(Value::as_str).unwrap_or("").to_string();
                    let role=if media_type=="video"{"video"}else{"illustration"};
                    let title=item.get("title").or_else(||item.get("description")).and_then(Value::as_str).unwrap_or(&part_title).to_string();
                    let order=item.get("sourceOrder").or_else(||item.get("order")).and_then(Value::as_i64).unwrap_or(part_order+mi as i64);
                    let context=json!({"sectionKey":base_context["sectionKey"],"sectionTitle":base_context["sectionTitle"],"partNumber":base_context["partNumber"],"partTitle":&part_title,"paragraphId":item.get("paragraph").or_else(||item.get("dataPid")).cloned().unwrap_or(Value::Null),"description":item.get("description").or_else(||item.get("alt")).cloned().unwrap_or(Value::Null),"groupTitle":item.get("groupTitle").or_else(||item.get("collectionTitle")).cloned().unwrap_or(Value::Null),"referenceText":item.get("referenceText").or_else(||item.get("reference")).cloned().unwrap_or(Value::Null),"occurrence":mi+1});
                    add(format!("{part_id}:media:{}",mi+1),format!("{part_id}:media:{}",mi+1),title,url,media_type,item.get("poster").or_else(||item.get("videoPoster")).and_then(Value::as_str).unwrap_or("").to_string(),part_id.clone(),String::new(),document_id.clone(),role,item.get("sourceUrl").and_then(Value::as_str).unwrap_or(&source_url).to_string(),canonical,order,0.0,context);
                }
            }
            // Some parser generations expose media in the dedicated `images`,
            // `videoUrl` and `videoPoster` fields without duplicating it in
            // `part.media`. Include those compatibility fields explicitly;
            // the library's canonical-URL dedupe prevents duplicate entries.
            if let Some(images) = part.get("images").and_then(Value::as_array) {
                for (ii, image) in images.iter().enumerate() {
                    let url = ["path","imagePath","url","src","dataSrc","largeUrl","highResolutionUrl"]
                        .iter().find_map(|key| image.get(*key).and_then(Value::as_str)).unwrap_or("");
                    if url.is_empty() { continue; }
                    let title = image.get("title").or_else(||image.get("caption")).or_else(||image.get("description"))
                        .and_then(Value::as_str).unwrap_or(&part_title).to_string();
                    let order = image.get("sourceOrder").or_else(||image.get("order")).and_then(Value::as_i64).unwrap_or(part_order + ii as i64);
                    add(format!("{part_id}:image-fallback:{}",ii+1),format!("{part_id}:image-fallback:{}",ii+1),title,url.to_string(),"image",String::new(),part_id.clone(),String::new(),document_id.clone(),"illustration",source_url.clone(),image.get("canonicalUrl").and_then(Value::as_str).unwrap_or("").to_string(),order,0.0,base_context.clone());
                }
            }
            if let Some(url) = part.get("videoUrl").and_then(Value::as_str).filter(|value| !value.is_empty()) {
                add(format!("{part_id}:video-fallback"),format!("{part_id}:video-fallback"),part_title.clone(),url.to_string(),"video",part.get("videoPoster").and_then(Value::as_str).unwrap_or("").to_string(),part_id.clone(),String::new(),document_id.clone(),"video",source_url.clone(),String::new(),part_order + 5000,0.0,base_context.clone());
            }
            if !has_part_media && !has_study_media {
                let fallback=part.pointer("/study/imagePath").or_else(||part.get("imagePath")).and_then(Value::as_str).unwrap_or("");
                if !fallback.is_empty() { add(format!("{part_id}:image"),format!("{part_id}:image"),part_title.clone(),fallback.to_string(),"image",String::new(),part_id.clone(),String::new(),document_id.clone(),"illustration",source_url.clone(),String::new(),part_order,0.0,base_context.clone()); }
            }
        }
    }
    let songs = [meeting.get("openingSong"), meeting.get("songs"), meeting.pointer("/watchtower/songs")];
    let mut occurrence=0usize;
    for group in songs {
        let records: Vec<&Value> = match group { Some(Value::Array(a))=>a.iter().collect(),Some(v) if !v.is_null()=>vec![v],_=>Vec::new() };
        for song in records {
            occurrence+=1;
            let number=song.get("number").or_else(||song.get("track")).and_then(|v|v.as_i64().map(|n|n.to_string()).or_else(||v.as_str().map(str::to_string))).unwrap_or_default();
            let title=song.get("title").or_else(||song.get("label")).and_then(Value::as_str).map(str::to_string).unwrap_or_else(||if number.is_empty(){String::new()}else{format!("Cântico {number}")});
            let url=song.get("videoUrl").or_else(||song.get("url")).and_then(Value::as_str).unwrap_or("").to_string();
            if number.is_empty() || url.is_empty() { continue; }
            let order=song.get("sourceOrder").or_else(||song.get("order")).and_then(Value::as_i64).unwrap_or(2_100_000_000+occurrence as i64);
            let context=json!({"groupId":"songs","groupTitle":"Cânticos","groupOrder":occurrence,"occurrence":occurrence,"sourcePosition":order,"displayOrder":order});
            add(format!("song:{occurrence}:{number}"),format!("song:{occurrence}:{number}"),title,url,"video",song.get("videoPoster").or_else(||song.get("poster")).and_then(Value::as_str).unwrap_or("").to_string(),"songs".into(),String::new(),String::new(),"song",song.get("sourceUrl").and_then(Value::as_str).unwrap_or("").to_string(),String::new(),order,song.get("duration").and_then(Value::as_f64).unwrap_or(0.0),context);
        }
    }
    if let Some(watchtower)=meeting.get("watchtower") {
        let records=watchtower.get("media").and_then(Value::as_array).cloned().unwrap_or_else(||watchtower.get("images").and_then(Value::as_array).cloned().unwrap_or_default());
        for (index,item) in records.iter().enumerate() {
            let raw_type=item.get("type").and_then(Value::as_str).unwrap_or("image");
            let media_type=if raw_type=="video"{"video"}else{"image"};
            let url=["url","path","imagePath","videoUrl"].iter().find_map(|k|item.get(*k).and_then(Value::as_str)).unwrap_or("").to_string();
            let title=item.get("title").or_else(||item.get("description")).and_then(Value::as_str).or_else(||watchtower.get("title").and_then(Value::as_str)).unwrap_or("").to_string();
            let role=if media_type=="video"{"watchtower-video"}else{"watchtower-article"};
            let order=item.get("sourceOrder").or_else(||item.get("editorialOrder")).or_else(||item.get("order")).and_then(Value::as_i64).unwrap_or(100000+index as i64);
            let context=json!({"sectionTitle":"ESTUDO DE A SENTINELA","partNumber":2,"partTitle":watchtower.get("title"),"bookTitle":"A Sentinela","materialTitle":watchtower.get("title"),"materialKind":"article","materialIndex":1,"groupId":"watchtower-article","groupTitle":&title,"groupOrder":index+1});
            add(format!("watchtower:article:{media_type}:{}",index+1),format!("watchtower:article:{media_type}:{}",index+1),title,url,media_type,item.get("poster").or_else(||item.get("videoPoster")).and_then(Value::as_str).unwrap_or("").to_string(),"weekend-study".into(),String::new(),watchtower.get("docId").and_then(Value::as_str).unwrap_or("").to_string(),role,item.get("sourceUrl").or_else(||item.get("source")).and_then(Value::as_str).unwrap_or("").to_string(),item.get("canonicalUrl").and_then(Value::as_str).unwrap_or("").to_string(),order,0.0,context);
        }
        let cover=watchtower.get("coverPath").and_then(Value::as_str).unwrap_or("");
        if !cover.is_empty() { add("watchtower:cover:image".into(),"watchtower:cover:image".into(),"Capa de A Sentinela".into(),cover.into(),"image","".into(),"weekend-study".into(),String::new(),watchtower.get("docId").and_then(Value::as_str).unwrap_or("").into(),"watchtower-cover",watchtower.get("issueUrl").and_then(Value::as_str).unwrap_or("").into(),String::new(),2_147_483_646,0.0,json!({"sectionTitle":"ESTUDO DE A SENTINELA","partNumber":2,"bookTitle":"A Sentinela","materialTitle":"Edição de estudo","materialKind":"issue","groupId":"watchtower-cover","groupTitle":"Edição de estudo"})); }
    }
    items.sort_by_key(|item| item.get("editorialOrder").and_then(Value::as_i64).unwrap_or(i64::MAX));
    for (index,item) in items.iter_mut().enumerate() { item["sortOrder"]=json!(index); item["displayOrder"]=json!(index); }
    items
}

async fn get_media_download_status(State(ctx): State<ServerContext>) -> Json<Value> {
    let snapshot = ctx.app.snapshot().await;
    Json(json!({"ok":true,"download":snapshot.get("mediaDownload").cloned().unwrap_or(json!({"status":"idle","percent":0,"etaSeconds":-1,"fileIndex":0,"fileCount":0,"title":"","message":""}))}))
}

async fn post_media_download(
    State(ctx): State<ServerContext>,
    Json(request): Json<MediaDownloadRequest>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    if request.items.is_empty() || request.items.len() > 100 {
        return Err((StatusCode::BAD_REQUEST, Json(json!({"ok":false,"code":"invalidMediaBatch","error":"Envie de 1 a 100 mídias por solicitação."}))));
    }
    if request.items.iter().any(|item| item.url.len() > 4096 || item.id.as_ref().map(|v| v.len() > 256).unwrap_or(false) || item.title.as_ref().map(|v| v.len() > 512).unwrap_or(false)) {
        return Err((StatusCode::BAD_REQUEST, Json(json!({"ok":false,"code":"invalidMediaMetadata","error":"URL, identificador ou título excede o limite permitido."}))));
    }
    for item in &request.items {
        let parsed = reqwest::Url::parse(&item.url).map_err(|_| api_error("URL de mídia inválida.".into()))?;
        if !is_jw_cdn_url(&parsed) { return Err(api_error("A mídia deve usar HTTPS em um domínio oficial jw-cdn.org.".into())); }
        legacy_media_file_name(&item.url).map_err(api_error)?;
    }
    let guard = ctx.media_download_lock.clone().try_lock_owned().map_err(|_| (StatusCode::CONFLICT, Json(json!({"ok":false,"code":"mediaDownloadRunning","error":"Já existe uma fila de download em execução."}))))?;
    let snapshot = ctx.app.snapshot().await;
    if snapshot.pointer("/mediaDownload/status").and_then(Value::as_str) == Some("running") {
        return Err((StatusCode::CONFLICT, Json(json!({"ok":false,"code":"mediaDownloadRunning","error":"Já existe uma fila de download em execução."}))));
    }
    let job_id = format!("media-{}", chrono::Utc::now().timestamp_millis());
    let count = request.items.len();
    let initial = json!({"jobId":job_id,"status":"running","percent":0,"etaSeconds":-1,"fileIndex":0,"fileCount":count,"title":"","message":"Preparando o download das mídias...","bytes":0,"totalBytes":0,"speedBytesPerSecond":0});
    let updated = ctx.app.set_media_download(initial).await.map_err(api_error)?;
    publish_state(&ctx, &updated);
    let worker_ctx = ctx.clone();
    let response_job_id = job_id.clone();
    tokio::spawn(async move {
        let _job_guard = guard;
        let root = PathBuf::from(env::var("MEETINGPANEL_ROOT").unwrap_or_else(|_| ".".into()));
        let cache_root = env::var("MEETINGPANEL_CACHE_DIR").map(PathBuf::from).unwrap_or_else(|_| root.join("cache"));
        let media_dir = cache_root.join("shared/media");
        let mut failures: Vec<String> = Vec::new();
        let mut succeeded = 0usize;
        let total = request.items.len();
        let client = match reqwest::Client::builder().connect_timeout(Duration::from_secs(20)).timeout(Duration::from_secs(600))
            .user_agent("MeetingPanel/1.1 (official media downloader)")
            .redirect(reqwest::redirect::Policy::custom(|attempt| {
                if is_jw_cdn_url(attempt.url()) && attempt.previous().len() < 5 { attempt.follow() } else { attempt.stop() }
            })).build() {
            Ok(client) => client,
            Err(error) => {
                let value=json!({"status":"error","percent":0,"etaSeconds":-1,"fileIndex":0,"fileCount":total,"title":"","message":format!("Não foi possível preparar o cliente HTTP: {error}")});
                if let Ok(state)=worker_ctx.app.set_media_download(value).await { publish_state(&worker_ctx,&state); }
                return;
            }
        };
        if let Err(error)=tokio::fs::create_dir_all(&media_dir).await {
            let value=json!({"status":"error","percent":0,"etaSeconds":-1,"fileIndex":0,"fileCount":total,"title":"","message":format!("Cache de mídia indisponível: {error}")});
            if let Ok(state)=worker_ctx.app.set_media_download(value).await { publish_state(&worker_ctx,&state); }
            return;
        }
        let started=std::time::Instant::now();
        for (index,item) in request.items.into_iter().enumerate() {
            let title=item.title.clone().unwrap_or_else(||format!("Mídia {}",index+1));
            let result=download_official_media(&client,&media_dir,&item.url,item.id.as_deref().unwrap_or(""),&title).await;
            match result {
                Ok((file_name, bytes, reused)) => {
                    succeeded += 1;
                    // Mantém a URL oficial intacta como fallback e acrescenta
                    // um endereço servido pelo próprio servidor local.
                    let local_url = format!("/cache/shared/media/{file_name}");
                    if let Ok(state) = worker_ctx.app.apply_media_cache_result(
                        &item.url,
                        item.id.as_deref(),
                        &format!("shared/media/{file_name}"),
                        &local_url,
                        bytes,
                        reused,
                    ).await {
                        publish_state(&worker_ctx, &state);
                    }
                }
                Err(error) => failures.push(format!("{title}: {error}")),
            }
            let finished=index+1;
            let percent=((finished*100)/total.max(1)) as u64;
            let _elapsed=started.elapsed();
            let status=if finished==total { if failures.is_empty(){"done"}else{"error"} } else {"running"};
            let message=if failures.is_empty(){if status=="done"{"Mídias salvas neste computador.".to_string()}else{format!("Baixando mídias ({finished} de {total})")}}else{format!("Falhas: {}",failures.join("; "))};
            let value=json!({"jobId":job_id,"status":status,"percent":percent,"etaSeconds":if status=="done"{0}else{-1},"fileIndex":finished,"fileCount":total,"title":if status=="done"{String::new()}else{title},"message":message,"succeeded":succeeded,"failed":failures.len(),"failures":failures});
            if let Ok(state)=worker_ctx.app.set_media_download(value).await { publish_state(&worker_ctx,&state); }
        }
    });
    Ok(Json(json!({"ok":true,"jobId":response_job_id,"status":"running","fileCount":count,"message":"A fila de download foi iniciada em segundo plano."})))
}

fn is_jw_cdn_url(url: &reqwest::Url) -> bool {
    url.scheme() == "https" && url.port_or_known_default() == Some(443)
        && url.username().is_empty() && url.password().is_none()
        && url.host_str().map(|host| host == "jw-cdn.org" || host.ends_with(".jw-cdn.org")).unwrap_or(false)
}

fn legacy_media_file_name(raw_url: &str) -> Result<String, String> {
    let url = reqwest::Url::parse(raw_url).map_err(|_| "URL de mídia inválida.".to_string())?;
    if !is_jw_cdn_url(&url) { return Err("A mídia deve usar HTTPS em um domínio oficial jw-cdn.org.".into()); }
    let leaf = url.path_segments().and_then(|mut parts| parts.next_back()).unwrap_or("");
    let extension = leaf.rsplit('.').next().unwrap_or("").to_ascii_lowercase();
    if !["mp4", "m4v", "webm"].contains(&extension.as_str()) { return Err("Formato de mídia não suportado; esperado MP4, M4V ou WebM.".into()); }
    let safe_leaf: String = leaf.chars().map(|c| if c.is_ascii_alphanumeric() || ".-_".contains(c) { c } else { '_' }).collect();
    let digest = Sha1::digest(url.path().as_bytes());
    Ok(format!("{}-{}", hex::encode(&digest[..4]), safe_leaf))
}

async fn download_official_media(
    client: &reqwest::Client, directory: &std::path::Path, raw_url: &str, id: &str, title: &str,
) -> Result<(String, u64, bool), String> {
    let file_name = legacy_media_file_name(raw_url)?;
    let destination = directory.join(&file_name);
    if let Ok(metadata) = tokio::fs::metadata(&destination).await {
        if metadata.len() > 12 && metadata.len() <= 1_610_612_736 && valid_video_header(&destination).await {
            return Ok((file_name, metadata.len(), true));
        }
    }
    let url = reqwest::Url::parse(raw_url).map_err(|_| "URL de mídia inválida.".to_string())?;
    let response = client.get(url).send().await.map_err(|e| format!("Falha ao baixar mídia: {e}"))?;
    if !is_jw_cdn_url(response.url()) { return Err("O download foi redirecionado para um host não autorizado.".into()); }
    if !response.status().is_success() { return Err(format!("Servidor oficial respondeu HTTP {}.", response.status())); }
    const MAX_BYTES: u64 = 1_610_612_736;
    if response.content_length().map(|n| n > MAX_BYTES).unwrap_or(false) { return Err("A mídia excede o limite de 1,5 GiB.".into()); }
    let temporary = directory.join(format!("{file_name}.part"));
    let mut output = tokio::fs::File::create(&temporary).await.map_err(|e| format!("Não foi possível criar arquivo temporário: {e}"))?;
    let mut stream = response.bytes_stream();
    let mut total = 0u64;
    let mut header = Vec::with_capacity(16);
    let mut failed = None;
    while let Some(chunk) = stream.next().await {
        let chunk = match chunk { Ok(bytes) => bytes, Err(e) => { failed=Some(format!("Download interrompido: {e}")); break; } };
        total = total.saturating_add(chunk.len() as u64);
        if total > MAX_BYTES { failed=Some("A mídia excede o limite de 1,5 GiB.".into()); break; }
        if header.len() < 16 { let take=(16-header.len()).min(chunk.len()); header.extend_from_slice(&chunk[..take]); }
        if let Err(e) = output.write_all(&chunk).await { failed=Some(format!("Falha ao gravar mídia: {e}")); break; }
    }
    if let Err(e) = output.flush().await { failed=Some(format!("Falha ao finalizar mídia: {e}")); }
    drop(output);
    if let Some(error) = failed { let _=tokio::fs::remove_file(&temporary).await; return Err(error); }
    if total <= 12 || !valid_video_signature(&header) {
        let _=tokio::fs::remove_file(&temporary).await;
        return Err("O arquivo recebido não possui assinatura válida de vídeo MP4/WebM.".into());
    }
    if tokio::fs::metadata(&destination).await.is_ok() { tokio::fs::remove_file(&destination).await.map_err(|e| format!("Não foi possível substituir cache inválido: {e}"))?; }
    tokio::fs::rename(&temporary, &destination).await.map_err(|e| { let _=std::fs::remove_file(&temporary); format!("Não foi possível publicar a mídia no cache: {e}") })?;
    let sidecar = json!({"id":id,"title":title,"sourceUrl":raw_url,"bytes":total,"downloadedAt":chrono::Utc::now().to_rfc3339()});
    let sidecar_path = destination.with_file_name(format!("{file_name}.json"));
    let _=tokio::fs::write(sidecar_path, serde_json::to_vec_pretty(&sidecar).unwrap_or_default()).await;
    Ok((file_name,total,false))
}

fn valid_video_signature(header: &[u8]) -> bool {
    header.len() >= 12 && ((header.len() >= 8 && &header[4..8] == b"ftyp") || header.starts_with(&[0x1A, 0x45, 0xDF, 0xA3]))
}

async fn valid_video_header(path: &std::path::Path) -> bool {
    match tokio::fs::File::open(path).await {
        Ok(mut file) => { let mut header=[0u8;16]; use tokio::io::AsyncReadExt; file.read(&mut header).await.map(|n| valid_video_signature(&header[..n])).unwrap_or(false) }
        Err(_) => false,
    }
}

fn api_error(message: String) -> (StatusCode, Json<Value>) { (StatusCode::BAD_REQUEST, Json(json!({"ok":false,"code":"invalidRequest","error":message}))) }
fn publish_state(ctx: &ServerContext, updated: &Value) {
    let event=StateEvent { event_type:"state".into(), revision:updated.get("revision").and_then(Value::as_u64).unwrap_or(0), state:updated.clone() };
    let _=ctx.events.send(event);
}

async fn websocket(
    ws: WebSocketUpgrade,
    State(ctx): State<ServerContext>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| websocket_session(socket, ctx))
}

async fn websocket_session(mut socket: WebSocket, ctx: ServerContext) {
    let mut receiver = ctx.events.subscribe();
    let initial = ctx.app.snapshot().await;
    let revision = initial.get("revision").and_then(Value::as_u64).unwrap_or(0);
    let hello = json!({ "type": "state", "revision": revision, "state": initial });
    if socket.send(Message::Text(hello.to_string().into())).await.is_err() { return; }

    loop {
        tokio::select! {
            event = receiver.recv() => match event {
                Ok(event) => {
                    let payload = json!({ "type": event.event_type, "revision": event.revision, "state": event.state });
                    if socket.send(Message::Text(payload.to_string().into())).await.is_err() { break; }
                }
                Err(broadcast::error::RecvError::Lagged(_)) => {
                    let snapshot = ctx.app.snapshot().await;
                    let revision = snapshot.get("revision").and_then(Value::as_u64).unwrap_or(0);
                    let payload = json!({ "type": "state", "revision": revision, "state": snapshot, "resync": true });
                    if socket.send(Message::Text(payload.to_string().into())).await.is_err() { break; }
                }
                Err(broadcast::error::RecvError::Closed) => break,
            },
            incoming = socket.recv() => match incoming {
                Some(Ok(Message::Ping(bytes))) => { if socket.send(Message::Pong(bytes)).await.is_err() { break; } }
                Some(Ok(Message::Close(_))) | None => break,
                Some(Err(err)) => { error!(%err, "erro no WebSocket"); break; }
                _ => {}
            }
        }
    }
}

#[cfg(test)]
mod media_library_tests {
    use super::*;

    #[test]
    fn media_library_keeps_editorial_metadata_deduplicates_and_orders_items() {
        let meeting=json!({
            "type":"midweek","year":2026,"week":12,"fetchedAt":"2026-03-01T00:00:00Z",
            "publication":{"title":"Apostila"},
            "program":[{"id":"p1","number":1,"title":"Parte um","section":"TESOUROS","sectionKey":"treasures","editorialOrder":10,
                "media":[{"type":"image","url":"https://b.jw-cdn.org/a.jpg","title":"Imagem","sourceOrder":12},{"type":"image","url":"https://b.jw-cdn.org/a.jpg","title":"Duplicada","sourceOrder":13}],
                "study":{"documentId":"doc-1","materials":[{"book":"Livro","chapter":"1","images":[{"path":"/cache/a.jpg","paragraph":"3","caption":"Figura"}],"media":[{"type":"video","url":"https://b.jw-cdn.org/v.mp4","title":"Vídeo"}]}]}}],
            "openingSong":{"number":12,"title":"Canção","videoUrl":"https://b.jw-cdn.org/song.mp4","duration":120},
            "songs":[{"number":13,"title":"Outra","videoUrl":"https://b.jw-cdn.org/song2.mp4"}],
            "watchtower":null
        });
        let library=build_official_media_library(&meeting);
        assert_eq!(library.len(),5);
        assert_eq!(library[0]["role"],"illustration");
        assert_eq!(library[1]["role"],"study-image");
        assert_eq!(library[1]["paragraphId"],"3");
        assert_eq!(library[2]["role"],"study-video");
        assert_eq!(library[3]["role"],"song");
        assert_eq!(library[3]["duration"],120.0);
        assert_eq!(library[4]["role"],"song");
        assert_eq!(library[0]["source"],"official");
    }

    #[test]
    fn media_library_supports_legacy_material_and_watchtower_fallback_fields() {
        let meeting=json!({
            "type":"weekend","program":[{"id":"study","number":2,"title":"Estudo","study":{"materials":[{"title":"Artigo","imagePath":"/cache/material.jpg","videoUrl":"https://b.jw-cdn.org/material.mp4","videoPoster":"/cache/poster.jpg"}]}}],
            "watchtower":{"title":"Estudo semanal","docId":"doc-2","images":[{"path":"/cache/wt-1.jpg"}],"coverPath":"/cache/cover.jpg","issueUrl":"https://wol.jw.org/issue"}
        });
        let library=build_official_media_library(&meeting);
        assert!(library.iter().any(|m|m["role"]=="study-image" && m["url"]=="/cache/material.jpg"));
        assert!(library.iter().any(|m|m["role"]=="study-video" && m["poster"]=="/cache/poster.jpg"));
        assert!(library.iter().any(|m|m["role"]=="watchtower-article"));
        assert!(library.iter().any(|m|m["role"]=="watchtower-cover"));
        assert!(library.iter().all(|m|m["collectionTitle"]=="A Sentinela"));
    }


    #[test]
    fn media_library_merges_part_images_and_video_fields_even_when_media_array_is_partial() {
        let meeting=json!({
            "type":"midweek","publication":{"title":"Apostila"},
            "program":[{
                "id":"part-7","number":7,"title":"Faça discípulos",
                "editorialOrder":700,
                "media":[{"type":"image","url":"https://wol.jw.org/img/in-media.jpg","title":"Imagem já normalizada"},{"type":"video","url":"https://b.jw-cdn.org/video/part-7.mp4","title":"Vídeo sem poster no registro principal"}],
                "images":[{"url":"https://wol.jw.org/img/from-images-array.jpg","title":"Imagem alternativa"}],
                "videoUrl":"https://b.jw-cdn.org/video/part-7.mp4",
                "videoPoster":"https://b.jw-cdn.org/img/part-7-poster.jpg"
            }]
        });
        let library=build_official_media_library(&meeting);
        assert!(library.iter().any(|item|item["url"]=="https://wol.jw.org/img/in-media.jpg"));
        assert!(library.iter().any(|item|item["url"]=="https://wol.jw.org/img/from-images-array.jpg"));
        let video=library.iter().find(|item|item["url"]=="https://b.jw-cdn.org/video/part-7.mp4").expect("video fallback missing");
        assert_eq!(video["type"],"video");
        assert_eq!(video["poster"],"https://b.jw-cdn.org/img/part-7-poster.jpg");
        assert_eq!(video["partId"],"part-7");
        assert_eq!(library.iter().filter(|item|item["url"]=="https://wol.jw.org/img/in-media.jpg").count(),1);
    }

    #[test]
    fn media_library_is_empty_for_missing_meeting_and_does_not_mutate_input() {
        assert!(build_official_media_library(&Value::Null).is_empty());
        let meeting=json!({"program":[],"mediaLibrary":[{"id":"preserve-me"}]});
        let _=build_official_media_library(&meeting);
        assert_eq!(meeting["mediaLibrary"][0]["id"],"preserve-me");
    }
}

#[cfg(test)]
mod catalog_tests {
    use super::*;

    #[test]
    fn media_cache_name_matches_legacy_path_hash_and_rejects_untrusted_hosts() {
        let url = "https://b.jw-cdn.org/a/b/song.mp4?x=1";
        let name = legacy_media_file_name(url).unwrap();
        let digest = Sha1::digest(b"/a/b/song.mp4");
        assert_eq!(name, format!("{}-song.mp4", hex::encode(&digest[..4])));
        assert!(legacy_media_file_name("https://example.com/song.mp4").is_err());
        assert!(legacy_media_file_name("http://b.jw-cdn.org/song.mp4").is_err());
        assert!(legacy_media_file_name("https://b.jw-cdn.org/song.exe").is_err());
    }

    #[test]
    fn study_image_signature_accepts_raster_formats_and_rejects_html_svg() {
        assert_eq!(image_format(b"\xff\xd8\xff\xe0"), Some(("jpg", "image/jpeg")));
        assert_eq!(image_format(b"\x89PNG\r\n\x1a\nrest"), Some(("png", "image/png")));
        assert_eq!(image_format(b"GIF89a"), Some(("gif", "image/gif")));
        assert_eq!(image_format(b"RIFF0000WEBP"), Some(("webp", "image/webp")));
        assert_eq!(image_format(b"<html>not an image</html>"), None);
        assert_eq!(image_format(b"<svg xmlns='http://www.w3.org/2000/svg'>"), None);
    }

    #[test]
    fn video_signature_accepts_mp4_and_webm_only() {
        assert!(valid_video_signature(b"0000ftypisom0000"));
        assert!(valid_video_signature(b"\x1A\x45\xDF\xA3\0\0\0\0\0\0\0\0"));
        assert!(!valid_video_signature(b"<html>bad response"));
    }

    #[test]
    fn weekly_listing_rejects_wrong_week_and_accepts_expected_article_path() {
        let html = r#"<p>Week 12, 2026</p><a href="/en/wol/d/r1/lp-e/2026123" class="today">Meeting</a>"#;
        assert!(weekly_listing_valid(html, 2026, 12, "en/wol", "r1/lp-e"));
        assert!(!weekly_listing_valid(html, 2026, 13, "en/wol", "r1/lp-e"));
        assert!(!weekly_listing_valid(html, 2026, 12, "pt/wol", "r5/lp-t"));
    }

    #[test]
    fn weekly_article_parser_builds_structural_program() {
        let profile = json!({"labels":{"song":"Song"},"semantic":{"sections":{"treasures":["TREASURES FROM GOD'S WORD"],"ministry":["APPLY YOURSELF TO THE FIELD MINISTRY"],"life":["LIVING AS CHRISTIANS"]},"songPatterns":["SONG"],"openingCommentsPatterns":[r"Opening\s+Comments"],"nonProgramPatterns":["SONG",r"Opening\s+Comments"]}});
        let html = "<h1>March 16-22</h1><p>Song 12</p><p>Opening Comments (1 min.)</p><h2>Isaiah 1-2</h2><h2>TREASURES FROM GOD'S WORD</h2><h3>1. Finding spiritual gems (10 min.)</h3><p>(10 min.) A short detail.</p><h2>APPLY YOURSELF TO THE FIELD MINISTRY</h2><h3>2. Initial call (3 min.)</h3><p>(3 min.) Demonstration.</p><p>Song 12</p>";
        let parsed = parse_weekly_meeting_preview(html, 2026, 12, &profile, "https://wol.jw.org/en/wol/d/r1/lp-e/2026123").unwrap();
        assert_eq!(parsed.0, "March 16-22");
        assert_eq!(parsed.1, "ISAIAH 1-2");
        assert_eq!(parsed.2.len(), 2);
        assert_eq!(parsed.2[0]["sectionKey"], "treasures");
        assert_eq!(parsed.2[0]["duration"], "10 min.");
        assert_eq!(parsed.2[1]["sectionKey"], "ministry");
        assert_eq!(parsed.3.len(), 2);
        assert_eq!(parsed.3[0]["number"], 12);
        assert_eq!(parsed.3[1]["occurrence"], 2);
        assert_eq!(parsed.4, 60);
    }

    #[test]
    fn weekly_parser_extracts_official_part_media_and_study_reference_without_claiming_resolution() {
        let html = r#"<h1>March 16-22</h1><h2>Isaiah 1-2</h2><h2>TREASURES FROM GOD'S WORD</h2><h3>1. Finding spiritual gems</h3><p>(10 min.) Detail.</p><img data-img-large-src="/img/lesson.jpg" alt="Lesson image"><video poster="/img/poster.jpg"><source src="https://b.jw-cdn.org/a/lesson.mp4" type="video/mp4"></video><a href="/en/wol/pc/r1/lp-e/2026123/0/0">Study material</a>"#;
        let profile = json!({"labels":{"song":"Song"},"semantic":{"sections":{"treasures":["TREASURES FROM GOD'S WORD"]},"songPatterns":["SONG"],"openingCommentsPatterns":[],"nonProgramPatterns":[]}});
        let parsed = parse_weekly_meeting_preview(html, 2026, 12, &profile, "https://wol.jw.org/en/wol/d/r1/lp-e/2026123").unwrap();
        let part = &parsed.2[0];
        assert_eq!(part["images"].as_array().unwrap().len(), 1);
        assert_eq!(part["media"].as_array().unwrap().len(), 2);
        assert!(part["imagePath"].as_str().unwrap().starts_with("https://wol.jw.org/"));
        assert!(part["videoUrl"].as_str().unwrap().starts_with("https://b.jw-cdn.org/"));
        assert_eq!(part["videoPoster"], "https://wol.jw.org/img/poster.jpg");
        assert_eq!(part["media"][1]["poster"], "https://wol.jw.org/img/poster.jpg");
        assert_eq!(part["study"], Value::Null);
        assert_eq!(part["studyReference"]["resolved"], false);
    }

    #[test]
    fn weekly_media_extraction_supports_lazy_loaded_image_video_and_poster_attributes() {
        let body = r#"<img data-original="/img/part.jpg" alt="Part image"><video data-poster="/img/poster.jpg"><source data-src="https://b.jw-cdn.org/media/part.mp4" type="video/mp4"></video>"#;
        let (media, images, _, video_url, video_poster, _) = extract_weekly_part_media(body, "https://wol.jw.org/en/wol/d/r1/lp-e/123", "part-2");
        assert_eq!(images.len(), 1);
        assert_eq!(media.len(), 2);
        assert!(video_url.ends_with("/media/part.mp4"));
        assert!(video_poster.ends_with("/img/poster.jpg"));
        assert_eq!(media[1]["poster"], video_poster);
    }

    #[test]
    fn weekly_media_extraction_rejects_untrusted_image_and_video_hosts() {
        let body = r#"<img src="https://evil.example/pixel.jpg"><video src="https://evil.example/movie.mp4"></video>"#;
        let (media, images, image_path, video_url, _, _) = extract_weekly_part_media(body, "https://wol.jw.org/en/wol/d/r1/lp-e/123", "part-1");
        assert!(media.is_empty());
        assert!(images.is_empty());
        assert!(image_path.is_empty());
        assert!(video_url.is_empty());
    }

    #[test]
    fn weekly_study_details_extracts_book_document_chapter_subject_and_chapter_image() {
        let html = r#"<input id="documentDescription" value="Enjoy Life Forever!"/><input id="docId" value="123456"/><input id="chapNo" value="25"/><p class="contextTtl">25 Jesus Teaches on the Mountain</p><article><h1>Be Merciful</h1><figure><img data-img-large-src="/en/wol/mp/r1/lp-e/2026/123456_univ_cnt_1_xl.jpg"/></figure></article>"#;
        let details = parse_weekly_study_details(html, "https://wol.jw.org/en/wol/pc/r1/lp-e/123456/0/0");
        assert_eq!(details["book"], "Enjoy Life Forever!");
        assert_eq!(details["documentId"], "123456");
        assert_eq!(details["chapter"], "25");
        assert_eq!(details["subject"], "Jesus Teaches on the Mountain");
        assert_eq!(details["title"], "Be Merciful");
        assert!(details["chapterImageUrl"].as_str().unwrap().starts_with("https://wol.jw.org/en/wol/mp/"));
        assert_eq!(details["imageValidated"], false);
        assert_eq!(details["resolved"], true);
    }

    #[test]
    fn weekly_study_details_skips_flipbook_and_untrusted_chapter_images() {
        let html = r#"<input id="chapNo" value="-1"/><figure class="flipbook"><img src="/en/wol/mp/flipbook.jpg"/></figure><img src="https://evil.example/wol/mp/bad.jpg"/><h1>Lesson</h1>"#;
        let details = parse_weekly_study_details(html, "https://wol.jw.org/en/wol/pc/r1/lp-e/123/0/0");
        assert_eq!(details["chapterImageUrl"], "");
        assert_eq!(details["chapter"], "");
        assert_eq!(details["title"], "Lesson");
    }

    #[test]
    fn weekly_source_paths_reject_traversal_and_invalid_characters() {
        assert!(valid_source_path("pt/wol"));
        assert!(!valid_source_path("../wol"));
        assert!(!valid_source_path("pt/wol?x=1"));
    }

    #[test]
    fn catalog_candidates_use_only_official_https_hosts() {
        let profile = json!({"wolPath":"pt/wol","wolLibrary":"r5/lp-t","writtenLanguage":"T"});
        let urls = catalog_candidate_urls(&profile, "1200270068");
        assert!(urls.iter().all(|(url, _)| url.starts_with("https://wol.jw.org/") || url.starts_with("https://www.jw.org/")));
        assert!(catalog_candidate_urls(&profile, "../evil").is_empty());
    }

    #[test]
    fn catalog_parser_extracts_and_deduplicates_rows() {
        let html = "<table><tr><th>Abbreviation</th><th>Short title</th><th>Full title</th></tr><tr><td>ABC</td><td>Title &amp; One</td><td>Full Title</td></tr><tr><td>ABC</td><td>Title &amp; One</td><td>Full Title</td></tr></table>";
        let entries = parse_catalog_html(html, "current", "en", "1200270068", "https://wol.jw.org/en/wol/d/r1/lp-e/1200270068");
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0]["shortTitle"], "Title & One");
        assert_eq!(entries[0]["normalizedMnemonic"], "abc");
    }

    #[test]
    fn catalog_identity_rejects_wrong_language_and_document() {
        let profile = json!({"jwPath":"en"});
        let valid = "<html lang=\"en\"><input id=\"docId\" value=\"1200270068\"></html>";
        assert!(catalog_document_identity_valid(valid, "1200270068", &profile));
        assert!(!catalog_document_identity_valid(valid, "1200106368", &profile));
        let wrong_language = "<html lang=\"pt\"></html>";
        assert!(!catalog_document_identity_valid(wrong_language, "1200270068", &profile));
    }

    #[test]
    fn song_catalog_parser_filters_alternate_accessibility_tracks_and_keeps_full_songbook() {
        let mut variants=Vec::new();
        for n in 1..=165 {
            variants.push(json!({"track":n,"title":format!("{n}. Song {n}"),"label":"1080p","duration":120}));
            variants.push(json!({"track":n,"title":format!("{n}. Song {n}"),"label":"720p","duration":120}));
        }
        for n in 1..=4 { variants.push(json!({"track":300+n,"title":format!("{n}. Song {n} (audio description)"),"label":"720p","duration":120})); }
        let response=json!({"files":{"E":{"MP4":variants}}});
        let songs=parse_song_catalog(&response,&["E".into()],"1080p");
        assert_eq!(songs.len(),165);
        assert_eq!(songs.last().unwrap()["number"],165);
        let lower=parse_song_catalog(&response,&["E".into()],"720p");
        assert_eq!(lower.len(),165);
    }

    #[test]
    fn song_catalog_parser_keeps_only_official_video_urls_and_duration() {
        let response=json!({"files":{"E":{"MP4":[
            {"track":1,"title":"1. Song One","label":"1080p","duration":123,"file":{"url":"https://b.jw-cdn.org/media/song1.mp4"}},
            {"track":2,"title":"2. Song Two","label":"1080p","duration":124,"file":{"url":"https://example.com/song2.mp4"}}
        ]}}});
        let songs=parse_song_catalog(&response,&["E".into()],"1080p");
        assert_eq!(songs.len(),2);
        assert_eq!(songs[0]["videoUrl"],"https://b.jw-cdn.org/media/song1.mp4");
        assert_eq!(songs[0]["duration"],123.0);
        assert_eq!(songs[1]["videoUrl"],"");
        assert_eq!(songs[1]["resolved"],false);
    }

    #[test]
    fn song_catalog_parser_uses_contiguous_tracks_for_unNumbered_titles() {
        let response=json!({"files":{"T":{"MP4":[
            {"track":1,"title":"Canção um","label":"720p"},
            {"track":2,"title":"Canção dois","label":"720p"},
            {"track":3,"title":"Canção três","label":"720p"},
            {"track":99,"title":"Faixa alternativa","label":"720p"}
        ]}}});
        let songs=parse_song_catalog(&response,&["T".into()],"1080p");
        assert_eq!(songs.len(),3);
    }
}


#[cfg(test)]
mod weekend_preview_tests {
    use super::*;
    #[test]
    fn weekend_parser_extracts_title_objective_scripture_and_media_without_activation() {
        let html=r#"<html><h1>Study Article 12</h1><article><p>“Trust in Jehovah” — Psalm 37:3</p><p>OBJECTIVE</p><p>Learn to trust Jehovah.</p><img src="https://www.jw.org/en/wol/mp/r1/lp-e/2026/123456" alt="Study illustration"></article></html>"#;
        let profile=json!({"writtenLanguage":"E","labels":{"objective":"OBJECTIVE","publicTalk":"PUBLIC TALK","watchtowerStudy":"WATCHTOWER STUDY","watchtowerName":"The Watchtower","song":"Song"}});
        let parsed=parse_weekend_article_preview(html,2026,12,&profile,"https://wol.jw.org/en/wol/d/r1/lp-e/123456").unwrap();
        assert_eq!(parsed["type"],"weekend");
        assert_eq!(parsed["watchtower"]["docId"],"123456");
        assert_eq!(parsed["watchtower"]["objective"],"Learn to trust Jehovah.");
        assert_eq!(parsed["complete"],Value::Null);
        assert_eq!(parsed["program"][1]["duration"],"60 min");
    }
    #[test]
    fn weekend_article_locator_requires_expected_wol_library_and_watchtower_context() {
        let html=r#"<h2>Watchtower Study</h2><a href="/en/wol/d/r1/lp-e/123456">Study article</a><a href="/en/wol/d/r1/lp-e/987654">Other</a>"#;
        assert_eq!(find_weekend_article(html,"en/wol","r1/lp-e").as_deref(),Some("/en/wol/d/r1/lp-e/123456"));
        assert!(find_weekend_article(html,"pt/wol","r5/lp-t").is_none());
    }

    #[test]
    fn weekend_song_enrichment_uses_only_official_video_urls_and_keeps_occurrences() {
        let mut meeting=json!({"songs":[{"number":12,"occurrence":1},{"number":12,"occurrence":2},{"number":13}],"watchtower":{"songs":[]}});
        let catalog=vec![json!({"number":12,"title":"Song 12","duration":121.0,"videoUrl":"https://b.jw-cdn.org/media/song12.mp4"}),json!({"number":13,"title":"Bad URL","videoUrl":"https://example.com/song13.mp4"})];
        assert_eq!(enrich_weekend_songs(&mut meeting,&catalog),2);
        assert_eq!(meeting["songs"][0]["videoUrl"],"https://b.jw-cdn.org/media/song12.mp4");
        assert_eq!(meeting["songs"][1]["occurrence"],2);
        assert_eq!(meeting["songs"][2]["videoUrl"],"");
    }

    #[test]
    fn song_catalog_extracts_official_track_image_as_poster() {
        let response=json!({"files":{"T":{"MP4":[{"track":1,"label":"1080p","title":"1. Song","duration":90.0,"file":{"url":"https://b.jw-cdn.org/media/song.mp4"},"trackImage":{"url":"https://b.jw-cdn.org/images/song.jpg"}}]}}});
        let parsed=parse_song_catalog(&response,&["T".into()],"1080p");
        assert_eq!(parsed[0]["videoPoster"],"https://b.jw-cdn.org/images/song.jpg");
        assert_eq!(parsed[0]["posterSource"],"official-track-image");
    }

    #[test]
    fn song_catalog_rejects_untrusted_track_image_hosts() {
        let response=json!({"files":{"T":{"MP4":[{"track":1,"label":"1080p","title":"1. Song","duration":90.0,"file":{"url":"https://b.jw-cdn.org/media/song.mp4"},"trackImage":{"url":"https://evil.example/song.jpg"}}]}}});
        let parsed=parse_song_catalog(&response,&["T".into()],"1080p");
        assert_eq!(parsed[0]["videoPoster"],"");
    }

    #[test]
    fn watchtower_issue_reference_is_only_a_candidate_from_official_wol_link() {
        let html=r#"<a href="/en/library/magazines/the-watchtower-study-edition-2026/january/">The Watchtower — Study Edition</a><a href="https://example.com/watchtower">The Watchtower</a>"#;
        let candidate=extract_watchtower_issue_reference(html,"https://wol.jw.org/en/wol/d/r1/lp-e/111111").unwrap();
        assert!(candidate["url"].as_str().unwrap().contains("/library/"));
        assert_eq!(candidate["resolved"],false);
    }

    #[test]
    fn public_talk_candidate_keeps_context_without_inventing_title_or_speaker() {
        let profile=json!({"jwPath":"pt"});
        let candidate=extract_public_talk_candidate("<p>Discurso público: tema da semana</p>",&profile);
        assert_eq!(candidate["title"],"");
        assert_eq!(candidate["speaker"],"");
        assert!(candidate["context"].as_str().unwrap().contains("Discurso público"));
        let html = r#"<h2>Discurso público</h2><div><a href="/pt/wol/d/r5/lp-t/123456">Como encontrar paz verdadeira</a></div>"#;
        let linked = extract_public_talk_candidate(html, &profile);
        assert_eq!(linked["sourceUrl"], "https://wol.jw.org/pt/wol/d/r5/lp-t/123456");
        assert_eq!(linked["linkedTitleCandidate"], "Como encontrar paz verdadeira");
        assert_eq!(linked["resolved"], false);
    }

    #[test]
    fn watchtower_issue_link_extracts_official_library_url_and_issue_identity() {
        let html = r#"<a href="/pt/biblioteca/revistas/a-sentinela-2026/janeiro/">A Sentinela — edição de estudo</a>"#;
        let candidate = extract_watchtower_issue_reference(html, "https://wol.jw.org/pt/wol/d/r5/lp-t/123456").unwrap();
        assert!(candidate["url"].as_str().unwrap().contains("/a-sentinela-2026/janeiro/"));
        let profile = json!({"monthNames":{"janeiro":1,"fevereiro":2,"março":3}});
        assert_eq!(watchtower_issue_identity(candidate["url"].as_str().unwrap(), &profile).unwrap().0, "202601");
    }

    #[test]
    fn watchtower_issue_identity_rejects_unofficial_hosts_and_unknown_months() {
        let profile = json!({"monthNames":{"janeiro":1}});
        assert!(watchtower_issue_identity("https://example.com/pt/biblioteca/a-sentinela-2026/janeiro/", &profile).is_none());
        assert!(watchtower_issue_identity("https://www.jw.org/pt/biblioteca/a-sentinela-2026/mes-desconhecido/", &profile).is_none());
    }

    #[test]
    fn public_talk_details_uses_article_heading_and_only_explicit_author_metadata() {
        let html = r#"<html><head><meta name="author" content="João da Silva"></head><body><h1>Como encontrar paz verdadeira</h1></body></html>"#;
        let details = extract_public_talk_details(html, "https://wol.jw.org/pt/wol/d/r5/lp-t/123456");
        assert_eq!(details["title"], "Como encontrar paz verdadeira");
        assert_eq!(details["speaker"], "João da Silva");
        assert_eq!(details["resolved"], true);
    }

    #[test]
    fn public_talk_details_does_not_resolve_without_official_article_heading() {
        let details = extract_public_talk_details("<p>Texto sem título estruturado</p>", "https://example.com/article");
        assert_eq!(details["resolved"], false);
        assert_eq!(details["title"], "");
    }

    #[test]
    fn weekend_opening_song_uses_year_week_language_selection_and_official_catalog() {
        let mut meeting = json!({"year":2026,"week":12,"type":"weekend"});
        let settings = json!({"weekendOpeningSongs":{"2026-12-pt":{"number":42,"title":"Título salvo"}}});
        let catalog = vec![json!({"number":42,"title":"Cântico 42","duration":123.0,"videoUrl":"https://b.jw-cdn.org/media/song42.mp4","videoPoster":"https://b.jw-cdn.org/images/song42.jpg"})];
        assert!(apply_weekend_opening_song(&mut meeting,&settings,&catalog,"pt"));
        assert_eq!(meeting["openingSong"]["number"],42);
        assert_eq!(meeting["openingSong"]["sourceOrder"],-100);
        assert_eq!(meeting["diagnostics"]["openingSongResolved"],true);
    }

    #[test]
    fn weekend_opening_song_does_not_cross_language_or_accept_unofficial_video() {
        let mut meeting = json!({"year":2026,"week":12,"type":"weekend"});
        let settings = json!({"weekendOpeningSongs":{"2026-12-en":{"number":42}}});
        let catalog = vec![json!({"number":42,"title":"Song","videoUrl":"https://example.com/song.mp4"})];
        assert!(!apply_weekend_opening_song(&mut meeting,&settings,&catalog,"pt"));
        assert!(meeting["openingSong"].is_null());
    }

    #[test]
    fn parity_audit_reports_missing_legacy_contract_fields_and_never_enables_activation() {
        let audit = meeting_parity_audit(&json!({"type":"weekend","year":2026,"week":12,"program":[]}));
        assert!(audit["missingFields"].as_array().unwrap().iter().any(|v| v == "watchtower.title"));
        assert_eq!(audit["parityReady"],false);
        assert_eq!(audit["activationAllowed"],false);
    }

    #[test]
    fn weekend_preview_cache_is_invalidated_when_opening_song_selection_changes() {
        let settings = json!({"weekendOpeningSongs":{"2026-12-pt":{"number":42}}});
        let cached = json!({"meeting":{"openingSong":{"number":41}}});
        assert!(!weekend_opening_song_cache_matches(&cached,&settings,2026,12,"pt"));
        let updated = json!({"meeting":{"openingSong":{"number":42}}});
        assert!(weekend_opening_song_cache_matches(&updated,&settings,2026,12,"pt"));
    }
}

mod weekly_cache_tests {
    use super::*;

    #[test]
    fn iso_week_validation_accepts_real_week_53_and_rejects_nonexistent_week_53() {
        assert!(valid_iso_week(2026, 12));
        assert!(valid_iso_week(2026, 53));
        assert!(!valid_iso_week(2025, 53));
        assert!(!valid_iso_week(1999, 1));
        assert!(!valid_iso_week(2101, 1));
        assert!(!valid_iso_week(4_294_969_322, 12));
        assert!(!valid_iso_week(2026, 4_294_967_308));
    }

    #[test]
    fn weekly_date_range_is_checked_against_iso_week_in_portuguese() {
        let profile = json!({"monthNames":{"janeiro":1,"fevereiro":2,"marco":3,"março":3,"abril":4,"maio":5,"junho":6,"julho":7,"agosto":8,"setembro":9,"outubro":10,"novembro":11,"dezembro":12}});
        assert!(date_range_matches_iso_week("11-17 de setembro", 2023, 37, &profile));
        assert!(date_range_matches_iso_week("7-13 de dezembro", 2026, 50, &profile));
        assert!(date_range_matches_iso_week("14-20 DE DEZEMBRO", 2026, 51, &profile));
        assert!(date_range_matches_iso_week("28 de dezembro de 2026 – 3 de janeiro de 2027", 2026, 53, &profile));
        assert!(!date_range_matches_iso_week("7-13 de dezembro", 2026, 51, &profile));
        assert!(!date_range_matches_iso_week("30 de novembro–6 de dezembro", 2026, 50, &profile));
    }

    #[test]
    fn historical_iso_week_boundaries_match_known_publication_dates() {
        let samples = [(2023,37,2023,9,11),(2023,38,2023,9,18),(2023,43,2023,10,23),(2023,45,2023,11,6),(2023,49,2023,12,4),(2023,50,2023,12,11),(2024,33,2024,8,12),(2025,27,2025,6,30),(2025,31,2025,7,28),(2025,40,2025,9,29),(2025,49,2025,12,1),(2026,1,2025,12,29),(2026,15,2026,4,6),(2026,31,2026,7,27),(2026,49,2026,11,30),(2026,50,2026,12,7),(2026,51,2026,12,14),(2026,52,2026,12,21),(2026,53,2026,12,28)];
        for (iso_year, iso_week, y, m, d) in samples {
            let monday = chrono::NaiveDate::from_isoywd_opt(iso_year, iso_week, chrono::Weekday::Mon).unwrap();
            assert_eq!((monday.year(), monday.month(), monday.day()), (y,m,d));
            assert!(valid_iso_week(iso_year as i64, iso_week as i64));
        }
    }

    #[test]
    fn preview_cache_freshness_rejects_stale_and_future_timestamps() {
        let now = chrono::Utc::now();
        let fresh = json!({"meeting":{"fetchedAt":now.to_rfc3339()}});
        let stale = json!({"meeting":{"fetchedAt":(now-chrono::Duration::hours(7)).to_rfc3339()}});
        let future = json!({"meeting":{"fetchedAt":(now+chrono::Duration::minutes(5)).to_rfc3339()}});
        assert!(meeting_preview_cache_is_fresh(&fresh));
        assert!(!meeting_preview_cache_is_fresh(&stale));
        assert!(!meeting_preview_cache_is_fresh(&future));
    }

    #[test]
    fn preview_cache_path_is_scoped_by_week_language_and_type() {
        let root = PathBuf::from("cache");
        let path = meeting_preview_cache_path(&root, 2026, 12, "PT-BR", "midweek");
        assert!(path.ends_with("weeks/week-2026-12/pt-br/midweek/preview.json"));
        let weekend = meeting_preview_cache_path(&root, 2026, 12, "pt", "weekend");
        assert!(weekend.ends_with("weeks/week-2026-12/pt/weekend/preview.json"));
    }

    #[test]
    fn preview_cache_rejects_wrong_week_language_or_meeting_type() {
        let envelope = json!({"year":2026,"week":12,"language":"pt","type":"midweek"});
        assert!(preview_cache_identity_valid(&envelope, 2026, 12, "pt", "midweek"));
        assert!(!preview_cache_identity_valid(&envelope, 2026, 13, "pt", "midweek"));
        assert!(!preview_cache_identity_valid(&envelope, 2026, 12, "en", "midweek"));
        assert!(!preview_cache_identity_valid(&envelope, 2026, 12, "pt", "weekend"));
    }

    #[test]
    fn preview_cache_requires_timestamp_for_freshness() {
        assert!(!meeting_preview_cache_is_fresh(&json!({"meeting":{"fetchedAt":"invalid"}})));
        assert!(!meeting_preview_cache_is_fresh(&json!({"meeting":{}})));
    }

    #[test]
    fn publication_metadata_uses_listing_month_and_configured_bimonthly_period() {
        let profile = json!({"jwPath":"pt","writtenLanguage":"T","meetingWorkbookPaths":["biblioteca/jw-apostila-do-mes/"],"legacyMeetingWorkbookPaths":[],"monthNames":{"março":3,"marco":3},"periodPairs":{"3":"Março–abril"},"labels":{"workbookTitle":"APOSTILA DA REUNIÃO"}});
        let listing = r#"<a href="/pt/biblioteca/jw-apostila-do-mes/2026/marco/">Apostila</a>"#;
        let publication = resolve_weekly_publication(listing, 2026, 12, &profile);
        assert_eq!(publication["issue"], "202603");
        assert_eq!(publication["period"], "Março–abril 2026");
        assert_eq!(publication["title"], "APOSTILA DA REUNIÃO");
        assert_eq!(publication["coverResolved"], false);
    }

    #[test]
    fn jwpub_cover_extraction_reads_nested_contents_and_prefers_written_language() {
        use std::io::Write;
        use zip::write::SimpleFileOptions;
        let options = SimpleFileOptions::default().compression_method(zip::CompressionMethod::Stored);
        let fake_jpeg = [vec![0xff,0xd8,0xff], vec![7u8; 2048]].concat();
        let mut inner_bytes = Cursor::new(Vec::new());
        {
            let mut inner = zip::ZipWriter::new(&mut inner_bytes);
            inner.start_file("images/other_cvr.jpg", options).unwrap();
            inner.write_all(&fake_jpeg).unwrap();
            inner.start_file("images/123_T_cvr.jpg", options).unwrap();
            inner.write_all(&fake_jpeg).unwrap();
            inner.finish().unwrap();
        }
        let mut outer_bytes = Cursor::new(Vec::new());
        {
            let mut outer = zip::ZipWriter::new(&mut outer_bytes);
            outer.start_file("contents", options).unwrap();
            outer.write_all(inner_bytes.get_ref()).unwrap();
            outer.finish().unwrap();
        }
        let (cover, ext, mime) = extract_jwpub_cover(outer_bytes.get_ref(), "T").unwrap();
        assert_eq!(cover, fake_jpeg);
        assert_eq!(ext, "jpg");
        assert_eq!(mime, "image/jpeg");
    }

    #[test]
    fn jwpub_cover_extraction_rejects_non_zip_and_missing_cover() {
        assert!(extract_jwpub_cover(b"<html>not a package</html>", "T").is_err());
        use std::io::Write;
        use zip::write::SimpleFileOptions;
        let options = SimpleFileOptions::default();
        let mut inner_bytes = Cursor::new(Vec::new());
        { let mut inner = zip::ZipWriter::new(&mut inner_bytes); inner.start_file("manifest.json", options).unwrap(); inner.write_all(b"{}").unwrap(); inner.finish().unwrap(); }
        let mut outer_bytes = Cursor::new(Vec::new());
        { let mut outer = zip::ZipWriter::new(&mut outer_bytes); outer.start_file("contents", options).unwrap(); outer.write_all(inner_bytes.get_ref()).unwrap(); outer.finish().unwrap(); }
        assert!(extract_jwpub_cover(outer_bytes.get_ref(), "T").is_err());
    }

    #[test]
    fn publication_theme_contains_legacy_color_contract() {
        let theme = publication_theme_from_colors(("#123456", "#234567", "#345678", "#456789"));
        assert_eq!(theme["primary"], "#123456");
        assert_eq!(theme["line"], "#234567");
        assert_eq!(theme["accent"], "#345678");
        assert_eq!(theme["meta"], "#456789");
        assert!(theme.get("lineSoft").is_some());
    }

    #[test]
    fn wol_catalog_enrichment_matches_study_book_without_overwriting_study_data() {
        let mut program = vec![json!({"id":"p1","study":{"book":"Livro para Todos","chapter":"2","title":"Capítulo 2"}})];
        let catalog = json!({"language":"pt","checksum":"abc","publications":[{"publicationId":"current:ba:e849a9ae6f35","mnemonic":"ba","normalizedMnemonic":"ba","shortTitle":"Livro para Todos","fullTitle":"Um Livro para Todas as Pessoas (1997)","documentId":"1200270068","sourceUrl":"https://wol.jw.org/pt/wol/d/r5/lp-t/1200270068"}]});
        assert_eq!(enrich_weekly_with_wol_catalog(&mut program, &catalog), 1);
        assert_eq!(program[0]["study"]["chapter"], "2");
        assert_eq!(program[0]["catalogReference"]["mnemonic"], "ba");
        assert_eq!(program[0]["study"]["catalogReference"]["recognized"], true);
    }

    #[test]
    fn wol_catalog_prefers_exact_document_id_and_rejects_title_prefix_false_positive() {
        let mut exact = vec![json!({"study":{"book":"Livro semelhante","documentId":"222"}})];
        let catalog = json!({"language":"pt","publications":[
            {"shortTitle":"Livro semelhante - edição ampliada","documentId":"111"},
            {"shortTitle":"Outro título","documentId":"222"}
        ]});
        assert_eq!(enrich_weekly_with_wol_catalog(&mut exact,&catalog),1);
        assert_eq!(exact[0]["study"]["catalogReference"]["documentId"],"222");
        assert_eq!(exact[0]["study"]["catalogReference"]["confidence"],"document-id-exact");
        let mut prefix = vec![json!({"study":{"book":"Livro semelhante"}})];
        assert_eq!(enrich_weekly_with_wol_catalog(&mut prefix,&catalog),0);
    }
}
