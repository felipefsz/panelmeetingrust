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
const base = process.env.PANEL_TEST_URL || "http://127.0.0.1:9387";

(async () => {
    const browser = await chromium.launch({
        executablePath: require("./browser-path.cjs").chromeExecutable(),
        headless: true,
        args: ["--autoplay-policy=no-user-gesture-required"]
    });
    const errors = [];
    const expectedWebSocketFallbacks = [];
    const externalRequests = [];
    try {
        const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
        page.on("pageerror", error => errors.push(error.message));
        page.on("console", message => {
            if (message.type() !== "error") return;
            const text = message.text();
            if (/WebSocket connection to .*\\/api\\/ws.*Unexpected response code: 404/.test(text)) expectedWebSocketFallbacks.push(text);
            else errors.push(text);
        });
        page.on("request", request => {
            if (/ui\.aceternity\.com/i.test(request.url())) externalRequests.push(request.url());
        });
        await page.goto(`${base}/panel.html`, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => typeof window.PanelMotion?.expandCard === "function"
            && document.querySelector("#mediaOverview"));
        await page.click("#mediaOverview");
        await page.waitForFunction(() => document.querySelector("#mediaOverviewDialog")?.open
            && document.querySelectorAll("#mediaOverviewList [data-media-card]").length > 0);
        await page.waitForTimeout(280);

        const initial = await page.evaluate(() => ({
            mode: document.querySelector("#mediaOverviewList")?.dataset.viewMode,
            listVisible: !document.querySelector("#mediaOverviewListView")?.hidden,
            listPressed: document.querySelector("#mediaOverviewListView")?.getAttribute("aria-pressed"),
            gridPressed: document.querySelector("#mediaOverviewGridView")?.getAttribute("aria-pressed"),
            checkboxesVisible: [...document.querySelectorAll("#mediaOverviewList input[type=checkbox]")].filter(input => !input.hidden).length,
            showButtons: document.querySelectorAll("#mediaOverviewList .media-overview-show").length
        }));
        assert.equal(initial.mode, "list");
        assert.equal(initial.listVisible, true);
        assert.equal(initial.listPressed, "true");
        assert.equal(initial.gridPressed, "false");
        assert.equal(initial.checkboxesVisible, 0);
        assert(initial.showButtons > 0, "Normal overview must expose OBS actions");

        await page.click("#mediaOverviewGridView");
        await page.waitForFunction(() => document.querySelector("#mediaOverviewList")?.dataset.viewMode === "grid");
        await page.waitForTimeout(280);
        assert.equal(await page.evaluate(() => document.querySelector("#mediaOverviewGridView")?.getAttribute("aria-pressed")), "true");
        await page.setViewportSize({ width: 1366, height: 900 });
        const desktopGrid = await page.evaluate(() => ({
            groupColumns: getComputedStyle(document.querySelector("#mediaOverviewList .media-overview-group-items"))?.gridTemplateColumns,
            groupWidth: document.querySelector("#mediaOverviewList .media-overview-group-block")?.getBoundingClientRect().width,
            listWidth: document.querySelector("#mediaOverviewList")?.clientWidth,
            cardColumns: getComputedStyle(document.querySelector("#mediaOverviewList [data-media-card]"))?.gridTemplateColumns,
            groupColumnSpan: getComputedStyle(document.querySelector("#mediaOverviewList .media-overview-group-block"))?.gridColumn
        }));
        assert(desktopGrid.groupColumns && desktopGrid.groupColumns.includes(" "), "Desktop grid must expose multiple card columns");
        assert(desktopGrid.groupWidth <= desktopGrid.listWidth && desktopGrid.groupWidth > desktopGrid.listWidth - 12,
            `Grid group must span the overview list: ${JSON.stringify(desktopGrid)}`);
        assert.equal(desktopGrid.groupColumnSpan, "1 / -1");
        assert(desktopGrid.cardColumns, "Desktop grid cards must have a stable internal layout");
        const groupLayout = await page.evaluate(() => ({
            groups: document.querySelectorAll("#mediaOverviewList .media-overview-group-block").length,
            looseHeadings: document.querySelectorAll("#mediaOverviewList > .media-overview-group").length,
            groupedItems: [...document.querySelectorAll("#mediaOverviewList [data-media-card]")]
                .every(card => Boolean(card.closest(".media-overview-group-items")))
        }));
        assert(groupLayout.groups > 0, "Overview must render semantic group containers");
        assert.equal(groupLayout.looseHeadings, 0, "Grid headings must not be loose list children");
        assert.equal(groupLayout.groupedItems, true, "Every overview item must belong to a group container");
        assert.equal(await page.evaluate(() => [...document.querySelectorAll("#mediaOverviewList [data-media-card-trigger]")].every(trigger => trigger.getAttribute("aria-controls") && document.getElementById(trigger.getAttribute("aria-controls")))), true);

        const first = page.locator("#mediaOverviewList [data-media-card]:not([hidden])").first();
        await first.locator("[data-media-card-trigger]").click();
        await page.waitForFunction(() => document.querySelector("#mediaOverviewList [data-media-card]:not([hidden]) [data-media-card-trigger]")?.getAttribute("aria-expanded") === "true");
        assert.equal(await first.locator("[data-media-card-trigger]").getAttribute("aria-expanded"), "true");
        const detailsId = await first.locator("[data-media-card-trigger]").getAttribute("aria-controls");
        assert.equal(await page.locator(`#${detailsId}`).getAttribute("hidden"), null);

        const cardCount = await page.locator("#mediaOverviewList [data-media-card]:not([hidden])").count();
        if (cardCount > 1) {
            const second = page.locator("#mediaOverviewList [data-media-card]:not([hidden])").nth(1);
            await second.locator("[data-media-card-trigger]").click();
            await page.waitForFunction(() => document.querySelectorAll("#mediaOverviewList [data-media-card] [data-media-card-trigger][aria-expanded=\"true\"]").length === 1);
            assert.equal(await first.locator("[data-media-card-trigger]").getAttribute("aria-expanded"), "false");
            assert.equal(await second.locator("[data-media-card-trigger]").getAttribute("aria-expanded"), "true");
        }
        await page.keyboard.press("Escape");
        await page.waitForFunction(() => document.querySelectorAll("#mediaOverviewList [data-media-card] [data-media-card-trigger][aria-expanded=\"true\"]").length === 0);

        const group = page.locator("#mediaOverviewList button.media-overview-group").first();
        if (await group.count()) {
            const before = await page.locator("#mediaOverviewList [data-media-card]:not([hidden])").count();
            await group.evaluate(element => element.click());
            const afterCollapse = await page.locator("#mediaOverviewList [data-media-card]:not([hidden])").count();
            assert(afterCollapse < before || before === 0, "A section header must collapse its cards");
            await group.evaluate(element => element.click());
        }

        await page.locator("#mediaOverviewSelectDelete").evaluate(element => element.click());
        await page.waitForFunction(() => document.querySelector("#mediaOverviewDialog")?.dataset.mode === "delete");
        const deletion = await page.evaluate(() => ({
            viewHidden: document.querySelector("#mediaOverviewView")?.hidden,
            showButtons: document.querySelectorAll("#mediaOverviewList .media-overview-show").length,
            titleButtons: document.querySelectorAll("#mediaOverviewList .media-overview-title-toggle").length,
            visibleChecks: [...document.querySelectorAll("#mediaOverviewList input[type=checkbox]")].filter(input => !input.hidden).length,
            expanded: document.querySelectorAll("#mediaOverviewList [data-media-card-trigger][aria-expanded=\"true\"]").length
        }));
        assert.equal(deletion.viewHidden, true);
        assert.equal(deletion.showButtons, 0);
        assert.equal(deletion.titleButtons, 0);
        assert(deletion.visibleChecks > 0, "Deletion mode must expose selection controls");
        assert.equal(deletion.expanded, 0);
        await page.locator("#mediaOverviewDeleteCancel").evaluate(element => element.click());

        await page.locator("#mediaOverviewCancel").evaluate(element => element.click());
        await page.waitForFunction(() => !document.querySelector("#mediaOverviewDialog")?.open);
        const previewResult = await page.evaluate(() => {
            const result = {};
            for (const [toggleId, detailsId] of [["partPreviewToggle", "partPreviewDetails"], ["mediaPreviewToggle", "mediaPreviewDetails"]]) {
                const toggle = document.getElementById(toggleId);
                const details = document.getElementById(detailsId);
                result[toggleId] = Boolean(toggle && details && toggle.getAttribute("aria-controls") === detailsId);
            }
            return result;
        });
        assert.equal(previewResult.partPreviewToggle, true);
        assert.equal(previewResult.mediaPreviewToggle, true);

        const overlay = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
        let overlayStatePolls = 0;
        overlay.on("pageerror", error => errors.push(error.message));
        overlay.on("console", message => {
            if (message.type() !== "error") return;
            const text = message.text();
            if (/WebSocket connection to .*\\/api\\/ws.*Unexpected response code: 404/.test(text)) expectedWebSocketFallbacks.push(text);
            else errors.push(text);
        });
        overlay.on("request", request => {
            if (new URL(request.url()).pathname === "/api/state") overlayStatePolls++;
        });
        await overlay.goto(`${base}/overlay.html`, { waitUntil: "domcontentloaded" });
        const coverParity = await Promise.all([
            page.evaluate(() => {
                const root = document.querySelector("#meetingCoverPreview");
                return [...(root?.querySelectorAll("[data-cover-frame] *") || [])]
                    .map(element => `${element.tagName}.${element.className || ""}.${element.hasAttribute("data-cover-image") ? "cover-image" : ""}`)
                    .join("|");
            }),
            overlay.evaluate(() => {
                const root = document.querySelector("#coverScene");
                return [...(root?.querySelectorAll("[data-cover-frame] *") || [])]
                    .map(element => `${element.tagName}.${element.className || ""}.${element.hasAttribute("data-cover-image") ? "cover-image" : ""}`)
                    .join("|");
            })
        ]);
        assert.equal(coverParity[0], coverParity[1], "Panel and overlay cover composition must share the same DOM");
        await overlay.close();

        for (const [width, height] of [[390, 844], [1280, 720], [1920, 1080], [3840, 2160]]) {
            await page.setViewportSize({ width, height });
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, `Horizontal overflow at ${width}x${height}`);
        }

        const reducedPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
        await reducedPage.route("**/vendor/motion/motion-mini.min.js", route => route.fulfill({ status: 200, body: "" }));
        await reducedPage.goto(`${base}/panel.html`, { waitUntil: "domcontentloaded" });
        const fallback = await reducedPage.evaluate(() => ({
            available: window.PanelMotion?.available,
            expand: typeof window.PanelMotion?.expandCard === "function",
            collapse: typeof window.PanelMotion?.collapseCard === "function"
        }));
        assert.deepEqual(fallback, { available: false, expand: true, collapse: true });
        await reducedPage.close();

        assert.deepEqual(externalRequests, [], "Aceternity must never be loaded at runtime");
        if (expectedWebSocketFallbacks.length > 0) {
            assert(overlayStatePolls > 0, "Legacy server WebSocket 404 must fall back to HTTP state polling");
        }
        assert.deepEqual(errors, [], `Design UI errors: ${errors.join("; ")}`);
        console.log("Design UI checks passed: list/grid, expandable cards, deletion mode, previews, fallback and responsive overflow.");
    }
    finally {
        await browser.close();
    }
})().catch(error => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
});
