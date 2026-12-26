// The fade of the whole screen. The game cuts to black at once and then multiplies the colours of `_root` by a number that grows evenly
// 30 times per second. Here the same time is used for a soft fade: the last picture goes dark while the game would be black, the new one
// comes up with an eased curve. Only the picture changes, the script sees its own colours.
import {_root, tween} from "./flash/display";
import type {Cx} from "./flash/geom";
import type {Fade} from "./flash/render";

/** Frames of the movie in which the last picture goes dark; about as long as the game stays black after a cut. */
const OUT = 9;

/** Brightness of the game in the last two frames of the movie. */
let before = 1, now = 1;
/** Colour the screen fades from, 1 is white. */
let white = 0;
/** Frames since the cut and the brightness of the picture then. */
let cut = Infinity, left = 0;
let keep = false;
/** From this brightness on the game can be seen, and since then until the next cut. */
const LIGHT = 0.1;
let isSeen = false;

const ease = (x: number): number => x * x * (3 - 2 * x);
const level = (cx: Cx): number => Math.min(1, Math.max(0, cx[0]));

/** Called after each frame of the movie. */
export function fadeTicked(): void {
    before = now;
    now = level(_root.__.cx);
    cut++;
    if (now < 1) white = _root.__.cx[4] > 0 ? 1 : 0;
    if (before - now > 0.25) {
        left = ease(before);
        before = now;
        cut = 0;
        keep = true;
    }
    if (!_root.room || cut < OUT) isSeen = false;
    else if (now > LIGHT) isSeen = true;
}

/** A room is there and no longer in the dark. What stands beside the game comes and goes with it. */
export const isGameSeen = (): boolean => isSeen;

/** What the renderer has to do with the whole picture, undefined if there is no fade. */
export function fade(): Fade | undefined {
    const old = cut + tween.k < OUT ? left * (1 - ease((cut + tween.k) / OUT)) : 0, l = ease(before + (now - before) * tween.k);
    if (l >= 1 && !old) return undefined;
    const f = {node: _root.__, level: l, old, white, keep};
    keep = false;
    return f;
}
