"use strict";

// Starts a disposable PowerShell panel with fixture state under the OS temp
// directory. Tests never read or mutate the operator's storage/cache.
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function startIsolatedPanel() {
  const root = path.resolve(__dirname, "..");
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "meetingpanel-test-"));
  const seed = JSON.parse(fs.readFileSync(path.join(root, "seed", "week-2026-36.json"), "utf8"));
  seed.type = "weekend";
  seed.openingSong = { number: 158, title: "Cântico de abertura", sourceId: "fixture-song-source-1", duration: 120 };
  seed.songs = [
    { number: 62, title: "Cântico intermediário", sourceId: "fixture-song-source-2", occurrence: 1, duration: 120 },
    { number: 159, title: "Cântico final", sourceId: "fixture-song-source-3", occurrence: 2, duration: 120 }
  ];
  seed.mediaLibrary = [{
    id: "fixture-song-1", sourceId: "fixture-song-source-1", number: 158, type: "video",
    source: "official", role: "song", title: "Fixture song", url: "https://example.com/fixture-song.mp4",
    duration: 120, available: true, sortOrder: 0
  }];
  const state = {
    version: 8, revision: 0, meeting: seed, mediaItems: [],
    overlay: {
      visible: false, mode: "cover", selectedPartId: "part-1", activePartId: "part-1",
      speaker: { name: "", description: "", showDescription: true },
      video: { url: "", poster: "", sourceId: "", duration: 0, playing: false, title: "",
        description: "", currentTime: 0, volume: 100, desiredPlaying: false,
        observedStatus: "idle", showTitle: false, sectionKey: "neutral", partId: "" }
    }
  };
  fs.mkdirSync(path.join(dataDir, "storage"), { recursive: true });
  fs.writeFileSync(path.join(dataDir, "storage", "state.json"), JSON.stringify(state), "utf8");

  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn("pwsh", ["-NoProfile", "-File", path.join(root, "Start-Panel.ps1"),
    "-Port", String(port), "-BindAddress", "127.0.0.1", "-NoAutomaticUpdate"], {
    cwd: root, env: { ...process.env, PANEL_TEST_DATA_DIR: dataDir }, stdio: "ignore"
  });
  let ready = false;
  try {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null) throw new Error(`Isolated panel exited during startup (code ${child.exitCode}).`);
      try {
        const response = await fetch(base + "/api/health");
        if (response.ok) { ready = true; break; }
      } catch {}
      await sleep(200);
    }
    assert(ready, "Isolated panel did not become ready within 20 seconds.");
  } catch (error) {
    child.kill();
    fs.rmSync(dataDir, { recursive: true, force: true });
    throw error;
  }

  let closed = false;
  return {
    base,
    async close() {
      if (closed) return;
      closed = true;
      try { await fetch(base + "/api/shutdown", { method: "POST" }); } catch {}
      for (let attempt = 0; attempt < 30 && child.exitCode === null; attempt++) await sleep(100);
      if (child.exitCode === null) child.kill();
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  };
}

module.exports = { startIsolatedPanel };
