"use strict";

const fs = require("node:fs");

const WINDOWS_CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

// CHROME_PATH wins; otherwise use the installed Windows Chrome when present;
// otherwise return undefined so Playwright falls back to its bundled Chromium.
function chromeExecutable() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  return fs.existsSync(WINDOWS_CHROME) ? WINDOWS_CHROME : undefined;
}

module.exports = { chromeExecutable };
