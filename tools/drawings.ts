// The drawings of the port that are not from the game: drawings/*.svg -> assets/qol-assets.bin, one small file apart from the others there. Vite
// makes it for the page and for the build, src/drawings.ts reads it.
//
// Of SVG only what these drawings need: `path` with M, L, C and Z in absolute places, and `ellipse`, each with a fill and its
// opacity, a stroke and its width. A unit is a pixel of the game.
import {readdirSync, readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import type {Plugin} from "vite";
import type {OwnDrawing} from "../src/drawings.ts";
import {packPart} from "../src/flash/pack.ts";
import {buildMesh} from "./swf/shape.ts";
import type {Edge, Layer, RGBA} from "./swf/shape.ts";

const FOLDER = "drawings", FILE = "assets/qol-assets.bin", TWIPS = 20;
/** Lines for each curve, they are small. The places are written down in quarters of a twip. */
const STEPS = 6, FINEST = 0.25, twips = (x: number): number => Math.round(x * TWIPS / FINEST) * FINEST;

function outline(d: string): number[][] {
    const lines: number[][] = [];
    for (const [, command, numbers] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
        const p = (numbers.match(/-?[\d.]+/g) ?? []).map(Number), line = lines.at(-1)!;
        if (command === "M") lines.push(p);
        else if (command === "L") line.push(...p);
        else if (command === "Z") line.push(line[0], line[1]);
        else if (command === "C") {
            const [x, y] = line.slice(-2);
            for (let i = 1; i <= STEPS; i++) {
                const t = i / STEPS, u = 1 - t;
                for (const [k, from] of [x, y].entries())
                    line.push(u ** 3 * from + 3 * u * u * t * p[k] + 3 * u * t * t * p[k + 2] + t ** 3 * p[k + 4]);
            }
        } else throw new Error(`drawings: ${command} is not known`);
    }
    return lines;
}

function ellipse(x: number, y: number, rx: number, ry: number): number[][] {
    const line: number[] = [];
    for (let i = 0; i < 4 * STEPS; i++) line.push(x + rx * Math.cos(i * Math.PI / 2 / STEPS), y + ry * Math.sin(i * Math.PI / 2 / STEPS));
    return [[...line, line[0], line[1]]];
}

function color(c: string, opacity = 1): RGBA {
    const digits = c.length === 4 ? [...c.slice(1)].map(x => x + x) : c.match(/[\da-f]{2}/gi)!;
    return [...digits.map(x => parseInt(x, 16)), Math.round(255 * opacity)] as RGBA;
}

/** One mesh for all, the vertices have their colours. */
interface Drawn { pts: number[]; col: number[]; idx: number[] }

function fill({pts, col, idx}: Drawn, lines: number[][], c: RGBA): void {
    const edges: Edge[] = lines.flatMap(l => l.slice(2).flatMap((_, i) => i % 2 ? [] : [[l[i], l[i + 1], NaN, NaN, l[i + 2], l[i + 3]] as Edge]));
    const layer: Layer = {fills: [{k: "solid", c}], lines: [], fillEdges: new Map([[1, edges]]), lineEdges: new Map()};
    for (const part of buildMesh([layer]).parts) {
        const first = pts.length / 2;
        pts.push(...part.pts);
        col.push(...part.col);
        idx.push(...part.idx.map(i => first + i));
    }
}

/** A band along the line. The strokes of shape.ts are round at every point, that takes twenty times as much here. */
function stroke({pts, col, idx}: Drawn, lines: number[][], width: number, c: RGBA): void {
    for (const line of lines) {
        const at = (i: number) => line.slice(2 * i, 2 * i + 2), last = line.length / 2 - 1, isClosed = at(0).join() === at(last).join();
        const across = (i: number) => {
            const [[x0, y0], [x1, y1]] = [at(i), at(i + 1)], length = Math.hypot(x1 - x0, y1 - y0);
            return [(y0 - y1) / length, (x1 - x0) / length];
        };
        for (let i = 0; i <= last; i++) {
            const a = across(i ? i - 1 : isClosed ? last - 1 : 0), b = across(i < last ? i : isClosed ? 0 : last - 1), [x, y] = at(i);
            // where the edges of both pieces meet, but not too far away at a sharp corner
            const k = width / 2 / Math.max(0.4, (1 + a[0] * b[0] + a[1] * b[1]) / 2), [nx, ny] = [(a[0] + b[0]) / 2 * k, (a[1] + b[1]) / 2 * k];
            const n = pts.length / 2;
            pts.push(x + nx, y + ny, x - nx, y - ny);
            col.push(...c, ...c);
            if (i < last) idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
        }
    }
}

function draw(svg: string): Drawn {
    const drawn: Drawn = {pts: [], col: [], idx: []};
    for (const [, tag, list] of svg.matchAll(/<(path|ellipse) ([^>]*)\/>/g)) {
        const a = Object.fromEntries([...list.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value]));
        const lines = (tag === "path" ? outline(a.d) : ellipse(+a.cx, +a.cy, +a.rx, +a.ry)).map(line => line.map(twips))
            // a point that is there twice has no direction
            .map(line => line.filter((_, i) => i < 2 || line[i - i % 2] !== line[i - i % 2 - 2] || line[i - i % 2 + 1] !== line[i - i % 2 - 1]));
        if (a.fill !== "none") fill(drawn, lines, color(a.fill, +(a["fill-opacity"] ?? 1)));
        if (a.stroke) stroke(drawn, lines, +a["stroke-width"] * TWIPS, color(a.stroke));
    }
    return drawn;
}

/** The length of the list with the drawings in 4 bytes, the list, and their geometry as in pack.ts, all of it zipped. */
export function packDrawings(): Buffer {
    const list: Record<string, OwnDrawing> = {}, geometry: Uint8Array[] = [];
    let size = 0;
    for (const file of readdirSync(FOLDER).filter(f => f.endsWith(".svg")).sort()) {
        const {pts, col, idx} = draw(readFileSync(`${FOLDER}/${file}`, "utf8"));
        const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2);
        const bytes = packPart(pts.map(x => Math.round(x / FINEST)), col, idx);
        list[file.slice(0, -4)] = {
            b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(Math.round), s: FINEST,
            p: [[-1, pts.length / 2, idx.length, size]],
        };
        geometry.push(bytes);
        size += bytes.length;
    }
    const names = Buffer.from(JSON.stringify(list)), length = Buffer.alloc(4);
    length.writeUInt32LE(names.length);
    return gzipSync(Buffer.concat([length, names, ...geometry]), {level: 9});
}

export const ownDrawings = (): Plugin => ({
    name: "own-drawings",
    configureServer(server) {
        server.middlewares.use(`/${FILE}`, (_, answer) => void answer.setHeader("content-type", "application/octet-stream").end(packDrawings()));
    },
    generateBundle() {
        this.emitFile({type: "asset", fileName: FILE, source: packDrawings()});
    },
});
