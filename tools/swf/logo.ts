// Draws the title on the first page of the menu as SVG, for the choice of the version at the start: the game itself is not loaded there yet.
import type {Edge, Layer, Mat, Paint, RGBA} from "./shape.ts";
import type {Movie} from "./movie.ts";

type Any = any;

const mul = (a: number[], b: number[]): Mat => [
    a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
];
const round = (x: number): number => Math.round(x * 100) / 100;
const colour = ([r, g, b, a]: RGBA): string => a === 255 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${round(a / 255)})`;

/** The outline of one fill. Its edges are in no order, but all of them have the fill on the same side. */
function outline(edges: Edge[]): string {
    const from = new Map<string, Edge[]>(), key = (x: number, y: number) => `${x},${y}`;
    for (const e of edges) from.set(key(e[0], e[1]), [...from.get(key(e[0], e[1])) ?? [], e]);
    let path = "";
    for (const list of from.values()) while (list.length) {
        let e = list.pop();
        path += `M${e![0]} ${e![1]}`;
        while (e) {
            path += Number.isNaN(e[2]) ? `L${e[4]} ${e[5]}` : `Q${e[2]} ${e[3]} ${e[4]} ${e[5]}`;
            e = from.get(key(e[4], e[5]))?.pop();
        }
    }
    return path + "Z";
}

/** The clip with the title. No other release has the same one, so each of them has its own number, see numbers.ts. */
const TITLES = [7092, 27086, 15431];

export function logo({chars, drawings}: Movie): string {
    const gradients: string[] = [], shown: string[] = [], box = [Infinity, Infinity, -Infinity, -Infinity];

    const paint = (p: Paint, own?: RGBA): string => {
        if (p.k === "solid") return colour(own ?? p.c);
        if (p.k !== "gradient") throw new Error("The title has a bitmap");
        // the square of a gradient in Flash goes from -16384 to 16384
        const at = p.radial ? `cx="0" cy="0" r="16384"` : `x1="-16384" x2="16384"`, tag = p.radial ? "radialGradient" : "linearGradient";
        gradients.push(`<${tag} id="g${gradients.length}" gradientUnits="userSpaceOnUse" ${at} gradientTransform="matrix(${p.m.join(" ")})">` +
            p.stops.map(([x, c]) => `<stop offset="${round(x / 255)}" stop-color="${colour(c)}"/>`).join("") + `</${tag}>`);
        return `url(#g${gradients.length - 1})`;
    };
    const draw = (layers: Layer[], m: Mat, own?: RGBA, more = ""): void => {
        for (const l of layers) for (const [k, edges] of l.fillEdges) {
            shown.push(`<path transform="matrix(${m.map(x => Math.round(x * 1e4) / 1e4).join(" ")})" fill="${paint(l.fills[k - 1], own)}" fill-rule="evenodd"${more} d="${outline(edges)}"/>`);
            for (const e of edges) for (const i of [0, 4]) {
                const x = m[0] * e[i] + m[2] * e[i + 1] + m[4], y = m[1] * e[i] + m[3] * e[i + 1] + m[5];
                box[0] = Math.min(box[0], x);
                box[1] = Math.min(box[1], y);
                box[2] = Math.max(box[2], x);
                box[3] = Math.max(box[3], y);
            }
        }
    };
    const show = (id: number, m: Mat, more = ""): void => {
        const c = chars[id];
        if (c.t === "shape") draw(drawings.get(String(id))!.layers, m, undefined, more);
        else if (c.t === "text") for (const {font, h, x, y, c: own, g} of c.runs) {
            const at = mul(m, c.m);
            for (let i = 0, left = x; i < g.length; left += g[i + 1], i += 2) {
                const glyph = drawings.get(`f${font}_${g[i]}`), s = h / 20480;
                if (glyph) draw(glyph.layers, mul(at, [s, 0, 0, s, left, y]), own, more);
            }
        } else for (const p of c.f[0].filter((p: Any) => p.c)) show(p.c, mul(m, p.m), p.f ? ` filter="url(#glow)"` : more);
    };

    const title = TITLES.find(id => chars[id]);
    if (!title) throw new Error("There is no title");
    // the first of the two is only the shadow
    const [, placed] = chars[title].f[0].filter((p: Any) => p.c);
    show(placed.c, placed.m);
    const edge = 60, [x0, y0, x1, y1] = box.map(Math.round);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0 - edge} ${y0 - edge} ${x1 - x0 + 2 * edge} ${y1 - y0 + 2 * edge}">` +
        `<defs><filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="60"/></filter>${gradients.join("")}</defs>${shown.join("")}</svg>\n`;
}
