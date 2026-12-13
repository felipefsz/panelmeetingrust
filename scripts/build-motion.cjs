const path = require("node:path");
const fs = require("node:fs");
const esbuild = require("esbuild");

const root = path.resolve(__dirname, "..");
const projectPackage = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const expectedVersion = "13.2.0";
if (projectPackage.devDependencies?.motion !== expectedVersion) {
    throw new Error(`package.json must pin Motion to ${expectedVersion}.`);
}

const motionPackage = JSON.parse(fs.readFileSync(require.resolve("motion/package.json"), "utf8"));
if (motionPackage.version !== expectedVersion || motionPackage.license !== "MIT") {
    throw new Error(`Installed Motion ${motionPackage.version} does not match the expected MIT package.`);
}

const destination = path.join(root, "src", "web", "vendor", "motion", "motion-mini.min.js");
fs.mkdirSync(path.dirname(destination), { recursive: true });

esbuild.buildSync({
    stdin: {
        contents: [
            'import { animate } from "motion/mini";',
            "globalThis.Motion = Object.freeze({ animate });"
        ].join("\n"),
        loader: "js",
        resolveDir: root,
        sourcefile: "motion-entry.js"
    },
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["es2020"],
    minify: true,
    legalComments: "eof",
    outfile: destination,
    logLevel: "silent"
});

console.log(`Built Motion ${expectedVersion} mini bundle: ${path.relative(root, destination)}`);
