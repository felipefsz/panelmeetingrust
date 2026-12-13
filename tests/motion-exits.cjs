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
    try {
        const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(`${base}/panel.html`, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => typeof window.PanelMotion?.openDialog === "function"
            && document.querySelector("#settingsDialog")
            && document.querySelector("#openSettings"));

        const styleAudit = await page.evaluate(() => {
            const dialog = document.querySelector("#settingsDialog");
            const scrollOwners = [...(dialog?.querySelectorAll("*") || [])]
                .filter((element) => ["auto", "scroll"].includes(getComputedStyle(element).overflowY));
            const scrollOwner = scrollOwners[0];
            return {
                dialogTransition: getComputedStyle(dialog).transition,
                scrollOwnerGutter: scrollOwner ? getComputedStyle(scrollOwner).scrollbarGutter : "",
                scrollOwnerOverscroll: scrollOwner ? getComputedStyle(scrollOwner).overscrollBehavior : "",
                scrollOwnerCount: scrollOwners.length,
                dialogOverflow: getComputedStyle(dialog).overflow
            };
        });
        assert.doesNotMatch(styleAudit.dialogTransition, /\b(?:display|overlay)\b/i, "Dialog must not transition display or overlay");
        assert.equal(styleAudit.scrollOwnerGutter, "stable", "Dialog content must reserve a stable scrollbar gutter");
        assert.equal(styleAudit.scrollOwnerOverscroll, "contain", "Dialog content must contain overscroll");
        assert.equal(styleAudit.dialogOverflow, "hidden", "Dialog itself must not own scrolling");
        assert.ok(styleAudit.scrollOwnerCount <= 1, `Expected one dialog scroll owner, got ${styleAudit.scrollOwnerCount}`);

        for (const viewport of [{ width: 1536, height: 674 }, { width: 390, height: 844 }]) {
            await page.setViewportSize(viewport);
            await page.locator("#openSettings").click();
            await page.waitForFunction(() => document.querySelector("#settingsDialog")?.open === true);
            const settingsLayout = await page.evaluate(() => {
                const rect = id => document.getElementById(id)?.getBoundingClientRect();
                const dialog = rect("settingsDialog");
                const pages = document.querySelector("#settingsDialog .settings-pages")?.getBoundingClientRect();
                const footer = document.querySelector(".settings-modal-footer")?.getBoundingClientRect();
                return {
                    dialog,
                    pages,
                    footer,
                    contentUnderFooter: Boolean(pages && footer && pages.bottom > footer.top + 1),
                    footerOutsideDialog: Boolean(dialog && footer && footer.bottom > dialog.bottom + 1)
                };
            });
            assert.equal(settingsLayout.contentUnderFooter, false, `Settings content overlaps footer at ${viewport.width}x${viewport.height}`);
            assert.equal(settingsLayout.footerOutsideDialog, false, `Settings footer exceeds dialog at ${viewport.width}x${viewport.height}`);
            await page.locator("#closeSettings").click();
            await page.waitForFunction(() => document.querySelector("#settingsDialog")?.open === false);
        }

        const initialScroll = await page.evaluate(() => ({
            x: document.scrollingElement.scrollLeft,
            y: document.scrollingElement.scrollTop
        }));
        await page.locator("#openSettings").click();
        await page.waitForFunction(() => document.querySelector("#settingsDialog")?.open === true
            && document.querySelector("#settingsDialog")?.classList.contains("is-open"));

        const openState = await page.evaluate(() => ({
            open: document.querySelector("#settingsDialog")?.open,
            closing: document.querySelector("#settingsDialog")?.classList.contains("is-closing"),
            scroll: { x: document.scrollingElement.scrollLeft, y: document.scrollingElement.scrollTop }
        }));
        assert.deepEqual(openState, { open: true, closing: false, scroll: initialScroll });

        await page.locator("#closeSettings").click();
        await page.waitForTimeout(40);
        const closingState = await page.evaluate(() => {
            const dialog = document.querySelector("#settingsDialog");
            return { open: dialog?.open, closing: dialog?.classList.contains("is-closing") };
        });
        assert.deepEqual(closingState, { open: true, closing: true }, "Close should remain visible during its short exit");

        // Reopen before the close timer expires: the stale exit must be cancelled.
        await page.evaluate(() => document.querySelector("#openSettings")?.click());
        const reopened = await page.evaluate(() => {
            const dialog = document.querySelector("#settingsDialog");
            return { open: dialog?.open, closing: dialog?.classList.contains("is-closing"), openClass: dialog?.classList.contains("is-open") };
        });
        assert.deepEqual(reopened, { open: true, closing: false, openClass: true });
        await page.evaluate(() => document.querySelector("#closeSettings")?.click());
        await page.waitForTimeout(260);
        const finalState = await page.evaluate(() => {
            const dialog = document.querySelector("#settingsDialog");
            return { open: dialog?.open, closing: dialog?.classList.contains("is-closing") };
        });
        assert.deepEqual(finalState, { open: false, closing: false });

        const finalScroll = await page.evaluate(() => ({
            x: document.scrollingElement.scrollLeft,
            y: document.scrollingElement.scrollTop
        }));
        assert.deepEqual(finalScroll, initialScroll, "Modal lifecycle must not move the page scroll");
        await page.close();
        assert.deepEqual(errors, [], `Motion exit UI errors: ${errors.join("; ")}`);
        console.log("Motion exit UI checks passed.");
    }
    finally {
        await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
