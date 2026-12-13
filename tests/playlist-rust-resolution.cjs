const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'rust-server/src/main.rs'), 'utf8');
const playlist = fs.readFileSync(path.join(root, 'rust-server/src/playlist.rs'), 'utf8');
const ps = fs.readFileSync(path.join(root, 'src/server/Playlist.ps1'), 'utf8');
const checks = [
  ['official JW media endpoint', main.includes('/apis/pub-media/GETPUBMEDIALINKS')],
  ['publication and track reference', main.includes('append_pair("pub",key).append_pair("track",&track.to_string())')],
  ['DocumentId resolution', main.includes('append_pair("docid",doc)')],
  ['issue and language parameters', main.includes('append_pair("issue",&issue.to_string())') && main.includes('append_pair("langwritten",written)')],
  ['official CDN allowlist', main.includes('host=="b.jw-cdn.org" || host.ends_with(".jw-cdn.org")')],
  ['official poster trackImage', main.includes('selected.pointer("/trackImage/url")')],
  ['local poster takes precedence', main.includes('if local_poster.is_empty() && !official_poster.is_empty()')],
  ['online URL accepted during commit', main.includes('else if is_official_media_url(&old_url)')],
  ['offline cache hash fallback', playlist.includes('find_cached_by_hash') && playlist.includes('MEETINGPANEL_JW_LIBRARY_MEDIA_DIRS')],
  ['legacy resolver contract preserved', ps.includes('Resolve-JwMedia -PubCode $pub -Track $track -Issue $issue')],
];
let failed = false;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed = true;
}
if (failed) process.exit(1);
console.log('Playlist Rust resolution contract checks passed.');
