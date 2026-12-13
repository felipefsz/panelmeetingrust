"use strict";

// Part clock: removing a part's scene from the overlay starts that part's official duration.
// Needs the panel server running (PANEL_TEST_URL, default http://127.0.0.1:9387).
const assert = require("node:assert/strict");

const base = process.env.PANEL_TEST_URL || "http://127.0.0.1:9387";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function api(path, body) {
  const response = await fetch(base + path, body === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`${path} -> ${response.status} ${(await response.text()).slice(0, 200)}`);
  return response.json();
}
const state = () => api("/api/state");

(async () => {
  const initial = await state();
  const part = initial.meeting.program.find((item) => /\d+\s*min/i.test(String(item.duration)));
  assert.ok(part, "the meeting needs a part with a duration");
  const minutes = Number(String(part.duration).match(/(\d+)\s*min/i)[1]);

  await api("/api/timer", { action: "reset" });
  await api("/api/action", { action: "hide" });
  await sleep(400);

  // 1. Showing the scene does not start anything.
  await api("/api/action", { action: "part", partId: part.id });
  await sleep(600);
  let current = await state();
  assert.notEqual(current.timer.status, "running", "showing the part scene must not start the clock");

  // 2. Removing the scene starts the part's own minutes.
  await api("/api/action", { action: "hide" });
  await sleep(600);
  current = await state();
  assert.equal(current.timer.status, "running");
  assert.equal(current.timer.durationSeconds, minutes * 60, "duration must come from the program");
  assert.equal(current.operation.timeline.phase, "running");
  assert.equal(current.operation.timeline.activeItemId, part.id);

  // 3. Re-showing and hiding the same scene must not restart the running part.
  const startedAt = current.timer.startedAt;
  await api("/api/action", { action: "part", partId: part.id });
  await api("/api/action", { action: "hide" });
  await sleep(600);
  current = await state();
  assert.equal(current.timer.startedAt, startedAt, "an already running part must keep counting");

  // 4. The feature can be switched off.
  await api("/api/timer", { action: "reset" });
  await api("/api/settings", { settings: { timelineAutoStartOnHide: false } });
  await api("/api/action", { action: "part", partId: part.id });
  await api("/api/action", { action: "hide" });
  await sleep(600);
  current = await state();
  assert.notEqual(current.timer.status, "running", "disabled setting must not start the clock");

  await api("/api/settings", { settings: { timelineAutoStartOnHide: true } });
  await api("/api/timer", { action: "reset" });
  console.log("Part clock checks passed.");
})().catch((error) => { console.error(error); process.exit(1); });
