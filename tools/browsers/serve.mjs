// Serves the build of tools/browsers inside of the container, the assets come from the folder of the project.
import {existsSync, readFileSync} from "node:fs";
import {createServer} from "node:http";
import {extname} from "node:path";

const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".mp3": "audio/mpeg", ".svg": "image/svg+xml", ".css": "text/css", ".bin": "application/octet-stream"};
export const serve = () => createServer((q, r) => {
    const path = new URL(q.url, "http://x").pathname.replace(/\.\./g, "");
    const file = path.startsWith("/assets/") && existsSync("/app-assets" + path.slice(7)) ? "/app-assets" + path.slice(7) : "/app" + (path === "/" ? "/index.html" : path);
    if (!existsSync(file)) return void r.writeHead(path === "/favicon.ico" ? 204 : 404).end();
    r.writeHead(200, {"content-type": TYPES[extname(file)] ?? "text/plain"}).end(readFileSync(file));
}).listen(4173);
