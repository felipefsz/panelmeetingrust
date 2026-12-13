"use strict";

// UI kit primitives (popover and menu): behavior, ARIA, keyboard and motion.
// Needs the panel server running (PANEL_TEST_URL, default http://127.0.0.1:9387).
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.PANEL_TEST_URL || "http://127.0.0.1:9387";

(async () => {
  const browser = await chromium.launch({ executablePath: require("./browser-path.cjs").chromeExecutable(), args: ["--no-sandbox"] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto(`${base}/panel.html`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.UIKit && document.querySelector("#connectionStatus")?.getAttribute("aria-haspopup"));

    // 1. Springs become compositor-friendly easings with a sane duration.
    const spring = await page.evaluate(() => window.UIKit.spring("menuOpen"));
    assert.match(spring.easing, /^(linear\(|cubic-bezier\()/);
    assert.ok(spring.duration >= 160 && spring.duration <= 900, `spring duration ${spring.duration}`);

    // 2. Popover: aria wiring, open, grow animation, Escape returns focus.
    const trigger = page.locator("#connectionStatus");
    const panel = page.locator(".connection-menu .sync-status");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await panel.isHidden(), true);
    await trigger.click();
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    assert.equal(await panel.isVisible(), true);
    assert.equal(await page.locator(".connection-menu").getAttribute("open"), "");
    const growing = await panel.evaluate((element) => element.getAnimations().length);
    assert.ok(growing >= 1, "panel should grow with an animation");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector(".connection-menu .sync-status").hidden);
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "connectionStatus", "focus returns to the trigger");

    // 3. Only one popover is open at a time; outside press closes.
    await trigger.click();
    await page.locator(".notification-menu [data-ui-trigger]").click();
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.locator(".notification-menu [data-ui-trigger]").getAttribute("aria-expanded"), "true");
    await page.mouse.click(5, 450);
    await page.waitForFunction(() => document.querySelector(".notification-history").hidden);

    // 4. Menu primitive: roles, arrows, Home/End, typeahead, activation and Escape.
    await page.evaluate(() => {
      const root = document.createElement("div");
      root.id = "testMenu";
      root.dataset.uiMenu = "";
      root.style.cssText = "position:fixed;left:40px;top:300px";
      root.innerHTML = `<button type="button" data-ui-trigger id="testMenuTrigger">Menu</button>
        <div data-ui-panel hidden>
          <button type="button" role="menuitem" class="ui-menu-item"><span class="ui-menu-item-icon"></span><span>Alpha</span></button>
          <button type="button" role="menuitem" class="ui-menu-item"><span class="ui-menu-item-icon"></span><span>Bravo</span></button>
          <button type="button" role="menuitem" aria-disabled="true" class="ui-menu-item"><span class="ui-menu-item-icon"></span><span>Skipped</span></button>
          <button type="button" role="menuitemcheckbox" aria-checked="false" data-ui-keep-open class="ui-menu-item"><span class="ui-menu-item-icon"></span><span>Charlie</span></button>
        </div>`;
      document.body.append(root);
      window.UIKit.init(root.parentElement);
      window.__picked = [];
      root.querySelectorAll('[role^="menuitem"]').forEach((item) => item.addEventListener("click", () => window.__picked.push(item.textContent.trim())));
    });
    const menuTrigger = page.locator("#testMenuTrigger");
    await menuTrigger.focus();
    await page.keyboard.press("ArrowDown");
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Alpha");
    assert.equal(await page.locator("#testMenu [data-ui-panel]").getAttribute("role"), "menu");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Charlie", "disabled items are skipped");
    await page.keyboard.press("ArrowDown");
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Alpha", "focus wraps around");
    await page.keyboard.press("End");
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Charlie");
    await page.keyboard.press("Home");
    await page.keyboard.type("b");
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Bravo", "typeahead");
    await page.keyboard.press("Enter");
    assert.deepEqual(await page.evaluate(() => window.__picked), ["Bravo"]);
    await page.waitForFunction(() => document.querySelector("#testMenu [data-ui-panel]").hidden);
    assert.equal(await page.evaluate(() => document.activeElement.id), "testMenuTrigger", "activation closes and restores focus");
    await menuTrigger.click();
    await page.locator('[role="menuitemcheckbox"]').click();
    assert.equal(await page.locator('[role="menuitemcheckbox"]').getAttribute("aria-checked"), "true");
    assert.equal(await page.locator("#testMenu [data-ui-panel]").isVisible(), true, "data-ui-keep-open keeps the menu open");
    await page.keyboard.press("Escape");

    // 5. Reduced motion: the panel opens without any animation.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await trigger.click();
    assert.equal(await panel.evaluate((element) => element.getAnimations().length), 0, "no animation with reduced motion");
    await page.keyboard.press("Escape");

    assert.deepEqual(errors, [], `page errors: ${errors.join("; ")}`);
    console.log("UI kit checks passed.");
  }
  finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
