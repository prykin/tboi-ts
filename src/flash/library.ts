// Characters extracted from the SWF by tools/extract.ts.
import type {Mat} from "./geom";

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

export interface SpriteDef { t: "sprite"; n: number; f: Cmd[][]; l?: Record<string, number>; stream?: {file: string; start: number}; snapshots?: Map<number, Map<number, Placement>> }
export interface ShapeDef { t: "shape"; b: number[] }
export interface MorphDef { t: "morph"; b: number[]; ratios: number[] }
export interface ButtonDef { t: "button"; r: {s: number; c: number; d: number; m: number[]; x?: number[]}[] }
export interface TextDef { t: "text"; b: number[]; m: number[]; runs: {font: number; h: number; x: number; y: number; c: number[]; g: number[]}[] }
export interface EditDef {
    t: "edit"; b: number[]; font: number; h: number; c: number[]; align: number; leading: number; left: number; right: number; indent: number;
    multiline: boolean; wrap: boolean; html: boolean; variable?: string; text: string;
}
export interface FontDef { t: "font"; name: string; ascent: number; descent: number; leading: number; codes: number[]; adv: number[]; index?: Map<number, number> }
export interface SoundDef { t: "sound"; file: string; rate: number; samples: number; seek: number }
export interface ImageDef { t: "image"; file: string }
export type Def = SpriteDef | ShapeDef | MorphDef | ButtonDef | TextDef | EditDef | FontDef | SoundDef | ImageDef;

export type PaintDef = {k: "gradient"; radial: boolean; m: number[]; stops: [number, number[]][]; spread: number}
    | {k: "bitmap"; id: number; m: number[]; repeat: boolean; smooth: boolean};

/** paint (-1 for vertex colours), first vertex, vertex count, first index, index count */
export type MeshPart = [number, number, number, number, number];
export interface Mesh { s: number; p: MeshPart[]; f?: PaintDef[] }

export interface Library {
    stage: {width: number; height: number; fps: number; background: number[]};
    chars: Record<string, Def>;
    exports: Record<string, number>;
    root: SpriteDef;
}

export interface Assets {
    library: Library;
    meshes: Record<string, Mesh>;
    /** Interleaved Int16 x, y and RGBA8; `positions` is the same as numbers. */
    vertices: Uint8Array;
    positions: Int16Array;
    /** Relative to the first vertex of each part. */
    indices: Uint16Array;
    images: Map<number, ImageBitmap>;
}

export let assets: Assets;
export const base = "assets/";

export async function loadAssets(progress: (loaded: number, total: number) => void): Promise<Assets> {
    const total = 105e6;
    let loaded = 0;
    const fetchBuffer = async (name: string): Promise<ArrayBuffer> => {
        const r = await fetch(base + name);
        if (!r.ok) throw new Error(`${name}: HTTP ${r.status}. Run "npm run extract" first.`);
        const reader = r.body!.getReader();
        // into one buffer of the right size where the server tells it, the geometry has 100 MB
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
    const json = async (name: string) => JSON.parse(new TextDecoder().decode(await fetchBuffer(name)));
    const [library, mesh, bin] = await Promise.all([json("library.json") as Promise<Library>, json("meshes.json"), fetchBuffer("meshes.bin")]);
    const images = new Map<number, ImageBitmap>();
    await Promise.all(Object.entries(library.chars).map(async ([id, c]) => {
        if (c.t !== "image") return;
        const blob = await (await fetch(`${base}images/${c.file}`)).blob();
        images.set(Number(id), await createImageBitmap(blob, {premultiplyAlpha: "premultiply"}));
    }));
    for (const c of Object.values(library.chars)) if (c.t === "font") c.index = new Map(c.codes.map((x, i) => [x, i]));
    const size = mesh.vertices * 8;
    return assets = {
        library, meshes: mesh.meshes, images,
        vertices: new Uint8Array(bin, 0, size), positions: new Int16Array(bin, 0, size / 2), indices: new Uint16Array(bin, size, mesh.indices),
    };
}

/** Tests a point against the triangles of a mesh, both in twips. */
export function hitMesh(mesh: Mesh | undefined, x: number, y: number): boolean {
    if (!mesh) return false;
    const {positions: p, indices} = assets;
    x /= mesh.s;
    y /= mesh.s;
    for (const [, base, , first, count] of mesh.p) {
        for (let i = first; i < first + count; i += 3) {
            const a = (indices[i] + base) * 4, b = (indices[i + 1] + base) * 4, c = (indices[i + 2] + base) * 4;
            const d1 = (p[b] - p[a]) * (y - p[a + 1]) - (p[b + 1] - p[a + 1]) * (x - p[a]);
            const d2 = (p[c] - p[b]) * (y - p[b + 1]) - (p[c + 1] - p[b + 1]) * (x - p[b]);
            const d3 = (p[a] - p[c]) * (y - p[c + 1]) - (p[a + 1] - p[c + 1]) * (x - p[c]);
            if (d1 >= 0 && d2 >= 0 && d3 >= 0 || d1 <= 0 && d2 <= 0 && d3 <= 0) return true;
        }
    }
    return false;
}

export const IDENTITY: Mat = [1, 0, 0, 1, 0, 0];
