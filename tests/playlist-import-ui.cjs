const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const ui = fs.readFileSync(path.join(root, 'src/web/media-panel.js'), 'utf8');
const rust = fs.readFileSync(path.join(root, 'rust-server/src/main.rs'), 'utf8');
const playlist = fs.readFileSync(path.join(root, 'rust-server/src/playlist.rs'), 'utf8');
const legacy = fs.readFileSync(path.join(root, 'src/server/Playlist.ps1'), 'utf8');
for (const token of ['const previewSource = item.type === "image" ? item.url : item.poster;', 'preview.src = previewSource', 'posterUnavailable', 'X-Filename']) {
  if (!ui.includes(token)) throw new Error(`UI sem suporte a poster/upload: ${token}`);
}
for (const token of ['/api/import-playlist/upload', 'post_playlist_upload', 'post_playlist_commit']) {
  if (!rust.includes(token)) throw new Error(`Rota de importação ausente: ${token}`);
}
for (const token of ['ThumbnailFilePath', 'PlaylistItemIndependentMediaMap', 'PlaylistItemLocationMap', 'Hash divergente', 'officialReference', 'poster']) {
  if (!playlist.includes(token)) throw new Error(`Parser JW Library sem campo: ${token}`);
}
for (const token of ['ThumbnailFilePath', 'stagedPosterFile', 'PosterAsset', 'MimeType']) {
  if (!legacy.includes(token)) throw new Error(`Legado PowerShell sem correção de poster: ${token}`);
}
console.log('Playlist import and poster UI contract tests passed (static).');
