// flash.geom: the subset the game uses, plus plain matrix helpers for the display list.
import type {MovieClip} from "./movieclip";

export class Point {
    constructor(public x: any = 0, public y: any = 0) {}
}

export class Rectangle {
    constructor(public x: any = 0, public y: any = 0, public width: any = 0, public height: any = 0) {}
}

export class Matrix {
    constructor(public a = 1, public b = 0, public c = 0, public d = 1, public tx = 0, public ty = 0) {}

    scale(sx: number, sy: number): void {
        this.a *= sx;
        this.b *= sy;
        this.c *= sx;
        this.d *= sy;
        this.tx *= sx;
        this.ty *= sy;
    }

    translate(x: number, y: number): void {
        this.tx += x;
        this.ty += y;
    }

    rotate(angle: number): void {
        const cos = Math.cos(angle), sin = Math.sin(angle), {a, b, c, d, tx, ty} = this;
        this.a = a * cos - b * sin;
        this.b = a * sin + b * cos;
        this.c = c * cos - d * sin;
        this.d = c * sin + d * cos;
        this.tx = tx * cos - ty * sin;
        this.ty = tx * sin + ty * cos;
    }
}

export class ColorTransform {
    constructor(
        public redMultiplier: any = 1, public greenMultiplier: any = 1, public blueMultiplier: any = 1, public alphaMultiplier: any = 1,
        public redOffset: any = 0, public greenOffset: any = 0, public blueOffset: any = 0, public alphaOffset: any = 0,
    ) {}
}

/** Multipliers and offsets (0..255) in RGBA order. */
export type Cx = number[];
export const IDENTITY_CX: Cx = [1, 1, 1, 1, 0, 0, 0, 0];

const n = (v: any, d: number) => {
    const x = Number(v);
    return x === x ? x : d;
};

/** Flash keeps 8.8 fixed point multipliers and integer offsets. */
export function toCx(t: any): Cx {
    const m = (v: any) => Math.trunc(n(v, 0) * 256) / 256, o = (v: any) => Math.trunc(n(v, 0));
    return [m(t.redMultiplier), m(t.greenMultiplier), m(t.blueMultiplier), m(t.alphaMultiplier), o(t.redOffset), o(t.greenOffset), o(t.blueOffset), o(t.alphaOffset)];
}

/** The transform of a clip; reading and writing goes straight to the display object. */
export class Transform {
    private readonly clip: MovieClip | undefined;

    constructor(clip: any) {
        this.clip = clip?.__ ? clip : undefined;
    }

    get colorTransform(): ColorTransform | undefined {
        const c = this.clip?.__.cx;
        return c && new ColorTransform(...c);
    }

    set colorTransform(t: any) {
        const node = this.clip?.__;
        if (!node || !(t instanceof ColorTransform)) return;
        node.cx = toCx(t);
        node.scripted = true;
    }

    get matrix(): Matrix | undefined {
        const m = this.clip?.__.m;
        return m && new Matrix(m[0], m[1], m[2], m[3], m[4] / 20, m[5] / 20);
    }

    set matrix(t: any) {
        const node = this.clip?.__;
        if (!node || !t) return;
        node.setMatrix([n(t.a, 1), n(t.b, 0), n(t.c, 0), n(t.d, 1), Math.trunc(n(t.tx, 0) * 20), Math.trunc(n(t.ty, 0) * 20)]);
        node.scripted = true;
    }
}

export type Mat = number[];

/** a * b: applies b first. */
export function mul(a: Mat, b: Mat): Mat {
    return [
        a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
        a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
        a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
    ];
}

export function invert(m: Mat): Mat | undefined {
    const det = m[0] * m[3] - m[1] * m[2];
    if (!det) return undefined;
    return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
}

/** Color of a child inside a parent: parent(child(color)). */
export function mulCx(p: Cx, c: Cx): Cx {
    if (p === IDENTITY_CX) return c;
    if (c === IDENTITY_CX) return p;
    return [p[0] * c[0], p[1] * c[1], p[2] * c[2], p[3] * c[3], p[0] * c[4] + p[4], p[1] * c[5] + p[5], p[2] * c[6] + p[6], p[3] * c[7] + p[7]];
}

/** Axis aligned box: x0, y0, x1, y1; empty when x0 > x1. */
export type Box = [number, number, number, number];
export const emptyBox = (): Box => [Infinity, Infinity, -Infinity, -Infinity];

export function addBox(out: Box, m: Mat, b: ArrayLike<number>): void {
    for (let i = 0; i < 4; i++) {
        const x = b[i & 1 ? 2 : 0], y = b[i & 2 ? 3 : 1];
        const tx = m[0] * x + m[2] * y + m[4], ty = m[1] * x + m[3] * y + m[5];
        if (tx < out[0]) out[0] = tx;
        if (ty < out[1]) out[1] = ty;
        if (tx > out[2]) out[2] = tx;
        if (ty > out[3]) out[3] = ty;
    }
}
