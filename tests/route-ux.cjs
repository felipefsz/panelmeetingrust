const assert = require("node:assert/strict");

const base = process.env.PANEL_TEST_URL || "http://127.0.0.1:9387";

async function read(path, options = {}) {
    const response = await fetch(base + path, options);
    return { response, body: await response.text() };
}

(async () => {
    const missingPage = await read("/route-that-does-not-exist");
    assert.equal(missingPage.response.status, 404);
    assert.match(missingPage.response.headers.get("content-type") || "", /text\/html/i);
    assert.match(missingPage.body, /Recurso não encontrado/);
    assert(!missingPage.body.includes("route-that-does-not-exist"), "A página 404 refletiu a rota recebida.");

    const missingApi = await read("/api/route-that-does-not-exist");
    assert.equal(missingApi.response.status, 404);
    assert.match(missingApi.response.headers.get("content-type") || "", /application\/json/i);
    const error = JSON.parse(missingApi.body);
    assert.equal(error.ok, false);
    assert.equal(error.code, "notFound");
    assert(!Object.hasOwn(error, "path"), "O erro da API expôs a rota recebida.");

    const robots = await read("/robots.txt");
    assert.equal(robots.response.status, 200);
    assert.match(robots.response.headers.get("content-type") || "", /text\/plain/i);
    assert.match(robots.body, /User-agent:\s*\*/i);
    assert.match(robots.body, /Disallow:\s*\//i);

    for (const [path, title, description] of [
        ["/panel.html", "Painel da Reunião", "Painel local"],
        ["/overlay.html", "Saída OBS - Reunião", "Saída visual"]
    ]) {
        const page = await read(path);
        assert.equal(page.response.status, 200);
        assert.match(page.body, new RegExp(`<title[^>]*>${title.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")}</title>`));
        assert.match(page.body, new RegExp(`name="description"[^>]*${description}`));
    }

    console.log("PASS: controlled browser/API 404, robots policy, metadata and route safety");
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
