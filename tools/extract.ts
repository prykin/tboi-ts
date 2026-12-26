// Turns extracted/<version>/tboi.xml (FFDec) into runtime assets:
//   public/assets/<version>/library.bin    characters, timelines, fonts, exports: zipped JSON
//   public/assets/<version>/meshes.bin     the drawings: scales, paints and places in the files with the geometry, zipped JSON too
//   public/assets/<version>/logo.svg       the title for the choice at the start
//   public/assets/meshes/*.bin             triangulated vector shapes and glyphs, packed and zipped, by the time they are needed
//   public/assets/images/*.png             bitmaps
//   public/assets/sounds/*.mp3             the music of the floors, the menu and the films
//   public/assets/sounds/effects-*.bin     all other sounds, one after the other
//   public/assets/sounds/music-*.bin       the music that any floor may need
//   public/assets/versions.json            what is there, how much has to be loaded for it and the files with its geometry
// and extracted/<version>/actions.json (AVM1 bytecode) for tools/convert.ts.
//
// The versions share nearly all of their drawings, bitmaps and sounds, so each of them is written once.
import {createHash} from "node:crypto";
import {mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from "node:fs";
import {cpus} from "node:os";
import {gzipSync} from "node:zlib";
import {Worker} from "node:worker_threads";
import type {Edge, Layer, Mesh, Paint} from "./swf/shape.ts";
import type {Movie} from "./swf/movie.ts";
import {readMovie} from "./swf/movie.ts";
import {bitrate, frameLength} from "./swf/mp3.ts";
import {logo} from "./swf/logo.ts";
import {packPart} from "../src/flash/pack.ts";
import type {Version} from "./versions.ts";
import {extracted, MAIN, paths, root} from "./versions.ts";

type Any = any;

const out = root + "public/assets/";
rmSync(out, {recursive: true, force: true});
for (const d of ["images", "sounds", "meshes"]) mkdirSync(out + d, {recursive: true});

const t0 = Date.now();
const log = (s: string) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${s}`);
const digest = (x: string | Uint8Array) => createHash("sha1").update(x).digest("hex");

if (!extracted().includes(MAIN)) throw new Error(`${paths(MAIN).xml} is missing, run "npm run extract" first`);
// ours first: what looks or sounds the same in an older version is taken from it
const movies = new Map<Version, Movie>();
for (const v of extracted().reverse()) {
    const movie = await readMovie(paths(v).xml, v);
    movies.set(v, movie);
    writeFileSync(paths(v).actions, JSON.stringify(movie.actions));
    mkdirSync(`${out}${v}`);
    log(`${v}: ${Object.keys(movie.chars).length} characters, ${movie.root.n} frames of the main timeline`);
}

// ---------------------------------------------------------------- drawings

/** The order of the edges and of the styles differs between the versions, although the drawing is the same. */
function contentOf(layers: Layer[], tol?: number): string {
    const undirected = ([x0, y0, cx, cy, x1, y1]: Edge) => {
        const a = `${x0},${y0},${cx},${cy},${x1},${y1}`, b = `${x1},${y1},${cx},${cy},${x0},${y0}`;
        return a < b ? a : b;
    };
    const group = (edges: Map<number, Edge[]>, styles: unknown[]) => {
        const by = new Map<string, string[]>();
        for (const [k, list] of edges) {
            const style = JSON.stringify(styles[k - 1]) ?? "";
            by.set(style, [...by.get(style) ?? [], ...list.map(undirected)]);
        }
        return [...by].map(([style, list]) => `${style} ${list.sort().join(" ")}`).sort();
    };
    return digest(JSON.stringify([tol, layers.map(l => [group(l.fillEdges, l.fills), group(l.lineEdges, l.lines)])]));
}

/** The drawings of each version by their key, as their content. */
const contents = new Map<Movie, Map<string, string>>();
/** The meshes by the content of their drawing. */
const meshes = new Map<string, Mesh>();
{
    const workers = Array.from({length: Math.max(2, cpus().length - 3)}, () => new Worker(new URL("./swf/tess-worker.ts", import.meta.url)));
    let pending = 0, next = 0;
    await new Promise<void>((done, failed) => {
        for (const w of workers) w.on("message", m => {
            if (m.error) failed(new Error(`mesh ${m.key}: ${m.error}`));
            meshes.set(m.key, m.mesh);
            if (--pending === 0) done();
        });
        for (const movie of movies.values()) for (const [key, {layers, tol}] of movie.drawings) {
            const content = contentOf(layers, tol);
            contents.set(movie, (contents.get(movie) ?? new Map()).set(key, content));
            if (meshes.has(content)) continue;
            // reserves the place: the output must not depend on which worker finishes first
            meshes.set(content, undefined!);
            pending++;
            workers[next++ % workers.length].postMessage({key: content, layers, tol});
        }
    });
    workers.forEach(w => void w.terminate());
}
log(`tessellated ${meshes.size} meshes`);

/**
 * The geometry is loaded in this order, see src/loading.ts: the films before the menu with all letters, the menu, everything that a room may have,
 * and what comes between the floors, in front of a boss and at the end. A drawing belongs to the first group that needs it in any version.
 */
const GROUPS = ["start", "menu", "rooms", "rest"];
/** The room with all the gameplay. */
const ROOM = 6765;

/** What is on the main timeline in a frame. */
function onStage({root}: Movie, frame: number): number[] {
    const depths = new Map<number, number>();
    for (const cmd of root.f.slice(0, frame).flat()) {
        if (cmd.k === "-") depths.delete(cmd.d);
        else if (cmd.k === undefined && cmd.c !== undefined) depths.set(cmd.d, cmd.c);
    }
    return [...depths.values()];
}

/** The characters and everything they consist of. */
function withParts({chars}: Movie, ids: number[]): Set<string> {
    const all = new Set<string>(), open = ids.map(String);
    for (let id; id = open.pop();) {
        const c = chars[id];
        if (!c || all.has(id)) continue;
        all.add(id);
        if (c.t === "sprite") for (const x of c.f.flat()) if (x.c !== undefined) open.push(String(x.c));
        if (c.t === "button") for (const x of c.r) open.push(String(x.c));
    }
    return all;
}

/** The group of each drawing by its content. */
const groups = new Map<string, number>();
for (const movie of movies.values()) {
    const {intro, menu, game} = movie.root.l, fonts = Object.keys(movie.chars).filter(id => movie.chars[id].t === "font").map(Number);
    const parts = [
        // the second film is in the frame after the one with the logos
        [...fonts, ...onStage(movie, intro), ...onStage(movie, intro + 1)],
        onStage(movie, menu),
        [ROOM, ...onStage(movie, game), ...Object.values(movie.exports)],
    ].map(ids => withParts(movie, ids));
    for (const [key, content] of contents.get(movie)!) {
        const first = parts.findIndex(p => p.has(/\d+/.exec(key)![0]));
        groups.set(content, Math.min(groups.get(content) ?? Infinity, first < 0 ? parts.length : first));
    }
}
/** A third of the geometry came with the later versions. It is in files of its own, the oldest version does not load them. */
const old = new Set(contents.get([...movies.values()].at(-1)!)!.values());
const fileOf = (content: string) => GROUPS[groups.get(content)!] + (old.has(content) ? "" : "-new");

let nv = 0, ni = 0;
const packed = new Map(GROUPS.flatMap(g => [g, g + "-new"]).map(name => [name, {parts: [] as Uint8Array[], size: 0}]));
/** The meshes, the last number of a part is its place in the file. */
const index = new Map<string, Any>();
for (const [key, m] of meshes) {
    const file = packed.get(fileOf(key))!;
    let max = 1;
    for (const p of m.parts) for (const c of p.pts) max = Math.max(max, Math.abs(c));
    const scale = max / 32767;
    index.set(key, {
        s: scale,
        p: m.parts.map(p => {
            const bytes = packPart(p.pts.map(c => Math.round(c / scale)), p.col, p.idx), part = [p.paint, p.pts.length / 2, p.idx.length, file.size];
            file.parts.push(bytes);
            nv += part[1];
            ni += part[2];
            file.size += bytes.length;
            return part;
        }),
        ...(m.paints.length ? {f: m.paints as Paint[]} : {}),
    });
}
/** The files with their size, `bytes` is the one of the geometry in them. */
const zipped = new Map<string, {file: string; group: string; size: number; bytes: number}>();
for (const [name, {parts, size}] of packed) if (size) {
    const data = Buffer.concat(parts), zip = gzipSync(data, {level: 9}), file = `meshes/${name}-${digest(data).slice(0, 8)}.bin`;
    writeFileSync(out + file, zip);
    zipped.set(name, {file, group: name.replace("-new", ""), size: zip.length, bytes: size});
    log(`${file}: ${size} bytes, zipped ${zip.length}`);
}
/** Not called .gz: some servers would tell the browser to unzip that itself. */
const writeZipped = (file: string, x: unknown): void => writeFileSync(out + file, gzipSync(JSON.stringify(x), {level: 9}));

/** The files of each version, a mesh has the number of its file in there. */
const geometry = new Map<Version, string[]>();
for (const [v, movie] of movies) {
    const drawings = [...contents.get(movie)!], needed = new Set(drawings.map(([, content]) => fileOf(content)));
    const names = [...zipped.keys()].filter(n => needed.has(n));
    geometry.set(v, names);
    writeZipped(`${v}/meshes.bin`, Object.fromEntries(drawings.map(([key, content]) =>
        [key, {...index.get(content), g: names.indexOf(fileOf(content))}])));
}

// ---------------------------------------------------------------- bitmaps

const images = new Map<string, string>();
for (const [v, {chars, numbers}] of movies) {
    for (const f of readdirSync(paths(v).images).filter(f => /^\d+\.\w+$/.test(f))) {
        const [own, extension] = f.split("."), id = numbers(Number(own)), data = readFileSync(paths(v).images + f), key = digest(data);
        if (chars[id]?.t !== "image") throw new Error(`${v}: unknown image ${f}`);
        if (!images.has(key)) {
            const file = v === MAIN ? f : `${v}_${id}.${extension}`;
            images.set(key, file);
            writeFileSync(`${out}images/${file}`, data);
        }
        chars[id].file = images.get(key);
    }
    for (const [id, c] of Object.entries(chars)) if (c.t === "image" && !c.file) console.warn(`${v}: no image file for ${id}`);
}

// ---------------------------------------------------------------- sounds

/**
 * The sounds get the names that the scripts use, without spaces because not every server finds such files. Many of these names end in .wav, but
 * every sound of the movie is an MP3. All versions have the same recordings under the same names, only compressed more or less: the music of the
 * first release has twice the bit rate of the later ones. The best one is taken for all of them, ours if there are several.
 */
interface Recording { data: Buffer; from: Version; def: Any; versions: number }
const recordings = new Map<string, Recording>();
const offer = (file: string, r: Omit<Recording, "versions">) => {
    const known = recordings.get(file), versions = (known?.versions ?? 0) + 1;
    recordings.set(file, !known || bitrate(r.data) > bitrate(known.data) ? {...r, versions} : {...known, versions});
};
/** The file of each sound of a version. */
const files = new Map<Any, string>();
for (const [v, {chars, exports, sounds}] of movies) {
    const taken = new Map<string, number>();
    for (const [name, id] of Object.entries(exports)) {
        const def = chars[id];
        if (def?.t !== "sound") continue;
        const file = name.replace(/\.(mp3|wav)$/, "").replaceAll(" ", "_") + ".mp3";
        if (taken.has(file)) throw new Error("Two sounds with the name " + file);
        taken.set(file, id);
        files.set(def, file);
        offer(file, {data: sounds.get(String(id))!, from: v, def: {...def}});
    }
    // the sounds of the timelines have no names
    for (const [id, def] of Object.entries(chars)) if (def.t === "sound" && !files.has(def)) {
        files.set(def, `${id}.mp3`);
        offer(`${id}.mp3`, {data: sounds.get(id)!, from: v, def: {...def}});
    }
    for (const [file, data] of sounds) if (file.endsWith(".mp3")) offer(file, {data, from: v, def: undefined});
}

/** Special rooms, fights, the time after a boss and death. `m9-0` is not among them: no version ever plays it. */
const ANY_FLOOR = /^m(6-|7-|9-1|12-|13-|14-|15-|27-|28-|30-)/;
/** Floors and their bosses, the menu, the credits and the films: files of their own, loaded in the order of src/music.ts. */
const ALONE = /^(m\d+-[01]|m-b[01]|isaactitleloop|credits1-[01]|film_\w+|stream_\d+)\.mp3$/;
/** Music, and what takes longer than this, is played while the rest of it is still being loaded and decoded, seconds. */
const LONG = 6;

// the films come first, and with them the sounds of their timelines
const soon: string[] = [];
for (const {chars} of movies.values()) for (const c of Object.values(chars)) {
    if (c.stream) for (const x of c.f.flat()) if (x.k === "s" && files.has(chars[x.s])) soon.push(files.get(chars[x.s])!);
}
const place = (file: string) => {
    const n = soon.indexOf(file);
    return n >= 0 ? n : soon.length + movies.size - recordings.get(file)!.versions;
};
const packs = {effects: [] as string[], music: [] as string[]};
for (const file of recordings.keys()) if (ANY_FLOOR.test(file)) packs.music.push(file);
else if (!ALONE.test(file)) packs.effects.push(file);

const places = new Map<string, Any>();
for (const [name, list] of Object.entries(packs)) {
    // what is not in every version comes last, so that the others can stop before it
    list.sort((a, b) => place(a) - place(b));
    const data = Buffer.concat(list.map(f => recordings.get(f)!.data)), pack = `${name}-${digest(data).slice(0, 8)}.bin`;
    writeFileSync(`${out}sounds/${pack}`, data);
    let at = 0;
    for (const f of list) {
        places.set(f, {pack, at});
        at += recordings.get(f)!.data.length;
    }
    log(`${pack}: ${list.length} sounds, ${data.length} bytes`);
}
for (const [file, {data, def}] of recordings) {
    if (!places.has(file)) writeFileSync(`${out}sounds/${file}`, data);
    // the only long one with 22 kHz has 34 KB, it does not need that
    const isLong = !def || def.rate === 44100 && (def.samples / def.rate > LONG || ANY_FLOOR.test(file) || ALONE.test(file));
    places.set(file, {file, size: data.length, ...places.get(file), ...isLong && {frame: frameLength(data)}});
}
for (const [def, file] of files) Object.assign(def, recordings.get(file)!.def, places.get(file));
for (const {chars} of movies.values()) for (const c of Object.values(chars)) if (c.stream) Object.assign(c.stream, places.get(c.stream.file));
for (const v of movies.keys()) log(`${[...recordings.values()].filter(r => r.from === v).length} sounds from ${v}`);

// ----------------------------------------------------------------

const releases: Record<string, Any> = {};
for (const [v, {stage, chars, exports, root: timeline}] of movies) {
    writeZipped(`${v}/library.bin`, {stage, chars, exports, root: timeline});
    writeFileSync(`${out}${v}/logo.svg`, logo(movies.get(v)!));
    const files = geometry.get(v)!.map(name => zipped.get(name)!), first = files.filter(f => f.group === GROUPS[0]).map(f => f.file);
    releases[v] = {bytes: [`${v}/library.bin`, `${v}/meshes.bin`, ...first].reduce((sum, f) => sum + statSync(out + f).size, 0), geometry: files};
}
writeFileSync(out + "versions.json", JSON.stringify(releases));
log(`done: ${nv} vertices, ${ni / 3} triangles`);
