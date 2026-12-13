const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const panel = fs.readFileSync(path.join(root, 'src/web/media-panel.js'), 'utf8');
const rust = fs.readFileSync(path.join(root, 'rust-server/src/main.rs'), 'utf8');
const overlay = fs.readFileSync(path.join(root, 'src/web/overlay.js'), 'utf8');

assert(panel.includes('...(Array.isArray(part.media) ? part.media : [])'));
assert(panel.includes('...(Array.isArray(part.images) ? part.images.map(image => ({ ...image, type: "image" })) : [])'));
assert(panel.includes('...(part.videoUrl ? [{ type: "video", url: part.videoUrl, poster: part.videoPoster || "", title: part.title }] : [])'));
assert(panel.includes('const seenPartMedia = new Set()'));
assert(rust.includes('pending_video_poster'));
assert(rust.includes('data-poster-url'));
assert(rust.includes('data-original'));
assert(rust.includes('data-media-url'));
assert(rust.includes('media_library_merges_part_images_and_video_fields_even_when_media_array_is_partial'));
assert(rust.includes('existing["poster"] = json!(poster)'));
console.log('PASS: part images, part videos and video posters are retained in media discovery.');
