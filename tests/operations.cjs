const assert = require("node:assert/strict");

function loadPlaywright() {
    try { return require("playwright"); }
    catch (localError) {
        const fallback = process.env.PLAYWRIGHT_PATH;
        try { return require(fallback); }
        catch { throw localError; }
    }
}

const { chromium } = loadPlaywright();
const { startIsolatedPanel } = require("./isolated-panel.cjs");
let base;

async function json(path, options) {
    const response = await fetch(base + path, options);
    assert(response.ok, `${path} failed: ${response.status}`);
    return response.json();
}

async function updateSettings(settings) {
    return json("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings })
    });
}

(async () => {
    const server = await startIsolatedPanel();
    base = server.base;
    try {
    const initial = await json("/api/state");
    for (const key of [
        "nextCueBehavior", "timelineEnabled", "multiviewEnabled", "preflightEnabled",
        "touchGestures", "touchLongPressMs", "touchSwipeThreshold", "waveformMarkers",
        "timelineAutomatic", "timelineOpeningSeconds", "timelineAutoPrepare",
        "timelinePrepareLeadSeconds", "timelinePrepareAfterHideSeconds", "timelineUnknownPolicy",
        "timelinePacingToleranceSeconds", "timelinePacingWarningSeconds"
    ]) assert(Object.hasOwn(initial.settings || {}, key), `Missing operation setting: ${key}`);
    assert.equal(initial.settings.nextCueBehavior === "air" ? "air" : "preview", initial.settings.nextCueBehavior);
    assert(initial.settings.touchLongPressMs >= 500 && initial.settings.touchLongPressMs <= 3000);
    assert(initial.settings.touchSwipeThreshold >= 48 && initial.settings.touchSwipeThreshold <= 180);
    assert(initial.settings.timelineOpeningSeconds >= 30 && initial.settings.timelineOpeningSeconds <= 3600);
    assert(initial.settings.timelinePrepareLeadSeconds >= 0 && initial.settings.timelinePrepareLeadSeconds <= 300);
    assert(initial.settings.timelinePrepareAfterHideSeconds >= 0 && initial.settings.timelinePrepareAfterHideSeconds <= 3600);
    assert(["exclude", "indeterminate"].includes(initial.settings.timelineUnknownPolicy));
    assert(initial.settings.timelinePacingToleranceSeconds >= 5 && initial.settings.timelinePacingToleranceSeconds <= 300);
    assert(initial.settings.timelinePacingWarningSeconds >= initial.settings.timelinePacingToleranceSeconds && initial.settings.timelinePacingWarningSeconds <= 1800);
    const schedule = initial.operation?.timeline?.schedule;
    assert(Array.isArray(schedule), "Operation timeline schedule is missing");
    assert.equal(schedule.filter((item) => item.isOpening === true).length, 1,
        "The schedule must contain exactly one opening song");

    if (initial.meeting?.type === "weekend") {
        const openingComments = schedule.filter((item) => item.id === "opening-comments");
        assert.equal(openingComments.length, 1, "Weekend schedule must include exactly one opening comments segment");
        assert.equal(schedule[0]?.isOpening, true);
        assert.equal(schedule[1]?.id, "opening-comments");
        const expectedOpeningSeconds = Number(initial.meeting?.openingCommentsSeconds) > 0
            ? Number(initial.meeting.openingCommentsSeconds)
            : initial.settings.timelineOpeningSeconds;
        assert.equal(openingComments[0].durationSeconds, expectedOpeningSeconds);
    } else {
        const openingComments = schedule.find((item) => item.id === "opening-comments");
        assert(openingComments, "Midweek schedule must include opening comments");
        const expectedOpeningSeconds = Number(initial.meeting?.openingCommentsSeconds) > 0
            ? Number(initial.meeting.openingCommentsSeconds)
            : initial.settings.timelineOpeningSeconds;
        assert.equal(openingComments.durationSeconds, expectedOpeningSeconds);
        assert.equal(schedule[0]?.isOpening, true);
        assert.equal(schedule[1]?.id, "opening-comments");
    }

    const preflight = await json("/api/preflight");
    assert.equal(preflight.ok, true);
    assert(Array.isArray(preflight.checks));

    const originalMultiviewEnabled = initial.settings.multiviewEnabled !== false;
    if (!originalMultiviewEnabled) await updateSettings({ multiviewEnabled: true });

    const browser = await chromium.launch({
        executablePath: require("./browser-path.cjs").chromeExecutable(),
        headless: true
    });
    const errors = [];
    const badResponses = [];
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", async response => {
        if (response.status() < 400) return;
        let body = "";
        try { body = (await response.text()).slice(0, 1200); } catch {}
        badResponses.push({
            status: response.status(),
            method: response.request().method(),
            url: response.url(),
            body
        });
    });
    page.on("console", message => {
        if (message.type() !== "error") return;
        const text = message.text();
        if (/Failed to load resource: the server responded with a status of 400/i.test(text)) return;
        errors.push(text);
    });
    try {
        await page.goto(`${base}/panel.html`, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => {
            const title = document.querySelector("#meetingTitle")?.textContent || "";
            return title && !/carregando|loading/i.test(title);
        }, null, { timeout: 30000 });

        const initialUi = await page.evaluate(() => ({
            operationVisible: !document.querySelector("#operationStrip")?.hidden,
            duplicateWaveformIds: document.querySelectorAll("#waveformMarkers").length,
            settingsWaveformId: document.querySelector("select[name='waveformMarkers']")?.id,
            controlsWithoutMetadata: [...document.querySelectorAll("input:not([type='hidden']), select, textarea")]
                .filter(control => !control.id && !control.name).length,
            hasUnsafeSearchMarkup: Boolean(document.querySelector("#commandPaletteResults")?.innerHTML)
        }));
        assert.equal(initialUi.operationVisible, true);
        assert.equal(initialUi.duplicateWaveformIds, 1);
        assert.equal(initialUi.settingsWaveformId, "waveformMarkersSetting");
        assert.equal(initialUi.controlsWithoutMetadata, 0);
        assert.equal(initialUi.hasUnsafeSearchMarkup, false);
        assert.equal(await page.locator("#timelineStart").count(), 0);

        await page.click("#openSearch");
        await page.waitForFunction(() => document.querySelector("#commandPaletteDialog")?.open === true);
        await page.fill("#commandPaletteInput", "checklist");
        await page.waitForTimeout(160);
        assert(await page.locator("#commandPaletteResults [data-command-index]").count() > 0, "Search returned no checklist result");
        await page.keyboard.press("Escape");
        await page.waitForFunction(() => document.querySelector("#commandPaletteDialog")?.open !== true);

        await page.click("#openPreflight");
        await page.waitForFunction(() => document.querySelector("#preflightDialog")?.open === true);
        await page.waitForFunction(() => document.querySelectorAll("#preflightList .preflight-item").length > 0);
        await page.click("#preflightCancel");
        await page.waitForFunction(() => document.querySelector("#preflightDialog")?.open !== true);

        await page.click("#toggleMultiview");
        await page.waitForFunction(() => !document.querySelector("#multiviewPanel")?.hidden);
        assert.equal(await page.locator("#multiviewPanel video").count(), 0);
        await page.click("#toggleMultiview");
        await page.waitForTimeout(340);
        assert.equal(await page.locator("#multiviewPanel:not([hidden])").count(), 0);

        const distinctParts = await page.evaluate(() => (state?.meeting?.program || []).slice(0, 2).map(part => ({ id: part.id, title: part.title })));
        if (distinctParts.length === 2) {
            await page.evaluate(async ({ activeId, selectedId }) => {
                const headers = { "Content-Type": "application/json" };
                const air = await fetch("/api/action", { method: "POST", headers, body: JSON.stringify({ action: "part", partId: activeId }) });
                if (!air.ok) throw new Error(`part action failed: ${air.status}`);
                const current = await (await fetch("/api/state", { cache: "reload" })).json();
                // Keep PROGRAM explicitly on air while changing only the selected
                // PREVIEW part. This makes the isolation assertion independent of
                // any stale visibility/mode values returned by the prior action.
                const overlay = {
                    ...current.overlay,
                    visible: true,
                    mode: "part",
                    selectedPartId: selectedId,
                    activePartId: activeId
                };
                const selection = await fetch("/api/state", { method: "POST", headers, body: JSON.stringify({ overlay }) });
                if (!selection.ok) throw new Error(`selection failed: ${selection.status}`);
                const confirmed = await (await fetch("/api/state", { cache: "reload" })).json();
                if (confirmed.overlay?.visible !== true || confirmed.overlay?.mode !== "part"
                    || confirmed.overlay?.activePartId !== activeId || confirmed.overlay?.selectedPartId !== selectedId) {
                    throw new Error(`Unexpected multiview fixture state: ${JSON.stringify({
                        visible: confirmed.overlay?.visible,
                        mode: confirmed.overlay?.mode,
                        activePartId: confirmed.overlay?.activePartId,
                        selectedPartId: confirmed.overlay?.selectedPartId
                    })}`);
                }
            }, { activeId: distinctParts[0].id, selectedId: distinctParts[1].id });
            await page.waitForFunction(({ activeId, selectedId }) => state?.overlay?.activePartId === activeId
                && state?.overlay?.selectedPartId === selectedId, { activeId: distinctParts[0].id, selectedId: distinctParts[1].id });
            await page.waitForFunction(selectedId => document.querySelector("#programSelect")?.value === selectedId, distinctParts[1].id);
            await page.evaluate(() => {
                // The media selector is an independent preview surface. Clear
                // it so this regression exercises the selected program part.
                const mediaSelect = document.querySelector("#mediaSource");
                if (mediaSelect) mediaSelect.value = "";
            });
            await page.click("#toggleMultiview");
            await page.waitForFunction(() => !document.querySelector("#multiviewPanel")?.hidden);
            const frames = await page.evaluate(() => ({
                preview: document.querySelector("#multiviewPreviewTitle")?.textContent,
                program: document.querySelector("#multiviewProgramTitle")?.textContent
            }));
            assert.equal(frames.preview, distinctParts[1].title, "PREVIEW não refletiu a parte selecionada");
            assert.equal(frames.program, distinctParts[0].title, "PROGRAM foi contaminado pela seleção da prévia");
            await page.click("#toggleMultiview");
            await page.waitForTimeout(340);
            await page.evaluate(async () => {
                const response = await fetch("/api/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "hide" }) });
                if (!response.ok) throw new Error(`hide failed: ${response.status}`);
            });
        }

        await page.evaluate(async () => {
            const headers = { "Content-Type": "application/json" };
            const duration = await fetch("/api/timer", { method: "POST", headers, body: JSON.stringify({ action: "setDuration", value: 300 }) });
            if (!duration.ok) throw new Error(`setDuration failed: ${duration.status}`);
            const start = await fetch("/api/timer", { method: "POST", headers, body: JSON.stringify({ action: "start" }) });
            if (!start.ok) throw new Error(`start failed: ${start.status}`);
        });
        await page.waitForFunction(() => {
            const text = document.querySelector("#timelineStatus")?.textContent || "";
            return text && !/aguardando|waiting|não iniciada|not started/i.test(text);
        });
        await page.click("#timelineReset");
        await page.waitForResponse(response => response.url().endsWith("/api/action") && response.request().method() === "POST");
        await page.evaluate(async () => {
            const response = await fetch("/api/timer", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "reset" })
            });
            if (!response.ok) throw new Error(`reset failed: ${response.status}`);
        });

        await page.click("#openSettings");
        await page.waitForFunction(() => document.querySelector("#settingsDialog")?.open === true);
        await page.click("[data-settings-page='operation']");
        assert.equal(await page.inputValue("#nextCueBehavior"), initial.settings.nextCueBehavior === "air" ? "air" : "preview");
        for (const selector of [
            "#timelineAutomatic", "#timelineOpeningSeconds", "#timelineAutoPrepare",
            "#timelinePrepareLeadSeconds", "#timelinePrepareAfterHideSeconds", "#timelineUnknownPolicy",
            "#timelinePacingToleranceSeconds", "#timelinePacingWarningSeconds"
        ]) assert.equal(await page.locator(selector).count(), 1, `Missing setting control: ${selector}`);
        await page.click("#cancelSettings");
        await page.waitForFunction(() => document.querySelector("#settingsDialog")?.open !== true);

        assert.deepEqual(badResponses, [], `Operation HTTP errors: ${JSON.stringify(badResponses)}`);
        assert.deepEqual(errors, [], `Operation browser errors: ${errors.join("; ")}`);
        console.log("PASS: search, preflight, multiview, timeline, operation settings and form metadata");
    }
    finally {
        await browser.close();
    }
    } finally { await server.close(); }
})().catch(error => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
});
