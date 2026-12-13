const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const files = {
  pt: path.join(root, "src", "web", "i18n", "pt-BR.json"),
  en: path.join(root, "src", "web", "i18n", "en-US.json")
};
const catalogs = Object.fromEntries(Object.entries(files).map(([code, file]) => {
  assert(fs.existsSync(file), `Catalog missing: ${code}`);
  return [code, JSON.parse(fs.readFileSync(file, "utf8"))];
}));

for (const section of ["keys"]) {
  const pt = Object.keys(catalogs.pt[section] || {}).sort();
  const en = Object.keys(catalogs.en[section] || {}).sort();
  assert.deepEqual(pt, en, `Catalog section mismatch: ${section}`);
}
for (const code of Object.keys(catalogs)) {
  for (const section of ["keys", "strings"]) {
    for (const [key, value] of Object.entries(catalogs[code][section] || {})) {
      assert.notEqual(String(value).trim(), "", `Empty translation: ${code}/${section}/${key}`);
    }
  }
}
console.log("I18n catalog checks passed.");
