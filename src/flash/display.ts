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
    /** How the scripts call a clip or a text variable `name` inside of the clip with this id; `_name` and paths keep the one of the movie. */
    variable: (_id: number, name: string): string => name,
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

/**
 * Isaac in a door. The picture shows only the part of him in `area` (twips of the room), the rest is under the lintel. While the rooms
 * change it shows `copy` in front of `room` and not him.
 */
export const doorway: {isaac?: Node; area?: Box; copy?: Node; room?: Node} = {};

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

/** Whether something is not the same thing in motion any more: mirrored, turned round or of another size. */
const turned = (a: Mat, b: Mat): boolean => !mixAxis(a[0], a[1], b[0], b[1], 0.5) || !mixAxis(a[2], a[3], b[2], b[3], 0.5);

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
    from: {m: Mat; cx: Cx; scripted: boolean} | undefined;
    /** The same, but kept when the object has jumped. */
    before: {m: Mat; cx: Cx; scripted: boolean} | undefined;
    /** Own bounds of the shape that was here before, if the timeline has changed it in the current frame. */
    replaced: Box | undefined;
    /** Where the picture moves during the current frame when that is not `m`. */
    lead: Mat | undefined;
    /** Where the picture shows the object and the mouse finds it, for a movement that does not go by the frames of the movie. */
    glide: Mat | undefined;
    /** Size and colour that the picture gives to the object in addition, scripts and hit tests do not know about it. */
    look: {m: Mat; cx: Cx} | undefined;

    protected constructor(id: number) {
        this.id = id;
    }

    /** Bounds of the content in own coordinates, twips. */
    abstract addBounds(out: Box, m: Mat): void;
    abstract hit(x: number, y: number): boolean;

    /** Matrix for the picture. */
    shownMatrix(): Mat {
        if (!tween.on) return this.m;
        if (this.glide) return this.glide;
        const to = this.lead ?? this.m, {from} = this;
        return !from || from.m === to || tween.k >= 1 ? to : mixMatrix(from.m, to, tween.k, this.parent?.parent ? JUMP : ROOM_JUMP);
    }

    shownColor(): Cx {
        const {from, cx} = this;
        return !tween.on || !from || from.cx === cx || tween.k >= 1 ? cx : mixColor(from.cx, cx, tween.k);
    }

    /** Called with `tween.on` before the movie goes to its next frame. */
    remember(): void {
        this.from = this.before = this.visible ? {m: this.shownMatrix(), cx: this.shownColor(), scripted: this.scripted} : undefined;
        this.lead = this.replaced = undefined;
    }

    /**
     * Makes the picture go on from an object that was at `m` with the own bounds `box`. Drawings of the same thing are often placed by
     * different corners, so either the corner or the middle has moved, whichever fits better to `way`, the movement of the other parts.
     * Returns false if it is something else or has a new shape.
     */
    follow(m: Mat, box: Box, cx: Cx, way: [number, number]): boolean {
        if (turned(m, this.m)) return false;
        const t = this.m, own = this.bounds(), middle = (n: Mat, b: Box, i: 0 | 1) => (n[i] * (b[0] + b[2]) + n[2 + i] * (b[1] + b[3])) / 2 + n[4 + i];
        const size = Math.hypot(own[2] - own[0], own[3] - own[1]), old = Math.hypot(box[2] - box[0], box[3] - box[1]);
        if (!(size < 2 * old && old < 2 * size)) return false;
        const corners = [m[4] - t[4], m[5] - t[5]], middles = [middle(m, box, 0) - middle(t, own, 0), middle(m, box, 1) - middle(t, own, 1)];
        const off = (d: number[]) => Math.hypot(d[0] - way[0], d[1] - way[1]), [x, y] = off(corners) <= off(middles) ? corners : middles;
        if (Math.hypot(x, y) > size * Math.hypot(t[0], t[1]) / 2) return false;
        // much of its outline has jumped, whatever is moving around it would look torn off
        const was = emptyBox(), now = emptyBox();
        addBox(was, m, box);
        addBox(now, t, own);
        if (was.some((v, i) => Math.abs(v - now[i] - (i % 2 ? y : x)) > RESHAPED)) return false;
        this.from = {m: [t[0], t[1], t[2], t[3], t[4] + x, t[5] + y], cx, scripted: this.scripted};
        return true;
    }

    /**
     * Called when the frame of the movie is over. An object that is new, has jumped or was put to its place by a script for the first time
     * does not move there, and neither do its parts: a tear is made in the corner of the room and gets its place and height one frame later.
     */
    settle(): void {
        const {from, m} = this, limit = this.glide ? Infinity : this.parent?.parent ? JUMP : ROOM_JUMP;
        if (!from || from.scripted !== this.scripted || Math.abs(m[4] - from.m[4]) > limit || Math.abs(m[5] - from.m[5]) > limit) this.cut();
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
        const key = scripts.variable(this.parent!.id, name), v = owner[key];
        if (v === undefined && !this.bound) {
            owner[key] = this.layout.text;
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

/** How far an edge of a drawing may be from that of the drawing it replaces, in twips. */
const RESHAPED = 8 * 20;

/** How far the parts of a figure may be from where they were at the end of the last frame, in twips. */
const SLIP = 3 * 20;

function outline(n: Node, m: Mat, out: Box): void {
    if (!n.visible) return;
    if (n instanceof Container) for (const c of n.children) outline(c, mul(m, c.shownMatrix()), out);
    else n.addBounds(out, m);
}

function middleOf(n: Node): [number, number] {
    const b = emptyBox();
    outline(n, n.shownMatrix(), b);
    return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
}

export abstract class Container extends Node {
    /** Sorted by depth. */
    readonly children: Node[] = [];
    /** What the timeline has taken away in the current frame, by depth. */
    private gone: Map<number, {m: Mat; box: Box; cx: Cx}> | undefined;
    /** Middle of what the picture showed of an object of the game when the current frame began, in coordinates of the parent. */
    private middle: [number, number] | undefined;
    /** The timeline has jumped in the current frame. */
    protected jumped = false;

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
        if (n.depth < 0 && n.from) (this.gone ??= new Map()).set(n.depth, {m: n.from.m, box: n.replaced ?? n.bounds(), cx: n.from.cx});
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
        this.gone = undefined;
        this.jumped = false;
        this.middle = this.placedByScript && this.from ? middleOf(this) : undefined;
        for (const c of this.children) c.remember();
    }

    override settle(): void {
        super.settle();
        if (!this.from) return this.cut();
        if (turned(this.from.m, this.m)) {
            for (const c of this.children) c.cut();
            return;
        }
        this.pose();
        for (const c of this.children) c.settle();
        if (!this.middle) return;
        // the parts have to begin where the picture has left them, otherwise only the figure as a whole is on its way
        [tween.on, tween.k] = [true, 0];
        const [x, y] = middleOf(this);
        [tween.on, tween.k] = [false, 1];
        if (!(Math.abs(x - this.middle[0]) <= SLIP && Math.abs(y - this.middle[1]) <= SLIP)) for (const c of this.children) c.cut();
    }

    /**
     * The parts that the timeline has placed make up a figure, and the picture must not tear it apart: either all of them are on their way
     * or none is. When a drawing is replaced by the next one of the same thing, the new one goes on from the place of the old one.
     */
    private pose(): void {
        const parts = this.children.filter(c => c.depth < 0 && !c.scripted && c.visible), fresh: Node[] = [];
        const old = parts.filter(c => c.from && !c.replaced), mean = (i: 4 | 5) => old.reduce((n, c) => n + c.from!.m[i] - c.m[i], 0) / (old.length || 1);
        const way: [number, number] = [mean(4), mean(5)];
        const same = !this.jumped && parts.every(c => {
            if (c.from) return c.replaced ? c.follow(c.from.m, c.replaced, c.from.cx, way) : c.from.m === c.m || !turned(c.from.m, c.m);
            const gone = this.gone?.get(c.depth);
            if (gone) return c.follow(gone.m, gone.box, gone.cx, way);
            fresh.push(c);
            return true;
        });
        if (same && fresh.length === 0) return;
        // new parts come along with the others if those all move a little and the same way
        const ways = same ? parts.filter(c => c.from).map(c => [c.from!.m[4] - c.m[4], c.from!.m[5] - c.m[5]]) : [];
        const range = (i: number) => ways.length ? [Math.min(...ways.map(w => w[i])), Math.max(...ways.map(w => w[i]))] : [0, 0];
        const [x0, x1] = range(0), [y0, y1] = range(1);
        if (same && x1 - x0 <= 60 && y1 - y0 <= 60 && Math.hypot(x0, y0) <= 160) {
            if (x0 || x1 || y0 || y1) for (const c of fresh) {
                c.from = {m: [c.m[0], c.m[1], c.m[2], c.m[3], c.m[4] + (x0 + x1) / 2, c.m[5] + (y0 + y1) / 2], cx: c.cx, scripted: false};
            }
        } else for (const c of parts) c.from = undefined;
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
    /** Another one takes its place with the next jump, see shop.ts. */
    def: SpriteDef;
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
        const o = this.object as any, prev = this.bound.get(n.name), key = scripts.variable(this.id, n.name);
        if (prev ? prev.depth < n.depth : Object.prototype.hasOwnProperty.call(o, key)) return;
        if (!prev || o[key] === prev.object) o[key] = n.object;
        this.bound.set(n.name, n);
    }

    override unbind(n: Node): void {
        if (this.bound.get(n.name) !== n) return;
        this.bound.delete(n.name);
        const o = this.object as any, key = scripts.variable(this.id, n.name);
        if (o[key] !== n.object) return;
        delete o[key];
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
                old.replaced ??= old.bounds();
                (old as ShapeNode).charId = c.c;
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
        if (target !== before + 1) this.jumped = true;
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
                if (p.c !== undefined && "charId" in old && p.c !== old.charId) {
                    old.replaced ??= old.bounds();
                    (old as ShapeNode).charId = p.c;
                }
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
    /** The mouse does not notice a button that is switched off. */
    enabled = true;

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
/** The main timeline. src/game/types.ts adds what the game keeps there. */
export interface RootClip extends MovieClip {}
export let _root: RootClip;

export function createRoot(): void {
    rootNode = new ClipNode(0, assets.library.root);
    _root = rootNode.object as RootClip;
    running.push(rootNode);
}

/** The same picture as `n` shows now, without a script side. */
export function copyOf(n: Node): Node {
    const c: Node = Object.assign(Object.create(Object.getPrototypeOf(n)), n, {parent: null, object: undefined, from: undefined, before: undefined, lead: undefined});
    return c instanceof Container ? Object.assign(c, {children: c.children.map(k => Object.assign(copyOf(k), {parent: c}))}) : c;
}

/** Shows the next frame of the timelines in a copy, except of those with scripts, which could stop them. */
export function playCopy(n: Node): void {
    if (!(n instanceof Container)) return;
    if (n instanceof ClipNode && n.playing && n.def.n > 1 && !scripts.clips.has(n.id)) {
        n.frame = n.frame % n.def.n + 1;
        const children = [...snapshot(n.def, n.frame)].sort((a, b) => a[0] - b[0]).flatMap(([d, p]) => {
            const c = n.at(d - DEPTH_BIAS) ?? createNode(p.c);
            if (!c) return [];
            if (c instanceof ShapeNode) c.charId = p.c;
            c.place({m: p.m, x: p.x ?? IDENTITY_CX, r: p.r, f: p.f ?? [], b: p.b ?? 0});
            return [Object.assign(c, {depth: d - DEPTH_BIAS, parent: n})];
        });
        n.children.splice(0, Infinity, ...children);
    }
    n.children.forEach(playCopy);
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
