// flash.display.BitmapData. Bitmaps that are only used as pixel grids (collision, path finding) stay in
// memory; the first draw() moves a bitmap to the GPU.
import type {Box} from "./geom";
import {ColorTransform, IDENTITY_CX, Rectangle, toCx} from "./geom";
import {MovieClip} from "./movieclip";
import type {Renderer} from "./render";
import {renderer} from "./render";

const MAX_SIZE = 2880;
/**
 * The bitmaps of a room have 4 pixels for each one of the game, so that they are sharp on the largest displays. On others the graphics card
 * gets smaller ones: a room is never shown larger than the screen.
 */
const LARGE = 1280;
const resolution = (w: number) => {
    if (w < LARGE || typeof screen === "undefined") return 1;
    const dpr = Math.max(1, devicePixelRatio || 1);
    return Math.min(1, Math.max(0.25, Math.ceil(Math.min(screen.width, screen.height * 4 / 3) * dpr / w * 16) / 16));
};
type Color = [number, number, number, number];
type Gpu = {tex: WebGLTexture; fbo: WebGLFramebuffer; gl: WebGL2RenderingContext};

const free = (g: Gpu) => {
    g.gl.deleteTexture(g.tex);
    g.gl.deleteFramebuffer(g.fbo);
};
/** The garbage collector does not know how much video memory a texture takes, so this is only the fallback for release(). */
const textures = new FinalizationRegistry<Gpu>(free);

/** Nearest pixels of an image of another size. */
function resample(d: Uint8Array, w: number, h: number, tw: number, th: number): Uint8Array {
    if (w === tw && h === th) return d;
    const from = new Uint32Array(d.buffer, d.byteOffset, w * h), to = new Uint32Array(tw * th);
    for (let y = 0; y < th; y++) for (let x = 0, row = Math.floor((y + 0.5) * h / th) * w; x < tw; x++) to[y * tw + x] = from[row + Math.floor((x + 0.5) * w / tw)];
    return new Uint8Array(to.buffer);
}

export class BitmapData {
    readonly width: number;
    readonly height: number;
    readonly transparent: boolean;
    /** Premultiplied RGBA; undefined while the bitmap is a single color or the GPU copy is newer. */
    private pixels: Uint8Array | undefined;
    /** Color of the whole bitmap. Rooms create several 20 MB bitmaps, most of them stay empty for a while. */
    private solid: Color | undefined;
    private gpu: Gpu | undefined;
    /** `pixels` have changed after the last upload. */
    private stale = false;
    /** Pixels of the texture for one of the bitmap, and its size. */
    readonly res: number;
    readonly texWidth: number;
    readonly texHeight: number;
    /** Counts the changes; the last ones with their places in the unit square. */
    version = 0;
    private touched: {version: number; box: Box}[] = [];
    /** Where in the unit square there may be something. */
    used: Box = [0, 0, 1, 1];

    constructor(width: any, height: any, transparent: any = true, fill: any = 0xffffffff) {
        const w = Math.trunc(Number(width)), h = Math.trunc(Number(height));
        const valid = w > 0 && h > 0 && w <= MAX_SIZE && h <= MAX_SIZE;
        if (!valid) console.debug("Invalid bitmap size", width, height);
        this.width = valid ? w : 0;
        this.height = valid ? h : 0;
        this.res = resolution(this.width);
        this.texWidth = Math.ceil(this.width * this.res);
        this.texHeight = Math.ceil(this.height * this.res);
        this.transparent = !!transparent;
        this.solid = this.color(fill);
        if (this.empty) this.used = [1, 1, 0, 0];
    }

    get rectangle(): Rectangle {
        return new Rectangle(0, 0, this.width, this.height);
    }

    /** Nothing to see. Rooms create several bitmaps that stay empty until something bleeds. */
    get empty(): boolean {
        return !this.width || !!this.solid && this.solid[3] === 0;
    }

    /** Something was drawn, in pixels of the texture; without a box everything may have changed. */
    touch(b?: Box): void {
        this.version++;
        if (!b) {
            this.touched = [];
            this.used = this.empty ? [1, 1, 0, 0] : [0, 0, 1, 1];
            return;
        }
        const box: Box = [b[0] / this.texWidth, b[1] / this.texHeight, b[2] / this.texWidth, b[3] / this.texHeight], u = this.used;
        this.used = [Math.min(u[0], box[0]), Math.min(u[1], box[1]), Math.max(u[2], box[2]), Math.max(u[3], box[3])];
        this.touched.push({version: this.version, box});
        if (this.touched.length > 32) this.touched.shift();
    }

    /** Places in the unit square that have changed after a version, undefined if that is not known. */
    since(version: number): Box[] | undefined {
        const list = this.touched.filter(t => t.version > version);
        return list.length === this.version - version ? list.map(t => t.box) : undefined;
    }

    // ------------------------------------------------------------ storage

    private toGpu(r: Renderer): Gpu | undefined {
        if (!this.width) return undefined;
        if (!this.gpu) {
            const tex = r.texture(this.texWidth, this.texHeight, this.res === 1 ? this.pixels : undefined);
            this.gpu = {tex, fbo: r.framebuffer(tex), gl: r.gl};
            textures.register(this, this.gpu, this);
            this.stale = this.res !== 1 && !!this.pixels;
            if (this.solid) this.clearGpu(r);
            else if (this.stale) this.upload(r);
        } else if (this.solid && this.stale) {
            this.clearGpu(r);
        } else if (this.stale) this.upload(r);
        return this.gpu;
    }

    private upload(r: Renderer): void {
        const {gl} = r;
        gl.bindTexture(gl.TEXTURE_2D, this.gpu!.tex);
        const data = this.res === 1 ? this.pixels! : resample(this.pixels!, this.width, this.height, this.texWidth, this.texHeight);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.texWidth, this.texHeight, gl.RGBA, gl.UNSIGNED_BYTE, data);
        this.stale = false;
    }

    private clearGpu(r: Renderer): void {
        r.fill(this.gpu!.fbo, this.texWidth, this.texHeight, [0, 0, this.texWidth, this.texHeight], this.solid!.map(v => v / 255));
        this.stale = false;
    }

    texture(r: Renderer): WebGLTexture | undefined {
        return this.toGpu(r)?.tex;
    }

    /** The caller is going to draw, the copy in memory becomes invalid. */
    framebuffer(r: Renderer): WebGLFramebuffer | undefined {
        const g = this.toGpu(r);
        this.pixels = this.solid = undefined;
        return g?.fbo;
    }

    private memory(): Uint8Array {
        if (this.solid) {
            const c = this.solid;
            this.pixels = new Uint8Array(this.width * this.height * 4);
            this.solid = undefined;
            if (c.some(v => v)) this.paint(this.pixels, 0, 0, this.width, this.height, c);
        }
        return this.pixels ??= resample(renderer.read(this.gpu!.fbo, this.texWidth, this.texHeight), this.texWidth, this.texHeight, this.width, this.height);
    }

    /** Called when the clip that owns the bitmap is gone. */
    release(): void {
        if (this.gpu) {
            textures.unregister(this);
            free(this.gpu);
        }
        this.gpu = this.pixels = undefined;
        this.solid = [0, 0, 0, 0];
        this.touch();
    }

    private paint(d: Uint8Array, x0: number, y0: number, x1: number, y1: number, c: Color): void {
        const words = new Uint32Array(d.buffer, d.byteOffset, this.width * this.height);
        const word = c[0] | c[1] << 8 | c[2] << 16 | c[3] << 24;
        for (let y = y0; y < y1; y++) words.fill(word, y * this.width + x0, y * this.width + x1);
    }

    private color(c: any): Color {
        const v = Number(c) >>> 0, a = this.transparent ? v >>> 24 : 255;
        const p = (x: number) => Math.round((x & 255) * a / 255);
        return [p(v >> 16), p(v >> 8), p(v), a];
    }

    // ------------------------------------------------------------ API

    getPixel(x: any, y: any): number {
        const px = Math.trunc(Number(x)), py = Math.trunc(Number(y));
        if (!(px >= 0 && py >= 0 && px < this.width && py < this.height)) return 0;
        const d = this.memory(), i = (py * this.width + px) * 4, a = d[i + 3];
        if (!a) return 0;
        const u = (v: number) => a === 255 ? v : Math.min(255, Math.round(v * 255 / a));
        return u(d[i]) << 16 | u(d[i + 1]) << 8 | u(d[i + 2]);
    }

    /** What is in it, for the page. */
    toImage(): ImageData {
        const d = this.memory(), image = new ImageData(this.width, this.height), {data} = image;
        for (let i = 0; i < d.length; i += 4) {
            const a = data[i + 3] = d[i + 3];
            // the clamped array rounds
            if (a) for (let k = i; k < i + 3; k++) data[k] = d[k] * 255 / a;
        }
        return image;
    }

    setPixel(x: any, y: any, color: any): void {
        const px = Math.trunc(Number(x)), py = Math.trunc(Number(y));
        if (!(px >= 0 && py >= 0 && px < this.width && py < this.height)) return;
        const d = this.memory(), i = (py * this.width + px) * 4, a = d[i + 3], v = Number(color) >>> 0;
        d[i] = Math.round((v >> 16 & 255) * a / 255);
        d[i + 1] = Math.round((v >> 8 & 255) * a / 255);
        d[i + 2] = Math.round((v & 255) * a / 255);
        this.stale = true;
        this.touch();
    }

    fillRect(rect: any, color: any): void {
        if (!rect || !this.width) return;
        const lim = (v: any, max: number) => Math.min(max, Math.max(0, Math.trunc(Number(v)) || 0));
        const x0 = lim(rect.x, this.width), y0 = lim(rect.y, this.height);
        const x1 = lim(Number(rect.x) + Number(rect.width), this.width), y1 = lim(Number(rect.y) + Number(rect.height), this.height);
        if (x1 <= x0 || y1 <= y0) return;
        const c = this.color(color), r = this.res;
        this.touch([x0 * r, y0 * r, x1 * r, y1 * r]);
        if (!x0 && !y0 && x1 === this.width && y1 === this.height) {
            this.solid = c;
            this.pixels = undefined;
            this.stale = true;
            if (this.empty) this.used = [1, 1, 0, 0];
        } else if (this.solid || this.pixels) {
            this.paint(this.memory(), x0, y0, x1, y1, c);
            this.stale = true;
        } else renderer.fill(this.gpu!.fbo, this.texWidth, this.texHeight, [Math.round(x0 * r), Math.round(y0 * r), Math.round(x1 * r), Math.round(y1 * r)], c.map(v => v / 255));
    }

    draw(source: any, matrix?: any, color?: any): void {
        const node = source instanceof MovieClip ? source.__ : source instanceof BitmapData ? source : undefined;
        if (!node || !this.width || source instanceof MovieClip && source.__.removed) return;
        const n = (v: any, d: number) => Number.isFinite(Number(v)) ? Number(v) : d;
        const m = matrix ? [n(matrix.a, 1), n(matrix.b, 0), n(matrix.c, 0), n(matrix.d, 1), n(matrix.tx, 0), n(matrix.ty, 0)] : [1, 0, 0, 1, 0, 0];
        renderer.drawInto(this, node, m, color instanceof ColorTransform ? toCx(color) : IDENTITY_CX);
    }

    copyPixels(source: any, rect: any, at: any, _alpha?: any, _alphaAt?: any, merge?: any): void {
        if (!(source instanceof BitmapData) || !rect || !at || !source.width || !this.width) return;
        const tex = source.texture(renderer), fbo = this.framebuffer(renderer);
        if (!tex || !fbo) return;
        const {x, y, width: w, height: h} = rect, r = this.res;
        this.touch();
        renderer.copy(fbo, this.texWidth, this.texHeight, tex, [w * r, 0, 0, h * r, at.x * r, at.y * r],
            [x / source.width, y / source.height, (x + w) / source.width, (y + h) / source.height], !!merge && source.transparent);
    }

    dispose(): void {
        this.release();
    }
}
