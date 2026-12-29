// The drawings of the port that are not from the game. Their sources are in drawings/*.svg, tools/drawings.ts makes one small file of them.
import {GeometryFile, unzip} from "./flash/geometry";
import {assets, assetsVersion} from "./flash/library";
import type {MeshPart} from "./flash/library";

/** Bounds in twips, and the mesh as in library.ts. */
export interface OwnDrawing { b: number[]; s: number; p: MeshPart[] }

const FILE = "assets/qol-assets.bin";
/** Their numbers begin behind all those of the game and those of changes.ts and resume.ts. */
const FIRST = 200000;
const numbers = new Map<string, number>();

/** The number of a drawing, for `createNode()`. */
export function drawing(name: string): number {
    const id = numbers.get(name);
    if (id === undefined) throw new Error(`There is no drawing ${name}`);
    return id;
}

/** Adds them to those of the game. */
export async function loadDrawings(): Promise<void> {
    const r = await fetch(`${FILE}?${assetsVersion}`);
    if (!r.ok) throw new Error(`${FILE}: HTTP ${r.status}`);
    const zip = await r.arrayBuffer(), data = await unzip(zip), start = 4 + new DataView(data.buffer).getUint32(0, true);
    const list = JSON.parse(new TextDecoder().decode(data.subarray(4, start))) as Record<string, OwnDrawing>;
    const file = new GeometryFile({file: FILE, group: "own", size: zip.byteLength, bytes: data.length - start}, FILE);
    file.data = data.subarray(start);
    const g = assets.geometry.push(file) - 1;
    for (const [i, [name, {b, s, p}]] of Object.entries(list).entries()) {
        numbers.set(name, FIRST + i);
        assets.library.chars[FIRST + i] = {t: "shape", b};
        assets.meshes[FIRST + i] = {s, p, g};
    }
}
