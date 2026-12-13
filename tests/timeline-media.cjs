"use strict";

// Song <-> timeline coupling. Simulates the OBS overlay sending video telemetry.
const assert = require("node:assert/strict");
const { startIsolatedPanel } = require("./isolated-panel.cjs");

let base;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function api(path, body) {
  const response = await fetch(base + path, body === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`${path} -> ${response.status} ${(await response.text()).slice(0, 200)}`);
  return response.json();
}
const state = () => api("/api/state");
const timeline = async () => (await state()).operation.timeline;

async function settle() { await sleep(1600); }

async function playSong(song) {
  await api("/api/video", { action: "play", id: song.id, sourceId: song.sourceId, type: "video" });
  return (await state()).overlay.video;
}
const telemetry = (video, currentTime, status = "playing") => api("/api/video", {
  action: "sync", sessionId: video.sessionId, commandRevision: video.commandRevision,
  currentTime, duration: video.duration, status
});

(async () => {
  const server = await startIsolatedPanel();
  base = server.base;
  try {
  const initial = await state();
  const songs = (initial.meeting.mediaLibrary || []).filter((item) => item.role === "song" && Number(item.duration) > 60);
  assert.ok(songs.length >= 1, "the meeting needs at least one song with a known duration");
  const song = songs[0];
  const duration = Number(song.duration);
  await api("/api/timer", { action: "reset" });
  await api("/api/video", { action: "stop" });
  await settle();

  // 1. Loaded in the overlay but not playing yet: bound to the session, clock not running.
  let video = await playSong(song);
  let t = await timeline();
  assert.equal(t.phase, "media");
  assert.equal(t.mediaSessionId, video.sessionId);
  assert.equal(t.activeStartedAt, "", "clock must not start before the overlay reports `playing`");
  await telemetry(video, 0, "loading");
  await settle();
  assert.equal((await timeline()).activeStartedAt, "", "clock must stay stopped while loading");

  // 2. Playing: clock anchored to the video position.
  await telemetry(video, 20, "playing");
  await settle();
  t = await timeline();
  assert.notEqual(t.activeStartedAt, "", "clock should run while playing");
  const anchored = (Date.now() - Date.parse(t.activeStartedAt)) / 1000;
  assert.ok(Math.abs(anchored - 21.6) < 6, `clock should follow video position (got ${anchored.toFixed(1)}s)`);

  // 3. Paused: clock frozen at the video position.
  await telemetry(video, 30, "paused");
  await settle();
  t = await timeline();
  assert.equal(t.activeStartedAt, "");
  assert.equal(t.segmentElapsedSeconds, 30);

  // 4. Removed from the overlay before the completion point: clock stops, nothing completes.
  await telemetry(video, Math.floor(duration * 0.5), "playing");
  const completedBefore = t.completedSeconds;
  await api("/api/video", { action: "stop", sessionId: video.sessionId });
  await settle();
  t = await timeline();
  assert.equal(t.phase, "ready", "an interrupted song must not keep the timeline in `media`");
  assert.equal(t.activeStartedAt, "");
  assert.equal(t.mediaSessionId, "");
  assert.equal(t.segmentElapsedSeconds, 0);
  assert.equal(t.completedSeconds, completedBefore, "an interrupted song must not count as completed");
  assert.equal(t.activeItemId, song.id, "the song stays the active item so it can be replayed");

  // 5. Reaching the final percentage completes the segment even while still playing.
  video = await playSong(song);
  await telemetry(video, Math.floor(duration * 0.95), "playing");
  await settle();
  t = await timeline();
  assert.notEqual(t.phase, "media", "segment should complete at the final percentage");
  assert.ok(t.completedSeconds >= duration - 1, "completed seconds should include the song");
  assert.equal(t.mediaSessionId, "");
  await api("/api/video", { action: "stop", sessionId: video.sessionId });

  // 6. Natural end of the video also completes it (restart the session first).
  await api("/api/timer", { action: "reset" });
  video = await playSong(song);
  await telemetry(video, 12, "playing");
  await api("/api/video", { action: "ended", sessionId: video.sessionId, commandRevision: video.commandRevision });
  await settle();
  t = await timeline();
  assert.notEqual(t.phase, "media");
  assert.equal(t.mediaSessionId, "");

  await api("/api/timer", { action: "reset" });
  console.log("Song timeline coupling checks passed.");
  } finally { await server.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
