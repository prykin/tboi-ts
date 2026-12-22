// The display list and timelines, with the execution order of AVM1 movies.
import type {BitmapData} from "./bitmap";
import type {Box, Cx, Mat} from "./geom";
import {addBox, emptyBox, IDENTITY_CX, invert, mul} from "./geom";
import type {ButtonDef, Cmd, Def, EditDef, Filter, MorphDef, Placement, ShapeDef, SpriteDef, TextDef} from "./library";
import {assets, hitMesh, IDENTITY} from "./library";
import {DisplayObject, kill, MovieClip} from "./movieclip";
import type {ButtonScript, Clip, FrameScripts} from "./scripts";
import {playStream, startTimelineSound, stopStream} from "./sound";
import {TextLayout} from "./text";
import {toText} from "./avm1";

/** Timeline depths live below 0, depths used by scripts start at 0. */
export const DEPTH_BIAS = 16384;

export const scripts = {
    clips: new Map<number, FrameScripts>(),
    buttons: new Map<number, ButtonScript[]>(),
};

// ---------------------------------------------------------------- action queue

type Action = {clip: ClipNode; run: ($: Clip) => void};
const queue: Action[] = [];
const reported = new Set<string>();

export function reportError(e: unknown, where: string): void {
    const key = where + String((e as Error)?.stack ?? e);
    if (reported.has(key)) return;
    reported.add(key);
    console.error(`[${where}]`, e);
}

export function queueAction(clip: ClipNode, run: ($: Clip) => void): void {
    queue.push({clip, run});
}

export function runActions(): void {
    for (let a = queue.shift(); a; a = queue.shift()) {
        if (a.clip.removed) continue;
        try {
            a.run(a.clip.object as Clip);
        } catch (e) {
            reportError(e, a.clip.path());
        }
    }
}

const callEnterFrame = ($: Clip) => {
    const f = $.onEnterFrame;
    if (typeof f === "function") f.call($);
};

// ---------------------------------------------------------------- nodes

let instances = 0;

/**
 * The movie runs at 30 frames per second, the screen shows more pictures than that. Between two frames of the movie every object moves
 * from the place where the last picture had it to its place in the current frame. Only the renderer sees this, for scripts, bounds and
 * hit tests an object is always where the movie has put it.
 */
export const tween = {
    /** On while a picture is drawn. */
    on: false,
    /** Progress from the previous frame of the movie (0) to the current one (1). */
    k: 1,
};

/** Larger moves in one frame are jumps, in twips. The children of `_root` are whole rooms that slide over the screen. */
const JUMP = 80 * 20, ROOM_JUMP = 200 * 20;

/** Blends one axis of two matrices, keeping its length while it turns; undefined if it flips, turns or grows too much for a movement. */
function mixAxis(x0: number, y0: number, x1: number, y1: number, k: number): [number, number] | undefined {
    if (x0 === x1 && y0 === y1) return [x1, y1];
    const l0 = Math.hypot(x0, y0), l1 = Math.hypot(x1, y1);
    if (!(l0 < 2.5 * l1 && l1 < 2.5 * l0) || x0 * x1 + y0 * y1 < 0.25 * l0 * l1) return undefined;
    const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k, f = (l0 + (l1 - l0) * k) / Math.hypot(x, y);
    return [x * f, y * f];
}

function mixMatrix(a: Mat, b: Mat, k: number, jump: number): Mat {
    if (Math.abs(b[4] - a[4]) > jump || Math.abs(b[5] - a[5]) > jump) return b;
    const x = mixAxis(a[0], a[1], b[0], b[1], k), y = x && mixAxis(a[2], a[3], b[2], b[3], k), e = a[4] + (b[4] - a[4]) * k, f = a[5] + (b[5] - a[5]) * k;
    return y ? [x[0], x[1], y[0], y[1], e, f] : [b[0], b[1], b[2], b[3], e, f];
}

/** Fades are blended, flashes and blinking stay as sharp as they are. */
function mixColor(a: Cx, b: Cx, k: number): Cx {
    for (let i = 0; i < 8; i++) if (Math.abs(b[i] - a[i]) > 0.25) return b;
    return a.map((v, i) => v + (b[i] - v) * k);
}

export abstract class Node {
    parent: Container | null = null;
    depth = 0;
    readonly id: number;
    name = "";
    ratio = 0;
    m: Mat = IDENTITY;
    cx: Cx = IDENTITY_CX;
    visible = true;
    filters: Filter[] | undefined;
    /** Once a script moved the object, the timeline does not touch it any more. */
    scripted = false;
    placedByScript = false;
    removed = false;
    cacheAsBitmap = false;
    /** Script side of the object. */
    object: DisplayObject | undefined;
    private decomposed: {r: number; skew: number; sx: number; sy: number} | undefined;
    /** What the picture showed when the current frame of the movie began, undefined if the object was not there or has jumped. */
    private from: {m: Mat; cx: Cx; scripted: boolean} | undefined;
    /** Where the picture moves during the current frame when that is not `m`. */
    lead: Mat | undefined;

    protected constructor(id: number) {
        this.id = id;
    }

    /** Bounds of the content in own coordinates, twips. */
    abstract addBounds(out: Box, m: Mat): void;
    abstract hit(x: number, y: number): boolean;

    /** Matrix for the picture. */
    shownMatrix(): Mat {
        if (!tween.on) return this.m;
        const to = this.lead ?? this.m, {from} = this;
        return !from || from.m === to || tween.k >= 1 ? to : mixMatrix(from.m, to, tween.k, this.parent?.parent ? JUMP : ROOM_JUMP);
    }

    shownColor(): Cx {
        const {from, cx} = this;
        return !tween.on || !from || from.cx === cx || tween.k >= 1 ? cx : mixColor(from.cx, cx, tween.k);
    }

    /** Called with `tween.on` before the movie goes to its next frame. */
    remember(): void {
        this.from = this.visible ? {m: this.shownMatrix(), cx: this.shownColor(), scripted: this.scripted} : undefined;
        this.lead = undefined;
    }

    /**
     * Called when the frame of the movie is over. An object that is new, has jumped or was put to its place by a script for the first time
     * does not move there, and neither do its parts: a tear is made in the corner of the room and gets its place and height one frame later.
     */
    settle(): void {
        const {from, m} = this, limit = this.parent?.parent ? JUMP : ROOM_JUMP;
        if (!from || from.scripted !== this.scripted || Math.abs(m[4] - from.m[4]) > limit || Math.abs(m[5] - from.m[5]) > limit) this.cut();
    }

    /** Whether the picture shows a way to the current place. */
    get moving(): boolean {
        return this.from !== undefined;
    }

    /** The picture must not blend this change, for example because the shape has changed too. */
    cut(): void {
        this.from = undefined;
    }

    setMatrix(m: Mat): void {
        this.m = m;
        this.decomposed = undefined;
    }

    /** Rotation and scale are remembered separately: they can not be restored from a degenerate matrix. */
    get transform() {
        if (!this.decomposed) {
            const [a, b, c, d] = this.m;
            const rx = Math.atan2(b, a), ry = Math.atan2(-c, d);
            this.decomposed = {r: rx, skew: ry - rx, sx: Math.hypot(a, b), sy: Math.hypot(c, d)};
        }
        return this.decomposed;
    }

    private compose(): void {
        const t = this.decomposed!, m = this.m;
        this.m = [Math.cos(t.r) * t.sx, Math.sin(t.r) * t.sx, -Math.sin(t.r + t.skew) * t.sy, Math.cos(t.r + t.skew) * t.sy, m[4], m[5]];
        this.scripted = true;
    }

    setRotation(r: number): void {
        this.transform.r = r;
        this.compose();
    }

    setScaleX(s: number): void {
        this.transform.sx = s;
        this.compose();
    }

    setScaleY(s: number): void {
        this.transform.sy = s;
        this.compose();
    }

    setPosition(x: number, y: number): void {
        this.m = [this.m[0], this.m[1], this.m[2], this.m[3], x, y];
        this.scripted = true;
    }

    setAlpha(a: number): void {
        const c = this.cx.slice();
        c[3] = Math.trunc(a * 256) / 256;
        this.cx = c;
        this.scripted = true;
    }

    /** Applies the fields of a PlaceObject tag. */
    place(p: {m?: number[]; x?: number[]; r?: number; f?: Filter[]; b?: number}): void {
        if (this.scripted) return;
        if (p.m) this.setMatrix(p.m);
        if (p.x) this.cx = p.x;
        if (p.r !== undefined) this.ratio = p.r;
        if (p.f) this.filters = p.f.length ? p.f : undefined;
        if (p.b !== undefined) this.cacheAsBitmap = !!p.b;
    }

    bounds(m: Mat = IDENTITY): Box {
        const b = emptyBox();
        this.addBounds(b, m);
        return b;
    }

    /** Matrix from own coordinates to the stage. */
    global(): Mat {
        let m = this.m;
        for (let p = this.parent; p; p = p.parent) m = mul(p.m, m);
        return m;
    }

    path(): string {
        if (!this.parent) return "_level0";
        return this.parent.path() + "." + this.name;
    }

    /** Called when the object leaves the display list. */
    destroy(): void {
        this.removed = true;
        if (this.object) kill(this.object);
        this.parent = null;
    }
}

export class ShapeNode extends Node {
    charId: number;

    constructor(id: number) {
        super(id);
        this.charId = id;
    }

    get def(): ShapeDef {
        return assets.library.chars[this.charId] as ShapeDef;
    }

    get meshKey(): string {
        return String(this.charId);
    }

    addBounds(out: Box, m: Mat): void {
        addBox(out, m, this.def.b);
    }

    hit(x: number, y: number): boolean {
        const b = this.def.b;
        return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && hitMesh(assets.meshes[this.meshKey], x, y);
    }
}

export class MorphNode extends ShapeNode {
    override get meshKey(): string {
        const r = (this.def as unknown as MorphDef).ratios;
        let best = r[0];
        for (const x of r) if (Math.abs(x - this.ratio) < Math.abs(best - this.ratio)) best = x;
        return `m${this.charId}_${best}`;
    }
}

export class TextNode extends Node {
    charId: number;

    constructor(id: number) {
        super(id);
        this.charId = id;
    }

    get def(): TextDef {
        return assets.library.chars[this.charId] as TextDef;
    }

    addBounds(out: Box, m: Mat): void {
        addBox(out, m, this.def.b);
    }

    hit(x: number, y: number): boolean {
        const b = this.def.b;
        return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
    }
}

export class EditNode extends Node {
    readonly def: EditDef;
    readonly layout: TextLayout;
    private bound = false;

    constructor(id: number, def: EditDef) {
        super(id);
        this.def = def;
        this.layout = new TextLayout(def);
        this.layout.set(def.text);
        this.object = new DisplayObject(this);
    }

    /** The field shows a variable of the clip it is placed in. */
    sync(): void {
        const name = this.def.variable, owner = this.parent?.object as any;
        if (!name || !owner) return;
        const v = owner[name];
        if (v === undefined && !this.bound) {
            owner[name] = this.layout.text;
        } else {
            this.layout.set(v === undefined ? "" : toText(v));
        }
        this.bound = true;
    }

    addBounds(out: Box, m: Mat): void {
        addBox(out, m, this.def.b);
    }

    hit(x: number, y: number): boolean {
        const b = this.def.b;
        return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
    }
}

/** A BitmapData shown with attachBitmap. */
export class BitmapNode extends Node {
    readonly bitmap: BitmapData;

    constructor(bitmap: BitmapData) {
        super(0);
        this.bitmap = bitmap;
    }

    addBounds(out: Box, m: Mat): void {
        addBox(out, m, [0, 0, this.bitmap.width * 20, this.bitmap.height * 20]);
    }

    hit(x: number, y: number): boolean {
        return x >= 0 && y >= 0 && x < this.bitmap.width * 20 && y < this.bitmap.height * 20;
    }
}

export abstract class Container extends Node {
    /** Sorted by depth. */
    readonly children: Node[] = [];

    private position(depth: number): number {
        let lo = 0, hi = this.children.length;
        while (lo < hi) {
            const mid = lo + hi >> 1;
            if (this.children[mid].depth < depth) lo = mid + 1; else hi = mid;
        }
        return lo;
    }

    at(depth: number): Node | undefined {
        const c = this.children[this.position(depth)];
        return c?.depth === depth ? c : undefined;
    }

    insert(n: Node, depth: number): void {
        const old = this.at(depth);
        if (old) this.remove(old);
        n.depth = depth;
        n.parent = this;
        this.children.splice(this.position(depth), 0, n);
    }

    remove(n: Node): void {
        const i = this.children.indexOf(n);
        if (i < 0) return;
        this.children.splice(i, 1);
        this.unbind(n);
        n.destroy();
    }

    swap(n: Node, depth: number): void {
        if (n.depth === depth) return;
        const other = this.at(depth), from = n.depth;
        n.depth = depth;
        if (other) other.depth = from;
        this.children.sort((a, b) => a.depth - b.depth);
    }

    bind(_n: Node): void {}
    unbind(_n: Node): void {}

    addBounds(out: Box, m: Mat): void {
        for (const c of this.children) c.addBounds(out, mul(m, c.shownMatrix()));
    }

    override remember(): void {
        super.remember();
        for (const c of this.children) c.remember();
    }

    override settle(): void {
        super.settle();
        if (this.moving) for (const c of this.children) c.settle();
        else this.cut();
    }

    override cut(): void {
        super.cut();
        for (const c of this.children) c.cut();
    }

    hit(x: number, y: number): boolean {
        for (let i = this.children.length - 1; i >= 0; i--) {
            const c = this.children[i], inv = c.visible ? invert(c.m) : undefined;
            if (inv && c.hit(inv[0] * x + inv[2] * y + inv[4], inv[1] * x + inv[3] * y + inv[5])) return true;
        }
        return false;
    }

    override destroy(): void {
        for (const c of this.children) c.destroy();
        super.destroy();
        // scripts may keep references to removed clips, these must not hold the whole subtree
        this.children.length = 0;
    }
}

// ---------------------------------------------------------------- movie clips

const EMPTY: SpriteDef = {t: "sprite", n: 1, f: [[]]};
/** Every clip that has to run, in the order of creation. */
let running: ClipNode[] = [];

const place = (c: Cmd): c is Extract<Cmd, {k?: undefined}> => c.k === undefined;

function snapshot(def: SpriteDef, frame: number): Map<number, Placement> {
    const cache = def.snapshots ??= new Map();
    let s = cache.get(frame);
    if (s) return s;
    s = new Map();
    let index = 0;
    for (let f = 1; f <= frame; f++) for (const c of def.f[f - 1]) {
        if (c.k === "-") s.delete(c.d);
        else if (place(c)) {
            index++;
            const old = s.get(c.d);
            if (c.v && old) {
                const n: Placement = {...old};
                if (c.c !== undefined) n.c = c.c;
                if (c.m) n.m = c.m;
                if (c.x) n.x = c.x;
                if (c.r !== undefined) n.r = c.r;
                if (c.f) n.f = c.f;
                if (c.b !== undefined) n.b = c.b;
                s.set(c.d, n);
            } else if (c.c !== undefined) {
                s.set(c.d, {c: c.c, m: c.m ?? IDENTITY, x: c.x, r: c.r ?? 0, n: c.n, f: c.f, b: c.b, frame: f, index});
            }
        }
    }
    cache.set(frame, s);
    return s;
}

export class ClipNode extends Container {
    readonly def: SpriteDef;
    frame = 0;
    playing = true;
    private started = false;
    private readonly bound = new Map<string, Node>();
    declare object: MovieClip;

    constructor(id: number, def: SpriteDef = EMPTY) {
        super(id);
        this.def = def;
        this.object = new MovieClip(this);
    }

    // ------------------------------------------------ children as variables

    /** Named children are readable as variables of the clip unless a script variable hides them. */
    override bind(n: Node): void {
        if (!n.object || !n.name) return;
        const o = this.object as any, prev = this.bound.get(n.name);
        if (prev ? prev.depth < n.depth : Object.prototype.hasOwnProperty.call(o, n.name)) return;
        if (!prev || o[n.name] === prev.object) o[n.name] = n.object;
        this.bound.set(n.name, n);
    }

    override unbind(n: Node): void {
        if (this.bound.get(n.name) !== n) return;
        this.bound.delete(n.name);
        const o = this.object as any;
        if (o[n.name] !== n.object) return;
        delete o[n.name];
        const next = this.children.find(c => c.name === n.name && c.object);
        if (next) this.bind(next);
    }

    // ------------------------------------------------ creation

    /** Puts a new object on stage and runs its first frame, like the player does for every PlaceObject. */
    add(n: Node, depth: number, name: string, init?: (n: Node) => void): void {
        this.insert(n, depth);
        init?.(n);
        n.name = name || "instance" + ++instances;
        if (name) this.bind(n);
        if (n instanceof ClipNode) {
            running.push(n);
            n.runFrame();
        } else if (n instanceof ButtonNode) n.setState(1);
        else if (n instanceof EditNode) n.sync();
    }

    private instantiate(c: number, depth: number, p: {m?: number[]; x?: number[]; r?: number; n?: string; f?: Filter[]; b?: number}): void {
        const n = createNode(c);
        if (n) this.add(n, depth, p.n ?? "", x => x.place(p));
    }

    // ------------------------------------------------ playback

    runFrame(): void {
        if (!this.started) this.started = true;
        else queueAction(this, callEnterFrame);
        if (this.playing) this.advance();
    }

    private advance(): void {
        if (this.frame >= this.def.n) {
            if (this.def.n > 1) this.run(1);
            else this.playing = false;
            return;
        }
        this.frame++;
        this.frameTags(true);
    }

    /** Runs the tags of the current frame. */
    private frameTags(display: boolean, sounds = true): void {
        const {frame} = this;
        for (const c of this.def.f[frame - 1]) {
            if (c.k === "s") {
                if (sounds) startTimelineSound(c);
            } else if (display) {
                if (c.k === "-") {
                    const n = this.at(c.d - DEPTH_BIAS);
                    if (n) this.remove(n);
                } else this.placeTag(c);
            }
        }
        if (sounds && this.def.stream) playStream(this, this.def.stream, frame);
        const s = scripts.clips.get(this.id)?.[frame];
        if (s) queueAction(this, s);
    }

    private placeTag(c: Extract<Cmd, {k?: undefined}>): void {
        const depth = c.d - DEPTH_BIAS, old = this.at(depth);
        if (c.v && old) {
            if (c.c !== undefined && "charId" in old) {
                (old as ShapeNode).charId = c.c;
                old.cut();
            }
            old.place(c);
        } else if (c.c !== undefined && !old) this.instantiate(c.c, depth, c);
    }

    goto(frame: number, play: boolean): void {
        this.playing = play;
        if (!play) stopStream(this);
        frame = Math.max(1, frame);
        if (frame !== this.frame) this.run(frame);
    }

    private run(target: number): void {
        const before = this.frame, rewind = target <= before, frame = Math.min(target, this.def.n);
        stopStream(this);
        let todo: {depth: number; p: Placement; modify: boolean}[];
        if (rewind) {
            const s = snapshot(this.def, frame);
            for (const n of this.children.slice()) {
                if (n.depth >= 0) continue;
                const p = s.get(n.depth + DEPTH_BIAS);
                if (!p || n.placedByScript || p.c !== ((n as ShapeNode).charId ?? n.id) || p.r !== n.ratio) this.remove(n);
            }
            todo = [...s].map(([d, p]) => ({depth: d - DEPTH_BIAS, p, modify: false}));
        } else {
            const s = new Map<number, {p: any; modify: boolean}>();
            let index = 0;
            for (let f = before + 1; f <= frame; f++) for (const c of this.def.f[f - 1]) {
                if (c.k === "-") {
                    s.delete(c.d);
                    const n = this.at(c.d - DEPTH_BIAS);
                    if (n) this.remove(n);
                } else if (place(c)) {
                    index++;
                    const old = s.get(c.d);
                    if (c.v && old) {
                        for (const k of ["c", "m", "x", "r", "f", "b"] as const) if (c[k] !== undefined) old.p[k] = c[k];
                    } else s.set(c.d, {p: {c: c.c, m: c.m, x: c.x, r: c.r, n: c.n, f: c.f, b: c.b, frame: f, index}, modify: !!c.v});
                }
            }
            todo = [...s].map(([d, v]) => ({depth: d - DEPTH_BIAS, p: v.p, modify: v.modify}));
        }
        todo.sort((a, b) => a.p.index - b.p.index);
        const apply = ({depth, p}: {depth: number; p: Placement}) => {
            const old = this.at(depth);
            if (old) {
                if (p.c !== undefined && "charId" in old) (old as ShapeNode).charId = p.c;
                if (target !== before + 1 && !old.scripted) old.cut();
                old.place(rewind ? {m: p.m, x: p.x ?? IDENTITY_CX, r: p.r, f: p.f ?? [], b: p.b ?? 0} : p);
            } else if (p.c !== undefined) this.instantiate(p.c, depth, p);
        };
        this.frame = frame;
        for (const t of todo) if (t.p.frame < target) apply(t);
        // a jump behind the last frame shows it without running its actions
        if (frame === target) this.frameTags(false, target !== before);
        for (const t of todo) if (t.p.frame >= target) apply(t);
    }

    override destroy(): void {
        stopStream(this);
        super.destroy();
    }
}

// ---------------------------------------------------------------- buttons

export const UP = 1, OVER = 2, DOWN = 4, HIT = 8;

export class ButtonNode extends Container {
    readonly def: ButtonDef;
    state = 0;

    constructor(id: number, def: ButtonDef) {
        super(id);
        this.def = def;
        this.object = new DisplayObject(this);
    }

    setState(state: number): void {
        if (this.state === state) return;
        this.state = state;
        for (const c of this.children.slice()) if (!this.def.r.some(r => r.s & state && r.d === c.depth && r.c === c.id)) this.remove(c);
        for (const r of this.def.r) {
            if (!(r.s & state)) continue;
            let n = this.at(r.d);
            const fresh = !n;
            if (!n) {
                n = createNode(r.c);
                if (!n) continue;
                this.insert(n, r.d);
                n.name = "instance" + ++instances;
            }
            n.setMatrix(r.m);
            n.cx = r.x ?? IDENTITY_CX;
            if (fresh && n instanceof ClipNode) {
                running.push(n);
                n.runFrame();
            }
        }
    }

    /** Tests the hit area, in own coordinates. */
    hitArea(x: number, y: number): boolean {
        for (const r of this.def.r) {
            if (!(r.s & HIT)) continue;
            const inv = invert(r.m);
            if (inv && hitChar(r.c, inv[0] * x + inv[2] * y + inv[4], inv[1] * x + inv[3] * y + inv[5])) return true;
        }
        return false;
    }

    /** Queues handlers for the event; returns true when there was one. */
    dispatch(event: string, key?: string): boolean {
        let handled = false;
        for (const h of scripts.buttons.get(this.id) ?? []) {
            if (key === undefined ? !h.on.includes(event) : h.key !== key) continue;
            let clip: Container | null = this.parent;
            while (clip && !(clip instanceof ClipNode)) clip = clip.parent;
            if (clip) queueAction(clip as ClipNode, $ => h.run($));
            handled = true;
        }
        return handled;
    }
}

/** Hit test of a character in its first frame, without creating instances. */
function hitChar(id: number, x: number, y: number): boolean {
    const def = assets.library.chars[id];
    if (def?.t === "shape") return x >= def.b[0] && x <= def.b[2] && y >= def.b[1] && y <= def.b[3] && hitMesh(assets.meshes[id], x, y);
    if (def?.t === "text") return x >= def.b[0] && x <= def.b[2] && y >= def.b[1] && y <= def.b[3];
    if (def?.t !== "sprite") return false;
    for (const p of snapshot(def, 1).values()) {
        const inv = invert(p.m);
        if (inv && hitChar(p.c, inv[0] * x + inv[2] * y + inv[4], inv[1] * x + inv[3] * y + inv[5])) return true;
    }
    return false;
}

export function createNode(id: number): Node | undefined {
    const def: Def | undefined = assets.library.chars[id];
    switch (def?.t) {
        case "shape": return new ShapeNode(id);
        case "morph": return new MorphNode(id);
        case "sprite": return new ClipNode(id, def);
        case "button": return new ButtonNode(id, def);
        case "text": return new TextNode(id);
        case "edit": return new EditNode(id, def);
    }
    console.warn("Can not place character", id, def?.t);
    return undefined;
}

// ---------------------------------------------------------------- stage

export let rootNode: ClipNode;
export let _root: Clip;

export function createRoot(): void {
    rootNode = new ClipNode(0, assets.library.root);
    _root = rootNode.object as Clip;
    running.push(rootNode);
}

/** One player tick: all clips advance from the newest to the oldest, then the queued scripts run. */
export function tick(): void {
    tween.on = true;
    for (const c of rootNode.children) c.remember();
    tween.on = false;
    const list = running = running.filter(c => !c.removed);
    for (let i = list.length - 1; i >= 0; i--) if (!list[i].removed) list[i].runFrame();
    runActions();
}

export function settle(): void {
    for (const c of rootNode.children) c.settle();
}

export const runningClips = (): number => running.length;
