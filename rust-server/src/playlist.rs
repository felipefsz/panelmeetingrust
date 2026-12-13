//! Leitura segura de pacotes JW Library .jwlplaylist (ZIP + SQLite).
use rusqlite::{Connection, OptionalExtension};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{collections::HashSet, fs, io::{Cursor, Read}, path::{Path, PathBuf}};
use zip::ZipArchive;

const MAX_UPLOAD: usize = 512 * 1024 * 1024;
const MAX_DB: usize = 50 * 1024 * 1024;
const MAX_ENTRIES: usize = 25_000;
const MAX_EXPANDED: u64 = 4 * 1024 * 1024 * 1024;

pub struct PlaylistPreview { pub token: String, pub payload: Value, pub staged_items: Vec<Value>, pub staging_dir: PathBuf }

fn safe_entry(name: &str) -> bool {
    let p = Path::new(name);
    !p.is_absolute() && !(name.as_bytes().get(1)==Some(&b':')) && !name.contains('\\') && !p.components().any(|c| matches!(c, std::path::Component::ParentDir | std::path::Component::RootDir | std::path::Component::Prefix(_)))
}
fn table_exists(db: &Connection, table: &str) -> rusqlite::Result<bool> {
    db.query_row("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?1", [table], |_| Ok(())).optional().map(|v|v.is_some())
}
fn sha(bytes: &[u8]) -> String { hex::encode(Sha256::digest(bytes)) }
fn valid_media_signature(mime: &str, bytes: &[u8]) -> bool {
    match mime.to_ascii_lowercase().as_str() {
        "image/jpeg" => bytes.starts_with(&[0xff,0xd8,0xff]),
        "image/png" => bytes.starts_with(b"\x89PNG\r\n\x1a\n"),
        "image/webp" => bytes.len()>=12 && &bytes[..4]==b"RIFF" && &bytes[8..12]==b"WEBP",
        "image/gif" => bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a"),
        "video/mp4" | "video/x-m4v" => bytes.len()>=12 && &bytes[4..8]==b"ftyp",
        "video/webm" => bytes.starts_with(&[0x1a,0x45,0xdf,0xa3]),
        "video/ogg" | "application/ogg" => bytes.starts_with(b"OggS"),
        _ => false,
    }
}
fn extension_for(mime: &str, original: &str) -> String {
    let ext = Path::new(original).extension().and_then(|v|v.to_str()).unwrap_or("").to_ascii_lowercase();
    if ["jpg","jpeg","png","webp","gif","mp4","m4v","webm","mp3","m4a","pdf"].contains(&ext.as_str()) { return ext; }
    match mime { "image/jpeg"=>"jpg", "image/png"=>"png", "image/webp"=>"webp", "video/mp4"=>"mp4", "video/webm"=>"webm", "audio/mpeg"=>"mp3", _=>"bin" }.to_string()
}

fn cache_roots() -> Vec<PathBuf> {
    std::env::var_os("MEETINGPANEL_JW_LIBRARY_MEDIA_DIRS")
        .map(|v| std::env::split_paths(&v).collect())
        .unwrap_or_default()
}

fn find_cached_by_hash(expected: &str, mime: &str, original: &str, dir: &Path) -> Result<Option<(String,String)>,String> {
    if expected.is_empty() { return Ok(None); }
    let mut stack: Vec<(PathBuf,usize)>=cache_roots().into_iter().map(|p|(p,0)).collect();
    let mut visited=0usize;
    while let Some((root,depth))=stack.pop() {
        if depth>8 || visited>=20_000 { continue; }
        let entries=match fs::read_dir(&root) { Ok(v)=>v, Err(_)=>continue };
        for entry in entries.flatten() {
            visited+=1; if visited>=20_000 { break; }
            let path=entry.path(); let kind=match entry.file_type() { Ok(v)=>v, Err(_)=>continue };
            if kind.is_symlink() { continue; }
            if kind.is_dir() { stack.push((path,depth+1)); continue; }
            if !kind.is_file() { continue; }
            let metadata=match entry.metadata() { Ok(v)=>v, Err(_)=>continue };
            if metadata.len()==0 || metadata.len()>512*1024*1024 { continue; }
            let bytes=match fs::read(&path) { Ok(v)=>v, Err(_)=>continue };
            if !sha(&bytes).eq_ignore_ascii_case(expected) || !valid_media_signature(mime,&bytes) { continue; }
            let ext=extension_for(mime,original);
            let filename=format!("asset-{}.{}",expected.to_ascii_lowercase(),ext);
            fs::create_dir_all(dir).map_err(|e|e.to_string())?;
            fs::write(dir.join(&filename),bytes).map_err(|e|e.to_string())?;
            return Ok(Some((filename,expected.to_ascii_lowercase())));
        }
    }
    Ok(None)
}

fn extract_entry<R: Read + std::io::Seek>(zip: &mut ZipArchive<R>, name: &str, dir: &Path, expected_hash: Option<&str>, mime_hint: &str, original_hint: &str) -> Result<Option<(String,String)>,String> {
    if !safe_entry(name) { return Err("Caminho interno inseguro na playlist.".into()); }
    let mut entry = match zip.by_name(name) { Ok(v)=>v, Err(_)=>return find_cached_by_hash(expected_hash.unwrap_or(""),mime_hint,original_hint,dir) };
    if entry.size() > MAX_EXPANDED { return Err("Arquivo interno excede o limite permitido.".into()); }
    let mut bytes=Vec::with_capacity(entry.size() as usize); entry.read_to_end(&mut bytes).map_err(|e|e.to_string())?;
    if !valid_media_signature(mime_hint,&bytes) { return Err(format!("Assinatura de mídia inválida para {name} ({mime_hint}).")); }
    let digest=sha(&bytes);
    if let Some(expected)=expected_hash { if !expected.is_empty() && !digest.eq_ignore_ascii_case(expected) { return Err(format!("Hash divergente para {name}.")); } }
    let hinted=extension_for(mime_hint,original_hint);
    let ext=if hinted!="bin" { hinted } else { Path::new(name).extension().and_then(|v|v.to_str()).unwrap_or("bin").to_string() };
    let filename=format!("asset-{}.{}",digest,ext);
    fs::create_dir_all(dir).map_err(|e|e.to_string())?;
    fs::write(dir.join(&filename),bytes).map_err(|e|e.to_string())?;
    Ok(Some((filename,digest)))
}

pub fn inspect_and_stage(bytes: Vec<u8>, original_name: &str, cache_root: &Path) -> Result<PlaylistPreview,String> {
    if !original_name.to_ascii_lowercase().ends_with(".jwlplaylist") { return Err("Selecione um arquivo .jwlplaylist.".into()); }
    if bytes.is_empty() || bytes.len()>MAX_UPLOAD { return Err("A playlist deve ter entre 1 byte e 512 MB.".into()); }
    let token=format!("pl-{}-{}",chrono::Utc::now().timestamp_micros(),std::process::id());
    let staging_dir=cache_root.join("external").join("playlist-staging").join(&token);
    let mut archive=ZipArchive::new(Cursor::new(bytes)).map_err(|_|"O arquivo não é um pacote ZIP válido.".to_string())?;
    if archive.len()>MAX_ENTRIES { return Err("A playlist possui entradas demais.".into()); }
    let mut names=HashSet::new(); let mut expanded=0u64;
    for i in 0..archive.len() { let f=archive.by_index(i).map_err(|e|e.to_string())?; let name=f.name().to_string(); if !safe_entry(&name) { return Err("A playlist contém caminho ZIP inseguro.".into()); } expanded=expanded.saturating_add(f.size()); if expanded>MAX_EXPANDED { return Err("A playlist excede 4 GB descompactados.".into()); } names.insert(name); }
    if !names.contains("manifest.json") || !names.contains("userData.db") { return Err("Manifesto ou banco SQLite ausente.".into()); }
    let manifest: Value = { let mut f=archive.by_name("manifest.json").map_err(|e|e.to_string())?; let mut s=String::new(); f.read_to_string(&mut s).map_err(|e|e.to_string())?; serde_json::from_str(&s).map_err(|_|"Manifesto JSON inválido.".to_string())? };
    let db_bytes: Vec<u8> = { let mut f=archive.by_name("userData.db").map_err(|e|e.to_string())?; if f.size() as usize>MAX_DB { return Err("Banco SQLite acima de 50 MB.".into()); } let mut b=Vec::new(); f.read_to_end(&mut b).map_err(|e|e.to_string())?; b };
    let temp_db=std::env::temp_dir().join(format!("meetingpanel-{token}.db")); fs::write(&temp_db,&db_bytes).map_err(|e|e.to_string())?;
    let db=Connection::open(&temp_db).map_err(|e|e.to_string())?;
    if !table_exists(&db,"PlaylistItem").map_err(|e|e.to_string())? { let _=fs::remove_file(&temp_db); return Err("Tabela PlaylistItem ausente.".into()); }
    let has_media=table_exists(&db,"IndependentMedia").unwrap_or(false) && table_exists(&db,"PlaylistItemIndependentMediaMap").unwrap_or(false);
    let has_locations=table_exists(&db,"Location").unwrap_or(false) && table_exists(&db,"PlaylistItemLocationMap").unwrap_or(false);
    let mut stmt=db.prepare("SELECT PlaylistItemId,Label,ThumbnailFilePath FROM PlaylistItem ORDER BY PlaylistItemId").map_err(|e|e.to_string())?;
    let rows=stmt.query_map([],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?,r.get::<_,Option<String>>(2)?))).map_err(|e|e.to_string())?;
    let mut items=Vec::new(); let mut skipped=0usize; let mut order=0usize;
    for row in rows {
        let (pid,label,thumb_path)=row.map_err(|e|e.to_string())?;
        let mut poster_url=String::new();
        if let Some(path)=thumb_path.as_deref() {
            if has_media {
                let meta: Option<(String,String,String)>=db.query_row("SELECT FilePath,Hash,MimeType FROM IndependentMedia WHERE FilePath=?1",[path],|r|Ok((r.get(0)?,r.get(1)?,r.get(2)?))).optional().map_err(|e|e.to_string())?;
                if let Some((entry,hash,_mime))=meta { if let Some((file,_))=extract_entry(&mut archive,&entry,&staging_dir,Some(&hash),&_mime,&path)? { poster_url=format!("/cache/external/playlist-staging/{token}/{file}"); } }
            }
        }
        let mut made=false;
        if has_media {
            let mut q=db.prepare("SELECT i.IndependentMediaId,i.OriginalFilename,i.FilePath,i.MimeType,i.Hash,m.DurationTicks FROM PlaylistItemIndependentMediaMap m JOIN IndependentMedia i ON i.IndependentMediaId=m.IndependentMediaId WHERE m.PlaylistItemId=?1 ORDER BY i.IndependentMediaId").map_err(|e|e.to_string())?;
            let media=q.query_map([pid],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?,r.get::<_,String>(2)?,r.get::<_,String>(3)?,r.get::<_,String>(4)?,r.get::<_,i64>(5)?))).map_err(|e|e.to_string())?;
            for m in media {
                let (mid,original,entry,mime,hash,duration)=m.map_err(|e|e.to_string())?;
                let Some((file,digest))=extract_entry(&mut archive,&entry,&staging_dir,Some(&hash),&mime,&original)? else { skipped+=1; continue; };
                let ext=extension_for(&mime,&original); let kind=if mime.starts_with("video/") || ["mp4","video/webm"].contains(&mime.as_str()) {"video"} else if mime.starts_with("image/") {"image"} else {"other"};
                if kind=="other" { skipped+=1; continue; }
                let url=format!("/cache/external/playlist-staging/{token}/{file}");
                let poster=if kind=="image" {url.clone()} else {poster_url.clone()};
                items.push(json!({"id":format!("playlist-{pid}-media-{mid}"),"source":"playlist","sourceId":format!("playlist:{pid}:media:{mid}"),"title":label,"type":kind,"url":url,"poster":poster,"available":true,"warning":"","sortOrder":order,"durationTicks":duration,"sha256":digest,"originalFilename":original,"extension":ext,"thumbnailAvailable":!poster.is_empty(),"playlistItemId":pid})); order+=1; made=true;
            }
        }
        if !made && has_locations {
            let mut q=db.prepare("SELECT l.KeySymbol,l.Track,l.IssueTagNumber,l.MepsLanguage,l.Type,m.MajorMultimediaType,m.BaseDurationTicks FROM PlaylistItemLocationMap m JOIN Location l ON l.LocationId=m.LocationId WHERE m.PlaylistItemId=?1").map_err(|e|e.to_string())?;
            let refs=q.query_map([pid],|r|Ok(json!({"keySymbol":r.get::<_,Option<String>>(0)?,"track":r.get::<_,Option<i64>>(1)?,"issueTagNumber":r.get::<_,i64>(2)?,"mepsLanguage":r.get::<_,Option<i64>>(3)?,"locationType":r.get::<_,i64>(4)?,"majorMultimediaType":r.get::<_,i64>(5)?,"durationTicks":r.get::<_,Option<i64>>(6)?}))).map_err(|e|e.to_string())?;
            for r in refs { let reference=r.map_err(|e|e.to_string())?; items.push(json!({"id":format!("playlist-{pid}-official-{order}"),"source":"playlist","sourceId":format!("playlist:{pid}:official:{order}"),"title":label,"type":"video","url":"","poster":poster_url,"available":false,"warning":"Referência oficial identificada; resolução JW.org/JW Library ainda precisa ser concluída.","officialReference":reference,"sortOrder":order,"thumbnailAvailable":!poster_url.is_empty(),"playlistItemId":pid})); order+=1; made=true; }
        }
        if !made { skipped+=1; items.push(json!({"id":format!("playlist-{pid}-unresolved"),"source":"playlist","sourceId":format!("playlist:{pid}"),"title":label,"type":"image","url":"","poster":poster_url,"available":false,"warning":"Nenhuma mídia local importável foi encontrada.","sortOrder":order,"thumbnailAvailable":!poster_url.is_empty(),"playlistItemId":pid})); order+=1; }
    }
    drop(stmt); drop(db); let _=fs::remove_file(&temp_db);
    if items.is_empty() { let _=fs::remove_dir_all(&staging_dir); return Err("A playlist não contém itens reconhecíveis.".into()); }
    let schema=manifest.pointer("/userDataBackup/schemaVersion").cloned().unwrap_or(Value::Null);
    let available=items.iter().filter(|i|i["available"]==true).count();
    let payload=json!({"ok":true,"token":token,"playlistName":Path::new(original_name).file_stem().and_then(|s|s.to_str()).unwrap_or("playlist"),"schemaVersion":schema,"items":items,"itemCount":available,"totalItems":order,"skipped":skipped,"readOnlyPreview":true,"posterCoverage":items.iter().filter(|i|i["thumbnailAvailable"]==true).count(),"onlineReferencesPending":true});
    Ok(PlaylistPreview{token,payload,staged_items:items,staging_dir})
}

#[cfg(test)]
mod tests {
    use super::safe_entry;
    #[test] fn rejects_parent_traversal() { assert!(!safe_entry("../escape.jpg")); }
    #[test] fn rejects_windows_separator_paths() { assert!(!safe_entry("folder\\escape.jpg")); }
    #[test] fn accepts_flat_jw_library_entry() { assert!(safe_entry("a1b2c3.jpg")); }
    #[test] fn jpeg_signature_is_required_for_thumbnail() { assert!(super::valid_media_signature("image/jpeg", &[0xff,0xd8,0xff,0x00])); assert!(!super::valid_media_signature("image/jpeg", b"<html>")); }
    #[test] fn mp4_signature_is_required_for_video() { assert!(super::valid_media_signature("video/mp4", b"0000ftypisom")); assert!(!super::valid_media_signature("video/mp4", b"<html>")); }
}
