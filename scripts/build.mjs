import { build } from "esbuild";
import fs from "node:fs";

const isDev = process.argv.includes("--dev");
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));

fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist");

const banner = `// ${pkg.name} v${pkg.version} - GPL-3.0-or-later
if (typeof window.ImportBondageCollege !== "function") {
  alert("Bondage Club not detected! Please only load this while Bondage Club is open.");
  throw "Dependency not met";
}`;

try {
    await build({
        entryPoints: ["./src/index.ts"],
        bundle: true,
        sourcemap: isDev ? "inline" : false,
        minify: !isDev,
        keepNames: true,
        outfile: "./dist/bundle.js",
        loader: { ".png": "dataurl", ".svg": "dataurl", ".woff2": "dataurl" },
        platform: "browser",
        format: "iife",
        target: "es2022",
        tsconfig: "./tsconfig.json",
        legalComments: "none",
        define: {
            IS_DEV: JSON.stringify(isDev),
            __MOD_VERSION__: JSON.stringify(pkg.version)
        },
        banner: { js: banner }
    });
} catch {
    process.exit(1);
}

const userscript = `// ==UserScript==
// @name         Divine Wardrobe
// @namespace    https://www.bondageprojects.com/
// @version      ${pkg.version}
// @description  ${pkg.description}
// @license      GPL-3.0-or-later
// @match        https://bondageprojects.elementfx.com/*
// @match        https://www.bondageprojects.elementfx.com/*
// @match        https://bondage-europe.com/*
// @match        https://www.bondage-europe.com/*
// @match        https://bondage-asia.com/*
// @match        https://www.bondage-asia.com/*
// @match        http://localhost:*/*
// @run-at       document-end
// @grant        none
// ==/UserScript==

(function () {
    const code = ${JSON.stringify(fs.readFileSync("dist/bundle.js", "utf8"))};
    const start = () => {
        if (typeof window.ImportBondageCollege !== "function") return setTimeout(start, 500);
        const script = document.createElement("script");
        script.textContent = code;
        document.head.appendChild(script);
        script.remove();
    };
    start();
})();
`;
fs.writeFileSync("dist/divine-wardrobe.user.js", userscript);

for (const name of fs.readdirSync("dist")) {
    console.log(`dist/${name} ${(fs.statSync(`dist/${name}`).size / 1024).toFixed(1)} KB`);
}
console.log(isDev ? "Development build" : "Production build");
