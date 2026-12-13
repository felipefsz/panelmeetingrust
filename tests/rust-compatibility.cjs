const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'rust-server/src/main.rs'), 'utf8');
const state = fs.readFileSync(path.join(root, 'rust-server/src/state.rs'), 'utf8');
const playlist = fs.readFileSync(path.join(root, 'rust-server/src/playlist.rs'), 'utf8');
const routes = [
  '.route("/api/health", get(health).head(head_ok))',
  '.route("/api/state", get(get_state).head(head_ok).post(post_state))',
  '.route("/api/video/state", get(get_video_state).head(head_ok))',
  '.route("/api/video", post(post_video))',
  '.route("/api/media", post(post_media))',
  '.route("/api/media/upload", post(post_media_upload))',
  '.route("/api/video/upload", post(post_video_upload))',
  '.route("/api/import-playlist/upload", post(post_playlist_upload))',
  '.route("/api/song-catalog", get(get_legacy_song_catalog))',
  '.route("/api/meeting-type", post(post_meeting_type))',
  '.route("/api/refresh", post(post_refresh_not_supported))'
];
for (const route of routes) if (!main.includes(route)) throw new Error(`Compatibilidade ausente: ${route}`);
for (const contract of ['fn video_action', 'video_commands_create_session_and_reject_stale_telemetry', 'video_seek_volume_and_stop_are_persisted', 'manual_media_save_and_delete_preserve_other_items', 'fn media_action', 'valid_video_signature', 'percent_decode_filename', 'inspect_and_stage', 'post_playlist_commit', 'ThumbnailFilePath', 'playlist-staging', '"serverNow"', '"revision"', '"previewRequired":true', '"activated":false', 'StatusCode::NOT_IMPLEMENTED', '"activationAllowed":false']) {
  if (!(main + state + playlist).includes(contract)) throw new Error(`Proteção/contrato ausente: ${contract}`);
}
if (!main.includes('if-none-match') || !main.includes('video-{revision}')) throw new Error('ETag/condicional de vídeo ausente.');
console.log('Rust compatibility route contract tests passed (static; cargo not executed).');
