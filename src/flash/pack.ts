// The geometry takes 100 MB as it is needed by the graphics card, half of that packed and a quarter in the zipped files. Most of it is never
// drawn in one game, so it stays packed and only the meshes that appear are unpacked, see `unpack()` in library.ts. Used by tools/extract.ts too.
//
// A part of a mesh is a row of numbers with 7 bits per byte: the steps between the vertices (x, y), then the colours (how many vertices in a
// row have the same one, and its 4 bytes), then the steps between the indices.

/** Vertices are Int16 x, y and RGBA8. */
export const STRIDE = 8;

export function packPart(points: ArrayLike<number>, colors: ArrayLike<number>, indices: ArrayLike<number>): Uint8Array {
    const out: number[] = [], n = points.length / 2;
    const number = (v: number) => {
        for (; v > 127; v = Math.floor(v / 128)) out.push(v % 128 + 128);
        out.push(v);
    };
    const step = (d: number) => number(d < 0 ? -2 * d - 1 : 2 * d);
    for (let i = 0; i < 2 * n; i++) step(points[i] - (i > 1 ? points[i - 2] : 0));
    for (let i = 0, same: number; i < n; i += same) {
        const color = [0, 1, 2, 3].map(k => colors[i * 4 + k]);
        for (same = 1; i + same < n && color.every((c, k) => colors[(i + same) * 4 + k] === c);) same++;
        number(same);
        out.push(...color);
    }
    for (let i = 0; i < indices.length; i++) step(indices[i] - (i ? indices[i - 1] : 0));
    return Uint8Array.from(out);
}

/** Writes the vertices of the part at `at` behind the first `v` ones and its indices behind the first `i` ones. */
export function unpackPart(from: Uint8Array, at: number, count: number, length: number, vertices: Uint8Array, positions: Int16Array, v: number, indices: Uint16Array | Uint32Array, i: number): void {
    const step = () => {
        let b = from[at++], n = b & 127;
        for (let shift = 7; b > 127; shift += 7) n |= ((b = from[at++]) & 127) << shift;
        return n & 1 ? -(n + 1 >> 1) : n >> 1;
    };
    for (let k = v * 4, x = 0, y = 0; k < (v + count) * 4; k += 4) {
        positions[k] = x += step();
        positions[k + 1] = y += step();
    }
    for (let k = v * STRIDE + 4; k < (v + count) * STRIDE;) {
        let b = from[at++], same = b & 127;
        for (let shift = 7; b > 127; shift += 7) same |= ((b = from[at++]) & 127) << shift;
        for (; same > 0; same--, k += STRIDE) for (let c = 0; c < 4; c++) vertices[k + c] = from[at + c];
        at += 4;
    }
    for (let k = i, last = v; k < i + length; k++) indices[k] = last += step();
}
