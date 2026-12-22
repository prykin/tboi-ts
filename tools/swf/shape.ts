// SWF shape records -> filled regions and strokes -> triangle meshes.
//
// Flash fills are defined by edges that carry the fill on their left and right side. For every fill
// style the edges are re-chained into closed contours, flattened and tessellated with the even-odd rule.
// Neighbouring fills share exactly the same flattened points, so there are no seams under multisampling,
// which is how the Flash rasterizer behaves as well.
import libtess from "libtess";
import type {Node} from "./xml.ts";
import {bool, child, num} from "./xml.ts";

export type Mat = [number, number, number, number, number, number];
export type RGBA = [number, number, number, number];

export type Paint =
    | {k: "solid"; c: RGBA}
    | {k: "gradient"; radial: boolean; m: Mat; stops: [number, RGBA][]; spread: number}
    | {k: "bitmap"; id: number; m: Mat; repeat: boolean; smooth: boolean};

export interface Line { w: number; c: RGBA }

/** x0, y0, cx, cy, x1, y1; straight edges have cx = NaN. */
export type Edge = [number, number, number, number, number, number];

export interface Layer { fills: Paint[]; lines: Line[]; fillEdges: Map<number, Edge[]>; lineEdges: Map<number, Edge[]> }

/** `pts` are twips, `col` is RGBA per vertex, `paint` is -1 for plain vertex colours. */
export interface MeshPart { paint: number; pts: number[]; col: number[]; idx: number[] }
export interface Mesh { parts: MeshPart[]; paints: Paint[] }

const FLATNESS = 1; // twips

export function matrix(n: Node | undefined): Mat {
    if (!n) return [1, 0, 0, 1, 0, 0];
    return [num(n, "scaleX", 1), num(n, "rotateSkew0"), num(n, "rotateSkew1"), num(n, "scaleY", 1), num(n, "translateX"), num(n, "translateY")];
}

export function color(n: Node | undefined): RGBA {
    if (!n) return [0, 0, 0, 255];
    return [num(n, "red"), num(n, "green"), num(n, "blue"), num(n, "alpha", 255)];
}

export function parseFill(n: Node): Paint {
    const t = num(n, "fillStyleType");
    if (t === 0) return {k: "solid", c: color(child(n, "color"))};
    if (t === 0x10 || t === 0x12 || t === 0x13) {
        const g = child(n, "gradient")!;
        return {
            k: "gradient", radial: t !== 0x10, m: matrix(child(n, "gradientMatrix")), spread: num(g, "spreadMode"),
            stops: child(g, "gradientRecords")!.c.map(r => [num(r, "ratio"), color(child(r, "color"))]),
        };
    }
    if (t >= 0x40 && t <= 0x43)
        return {k: "bitmap", id: num(n, "bitmapId"), m: matrix(child(n, "bitmapMatrix")), repeat: t === 0x40 || t === 0x42, smooth: t < 0x42};
    throw new Error("Unknown fill type " + t);
}

function styles(n: Node): {fills: Paint[]; lines: Line[]} {
    const fa = child(n, "fillStyles"), la = child(n, "lineStyles");
    const fl = fa && child(fa, "fillStyles");
    const ll = la && (child(la, "lineStyles2")?.c.length ? child(la, "lineStyles2") : child(la, "lineStyles"));
    return {
        fills: (fl?.c ?? []).map(parseFill),
        lines: (ll?.c ?? []).map(l => ({w: num(l, "width"), c: color(child(l, "color"))})),
    };
}

export function parseLayers(shape: Node, defaults?: {fills: Paint[]; lines: Line[]}): Layer[] {
    const layers: Layer[] = [];
    const push = (s: {fills: Paint[]; lines: Line[]}) => {
        layers.push({...s, fillEdges: new Map(), lineEdges: new Map()});
        return layers[layers.length - 1];
    };
    let cur = push(defaults ?? styles(shape));
    let x = 0, y = 0, f0 = 0, f1 = 0, ls = 0;
    const add = (m: Map<number, Edge[]>, k: number, e: Edge) => {
        const l = m.get(k);
        if (l) l.push(e); else m.set(k, [e]);
    };
    const edge = (cx: number, cy: number, nx: number, ny: number) => {
        if (f0 !== f1) {
            if (f1) add(cur.fillEdges, f1, [x, y, cx, cy, nx, ny]);
            if (f0) add(cur.fillEdges, f0, [nx, ny, cx, cy, x, y]);
        }
        if (ls) add(cur.lineEdges, ls, [x, y, cx, cy, nx, ny]);
        x = nx;
        y = ny;
    };
    for (const r of child(shape, "shapeRecords")!.c) {
        switch (r.type) {
            case "StyleChangeRecord":
                if (bool(r, "stateNewStyles")) {
                    cur = push(styles(r));
                    f0 = f1 = ls = 0;
                }
                if (bool(r, "stateMoveTo")) {
                    x = num(r, "moveDeltaX");
                    y = num(r, "moveDeltaY");
                }
                if (bool(r, "stateFillStyle0")) f0 = num(r, "fillStyle0");
                if (bool(r, "stateFillStyle1")) f1 = num(r, "fillStyle1");
                if (bool(r, "stateLineStyle")) ls = num(r, "lineStyle");
                break;
            case "StraightEdgeRecord":
                edge(NaN, NaN, x + num(r, "deltaX"), y + num(r, "deltaY"));
                break;
            case "CurvedEdgeRecord": {
                const cx = x + num(r, "controlDeltaX"), cy = y + num(r, "controlDeltaY");
                edge(cx, cy, cx + num(r, "anchorDeltaX"), cy + num(r, "anchorDeltaY"));
                break;
            }
            case "EndShapeRecord":
                break;
            default:
                throw new Error("Unknown shape record " + r.type);
        }
    }
    return layers;
}

/** Appends the flattened edge without its first point. The subdivision does not depend on direction. */
function flattenInto(out: number[], e: Edge, tol: number): void {
    const [x0, y0, cx, cy, x1, y1] = e;
    if (cx === cx) {
        const n = Math.min(32, Math.ceil(Math.sqrt(Math.hypot(x0 - 2 * cx + x1, y0 - 2 * cy + y1) / (4 * tol))));
        for (let i = 1; i < n; i++) {
            const t = i / n, u = 1 - t;
            out.push(u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1);
        }
    }
    out.push(x1, y1);
}

function chain(edges: Edge[], tol: number): {pts: number[]; closed: boolean}[] {
    const starts = new Map<string, number[]>();
    edges.forEach((e, i) => {
        const k = e[0] + "," + e[1];
        const l = starts.get(k);
        if (l) l.push(i); else starts.set(k, [i]);
    });
    const used = new Uint8Array(edges.length);
    const res: {pts: number[]; closed: boolean}[] = [];
    for (let i = 0; i < edges.length; i++) {
        if (used[i]) continue;
        const first = edges[i];
        const pts = [first[0], first[1]];
        let cur = i;
        for (; ;) {
            used[cur] = 1;
            const e = edges[cur];
            flattenInto(pts, e, tol);
            if (e[4] === first[0] && e[5] === first[1]) break;
            let next = -1;
            const l = starts.get(e[4] + "," + e[5]);
            while (l && l.length) {
                const c = l.pop()!;
                if (!used[c]) {
                    next = c;
                    break;
                }
            }
            if (next < 0) break;
            cur = next;
        }
        const closed = pts[pts.length - 2] === pts[0] && pts[pts.length - 1] === pts[1];
        res.push({pts, closed});
    }
    return res;
}

const G = (libtess as any).gluEnum, W = (libtess as any).windingRule;

function tessellate(contours: number[][], winding: number): {pts: number[]; idx: number[]} {
    const t = new (libtess as any).GluTesselator();
    const pts: number[] = [];
    const idx: number[] = [];
    const seen = new Map<string, number>();
    t.gluTessCallback(G.GLU_TESS_VERTEX, (v: number[]) => {
        const k = v[0] + "," + v[1];
        let i = seen.get(k);
        if (i === undefined) {
            i = pts.length / 2;
            pts.push(v[0], v[1]);
            seen.set(k, i);
        }
        idx.push(i);
    });
    t.gluTessCallback(G.GLU_TESS_BEGIN, (type: number) => {
        if (type !== 4) throw new Error("Unexpected primitive " + type);
    });
    t.gluTessCallback(G.GLU_TESS_ERROR, (e: number) => {
        throw new Error("Tessellation error " + e);
    });
    t.gluTessCallback(G.GLU_TESS_COMBINE, (c: number[]) => [c[0], c[1], 0]);
    t.gluTessCallback(G.GLU_TESS_EDGE_FLAG, () => { /* forces independent triangles */ });
    t.gluTessNormal(0, 0, 1);
    t.gluTessProperty(G.GLU_TESS_WINDING_RULE, winding);
    t.gluTessBeginPolygon(null);
    for (const c of contours) {
        t.gluTessBeginContour();
        for (let i = 0; i < c.length; i += 2) {
            const v = [c[i], c[i + 1], 0];
            t.gluTessVertex(v, v);
        }
        t.gluTessEndContour();
    }
    t.gluTessEndPolygon();
    return {pts, idx};
}

function strokeContours(lines: number[][], width: number): number[][] {
    const r = Math.max(width, 20) / 2; // Flash never draws strokes thinner than a pixel
    const sides = Math.max(8, Math.min(24, Math.ceil(r / 4)));
    const out: number[][] = [];
    for (const p of lines) {
        for (let i = 0; i < p.length; i += 2) {
            const circle: number[] = [];
            for (let k = 0; k < sides; k++) {
                const a = 2 * Math.PI * k / sides;
                circle.push(p[i] + r * Math.cos(a), p[i + 1] + r * Math.sin(a));
            }
            out.push(circle);
            if (i + 2 >= p.length) break;
            const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], len = Math.hypot(dx, dy);
            if (!len) continue;
            const nx = -dy / len * r, ny = dx / len * r;
            out.push([p[i] - nx, p[i + 1] - ny, p[i + 2] - nx, p[i + 3] - ny, p[i + 2] + nx, p[i + 3] + ny, p[i] + nx, p[i + 1] + ny]);
        }
    }
    return out;
}

export function buildMesh(layers: Layer[], tol = FLATNESS): Mesh {
    const mesh: Mesh = {parts: [], paints: []};
    const emit = (paint: Paint, t: {pts: number[]; idx: number[]}) => {
        if (!t.idx.length) return;
        const solid = paint.k === "solid";
        const id = solid ? -1 : mesh.paints.push(paint) - 1;
        const c: RGBA = paint.k === "solid" ? paint.c : [255, 255, 255, 255];
        let part = mesh.parts[mesh.parts.length - 1];
        if (!part || part.paint !== id || part.pts.length / 2 + t.pts.length / 2 > 65535)
            mesh.parts.push(part = {paint: id, pts: [], col: [], idx: []});
        const base = part.pts.length / 2;
        for (const v of t.pts) part.pts.push(v);
        for (let i = 0; i < t.pts.length; i += 2) part.col.push(...c);
        for (const i of t.idx) part.idx.push(base + i);
    };
    for (const l of layers) {
        for (const k of [...l.fillEdges.keys()].sort((a, b) => a - b)) {
            const paint = l.fills[k - 1];
            if (!paint || paint.k === "bitmap" && paint.id === 65535) continue;
            emit(paint, tessellate(chain(l.fillEdges.get(k)!, tol).map(c => c.pts), W.GLU_TESS_WINDING_ODD));
        }
        for (const k of [...l.lineEdges.keys()].sort((a, b) => a - b)) {
            const line = l.lines[k - 1];
            if (!line || !line.c[3]) continue;
            const contours = strokeContours(chain(l.lineEdges.get(k)!, tol * 2).map(c => c.pts), line.w);
            emit({k: "solid", c: line.c}, tessellate(contours, W.GLU_TESS_WINDING_NONZERO));
        }
    }
    return mesh;
}

/** Intermediate morph shape: both edge lists have the same structure. */
export function morphLayers(tag: Node, ratio: number): Layer[] {
    const t = ratio / 65535;
    const lerp = (a: number, b: number) => a + (b - a) * t;
    const mixc = (a: RGBA, b: RGBA) => a.map((v, i) => Math.round(lerp(v, b[i]))) as RGBA;
    const fills = child(child(tag, "morphFillStyles")!, "fillStyles")!.c.map((f): Paint => {
        if (num(f, "fillStyleType") !== 0) throw new Error("Only solid morph fills are supported");
        return {k: "solid", c: mixc(color(child(f, "startColor")), color(child(f, "endColor")))};
    });
    const lines = child(child(tag, "morphLineStyles")!, "lineStyles")!.c.map(l => ({
        w: lerp(num(l, "startWidth"), num(l, "endWidth")), c: mixc(color(child(l, "startColor")), color(child(l, "endColor"))),
    }));
    const a = parseLayers(child(tag, "startEdges")!, {fills, lines});
    // The end edges carry no style changes: reuse the start styles on them.
    const start = child(tag, "startEdges")!, end = child(tag, "endEdges")!;
    const patched: Node = {...end, c: [{...child(end, "shapeRecords")!, c: mergeRecords(child(start, "shapeRecords")!.c, child(end, "shapeRecords")!.c)}]};
    const b = parseLayers(patched, {fills, lines});
    const mix = (x: Map<number, Edge[]>, y: Map<number, Edge[]>) => {
        for (const [k, l] of x) {
            const o = y.get(k)!;
            l.forEach((e, i) => {
                const f = o[i];
                const mid = (p: Edge): Edge => p[2] === p[2] ? p : [p[0], p[1], (p[0] + p[4]) / 2, (p[1] + p[5]) / 2, p[4], p[5]];
                const p = mid(e), q = mid(f);
                l[i] = p.map((v, j) => lerp(v, q[j])) as Edge;
            });
        }
    };
    a.forEach((l, i) => {
        mix(l.fillEdges, b[i].fillEdges);
        mix(l.lineEdges, b[i].lineEdges);
    });
    return a;
}

function mergeRecords(start: Node[], end: Node[]): Node[] {
    const out: Node[] = [];
    let j = 0;
    for (const s of start) {
        if (s.type !== "StyleChangeRecord") {
            while (end[j].type === "StyleChangeRecord") j++;
            out.push(end[j++]);
            continue;
        }
        const e = end[j]?.type === "StyleChangeRecord" ? end[j++] : undefined;
        out.push({...s, a: {...s.a, ...(e && bool(e, "stateMoveTo") ? {stateMoveTo: "true", moveDeltaX: e.a.moveDeltaX, moveDeltaY: e.a.moveDeltaY} : {})}});
    }
    return out;
}
