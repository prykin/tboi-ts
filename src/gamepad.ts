// Gamepad with the layout of The Binding of Isaac: Repentance, as far as this game has the functions. The buttons hold the keys of the
// game, so the scripts do not know about the gamepad. There is no event for buttons, the state is read in front of every picture.
import {_root} from "./flash/display";
import {setKey} from "./flash/system";

/** Buttons of the standard mapping: https://w3c.github.io/gamepad/#remapping */
const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, LT = 6, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;

/** Left, up, right, down. */
const ARROWS = [37, 38, 39, 40], WASD = [65, 87, 68, 83], ZQSD = [81, 90, 68, 83];
const BOMB = 69, ITEM = 32, PILL = 81, PILL_FRENCH = 65, PAUSE = 80;

const PRESSED = 0.3;

class Stick {
    private readonly axis: number;
    private out = false;
    private vertical = false;

    constructor(axis: number) {
        this.axis = axis;
    }

    private read(pad: Gamepad): [number, number] | undefined {
        const x = pad.axes[this.axis] ?? 0, y = pad.axes[this.axis + 1] ?? 0;
        // two limits, so that a stick near one of them does not flutter
        this.out = Math.hypot(x, y) > (this.out ? 0.25 : 0.35);
        return this.out ? [x, y] : undefined;
    }

    /** Eight directions: left, up, right, down. */
    eight(pad: Gamepad): boolean[] {
        const p = this.read(pad);
        if (!p) return [];
        const [x, y] = p, limit = Math.hypot(x, y) * Math.sin(Math.PI / 8);
        return [x < -limit, y < -limit, x > limit, y > limit];
    }

    /** Four directions. */
    four(pad: Gamepad): boolean[] {
        const p = this.read(pad);
        if (!p) {
            this.vertical = false;
            return [];
        }
        const [x, y] = p, ax = Math.abs(x), ay = Math.abs(y);
        this.vertical = this.vertical ? ax < ay * 1.2 : ay > ax * 1.2;
        return this.vertical ? [false, y < 0, false, y > 0] : [x < 0, false, x > 0, false];
    }
}

const sticks = new Map<number, {move: Stick; shoot: Stick}>();
let held = new Set<number>();

export function pollGamepads(): void {
    const now = new Set<number>(), data = _root.so?.data, french = !!data?.frog;
    // the options of the game can swap the hands and switch to a French keyboard
    const letters = french ? ZQSD : WASD, move = data?.left ? ARROWS : letters, shoot = data?.left ? letters : ARROWS;
    if (document.hasFocus()) for (const pad of navigator.getGamepads?.() ?? []) {
        // the order of the buttons is unknown without the standard mapping
        if (!pad?.connected || pad.mapping !== "standard") continue;
        let s = sticks.get(pad.index);
        if (!s) sticks.set(pad.index, s = {move: new Stick(0), shoot: new Stick(2)});
        const hold = (key: number, on: boolean | undefined) => on && now.add(key), button = (i: number) => pad.buttons[i]?.value > PRESSED;
        const l = s.move.eight(pad), r = s.shoot.four(pad);
        [LEFT, UP, RIGHT, DOWN].forEach((b, i) => hold(move[i], l[i] || button(b)));
        [X, Y, B, A].forEach((b, i) => hold(shoot[i], r[i] || button(b)));
        hold(BOMB, button(LB));
        hold(ITEM, button(LT));
        hold(french ? PILL_FRENCH : PILL, button(RB));
        hold(PAUSE, button(START));
    }
    for (const key of held) if (!now.has(key)) setKey(key, false, "gamepad");
    for (const key of now) if (!held.has(key)) setKey(key, true, "gamepad");
    held = now;
}
