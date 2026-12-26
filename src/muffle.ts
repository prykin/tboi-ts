// The music loses its high and its lowest frequencies while the menu of the pause is open, its options too. With `qualityOfLife` only, the original
// plays on as if nothing had happened.
import {_root} from "./flash/display";
import {muffleMusic} from "./flash/sound";
import {settings} from "./settings";

/** The frame of `_root` with the game. */
const GAME = 2;
/** Frames of the menu: none, and the page after Isaac's death, which has music of its own. */
const CLOSED = 1, DEATH = 3;

let isMuffled = false;

/** Called after each frame of the movie. */
export function muffleTicked(): void {
    const page = _root._currentframe === GAME && settings.qualityOfLife ? _root.pauseMenu?._currentframe ?? CLOSED : CLOSED;
    if (isMuffled === (page !== CLOSED && page !== DEATH)) return;
    isMuffled = !isMuffled;
    muffleMusic(isMuffled);
}
