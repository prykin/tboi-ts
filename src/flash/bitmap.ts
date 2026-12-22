// flash.display.BitmapData. Bitmaps that are only used as pixel grids (collision, path finding) stay in
// memory; the first draw() moves a bitmap to the GPU.
import {ColorTransform, IDENTITY_CX, Rectangle, toCx} from "./geom";
import {MovieClip} from "./movieclip";
import type {Renderer} from "./render";
import {renderer} from "./render";

const MAX_SIZE = 2880;
type Gpu = {tex: WebGLTexture; fbo: WebGLFramebuffer; gl: WebGL2RenderingContext};

const textures = new FinalizationRegistry<Gpu>(g => {
    g.gl.deleteTexture(g.tex);
    g.gl.deleteFramebuffer(g.fbo);
});

export class BitmapData {
    readonly width: number;
    readonly height: number;
    readonly transparent: boolean;
    /** Premultiplied RGBA, valid unless the GPU copy is newer. */
    private pixels: Uint8Array | undefined;
    private gpu: Gpu | undefined;
    /** Rows of `pixels` that were changed after the last upload. */
    private stale = false;

    constructor(width: any, height: any, transparent: any = true, fill: any = 0xffffffff) {
        const w = Math.trunc(Number(width)), h = Math.trunc(Number(height));
        const valid = w > 0 && h > 0 && w <= MAX_SIZE && h <= MAX_SIZE;
        if (!valid) console.warn("Invalid bitmap size", width, height);
        this.width = valid ? w : 0;
        this.height = valid ? h : 0;
        this.transparent = !!transparent;
        this.pixels = new Uint8Array(this.width * this.height * 4);
        this.fillRect(this.rectangle, fill);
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
            textures.register(this, this.gpu);
            this.stale = false;
        } else if (this.stale) {
            const {gl} = r;
            gl.bindTexture(gl.TEXTURE_2D, this.gpu.tex);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.width, this.height, gl.RGBA, gl.UNSIGNED_BYTE, this.pixels!);
            this.stale = false;
        }
        return this.gpu;
    }

    texture(r: Renderer): WebGLTexture | undefined {
        return this.toGpu(r)?.tex;
    }

    /** The caller is going to draw, the copy in memory becomes invalid. */
    framebuffer(r: Renderer): WebGLFramebuffer | undefined {
        const g = this.toGpu(r);
        this.pixels = undefined;
        return g?.fbo;
    }

    private memory(): Uint8Array {
        return this.pixels ??= renderer.read(this.gpu!.fbo, this.width, this.height);
    }

    private color(c: any): [number, number, number, number] {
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
        if (!this.pixels) {
            renderer.fill(this.gpu!.fbo, this.width, this.height, [x0, y0, x1, y1], c.map(v => v / 255));
            return;
        }
        const words = new Uint32Array(this.pixels.buffer, this.pixels.byteOffset, this.width * this.height);
        const word = c[0] | c[1] << 8 | c[2] << 16 | c[3] << 24;
        for (let y = y0; y < y1; y++) words.fill(word, y * this.width + x0, y * this.width + x1);
        this.stale = true;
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

    dispose(): void {}
}
