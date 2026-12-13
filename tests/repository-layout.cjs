const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const requiredDirectories = ["src/server", "src/web", "tests", "config", "seed", "docs"];
const requiredFiles = [
  "README.md",
  "AGENTS.md",
  "CLAUDE.md",
  "LICENSE",
  "SECURITY.md",
  "THIRD-PARTY-NOTICES.md",
  ".editorconfig",
  ".env.example",
  "package.json",
  "package-lock.json",
  "skills-lock.json",
];

for (const relativePath of requiredDirectories) {
  assert.ok(fs.statSync(path.join(root, relativePath)).isDirectory(), `Missing directory: ${relativePath}`);
}
for (const relativePath of requiredFiles) {
  assert.ok(fs.statSync(path.join(root, relativePath)).isFile(), `Missing file: ${relativePath}`);
}

for (const name of ["app", "apps"]) {
  assert.equal(fs.existsSync(path.join(root, name)), false, `Unexpected root directory: ${name}`);
}
for (const oldDocument of ["PROJECT.md", "REUNIOES.md", "TECHNICAL-DOCUMENTATION.md"]) {
  assert.equal(fs.existsSync(path.join(root, oldDocument)), false, `Document was not moved: ${oldDocument}`);
}

// Runtime folders are skipped by the walk below, so check them explicitly: a copy of the
// project (or a Git repository) nested in cache/ or storage/ is never legitimate.
for (const runtimeRoot of ["cache", "storage"]) {
  const stack = [path.join(root, runtimeRoot)];
  while (stack.length) {
    const directory = stack.pop();
    if (!fs.existsSync(directory)) continue;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      const relative = path.relative(root, fullPath);
      assert.ok(entry.name !== ".git" && entry.name.toLowerCase() !== "start-panel.ps1" && entry.name !== "package.json" && !/\.zip$/i.test(entry.name),
        `Unexpected project copy or archive inside ${runtimeRoot}/: ${relative}`);
      if (entry.isDirectory()) stack.push(fullPath);
    }
  }
}

const nestedAgents = [];
function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (["node_modules", ".git", ".agents", "cache", "storage", "tmp", "test-results", "playwright-report"].includes(entry.name)) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.name.toLowerCase() === "agents.md" && fullPath !== path.join(root, "AGENTS.md")) {
      nestedAgents.push(path.relative(root, fullPath));
    }
  }
}
walk(root);
assert.deepEqual(nestedAgents, [], `Redundant nested AGENTS.md: ${nestedAgents.join(", ")}`);

const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
assert.equal(packageJson.engines?.node, ">=20", "package.json must require Node.js >=20");
for (const script of ["check", "test:layout", "test:sources", "test:catalog", "test:media", "test:ui"]) {
  assert.ok(packageJson.scripts?.[script], `Missing npm script: ${script}`);
}

const gitignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
for (const ignored of [".env", "storage/", "cache/", "*.log", "playwright-report/"]) {
  assert.ok(gitignore.includes(ignored), `.gitignore must include ${ignored}`);
}

console.log("Repository layout checks passed.");
