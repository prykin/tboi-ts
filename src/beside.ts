// The two fields beside the picture of the game: the numbers of Isaac are left of it, see stats.ts, what he has collected right, see items.ts.
import {_root} from "./flash/display";
import {windowSize} from "./flash/window";

/** The width of the game in its own pixels. */
const WIDE = 640;
/** The picture of the game begins with a black edge of its own, this part of its width. */
const EDGE = 0.01;
/** The smallest field with something in it. */
export const NARROWEST = 54;

/**
 * The width of each field in pixels of the page, and how far its middle is from the edge of the page. In a window the fields are black and belong to
 * the page. In full screen the game takes the whole screen and draws a pattern there, then what stands on it needs a dark ground.
 */
export function field(canvas: HTMLCanvasElement): {width: number; middle: number; isPatterned: boolean} {
    const picture = WIDE * _root._xscale / 100 * canvas.offsetWidth / windowSize()[0], width = Math.max(0, (window.innerWidth - picture) / 2);
    const isPatterned = canvas.offsetLeft < width - 1;
    return {width, middle: (width + (isPatterned ? 0 : picture * EDGE)) / 2, isPatterned};
}
