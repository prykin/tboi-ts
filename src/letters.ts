// New words for the menus. They are written by hand and there is no font for that, so they are made of letters of other words.
import {assets} from "./flash/library";
import type {Geometry, ShapeDef} from "./flash/library";
import {STRIDE} from "./flash/pack";

/**
 * From where to where a letter goes, in twips of the drawing. `rows` is needed if there is something above or below it, `without` are corners of the
 * letter beside it. `at` is its new place, without it the letter follows the one before.
 */
export interface Letter {
    from: number; to: number; rows?: [top: number, bottom: number]; without?: [left: number, top: number, right: number, bottom: number][];
    size?: number; at?: number; down?: number;
}

/** Leaves only the letters of a drawing that are asked for and puts them in their places. Gives the width of all of them. */
export function write(source: number, id: number, letters: Letter[], ink: number[], gap = 0): number {
    const mesh = assets.meshes[source], {s: old} = mesh, places: number[] = [], [, top, , bottom] = (assets.library.chars[source] as ShapeDef).b;
    let left = Infinity, width = 0;
    for (const {from, to, size = 1, at = places.length ? width + gap : 0} of letters) {
        places.push(at - from * size);
        left = Math.min(left, at);
        width = at + (to - from) * size;
    }
    const heights = letters.flatMap(({rows = [top, bottom], size = 1, down = 0}) => rows.map(y => y * size + down));
    const b = [left, Math.min(...heights), width, Math.max(...heights)];
    assets.library.chars[id] = {t: "shape", b};
    // the numbers of a drawing have 16 bits, so one that goes further away needs larger steps
    const s = Math.max(old, ...b.map(x => Math.abs(x) / 32767));
    assets.meshes[id] = {...mesh, s, edit({vertices, positions, indices}: Geometry) {
        const of = Array.from({length: positions.length / 4}, (_, i) => {
            const x = positions[i * 4] * old, y = positions[i * 4 + 1] * old;
            return letters.findIndex(({from, to, rows = [top, bottom], without = []}) =>
                x >= from - 1 && x <= to + 1 && y >= rows[0] - 1 && y <= rows[1] + 1
                && !without.some(([left, top, right, bottom]) => x >= left && x <= right && y >= top && y <= bottom));
        });
        for (let i = 0; i < indices.length; i += 3) {
            const a = of[indices[i]];
            if (a < 0 || a !== of[indices[i + 1]] || a !== of[indices[i + 2]]) indices[i] = indices[i + 1] = indices[i + 2] = 0;
        }
        of.forEach((l, i) => {
            if (l >= 0) {
                const {size = 1, down = 0} = letters[l];
                positions[i * 4] = Math.round((positions[i * 4] * old * size + places[l]) / s);
                positions[i * 4 + 1] = Math.round((positions[i * 4 + 1] * old * size + down) / s);
            }
            vertices.set(ink, i * STRIDE + 4);
        });
    }};
    return width;
}
