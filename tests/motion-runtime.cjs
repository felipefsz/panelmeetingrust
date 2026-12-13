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
        for (const pageName of ["panel.html", "overlay.html"]) {
            const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
            page.on("pageerror", (error) => errors.push(`${pageName}: ${error.message}`));
            await page.goto(`${base}/${pageName}`, { waitUntil: "domcontentloaded" });
            await page.waitForFunction(() => typeof window.Motion?.animate === "function"
                && window.PanelMotion?.available === true);
            if (pageName === "overlay.html") {
                const overlayPoster = await page.evaluate(() => document.querySelector("#videoScene video")?.hasAttribute("poster") || false);
                assert.equal(overlayPoster, false, "Overlay video must never expose a poster thumbnail");
            }
            const result = await page.evaluate(() => {
                const target = document.createElement("div");
                target.textContent = "motion-test";
                document.body.append(target);
                const animated = window.PanelMotion.openDialog(target);
                const closeDuration = window.PanelMotion.closeDialog(target);
                const list = document.createElement("div");
                const item = document.createElement("div");
                list.append(item);
                document.body.append(list);
                const revealed = window.PanelMotion.revealList(list);
                const lowerThird = document.createElement("aside");
                document.body.append(lowerThird);
                const lowerThirdAnimated = window.PanelMotion.lowerThirdEnter(lowerThird);
                const lowerThirdDuration = window.PanelMotion.lowerThirdExit(lowerThird);
                const videoScene = document.createElement("section");
                videoScene.append(document.createElement("video"));
                document.body.append(videoScene);
            const videoAnimated = window.PanelMotion.sceneEnter(videoScene, "video");
            document.body.dataset.motion = "reduced";
            const reducedTarget = document.createElement("div");
            document.body.append(reducedTarget);
            const reducedAnimated = window.PanelMotion.openDialog(reducedTarget);
            const reducedKeyframes = reducedTarget.getAnimations?.()[0]?.effect?.getKeyframes?.() || [];
            const reducedHasTransform = reducedKeyframes.some((frame) => Object.prototype.hasOwnProperty.call(frame, "transform"));
            document.body.dataset.motion = "full";
            window.PanelMotion.cancel(target);
            target.remove();
            list.remove();
            lowerThird.remove();
            videoScene.remove();
            window.PanelMotion.cancel(reducedTarget);
            reducedTarget.remove();
            return {
                    available: window.PanelMotion.available,
                    animated,
                    closeDuration,
                revealed,
                lowerThirdAnimated,
                lowerThirdDuration,
                videoAnimated,
                reducedAnimated,
                reducedHasTransform,
                policy: window.PanelMotion.policy
                };
            });
            assert.deepEqual(result, {
                available: true,
                animated: true,
                closeDuration: 180,
                revealed: true,
                lowerThirdAnimated: true,
                lowerThirdDuration: 220,
                videoAnimated: false,
                reducedAnimated: true,
                reducedHasTransform: false,
                policy: {
                    easing: "cubic-bezier(0.22, 0.72, 0.28, 1)",
                    exitEasing: "cubic-bezier(0.55, 0, 0.75, 0.25)",
                    quick: 0.15,
                    standard: 0.24,
                    scene: 0.46,
                    exit: 0.3,
                    dialogExit: 0.18,
                    lowerThirdExit: 0.22,
                    mobileScale: 0.8,
                    reducedScale: 0.55,
                    maxStagger: 16
                }
            });
            const staleExit = await page.evaluate(() => {
                const target = document.createElement("div");
                document.body.append(target);
                const first = window.PanelMotion.sceneExit(target);
                window.PanelMotion.cancel(target);
                const second = window.PanelMotion.sceneExit(target);
                return { first, second, active: target.dataset.motionActive === "true" };
            });
            assert.deepEqual(staleExit, { first: 300, second: 300, active: true });
            await page.close();
        }
        const fallbackPage = await browser.newPage({ viewport: { width: 1366, height: 900 } });
        await fallbackPage.route("**/vendor/motion/motion-mini.min.js", (route) => route.fulfill({ status: 200, body: "" }));
        await fallbackPage.goto(`${base}/panel.html`, { waitUntil: "domcontentloaded" });
        const fallback = await fallbackPage.evaluate(() => ({
            available: window.PanelMotion?.available,
            opened: window.PanelMotion?.openDialog(document.createElement("div"))
        }));
        assert.deepEqual(fallback, { available: false, opened: false });
        await fallbackPage.close();

        // The control panel honors the OS reduced-motion flag (accessibility)...
        const reducedPage = await browser.newPage({ viewport: { width: 1366, height: 900 } });
        await reducedPage.emulateMedia({ reducedMotion: "reduce" });
        await reducedPage.goto(`${base}/panel.html`, { waitUntil: "domcontentloaded" });
        const reduced = await reducedPage.evaluate(() => {
            const target = document.createElement("div");
            document.body.append(target);
            const animated = window.PanelMotion?.openDialog(target);
            target.remove();
            return { available: window.PanelMotion?.available, animated };
        });
        assert.deepEqual(reduced, { available: true, animated: false });
        await reducedPage.close();

        // ...while the OBS overlay follows only the operator's animation level, so the
        // Windows "animation effects" switch cannot silently freeze the broadcast.
        const overlayPage = await browser.newPage({ viewport: { width: 1366, height: 900 } });
        await overlayPage.emulateMedia({ reducedMotion: "reduce" });
        await overlayPage.goto(`${base}/overlay.html`, { waitUntil: "domcontentloaded" });
        const overlayReduced = await overlayPage.evaluate(() => {
            const target = document.createElement("div");
            document.body.append(target);
            const animated = window.PanelMotion?.openDialog(target);
            target.remove();
            return { available: window.PanelMotion?.available, animated };
        });
        assert.deepEqual(overlayReduced, { available: true, animated: true });
        await overlayPage.close();
        assert.deepEqual(errors, [], `Motion runtime errors: ${errors.join("; ")}`);
        console.log("Motion runtime checks passed.");
    }
    finally {
        await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
