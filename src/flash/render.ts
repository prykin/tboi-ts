// WebGL2 renderer. Vector shapes are drawn as triangles into multisampled targets, which gives the same
// coverage based antialiasing as the Flash rasterizer. Colors are premultiplied, rows go from top to bottom.
import type {BitmapData} from "./bitmap";
import type {Box, Cx, Mat} from "./geom";
import {IDENTITY_CX, invert, mul, mulCx} from "./geom";
import type {Node} from "./display";
import {BitmapNode, Container, EditNode, ShapeNode, TextNode, tween} from "./display";
import type {Filter, Mesh, PaintDef} from "./library";
import {assets} from "./library";

const VS_MESH = `#version 300 es
layout(location=0) in vec2 pos; layout(location=1) in vec4 color;
uniform vec4 m; uniform vec4 t; uniform vec4 fill; uniform vec2 fillT; out vec4 vColor; out vec2 vFill;
void main() {
  vec2 p = vec2(m.x * pos.x + m.z * pos.y, m.y * pos.x + m.w * pos.y) + t.xy;
  vFill = vec2(fill.x * pos.x + fill.z * pos.y, fill.y * pos.x + fill.w * pos.y) + fillT;
  vColor = color; gl_Position = vec4(p * t.zw - 1.0, 0.0, 1.0);
}`;
const FS_HEAD = `#version 300 es
precision highp float;
uniform vec4 mulC; uniform vec4 addC; out vec4 o;
vec4 cx(vec4 c) { c = clamp(c * mulC + addC, 0.0, 1.0); return vec4(c.rgb * c.a, c.a); }
vec4 cxp(vec4 c) { if (c.a > 0.0) c.rgb /= c.a; return cx(c); }
`;
const FS_SOLID = FS_HEAD + `in vec4 vColor; void main() { o = cx(vColor); }`;
const FS_BITMAP = FS_HEAD + `in vec2 vFill; uniform sampler2D tex; uniform float repeat;
void main() { vec2 uv = vFill / vec2(textureSize(tex, 0)); o = cxp(texture(tex, repeat > 0.5 ? fract(uv) : clamp(uv, 0.0, 1.0))); }`;
const FS_GRADIENT = FS_HEAD + `in vec2 vFill; uniform sampler2D tex; uniform float radial;
void main() { float t = radial > 0.5 ? length(vFill) / 16384.0 : (vFill.x + 16384.0) / 32768.0; o = cx(texture(tex, vec2((clamp(t, 0.0, 1.0) * 255.0 + 0.5) / 256.0, 0.5))); }`;
const VS_QUAD = `#version 300 es
uniform vec4 m; uniform vec4 t; uniform vec4 uv; out vec2 vUv;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vUv = mix(uv.xy, uv.zw, q);
  gl_Position = vec4((vec2(m.x * q.x + m.z * q.y, m.y * q.x + m.w * q.y) + t.xy) * t.zw - 1.0, 0.0, 1.0);
}`;
const FS_QUAD = FS_HEAD + `in vec2 vUv; uniform sampler2D tex; void main() { o = cxp(texture(tex, vUv)); }`;
/** Box filter of a fractional width, like one Flash blur pass. */
const FS_BLUR = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D tex; uniform vec2 dir; uniform float width; out vec4 o;
void main() {
  float r = (width - 1.0) * 0.5, whole = floor(r), part = r - whole;
  vec4 s = texture(tex, vUv);
  for (float i = 1.0; i <= 128.0; i++) { if (i > whole) break; s += texture(tex, vUv + dir * i) + texture(tex, vUv - dir * i); }
  s += (texture(tex, vUv + dir * (whole + 1.0)) + texture(tex, vUv - dir * (whole + 1.0))) * part;
  o = s / width;
}`;
const FS_GLOW = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D tex; uniform sampler2D src; uniform vec4 glow; uniform float strength; uniform float knockout; out vec4 o;
void main() {
  float a = clamp(texture(tex, vUv).a * strength, 0.0, 1.0) * glow.a; vec4 s = texture(src, vUv); vec4 g = vec4(glow.rgb * a, a);
  o = knockout > 0.5 ? g * (1.0 - s.a) : s + g * (1.0 - s.a);
}`;
/**
 * Fades the whole picture, together with the picture from before the cut. The noise is smaller than one step of the display, without it
 * the few dark shades of the rooms would come up in visible steps.
 */
const FS_FADE = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D tex; uniform sampler2D src; uniform vec3 fade; out vec4 o;
void main() {
  vec3 c = mix(vec3(fade.z), texture(tex, vUv).rgb, fade.x);
  if (fade.y > 0.0) c = mix(c, texture(src, vUv).rgb, fade.y);
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  o = vec4(c + (n - 0.5) / 255.0, 1.0);
}`;

interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
export interface Surface { w: number; h: number; tex: WebGLTexture; fbo: WebGLFramebuffer; msaa: WebGLFramebuffer; rb: WebGLRenderbuffer }

/** A fade of the whole screen: `level` of the new picture, `old` of the one before the cut; `keep` marks the first picture after the cut. */
export interface Fade { node: Node; level: number; old: number; white: number; keep: boolean }

export class Renderer {
    readonly gl: WebGL2RenderingContext;
    private readonly canvas: HTMLCanvasElement;
    private readonly programs: Record<"solid" | "bitmap" | "gradient" | "quad" | "blur" | "glow" | "fade", Program>;
    private readonly vao: WebGLVertexArrayObject;
    private readonly quadVao: WebGLVertexArrayObject;
    private readonly images = new Map<number, WebGLTexture>();
    private readonly ramps = new Map<PaintDef, WebGLTexture>();
    private readonly free: Surface[] = [];
    private readonly samples: number;
    private w = 0;
    private h = 0;
    /** Target pixels per stage pixel, filters are scaled by it. */
    private scale = 1;
    private current: Program | undefined;
    private scene: Surface | undefined;
    /** The picture before a cut to black, only while it is needed. */
    private last: {w: number; h: number; tex: WebGLTexture; fbo: WebGLFramebuffer} | undefined;
    private fade: Fade | undefined;
    draws = 0;

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        const gl = this.gl = canvas.getContext("webgl2", {alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true})!;
        if (!gl) throw new Error("WebGL2 is not available");
        this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
        this.programs = {
            solid: this.program(VS_MESH, FS_SOLID), bitmap: this.program(VS_MESH, FS_BITMAP), gradient: this.program(VS_MESH, FS_GRADIENT),
            quad: this.program(VS_QUAD, FS_QUAD), blur: this.program(VS_QUAD, FS_BLUR), glow: this.program(VS_QUAD, FS_GLOW),
            fade: this.program(VS_QUAD, FS_FADE),
        };
        this.quadVao = gl.createVertexArray()!;
        this.vao = gl.createVertexArray()!;
        gl.bindVertexArray(this.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, assets.vertices, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.SHORT, false, 8, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 8, 4);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, assets.indices, gl.STATIC_DRAW);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }

    private program(vs: string, fs: string): Program {
        const {gl} = this, p = gl.createProgram()!;
        for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
            const s = gl.createShader(type)!;
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
            gl.attachShader(p, s);
        }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
        const u: Program["u"] = {};
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
            const n = gl.getActiveUniform(p, i)!.name;
            u[n] = gl.getUniformLocation(p, n);
        }
        return {p, u};
    }

    private use(p: Program): Program["u"] {
        if (this.current !== p) this.gl.useProgram((this.current = p).p);
        return p.u;
    }

    texture(w: number, h: number, data: ArrayBufferView | null = null): WebGLTexture {
        const {gl} = this, t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        this.filtering();
        return t;
    }

    private filtering(): void {
        const {gl} = this;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    framebuffer(tex: WebGLTexture): WebGLFramebuffer {
        const {gl} = this, f = gl.createFramebuffer()!;
        const old = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, old);
        return f;
    }

    // ------------------------------------------------------------ surfaces

    private createSurface(w: number, h: number): Surface {
        const {gl} = this, tex = this.texture(w, h), fbo = this.framebuffer(tex);
        const rb = gl.createRenderbuffer()!, msaa = gl.createFramebuffer()!;
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA8, w, h);
        const old = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        gl.bindFramebuffer(gl.FRAMEBUFFER, msaa);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
        gl.bindFramebuffer(gl.FRAMEBUFFER, old);
        return {w, h, tex, fbo, rb, msaa};
    }

    private acquire(w: number, h: number): Surface {
        const i = this.free.findIndex(s => s.w >= w && s.h >= h && s.w * s.h <= w * h * 4 + 65536);
        if (i >= 0) return this.free.splice(i, 1)[0];
        return this.createSurface(Math.ceil(w / 128) * 128, Math.ceil(h / 128) * 128);
    }

    private release(s: Surface): void {
        this.free.push(s);
        if (this.free.length > 12) this.deleteSurface(this.free.shift()!);
    }

    private deleteSurface(s: Surface): void {
        const {gl} = this;
        gl.deleteTexture(s.tex);
        gl.deleteFramebuffer(s.fbo);
        gl.deleteFramebuffer(s.msaa);
        gl.deleteRenderbuffer(s.rb);
    }

    /** Runs `f` with another render target and restores the previous one. */
    private target(fbo: WebGLFramebuffer | null, w: number, h: number, f: () => void): void {
        const {gl} = this, old = gl.getParameter(gl.FRAMEBUFFER_BINDING), {w: ow, h: oh} = this;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, w, h);
        this.w = w;
        this.h = h;
        f();
        gl.bindFramebuffer(gl.FRAMEBUFFER, old);
        this.w = ow;
        this.h = oh;
        gl.viewport(0, 0, ow, oh);
    }

    private clear(x: number, y: number, w: number, h: number, c: ArrayLike<number> = [0, 0, 0, 0]): void {
        const {gl} = this;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(x, y, w, h);
        gl.clearColor(c[0], c[1], c[2], c[3]);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.SCISSOR_TEST);
    }

    private resolve(s: Surface, w: number, h: number): void {
        const {gl} = this, old = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.msaa);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.fbo);
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, old);
    }

    // ------------------------------------------------------------ primitives

    private color(u: Program["u"], cx: Cx): void {
        const {gl} = this;
        gl.uniform4f(u.mulC, cx[0], cx[1], cx[2], cx[3]);
        gl.uniform4f(u.addC, cx[4] / 255, cx[5] / 255, cx[6] / 255, cx[7] / 255);
    }

    mesh(mesh: Mesh | undefined, m: Mat, cx: Cx): void {
        if (!mesh) return;
        const {gl} = this, s = mesh.s;
        gl.bindVertexArray(this.vao);
        for (const [paint, , , first, count] of mesh.p) {
            let u: Program["u"];
            if (paint < 0) u = this.use(this.programs.solid);
            else {
                const f = mesh.f![paint], inv = invert(f.m);
                if (!inv) continue;
                gl.activeTexture(gl.TEXTURE0);
                if (f.k === "bitmap") {
                    u = this.use(this.programs.bitmap);
                    gl.bindTexture(gl.TEXTURE_2D, this.image(f.id));
                    gl.uniform1f(u.repeat, f.repeat ? 1 : 0);
                } else {
                    u = this.use(this.programs.gradient);
                    gl.bindTexture(gl.TEXTURE_2D, this.ramp(f));
                    gl.uniform1f(u.radial, f.radial ? 1 : 0);
                }
                gl.uniform4f(u.fill, inv[0] * s, inv[1] * s, inv[2] * s, inv[3] * s);
                gl.uniform2f(u.fillT, inv[4], inv[5]);
            }
            gl.uniform4f(u.m, m[0] * s, m[1] * s, m[2] * s, m[3] * s);
            gl.uniform4f(u.t, m[4], m[5], 2 / this.w, 2 / this.h);
            this.color(u, cx);
            gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4);
            this.draws++;
        }
    }

    private image(id: number): WebGLTexture {
        let t = this.images.get(id);
        if (!t) {
            const {gl} = this;
            t = gl.createTexture()!;
            gl.bindTexture(gl.TEXTURE_2D, t);
            const img = assets.images.get(id);
            if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            this.filtering();
            this.images.set(id, t);
        }
        return t;
    }

    private ramp(f: Extract<PaintDef, {k: "gradient"}>): WebGLTexture {
        let t = this.ramps.get(f);
        if (!t) {
            const d = new Uint8Array(1024);
            for (let i = 0; i < 256; i++) {
                let k = 0;
                while (k < f.stops.length - 1 && f.stops[k + 1][0] < i) k++;
                const [r0, a] = f.stops[k], [r1, b] = f.stops[Math.min(k + 1, f.stops.length - 1)];
                const x = r1 > r0 ? Math.min(1, Math.max(0, (i - r0) / (r1 - r0))) : 0;
                for (let c = 0; c < 4; c++) d[i * 4 + c] = Math.round(a[c] + (b[c] - a[c]) * x);
            }
            this.ramps.set(f, t = this.texture(256, 1, d));
        }
        return t;
    }

    /** Draws a part of a texture into the parallelogram that `m` makes of the unit square. */
    quad(tex: WebGLTexture, m: Mat, cx: Cx = IDENTITY_CX, uv: ArrayLike<number> = [0, 0, 1, 1]): void {
        const {gl} = this, u = this.use(this.programs.quad);
        this.color(u, cx);
        this.quadWith(u, tex, m, uv);
    }

    private quadWith(u: Program["u"], tex: WebGLTexture, m: Mat, uv: ArrayLike<number>): void {
        const {gl} = this;
        gl.bindVertexArray(this.quadVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform4f(u.m, m[0], m[1], m[2], m[3]);
        gl.uniform4f(u.t, m[4], m[5], 2 / this.w, 2 / this.h);
        gl.uniform4f(u.uv, uv[0], uv[1], uv[2], uv[3]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        this.draws++;
    }

    // ------------------------------------------------------------ display list

    /** `m` maps the parent's twips to target pixels. */
    node(n: Node, parent: Mat, parentCx: Cx): void {
        if (!n.visible) return;
        this.content(n, mul(parent, n.shownMatrix()), n === this.fade?.node ? parentCx : mulCx(parentCx, n.shownColor()));
    }

    private content(n: Node, m: Mat, cx: Cx): void {
        if (cx[3] <= 0 && cx[7] <= 0) return;
        if (n.filters) this.filtered(n, n.filters, m, cx);
        else this.plain(n, m, cx);
    }

    private outside(b: ArrayLike<number>, m: Mat): boolean {
        const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, hx = (b[2] - b[0]) / 2, hy = (b[3] - b[1]) / 2;
        const x = m[0] * cx + m[2] * cy + m[4], y = m[1] * cx + m[3] * cy + m[5];
        const ex = Math.abs(m[0] * hx) + Math.abs(m[2] * hy) + 1, ey = Math.abs(m[1] * hx) + Math.abs(m[3] * hy) + 1;
        return !(x + ex >= 0 && y + ey >= 0 && x - ex <= this.w && y - ey <= this.h);
    }

    private plain(n: Node, m: Mat, cx: Cx): void {
        if (n instanceof Container) {
            for (const c of n.children) this.node(c, m, cx);
        } else if (n instanceof ShapeNode) {
            if (!this.outside(n.def.b, m)) this.mesh(assets.meshes[n.meshKey], m, cx);
        } else if (n instanceof TextNode) {
            const base = mul(m, n.def.m);
            for (const r of n.def.runs) {
                const c = mulCx(cx, [r.c[0] / 255, r.c[1] / 255, r.c[2] / 255, r.c[3] / 255, 0, 0, 0, 0]), s = r.h / 20480;
                let x = r.x;
                for (let i = 0; i < r.g.length; i += 2) {
                    this.mesh(assets.meshes[`f${r.font}_${r.g[i]}`], mul(base, [s, 0, 0, s, x, r.y]), c);
                    x += r.g[i + 1];
                }
            }
        } else if (n instanceof EditNode) {
            n.sync();
            const d = n.def.c, c = mulCx(cx, [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255, 0, 0, 0, 0]);
            for (const g of n.layout.glyphs) this.mesh(assets.meshes[g.key], mul(m, [g.s, 0, 0, g.s, g.x, g.y]), c);
        } else if (n instanceof BitmapNode) {
            const t = n.bitmap.texture(this);
            if (t) this.quad(t, mul(m, [n.bitmap.width * 20, 0, 0, n.bitmap.height * 20, 0, 0]), cx);
        }
    }

    private filtered(n: Node, filters: Filter[], m: Mat, cx: Cx): void {
        // Blurred objects have no details that would need all pixels. The menus are full of large blurred shadows, in full size they would
        // take the graphics card several times longer than a room of the game.
        const least = Math.min(...filters.map(f => f.k === "blur" ? Math.min(f.x, f.y) : 0)) * this.scale;
        const less = Math.max(1, Math.min(4, Math.floor(least / 5)));
        if (less > 1) m = m.map(v => v / less);
        const box = n.bounds(m), scale = this.scale, k = this.scale = scale / less, tw = this.w / less, th = this.h / less;
        let px = 0, py = 0;
        for (const f of filters) {
            px += f.x * k * f.q / 2 + 2;
            py += f.y * k * f.q / 2 + 2;
        }
        const x0 = Math.floor(Math.max(box[0] - px, -px)), y0 = Math.floor(Math.max(box[1] - py, -py));
        const x1 = Math.ceil(Math.min(box[2] + px, tw + px)), y1 = Math.ceil(Math.min(box[3] + py, th + py));
        const w = x1 - x0, h = y1 - y0;
        if (!(w > 0 && h > 0) || w > 4096 || h > 4096) {
            this.scale = scale;
            return;
        }
        const {gl} = this;
        let a = this.acquire(w, h), b = this.acquire(w, h);
        this.target(a.msaa, a.w, a.h, () => {
            this.clear(0, 0, a.w, a.h);
            this.plain(n, [m[0], m[1], m[2], m[3], m[4] - x0, m[5] - y0], IDENTITY_CX);
        });
        this.resolve(a, a.w, a.h);
        const pass = (from: Surface, to: Surface, p: Program, set: (u: Program["u"]) => void) => this.target(to.fbo, to.w, to.h, () => {
            this.clear(0, 0, to.w, to.h);
            const u = this.use(p);
            set(u);
            gl.disable(gl.BLEND);
            this.quadWith(u, from.tex, [w, 0, 0, h, 0, 0], [0, 0, w / from.w, h / from.h]);
            gl.enable(gl.BLEND);
        });
        for (const f of filters) {
            const src = f.k === "glow" ? this.acquire(w, h) : undefined;
            if (src) pass(a, src, this.programs.quad, u => this.color(u, IDENTITY_CX));
            for (let i = 0; i < f.q; i++) for (const horizontal of [true, false]) {
                const width = Math.max(1, (horizontal ? f.x : f.y) * k);
                const from = a;
                pass(from, b, this.programs.blur, u => {
                    gl.uniform2f(u.dir, horizontal ? 1 / from.w : 0, horizontal ? 0 : 1 / from.h);
                    gl.uniform1f(u.width, width);
                });
                [a, b] = [b, a];
            }
            if (src && f.k === "glow") {
                const from = a;
                gl.activeTexture(gl.TEXTURE1);
                gl.bindTexture(gl.TEXTURE_2D, src.tex);
                pass(from, b, this.programs.glow, u => {
                    gl.uniform1i(u.src, 1);
                    gl.uniform4f(u.glow, f.c[0] / 255, f.c[1] / 255, f.c[2] / 255, f.c[3] / 255);
                    gl.uniform1f(u.strength, f.s);
                    gl.uniform1f(u.knockout, f.knockout ? 1 : 0);
                });
                [a, b] = [b, a];
                this.release(src);
            }
        }
        this.scale = scale;
        this.quad(a.tex, [w * less, 0, 0, h * less, x0 * less, y0 * less], cx, [0, 0, w / a.w, h / a.h]);
        this.release(a);
        this.release(b);
    }

    // ------------------------------------------------------------ frames and bitmaps

    /** Renders the stage; `view` maps stage twips to canvas pixels, only the rectangle `shown` of the canvas is filled. */
    frame(rootNode: Node, view: Mat, background: ArrayLike<number>, shown: [number, number, number, number], fade?: Fade): void {
        const {gl, canvas} = this, w = canvas.width, h = canvas.height;
        this.draws = 0;
        this.keepLast(fade, w, h);
        if (this.scene?.w !== w || this.scene.h !== h) {
            if (this.scene) this.deleteSurface(this.scene);
            this.scene = this.createSurface(w, h);
        }
        const s = this.scene;
        this.scale = Math.hypot(view[0], view[1]) * 20;
        this.target(s.msaa, w, h, () => {
            this.clear(0, 0, w, h, [background[0] / 255, background[1] / 255, background[2] / 255, 1]);
            tween.on = true;
            this.fade = fade;
            this.node(rootNode, view, IDENTITY_CX);
            this.fade = undefined;
            tween.on = false;
        });
        this.resolve(s, w, h);
        this.target(null, w, h, () => {
            // the canvas has its origin at the bottom
            this.clear(0, 0, w, h, [0, 0, 0, 1]);
            const [x0, y0, sw, sh] = shown;
            const m: Mat = [sw, 0, 0, -sh, x0, h - y0], uv = [x0 / w, y0 / h, (x0 + sw) / w, (y0 + sh) / h];
            if (!fade) return this.quad(s.tex, m, IDENTITY_CX, uv);
            const u = this.use(this.programs.fade);
            gl.uniform3f(u.fade, fade.level, this.last ? fade.old : 0, fade.white);
            gl.uniform1i(u.src, 1);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, this.last?.tex ?? s.tex);
            this.quadWith(u, s.tex, m, uv);
        });
        gl.flush();
    }

    /** Copies the last picture when a fade begins and frees the copy when it has gone dark. */
    private keepLast(fade: Fade | undefined, w: number, h: number): void {
        const {gl, scene, last} = this;
        if (last && (!fade?.old || fade.keep || last.w !== w || last.h !== h)) {
            gl.deleteTexture(last.tex);
            gl.deleteFramebuffer(last.fbo);
            this.last = undefined;
        }
        if (!fade?.keep || scene?.w !== w || scene.h !== h) return;
        const tex = this.texture(w, h), fbo = this.framebuffer(tex), old = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.fbo);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbo);
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, old);
        this.last = {w, h, tex, fbo};
    }

    /** BitmapData.draw(): `m` is in bitmap pixels. */
    drawInto(bmp: BitmapData, source: Node | BitmapData, m: Mat, cx: Cx): void {
        const fbo = bmp.framebuffer(this);
        if (!fbo) return;
        const isNode = "children" in source || "addBounds" in source;
        if (!isNode) {
            const t = (source as BitmapData).texture(this);
            if (t) this.target(fbo, bmp.width, bmp.height, () => this.quad(t, mul(m, [(source as BitmapData).width, 0, 0, (source as BitmapData).height, 0, 0]), cx));
            return;
        }
        const n = source as Node, t = mul(m, [0.05, 0, 0, 0.05, 0, 0]), box: Box = n.bounds(t);
        const x0 = Math.max(0, Math.floor(box[0]) - 1), y0 = Math.max(0, Math.floor(box[1]) - 1);
        const w = Math.min(bmp.width, Math.ceil(box[2]) + 1) - x0, h = Math.min(bmp.height, Math.ceil(box[3]) + 1) - y0;
        if (!(w > 0 && h > 0)) return;
        const s = this.acquire(w, h), scale = this.scale;
        this.scale = Math.hypot(m[0], m[1]);
        this.target(s.msaa, s.w, s.h, () => {
            this.clear(0, 0, w, h);
            // the own transform and visibility of the source are not applied
            const at: Mat = [t[0], t[1], t[2], t[3], t[4] - x0, t[5] - y0];
            if (n.filters) this.filtered(n, n.filters, at, cx);
            else this.plain(n, at, cx);
        });
        this.scale = scale;
        this.resolve(s, w, h);
        this.target(fbo, bmp.width, bmp.height, () => this.quad(s.tex, [w, 0, 0, h, x0, y0], IDENTITY_CX, [0, 0, w / s.w, h / s.h]));
        this.release(s);
    }

    fill(fbo: WebGLFramebuffer, w: number, h: number, rect: Box, c: number[]): void {
        this.target(fbo, w, h, () => this.clear(rect[0], rect[1], rect[2] - rect[0], rect[3] - rect[1], c));
    }

    copy(fbo: WebGLFramebuffer, w: number, h: number, tex: WebGLTexture, m: Mat, uv: number[], blend: boolean): void {
        const {gl} = this;
        this.target(fbo, w, h, () => {
            if (!blend) gl.disable(gl.BLEND);
            this.quad(tex, m, IDENTITY_CX, uv);
            gl.enable(gl.BLEND);
        });
    }

    read(fbo: WebGLFramebuffer, w: number, h: number): Uint8Array {
        const {gl} = this, d = new Uint8Array(w * h * 4);
        this.target(fbo, w, h, () => gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d));
        return d;
    }
}

export let renderer: Renderer;

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
    return renderer = new Renderer(canvas);
}
