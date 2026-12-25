// WebGL2 renderer. Vector shapes are drawn as triangles into multisampled targets, which gives the same
// coverage based antialiasing as the Flash rasterizer. Colors are premultiplied, rows go from top to bottom.
//
// The display list is first written down as a list of drawings. What is the same as in the last picture stays where it is, only the
// areas with a difference are drawn again, and nothing at all if there is none. Blurred objects are kept as textures until they change.
import type {BitmapData} from "./bitmap";
import type {Box, Cx, Mat} from "./geom";
import {emptyBox, IDENTITY_CX, invert, mul, mulCx} from "./geom";
import type {Node} from "./display";
import {BitmapNode, Container, EditNode, ShapeNode, TextNode, doorway, tween} from "./display";
import type {Filter, Mesh, PaintDef} from "./library";
import {assets, isThere, unpack} from "./library";
import {STRIDE} from "./pack";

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
interface Surface { w: number; h: number; tex: WebGLTexture; fbo: WebGLFramebuffer }
/** A piece of a picture and its place in the tile it is drawn into. */
interface Piece { r: Box; x: number; y: number }
/** A multisampled target of a fixed size and the textures it is resolved to. */
interface Tile { msaa: WebGLFramebuffer; sheets: Surface[] }

/** A fade of the whole screen: `level` of the new picture, `old` of the one before the cut; `keep` marks the first picture after the cut. */
export interface Fade { node: Node; level: number; old: number; white: number; keep: boolean }

/** One drawing: a mesh, or a texture in the parallelogram that `m` makes of the unit square. */
interface Op {
    /** The object it belongs to and its number there, to find it again in the next picture. */
    node: Node;
    index: number;
    mesh: Mesh | undefined;
    tex: WebGLTexture | undefined;
    uv: ArrayLike<number>;
    /** Counts the changes of the texture. */
    version: number;
    bitmap: BitmapData | undefined;
    m: Mat;
    cx: Cx;
    /** Bounds in target pixels. */
    box: Box;
    /** The only part of the target where it is to be seen. */
    cut: Box | undefined;
}

/** The texture of an object with filters and what it was made of. */
interface Filtered { ops: Op[]; filters: Filter[]; scale: number; part: Box; surface: Surface; version: number; used: number }

/** Vertex and index buffers for a part of the meshes, `used` of both. */
interface Page { vao: WebGLVertexArrayObject; vertices: WebGLBuffer; indices: WebGLBuffer; used: [number, number] }
interface Geometry { vao: WebGLVertexArrayObject; type: number; size: number; first: number }

const WHOLE: ArrayLike<number> = [0, 0, 1, 1];
/** Sizes of the multisampled targets. A target for the whole screen would take 100 MB and more, large areas are drawn in several pieces. */
const TILES = [256, 512, 1024], LARGEST = TILES[TILES.length - 1];
/** Textures with pieces that are filled before they are used. */
const SHEETS = 2;
/** Vertices and indices in one page of the geometry, and how many pages there may be. */
const PAGE: [number, number] = [65536, 262144], PAGES = 40;
/** Most areas to draw in one picture. */
const MOST = 20;
/** Pictures after which an unused blurred object is dropped. */
const FORGET = 240;

const same = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => {
    if (a === b) return true;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
};
const sameOp = (a: Op, b: Op): boolean => a.mesh === b.mesh && a.tex === b.tex && a.version === b.version && same(a.m, b.m) && same(a.cx, b.cx) && same(a.uv, b.uv)
    && (a.cut === b.cut || !!a.cut && !!b.cut && same(a.cut, b.cut));
const sameFilters = (a: Filter[], b: Filter[]): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);
const area = (b: Box): number => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const join = (a: Box, b: Box): Box => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
const cross = (a: Box, b: Box): Box => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const meets = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** Bounds of the parallelogram that `m` makes of `b`. */
function boundsOf(b: ArrayLike<number>, m: Mat): Box {
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, hx = (b[2] - b[0]) / 2, hy = (b[3] - b[1]) / 2;
    const x = m[0] * cx + m[2] * cy + m[4], y = m[1] * cx + m[3] * cy + m[5];
    const ex = Math.abs(m[0] * hx) + Math.abs(m[2] * hy), ey = Math.abs(m[1] * hx) + Math.abs(m[3] * hy);
    return [x - ex, y - ey, x + ex, y + ey];
}

const meshBounds = new Map<Mesh, Box>();
function boundsOfMesh(mesh: Mesh): Box {
    let b = meshBounds.get(mesh);
    if (!b) {
        b = emptyBox();
        const {positions: p} = unpack(mesh);
        for (let i = 0; i < p.length; i += 4) {
            if (p[i] < b[0]) b[0] = p[i];
            if (p[i] > b[2]) b[2] = p[i];
            if (p[i + 1] < b[1]) b[1] = p[i + 1];
            if (p[i + 1] > b[3]) b[3] = p[i + 1];
        }
        b = b.map(v => v * mesh.s) as Box;
        meshBounds.set(mesh, b);
    }
    return b;
}

/** Cells in a row of `cells`. */
const CELLS = 32;
const meshCells = new Map<Mesh, Uint8Array>();
/** Which cells of a grid over the bounds of a mesh have a part of it. The frame around the screen, for example, is empty in the middle. */
function cellsOf(mesh: Mesh): Uint8Array {
    let cells = meshCells.get(mesh);
    if (cells) return cells;
    meshCells.set(mesh, cells = new Uint8Array(CELLS * CELLS));
    const {positions: p, indices} = unpack(mesh), b = boundsOfMesh(mesh).map(v => v / mesh.s), kx = CELLS / (b[2] - b[0]), ky = CELLS / (b[3] - b[1]);
    const cell = (v: number) => Math.min(CELLS - 1, Math.max(0, Math.floor(v)));
    for (let i = 0; i < indices.length; i += 3) {
        const t = [0, 1, 2].map(k => indices[i + k] * 4).map(at => [(p[at] - b[0]) * kx, (p[at + 1] - b[1]) * ky]);
        const xs = t.map(q => q[0]), ys = t.map(q => q[1]);
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map(cell);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            if (cells[y * CELLS + x]) continue;
            // a cell is outside if all of it is beyond one side of the triangle
            const outside = t.some((a, k) => {
                const c = t[(k + 1) % 3], d = t[(k + 2) % 3], nx = c[1] - a[1], ny = a[0] - c[0], third = nx * (d[0] - a[0]) + ny * (d[1] - a[1]);
                const mid = nx * (x + 0.5 - a[0]) + ny * (y + 0.5 - a[1]), reach = (Math.abs(nx) + Math.abs(ny)) * 0.51;
                return third > 0 ? mid + reach < 0 : third < 0 ? mid - reach > 0 : false;
            });
            if (!outside) cells[y * CELLS + x] = 1;
        }
    }
    return cells;
}

/** Whether a drawing that is much larger than the area `r` has anything there. */
function reaches(o: Op, r: Box): boolean {
    if (o.bitmap) return meets(boundsOf(o.bitmap.used, o.m), [r[0] - 2, r[1] - 2, r[2] + 2, r[3] + 2]);
    const inv = o.mesh && area(o.box) > 4 * area(r) ? invert(o.m) : undefined;
    if (!inv) return true;
    const b = boundsOfMesh(o.mesh!), part = boundsOf([r[0] - 1, r[1] - 1, r[2] + 1, r[3] + 1], inv), cells = cellsOf(o.mesh!);
    const kx = CELLS / (b[2] - b[0]), ky = CELLS / (b[3] - b[1]);
    const x0 = Math.max(0, Math.floor((part[0] - b[0]) * kx)), x1 = Math.min(CELLS - 1, Math.floor((part[2] - b[0]) * kx));
    const y0 = Math.max(0, Math.floor((part[1] - b[1]) * ky)), y1 = Math.min(CELLS - 1, Math.floor((part[3] - b[1]) * ky));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (cells[y * CELLS + x]) return true;
    return false;
}

export class Renderer {
    readonly gl: WebGL2RenderingContext;
    private readonly canvas: HTMLCanvasElement;
    private readonly programs: Record<"solid" | "bitmap" | "gradient" | "quad" | "blur" | "glow" | "fade", Program>;
    private readonly quadVao: WebGLVertexArrayObject;
    private readonly images = new Map<number, WebGLTexture>();
    private readonly ramps = new Map<PaintDef, WebGLTexture>();
    private readonly free: Surface[] = [];
    private readonly tiles = new Map<number, Tile>();
    private readonly samples: number;
    private pages: Page[] = [];
    private geometries = new Map<Mesh, Geometry>();
    private blurred = new Map<Node, Filtered>();
    /** The current target or the part of it that is drawn. */
    private x = 0;
    private y = 0;
    private w = 0;
    private h = 0;
    /** Target pixels per stage pixel, filters are scaled by it. */
    private scale = 1;
    /** A mesh was left out because its geometry has not been loaded yet. */
    private isIncomplete = false;
    /** Where drawings can be seen, undefined if all of them are needed. */
    private clip: Box | undefined;
    /** The part of the target that the next drawings are limited to. */
    private cut: Box | undefined;
    private current: Program | undefined;
    /** The drawings in the last picture. The canvas keeps it, there is a copy without the fade only while the screen fades. */
    private ops: Op[] | undefined;
    private scene: Surface | undefined;
    private fade: Fade | undefined;
    private shown = "";
    /** The picture before a cut to black, only while it is needed. */
    private last: Surface | undefined;
    private picture = 0;
    /** Work for the last picture: draw calls, and the part of the screen that was drawn again. */
    draws = 0;
    drawn = 0;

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
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        return f;
    }

    // ------------------------------------------------------------ surfaces

    private surface(w: number, h: number): Surface {
        const tex = this.texture(w, h);
        return {w, h, tex, fbo: this.framebuffer(tex)};
    }

    private drop(s: Surface | undefined): void {
        if (!s) return;
        this.gl.deleteTexture(s.tex);
        this.gl.deleteFramebuffer(s.fbo);
    }

    private acquire(w: number, h: number): Surface {
        const i = this.free.findIndex(s => s.w >= w && s.h >= h && s.w * s.h <= w * h * 2 + 65536);
        return i >= 0 ? this.free.splice(i, 1)[0] : this.surface(Math.ceil(w / 64) * 64, Math.ceil(h / 64) * 64);
    }

    private release(s: Surface): void {
        this.free.push(s);
        if (this.free.length > 4) this.drop(this.free.shift());
    }

    private tile(size: number): Tile {
        let t = this.tiles.get(size);
        if (!t) {
            const {gl} = this, rb = gl.createRenderbuffer()!, msaa = gl.createFramebuffer()!;
            gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA8, size, size);
            gl.bindFramebuffer(gl.FRAMEBUFFER, msaa);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
            this.tiles.set(size, t = {msaa, sheets: []});
        }
        return t;
    }

    /** Every drawing begins with this, nobody relies on the target that was set before. */
    private target(fbo: WebGLFramebuffer | null, w: number, h: number): void {
        this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, fbo);
        this.part(0, 0, w, h);
    }

    /** Limits the next drawings to a part of the target, which becomes their origin. */
    private part(x: number, y: number, w: number, h: number): void {
        this.gl.viewport(x, y, w, h);
        [this.x, this.y, this.w, this.h] = [x, y, w, h];
    }

    private clear(c: ArrayLike<number>, x?: number, y = 0, w = 0, h = 0): void {
        const {gl} = this;
        gl.clearColor(c[0], c[1], c[2], c[3]);
        if (x !== undefined) {
            gl.enable(gl.SCISSOR_TEST);
            gl.scissor(x, y, w, h);
        }
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (x !== undefined) gl.disable(gl.SCISSOR_TEST);
    }

    // ------------------------------------------------------------ geometry

    private page(vertices: number, indices: number, size: number): Page {
        const {gl} = this, page: Page = {vao: gl.createVertexArray()!, vertices: gl.createBuffer()!, indices: gl.createBuffer()!, used: [0, 0]};
        gl.bindVertexArray(page.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, page.vertices);
        gl.bufferData(gl.ARRAY_BUFFER, vertices * 8, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.SHORT, false, 8, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 8, 4);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, page.indices);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices * size, gl.STATIC_DRAW);
        this.pages.push(page);
        return page;
    }

    /** Copies a mesh to the graphics card when it is drawn for the first time. Most of the 5000 meshes are never seen in one game. */
    private geometry(mesh: Mesh): Geometry {
        let g = this.geometries.get(mesh);
        if (g) return g;
        const {gl} = this, from = unpack(mesh), nv = from.positions.length / 4, ni = from.indices.length, large = nv > PAGE[0] || ni > PAGE[1];
        if (this.pages.length >= PAGES) {
            for (const p of this.pages) {
                gl.deleteVertexArray(p.vao);
                gl.deleteBuffer(p.vertices);
                gl.deleteBuffer(p.indices);
            }
            this.pages = [];
            this.geometries.clear();
        }
        let page = this.pages.at(-1);
        if (large) page = this.page(nv, ni, 4);
        else if (!page || page.used[0] + nv > PAGE[0] || page.used[1] + ni > PAGE[1]) page = this.page(PAGE[0], PAGE[1], 2);
        const [v0, i0] = page.used, indices = new (large ? Uint32Array : Uint16Array)(from.indices), size = indices.BYTES_PER_ELEMENT;
        for (let i = 0; v0 && i < ni; i++) indices[i] += v0;
        gl.bindVertexArray(page.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, page.vertices);
        gl.bufferSubData(gl.ARRAY_BUFFER, v0 * STRIDE, from.vertices);
        gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, i0 * size, indices);
        // nothing else fits into a page of its own
        page.used = large ? [Infinity, Infinity] : [v0 + nv, i0 + ni];
        this.geometries.set(mesh, g = {vao: page.vao, type: large ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, size, first: i0});
        return g;
    }

    // ------------------------------------------------------------ primitives

    private color(u: Program["u"], cx: Cx): void {
        const {gl} = this;
        gl.uniform4f(u.mulC, cx[0], cx[1], cx[2], cx[3]);
        gl.uniform4f(u.addC, cx[4] / 255, cx[5] / 255, cx[6] / 255, cx[7] / 255);
    }

    private mesh(mesh: Mesh, m: Mat, cx: Cx, x: number, y: number): void {
        const {gl} = this, s = mesh.s, g = this.geometry(mesh);
        gl.bindVertexArray(g.vao);
        let first = g.first;
        for (const [paint, , count] of mesh.p) {
            const start = first;
            first += count;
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
            gl.uniform4f(u.t, m[4] - x, m[5] - y, 2 / this.w, 2 / this.h);
            this.color(u, cx);
            gl.drawElements(gl.TRIANGLES, count, g.type, start * g.size);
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
            // the graphics card has it now, the picture around the game alone takes 36 MB
            img?.close();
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

    private quad(u: Program["u"], tex: WebGLTexture, m: Mat, uv: ArrayLike<number>, x = 0, y = 0): void {
        const {gl} = this;
        gl.bindVertexArray(this.quadVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform4f(u.m, m[0], m[1], m[2], m[3]);
        gl.uniform4f(u.t, m[4] - x, m[5] - y, 2 / this.w, 2 / this.h);
        gl.uniform4f(u.uv, uv[0], uv[1], uv[2], uv[3]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        this.draws++;
    }

    /** Draws a part of a texture into the parallelogram that `m` makes of the unit square. */
    private picturePart(tex: WebGLTexture, m: Mat, cx: Cx = IDENTITY_CX, uv: ArrayLike<number> = WHOLE, x = 0, y = 0): void {
        const u = this.use(this.programs.quad);
        this.color(u, cx);
        this.quad(u, tex, m, uv, x, y);
    }

    /** Draws everything that touches the area `r` into the current target, whose origin is the corner of `r`. */
    private run(ops: Op[], r: Box): void {
        const {gl} = this;
        for (const o of ops) {
            if (!meets(o.box, r) || !reaches(o, r)) continue;
            if (o.cut) {
                const c = cross(o.cut, r);
                gl.enable(gl.SCISSOR_TEST);
                gl.scissor(this.x + c[0] - r[0], this.y + c[1] - r[1], c[2] - c[0], c[3] - c[1]);
            }
            if (o.mesh) this.mesh(o.mesh, o.m, o.cx, r[0], r[1]);
            else this.picturePart(o.tex!, o.m, o.cx, o.uv, r[0], r[1]);
            if (o.cut) gl.disable(gl.SCISSOR_TEST);
        }
    }

    /**
     * Draws areas (whole pixels) with smooth edges. A change of the target is expensive, so all of them are drawn next to each other into as
     * few tiles as possible, and `target` is set only when these are ready.
     */
    private paint(ops: Op[], areas: Box[], background: ArrayLike<number>, target: () => void, m: Mat, over = false): void {
        const {gl} = this;
        let rest: Box[] = [], ready: [Surface, Piece[]][] = [];
        for (const r of areas) for (let y = r[1]; y < r[3]; y += LARGEST) for (let x = r[0]; x < r[2]; x += LARGEST) {
            rest.push([x, y, Math.min(r[2], x + LARGEST), Math.min(r[3], y + LARGEST)]);
        }
        rest.sort((a, b) => b[3] - b[1] - a[3] + a[1]);
        while (rest.length) {
            let size = 0, pieces: Piece[] = [], left: Box[] = rest;
            for (size of TILES) {
                [pieces, left] = this.pack(rest, size);
                if (!left.length) break;
            }
            rest = left;
            const t = this.tile(size), sheet = t.sheets[ready.length] ??= this.surface(size, size);
            this.target(t.msaa, size, size);
            this.clear(background);
            for (const {r, x, y} of pieces) {
                this.part(x, y, r[2] - r[0], r[3] - r[1]);
                this.run(ops, r);
            }
            // the whole tile, that is faster than a part of it
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.msaa);
            gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sheet.fbo);
            gl.blitFramebuffer(0, 0, size, size, 0, 0, size, size, gl.COLOR_BUFFER_BIT, gl.NEAREST);
            gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
            ready.push([sheet, pieces]);
            if (rest.length && ready.length < SHEETS) continue;
            target();
            for (const [from, list] of ready) this.put(from, list, m, over);
            ready = [];
        }
    }

    /** Places in a square for areas that are sorted by their height, in rows, and the areas that have none. */
    private pack(areas: Box[], size: number): [Piece[], Box[]] {
        const pieces: Piece[] = [], left: Box[] = [];
        let x = 0, y = 0, row = 0;
        for (const r of areas) {
            const w = r[2] - r[0], h = r[3] - r[1];
            if (x + w > size && y + row + h <= size) [x, y, row] = [0, y + row, 0];
            if (x + w > size || y + h > size) {
                left.push(r);
                continue;
            }
            pieces.push({r, x, y});
            x += w;
            row = Math.max(row, h);
        }
        return [pieces, left];
    }

    /** Puts pieces into the current target in place of what is there or `over` it. `m` maps their pixels to those of the target. */
    private put(from: Surface, pieces: Piece[], m: Mat, over: boolean): void {
        const {gl} = this;
        if (!over) gl.disable(gl.BLEND);
        for (const {r, x, y} of pieces) {
            const w = r[2] - r[0], h = r[3] - r[1];
            this.picturePart(from.tex, mul(m, [w, 0, 0, h, r[0], r[1]]), IDENTITY_CX, [x / from.w, y / from.h, (x + w) / from.w, (y + h) / from.h]);
        }
        gl.enable(gl.BLEND);
    }

    // ------------------------------------------------------------ display list

    /** Writes down the drawings of an object; `parent` maps the parent's twips to target pixels. */
    private node(n: Node, parent: Mat, parentCx: Cx, out: Op[]): void {
        if (!n.visible) return;
        let cx = n === this.fade?.node ? parentCx : mulCx(parentCx, n.shownColor()), m = mul(parent, n.shownMatrix());
        if (n.look) [cx, m] = [mulCx(cx, n.look.cx), mul(m, n.look.m)];
        if (cx[3] <= 0 && cx[7] <= 0) return;
        if (n.filters) this.filtered(n, n.filters, m, cx, out);
        else this.plain(n, m, cx, out);
    }

    /** The same for an object that can be seen only in the area `area` of its parent. */
    private inside(area: Box | undefined, n: Node, parent: Mat, parentCx: Cx, out: Op[]): void {
        this.cut = area && boundsOf(area, parent).map(Math.round) as Box;
        this.node(n, parent, parentCx, out);
        this.cut = undefined;
    }

    private push(out: Op[], o: Omit<Op, "cut">): void {
        const {cut} = this, box = cut ? cross(o.box, cut) : o.box;
        if (!cut || meets(o.box, cut)) out.push({...o, box, cut});
    }

    private add(out: Op[], node: Node, index: number, m: Mat, cx: Cx, mesh: Mesh | undefined): void {
        if (!mesh) return;
        if (!isThere(mesh, false)) {
            // outside of the picture nobody misses it: the first frame of the movie has half of the game on it, all of that beside the stage
            if (node instanceof ShapeNode && this.clip && !meets(boundsOf(node.def.b, m), this.clip)) return;
            this.isIncomplete = !isThere(mesh);
            return;
        }
        const box = boundsOf(boundsOfMesh(mesh), m);
        if (!this.clip || meets(box, this.clip)) this.push(out, {node, index, mesh, tex: undefined, uv: WHOLE, version: 0, bitmap: undefined, m, cx, box});
    }

    private plain(n: Node, m: Mat, cx: Cx, out: Op[]): void {
        if (n instanceof Container) {
            for (const c of n.children) {
                const {isaac, area, copy, room} = doorway;
                if (c !== isaac) this.node(c, m, cx, out);
                else if (!copy) this.inside(area, c, m, cx, out);
                if (copy && c === room) this.inside(area, copy, mul(m, c.shownMatrix()), mulCx(cx, c.shownColor()), out);
            }
        } else if (n instanceof ShapeNode) {
            this.add(out, n, 0, m, cx, assets.meshes[n.meshKey]);
        } else if (n instanceof TextNode) {
            const base = mul(m, n.def.m);
            let index = 0;
            for (const r of n.def.runs) {
                const c = mulCx(cx, [r.c[0] / 255, r.c[1] / 255, r.c[2] / 255, r.c[3] / 255, 0, 0, 0, 0]), s = r.h / 20480;
                let x = r.x;
                for (let i = 0; i < r.g.length; i += 2) {
                    this.add(out, n, index++, mul(base, [s, 0, 0, s, x, r.y]), c, assets.meshes[`f${r.font}_${r.g[i]}`]);
                    x += r.g[i + 1];
                }
            }
        } else if (n instanceof EditNode) {
            n.sync();
            const d = n.def.c, c = mulCx(cx, [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255, 0, 0, 0, 0]);
            n.layout.glyphs.forEach((g, i) => this.add(out, n, i, mul(m, [g.s, 0, 0, g.s, g.x, g.y]), c, assets.meshes[g.key]));
        } else if (n instanceof BitmapNode && !n.bitmap.empty) {
            const {bitmap} = n, at = mul(m, [bitmap.width * 20, 0, 0, bitmap.height * 20, 0, 0]), box = boundsOf(WHOLE, at);
            const tex = !this.clip || meets(box, this.clip) ? bitmap.texture(this) : undefined;
            if (tex) this.push(out, {node: n, index: 0, mesh: undefined, tex, uv: WHOLE, version: bitmap.version, bitmap, m: at, cx, box});
        }
    }

    /** An object with filters becomes a texture, which is made again only when something in it has changed. */
    private filtered(n: Node, filters: Filter[], m: Mat, cx: Cx, out: Op[]): void {
        // Blurred objects have no details that would need all pixels or smooth edges.
        const least = Math.min(...filters.map(f => f.k === "blur" ? Math.min(f.x, f.y) : 0)) * this.scale;
        const less = Math.max(1, Math.min(4, Math.floor(least / 5))), k = this.scale / less, ops: Op[] = [], {clip, scale, cut} = this;
        // without the position, so that the texture stays the same while the object moves
        this.clip = this.cut = undefined;
        this.scale = k;
        this.plain(n, [m[0] / less, m[1] / less, m[2] / less, m[3] / less, 0, 0], IDENTITY_CX, ops);
        this.clip = clip;
        this.scale = scale;
        this.cut = cut;
        if (!ops.length) return;
        let px = 0, py = 0;
        for (const f of filters) {
            px += f.x * k * f.q / 2 + 2;
            py += f.y * k * f.q / 2 + 2;
        }
        const b = ops.reduce((a, o) => join(a, o.box), emptyBox());
        let part: Box = [Math.floor(b[0] - px), Math.floor(b[1] - py), Math.ceil(b[2] + px), Math.ceil(b[3] + py)];
        if (clip) {
            const seen: Box = [Math.floor((clip[0] - m[4]) / less - px), Math.floor((clip[1] - m[5]) / less - py), Math.ceil((clip[2] - m[4]) / less + px), Math.ceil((clip[3] - m[5]) / less + py)];
            if (!meets(part, seen)) return;
            // much more than the screen, only a part of it is made
            if (area(part) > 2 * area(seen)) part = cross(part, seen);
        }
        const w = part[2] - part[0], h = part[3] - part[1];
        if (!(w > 0 && h > 0) || w > 4096 || h > 4096) return;
        let f = this.blurred.get(n);
        if (!f || f.scale !== k || !same(f.part, part) || !sameFilters(f.filters, filters) || f.ops.length !== ops.length || !f.ops.every((o, i) => sameOp(o, ops[i]))) {
            let surface = f?.surface;
            if (!surface || surface.w < w || surface.h < h || surface.w * surface.h > w * h * 2 + 65536) {
                if (surface) this.release(surface);
                surface = this.acquire(w, h);
            }
            surface = this.filter(ops, filters, part, k, surface);
            this.blurred.set(n, f = {ops, filters, scale: k, part, surface, version: (f?.version ?? 0) + 1, used: 0});
        }
        f.used = this.picture;
        const at: Mat = [w * less, 0, 0, h * less, part[0] * less + m[4], part[1] * less + m[5]];
        this.push(out, {node: n, index: -1, mesh: undefined, tex: f.surface.tex, uv: [0, 0, w / f.surface.w, h / f.surface.h], version: f.version, bitmap: undefined, m: at, cx, box: boundsOf(WHOLE, at)});
    }

    /** Draws the area `part` with filters into `a` or a new surface and returns the one with the result. */
    private filter(ops: Op[], filters: Filter[], part: Box, k: number, a: Surface): Surface {
        const {gl} = this, w = part[2] - part[0], h = part[3] - part[1];
        let b = this.acquire(w, h);
        if (filters.some(f => f.k !== "blur" || Math.min(f.x, f.y) * k < 4)) {
            const to = a;
            this.target(a.fbo, a.w, a.h);
            this.clear([0, 0, 0, 0]);
            this.paint(ops, [part], [0, 0, 0, 0], () => this.target(to.fbo, to.w, to.h), [1, 0, 0, 1, -part[0], -part[1]]);
        } else {
            this.target(a.fbo, a.w, a.h);
            this.clear([0, 0, 0, 0]);
            this.part(0, 0, w, h);
            this.run(ops, part);
        }
        const pass = (from: Surface, to: Surface, p: Program, set: (u: Program["u"]) => void) => {
            this.target(to.fbo, to.w, to.h);
            this.clear([0, 0, 0, 0]);
            const u = this.use(p);
            set(u);
            gl.disable(gl.BLEND);
            this.quad(u, from.tex, [w, 0, 0, h, 0, 0], [0, 0, w / from.w, h / from.h]);
            gl.enable(gl.BLEND);
        };
        for (const f of filters) {
            const src = f.k === "glow" ? this.acquire(w, h) : undefined;
            if (src) pass(a, src, this.programs.quad, u => this.color(u, IDENTITY_CX));
            for (let i = 0; i < f.q; i++) for (const horizontal of [true, false]) {
                const width = Math.max(1, (horizontal ? f.x : f.y) * k), from = a;
                pass(from, b, this.programs.blur, u => {
                    gl.uniform2f(u.dir, horizontal ? 1 / from.w : 0, horizontal ? 0 : 1 / from.h);
                    gl.uniform1f(u.width, width);
                });
                [a, b] = [b, a];
            }
            if (src && f.k === "glow") {
                gl.activeTexture(gl.TEXTURE1);
                gl.bindTexture(gl.TEXTURE_2D, src.tex);
                pass(a, b, this.programs.glow, u => {
                    gl.uniform1i(u.src, 1);
                    gl.uniform4f(u.glow, f.c[0] / 255, f.c[1] / 255, f.c[2] / 255, f.c[3] / 255);
                    gl.uniform1f(u.strength, f.s);
                    gl.uniform1f(u.knockout, f.knockout ? 1 : 0);
                });
                [a, b] = [b, a];
                this.release(src);
            }
        }
        this.release(b);
        return a;
    }

    /** Drops the textures of blurred objects that are not shown any more. */
    private sweep(): void {
        for (const [n, f] of this.blurred) if (n.removed || this.picture - f.used > FORGET) {
            this.drop(f.surface);
            this.blurred.delete(n);
        }
    }

    // ------------------------------------------------------------ frames

    /** The next picture is drawn from scratch, for the tests. */
    reset(): void {
        this.ops = undefined;
        for (const f of this.blurred.values()) this.drop(f.surface);
        this.blurred.clear();
    }

    /** Areas in which the new drawings differ from the last ones, in whole pixels. */
    private changes(ops: Op[], all: Box): Box[] {
        const old = this.ops;
        if (!old) return [all];
        const dirty: Box[] = [], mark = (b: Box) => {
            const r = cross([Math.floor(b[0]) - 1, Math.floor(b[1]) - 1, Math.ceil(b[2]) + 1, Math.ceil(b[3]) + 1], all);
            if (r[0] < r[2] && r[1] < r[3]) dirty.push(r);
        };
        let from = 0, a = old.length, b = ops.length;
        while (from < a && from < b && sameOp(old[from], ops[from])) from++;
        while (a > from && b > from && sameOp(old[a - 1], ops[b - 1])) {
            a--;
            b--;
        }
        // Drawings that are the same and in the same order stay. An object is found again by its first drawing in the list.
        const first = new Map<Node, number>(), kept = new Set<number>();
        for (let i = a - 1; i >= from; i--) first.set(old[i].node, i);
        let at = from - 1;
        for (let i = from; i < b; i++) {
            const o = ops[i], start = first.get(o.node), k = start === undefined ? -1 : start + o.index - old[start].index, was = k > at && k < a ? old[k] : undefined;
            if (was && was.node === o.node && was.index === o.index) {
                if (sameOp(was, o)) {
                    at = k;
                    kept.add(k);
                    continue;
                }
                // the same picture with some new spots
                const spots = o.bitmap && was.bitmap === o.bitmap && was.tex === o.tex && same(was.m, o.m) && same(was.cx, o.cx) ? o.bitmap.since(was.version) : undefined;
                if (spots) {
                    at = k;
                    kept.add(k);
                    for (const s of spots) mark(boundsOf(s, o.m));
                    continue;
                }
            }
            mark(o.box);
        }
        for (let i = from; i < a; i++) if (!kept.has(i)) mark(old[i].box);
        return this.merge(dirty, all);
    }

    /** Joins areas as long as that adds little to draw. The ones that are left may overlap, each has all of the picture in it. */
    private merge(list: Box[], all: Box): Box[] {
        const out: Box[] = [];
        for (let r of list) {
            for (let i = 0; i < out.length;) {
                const u = join(out[i], r);
                if (area(u) <= 1.1 * (area(out[i]) + area(r))) {
                    out.splice(i, 1);
                    r = u;
                    i = 0;
                } else i++;
            }
            out.push(r);
        }
        while (out.length > MOST) {
            let best = [0, 1], cost = Infinity;
            for (let i = 0; i < out.length; i++) for (let j = 0; j < i; j++) {
                const c = area(join(out[i], out[j])) - area(out[i]) - area(out[j]);
                if (c < cost) [best, cost] = [[j, i], c];
            }
            const r = join(out[best[0]], out[best[1]]);
            out.splice(best[1], 1);
            out.splice(best[0], 1);
            // the joined area may cover others now
            return this.merge([r, ...out], all);
        }
        return out.reduce((s, r) => s + area(r), 0) > 0.7 * area(all) ? [all] : out;
    }

    /**
     * Shows the stage; `view` maps stage twips to canvas pixels. As long as the geometry of something in it is missing, the last picture stays and
     * the answer is false.
     */
    frame(rootNode: Node, view: Mat, background: ArrayLike<number>, fade?: Fade): boolean {
        const {width: w, height: h} = this.canvas, all: Box = [0, 0, w, h], size = `${w} ${h}`;
        this.draws = this.drawn = 0;
        this.picture++;
        if (this.shown !== size) {
            this.shown = size;
            this.drop(this.last);
            this.drop(this.scene);
            this.ops = this.last = this.scene = undefined;
        }
        this.keepLast(fade, w, h);
        const ops: Op[] = [];
        this.scale = Math.hypot(view[0], view[1]) * 20;
        this.clip = all;
        this.fade = fade;
        this.isIncomplete = false;
        tween.on = true;
        this.node(rootNode, view, IDENTITY_CX, ops);
        tween.on = false;
        this.fade = this.clip = undefined;
        if (this.isIncomplete) return false;
        const areas = this.changes(ops, all), color = [background[0] / 255, background[1] / 255, background[2] / 255, 1];
        this.ops = ops;
        for (const r of areas) this.drawn += area(r) / area(all);
        if (this.picture % 60 === 0) this.sweep();
        // the canvas has its origin at the bottom
        const flip: Mat = [1, 0, 0, -1, 0, h];
        if (!fade && !this.scene) {
            this.paint(ops, areas, color, () => this.target(null, w, h), flip);
        } else {
            const scene = this.scene ??= this.taken(w, h);
            this.paint(ops, areas, color, () => this.target(scene.fbo, w, h), [1, 0, 0, 1, 0, 0]);
            this.present(scene, mul(flip, [w, 0, 0, h, 0, 0]), fade);
            if (!fade) {
                this.drop(scene);
                this.scene = undefined;
            }
        }
        this.gl.flush();
        return true;
    }

    /** Shows the copy of the picture, with the fade or without it. */
    private present(scene: Surface, m: Mat, fade: Fade | undefined): void {
        const {gl, canvas} = this;
        this.target(null, canvas.width, canvas.height);
        gl.disable(gl.BLEND);
        if (fade) {
            const u = this.use(this.programs.fade);
            gl.uniform3f(u.fade, fade.level, this.last ? fade.old : 0, fade.white);
            gl.uniform1i(u.src, 1);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, this.last?.tex ?? scene.tex);
            this.quad(u, scene.tex, m, WHOLE);
        } else this.picturePart(scene.tex, m);
        gl.enable(gl.BLEND);
    }

    /** A copy of the picture on the canvas. */
    private taken(w: number, h: number): Surface {
        const {gl} = this, s = this.surface(w, h);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.fbo);
        gl.blitFramebuffer(0, h, w, 0, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        return s;
    }

    /** Copies the last picture when a fade begins and frees the copy when it has gone dark. */
    private keepLast(fade: Fade | undefined, w: number, h: number): void {
        if (this.last && (!fade?.old || fade.keep)) {
            this.drop(this.last);
            this.last = undefined;
        }
        if (!fade?.keep || !this.ops) return;
        // while the screen still fades, the canvas has the picture with that fade
        this.last = this.scene ?? this.taken(w, h);
        if (this.scene) this.scene = this.ops = undefined;
    }

    // ------------------------------------------------------------ bitmaps

    /** BitmapData.draw(): `m` is in bitmap pixels. */
    drawInto(bmp: BitmapData, source: Node | BitmapData, m: Mat, cx: Cx): void {
        const isNode = "children" in source || "addBounds" in source, {res} = bmp, to = {w: bmp.texWidth, h: bmp.texHeight}, all: Box = [0, 0, to.w, to.h];
        if (res !== 1) m = mul([res, 0, 0, res, 0, 0], m);
        if (!isNode) {
            const from = source as BitmapData, tex = from.empty ? undefined : from.texture(this), fbo = tex && bmp.framebuffer(this);
            if (!fbo) return;
            const at = mul(m, [from.width, 0, 0, from.height, 0, 0]);
            this.target(fbo, to.w, to.h);
            this.picturePart(tex, at, cx);
            bmp.touch(cross(boundsOf(WHOLE, at), all));
            return;
        }
        const n = source as Node, ops: Op[] = [], {scale} = this;
        this.scale = Math.hypot(m[0], m[1]);
        this.clip = all;
        // the own transform and visibility of the source are not applied
        const at = mul(m, [0.05, 0, 0, 0.05, 0, 0]);
        this.isIncomplete = false;
        if (n.filters) this.filtered(n, n.filters, at, cx, ops);
        else this.plain(n, at, cx, ops);
        this.clip = undefined;
        this.scale = scale;
        // a bitmap is not drawn again, see `waitInTheDark` in src/loading.ts
        if (this.isIncomplete) console.error("A drawing in a bitmap has not been loaded yet");
        const b = ops.reduce((a, o) => join(a, o.box), emptyBox());
        const r = cross([Math.floor(b[0]) - 1, Math.floor(b[1]) - 1, Math.ceil(b[2]) + 1, Math.ceil(b[3]) + 1], all);
        const fbo = r[0] < r[2] && r[1] < r[3] ? bmp.framebuffer(this) : undefined;
        if (!fbo) return;
        this.paint(ops, [r], [0, 0, 0, 0], () => this.target(fbo, to.w, to.h), [1, 0, 0, 1, 0, 0], true);
        bmp.touch(r);
    }

    fill(fbo: WebGLFramebuffer, w: number, h: number, rect: Box, c: number[]): void {
        this.target(fbo, w, h);
        this.clear(c, rect[0], rect[1], rect[2] - rect[0], rect[3] - rect[1]);
    }

    copy(fbo: WebGLFramebuffer, w: number, h: number, tex: WebGLTexture, m: Mat, uv: number[], blend: boolean): void {
        const {gl} = this;
        this.target(fbo, w, h);
        if (!blend) gl.disable(gl.BLEND);
        this.picturePart(tex, m, IDENTITY_CX, uv);
        gl.enable(gl.BLEND);
    }

    read(fbo: WebGLFramebuffer | null, w: number, h: number): Uint8Array {
        const {gl} = this, d = new Uint8Array(w * h * 4);
        this.target(fbo, w, h);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
        return d;
    }

    /** The picture on the canvas, for the tests. */
    pixels(): Uint8Array {
        return this.read(null, this.canvas.width, this.canvas.height);
    }
}

export let renderer: Renderer;

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
    return renderer = new Renderer(canvas);
}
