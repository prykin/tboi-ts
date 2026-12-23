// Script side of display objects. Everything internal sits behind the non-enumerable `__`,
// so that the game can use any variable name on a clip.
import {BitmapData} from "./bitmap";
import type {ClipNode, Node} from "./display";
import {BitmapNode, ClipNode as ClipNodeClass, rootNode, _root as root, createNode, scripts} from "./display";
import {invert} from "./geom";
import {assets} from "./library";
import {input} from "./input";
import {stopStream} from "./sound";
import {toNumber} from "./avm1";

/** Numeric properties ignore values that are not finite numbers. */
function numeric(v: any): number | undefined {
    const n = toNumber(v);
    return Number.isFinite(n) ? n : undefined;
}

const twips = (px: number) => Math.trunc(px * 20 + (px < 0 ? -1e-9 : 1e-9));

export class DisplayObject {
    declare readonly __: Node;
    /** The movie knows its address in Flash, here nothing sets it. */
    declare readonly _url?: string;
    declare onEnterFrame?: () => void;

    constructor(node: Node) {
        Object.defineProperty(this, "__", {value: node});
    }

    get _x(): number { return this.__.m[4] / 20; }
    set _x(v: any) {
        const n = numeric(v);
        if (n !== undefined) this.__.setPosition(twips(n), this.__.m[5]);
    }

    get _y(): number { return this.__.m[5] / 20; }
    set _y(v: any) {
        const n = numeric(v);
        if (n !== undefined) this.__.setPosition(this.__.m[4], twips(n));
    }

    get _xscale(): number { return this.__.transform.sx * 100; }
    set _xscale(v: any) {
        const n = numeric(v);
        if (n !== undefined) this.__.setScaleX(n / 100);
    }

    get _yscale(): number { return this.__.transform.sy * 100; }
    set _yscale(v: any) {
        const n = numeric(v);
        if (n !== undefined) this.__.setScaleY(n / 100);
    }

    get _rotation(): number {
        const d = this.__.transform.r * 180 / Math.PI % 360;
        return d > 180 ? d - 360 : d < -180 ? d + 360 : d;
    }
    set _rotation(v: any) {
        const n = numeric(v);
        if (n === undefined) return;
        let d = n % 360;
        if (d < -180) d += 360;
        else if (d > 180) d -= 360;
        this.__.setRotation(d * Math.PI / 180);
    }

    get _alpha(): number { return this.__.cx[3] * 100; }
    set _alpha(v: any) {
        const n = numeric(v);
        if (n !== undefined) this.__.setAlpha(n / 100);
    }

    get _visible(): any { return this.__.visible; }
    set _visible(v: any) {
        const n = numeric(v);
        if (n !== undefined) this.__.visible = n !== 0;
    }

    get _width(): number {
        const b = this.__.bounds(this.__.m);
        return b[0] > b[2] ? 0 : (b[2] - b[0]) / 20;
    }

    get _height(): number {
        const b = this.__.bounds(this.__.m);
        return b[1] > b[3] ? 0 : (b[3] - b[1]) / 20;
    }

    get _name(): string { return this.__.name; }
    set _name(v: any) { this.__.name = String(v); }
    get _parent(): any { return this.__.parent?.object; }
    get _root(): any { return root; }
    get _target(): string { return this.__.path().replace("_level0", "").replace(/\./g, "/") || "/"; }

    get _xmouse(): number { return mouse(this.__)[0]; }
    get _ymouse(): number { return mouse(this.__)[1]; }

    get _quality(): string { return quality; }
    set _quality(v: any) {
        const q = String(v).toUpperCase();
        if (["LOW", "MEDIUM", "HIGH", "BEST"].includes(q)) quality = q;
    }

    get cacheAsBitmap(): any { return this.__.cacheAsBitmap; }
    set cacheAsBitmap(v: any) { this.__.cacheAsBitmap = !!v; }

    toString(): string {
        return this.__.path();
    }
}

// Helpers are not methods: any extra name on the prototype would be visible as a variable of every clip.

function mouse(node: Node): [number, number] {
    const m = invert(node.global());
    if (!m) return [0, 0];
    const x = input.x * 20, y = input.y * 20;
    return [Math.trunc(m[0] * x + m[2] * y + m[4]) / 20, Math.trunc(m[1] * x + m[3] * y + m[5]) / 20];
}

/** Clips are soft references: once removed, the variables are gone and the path is looked up again on every access. */
export function kill(o: DisplayObject): void {
    const path = o.__.path();
    for (const k of Object.keys(o)) {
        const v = (o as any)[k];
        if (v instanceof BitmapData) v.release();
        delete (o as any)[k];
    }
    Object.setPrototypeOf(o, deadPrototype(path));
}

function goto(node: ClipNode, frame: any, play: boolean): void {
    let f = typeof frame === "number" ? frame : toNumber(frame);
    if (f !== f) f = node.def.l?.[String(frame)] ?? NaN;
    if (Number.isInteger(f) && f > 0) node.goto(f, play);
}

function attach(parent: ClipNode, node: Node, name: string, depth: any, init?: any): any {
    parent.add(node, toNumber(depth) | 0, name, n => {
        n.placedByScript = true;
        if (init && n.object) for (const k of Object.keys(init).reverse()) (n.object as any)[k] = init[k];
    });
    return node.object;
}

export let quality = "HIGH";

export class MovieClip extends DisplayObject {
    declare readonly __: ClipNode;

    get _currentframe(): number { return this.__.frame; }
    set _currentframe(_v: any) {}
    get _totalframes(): number { return this.__.def.n; }
    set _totalframes(_v: any) {}
    get _framesloaded(): number { return this.__.def.n; }

    play(): void { this.__.playing = true; }
    stop(): void {
        this.__.playing = false;
        stopStream(this.__);
    }

    gotoAndPlay(frame: any): void { goto(this.__, frame, true); }
    gotoAndStop(frame: any): void { goto(this.__, frame, false); }

    nextFrame(): void {
        if (this.__.frame < this.__.def.n) this.__.goto(this.__.frame + 1, false);
        else this.__.playing = false;
    }

    prevFrame(): void {
        if (this.__.frame > 1) this.__.goto(this.__.frame - 1, false);
        else this.__.playing = false;
    }

    attachMovie(linkage: any, name: any, depth: any, init?: any): any {
        const id = assets.library.exports[String(linkage)];
        const node = id === undefined ? undefined : createNode(id);
        if (!node) {
            console.warn("attachMovie: no symbol", linkage);
            return undefined;
        }
        return attach(this.__, node, String(name), depth, init);
    }

    createEmptyMovieClip(name: any, depth: any): any {
        return attach(this.__, new ClipNodeClass(-1), String(name), depth);
    }

    removeMovieClip(): void {
        const n = this.__;
        if (n.depth >= 0 && n !== rootNode) n.parent?.remove(n);
    }

    swapDepths(target: any): void {
        const n = this.__, p = n.parent;
        if (!p) return;
        if (target instanceof DisplayObject) {
            if (target.__.parent === p) p.swap(n, target.__.depth);
            return;
        }
        const d = toNumber(target);
        if (d === d && d >= 0) p.swap(n, d | 0);
    }

    attachBitmap(bitmap: BitmapData, depth: any, _snapping?: any, _smoothing?: any): void {
        if (bitmap) this.__.insert(new BitmapNode(bitmap), toNumber(depth) | 0);
    }

    hitTest(x: any, y?: any, shape?: any): boolean {
        if (x instanceof DisplayObject) {
            const a = this.__.bounds(this.__.global()), b = x.__.bounds(x.__.global());
            return a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
        }
        const px = toNumber(x) * 20, py = toNumber(y) * 20;
        if (px !== px || py !== py) return false;
        if (!shape) {
            const b = this.__.bounds(this.__.global());
            return px >= b[0] && px <= b[2] && py >= b[1] && py <= b[3];
        }
        const m = invert(this.__.global());
        return !!m && this.__.hit(m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]);
    }

    /** The movie comes from a local disk, so it is always complete. */
    getBytesLoaded(): number { return 46493245; }
    getBytesTotal(): number { return 46493245; }

    clear(): void {}
}

// Accessors and methods are not enumerable in classes, which is what for..in over a clip expects.

const DEAD: any = {toString: () => "", valueOf: () => NaN};

/** Prototype of removed clips: forwards to whatever clip lives at the same path now. */
function deadPrototype(path: string): object {
    const find = (): any => {
        let o: any = root;
        for (const name of path.split(".").slice(1)) {
            const key = scripts.variable(o.__.id, name);
            o = Object.prototype.hasOwnProperty.call(o, key) ? o[key] : undefined;
            if (!(o instanceof DisplayObject) || o.__.removed) return undefined;
        }
        return o;
    };
    return new Proxy(Object.create(MovieClip.prototype), {
        get(_, key) {
            const o = find();
            if (o) {
                const v = o[key];
                return typeof v === "function" && key in MovieClip.prototype ? v.bind(o) : v;
            }
            return DEAD[key];
        },
        set(_, key, value) {
            const o = find();
            if (o) o[key] = value;
            return true;
        },
        has: () => false,
    });
}
