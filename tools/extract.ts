// Turns extracted/tboi.xml (FFDec) into runtime assets:
//   public/assets/library.json   characters, timelines, fonts, exports
//   public/assets/meshes.json    ranges inside meshes.bin
//   public/assets/meshes.bin     triangulated vector shapes and glyphs, packed
//   public/assets/images/*.png   bitmaps
//   public/assets/sounds/*.mp3   event sounds and timeline streams
// and extracted/actions.json (AVM1 bytecode) for tools/convert.ts.
import {copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync} from "node:fs";
import {cpus} from "node:os";
import {Worker} from "node:worker_threads";
import type {Node} from "./swf/xml.ts";
import {bool, child, num, readSwfXml} from "./swf/xml.ts";
import type {Layer, Mesh, Paint} from "./swf/shape.ts";
import {color, matrix, morphLayers, parseLayers} from "./swf/shape.ts";
import {packPart} from "../src/flash/pack.ts";

const root = new URL("..", import.meta.url).pathname;
const src = root + "extracted/tboi.xml";
const out = root + "public/assets/";
rmSync(out, {recursive: true, force: true});
mkdirSync(out + "images", {recursive: true});
mkdirSync(out + "sounds", {recursive: true});

const t0 = Date.now();
const log = (s: string) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${s}`);

// ---------------------------------------------------------------- mesh worker pool

const meshes = new Map<string, Mesh>();
const workers: Worker[] = [];
let pending = 0, allDone: (() => void) | undefined, nextWorker = 0;
for (let i = 0; i < Math.max(2, cpus().length - 3); i++) {
    const w = new Worker(new URL("./swf/tess-worker.ts", import.meta.url));
    w.on("message", m => {
        if (m.error) throw new Error(`mesh ${m.key}: ${m.error}`);
        meshes.set(m.key, m.mesh);
        if (--pending === 0) allDone?.();
    });
    workers.push(w);
}
function mesh(key: string, layers: Layer[], tol?: number): void {
    pending++;
    // reserves the place: the output must not depend on which worker finishes first
    if (!meshes.has(key)) meshes.set(key, undefined!);
    workers[nextWorker++ % workers.length].postMessage({key, layers, tol});
}

// ---------------------------------------------------------------- tags

type Any = any;
const chars: Record<string, Any> = {};
const exports: Record<string, number> = {};
/** Clips with a sound of their own that runs along with the pictures. It has no name in the movie, so these are ours, see tools/names/clips.ts. */
const FILMS: Record<number, string> = {7317: "film_logos", 7563: "film_intro", 7678: "film_epilogue"};
[7706, 7712, 7717, 7720, 7727, 7738, 7741, 7745, 7749, 7758, 7777, 7790].forEach((id, i) => FILMS[id] = `film_ending_${i + 1}`);
const actions = {frames: {} as Record<string, Record<number, string[]>>, buttons: {} as Record<string, {cond: Any; code: string}[]>};
const stage = {width: 0, height: 0, fps: 30, background: [255, 255, 255, 255]};
const morphRatios = new Map<number, Set<number>>();
const morphTags = new Map<number, Node>();

const bounds = (n: Node) => [num(n, "Xmin"), num(n, "Ymin"), num(n, "Xmax"), num(n, "Ymax")];

function cxform(n: Node | undefined): number[] | undefined {
    if (!n) return undefined;
    const m = bool(n, "hasMultTerms"), a = bool(n, "hasAddTerms");
    if (!m && !a) return undefined;
    const c = ["red", "green", "blue", "alpha"];
    return [...c.map(k => m ? num(n, k + "MultTerm", 256) / 256 : 1), ...c.map(k => a ? num(n, k + "AddTerm") : 0)];
}

function filters(n: Node | undefined): Any[] | undefined {
    if (!n) return undefined;
    return n.c.map(f => {
        if (f.type === "BLURFILTER") return {k: "blur", x: num(f, "blurX"), y: num(f, "blurY"), q: num(f, "passes")};
        if (f.type === "GLOWFILTER")
            return {
                k: "glow", x: num(f, "blurX"), y: num(f, "blurY"), q: num(f, "passes"), s: num(f, "strength"), c: color(child(f, "glowColor")),
                inner: bool(f, "innerGlow"), knockout: bool(f, "knockout"), source: bool(f, "compositeSource"),
            };
        throw new Error("Unsupported filter " + f.type);
    });
}

/** Collects the tags of one timeline (root or sprite) into per-frame command lists. */
class Timeline {
    frames: Any[][] = [];
    labels: Record<string, number> = {};
    cur: Any[] = [];
    stream: Buffer[] = [];
    streamStart = 0;
    readonly id: number;

    constructor(id: number) {
        this.id = id;
    }

    tag(t: Node): boolean {
        const frame = this.frames.length + 1;
        switch (t.type) {
            case "ShowFrameTag":
                this.frames.push(this.cur);
                this.cur = [];
                return true;
            case "PlaceObject2Tag":
            case "PlaceObject3Tag": {
                const p: Any = {d: num(t, "depth")};
                if (bool(t, "placeFlagMove")) p.v = 1;
                if (bool(t, "placeFlagHasCharacter")) p.c = num(t, "characterId");
                if (bool(t, "placeFlagHasMatrix")) p.m = matrix(child(t, "matrix"));
                if (bool(t, "placeFlagHasColorTransform")) p.x = cxform(child(t, "colorTransform")) ?? [1, 1, 1, 1, 0, 0, 0, 0];
                if (bool(t, "placeFlagHasRatio")) p.r = num(t, "ratio");
                if (bool(t, "placeFlagHasName")) p.n = t.a.name;
                if (bool(t, "placeFlagHasClipDepth")) throw new Error("Clip depth is not supported");
                if (bool(t, "placeFlagHasClipActions")) throw new Error("Clip actions are not supported");
                if (t.type === "PlaceObject3Tag") {
                    if (bool(t, "placeFlagHasFilterList")) p.f = filters(child(t, "surfaceFilterList"));
                    if (bool(t, "placeFlagHasCacheAsBitmap")) p.b = 1;
                }
                this.cur.push(p);
                return true;
            }
            case "RemoveObject2Tag":
                this.cur.push({k: "-", d: num(t, "depth")});
                return true;
            case "FrameLabelTag":
                this.labels[t.a.name] ??= frame;
                return true;
            case "DoActionTag":
                ((actions.frames[this.id] ??= {})[frame] ??= []).push(t.a.actionBytes);
                return true;
            case "StartSoundTag": {
                const i = child(t, "soundInfo")!;
                const env = child(i, "envelopeRecords")?.c.map(e => [num(e, "pos44"), num(e, "leftLevel"), num(e, "rightLevel")]);
                const s: Any = {k: "s", s: num(t, "soundId")};
                if (env?.length) s.e = env;
                if (bool(i, "syncStop")) s.stop = 1;
                this.cur.push(s);
                return true;
            }
            case "SoundStreamHeadTag":
            case "SoundStreamHead2Tag":
                return true;
            case "SoundStreamBlockTag": {
                if (!this.stream.length) this.streamStart = frame;
                this.stream.push(Buffer.from(t.a.streamSoundData, "hex").subarray(4)); // sample count, seek samples
                return true;
            }
        }
        return false;
    }

    finish(): Any {
        const d: Any = {t: "sprite", n: this.frames.length, f: this.frames};
        if (Object.keys(this.labels).length) d.l = this.labels;
        if (this.stream.length) {
            const file = `${FILMS[this.id] ?? `stream_${this.id}`}.mp3`;
            writeFileSync(`${out}sounds/${file}`, Buffer.concat(this.stream));
            d.stream = {file, start: this.streamStart};
        }
        return d;
    }
}

const rootTimeline = new Timeline(0);
const fontInfo = new Map<number, Any>();

function onTag(t: Node): void {
    if (rootTimeline.tag(t)) return;
    switch (t.type) {
        case "DefineShapeTag":
        case "DefineShape2Tag":
        case "DefineShape3Tag":
        case "DefineShape4Tag": {
            const id = num(t, "shapeId");
            chars[id] = {t: "shape", b: bounds(child(t, "shapeBounds")!)};
            mesh(String(id), parseLayers(child(t, "shapes")!));
            break;
        }
        case "DefineMorphShapeTag":
            morphTags.set(num(t, "characterId"), t);
            break;
        case "DefineSpriteTag": {
            const tl = new Timeline(num(t, "spriteId"));
            for (const s of child(t, "subTags")!.c)
                if (!tl.tag(s)) throw new Error("Unsupported tag in sprite: " + s.type);
            for (const f of tl.frames)
                for (const p of f) if (p.c !== undefined && morphTags.has(p.c)) {
                    if (!morphRatios.has(p.c)) morphRatios.set(p.c, new Set());
                    morphRatios.get(p.c)!.add(p.r ?? 0);
                }
            // ratio changes on "move" records
            const at = new Map<number, number>();
            for (const f of tl.frames) for (const p of f) {
                if (p.k === "-") at.delete(p.d);
                else if (p.k) continue;
                else {
                    if (p.c !== undefined) at.set(p.d, p.c);
                    const c = at.get(p.d)!;
                    if (morphTags.has(c) && p.r !== undefined) morphRatios.get(c)!.add(p.r);
                }
            }
            chars[tl.id] = tl.finish();
            break;
        }
        case "DefineButton2Tag": {
            const id = num(t, "buttonId");
            chars[id] = {
                t: "button", menu: bool(t, "trackAsMenu") ? 1 : undefined,
                r: child(t, "characters")!.c.filter(r => r.type === "BUTTONRECORD").map(r => ({
                    s: (bool(r, "buttonStateUp") ? 1 : 0) | (bool(r, "buttonStateOver") ? 2 : 0) | (bool(r, "buttonStateDown") ? 4 : 0) | (bool(r, "buttonStateHitTest") ? 8 : 0),
                    c: num(r, "characterId"), d: num(r, "placeDepth"), m: matrix(child(r, "placeMatrix")), x: cxform(child(r, "colorTransform")),
                })),
            };
            const a = child(t, "actions")?.c ?? [];
            if (a.length) actions.buttons[id] = a.map(c => ({
                cond: {
                    key: num(c, "condKeyPress"),
                    on: Object.keys(c.a).filter(k => /^cond(?!KeyPress)/.test(k) && c.a[k] === "true").map(k => k.slice(4)),
                },
                code: c.a.actionBytes,
            }));
            break;
        }
        case "DefineTextTag":
        case "DefineText2Tag": {
            const runs: Any[] = [];
            let font = 0, h = 0, x = 0, y = 0, c = [0, 0, 0, 255];
            for (const r of child(t, "textRecords")!.c) {
                if (bool(r, "styleFlagsHasFont")) {
                    font = num(r, "fontId");
                    h = num(r, "textHeight");
                }
                if (bool(r, "styleFlagsHasColor")) c = color(child(r, "textColor") ?? child(r, "textColorA"));
                if (bool(r, "styleFlagsHasXOffset")) x = num(r, "xOffset");
                if (bool(r, "styleFlagsHasYOffset")) y = num(r, "yOffset");
                const g: number[] = [];
                const x0 = x;
                for (const e of child(r, "glyphEntries")!.c) {
                    g.push(num(e, "glyphIndex"), num(e, "glyphAdvance"));
                    x += num(e, "glyphAdvance");
                }
                runs.push({font, h, x: x0, y, c, g});
            }
            chars[num(t, "characterID")] = {t: "text", b: bounds(child(t, "textBounds")!), m: matrix(child(t, "textMatrix")), runs};
            break;
        }
        case "DefineEditTextTag": {
            const html = bool(t, "html");
            const init = t.a.initialText ?? "";
            const attr = (k: string) => new RegExp(k + "=\"([^\"]*)\"").exec(init)?.[1];
            const plain = html ? init.replace(/<\/p>(?=.)|<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&") : init;
            const htmlColor = html && attr("color");
            chars[num(t, "characterID")] = {
                t: "edit", b: bounds(child(t, "bounds")!), font: num(t, "fontId"),
                h: html && attr("size") ? Number(attr("size")) * 20 : num(t, "fontHeight"),
                c: htmlColor ? [parseInt(htmlColor.slice(1, 3), 16), parseInt(htmlColor.slice(3, 5), 16), parseInt(htmlColor.slice(5, 7), 16), 255] : color(child(t, "textColor")),
                align: num(t, "align"), leading: num(t, "leading"), left: num(t, "leftMargin"), right: num(t, "rightMargin"), indent: num(t, "indent"),
                multiline: bool(t, "multiline"), wrap: bool(t, "wordWrap"), html, variable: t.a.variableName || undefined, text: plain,
            };
            break;
        }
        case "DefineFont3Tag": {
            const id = num(t, "fontID");
            const codes = (child(t, "codeTable")?.c ?? []).map(c => Number(c.text));
            const adv = (child(t, "fontAdvanceTable")?.c ?? []).map(c => Number(c.text));
            fontInfo.set(id, {
                t: "font", name: t.a.fontName, ascent: num(t, "fontAscent"), descent: num(t, "fontDescent"), leading: num(t, "fontLeading"), codes, adv,
                kern: child(t, "fontKerningTable")?.c.map(k => [num(k, "fontKerningCode1"), num(k, "fontKerningCode2"), num(k, "fontKerningAdjustment")]),
            });
            chars[id] = fontInfo.get(id);
            child(t, "glyphShapeTable")!.c.forEach((g, i) => {
                if (child(g, "shapeRecords")!.c.length < 2) return;
                mesh(`f${id}_${i}`, parseLayers(g, {fills: [{k: "solid", c: [255, 255, 255, 255]}], lines: []}), 20);
            });
            break;
        }
        case "DefineBitsLossless2Tag":
        case "DefineBitsTag": {
            const id = num(t, "characterID");
            chars[id] = {t: "image"};
            break;
        }
        case "DefineSoundTag": {
            const id = num(t, "soundId");
            const fmt = num(t, "soundFormat"), data = Buffer.from(t.a.soundData, "hex");
            if (fmt !== 2) throw new Error("Unexpected sound format " + fmt);
            const file = `${id}.mp3`;
            writeFileSync(`${out}sounds/${file}`, data.subarray(2));
            chars[id] = {t: "sound", file, rate: [5512.5, 11025, 22050, 44100][num(t, "soundRate")], samples: num(t, "soundSampleCount"), seek: data.readInt16LE(0)};
            break;
        }
        case "ExportAssetsTag": {
            const ids = child(t, "tags")!.c, names = child(t, "names")!.c;
            ids.forEach((n, i) => exports[names[i].text] = Number(n.text));
            break;
        }
        case "SetBackgroundColorTag":
            stage.background = color(child(t, "backgroundColor"));
            break;
        case "FileAttributesTag":
        case "JPEGTablesTag":
        case "CSMSettingsTag":
        case "DefineFontNameTag":
        case "DefineFontAlignZonesTag":
            break;
        default:
            throw new Error("Unsupported tag " + t.type);
    }
}

// ---------------------------------------------------------------- run

let gotRect = false;
await readSwfXml(src, n => {
    if (n.tag === "swf") stage.fps = num(n, "frameRate");
    if (n.tag === "displayRect" && !gotRect) {
        gotRect = true;
        stage.width = (num(n, "Xmax") - num(n, "Xmin")) / 20;
        stage.height = (num(n, "Ymax") - num(n, "Ymin")) / 20;
    }
}, onTag);
log(`parsed, ${Object.keys(chars).length} characters`);

for (const [id, t] of morphTags) {
    const ratios = [...morphRatios.get(id) ?? [0]].sort((a, b) => a - b);
    chars[id] = {t: "morph", b: bounds(child(t, "startBounds")!), ratios};
    for (const r of ratios) mesh(`m${id}_${r}`, morphLayers(t, r));
}

if (pending) await new Promise<void>(r => allDone = r);
workers.forEach(w => w.terminate());
log(`tessellated ${meshes.size} meshes`);

let nv = 0, ni = 0, at = 0;
const packed: Uint8Array[] = [];
const index: Record<string, Any> = {};
for (const [key, m] of meshes) {
    let max = 1;
    for (const p of m.parts) for (const c of p.pts) max = Math.max(max, Math.abs(c));
    const scale = max / 32767;
    index[key] = {
        s: scale,
        p: m.parts.map(p => {
            const bytes = packPart(p.pts.map(c => Math.round(c / scale)), p.col, p.idx), part = [p.paint, p.pts.length / 2, p.idx.length, at];
            packed.push(bytes);
            nv += part[1];
            ni += part[2];
            at += bytes.length;
            return part;
        }),
        ...(m.paints.length ? {f: m.paints as Paint[]} : {}),
    };
}
writeFileSync(out + "meshes.bin", Buffer.concat(packed));
writeFileSync(out + "meshes.json", JSON.stringify(index));

for (const f of readdirSync(root + "extracted/media/images")) {
    const id = Number(/^\d+/.exec(f)![0]);
    if (!chars[id]) throw new Error("Unknown image " + f);
    chars[id].file = f;
    copyFileSync(`${root}extracted/media/images/${f}`, `${out}images/${f}`);
}
for (const [id, c] of Object.entries(chars)) if (c.t === "image" && !c.file) console.warn("No image file for", id);

// the sounds get the names that the scripts use, without spaces because not every server finds such files. Many of these names end in .wav, but
// every sound of the movie is an MP3
for (const [name, id] of Object.entries(exports)) {
    const c = chars[id];
    if (c?.t !== "sound") continue;
    const file = name.replace(/\.(mp3|wav)$/, "").replaceAll(" ", "_") + ".mp3";
    if (existsSync(`${out}sounds/${file}`)) throw new Error("Two sounds with the name " + file);
    renameSync(`${out}sounds/${c.file}`, `${out}sounds/${file}`);
    c.file = file;
}

writeFileSync(out + "library.json", JSON.stringify({stage, chars, exports, root: rootTimeline.finish()}));
writeFileSync(root + "extracted/actions.json", JSON.stringify(actions));
log(`done: ${nv} vertices, ${ni / 3} triangles, root frames ${rootTimeline.frames.length}`);
