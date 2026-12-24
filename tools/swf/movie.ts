// Reads one release of the game: characters, timelines, bytecode, sounds. The numbers of the characters are those of the Eternal Edition.
import type {Node} from "./xml.ts";
import {bool, child, num, readSwfXml} from "./xml.ts";
import type {Layer} from "./shape.ts";
import {color, matrix, morphLayers, parseLayers} from "./shape.ts";
import {numbersOf} from "./numbers.ts";

type Any = any;

export interface Movie {
    stage: {width: number; height: number; fps: number; background: number[]};
    chars: Record<string, Any>;
    exports: Record<string, number>;
    root: Any;
    actions: {frames: Record<string, Record<number, string[]>>; buttons: Record<string, {cond: Any; code: string}[]>};
    /** The drawings, `f1_2` is a glyph and `m1_2` a state of a morph. */
    drawings: Map<string, {layers: Layer[]; tol?: number}>;
    /** The MP3 files. Sounds have the number of their character, films the name of the file. */
    sounds: Map<string, Buffer>;
    /** Turns a number of this release into ours. */
    numbers: (id: number) => number;
}

/** Clips with a sound of their own that runs along with the pictures. It has no name in the movie, so these are ours, see tools/names/clips.ts. */
const FILMS: Record<number, string> = {7317: "film_logos", 7563: "film_intro", 7678: "film_epilogue"};
[7706, 7712, 7717, 7720, 7727, 7738, 7741, 7745, 7749, 7758, 7777, 7790].forEach((id, i) => FILMS[id] = `film_ending_${i + 1}`);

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
    readonly movie: Movie;

    constructor(id: number, movie: Movie) {
        this.id = id;
        this.movie = movie;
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
                ((this.movie.actions.frames[this.id] ??= {})[frame] ??= []).push(t.a.actionBytes);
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
            this.movie.sounds.set(file, Buffer.concat(this.stream));
            d.stream = {file, start: this.streamStart};
        }
        return d;
    }
}

export async function readMovie(xml: string, version: string): Promise<Movie> {
    const numbers = numbersOf(version);
    const movie: Movie = {
        stage: {width: 0, height: 0, fps: 30, background: [255, 255, 255, 255]}, chars: {}, exports: {}, root: undefined, actions: {frames: {}, buttons: {}},
        drawings: new Map(), sounds: new Map(), numbers,
    };
    const {stage, chars, exports, actions, drawings, sounds} = movie;
    const morphRatios = new Map<number, Set<number>>();
    const morphTags = new Map<number, Node>();
    const rootTimeline = new Timeline(0, movie);

    function onTag(t: Node): void {
        if (rootTimeline.tag(t)) return;
        switch (t.type) {
            case "DefineShapeTag":
            case "DefineShape2Tag":
            case "DefineShape3Tag":
            case "DefineShape4Tag": {
                const id = num(t, "shapeId");
                chars[id] = {t: "shape", b: bounds(child(t, "shapeBounds")!)};
                drawings.set(String(id), {layers: parseLayers(child(t, "shapes")!)});
                break;
            }
            case "DefineMorphShapeTag":
                morphTags.set(num(t, "characterId"), t);
                break;
            case "DefineSpriteTag": {
                const tl = new Timeline(num(t, "spriteId"), movie);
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
                chars[id] = {
                    t: "font", name: t.a.fontName, ascent: num(t, "fontAscent"), descent: num(t, "fontDescent"), leading: num(t, "fontLeading"), codes, adv,
                    kern: child(t, "fontKerningTable")?.c.map(k => [num(k, "fontKerningCode1"), num(k, "fontKerningCode2"), num(k, "fontKerningAdjustment")]),
                };
                child(t, "glyphShapeTable")!.c.forEach((g, i) => {
                    if (child(g, "shapeRecords")!.c.length < 2) return;
                    drawings.set(`f${id}_${i}`, {layers: parseLayers(g, {fills: [{k: "solid", c: [255, 255, 255, 255]}], lines: []}), tol: 20});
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
                sounds.set(String(id), data.subarray(2));
                chars[id] = {t: "sound", rate: [5512.5, 11025, 22050, 44100][num(t, "soundRate")], samples: num(t, "soundSampleCount"), seek: data.readInt16LE(0)};
                break;
            }
            case "ExportAssetsTag": {
                const ids = child(t, "tags")!.c, names = child(t, "names")!.c;
                ids.forEach((n, i) => exports[names[i].text] = numbers(Number(n.text)));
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

    let gotRect = false;
    await readSwfXml(xml, n => {
        if (n.tag === "swf") stage.fps = num(n, "frameRate");
        if (n.tag === "displayRect" && !gotRect) {
            gotRect = true;
            stage.width = (num(n, "Xmax") - num(n, "Xmin")) / 20;
            stage.height = (num(n, "Ymax") - num(n, "Ymin")) / 20;
        }
    }, onTag, numbers);

    for (const [id, t] of morphTags) {
        const ratios = [...morphRatios.get(id) ?? [0]].sort((a, b) => a - b);
        chars[id] = {t: "morph", b: bounds(child(t, "startBounds")!), ratios};
        for (const r of ratios) drawings.set(`m${id}_${r}`, {layers: morphLayers(t, r)});
    }
    movie.root = rootTimeline.finish();
    return movie;
}
