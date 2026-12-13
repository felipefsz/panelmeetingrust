const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'rust-server/src/main.rs'), 'utf8');
const state = fs.readFileSync(path.join(root, 'rust-server/src/state.rs'), 'utf8');
const docs = fs.readFileSync(path.join(root, 'ETAPA-17-RUST.md'), 'utf8');

for (const token of [
  'async fn post_program',
  'post_media_library_rebuild(State(ctx)).await',
  'async fn post_settings',
  'previous_enabled',
  'seen_urls',
  'apply_media_cache_result'
]) {
  if (!main.includes(token) && !state.includes(token)) throw new Error(`Integração do ciclo de vida ausente: ${token}`);
}
for (const field of ['localPath', 'localUrl', 'playbackUrl', 'cacheStatus', 'cachedBytes', 'cachedAt']) {
  if (!state.includes(field)) throw new Error(`Metadado de cache não preservado: ${field}`);
}
if (!docs.toLowerCase().includes('limitação') || !docs.includes('/api/refresh')) throw new Error('A documentação não explicita os limites de carregamento legado.');
console.log('Media lifecycle static checks passed.');
