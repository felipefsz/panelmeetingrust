const assert = require("node:assert/strict");
const http = require("node:http");

const base = new URL(process.env.PANEL_TEST_URL || "http://127.0.0.1:9387");

function request(method, pathname, data) {
  return new Promise((resolve, reject) => {
    const body = data === undefined ? "" : JSON.stringify(data);
    const req = http.request(new URL(pathname, base), {
      method,
      headers: data === undefined ? {} : { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) }
    }, response => {
      let raw = "";
      response.setEncoding("utf8");
      response.on("data", chunk => { raw += chunk; });
      response.on("end", () => {
        try { resolve({ status: response.statusCode, body: raw ? JSON.parse(raw) : null }); }
        catch (error) { reject(error); }
      });
    });
    req.on("error", reject);
    req.end(body);
  });
}

async function state() {
  const response = await request("GET", "/api/state");
  assert.equal(response.status, 200);
  return response.body;
}

async function prepare(year, week, type) {
  await request("POST", "/api/meeting-type", { mode: type });
  await request("POST", "/api/refresh", { year, week });
  for (let attempt = 0; attempt < 180; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, 500));
    const current = await state();
    if (current.startup?.status !== "preparing") return current;
  }
  throw new Error("Preparação da reunião excedeu o tempo de teste.");
}

(async () => {
  const original = await state();
  try {
    const current = await prepare(2025, 35, "midweek");
    assert.equal(current.meeting?.year, 2025);
    assert.equal(current.meeting?.week, 35);
    assert.equal(current.meeting?.type, "midweek");
    assert.equal(current.startup?.status, "ready");
    assert.equal(current.lastError || "", "");

    const part = current.meeting.program.find(item => Number(item.number) === 9);
    assert(part, "A parte 9 da semana 35 não foi encontrada.");
    assert.match(part.videoUrl || "", /osg_.*083/i);
    const media = current.meeting.mediaLibrary.find(item => item.partId === part.id && item.type === "video");
    assert(media, "O vídeo sem issue da parte 9 não entrou na biblioteca.");
    assert.equal(media.available, true);
    assert(
      !media.poster || /^\/cache\//.test(media.poster),
      "O poster da parte 9 deve ser local ou permanecer vazio para usar o placeholder seguro."
    );
    assert.match(media.sourceUrl || "", /pub=osg/i);
    assert.match(media.sourceUrl || "", /track=83/i);

    const library = current.meeting.mediaLibrary;
    assert.deepEqual(library.map(item => item.sortOrder), library.map((_, index) => index));
    assert.equal(library.some(item => item == null), false);
    const songs = library.filter(item => item.role === "song");
    assert.deepEqual(songs.map(item => Number(item.sourceOrder)), [...songs].sort((a, b) => Number(a.sourceOrder) - Number(b.sourceOrder)).map(item => Number(item.sourceOrder)), "Cânticos perderam a ordem editorial da reunião.");
    const mediaKeys = library.filter(item => item.role !== "song").map(item => `${item.type}|${item.canonicalUrl || item.url}`);
    assert.equal(mediaKeys.length, new Set(mediaKeys).size, "A biblioteca oficial contém mídia duplicada.");
    for (const item of library) assert.equal(item.partId ? typeof item.partId : "string", "string");
    for (const partItem of current.meeting.program) {
      assert.equal((partItem.media || []).some(item => item == null), false);
      assert.equal((partItem.images || []).some(item => item == null), false);
    }
    console.log("PASS: ordered official media, no-issue video identity, contiguous sort order and null-free state");
  } finally {
    const originalType = original.meeting?.type === "weekend" ? "weekend" : "midweek";
    try {
      await prepare(Number(original.meeting?.year), Number(original.meeting?.week), originalType);
    } catch (error) {
      console.error(`Restore warning: ${error.message}`);
    }
  }
})().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
