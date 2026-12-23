// The window about something new in the basement. The original stops the game for the three seconds it is shown. Here the game goes on
// below it, and a gamepad can close it.
import {_root, queueAction, rootNode, scripts} from "./flash/display";
import type {Page, Room} from "./game/types";

/** Sprite 1300: it has come up in frame 6 and begins to go in frame 81, in frame 1 there is nothing. */
const WINDOW = 1300, SHOWN = 13, GOES = 81;

/** The frame of the window in the last frame of the movie, each room has a new one. */
let reached = 1;

/** Frames since the window has appeared, 0 if there is none or if it goes already. */
export function unlockShown(): number {
    const frame = _root.unlockWindow?._currentframe ?? 1;
    return frame > 1 && frame < GOES ? frame : 0;
}

export function closeUnlock(): void {
    queueAction(rootNode, () => {
        if (!unlockShown()) return;
        _root.unlockWindow.gotoAndPlay(GOES);
        // the next one comes right after it
        if (_root.unlockDelay > 10) _root.unlockDelay = 10;
    });
}

export function unlocksDoNotStop(): void {
    const room = scripts.clips.get(6765)!, window = scripts.clips.get(WINDOW)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            const {onEnterFrame} = $;
            $.onEnterFrame = function () {
                const {unlockWindow} = _root;
                reached = unlockWindow?._currentframe ?? 1;
                // the game stops unless the window is in its first frame
                if (unlockWindow) Object.defineProperty(unlockWindow, "_currentframe", {value: 1, configurable: true});
                try {
                    onEnterFrame!.call($);
                } finally {
                    if (unlockWindow) delete (unlockWindow as {_currentframe?: number})._currentframe;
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
