"use strict";

// Single source of truth for the project's version and name: config/app.json.
// Static files that must repeat it (package.json, README, docs, the panel footer fallback)
// are rewritten here. `--check` only reports drift and exits 1 (used by the tests).
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const info = JSON.parse(fs.readFileSync(path.join(root, "config", "app.json"), "utf8").replace(/^\uFEFF/, ""));
const check = process.argv.includes("--check");

if (!/^\d+\.\d+\.\d+$/.test(info.version)) throw new Error(`config/app.json: invalid version "${info.version}"`);

const targets = [
  { file: "package.json", edits: [[/("version":\s*")[^"]+(")/, `$1${info.version}$2`], [/("name":\s*")[^"]+(")/, `$1${info.id}$2`]] },
  { file: "src/web/panel.html", edits: [[/(class="app-version"[^>]*>v)[^<]+(<)/, `$1${info.version}$2`], [/(<meta name="application-name" content=")[^"]+(")/, `$1${info.displayName}$2`]] },
  { file: "package-lock.json", edits: [[/^(\{\s*"name":\s*")[^"]+(",\s*"version":\s*")[^"]+(")/, `$1${info.id}$2${info.version}$3`], [/("packages":\s*\{\s*"":\s*\{\s*"name":\s*")[^"]+(",\s*"version":\s*")[^"]+(")/, `$1${info.id}$2${info.version}$3`]] },
  { file: "README.md", edits: [[/^\*\*v[^*]+\*\*/m, `**v${info.version}**`], [/(A versão pública atual é `)[^`]+(`)/, `$1${info.version}$2`]] },
  { file: "docs/PROJECT.md", edits: [[/(\*\*Versão Atual\*\*: )\S+/, `$1${info.version}`], [/(- Current version: )\S+/, `$1${info.version}`]] },
  { file: "docs/TECHNICAL-DOCUMENTATION.md", edits: [[/(hoje e `)[^`]+(`)/, `$1${info.version}$2`]] },
  { file: "LICENSE", edits: [[/(Copyright \(c\) \d{4} ).*( contributors)/, `$1${info.displayName}$2`]] }
];

const drift = [];
for (const target of targets) {
  const full = path.join(root, target.file);
  const original = fs.readFileSync(full, "utf8");
  let updated = original;
  for (const [pattern, replacement] of target.edits) {
    if (!pattern.test(updated)) { drift.push(`${target.file}: pattern not found (${pattern})`); continue; }
    updated = updated.replace(pattern, replacement);
  }
  if (updated !== original) {
    drift.push(`${target.file}: out of date`);
    if (!check) fs.writeFileSync(full, updated);
  }
}

if (check) {
  if (drift.length) { console.error(`App info drift (run "npm run sync:app"):\n  ${drift.join("\n  ")}`); process.exit(1); }
  console.log("App info is in sync with config/app.json.");
} else {
  console.log(drift.length ? `Synchronized: ${drift.join("; ")}` : "Nothing to synchronize.");
}
