// flash.display.BitmapData. Bitmaps that are only used as pixel grids (collision, path finding) stay in
// memory; the first draw() moves a bitmap to the GPU.
import {ColorTransform, IDENTITY_CX, Rectangle, toCx} from "./geom";
import {MovieClip} from "./movieclip";
import type {Renderer} from "./render";
import {renderer} from "./render";

const MAX_SIZE = 2880;
type Color = [number, number, number, number];
type Gpu = {tex: WebGLTexture; fbo: WebGLFramebuffer; gl: WebGL2RenderingContext};

const free = (g: Gpu) => {
    g.gl.deleteTexture(g.tex);
    g.gl.deleteFramebuffer(g.fbo);
};
/** The garbage collector does not know how much video memory a texture takes, so this is only the fallback for release(). */
const textures = new FinalizationRegistry<Gpu>(free);

export class BitmapData {
    readonly width: number;
    readonly height: number;
    readonly transparent: boolean;
    /** Premultiplied RGBA; undefined while the bitmap is a single color or the GPU copy is newer. */
    private pixels: Uint8Array | undefined;
    /** Color of the whole bitmap. Rooms create several 20 MB bitmaps, most of them stay empty for a while. */
    private solid: Color | undefined;
    private gpu: Gpu | undefined;
    /** Rows of `pixels` that were changed after the last upload. */
    private stale = false;

    constructor(width: any, height: any, transparent: any = true, fill: any = 0xffffffff) {
        const w = Math.trunc(Number(width)), h = Math.trunc(Number(height));
        const valid = w > 0 && h > 0 && w <= MAX_SIZE && h <= MAX_SIZE;
        if (!valid) console.debug("Invalid bitmap size", width, height);
        this.width = valid ? w : 0;
        this.height = valid ? h : 0;
        this.transparent = !!transparent;
        this.solid = this.color(fill);
    }

    get rectangle(): Rectangle {
        return new Rectangle(0, 0, this.width, this.height);
    }

    // ------------------------------------------------------------ storage

    private toGpu(r: Renderer): Gpu | undefined {
        if (!this.width) return undefined;
        if (!this.gpu) {
            const tex = r.texture(this.width, this.height, this.pixels);
            this.gpu = {tex, fbo: r.framebuffer(tex), gl: r.gl};
            textures.register(this, this.gpu, this);
            this.stale = false;
            if (this.solid) this.clearGpu(r);
        } else if (this.solid && this.stale) {
            this.clearGpu(r);
        } else if (this.stale) {
            const {gl} = r;
            gl.bindTexture(gl.TEXTURE_2D, this.gpu.tex);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.width, this.height, gl.RGBA, gl.UNSIGNED_BYTE, this.pixels!);
            this.stale = false;
        }
        return this.gpu;
    }

    private clearGpu(r: Renderer): void {
        r.fill(this.gpu!.fbo, this.width, this.height, [0, 0, this.width, this.height], this.solid!.map(v => v / 255));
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
        return this.pixels ??= renderer.read(this.gpu!.fbo, this.width, this.height);
    }

    /** Called when the clip that owns the bitmap is gone. */
    release(): void {
        if (this.gpu) {
            textures.unregister(this);
            free(this.gpu);
        }
        this.gpu = this.pixels = undefined;
        this.solid = [0, 0, 0, 0];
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

    setPixel(x: any, y: any, color: any): void {
        const px = Math.trunc(Number(x)), py = Math.trunc(Number(y));
        if (!(px >= 0 && py >= 0 && px < this.width && py < this.height)) return;
        const d = this.memory(), i = (py * this.width + px) * 4, a = d[i + 3], v = Number(color) >>> 0;
        d[i] = Math.round((v >> 16 & 255) * a / 255);
        d[i + 1] = Math.round((v >> 8 & 255) * a / 255);
        d[i + 2] = Math.round((v & 255) * a / 255);
        this.stale = true;
    }

    fillRect(rect: any, color: any): void {
        if (!rect || !this.width) return;
        const lim = (v: any, max: number) => Math.min(max, Math.max(0, Math.trunc(Number(v)) || 0));
        const x0 = lim(rect.x, this.width), y0 = lim(rect.y, this.height);
        const x1 = lim(Number(rect.x) + Number(rect.width), this.width), y1 = lim(Number(rect.y) + Number(rect.height), this.height);
        if (x1 <= x0 || y1 <= y0) return;
        const c = this.color(color);
        if (!x0 && !y0 && x1 === this.width && y1 === this.height) {
            this.solid = c;
            this.pixels = undefined;
            this.stale = true;
        } else if (this.solid || this.pixels) {
            this.paint(this.memory(), x0, y0, x1, y1, c);
            this.stale = true;
        } else renderer.fill(this.gpu!.fbo, this.width, this.height, [x0, y0, x1, y1], c.map(v => v / 255));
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
        const {x, y, width: w, height: h} = rect;
        renderer.copy(fbo, this.width, this.height, tex, [w, 0, 0, h, at.x, at.y],
            [x / source.width, y / source.height, (x + w) / source.width, (y + h) / source.height], !!merge && source.transparent);
    }

    dispose(): void {
        this.release();
    }
}
