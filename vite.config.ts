import {createHash} from "node:crypto";
import {existsSync, readFileSync} from "node:fs";
import {defineConfig} from "vite";
import type {Plugin} from "vite";
import {ownDrawings, packDrawings} from "./tools/drawings.ts";

/**
 * LOOP_GUARD=1 npm run dev: stops scripts that would hang the page, so that the smoke test can report where it happened. The limit is high because
 * Wrath of the Lamb may need hundreds of attempts for a floor.
 */
const loopGuard: Plugin = {
    name: "loop-guard",
    enforce: "pre",
    transform(code, id) {
        if (!/\/src\/game\/\w+\/\w+\.ts/.test(id)) return;
        const check = "(globalThis.loops = (globalThis.loops || 0) + 1) < 2e7 || (() => { throw new Error('endless loop'); })()";
        return code
            .replace(/while \((.*)\) \{$/gm, `while ((${check}) && ($1)) {`)
            .replace(/for \((?!const |let \w+ of|\$\.\w+ of)(.*?); (.*); (.*)\) \{$/gm, `for ($1; (${check}) && ($2); $3) {`);
    },
};

/** Changes with the resources, so that a browser that keeps them for long does not mix old ones with new code. */
const hash = createHash("sha256");
const files = ["versions.json", ...["original", "wotl", "eternal"].flatMap(v => [`${v}/library.bin`, `${v}/meshes.bin`, `${v}/logo.svg`])];
for (const f of files) if (existsSync(`public/assets/${f}`)) hash.update(readFileSync(`public/assets/${f}`));
hash.update(packDrawings());

export default defineConfig(({mode}) => ({
    base: "./",
    define: {ASSETS_VERSION: JSON.stringify(hash.digest("hex").slice(0, 10))},
    plugins: [ownDrawings(), ...process.env.LOOP_GUARD ? [loopGuard] : []],
    // `--mode smoke` is the build for tools/browsers: with the bot, without a copy of the assets
    build: mode === "smoke"
        ? {
            target: "es2022", outDir: "extracted/smoke", emptyOutDir: true, copyPublicDir: false, chunkSizeWarningLimit: 4000,
            rolldownOptions: {input: {index: "index.html", bot: "tools/bot.ts", repairs: "tools/repairs.ts"}, preserveEntrySignatures: "strict", output: {entryFileNames: "[name].js"}},
        }
        : {target: "es2022", chunkSizeWarningLimit: 4000},
    // the source material is large and never imported
    server: {port: 5173, watch: {ignored: ["**/original/**", "**/extracted/**", "**/public/assets/**"]}},
}));
