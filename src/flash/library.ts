// Characters extracted from the SWF by tools/extract.ts.
import type {Mat} from "./geom";
import {GeometryFile, unzip} from "./geometry";
import type {GeometryDef} from "./geometry";
import {STRIDE, unpackPart} from "./pack";

export interface PlaceCmd {
    k?: undefined;
    d: number;
    /** 1 when the tag modifies an existing object. */
    v?: number;
    c?: number;
    m?: number[];
    x?: number[];
    r?: number;
    n?: string;
    f?: Filter[];
    b?: number;
}

export type Cmd = PlaceCmd | {k: "-"; d: number} | {k: "s"; s: number; e?: number[][]; stop?: number};
export type Filter = {k: "blur"; x: number; y: number; q: number}
    | {k: "glow"; x: number; y: number; q: number; s: number; c: number[]; inner: boolean; knockout: boolean; source: boolean};

/** Final state of one depth after playing a timeline from its first frame. */
export interface Placement { c: number; m: number[]; x?: number[]; r: number; n?: string; f?: Filter[]; b?: number; frame: number; index: number }

export interface SpriteDef {
    t: "sprite"; n: number; f: Cmd[][]; l?: Record<string, number>; stream?: Recording & {start: number}; snapshots?: Map<number, Map<number, Placement>>;
}
export interface ShapeDef { t: "shape"; b: number[] }
export interface MorphDef { t: "morph"; b: number[]; ratios: number[] }
export interface ButtonDef { t: "button"; r: {s: number; c: number; d: number; m: number[]; x?: number[]}[] }
export interface TextDef { t: "text"; b: number[]; m: number[]; runs: {font: number; h: number; x: number; y: number; c: number[]; g: number[]}[] }
export interface EditDef {
    t: "edit"; b: number[]; font: number; h: number; c: number[]; align: number; leading: number; left: number; right: number; indent: number;
    multiline: boolean; wrap: boolean; html: boolean; variable?: string; text: string;
}
export interface FontDef { t: "font"; name: string; ascent: number; descent: number; leading: number; codes: number[]; adv: number[]; index?: Map<number, number> }
/**
 * An MP3, `size` bytes long, alone in its file or from byte `at` of a pack. Long ones are cut into parts, each of their frames has `frame` bytes.
 * tools/extract.ts decides about both.
 */
export interface Recording { file: string; size: number; pack?: string; at?: number; frame?: number }
export interface SoundDef extends Recording { t: "sound"; rate: number; samples: number; seek: number }
export interface ImageDef { t: "image"; file: string }
export type Def = SpriteDef | ShapeDef | MorphDef | ButtonDef | TextDef | EditDef | FontDef | SoundDef | ImageDef;

export type PaintDef = {k: "gradient"; radial: boolean; m: number[]; stops: [number, number[]][]; spread: number}
    | {k: "bitmap"; id: number; m: number[]; repeat: boolean; smooth: boolean};

/** paint (-1 for vertex colours), vertex count, index count, place in the file with the geometry */
export type MeshPart = [number, number, number, number];
export interface Mesh {
    s: number; p: MeshPart[]; f?: PaintDef[];
    /** The number of the file with its geometry. */
    g: number;
    /** Changes the mesh each time it is unpacked, see src/changes.ts. */
    edit?(g: Geometry): void;
}

export interface Library {
    stage: {width: number; height: number; fps: number; background: number[]};
    chars: Record<string, Def>;
    exports: Record<string, number>;
    root: SpriteDef;
}

export interface Assets {
    library: Library;
    meshes: Record<string, Mesh>;
    /** All meshes, see pack.ts. Only those for the films before the menu are there from the beginning. */
    geometry: GeometryFile[];
    images: Map<number, ImageBitmap>;
}

export let assets: Assets;
/** The exported characters by their names in lower case. */
const exported = new Map<string, number>();

/**
 * The number of a character that scripts ask for by name. Flash does not tell upper and lower case apart here: the game plays "fart.mp3", and
 * the sound is called "Fart.mp3".
 */
export const findExport = (name: unknown): number | undefined => exported.get(String(name).toLowerCase());

export const base = "assets/";
/** Set by vite.config.ts. */
declare const ASSETS_VERSION: string;
/** Changes with the files, so that no old one is taken for a new one. */
export const assetsVersion = ASSETS_VERSION;

/** What a version consists of: how many bytes `loadAssets` has to load, and the files with its geometry. */
export interface Release { bytes: number; geometry: GeometryDef[] }
/** The part of the geometry that a game can not start without. */
const START = "start";

/** The versions whose files are there. */
export async function versionsThere(): Promise<Record<string, Release>> {
    const r = await fetch(`${base}versions.json?${assetsVersion}`);
    // the dev server answers with the page itself if there is no such file
    if (!r.ok || !r.headers.get("content-type")?.includes("json")) throw new Error('There are no files of the game. Run "npm run extract" first.');
    return r.json();
}

export async function loadAssets(version: string, release: Release, progress: (loaded: number, total: number) => void): Promise<Assets> {
    const total = release.bytes;
    let loaded = 0;
    const fetchBuffer = async (name: string): Promise<ArrayBuffer> => {
        const r = await fetch(`${base}${name}?${assetsVersion}`);
        if (!r.ok) throw new Error(`${name}: HTTP ${r.status}. Run "npm run extract" first.`);
        const reader = r.body!.getReader();
        // into one buffer of the right size where the server tells it
        let all = new Uint8Array(r.headers.has("content-encoding") ? 0 : Number(r.headers.get("content-length")) || 0), size = 0;
        for (; ;) {
            const {done, value} = await reader.read();
            if (done) break;
            if (size + value.length > all.length) {
                const larger = new Uint8Array(Math.max(all.length * 2, size + value.length));
                larger.set(all.subarray(0, size));
                all = larger;
            }
            all.set(value, size);
            size += value.length;
            loaded += value.length;
            progress(Math.min(loaded, total), total);
        }
        if (size < all.length) all = all.slice(0, size);
        return all.buffer;
    };
    const json = async (name: string) => JSON.parse(new TextDecoder().decode(await unzip(await fetchBuffer(name))));
    // their names change with what is in them
    const geometry = release.geometry.map(def => new GeometryFile(def, base + def.file));
    const [library, meshes] = await Promise.all([
        json(`${version}/library.bin`) as Promise<Library>, json(`${version}/meshes.bin`),
        ...geometry.filter(f => f.def.group === START).map(async f => void (f.data = await unzip(await fetchBuffer(f.def.file)))),
    ]);
    const images = new Map<number, ImageBitmap>();
    await Promise.all(Object.entries(library.chars).map(async ([id, c]) => {
        if (c.t !== "image") return;
        const blob = await (await fetch(`${base}images/${c.file}`)).blob();
        images.set(Number(id), await createImageBitmap(blob, {premultiplyAlpha: "premultiply"}));
    }));
    for (const c of Object.values(library.chars)) if (c.t === "font") c.index = new Map(c.codes.map((x, i) => [x, i]));
    for (const [name, id] of Object.entries(library.exports)) exported.set(name.toLowerCase(), id);
    return assets = {library, meshes, geometry, images};
}

/** Interleaved Int16 x, y and RGBA8, `positions` is the same as numbers. The indices count from the first vertex of the mesh. */
export interface Geometry { vertices: Uint8Array; positions: Int16Array; indices: Uint16Array | Uint32Array }

/** The meshes that were unpacked lately, up to this size. A new one is needed several times in a row, buttons with every movement of the mouse. */
const KEEP_BYTES = 4e6;
const unpacked = new Map<Mesh, Geometry>();
let unpackedBytes = 0;

/** Whether a mesh can be drawn already. If not, and if it `isNeeded`, its file is loaded before all others. */
export function isThere(mesh: Mesh, isNeeded = true): boolean {
    const file = assets.geometry[mesh.g];
    if (isNeeded && !file.data) file.need();
    return !!file.data;
}

/** Only for meshes that are there. */
export function unpack(mesh: Mesh): Geometry {
    let g = unpacked.get(mesh);
    if (g) return g;
    let nv = 0, ni = 0, v = 0, i = 0;
    for (const [, count, length] of mesh.p) [nv, ni] = [nv + count, ni + length];
    const vertices = new Uint8Array(nv * STRIDE), indices = nv > 65536 ? new Uint32Array(ni) : new Uint16Array(ni);
    g = {vertices, positions: new Int16Array(vertices.buffer), indices};
    for (const [, count, length, at] of mesh.p) {
        unpackPart(assets.geometry[mesh.g].data!, at, count, length, vertices, g.positions, v, indices, i);
        v += count;
        i += length;
    }
    mesh.edit?.(g);
    unpacked.set(mesh, g);
    unpackedBytes += vertices.byteLength + indices.byteLength;
    for (const [m, old] of unpacked) {
        if (unpackedBytes <= KEEP_BYTES || m === mesh) break;
        unpacked.delete(m);
        unpackedBytes -= old.vertices.byteLength + old.indices.byteLength;
    }
    return g;
}

/** Tests a point against the triangles of a mesh, both in twips. */
export function hitMesh(mesh: Mesh | undefined, x: number, y: number): boolean {
    if (!mesh || !isThere(mesh)) return false;
    const {positions: p, indices} = unpack(mesh);
    x /= mesh.s;
    y /= mesh.s;
    for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i] * 4, b = indices[i + 1] * 4, c = indices[i + 2] * 4;
        const d1 = (p[b] - p[a]) * (y - p[a + 1]) - (p[b + 1] - p[a + 1]) * (x - p[a]);
        const d2 = (p[c] - p[b]) * (y - p[b + 1]) - (p[c + 1] - p[b + 1]) * (x - p[b]);
        const d3 = (p[a] - p[c]) * (y - p[c + 1]) - (p[a + 1] - p[c + 1]) * (x - p[c]);
        // the sum is twice the area: tiny triangles have shrunk to a point in the rounded positions, they would contain everything
        if (d1 + d2 + d3 && (d1 >= 0 && d2 >= 0 && d3 >= 0 || d1 <= 0 && d2 <= 0 && d3 <= 0)) return true;
    }
    return false;
}

export const IDENTITY: Mat = [1, 0, 0, 1, 0, 0];
