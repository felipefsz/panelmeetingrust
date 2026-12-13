const assert = require("node:assert/strict");

const base = process.env.PANEL_TEST_URL || "http://127.0.0.1:9387";

async function get(path, options = {}) {
    const response = await fetch(base + path, options);
    const body = await response.text();
    return { response, body };
}

(async () => {
    const started = performance.now();
    const first = await get("/api/state");
    const firstMs = performance.now() - started;
    assert.equal(first.response.status, 200, "A primeira leitura do estado não respondeu 200.");
    assert(first.body.length > 0, "O estado inicial veio vazio.");
    assert(first.body.length < 150000, "O payload do estado excedeu o limite esperado.");

    const etag = first.response.headers.get("etag");
    assert.match(etag || "", /^"state-\d+"$/, "O estado não retornou ETag por revisão.");
    const conditional = await get("/api/state", { headers: { "If-None-Match": etag } });
    assert.equal(conditional.response.status, 304, "Estado sem alteração não respondeu 304.");
    assert.equal(conditional.body, "", "A resposta 304 carregou um corpo desnecessário.");

    const video = await get("/api/video/state");
    assert.equal(video.response.status, 200, "O estado compacto do vídeo não respondeu 200.");
    assert(video.body.length < 10000, "O endpoint compacto do vídeo está maior que o esperado.");
    assert.match(video.response.headers.get("content-type") || "", /application\/json/i);

    const samples = [];
    for (let index = 0; index < 8; index += 1) {
        const sampleStart = performance.now();
        const result = await get("/api/state", { headers: { "If-None-Match": etag } });
        samples.push(performance.now() - sampleStart);
        assert.equal(result.response.status, 304);
    }
    const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
    const maximum = Math.max(...samples);
    console.log(JSON.stringify({
        firstStateMs: Number(firstMs.toFixed(1)),
        conditionalAverageMs: Number(average.toFixed(1)),
        conditionalMaxMs: Number(maximum.toFixed(1)),
        stateBytes: Buffer.byteLength(first.body),
        videoStateBytes: Buffer.byteLength(video.body)
    }));
    console.log("PASS: state revision cache, conditional response and compact video state");
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
