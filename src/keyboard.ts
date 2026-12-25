// The menus with the keyboard: W, A, S and D choose a button as the stick of a gamepad does, Enter and Space press the chosen one. The arrow keys
// do the same in the pause and its pages. On the pages of the main menu they belong to the game, which goes from page to page with them, and
// without a chosen button Enter and Space do what they do in the original.
import {_root} from "./flash/display";
import {keyCode} from "./flash/player";
import {setKey} from "./flash/system";
import {arrowsFree, LEFT, menuMove, menuOpen, menuPress, menuTurns, RIGHT, showTurn, usePad, usesPad} from "./menu";
import {unlockShown} from "./unlock";

/** Left, up, right, down. */
export const ARROWS = [37, 38, 39, 40], WASD = [65, 87, 68, 83], ZQSD = [81, 90, 68, 83];
const ENTER = 13, SPACE = 32;

/** The keys for a direction that went down in a menu and are still held, the last one counts. */
let held: {code: number; direction: number}[] = [];
/** Lets go of the arrow key that a letter holds on a page where the game turns something with it. */
const letGo = (direction: number): void => setKey(ARROWS[direction], false, "letters");
/** Keys that have pressed a button: until they are released the game does not see them. */
const taken = new Set<number>();

/** The direction that is held, as the stick of a gamepad has one. */
export const keysDirection = (): number | undefined => held.at(-1)?.direction;

/** The options of the game can switch to a French keyboard. */
function directionOf(code: number): number {
    const letters = (_root.saveFile?.data?.frog ? ZQSD : WASD).indexOf(code);
    return letters < 0 && arrowsFree() ? ARROWS.indexOf(code) : letters;
}

export function watchKeys(): void {
    window.addEventListener("keydown", e => {
        const code = keyCode(e), take = () => {
            e.preventDefault();
            e.stopImmediatePropagation();
        };
        if (taken.has(code)) return take();
        if (menuOpen() && !unlockShown() && !e.metaKey && !e.ctrlKey && !e.altKey) {
            const direction = directionOf(code), arrow = ARROWS.indexOf(code);
            if (direction >= 0) {
                if (held.some(k => k.code === code)) return;
                held.push({code, direction});
                // at once: between two pictures a key can be released and pressed again
                if (menuTurns() && (direction === LEFT || direction === RIGHT)) setKey(ARROWS[direction], true, "letters");
                menuMove(undefined);
                return menuMove(direction);
            }
            if (menuTurns() && (arrow === LEFT || arrow === RIGHT)) return showTurn(arrow);
            if ((code === ENTER || code === SPACE) && usesPad()) {
                taken.add(code);
                menuPress("ok");
                return take();
            }
        }
        usePad(false);
    }, true);
    window.addEventListener("keyup", e => {
        const code = keyCode(e);
        taken.delete(code);
        for (const k of held) if (k.code === code) letGo(k.direction);
        held = held.filter(k => k.code !== code);
    }, true);
    window.addEventListener("blur", () => {
        taken.clear();
        for (const k of held) letGo(k.direction);
        held = [];
    });
}
