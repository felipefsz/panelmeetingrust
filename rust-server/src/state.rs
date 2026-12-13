use anyhow::{Context, Result};
use base64::{engine::general_purpose::STANDARD, Engine as _};
use chrono::Utc;
use serde::Serialize;
use serde_json::{json, Value};
use std::{path::PathBuf, sync::Arc};
use tokio::{fs, sync::RwLock};

#[derive(Clone)]
pub struct AppState {
    inner: Arc<RwLock<Value>>,
    file: Arc<PathBuf>,
}

#[derive(Clone, Debug, Serialize)]
pub struct StateEvent {
    #[serde(rename = "type")]
    pub event_type: String,
    pub revision: u64,
    pub state: Value,
}

impl AppState {
    pub async fn load(path: PathBuf) -> Result<Self> {
        if let Some(parent) = path.parent() { fs::create_dir_all(parent).await?; }
        let state = if fs::try_exists(&path).await.unwrap_or(false) {
            let bytes = fs::read(&path).await.with_context(|| format!("não foi possível ler {}", path.display()))?;
            serde_json::from_slice::<Value>(&bytes).context("storage/state.json não contém JSON válido")?
        } else {
            default_state()
        };
        if !state.is_object() {
            anyhow::bail!("o estado raiz precisa ser um objeto JSON");
        }
        Ok(Self { inner: Arc::new(RwLock::new(state)), file: Arc::new(path) })
    }

    pub async fn snapshot(&self) -> Value { self.inner.read().await.clone() }

    /// Controla a sessão de vídeo/imagem com validação de sessão e revisão de comando.
    pub async fn video_action(&self, incoming: &Value) -> Result<Value, String> {
        let action = incoming.get("action").and_then(Value::as_str).unwrap_or("");
        let mut state = self.inner.write().await;
        let previous = state.clone();
        if !state.pointer("/overlay/video").map(Value::is_object).unwrap_or(false) {
            state["overlay"]["video"] = json!({"url":"","title":"","description":"","poster":"","duration":0,"currentTime":0,"playing":false,"desiredPlaying":false,"volume":100,"mediaType":"video","sessionId":"","commandRevision":0,"seekRevision":0,"seekPosition":0,"status":"idle","observedStatus":"idle","showTitle":false,"sectionKey":"neutral","partId":""});
        }
        let current = state["overlay"]["video"].clone();
        let session = current.get("sessionId").and_then(Value::as_str).unwrap_or("");
        let supplied_session = incoming.get("sessionId").and_then(Value::as_str).unwrap_or("");
        if matches!(action, "stop"|"setTitle"|"pause"|"resume"|"seek"|"volume") && !supplied_session.is_empty() && supplied_session != session {
            return Ok(state.clone());
        }
        if matches!(action, "sync"|"ended"|"error") {
            let command_revision = incoming.get("commandRevision").and_then(Value::as_u64).unwrap_or(u64::MAX);
            let current_revision = current.get("commandRevision").and_then(Value::as_u64).unwrap_or(0);
            if current.get("url").and_then(Value::as_str).unwrap_or("").is_empty() || current.get("mediaType").and_then(Value::as_str) == Some("image") || supplied_session != session || command_revision != current_revision {
                return Ok(state.clone());
            }
            match action {
                "sync" => {
                    let time = incoming.get("currentTime").and_then(Value::as_f64).unwrap_or(0.0).max(0.0);
                    let duration = incoming.get("duration").and_then(Value::as_f64).unwrap_or(0.0).max(0.0);
                    state["overlay"]["video"]["currentTime"] = json!(time);
                    if duration > 0.0 { state["overlay"]["video"]["duration"] = json!(duration); }
                    let status = incoming.get("status").and_then(Value::as_str).unwrap_or("loading");
                    if !["awaiting-autoplay","loading","paused","playing","error"].contains(&status) { return Err("Estado de reprodução inválido.".into()); }
                    state["overlay"]["video"]["status"] = json!(status);
                    state["overlay"]["video"]["observedStatus"] = json!(status);
                    state["overlay"]["video"]["telemetryAt"] = json!(Utc::now().timestamp_millis());
                    return Ok(state.clone());
                }
                "ended" => { stop_video_state(&mut state); }
                "error" => {
                    state["overlay"]["video"]["playing"] = json!(false);
                    state["overlay"]["video"]["desiredPlaying"] = json!(false);
                    state["overlay"]["video"]["status"] = json!("error");
                    state["overlay"]["video"]["observedStatus"] = json!("error");
                    state["overlay"]["video"]["error"] = json!("Não foi possível reproduzir esta mídia. Verifique o arquivo, o formato e a conexão.");
                }
                _ => {}
            }
        } else {
            match action {
                "play" => {
                    let id = incoming.get("id").or_else(|| incoming.get("sourceId")).and_then(Value::as_str).unwrap_or("");
                    let source_id = incoming.get("sourceId").and_then(Value::as_str).unwrap_or(id);
                    let found = state.get("mediaItems").and_then(Value::as_array).into_iter().flatten()
                        .chain(state.pointer("/meeting/mediaLibrary").and_then(Value::as_array).into_iter().flatten())
                        .find(|item| ["id","sourceId"].iter().any(|key| item.get(*key).and_then(Value::as_str).map(|v| v == id || v == source_id).unwrap_or(false))).cloned();
                    let url = found.as_ref().and_then(|item| item.get("localUrl").or_else(|| item.get("playbackUrl")).or_else(|| item.get("url"))).or_else(|| incoming.get("url")).and_then(Value::as_str).unwrap_or("");
                    if !(url.starts_with("https://") || url.starts_with("/cache/")) || url.contains("..") || url.chars().any(char::is_control) { return Err("Selecione uma mídia HTTPS ou um arquivo local válido.".into()); }
                    let media_type = found.as_ref().and_then(|item| item.get("type")).or_else(|| incoming.get("type")).and_then(Value::as_str).unwrap_or("video");
                    if !["video","image"].contains(&media_type) { return Err("Tipo de mídia inválido.".into()); }
                    let title = found.as_ref().and_then(|item| item.get("title")).or_else(|| incoming.get("title")).cloned().unwrap_or(json!(""));
                    let poster = found.as_ref().and_then(|item| item.get("poster")).or_else(|| incoming.get("poster")).cloned().unwrap_or(json!(""));
                    let description = found.as_ref().and_then(|item| item.get("description")).or_else(|| incoming.get("description")).cloned().unwrap_or(json!(""));
                    let duration = found.as_ref().and_then(|item| item.get("duration")).or_else(|| incoming.get("duration")).and_then(Value::as_f64).unwrap_or(0.0).max(0.0);
                    let revision = current.get("commandRevision").and_then(Value::as_u64).unwrap_or(0).saturating_add(1);
                    let session_id = format!("rust-{}-{}", Utc::now().timestamp_micros(), revision);
                    let volume = current.get("volume").and_then(Value::as_f64).unwrap_or(100.0).clamp(0.0,100.0);
                    state["overlay"]["video"] = json!({"url":url,"title":title,"description":description,"poster":poster,"duration":duration,"currentTime":0,"playing":media_type=="video","desiredPlaying":media_type=="video","volume":volume,"mediaType":media_type,"sessionId":session_id,"commandRevision":1,"seekRevision":0,"seekPosition":0,"status":"loading","observedStatus":"loading","error":"","showTitle":false,"sectionKey":found.as_ref().and_then(|v|v.get("sectionKey")).or_else(||incoming.get("sectionKey")).and_then(Value::as_str).filter(|v|["treasures","ministry","life","neutral"].contains(v)).unwrap_or("neutral"),"partId":found.as_ref().and_then(|v|v.get("partId")).or_else(||incoming.get("partId")).cloned().unwrap_or(json!(""))});
                    state["overlay"]["visible"] = json!(true);
                    state["overlay"]["mode"] = json!(if media_type == "image" {"image"} else {"video"});
                    state["overlay"]["activeSpeakerIndices"] = json!([]);
                }
                "stop" => stop_video_state(&mut state),
                "setTitle"|"pause"|"resume"|"seek"|"volume" => {
                    if current.get("url").and_then(Value::as_str).unwrap_or("").is_empty() { return Err("Nenhuma mídia está em exibição.".into()); }
                    match action {
                        "setTitle" => { state["overlay"]["video"]["showTitle"] = json!(current.get("mediaType").and_then(Value::as_str)==Some("image") && incoming.get("visible").and_then(Value::as_bool).unwrap_or(false)); }
                        "pause" => { state["overlay"]["video"]["playing"]=json!(false); state["overlay"]["video"]["desiredPlaying"]=json!(false); state["overlay"]["video"]["status"]=json!("paused"); }
                        "resume" => { state["overlay"]["video"]["playing"]=json!(true); state["overlay"]["video"]["desiredPlaying"]=json!(true); state["overlay"]["video"]["status"]=json!("loading"); state["overlay"]["video"]["error"]=json!(""); }
                        "volume" => { let value=incoming.get("volume").and_then(Value::as_f64).ok_or("Volume não informado.")?; state["overlay"]["video"]["volume"]=json!(value.clamp(0.0,100.0)); }
                        "seek" => { let mut position=incoming.get("position").and_then(Value::as_f64).ok_or("Posição não informada.")?.max(0.0); let duration=current.get("duration").and_then(Value::as_f64).unwrap_or(0.0); if duration>0.0 {position=position.min(duration);} state["overlay"]["video"]["currentTime"]=json!(position); state["overlay"]["video"]["seekPosition"]=json!(position); let seek=current.get("seekRevision").and_then(Value::as_u64).unwrap_or(0)+1; state["overlay"]["video"]["seekRevision"]=json!(seek); }
                        _ => {}
                    }
                    let revision=current.get("commandRevision").and_then(Value::as_u64).unwrap_or(0)+1;
                    state["overlay"]["video"]["commandRevision"]=json!(revision);
                }
                _ => return Err("Comando de vídeo inválido.".into()),
            }
        }
        bump_revision(&mut state);
        let snapshot=state.clone();
        if let Err(error)=self.persist(&snapshot).await { *state=previous; return Err(format!("falha ao persistir comando de vídeo: {error:#}")); }
        Ok(snapshot)
    }

    /// Gerencia mídias manuais sem permitir caminhos arbitrários ou URLs executáveis.
    pub async fn media_action(&self, incoming: &Value) -> Result<Value, String> {
        let action=incoming.get("action").and_then(Value::as_str).unwrap_or("");
        let mut state=self.inner.write().await; let previous=state.clone();
        if !state.get("mediaItems").map(Value::is_array).unwrap_or(false) { state["mediaItems"]=json!([]); }
        let items=state["mediaItems"].as_array_mut().unwrap(); let mut removed=Vec::<String>::new();
        match action {
            "save"=>{
                let media_type=incoming.get("type").and_then(Value::as_str).unwrap_or("video");
                if !["video","image"].contains(&media_type) { return Err("Tipo de mídia inválido.".into()); }
                let url=incoming.get("url").and_then(Value::as_str).unwrap_or("").trim();
                let poster=incoming.get("poster").and_then(Value::as_str).unwrap_or("").trim();
                let safe=|value:&str| value.is_empty() || (value.starts_with("https://") && !value.chars().any(char::is_control)) || (value.starts_with("/cache/") && !value.contains("..") && !value.chars().any(char::is_control));
                if !safe(url) || url.is_empty() || !safe(poster) { return Err("Informe uma URL HTTPS ou arquivo local de mídia válido.".into()); }
                let id=incoming.get("id").and_then(Value::as_str).filter(|v| !v.is_empty()).map(str::to_string).unwrap_or_else(|| format!("media-{}",Utc::now().timestamp_micros()));
                if !id.chars().all(|c|c.is_ascii_alphanumeric()||c=='_'||c=='-') { return Err("Identificador de mídia inválido.".into()); }
                let source=incoming.get("source").and_then(Value::as_str).filter(|v|["official","playlist","manual"].contains(v)).unwrap_or("manual");
                let mut item=json!({"id":id,"type":media_type,"source":source,"title":incoming.get("title").and_then(Value::as_str).unwrap_or("").trim().chars().take(240).collect::<String>(),"url":url,"poster":poster,"sourceId":incoming.get("sourceId").and_then(Value::as_str).unwrap_or(""),"sortOrder":incoming.get("sortOrder").and_then(Value::as_u64).unwrap_or(items.len() as u64),"available":true,"warning":""});
                for key in ["description","partId","materialId","documentId","paragraph","referenceText","groupTitle","collectionTitle","meetingType","sectionTitle","role","sourceUrl","canonicalUrl","resolvedAt","resolverVersion"] { if let Some(value)=incoming.get(key) { item[key]=value.clone(); } }
                if let Some(index)=items.iter().position(|old|old.get("id").and_then(Value::as_str)==Some(&id)) { items[index]=item; } else { items.push(item); }
            }
            "delete"=>{ let id=incoming.get("id").and_then(Value::as_str).unwrap_or(""); items.retain(|item| { let keep=item.get("id").and_then(Value::as_str)!=Some(id); if !keep {removed.push(id.to_string());} keep }); }
            "deleteMany"=>{ let ids=incoming.get("ids").and_then(Value::as_array).ok_or("Informe a lista de IDs para remover.")?.iter().filter_map(Value::as_str).map(str::to_string).collect::<std::collections::HashSet<_>>(); items.retain(|item| { let id=item.get("id").and_then(Value::as_str).unwrap_or(""); let keep=!ids.contains(id); if !keep {removed.push(id.to_string());} keep }); }
            _=>return Err("Ação de biblioteca de mídia ainda não suportada pelo servidor Rust.".into())
        }
        bump_revision(&mut state); let snapshot=state.clone();
        if let Err(error)=self.persist(&snapshot).await { *state=previous; return Err(format!("falha ao persistir biblioteca de mídia: {error:#}")); }
        Ok(json!({"ok":true,"state":snapshot,"removedIds":removed,"deletedIds":removed,"changed":true}))
    }

    /// Persiste a biblioteca oficial derivada da reunião atual sem substituir
    /// mídias manuais/playlists, que pertencem a `state.mediaItems`.
    pub async fn set_official_media_library(&self, items: Vec<Value>) -> Result<Value, String> {
        let mut guard = self.inner.write().await;
        if !guard.get("meeting").map(Value::is_object).unwrap_or(false) {
            return Err("Nenhuma reunião está carregada.".into());
        }
        let previous = guard.clone();
        // Reconstruções não podem apagar o cache já resolvido. Reaproveita os
        // metadados locais pelo URL canônico/original, mesmo quando o item foi
        // recriado com novo objeto pela atualização do programa.
        let previous_items = guard.pointer("/meeting/mediaLibrary").and_then(Value::as_array).cloned().unwrap_or_default();
        let mut merged = items;
        for item in &mut merged {
            let key = item.get("url").and_then(Value::as_str).or_else(|| item.get("canonicalUrl").and_then(Value::as_str)).unwrap_or("");
            if key.is_empty() { continue; }
            if let Some(old_item) = previous_items.iter().find(|old| {
                old.get("url").and_then(Value::as_str) == Some(key)
                    || old.get("canonicalUrl").and_then(Value::as_str) == Some(key)
                    || item.get("canonicalUrl").and_then(Value::as_str).filter(|value| !value.is_empty())
                        .map(|value| old.get("canonicalUrl").and_then(Value::as_str) == Some(value)).unwrap_or(false)
            }) {
                for field in ["localPath", "localUrl", "playbackUrl", "cacheStatus", "cachedBytes", "cachedAt"] {
                    if let Some(value) = old_item.get(field) { item[field] = value.clone(); }
                }
            }
        }
        guard["meeting"]["mediaLibrary"] = json!(merged);
        bump_revision(&mut guard);
        let snapshot = guard.clone();
        if let Err(error) = self.persist(&snapshot).await {
            *guard = previous;
            return Err(format!("falha ao persistir biblioteca de mídia: {error:#}"));
        }
        Ok(snapshot)
    }

    /// Aplica o resultado de um download à biblioteca atual sob o mesmo lock,
    /// evitando sobrescrever uma biblioteca mais recente com um snapshot antigo.
    pub async fn apply_media_cache_result(&self, url: &str, id: Option<&str>, local_path: &str, local_url: &str, bytes: u64, reused: bool) -> Result<Value, String> {
        let mut state = self.inner.write().await;
        let previous = state.clone();
        let library = state.pointer_mut("/meeting/mediaLibrary").and_then(Value::as_array_mut)
            .ok_or_else(|| "A biblioteca da reunião não está disponível.".to_string())?;
        let mut changed = false;
        for media in library {
            let media_url = media.get("url").and_then(Value::as_str).unwrap_or("");
            let same_url = media_url == url;
            let same_id_without_url = media_url.is_empty()
                && id.map(|value| media.get("id").and_then(Value::as_str) == Some(value)).unwrap_or(false);
            if same_url || same_id_without_url {
                media["localPath"] = json!(local_path);
                media["localUrl"] = json!(local_url);
                media["playbackUrl"] = json!(local_url);
                media["cacheStatus"] = json!(if reused { "reused" } else { "downloaded" });
                media["cachedBytes"] = json!(bytes);
                media["cachedAt"] = json!(Utc::now().to_rfc3339());
                media["available"] = json!(true);
                media["warning"] = json!("");
                changed = true;
            }
        }
        if !changed { return Ok(state.clone()); }
        bump_revision(&mut state);
        let snapshot = state.clone();
        if let Err(error) = self.persist(&snapshot).await {
            *state = previous;
            return Err(format!("falha ao persistir resultado do cache: {error:#}"));
        }
        Ok(snapshot)
    }

    /// Atualiza o estado de progresso do worker de mídia e publica a revisão persistida.
    pub async fn set_media_download(&self, value: Value) -> Result<Value, String> {
        let mut state = self.inner.write().await;
        let previous = state.clone();
        state["mediaDownload"] = value;
        bump_revision(&mut state);
        let snapshot = state.clone();
        if let Err(error) = self.persist(&snapshot).await {
            *state = previous;
            return Err(format!("falha ao persistir progresso de mídia: {error:#}"));
        }
        Ok(snapshot)
    }

    /// Replica o contrato legado do POST /api/state: recebe um objeto `overlay`
    /// e atualiza somente os campos de overlay reconhecidos, sem substituir o estado todo.
    pub async fn update_from_panel(&self, incoming: &Value) -> Result<Value, String> {
        let overlay_in = incoming.get("overlay").and_then(Value::as_object)
            .ok_or_else(|| "O corpo da solicitação precisa conter overlay.".to_string())?;
        let mut state = self.inner.write().await;
        let previous = state.clone();
        if !state.get("overlay").map(Value::is_object).unwrap_or(false) {
            state["overlay"] = json!({});
        }
        let overlay = state["overlay"].as_object_mut().expect("overlay criado como objeto");
        for key in ["visible", "selectedPartId", "activePartId", "studyMaterialIndex", "activeSpeakerIndex", "activeSpeakerIndices", "speakers", "speaker", "resource"] {
            if let Some(value) = overlay_in.get(key) { overlay.insert(key.to_string(), value.clone()); }
        }
        if let Some(mode) = overlay_in.get("mode").and_then(Value::as_str) {
            if ["cover", "part", "timer", "qr", "speaker", "video", "image"].contains(&mode) { overlay.insert("mode".into(), json!(mode)); }
        }
        if let Some(perf) = overlay_in.get("performanceMode").and_then(Value::as_str) {
            if ["low", "normal", "full", "custom"].contains(&perf) { overlay.insert("performanceMode".into(), json!(perf)); }
        }
        let revision = state.get("revision").and_then(Value::as_u64).unwrap_or(0).saturating_add(1);
        state["revision"] = json!(revision);
        state["lastUpdated"] = json!(Utc::now().to_rfc3339());
        let snapshot = state.clone();
        if let Err(error) = self.persist(&snapshot).await {
            *state = previous;
            return Err(format!("falha ao persistir estado: {error:#}"));
        }
        Ok(snapshot)
    }


    pub async fn timer_action(&self, incoming: &Value) -> Result<Value, String> {
        let action = incoming.get("action").and_then(Value::as_str).unwrap_or("reset");
        let mut state = self.inner.write().await;
        let previous = state.clone();
        if !state.get("timer").map(Value::is_object).unwrap_or(false) {
            state["timer"] = json!({"displayMode":"timer","durationSeconds":300,"remainingSeconds":300,"elapsedSeconds":0,"status":"idle","autoCover":true,"startedAt":"","zeroAt":""});
        }
        let timer = state["timer"].as_object_mut().expect("timer object");
        let mode = timer.get("displayMode").and_then(Value::as_str).unwrap_or("timer").to_string();
        let duration = timer.get("durationSeconds").and_then(Value::as_i64).unwrap_or(300).clamp(1, 86400);
        let now = Utc::now();
        match action {
            "start" => {
                if mode == "clock" { timer.insert("status".into(), json!("idle")); }
                else {
                    let elapsed = if mode == "stopwatch" { timer.get("elapsedSeconds").and_then(Value::as_i64).unwrap_or(0).max(0) } else { duration - timer.get("remainingSeconds").and_then(Value::as_i64).unwrap_or(duration).clamp(0, duration) };
                    timer.insert("startedAt".into(), json!((now - chrono::Duration::seconds(elapsed)).to_rfc3339()));
                    timer.insert("zeroAt".into(), json!(""));
                    timer.insert("status".into(), json!("running"));
                }
            }
            "pause" => {
                if timer.get("status").and_then(Value::as_str) == Some("running") {
                    let elapsed = elapsed_from(timer.get("startedAt").and_then(Value::as_str).unwrap_or(""), now);
                    if mode == "stopwatch" { timer.insert("elapsedSeconds".into(), json!(elapsed)); timer.insert("remainingSeconds".into(), json!(elapsed)); }
                    else { timer.insert("elapsedSeconds".into(), json!(elapsed)); timer.insert("remainingSeconds".into(), json!((duration-elapsed).max(0))); }
                    timer.insert("startedAt".into(), json!(""));
                    timer.insert("status".into(), json!("paused"));
                }
            }
            "reset" => {
                timer.insert("status".into(), json!("idle")); timer.insert("remainingSeconds".into(), json!(if mode == "stopwatch" {0} else {duration}));
                timer.insert("elapsedSeconds".into(), json!(0)); timer.insert("startedAt".into(), json!("")); timer.insert("zeroAt".into(), json!(""));
            }
            "displayMode" => {
                let value = incoming.get("value").and_then(Value::as_str).ok_or("Modo de relógio não informado.")?;
                if !["timer", "stopwatch", "clock"].contains(&value) { return Err("Modo de relógio inválido.".into()); }
                timer.insert("displayMode".into(), json!(value)); timer.insert("status".into(), json!("idle"));
                timer.insert("remainingSeconds".into(), json!(if value == "stopwatch" {0} else {duration})); timer.insert("elapsedSeconds".into(), json!(0));
                timer.insert("startedAt".into(), json!("")); timer.insert("zeroAt".into(), json!(""));
            }
            "setDuration" => {
                let value = incoming.get("value").and_then(Value::as_i64).ok_or("A duração não foi informada.")?;
                if !(1..=86400).contains(&value) { return Err("A duração deve estar entre 1 segundo e 24 horas.".into()); }
                timer.insert("durationSeconds".into(), json!(value)); timer.insert("remainingSeconds".into(), json!(value)); timer.insert("elapsedSeconds".into(), json!(0));
                timer.insert("status".into(), json!("idle")); timer.insert("startedAt".into(), json!("")); timer.insert("zeroAt".into(), json!(""));
            }
            "adjust" => {
                let delta = incoming.get("value").and_then(Value::as_i64).ok_or("O ajuste não foi informado.")?;
                if !(-86400..=86400).contains(&delta) { return Err("Ajuste de tempo inválido.".into()); }
                if mode == "stopwatch" {
                    let elapsed = (timer.get("elapsedSeconds").and_then(Value::as_i64).unwrap_or(0) + delta).max(0);
                    timer.insert("elapsedSeconds".into(), json!(elapsed)); timer.insert("remainingSeconds".into(), json!(elapsed));
                    if timer.get("status").and_then(Value::as_str) == Some("running") { timer.insert("startedAt".into(), json!((now-chrono::Duration::seconds(elapsed)).to_rfc3339())); }
                } else if mode == "timer" {
                    let remaining = (timer.get("remainingSeconds").and_then(Value::as_i64).unwrap_or(duration) + delta).clamp(0,86400);
                    timer.insert("remainingSeconds".into(), json!(remaining));
                    if timer.get("status").and_then(Value::as_str) == Some("running") {
                        let elapsed = (duration-remaining).max(0); timer.insert("startedAt".into(), json!((now-chrono::Duration::seconds(elapsed)).to_rfc3339()));
                    }
                }
            }
            "autoCover" => { if let Some(value) = incoming.get("value").and_then(Value::as_bool) { timer.insert("autoCover".into(), json!(value)); } }
            _ => return Err("Ação de temporizador inválida.".into()),
        }
        bump_revision(&mut state);
        let snapshot = state.clone();
        if let Err(e) = self.persist(&snapshot).await { *state = previous; return Err(format!("falha ao persistir estado: {e:#}")); }
        Ok(snapshot)
    }

    pub async fn tick_timer(&self) -> Result<Option<Value>, String> {
        let mut state=self.inner.write().await;
        let previous=state.clone();
        let now=Utc::now();
        let timer_snapshot=match state.get("timer") { Some(v) if v.is_object()=>v.clone(), _=>return Ok(None) };
        let mode=timer_snapshot.get("displayMode").and_then(Value::as_str).unwrap_or("timer");
        let status=timer_snapshot.get("status").and_then(Value::as_str).unwrap_or("idle");
        let duration=timer_snapshot.get("durationSeconds").and_then(Value::as_i64).unwrap_or(300).clamp(1,86400);
        let mut changed=false;
        // O relógio é derivado de startedAt. Não é necessário gravar o JSON
        // em disco a cada segundo: isso causa escrita contínua no SSD. Só
        // persistimos transições duráveis (fim do timer/retorno à capa).
        let mut durable_change=false;
        if status=="running" {
            let elapsed=elapsed_from(timer_snapshot.get("startedAt").and_then(Value::as_str).unwrap_or(""),now.clone());
            if mode=="stopwatch" {
                if timer_snapshot.get("elapsedSeconds").and_then(Value::as_i64)!=Some(elapsed) {
                    let timer=state.get_mut("timer").and_then(Value::as_object_mut).unwrap();
                    timer.insert("elapsedSeconds".into(),json!(elapsed)); timer.insert("remainingSeconds".into(),json!(elapsed)); changed=true;
                }
            } else if mode=="timer" {
                let remaining=(duration-elapsed).max(0);
                if timer_snapshot.get("elapsedSeconds").and_then(Value::as_i64)!=Some(elapsed) || timer_snapshot.get("remainingSeconds").and_then(Value::as_i64)!=Some(remaining) {
                    let timer=state.get_mut("timer").and_then(Value::as_object_mut).unwrap();
                    timer.insert("elapsedSeconds".into(),json!(elapsed)); timer.insert("remainingSeconds".into(),json!(remaining)); changed=true;
                }
                if remaining==0 {
                    let timer=state.get_mut("timer").and_then(Value::as_object_mut).unwrap();
                    timer.insert("status".into(),json!("waiting")); timer.insert("zeroAt".into(),json!(now.to_rfc3339())); timer.insert("startedAt".into(),json!("")); changed=true; durable_change=true;
                }
            }
        } else if status=="waiting" {
            let zero=timer_snapshot.get("zeroAt").and_then(Value::as_str).unwrap_or("");
            let zero_time=chrono::DateTime::parse_from_rfc3339(zero).map(|v|v.with_timezone(&Utc)).unwrap_or(now);
            let delay=state.pointer("/settings/autoCoverDelaySeconds").and_then(Value::as_i64).unwrap_or(0).clamp(0,120);
            if (now-zero_time).num_seconds()>=delay {
                let auto_cover=timer_snapshot.get("autoCover").and_then(Value::as_bool).unwrap_or(true);
                if auto_cover {
                    if let Some(overlay)=state.get_mut("overlay").and_then(Value::as_object_mut) {
                        overlay.insert("visible".into(),json!(true)); overlay.insert("mode".into(),json!("cover")); overlay.insert("activeSpeakerIndices".into(),json!([]));
                    }
                }
                let timer=state.get_mut("timer").and_then(Value::as_object_mut).unwrap();
                timer.insert("status".into(),json!("idle")); timer.insert("elapsedSeconds".into(),json!(0)); timer.insert("remainingSeconds".into(),json!(duration)); timer.insert("zeroAt".into(),json!("")); changed=true; durable_change=true;
            }
        }
        if !changed { return Ok(None); }
        bump_revision(&mut state);
        let snapshot=state.clone();
        if durable_change {
            if let Err(e)=self.persist(&snapshot).await { *state=previous; return Err(format!("falha ao persistir temporizador: {e:#}")); }
        }
        Ok(Some(snapshot))
    }

    pub async fn presentation_action(&self, incoming: &Value) -> Result<Value, String> {
        let action = incoming.get("action").and_then(Value::as_str).unwrap_or("");
        let mut state = self.inner.write().await;
        let previous = state.clone();
        let requested_part = incoming.get("partId").and_then(Value::as_str).unwrap_or("");
        let requested_part_exists = state.pointer("/meeting/program").and_then(Value::as_array).map(|a| a.iter().any(|p| p.get("id").and_then(Value::as_str)==Some(requested_part))).unwrap_or(false);
        if !state.get("overlay").map(Value::is_object).unwrap_or(false) { state["overlay"] = json!({}); }
        let overlay = state["overlay"].as_object_mut().unwrap();
        match action {
            "cover" | "timer" => { overlay.insert("visible".into(),json!(true)); overlay.insert("mode".into(),json!(action)); overlay.insert("activeSpeakerIndices".into(),json!([])); }
            "hide" => { overlay.insert("visible".into(),json!(false)); overlay.insert("activeSpeakerIndices".into(),json!([])); }
            "qr" => {
                let raw_url = overlay.get("resource").and_then(|r|r.get("url")).and_then(Value::as_str).unwrap_or("").trim();
                let valid_url = reqwest::Url::parse(raw_url).ok().filter(|url| {
                    matches!(url.scheme(), "http" | "https")
                        && url.host_str().is_some()
                        && url.username().is_empty()
                        && url.password().is_none()
                }).is_some();
                if !valid_url {
                    return Err("Informe um link HTTP ou HTTPS válido antes de exibir o código QR.".into());
                }
                overlay.insert("visible".into(),json!(true)); overlay.insert("mode".into(),json!("qr")); overlay.insert("activeSpeakerIndices".into(),json!([]));
            }
            "part" => {
                if requested_part.is_empty() { return Err("Selecione uma parte válida.".into()); }
                if !requested_part_exists { return Err("A parte selecionada não existe na reunião carregada.".into()); }
                overlay.insert("selectedPartId".into(),json!(requested_part)); overlay.insert("activePartId".into(),json!(requested_part));
                overlay.insert("visible".into(),json!(true)); overlay.insert("mode".into(),json!("part")); overlay.insert("activeSpeakerIndices".into(),json!([]));
                if let Some(index)=incoming.get("studyMaterialIndex").and_then(Value::as_u64) { overlay.insert("studyMaterialIndex".into(),json!(index)); }
                if let Some(resource)=incoming.get("resource").and_then(Value::as_object) {
                    let url=resource.get("url").and_then(Value::as_str).unwrap_or("");
                    if !url.is_empty() && !(url.starts_with("http://") || url.starts_with("https://")) { return Err("O link do código QR deve começar com http:// ou https://.".into()); }
                    let mut normalized=serde_json::Map::new();
                    for key in ["label","title","subtitle","url","caption"] { if let Some(v)=resource.get(key) { normalized.insert(key.into(),v.clone()); } }
                    overlay.insert("resource".into(),Value::Object(normalized));
                }
            }
            "speaker" => {
                let index=incoming.get("index").and_then(Value::as_u64).ok_or("O slot do lower third não foi informado.")?;
                if index>3 { return Err("O slot do lower third deve estar entre 0 e 3.".into()); }
                overlay.insert("activeSpeakerIndex".into(),json!(index)); overlay.insert("activeSpeakerIndices".into(),json!([index])); overlay.insert("visible".into(),json!(false));
            }
            _ => return Err("Ação de apresentação inválida.".into()),
        }
        bump_revision(&mut state);
        let snapshot=state.clone();
        if let Err(e)=self.persist(&snapshot).await { *state=previous; return Err(format!("falha ao persistir estado: {e:#}")); }
        Ok(snapshot)
    }

    pub async fn settings_action(&self, incoming: &Value) -> Result<Value, String> {
        let settings=incoming.get("settings").and_then(Value::as_object)
            .ok_or_else(||"O corpo da solicitação precisa conter settings.".to_string())?;
        let mut state=self.inner.write().await;
        let previous=state.clone();
        if !state.get("settings").map(Value::is_object).unwrap_or(false) { state["settings"]=json!({}); }
        if settings.get("reset").is_some() {
            return Err("A restauração de padrões será migrada junto com o esquema completo de configurações. Nenhuma configuração foi alterada.".into());
        }
        // Merge apenas no objeto settings; o restante do estado e os campos
        // desconhecidos continuam preservados.
        for (key,value) in settings { state["settings"][key]=value.clone(); }
        if let Some(mode)=incoming.get("performanceMode").and_then(Value::as_str) {
            if ["low","normal","full","custom"].contains(&mode) { state["overlay"]["performanceMode"]=json!(mode); }
        }
        bump_revision(&mut state);
        let snapshot=state.clone();
        if let Err(e)=self.persist(&snapshot).await { *state=previous; return Err(format!("falha ao salvar configurações: {e:#}")); }
        Ok(snapshot)
    }

    /// Edição básica e validada do programa da reunião. Mantém os campos
    /// desconhecidos de cada parte para não destruir metadados do catálogo oficial.
    pub async fn program_action(&self, incoming: &Value) -> Result<Value, String> {
        let action = incoming.get("action").and_then(Value::as_str).unwrap_or("");
        let mut guard = self.inner.write().await;
        // Work on a detached copy: validation or upload failures cannot leave
        // partially-mutated in-memory state behind.
        let mut state = guard.clone();
        if state.pointer("/meeting/program").and_then(Value::as_array).is_none() {
            return Err("Não há uma reunião carregada para editar.".into());
        }
        match action {
            "add" => {
                let title = incoming.get("title").and_then(Value::as_str).unwrap_or("").trim();
                if title.is_empty() { return Err("Informe o título da parte.".into()); }
                let section = incoming.get("section").and_then(Value::as_str).unwrap_or("PROGRAMA").trim();
                let id = format!("custom-{}", uuid_like());
                let mut part = json!({
                    "id": id,
                    "number": 0,
                    "section": section.chars().take(120).collect::<String>().to_uppercase(),
                    "sectionKey": section_key(section),
                    "title": title.chars().take(240).collect::<String>(),
                    "duration": incoming.get("duration").and_then(Value::as_str).unwrap_or("").chars().take(20).collect::<String>(),
                    "detail": incoming.get("detail").and_then(Value::as_str).unwrap_or("").chars().take(800).collect::<String>(),
                    "display": {"title":true,"duration":true,"detail":true,"image":true,"qr":false,"study":true},
                    "study": {"book":"","chapter":"","subject":"","title":"","sourceUrl":"","documentId":null,"imagePath":null},
                    "resourceTitle":"", "resourceSubtitle":"", "resourceUrl":"", "resourceCaption":"", "resourceCustom":false,
                    "imagePath":null, "imageSourceUrl":""
                });
                if let Some(display) = incoming.get("display").and_then(Value::as_object) {
                    for key in ["title", "duration", "detail", "image", "qr", "study"] {
                        if let Some(value) = display.get(key).and_then(Value::as_bool) { part["display"][key] = json!(value); }
                    }
                }
                apply_program_extras(&mut part, incoming)?;
                if let Some(data_url)=incoming.get("imageData").and_then(Value::as_str).filter(|v|!v.trim().is_empty()) {
                    part["imagePath"]=json!(self.save_custom_image(data_url).await?);
                    part["imageSourceUrl"]=json!("");
                } else if incoming.get("imageUrl").and_then(Value::as_str).map(str::trim).filter(|v|!v.is_empty()).is_some() {
                    return Err("O download de imagens por URL será migrado na próxima etapa. Envie o arquivo de imagem por enquanto.".into());
                }
                let new_id = {
                    let program = state.pointer_mut("/meeting/program").and_then(Value::as_array_mut).unwrap();
                    let next_number=program.len()+1;
                    part["number"]=json!(next_number);
                    program.push(part);
                    program.last().and_then(|p| p.get("id")).cloned().unwrap_or(Value::Null)
                };
                if state.get("settings").is_some() {
                    if incoming.pointer("/display/qr").and_then(Value::as_bool)==Some(true) { push_unique(&mut state["settings"]["partQrIds"], new_id.clone()); }
                    if incoming.pointer("/display/image").and_then(Value::as_bool)==Some(false) { push_unique(&mut state["settings"]["partImageHiddenIds"], new_id.clone()); }
                    if incoming.pointer("/display/study").and_then(Value::as_bool)==Some(true) { push_unique(&mut state["settings"]["partStudyDetailsIds"], new_id); }
                }
            }
            "update" => {
                let id = incoming.get("id").and_then(Value::as_str).unwrap_or("");
                {
                    let program = state.pointer_mut("/meeting/program").and_then(Value::as_array_mut).unwrap();
                    let part = program.iter_mut().find(|p| p.get("id").and_then(Value::as_str)==Some(id))
                        .ok_or_else(|| "A parte selecionada não foi encontrada.".to_string())?;
                    for (field, max) in [("title",240usize),("duration",20),("detail",800)] {
                        if let Some(value) = incoming.get(field).and_then(Value::as_str) { part[field] = json!(value.trim().chars().take(max).collect::<String>()); }
                    }
                    if let Some(section) = incoming.get("section").and_then(Value::as_str) {
                        part["section"] = json!(section.trim().chars().take(120).collect::<String>().to_uppercase());
                        part["sectionKey"] = json!(section_key(section));
                    }
                    if let Some(display) = incoming.get("display").and_then(Value::as_object) {
                        if !part.get("display").map(Value::is_object).unwrap_or(false) { part["display"]=json!({}); }
                        for key in ["title", "duration", "detail", "image", "qr", "study"] {
                            if let Some(value)=display.get(key).and_then(Value::as_bool) { part["display"][key]=json!(value); }
                        }
                    }
                    apply_program_extras(part, incoming)?;
                    if let Some(data_url)=incoming.get("imageData").and_then(Value::as_str).filter(|v|!v.trim().is_empty()) {
                        part["imagePath"]=json!(self.save_custom_image(data_url).await?);
                        part["imageSourceUrl"]=json!("");
                    } else if incoming.get("imageUrl").and_then(Value::as_str).map(str::trim).filter(|v|!v.is_empty()).is_some() {
                        return Err("O download de imagens por URL será migrado na próxima etapa. Envie o arquivo de imagem por enquanto.".into());
                    }
                }
                // Atualiza as listas de preferências de exibição somente quando
                // a propriedade foi explicitamente enviada.
                if let Some(display) = incoming.get("display").and_then(Value::as_object) {
                    for (field, list) in [("qr","partQrIds"),("image","partImageHiddenIds"),("study","partStudyDetailsIds")] {
                        if let Some(enabled)=display.get(field).and_then(Value::as_bool) {
                            let arr=state.pointer_mut(&format!("/settings/{list}")).and_then(Value::as_array_mut);
                            if let Some(arr)=arr { arr.retain(|v|v.as_str()!=Some(id)); }
                            let should_add=match field {"qr"=>enabled,"image"=>!enabled,"study"=>enabled,_=>false};
                            if should_add { push_unique(&mut state["settings"][list],json!(id)); }
                        }
                    }
                }
            }
            "delete" => {
                let id = incoming.get("id").and_then(Value::as_str).unwrap_or("");
                let first_id = {
                    let program = state.pointer_mut("/meeting/program").and_then(Value::as_array_mut).unwrap();
                    let before=program.len();
                    program.retain(|p|p.get("id").and_then(Value::as_str)!=Some(id));
                    if before==program.len() { return Err("A parte selecionada não foi encontrada.".into()); }
                    program.first().and_then(|p|p.get("id")).cloned().unwrap_or(json!(""))
                };
                if state.pointer("/overlay/selectedPartId").and_then(Value::as_str)==Some(id) {
                    state["overlay"]["selectedPartId"]=first_id.clone();
                }
                if state.pointer("/overlay/activePartId").and_then(Value::as_str)==Some(id) {
                    state["overlay"]["activePartId"]=first_id;
                }
                for list in ["partQrIds","partImageHiddenIds","partStudyDetailsIds"] {
                    if let Some(arr)=state.pointer_mut(&format!("/settings/{list}")).and_then(Value::as_array_mut) { arr.retain(|v|v.as_str()!=Some(id)); }
                }
            }
            _ => return Err("Ação de programa inválida.".into()),
        }
        bump_revision(&mut state);
        let snapshot=state.clone();
        self.persist(&snapshot).await.map_err(|e|format!("falha ao salvar o programa: {e:#}"))?;
        *guard=snapshot.clone();
        Ok(snapshot)
    }

    /// Controles de operação mantêm o contrato do painel: timelineStart,
    /// timelineReset e nextCue.
    pub async fn operation_action(&self, incoming: &Value) -> Result<Value, String> {
        let action=incoming.get("action").and_then(Value::as_str).unwrap_or("");
        let mut state=self.inner.write().await;
        let previous=state.clone();
        if state.pointer("/settings/timelineEnabled").and_then(Value::as_bool)==Some(false) && ["timelineStart","timelineReset"].contains(&action) {
            return Err("A linha do tempo está desativada nas configurações.".into());
        }
        let parts=state.pointer("/meeting/program").and_then(Value::as_array).cloned().unwrap_or_default();
        match action {
            "nextCue" => {
                if parts.is_empty() { return Err("A reunião não possui partes para avançar.".into()); }
                let selected=state.pointer("/overlay/selectedPartId").and_then(Value::as_str).unwrap_or("");
                let current=parts.iter().position(|p|p.get("id").and_then(Value::as_str)==Some(selected));
                let next_index=current.map(|i|i+1).unwrap_or(0);
                let next=parts.get(next_index).ok_or_else(||"Você já está na última parte da reunião.".to_string())?;
                let id=next.get("id").cloned().unwrap_or(Value::Null);
                state["overlay"]["selectedPartId"]=id.clone();
                state["overlay"]["studyMaterialIndex"]=json!(0);
                if state.pointer("/operation/timeline/phase").and_then(Value::as_str)==Some("waiting") { state["operation"]["timeline"]["phase"]=json!("ready"); }
                state["operation"]["timeline"]["pendingPartId"]=json!("");
                state["operation"]["timeline"]["pendingPrepareAt"]=json!("");
                if state.pointer("/settings/nextCueBehavior").and_then(Value::as_str)==Some("air") {
                    let show_qr=state.pointer("/settings/qrInPartEnabled").and_then(Value::as_bool)!=Some(false)
                        && state.pointer("/settings/partQrIds").and_then(Value::as_array).map(|a|a.iter().any(|v|v==&id)).unwrap_or(false);
                    state["overlay"]["visible"]=json!(true); state["overlay"]["mode"]=json!("part");
                    state["overlay"]["activePartId"]=id.clone(); state["overlay"]["activeSpeakerIndices"]=json!([]);
                    if !show_qr { state["overlay"]["resource"]=json!({"label":"Material para leitura","title":"","subtitle":"","url":"","caption":"Leia no site"}); }
                    else { set_part_resource(&mut state, next); }
                }
            }
            "timelineStart" => {
                let anchor=incoming.get("partId").and_then(Value::as_str).or_else(||state.pointer("/overlay/selectedPartId").and_then(Value::as_str)).unwrap_or("").to_string();
                if !parts.iter().any(|p|p.get("id").and_then(Value::as_str)==Some(anchor.as_str())) { return Err("Selecione uma parte válida para iniciar a linha do tempo.".into()); }
                let now=Utc::now().to_rfc3339();
                let timeline=&mut state["operation"]["timeline"];
                timeline["startedAt"]=json!(now); timeline["anchorPartId"]=json!(anchor.clone()); timeline["sessionId"]=json!(uuid_like());
                timeline["phase"]=json!("running"); timeline["activeStartedAt"]=json!(now); timeline["segmentElapsedSeconds"]=json!(0);
                timeline["activeItemId"]=json!(anchor.clone()); timeline["expectedItemId"]=json!("");
                timeline["pendingPartId"]=json!(""); timeline["pendingPrepareAt"]=json!(""); timeline["lastTransitionAt"]=json!(now);
                if let Some(index)=parts.iter().position(|p|p.get("id").and_then(Value::as_str)==Some(anchor.as_str())) {
                    timeline["expectedItemId"]=parts.get(index+1).and_then(|p|p.get("id")).cloned().unwrap_or(json!(""));
                }
            }
            "timelineReset" => {
                state["operation"]["timeline"]=json!({"startedAt":"","anchorPartId":"","sessionId":"","phase":"idle","activeItemId":"","expectedItemId":"","elapsedSeconds":0,"completedSeconds":0,"actualCompletedSeconds":0,"unknownSegmentCount":0,"schedule":[],"activeStartedAt":"","segmentElapsedSeconds":0,"lastCompletedItemId":"","pendingPartId":"","pendingPrepareAt":"","lastTransitionAt":"","lastCompletedPartId":"","mediaSessionId":""});
            }
            _ => return Err("Ação de operação inválida.".into()),
        }
        bump_revision(&mut state);
        let snapshot=state.clone();
        if let Err(e)=self.persist(&snapshot).await { *state=previous; return Err(format!("falha ao salvar a operação: {e:#}")); }
        Ok(snapshot)
    }

    pub async fn speaker_action(&self, incoming: &Value) -> Result<Value, String> {
        let mut state=self.inner.write().await;
        let previous=state.clone();
        let action=incoming.get("action").and_then(Value::as_str).unwrap_or("toggle");
        let current=state.pointer("/overlay/activeSpeakerIndices").and_then(Value::as_array).cloned().unwrap_or_default();
        let mut indices:Vec<u64>=current.iter().filter_map(Value::as_u64).filter(|v|*v<=3).collect();
        if action=="speaker-set" || action=="set" {
            indices=incoming.get("indices").and_then(Value::as_array).map(|a|a.iter().filter_map(Value::as_u64).filter(|v|*v<=3).collect()).unwrap_or_default();
        } else {
            let index=incoming.get("index").and_then(Value::as_u64).filter(|v|*v<=3).ok_or("O slot do lower third deve estar entre 0 e 3.")?;
            if let Some(position)=indices.iter().position(|v|*v==index) { indices.remove(position); } else { indices.push(index); }
        }
        indices.sort_unstable(); indices.dedup();
        state["overlay"]["activeSpeakerIndices"]=json!(indices);
        if let Some(index)=incoming.get("index").and_then(Value::as_u64).filter(|v|*v<=3) { state["overlay"]["activeSpeakerIndex"]=json!(index); }
        else if let Some(index)=indices.first() { state["overlay"]["activeSpeakerIndex"]=json!(index); }
        if !indices.is_empty() { state["overlay"]["visible"]=json!(false); }
        bump_revision(&mut state);
        let snapshot=state.clone();
        if let Err(e)=self.persist(&snapshot).await { *state=previous; return Err(format!("falha ao salvar lower thirds: {e:#}")); }
        Ok(snapshot)
    }

    pub async fn add_notification(&self, incoming: &Value) -> Result<Value, String> {
        let mut state=self.inner.write().await;
        let previous=state.clone();
        if !state.get("notifications").map(Value::is_array).unwrap_or(false) { state["notifications"]=json!([]); }
        let title=incoming.get("title").and_then(Value::as_str).unwrap_or("Aviso").chars().take(100).collect::<String>();
        let message=incoming.get("message").and_then(Value::as_str).unwrap_or("").chars().take(500).collect::<String>();
        let entry=json!({"id":uuid_like(),"title":title,"message":message,"createdAt":Utc::now().to_rfc3339(),"type":incoming.get("type").and_then(Value::as_str).unwrap_or("info")});
        state["notifications"].as_array_mut().unwrap().push(entry.clone());
        let len=state["notifications"].as_array().unwrap().len();
        if len>100 {
            let trimmed=state["notifications"].as_array().unwrap()[len-100..].to_vec();
            state["notifications"]=json!(trimmed);
        }
        bump_revision(&mut state); let snapshot=state.clone();
        if let Err(e)=self.persist(&snapshot).await { *state=previous; return Err(format!("falha ao persistir estado: {e:#}")); }
        Ok(entry)
    }

    async fn save_custom_image(&self, data_url: &str) -> Result<String, String> {
        if data_url.len()>12_000_000 { return Err("A imagem selecionada é muito grande.".into()); }
        let (mime,encoded)=data_url.split_once(",").ok_or("A imagem deve ser JPG, PNG ou WebP.")?;
        let extension=if mime.eq_ignore_ascii_case("data:image/jpeg;base64") {"jpg"}
            else if mime.eq_ignore_ascii_case("data:image/png;base64") {"png"}
            else if mime.eq_ignore_ascii_case("data:image/webp;base64") {"webp"}
            else { return Err("A imagem deve ser JPG, PNG ou WebP.".into()); };
        let bytes=STANDARD.decode(encoded).map_err(|_|"Não foi possível interpretar a imagem selecionada.")?;
        if bytes.len()>8*1024*1024 { return Err("A imagem selecionada deve ter no máximo 8 MB.".into()); }
        let file_name=format!("custom-part-{}.{}",uuid_like(),extension);
        let root=self.file.parent().and_then(|p|p.parent()).unwrap_or_else(||std::path::Path::new("."));
        let folder=root.join("cache").join("external").join("manual");
        fs::create_dir_all(&folder).await.map_err(|e|format!("não foi possível criar a pasta de imagens: {e}"))?;
        fs::write(folder.join(&file_name),bytes).await.map_err(|e|format!("não foi possível salvar a imagem: {e}"))?;
        Ok(format!("/cache/external/manual/{file_name}"))
    }

    async fn persist(&self, state: &Value) -> Result<()> {
        let bytes = serde_json::to_vec_pretty(state)?;
        let tmp = self.file.with_extension("json.tmp");
        fs::write(&tmp, bytes).await?;
        // Windows does not replace an existing destination with rename().
        #[cfg(windows)]
        if fs::try_exists(self.file.as_ref()).await.unwrap_or(false) {
            fs::remove_file(self.file.as_ref()).await?;
        }
        fs::rename(&tmp, self.file.as_ref()).await
            .with_context(|| format!("não foi possível substituir {}", self.file.display()))?;
        Ok(())
    }
}

fn section_key(section: &str) -> String {
    let normalized=section.to_lowercase();
    if normalized.contains("tesouro") {"treasures".into()} else if normalized.contains("minist") {"ministry".into()}
    else if normalized.contains("vida") || normalized.contains("congreg") {"living".into()} else {"neutral".into()}
}
fn push_unique(target: &mut Value, value: Value) {
    if !target.is_array() { *target=json!([]); }
    if let Some(items)=target.as_array_mut() { if !items.contains(&value) { items.push(value); } }
}
fn apply_program_extras(part: &mut Value, incoming: &Value) -> Result<(), String> {
    if let Some(study)=incoming.get("study").and_then(Value::as_object) {
        if !part.get("study").map(Value::is_object).unwrap_or(false) { part["study"]=json!({}); }
        for (source,target) in [("book","book"),("context","subject"),("title","title")] {
            if let Some(value)=study.get(source).and_then(Value::as_str) {
                let clean=value.trim().chars().take(180).collect::<String>();
                part["study"][target]=json!(clean);
            }
        }
    }
    if let Some(qr)=incoming.get("qr").and_then(Value::as_object) {
        for (source,target,max) in [("title","resourceTitle",180usize),("subtitle","resourceSubtitle",180),("url","resourceUrl",900),("caption","resourceCaption",100)] {
            if let Some(value)=qr.get(source).and_then(Value::as_str) {
                let value=value.trim();
                if source=="url" && !value.is_empty() && !(value.starts_with("http://") || value.starts_with("https://")) { return Err("O link do QR deve começar com http:// ou https://.".into()); }
                part[target]=json!(value.chars().take(max).collect::<String>());
            }
        }
        if let Some(custom)=qr.get("custom").and_then(Value::as_bool) { part["resourceCustom"]=json!(custom); }
    }
    Ok(())
}
fn set_part_resource(state: &mut Value, part: &Value) {
    let url=part.get("resourceUrl").and_then(Value::as_str).unwrap_or("");
    state["overlay"]["resource"]=if url.starts_with("http://") || url.starts_with("https://") {
        json!({"label":"Material para leitura","title":part.get("resourceTitle").cloned().unwrap_or(Value::Null),"subtitle":part.get("resourceSubtitle").cloned().unwrap_or(Value::Null),"url":url,"caption":part.get("resourceCaption").cloned().unwrap_or(json!("Leia no site"))})
    } else { json!({"label":"Material para leitura","title":"","subtitle":"","url":"","caption":"Leia no site"}) };
}

fn stop_video_state(state: &mut Value) {
    if let Some(video)=state.pointer_mut("/overlay/video") {
        video["url"]=json!(""); video["playing"]=json!(false); video["desiredPlaying"]=json!(false); video["status"]=json!("idle"); video["observedStatus"]=json!("idle"); video["currentTime"]=json!(0); video["sessionId"]=json!("");
    }
    state["overlay"]["visible"]=json!(true); state["overlay"]["mode"]=json!("cover"); state["overlay"]["activeSpeakerIndices"]=json!([]);
}

fn default_state() -> Value {
    json!({
        "version": 8,
        "revision": 0,
        "meeting": null,
        "mediaItems": [],
        "operation": { "timeline": { "startedAt":"", "anchorPartId":"", "sessionId":"", "phase":"idle", "activeItemId":"", "expectedItemId":"", "elapsedSeconds":0, "completedSeconds":0, "actualCompletedSeconds":0, "unknownSegmentCount":0, "schedule":[], "activeStartedAt":"", "segmentElapsedSeconds":0, "lastCompletedItemId":"", "pendingPartId":"", "pendingPrepareAt":"", "lastTransitionAt":"", "lastCompletedPartId":"", "mediaSessionId":"" } },
        "overlay": { "visible":false, "mode":"cover", "selectedPartId":"", "activePartId":"", "performanceMode":"full", "speaker":{"name":"","description":"","showDescription":true}, "speakers":[{"name":"","description":"","showDescription":true},{"name":"","description":"","showDescription":true},{"name":"","description":"","showDescription":true},{"name":"","description":"","showDescription":true}], "activeSpeakerIndex":0, "activeSpeakerIndices":[], "studyMaterialIndex":0, "resource":{"label":"Material para leitura","title":"","subtitle":"","url":"","caption":"Leia no site"}, "video":{"url":"","poster":"","sourceId":"","duration":0,"playing":false,"title":"","description":"","currentTime":0,"volume":100,"desiredPlaying":false,"observedStatus":"idle","showTitle":false,"sectionKey":"neutral","partId":""} },
        "timer": { "displayMode":"timer", "durationSeconds":300, "remainingSeconds":300, "elapsedSeconds":0, "status":"idle", "autoCover":true, "startedAt":"", "zeroAt":"" },
        "settings": { "sourceLanguage":"pt", "panelScale":"normal", "overlayScale":"normal", "sectionOrder":["presentation","program","timer","media","resource","speakers","settings"], "lowerThirdLayout":"split", "speakerPositions":["left","center","right","right"], "speakerSlotCount":2, "panelTheme":"dark", "cacheWeeks":3, "videoQuality":"1080p", "outputResolution":"auto" },
        "sourceDiagnostics":[], "activity":{"onlineStatus":"unknown","lastOnlineSuccess":"","lastOnlineAttempt":"","lastOnlineError":"","lastLocalSave":"","lastOperatorChange":"","lastOperatorAction":""}, "notifications":[], "lastError":"", "startup":{"status":"idle","progress":100,"message":"Servidor pronto."}, "lastUpdated":Utc::now().to_rfc3339()
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[tokio::test]
    async fn video_commands_create_session_and_reject_stale_telemetry() {
        let dir=tempfile::tempdir().unwrap(); let path=dir.path().join("state.json");
        let mut initial=default_state(); initial["mediaItems"]=json!([{"id":"clip-1","type":"video","title":"Clip","url":"https://example.org/clip.mp4"}]);
        fs::write(&path,serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app=AppState::load(path).await.unwrap();
        let playing=app.video_action(&json!({"action":"play","id":"clip-1"})).await.unwrap();
        assert_eq!(playing.pointer("/overlay/video/title").and_then(Value::as_str),Some("Clip"));
        assert_eq!(playing.pointer("/overlay/video/playing").and_then(Value::as_bool),Some(true));
        let session=playing.pointer("/overlay/video/sessionId").and_then(Value::as_str).unwrap().to_string();
        let revision=playing.pointer("/overlay/video/commandRevision").and_then(Value::as_u64).unwrap();
        let paused=app.video_action(&json!({"action":"pause","sessionId":session})).await.unwrap();
        assert_eq!(paused.pointer("/overlay/video/playing").and_then(Value::as_bool),Some(false));
        let before=paused.pointer("/overlay/video/currentTime").cloned();
        let stale=app.video_action(&json!({"action":"sync","sessionId":session,"commandRevision":revision,"currentTime":88,"duration":120,"status":"playing"})).await.unwrap();
        assert_eq!(stale.pointer("/overlay/video/currentTime").cloned(),before);
    }

    #[tokio::test]
    async fn video_seek_volume_and_stop_are_persisted() {
        let dir=tempfile::tempdir().unwrap(); let path=dir.path().join("state.json");
        let mut initial=default_state(); initial["mediaItems"]=json!([{"id":"clip-1","type":"video","url":"https://example.org/clip.mp4","duration":60}]);
        fs::write(&path,serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app=AppState::load(path.clone()).await.unwrap();
        let playing=app.video_action(&json!({"action":"play","id":"clip-1"})).await.unwrap();
        let session=playing.pointer("/overlay/video/sessionId").and_then(Value::as_str).unwrap().to_string();
        let seek=app.video_action(&json!({"action":"seek","sessionId":session,"position":90})).await.unwrap();
        assert_eq!(seek.pointer("/overlay/video/currentTime").and_then(Value::as_f64),Some(60.0));
        let volume=app.video_action(&json!({"action":"volume","volume":37})).await.unwrap();
        assert_eq!(volume.pointer("/overlay/video/volume").and_then(Value::as_f64),Some(37.0));
        let stopped=app.video_action(&json!({"action":"stop"})).await.unwrap();
        assert_eq!(stopped.pointer("/overlay/video/status").and_then(Value::as_str),Some("idle"));
        let persisted:Value=serde_json::from_slice(&fs::read(path).await.unwrap()).unwrap();
        assert_eq!(persisted.pointer("/overlay/video/url").and_then(Value::as_str),Some(""));
    }

    #[tokio::test]
    async fn manual_media_save_and_delete_preserve_other_items() {
        let dir=tempfile::tempdir().unwrap(); let path=dir.path().join("state.json");
        let mut initial=default_state(); initial["mediaItems"]=json!([{"id":"keep","type":"image","url":"https://example.org/a.png"}]);
        fs::write(&path,serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app=AppState::load(path).await.unwrap();
        let saved=app.media_action(&json!({"action":"save","id":"manual-1","type":"video","title":"Teste","url":"/cache/external/manual/video.mp4"})).await.unwrap();
        assert_eq!(saved.pointer("/state/mediaItems/1/id").and_then(Value::as_str),Some("manual-1"));
        let deleted=app.media_action(&json!({"action":"delete","id":"manual-1"})).await.unwrap();
        assert_eq!(deleted.pointer("/state/mediaItems/0/id").and_then(Value::as_str),Some("keep"));
        assert_eq!(deleted["removedIds"],json!(["manual-1"]));
    }

    #[tokio::test]
    async fn loads_existing_state_and_preserves_unrelated_sections() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        fs::write(&path, br#"{"revision":4,"meeting":{"id":"m1"},"overlay":{"visible":false,"mode":"cover"}}"#).await.unwrap();
        let app = AppState::load(path.clone()).await.unwrap();
        let result = app.update_from_panel(&json!({"overlay":{"visible":true,"mode":"part"}})).await.unwrap();
        assert_eq!(result["revision"], 5);
        assert_eq!(result["meeting"]["id"], "m1");
        assert_eq!(result["overlay"]["visible"], true);
        let persisted: Value = serde_json::from_slice(&fs::read(path).await.unwrap()).unwrap();
        assert_eq!(persisted["revision"], 5);
    }

    #[tokio::test]
    async fn official_media_library_persists_without_touching_custom_media() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let mut initial = default_state();
        initial["meeting"] = json!({"id":"week-1","program":[],"mediaLibrary":[]});
        initial["mediaItems"] = json!([{"id":"manual-1","source":"manual","url":"/cache/manual.mp4"}]);
        fs::write(&path, serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app = AppState::load(path.clone()).await.unwrap();
        let updated = app.set_official_media_library(vec![json!({"id":"official-1","role":"song"})]).await.unwrap();
        assert_eq!(updated["meeting"]["mediaLibrary"].as_array().unwrap().len(), 1);
        assert_eq!(updated["mediaItems"][0]["id"], "manual-1");
        let persisted: Value = serde_json::from_slice(&fs::read(path).await.unwrap()).unwrap();
        assert_eq!(persisted["meeting"]["mediaLibrary"][0]["id"], "official-1");
        assert_eq!(persisted["mediaItems"][0]["id"], "manual-1");
    }

    #[tokio::test]
    async fn rebuilding_official_library_preserves_local_cache_metadata() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let mut initial = default_state();
        initial["meeting"] = json!({"id":"week-1","program":[],"mediaLibrary":[{"id":"old","url":"https://jw-cdn.org/video.mp4","localUrl":"/cache/shared/media/video.mp4","playbackUrl":"/cache/shared/media/video.mp4","cacheStatus":"downloaded","cachedBytes":42}]});
        fs::write(&path, serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app = AppState::load(path).await.unwrap();
        let updated = app.set_official_media_library(vec![json!({"id":"new","url":"https://jw-cdn.org/video.mp4","type":"video"})]).await.unwrap();
        assert_eq!(updated["meeting"]["mediaLibrary"][0]["playbackUrl"], "/cache/shared/media/video.mp4");
        assert_eq!(updated["meeting"]["mediaLibrary"][0]["cachedBytes"], 42);
    }

    #[tokio::test]
    async fn media_cache_result_updates_current_library_atomically() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let mut initial = default_state();
        initial["meeting"] = json!({"id":"week-1","program":[],"mediaLibrary":[{"id":"m1","url":"https://jw-cdn.org/video.mp4"}]});
        fs::write(&path, serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app = AppState::load(path).await.unwrap();
        let updated = app.apply_media_cache_result("https://jw-cdn.org/video.mp4", Some("m1"), "shared/media/video.mp4", "/cache/shared/media/video.mp4", 123, false).await.unwrap();
        assert_eq!(updated["meeting"]["mediaLibrary"][0]["cacheStatus"], "downloaded");
        assert_eq!(updated["meeting"]["mediaLibrary"][0]["cachedBytes"], 123);
    }

    #[tokio::test]
    async fn timer_actions_validate_and_persist_duration() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let app = AppState::load(path.clone()).await.unwrap();
        let updated = app.timer_action(&json!({"action":"setDuration","value":420})).await.unwrap();
        assert_eq!(updated["timer"]["durationSeconds"], 420);
        assert_eq!(updated["timer"]["remainingSeconds"], 420);
        assert_eq!(updated["revision"], 1);
        assert!(app.timer_action(&json!({"action":"setDuration","value":0})).await.is_err());
        let persisted: Value = serde_json::from_slice(&fs::read(path).await.unwrap()).unwrap();
        assert_eq!(persisted["timer"]["durationSeconds"], 420);
    }

    #[tokio::test]
    async fn presentation_rejects_unknown_part_and_accepts_cover() {
        let dir = tempfile::tempdir().unwrap();
        let app = AppState::load(dir.path().join("state.json")).await.unwrap();
        assert!(app.presentation_action(&json!({"action":"part","partId":"missing"})).await.is_err());
        let updated = app.presentation_action(&json!({"action":"cover"})).await.unwrap();
        assert_eq!(updated["overlay"]["visible"], true);
        assert_eq!(updated["overlay"]["mode"], "cover");
    }

    #[tokio::test]
    async fn notification_is_added_to_persisted_state() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let app = AppState::load(path.clone()).await.unwrap();
        let item = app.add_notification(&json!({"title":"Teste","message":"Mensagem"})).await.unwrap();
        assert_eq!(item["title"], "Teste");
        let persisted: Value = serde_json::from_slice(&fs::read(path).await.unwrap()).unwrap();
        assert_eq!(persisted["notifications"].as_array().unwrap().len(), 1);
    }

    #[tokio::test]
    async fn program_add_update_delete_are_validated_and_persisted() {
        let dir=tempfile::tempdir().unwrap();
        let path=dir.path().join("state.json");
        let mut initial=default_state();
        initial["meeting"]=json!({"program":[{"id":"p1","title":"Parte original","duration":"5 min"}]});
        fs::write(&path,serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app=AppState::load(path.clone()).await.unwrap();
        let added=app.program_action(&json!({"action":"add","title":"Nova parte","section":"PROGRAMA","duration":"3 min"})).await.unwrap();
        assert_eq!(added["meeting"]["program"].as_array().unwrap().len(),2);
        let id=added["meeting"]["program"][1]["id"].as_str().unwrap().to_string();
        let updated=app.program_action(&json!({"action":"update","id":id,"title":"Título revisado"})).await.unwrap();
        assert_eq!(updated["meeting"]["program"][1]["title"],"Título revisado");
        let deleted=app.program_action(&json!({"action":"delete","id":id})).await.unwrap();
        assert_eq!(deleted["meeting"]["program"].as_array().unwrap().len(),1);
        assert!(app.program_action(&json!({"action":"add","title":" ",})).await.is_err());
        let saved:Value=serde_json::from_slice(&fs::read(path).await.unwrap()).unwrap();
        assert_eq!(saved["meeting"]["program"].as_array().unwrap().len(),1);
    }

    #[tokio::test]
    async fn next_cue_and_timeline_controls_work() {
        let dir=tempfile::tempdir().unwrap();
        let path=dir.path().join("state.json");
        let mut initial=default_state();
        initial["meeting"]=json!({"program":[{"id":"p1","title":"Um"},{"id":"p2","title":"Dois"}]});
        initial["overlay"]["selectedPartId"]=json!("p1");
        fs::write(&path,serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app=AppState::load(path).await.unwrap();
        let next=app.operation_action(&json!({"action":"nextCue"})).await.unwrap();
        assert_eq!(next["overlay"]["selectedPartId"],"p2");
        let started=app.operation_action(&json!({"action":"timelineStart","partId":"p1"})).await.unwrap();
        assert_eq!(started["operation"]["timeline"]["phase"],"running");
        let reset=app.operation_action(&json!({"action":"timelineReset"})).await.unwrap();
        assert_eq!(reset["operation"]["timeline"]["phase"],"idle");
    }

    #[tokio::test]
    async fn settings_update_merges_without_replacing_other_state() {
        let dir=tempfile::tempdir().unwrap();
        let path=dir.path().join("state.json");
        let mut initial=default_state();
        initial["meeting"]=json!({"id":"week-1"});
        initial["settings"]["panelTheme"]=json!("dark");
        fs::write(&path,serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app=AppState::load(path).await.unwrap();
        let updated=app.settings_action(&json!({"settings":{"panelTheme":"light","timelineEnabled":true},"performanceMode":"normal"})).await.unwrap();
        assert_eq!(updated["settings"]["panelTheme"],"light");
        assert_eq!(updated["settings"]["timelineEnabled"],true);
        assert_eq!(updated["meeting"]["id"],"week-1");
        assert_eq!(updated["overlay"]["performanceMode"],"normal");
    }

    #[tokio::test]
    async fn timer_tick_updates_runtime_without_writing_every_second() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let mut initial = default_state();
        initial["timer"]["durationSeconds"] = json!(120);
        initial["timer"]["remainingSeconds"] = json!(120);
        initial["timer"]["status"] = json!("running");
        initial["timer"]["startedAt"] = json!((Utc::now() - chrono::Duration::seconds(2)).to_rfc3339());
        fs::write(&path, serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app = AppState::load(path.clone()).await.unwrap();
        let disk_before = fs::read(&path).await.unwrap();
        let updated = app.tick_timer().await.unwrap();
        assert!(updated.is_some());
        assert_eq!(fs::read(&path).await.unwrap(), disk_before);
        assert_eq!(app.snapshot().await["timer"]["status"], "running");
    }

    #[tokio::test]
    async fn timer_finishing_is_persisted_as_waiting() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let mut initial = default_state();
        initial["timer"]["durationSeconds"] = json!(1);
        initial["timer"]["remainingSeconds"] = json!(0);
        initial["timer"]["status"] = json!("running");
        initial["timer"]["startedAt"] = json!((Utc::now() - chrono::Duration::seconds(2)).to_rfc3339());
        fs::write(&path, serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app = AppState::load(path.clone()).await.unwrap();
        let updated = app.tick_timer().await.unwrap().unwrap();
        assert_eq!(updated["timer"]["status"], "waiting");
        let saved: Value = serde_json::from_slice(&fs::read(path).await.unwrap()).unwrap();
        assert_eq!(saved["timer"]["status"], "waiting");
    }

    #[tokio::test]
    async fn speaker_selection_is_bounded_and_persisted() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let app = AppState::load(path.clone()).await.unwrap();
        let updated = app.speaker_action(&json!({"action":"set","indices":[0,2,9]})).await.unwrap();
        assert_eq!(updated["overlay"]["activeSpeakerIndices"], json!([0,2]));
        assert!(app.speaker_action(&json!({"action":"toggle","index":8})).await.is_err());
    }

    #[tokio::test]
    async fn qr_presentation_rejects_non_http_links() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let mut initial = default_state();
        initial["overlay"]["resource"]["url"] = json!("javascript:alert(1)");
        fs::write(&path, serde_json::to_vec(&initial).unwrap()).await.unwrap();
        let app = AppState::load(path).await.unwrap();
        assert!(app.presentation_action(&json!({"action":"qr"})).await.is_err());
    }

    #[tokio::test]
    async fn rejects_payload_without_overlay() {
        let dir = tempfile::tempdir().unwrap();
        let app = AppState::load(dir.path().join("state.json")).await.unwrap();
        assert!(app.update_from_panel(&json!({"timer":{}})).await.is_err());
    }
}


fn bump_revision(state: &mut Value) {
    let revision=state.get("revision").and_then(Value::as_u64).unwrap_or(0).saturating_add(1);
    state["revision"]=json!(revision); state["lastUpdated"]=json!(Utc::now().to_rfc3339());
}
fn elapsed_from(start: &str, now: chrono::DateTime<Utc>) -> i64 {
    chrono::DateTime::parse_from_rfc3339(start).map(|v|(now-v.with_timezone(&Utc)).num_seconds().max(0)).unwrap_or(0)
}
fn uuid_like() -> String { format!("{}-{}", Utc::now().timestamp_millis(), Utc::now().timestamp_subsec_nanos()) }
