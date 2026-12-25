// The window about something new in the basement. The original stops the game for the three seconds it is shown, here a gamepad can close it.
// With the setting `qualityOfLife` the game goes on, and the window is small and stands in the lower left corner.
import {_root, queueAction, rootNode, scripts} from "./flash/display";
import type {Container, Node} from "./flash/display";
import type {Page, Room} from "./game/types";
import {settings} from "./settings";

/** Sprite 1300: it has come up in frame 6 and begins to go in frame 81, in frame 1 there is nothing. */
const WINDOW = 1300, SHOWN = 13, GOES = 81;
/** What it consists of: the shade over the whole screen and the paper, which rests at `REST`, in twips. */
const SHADE = 813, PAPER = 1299, REST = 1694;

/**
 * Size of the window in the corner and the place of its left upper corner, in twips. It stands on the name of the floor and beside the mark of the
 * hard mode, most of it is on the wall.
 */
const SMALL = 0.36, CORNER = [-240, 6120] as const;

/** The frame of the window in the last frame of the movie, each room has a new one. */
let reached = 1;

function frameShown(): number {
    const frame = _root.unlockWindow?._currentframe ?? 1;
    return frame > 1 && frame < GOES ? frame : 0;
}

/** Frames since the window has covered the screen, 0 if there is none, if it goes already or if it is only in the corner. */
export function unlockShown(): number {
    return settings.qualityOfLife ? 0 : frameShown();
}

export function closeUnlock(): void {
    queueAction(rootNode, () => {
        if (!frameShown()) return;
        _root.unlockWindow.gotoAndPlay(GOES);
        // the next one comes right after it
        if (_root.unlockDelay > 10) _root.unlockDelay = 10;
    });
}

/** Called after every frame of the movie. Only the picture changes, the scripts find the window where it was. */
export function unlockTicked(): void {
    const node: Container | undefined = _root.unlockWindow?.__, {qualityOfLife} = settings;
    if (!node) return;
    node.look = qualityOfLife ? {m: [SMALL, 0, 0, SMALL, ...CORNER], cx: [1, 1, 1, 1, 0, 0, 0, 0]} : undefined;
    for (const n of node.children as Node[]) {
        if (n.id === SHADE) n.look = qualityOfLife ? {m: [1, 0, 0, 1, 0, 0], cx: [1, 1, 1, 0, 0, 0, 0, 0]} : undefined;
        // the paper comes from the right and goes to the left, in the corner it does both at the edge of the screen
        else if (n.id === PAPER && qualityOfLife && n.m[4] > REST) n.lead = [n.m[0], n.m[1], n.m[2], n.m[3], 2 * REST - n.m[4], n.m[5]];
    }
}

export function unlocksDoNotStop(): void {
    const room = scripts.clips.get(6765)!, window = scripts.clips.get(WINDOW)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            const {onEnterFrame} = $;
            $.onEnterFrame = function () {
                const {unlockWindow} = _root, isShown = settings.qualityOfLife && unlockWindow?._currentframe > 1;
                reached = isShown ? unlockWindow._currentframe : 1;
                // the game stops unless the window is in its first frame
                if (isShown) Object.defineProperty(unlockWindow, "_currentframe", {value: 1, configurable: true});
                try {
                    onEnterFrame!.call($);
                } finally {
                    if (isShown) delete (unlockWindow as {_currentframe?: number})._currentframe;
                }
            };
        },
    });
    scripts.clips.set(WINDOW, {
        ...window,
        1($: Page) {
            window[1]($);
            // Isaac has walked on while it was shown; `nogo` is set where the game wants no window
            if (reached > 1 && reached < GOES && !$.isUnlockShown) $.gotoAndPlay(Math.max(SHOWN, reached));
            reached = 1;
        },
    });
}
