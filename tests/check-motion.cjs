const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), "utf8");
const packageJson = JSON.parse(read("package.json"));
const packageLock = JSON.parse(read("package-lock.json"));
const expectedVersion = "13.2.0";
const panelCss = read("src/web/panel.css");
const overlayCss = read("src/web/overlay.css");

function keyframeBlocks(css) {
    const blocks = [];
    const pattern = /@keyframes\s+[\w-]+\s*\{/g;
    let match;
    while ((match = pattern.exec(css))) {
        let depth = 0;
        let end = match.index;
        for (let index = css.indexOf("{", match.index); index < css.length; index += 1) {
            if (css[index] === "{") depth += 1;
            if (css[index] === "}") {
                depth -= 1;
                if (depth === 0) {
                    end = index + 1;
                    break;
                }
            }
        }
        blocks.push(css.slice(match.index, end));
    }
    return blocks;
}

assert.equal(packageJson.devDependencies?.motion, expectedVersion, "Motion must be pinned to 13.2.0");
assert.equal(packageLock.packages?.[""]?.devDependencies?.motion, expectedVersion, "package-lock.json is out of sync with Motion");
assert.equal(packageLock.packages?.["node_modules/motion"]?.version, expectedVersion, "Installed Motion lock entry is not 13.2.0");
assert.ok(packageJson.scripts?.["build:motion"], "Missing Motion build script");
assert.ok(packageJson.scripts?.["check:motion"], "Missing Motion check script");
assert.ok(packageJson.scripts?.["test:motion"], "Missing Motion test script");
assert.equal(packageJson.devDependencies?.gsap, undefined, "GSAP must not remain an active dependency");

for (const relativePath of [
    "scripts/build-motion.cjs",
    "src/web/vendor/motion/motion-mini.min.js",
    "src/web/vendor/motion/LICENSE.txt",
    "src/web/motion.js"
]) {
    assert.ok(fs.statSync(path.join(root, relativePath)).isFile(), `Missing Motion file: ${relativePath}`);
}

const panel = read("src/web/panel.html");
const overlay = read("src/web/overlay.html");
const panelScripts = [
    "/vendor/motion/motion-mini.min.js",
    "/motion.js",
    "/panel.js",
    "/media-panel.js"
].map((source) => panel.indexOf(`src="${source}"`));
assert.ok(panelScripts.every((index) => index >= 0), "Panel is missing a Motion script");
for (let index = 1; index < panelScripts.length; index += 1) {
    assert.ok(panelScripts[index - 1] < panelScripts[index], "Panel Motion scripts must load before panel code");
}

const overlayScripts = [
    "/vendor/motion/motion-mini.min.js",
    "/motion.js",
    "/overlay.js"
].map((source) => overlay.indexOf(`src="${source}"`));
assert.ok(overlayScripts.every((index) => index >= 0), "Overlay is missing a Motion script");
for (let index = 1; index < overlayScripts.length; index += 1) {
    assert.ok(overlayScripts[index - 1] < overlayScripts[index], "Overlay Motion scripts must load before overlay code");
}

const source = read("src/web/motion.js");
assert.equal(source.includes("gsap"), false, "PanelMotion must not reference GSAP");
assert.equal(source.includes("Flip"), false, "PanelMotion must not reference GSAP Flip");
assert.match(source, /data-motion-active/, "Motion must track only active elements for cancellation");
assert.match(source, /ALLOWED_PROPERTIES/, "Motion must define an explicit property allowlist");
assert.match(source, /validKeyframes/, "Motion must reject unsupported keyframe properties");
assert.match(source, /mobileViewport/, "Motion must account for compact viewports");
assert.match(source, /maxStagger: 16/, "Motion stagger must be capped at 16 elements");
assert.match(source, /mode === "video"/, "Video scenes must bypass Motion");
assert.match(source, /lowerThirdEnter/, "Lower thirds must use the shared Motion adapter");
assert.match(source, /function expandCard/, "Expandable cards must use the shared Motion adapter");
assert.match(source, /function collapseCard/, "Expandable cards must support safe cancellation");
assert.match(source, /function layoutShift/, "Dock reordering must use the shared transform-only Motion adapter");
assert.match(source, /quick: 0\.15/);
assert.match(source, /standard: 0\.24/);
assert.match(source, /scene: 0\.46/);
assert.match(source, /exit: 0\.30/);
assert.match(source, /dialogExit: 0\.18/);
assert.match(source, /lowerThirdExit: 0\.22/);
assert.match(source, /cleanupTimers/);
assert.match(source, /targetTokens/);
assert.match(read("src/web/vendor/motion/motion-mini.min.js"), /Motion|motion/i);
assert.match(read("src/web/vendor/motion/LICENSE.txt"), /MIT License/);
assert.match(read("THIRD-PARTY-NOTICES.md"), /Motion/);
assert.equal(panel.includes("/vendor/gsap/"), false, "Panel must not load GSAP");
assert.equal(overlay.includes("/vendor/gsap/"), false, "Overlay must not load GSAP");
assert.doesNotMatch(panelCss, /dialog\.modal\s*\{[^}]*\b(?:display|overlay)\s*:/s, "Dialog CSS must not animate display/overlay");
assert.match(panelCss, /scrollbar-gutter:\s*stable/, "Modal scroll ownership must reserve its gutter");
assert.match(overlayCss, /\.speaker-card\.is-exiting/, "Overlay must have an explicit lower-third exit state");
assert.match(overlayCss, /lower-third-center-out/, "Manual centered lower thirds need a safe exit path");

for (const [name, css] of [["panel", panelCss], ["overlay", overlayCss]]) {
    for (const block of keyframeBlocks(css)) {
        assert.doesNotMatch(block, /box-shadow/i, `${name} keyframes must not animate box-shadow`);
        const properties = [...block.matchAll(/(?:^|[;{\s])([a-z][a-z-]*)\s*:/g)].map((item) => item[1]);
        assert.ok(properties.every((property) => ["opacity", "transform"].includes(property)), `${name} keyframes may only animate opacity/transform`);
    }
    assert.doesNotMatch(css, /transition:[^;]*box-shadow/i, `${name} must not transition box-shadow`);
    for (const line of css.split(/\r?\n/).filter((item) => /(^|\s)animation\s*:/.test(item))) {
        if (/animation\s*:\s*none\b/.test(line)) continue;
        assert.match(line, /var\(--motion-duration-/, `${name} animation must use a centralized duration token`);
    }
}
assert.match(panelCss, /@keyframes fade-only-in/, "Panel needs a no-displacement reduced fallback");
assert.match(overlayCss, /@keyframes motion-fade-in/, "Overlay needs a no-displacement reduced fallback");
assert.match(panelCss, /body\[data-motion="reduced"\][\s\S]*transform: none !important/, "Panel reduced mode must remove transforms");
assert.match(overlayCss, /body\[data-motion="reduced"\][\s\S]*transform: none !important/, "Overlay reduced mode must remove transforms");

console.log("Motion packaging and runtime checks passed.");
