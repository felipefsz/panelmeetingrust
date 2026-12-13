const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const overlay = fs.readFileSync(path.join(root, 'src/web/overlay.js'), 'utf8');
const required = [
  'function findCachedMeetingMedia(video)',
  'currentState?.meeting?.mediaLibrary',
  'video?.sourceId && item.sourceId',
  'cachedMedia?.playbackUrl || cachedMedia?.localUrl',
  'activeVideoRemoteUrl = remoteUrl',
  'overlayVideoElement.dataset.usingLocal',
  'overlayVideoElement.dataset.localFailed',
  'element.dataset.localFailed = "true"',
  'element.src = remote',
  'function renderVideoState(video, visible)',
  'overlayVideoElement.dataset.sourceUrl !== mediaUrl'
];
for (const token of required) {
  if (!overlay.includes(token)) throw new Error(`Overlay não implementa fallback/cache: ${token}`);
}
console.log('Overlay media playback static checks passed.');
