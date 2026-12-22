import {defineConfig} from "vite";
import type {Plugin} from "vite";

/** LOOP_GUARD=1 npm run dev: stops scripts that would hang the page, so that the smoke test can report where it happened. */
const loopGuard: Plugin = {
    name: "loop-guard",
    enforce: "pre",
    transform(code, id) {
        if (!/\/src\/game\/\w+\.ts/.test(id)) return;
        const check = "(globalThis.loops = (globalThis.loops || 0) + 1) < 2e6 || (() => { throw new Error('endless loop'); })()";
        return code
            .replace(/while \((.*)\) \{$/gm, `while ((${check}) && ($1)) {`)
            .replace(/for \((?!const |let \w+ of|\$\.\w+ of)(.*?); (.*); (.*)\) \{$/gm, `for ($1; (${check}) && ($2); $3) {`);
    },
};

export default defineConfig(({mode}) => ({
    base: "./",
    plugins: process.env.LOOP_GUARD ? [loopGuard] : [],
    // `--mode smoke` is the build for tools/browsers: with the bot, without a copy of the assets
    build: mode === "smoke"
        ? {
            target: "es2022", outDir: "extracted/smoke", emptyOutDir: true, copyPublicDir: false, chunkSizeWarningLimit: 4000,
            rolldownOptions: {input: {index: "index.html", bot: "tools/bot.ts"}, preserveEntrySignatures: "strict", output: {entryFileNames: "[name].js"}},
        }
        : {target: "es2022", chunkSizeWarningLimit: 4000},
    // the source material is large and never imported
    server: {port: 5173, watch: {ignored: ["**/original/**", "**/extracted/**", "**/public/assets/**"]}},
}));
