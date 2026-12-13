const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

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
const artifacts = path.join(__dirname, "artifacts");

async function readState() {
    const response = await fetch(`${base}/api/state`, { cache: "no-store" });
    assert(response.ok, `State request failed: ${response.status}`);
    return response.json();
}

async function writeSettings(settings) {
    const response = await fetch(`${base}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings })
    });
    assert(response.ok, `Settings request failed: ${response.status}`);
    return response.json();
}

(async () => {
    const originalState = await readState();
    const originalSettings = JSON.parse(JSON.stringify(originalState.settings || {}));
    const sectionOrder = ["presentation", "media", "program", "speakers", "timer", "settings", "resource"];
    const testSettings = {
        ...originalSettings,
        gridColumns: 3,
        qrPanelEnabled: true,
        speakerSlotCount: 4,
        sectionOrder,
        sectionVisibility: Object.fromEntries(sectionOrder.map(id => [id, true])),
        sectionLayout: Object.fromEntries(sectionOrder.map(id => [id, "1"])),
        sectionHeight: Object.fromEntries(sectionOrder.map(id => [id, "auto"]))
    };
    const browser = await chromium.launch({
        executablePath: require("./browser-path.cjs").chromeExecutable(),
        headless: true
    });
    const errors = [];
    try {
        await writeSettings(testSettings);
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
        page.on("pageerror", error => errors.push(error.message));
        page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
        await page.goto(`${base}/panel.html`, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => document.querySelector("#dockSections")?.dataset.effectiveColumns === "3"
            && document.querySelectorAll("#sectionRail [data-section-target]:not([hidden])").length === 7);
        await page.waitForTimeout(520);

        const navigation = await page.evaluate(() => {
            const dock = document.querySelector("#dockSections").getBoundingClientRect();
            const rail = document.querySelector("#sectionRail").getBoundingClientRect();
            const buttons = [...document.querySelectorAll("#sectionRail [data-section-target]:not([hidden])")];
            const firstRow = ["presentation", "media", "program"].map(id => {
                const rect = document.querySelector(`[data-section-id="${id}"]`).getBoundingClientRect();
                return { id, top: rect.top, height: rect.height };
            });
            return {
                order: buttons.map(button => button.dataset.sectionTarget),
                railBesideDock: dock.right <= rail.left + 1,
                buttonHeights: buttons.map(button => button.getBoundingClientRect().height),
                firstRow,
                overflow: document.documentElement.scrollWidth - window.innerWidth
            };
        });
        assert.deepEqual(navigation.order, sectionOrder);
        assert.equal(navigation.railBesideDock, true, "Section rail must reserve its own column");
        assert(navigation.buttonHeights.every(height => height >= 44), "Section shortcuts need a 44px target");
        assert(Math.max(...navigation.firstRow.map(item => item.top)) - Math.min(...navigation.firstRow.map(item => item.top)) <= 2,
            `First-row cards must start together: ${JSON.stringify(navigation.firstRow)}`);
        assert(Math.max(...navigation.firstRow.map(item => item.height)) - Math.min(...navigation.firstRow.map(item => item.height)) <= 2,
            `First-row cards must share the tallest height: ${JSON.stringify(navigation.firstRow)}`);
        assert(navigation.overflow <= 1, `Desktop rail caused horizontal overflow: ${navigation.overflow}`);

        await page.click('#sectionRail [data-section-target="program"]');
        await page.waitForTimeout(420);
        const activeNavigation = await page.evaluate(() => ({
            active: document.querySelector("#sectionRail [aria-current='location']")?.dataset.sectionTarget,
            top: document.querySelector('[data-section-id="program"]').getBoundingClientRect().top,
            markerColor: getComputedStyle(document.querySelector("#sectionRail .section-rail-marker")).borderLeftColor,
            buttonColor: getComputedStyle(document.querySelector("#sectionRail [aria-current='location']")).color
        }));
        assert.equal(activeNavigation.active, "program");
        assert(activeNavigation.top >= 55 && activeNavigation.top < 210, `Program shortcut did not reveal its card: ${activeNavigation.top}`);
        assert.equal(activeNavigation.markerColor, activeNavigation.buttonColor, "Rail marker must inherit the active section color");

        const presentation = page.locator('[data-section-id="presentation"]');
        await presentation.scrollIntoViewIfNeeded();
        const dragHandle = presentation.locator(".section-drag-handle");
        const dragBox = await dragHandle.boundingBox();
        const mediaBox = await page.locator('[data-section-id="media"]').boundingBox();
        const programBox = await page.locator('[data-section-id="program"]').boundingBox();
        assert(dragBox && mediaBox && programBox, "Drag targets must be visible");
        await page.mouse.move(dragBox.x + dragBox.width / 2, dragBox.y + dragBox.height / 2);
        await page.mouse.down();
        await page.mouse.move(dragBox.x + dragBox.width / 2 + 12, dragBox.y + dragBox.height / 2 + 4, { steps: 3 });
        await page.mouse.move(programBox.x + programBox.width - 12, programBox.y + 82, { steps: 10 });
        await page.waitForTimeout(100);
        const farPlacement = await page.evaluate(() => [...document.querySelector("#dockSections").children]
            .filter(item => item.matches(".dock-section, .dock-placeholder"))
            .map(item => item.classList.contains("dock-placeholder") ? "placeholder" : item.dataset.sectionId));
        assert(farPlacement.indexOf("placeholder") > farPlacement.indexOf("program"), `Placeholder did not follow the pointer: ${farPlacement.join(",")}`);
        const currentMediaBox = await page.locator('[data-section-id="media"]').boundingBox();
        assert(currentMediaBox, "Media target must remain visible after the first placement");
        await page.mouse.move(currentMediaBox.x + 8, currentMediaBox.y + Math.min(82, currentMediaBox.height / 2), { steps: 10 });
        await page.waitForTimeout(100);
        const returnPlacement = await page.evaluate(() => [...document.querySelector("#dockSections").children]
            .filter(item => item.matches(".dock-section, .dock-placeholder"))
            .map(item => item.classList.contains("dock-placeholder") ? "placeholder" : item.dataset.sectionId));
        assert(returnPlacement.indexOf("placeholder") < returnPlacement.indexOf("media"), `Placeholder must reverse during the same drag: ${returnPlacement.join(",")}`);
        await page.mouse.up();
        await page.waitForTimeout(320);
        assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#dockSections > .dock-section")].map(item => item.dataset.sectionId)), sectionOrder);

        const resizeHandle = presentation.locator(".section-resize-handle");
        await resizeHandle.scrollIntoViewIfNeeded();
        const resizeBox = await resizeHandle.boundingBox();
        const columnStep = await page.evaluate(() => {
            const dock = document.querySelector("#dockSections");
            const style = getComputedStyle(dock);
            const gap = Number.parseFloat(style.columnGap) || 18;
            return ((dock.clientWidth - gap * 2) / 3) + gap;
        });
        assert(resizeBox, "Resize handle must be visible");
        const resizeX = resizeBox.x + resizeBox.width / 2;
        const resizeY = resizeBox.y + resizeBox.height / 2;
        await page.mouse.move(resizeX, resizeY);
        await page.mouse.down();
        await page.mouse.move(resizeX + columnStep * 1.05, resizeY, { steps: 8 });
        await page.waitForTimeout(120);
        assert.equal(await presentation.getAttribute("data-size"), "2");
        await page.mouse.move(resizeX + columnStep * 2.05, resizeY, { steps: 8 });
        await page.waitForTimeout(120);
        assert.equal(await presentation.getAttribute("data-size"), "3");
        await page.mouse.move(resizeX + columnStep * 1.05, resizeY, { steps: 8 });
        await page.waitForTimeout(120);
        assert.equal(await presentation.getAttribute("data-size"), "2", "Resize choice must follow a reversed drag");
        await Promise.all([
            page.waitForResponse(response => response.url().endsWith("/api/settings")
                && response.request().method() === "POST"
                && response.ok()),
            page.mouse.up()
        ]);
        await page.waitForTimeout(220);

        const lowerThirdOrder = ["speakers", "timer", "settings", "presentation", "media", "program", "resource"];
        await writeSettings({
            ...testSettings,
            sectionOrder: lowerThirdOrder,
            sectionLayout: Object.fromEntries(lowerThirdOrder.map(id => [id, "1"])),
            sectionHeight: Object.fromEntries(lowerThirdOrder.map(id => [id, id === "speakers" ? "1" : "auto"]))
        });
        await page.waitForFunction((order) => {
            const sections = [...document.querySelectorAll("#dockSections > .dock-section")];
            return sections.map(item => item.dataset.sectionId).join("|") === order.join("|")
                && sections[0]?.dataset.heightSize === "1";
        }, lowerThirdOrder);
        await page.waitForTimeout(520);
        const lowerThirdRow = await page.evaluate(() => {
            const cards = ["speakers", "timer", "settings"].map(id => {
                const rect = document.querySelector(`[data-section-id="${id}"]`).getBoundingClientRect();
                return { id, top: rect.top, height: rect.height };
            });
            return {
                cards,
                speakerColumns: getComputedStyle(document.querySelector(".speaker-grid")).gridTemplateColumns.trim().split(/\s+/).length,
                effectiveColumns: document.querySelector("#dockSections").dataset.effectiveColumns,
                gridTemplateColumns: getComputedStyle(document.querySelector("#dockSections")).gridTemplateColumns,
                sizes: [...document.querySelectorAll("#dockSections > .dock-section")]
                    .map(item => `${item.dataset.sectionId}:${item.dataset.size}:${item.style.getPropertyValue("--section-span")}`)
            };
        });
        assert.equal(lowerThirdRow.speakerColumns, 1, "A one-column lower-third card must stack its slots");
        assert(Math.max(...lowerThirdRow.cards.map(item => item.height)) - Math.min(...lowerThirdRow.cards.map(item => item.height)) <= 2,
            `Cards beside lower thirds must share height: ${JSON.stringify(lowerThirdRow)}`);

        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(420);
        const mobile = await page.evaluate(() => {
            const dock = document.querySelector("#dockSections").getBoundingClientRect();
            const rail = document.querySelector("#sectionRail").getBoundingClientRect();
            return {
                railBesideDock: dock.right <= rail.left + 1,
                railInsideViewport: rail.right <= window.innerWidth + 1,
                overflow: document.documentElement.scrollWidth - window.innerWidth,
                buttonHeights: [...document.querySelectorAll("#sectionRail [data-section-target]:not([hidden])")]
                    .map(button => button.getBoundingClientRect().height),
                speakerColumns: getComputedStyle(document.querySelector(".speaker-grid")).gridTemplateColumns.trim().split(/\s+/).length,
                speakerSwitchLeft: document.querySelector(".speaker-block .output-switch").getBoundingClientRect().left,
                speakerHandleLeft: document.querySelector(".speaker-block .section-drag-handle").getBoundingClientRect().left,
                speakerSwitchLabel: getComputedStyle(document.querySelector("#speakersVisibilityLabel")).display
            };
        });
        assert.equal(mobile.railBesideDock, true);
        assert.equal(mobile.railInsideViewport, true);
        assert(mobile.overflow <= 1, `Mobile rail caused horizontal overflow: ${mobile.overflow}`);
        assert(mobile.buttonHeights.every(height => height >= 44));
        assert.equal(mobile.speakerColumns, 1);
        assert(mobile.speakerSwitchLeft < mobile.speakerHandleLeft, "The mobile switch must stay left of the reorder handle");
        assert.notEqual(mobile.speakerSwitchLabel, "none", "The mobile switch keeps its visible state label");

        if (process.env.PANEL_TEST_KEEP_ARTIFACTS === "1") {
            fs.mkdirSync(artifacts, { recursive: true });
            await page.locator('[data-section-id="speakers"]').scrollIntoViewIfNeeded();
            await page.waitForTimeout(180);
            await page.screenshot({ path: path.join(artifacts, "panel-section-rail-mobile.png"), fullPage: false });
            await page.setViewportSize({ width: 1440, height: 900 });
            await page.locator('[data-section-id="speakers"]').scrollIntoViewIfNeeded();
            await page.waitForTimeout(180);
            await page.screenshot({ path: path.join(artifacts, "panel-section-rail-desktop.png"), fullPage: false });
        }
        assert.deepEqual(errors, [], `Panel navigation errors: ${errors.join("; ")}`);
        console.log("Panel navigation checks passed: rail, row heights, reversible reorder, continuous resize and mobile layout.");
    }
    finally {
        try { await writeSettings(originalSettings); }
        finally { await browser.close(); }
    }
})().catch(error => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
});
