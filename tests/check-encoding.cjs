const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { TextDecoder } = require("node:util");

const root = path.resolve(__dirname, "..");
const roots = ["src", "tests", "config", "docs"];
const rootFiles = [
  "README.md",
  "AGENTS.md",
  "CLAUDE.md",
  "LICENSE",
  "SECURITY.md",
  "THIRD-PARTY-NOTICES.md",
  ".editorconfig",
  ".env.example",
  "package.json",
];
const extensions = new Set([".cjs", ".css", ".html", ".js", ".json", ".md", ".ps1"]);
const mojibake = new RegExp(`(?:${String.fromCodePoint(0xc3)}[\\u00a0-\\u00ff]|${String.fromCodePoint(0xc2)}[\\u00a0-\\u00ff]|${String.fromCodePoint(0xe2)}[\\u0080-\\u00ff]{1,3}|${String.fromCodePoint(0xfffd)})`, "u");
const decoder = new TextDecoder("utf-8", { fatal: true });

function filesIn(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (fullPath.includes(`${path.sep}vendor${path.sep}`)) continue;
      files.push(...filesIn(fullPath));
    }
    else if (extensions.has(path.extname(entry.name).toLowerCase())) files.push(fullPath);
  }
  return files;
}

const failures = [];
const filesToCheck = rootFiles.map((file) => path.join(root, file));
for (const relativeRoot of roots) {
  const directory = path.join(root, relativeRoot);
  if (!fs.existsSync(directory)) continue;
  filesToCheck.push(...filesIn(directory));
}

for (const file of filesToCheck) {
  if (!fs.existsSync(file)) continue;
    const buffer = fs.readFileSync(file);
    const hasBom = buffer.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]));
    if (hasBom && path.extname(file).toLowerCase() !== ".ps1") {
      failures.push(`${path.relative(root, file)}: unnecessary UTF-8 BOM`);
    }
    const contentBuffer = hasBom ? buffer.subarray(3) : buffer;
    // Windows PowerShell 5.1 reads BOM-less files as ANSI: any non-ASCII text (accents,
    // dashes in regexes) would be silently corrupted, so .ps1 files that have it need the BOM.
    if (!hasBom && path.extname(file).toLowerCase() === ".ps1" && contentBuffer.some((byte) => byte > 0x7f)) {
      failures.push(`${path.relative(root, file)}: non-ASCII PowerShell file without UTF-8 BOM`);
    }
    let content;
    try { content = decoder.decode(contentBuffer); }
    catch (_) {
      failures.push(`${path.relative(root, file)}: invalid UTF-8`);
      continue;
    }
    const line = content.split(/\r?\n/).findIndex(value => mojibake.test(value));
    if (line >= 0) failures.push(`${path.relative(root, file)}:${line + 1}: possible mojibake`);
}

assert.equal(failures.length, 0, failures.join("\n"));
console.log("UTF-8 and mojibake checks passed.");
