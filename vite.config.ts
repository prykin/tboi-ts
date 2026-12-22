import {defineConfig} from "vite";

export default defineConfig({
    base: "./",
    build: {target: "es2022", chunkSizeWarningLimit: 4000},
    // the source material is large and never imported
    server: {port: 5173, watch: {ignored: ["**/original/**", "**/extracted/**", "**/public/assets/**"]}},
});
