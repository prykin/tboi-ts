// Gamepad with the layout of The Binding of Isaac: Repentance, as far as this game has the functions. The buttons hold the keys of the
// game, so the scripts do not know about the gamepad. There is no event for buttons, the state is read in front of every picture.
import {_root} from "./flash/display";
import {setKey} from "./flash/system";
import {DROP} from "./drop";
import {ARROWS, keysDirection, WASD, ZQSD} from "./keyboard";
import {DOWNWARDS, LEFT as LEFTWARDS, menuMove, menuOpen, menuPress, menuTurns, RIGHT as RIGHTWARDS, UPWARDS, usePad} from "./menu";
import {settings} from "./settings";
import {closeUnlock, unlockShown} from "./unlock";

/** Buttons of the standard mapping: https://w3c.github.io/gamepad/#remapping */
const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, LT = 6, RT = 7, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;

const BOMB = 69, ITEM = 32, PILL = 81, PILL_FRENCH = 65, PAUSE = 80;

const PRESSED = 0.3;

/** These buttons skip films and close the window about something new. */
const SKIP = [A, B, X, Y, START];
/** The key that skips films, how long a short press of a button holds it: some films can not be skipped in their first moments. */
const SPACE = 32, SKIPS = 1000;
/** Frames in which the window about something new does not go: the buttons to shoot close it too. */
const READ = 25;

/** Where the stick begins to move Isaac, where it stops to do so, and from where on he walks as fast as he can. */
const WALK = [0.12, 0.08], FULL = 0.85;
/** Part of the full speed at the beginning, half a pixel in a frame, and how slowly it grows then: 1 would be a straight line. */
const SLOWEST = 0.06, CURVE = 1.6;

/** Limits of the stick in the menus. */
const MENU = [0.5, 0.35];

/** Part of the full speed that the gamepad asks for. */
export const walk = {speed: 1};

class Stick {
    private readonly axis: number;
    /** Two limits, so that a stick near one of them does not flutter. */
    private readonly limits: number[];
    private out = false;
    private vertical = false;
    private length = 0;

    constructor(axis: number, limits: number[]) {
        this.axis = axis;
        this.limits = limits;
    }

    get speed(): number {
        const way = Math.min(1, Math.max(0, (this.length - WALK[0]) / (FULL - WALK[0])));
        return way ** CURVE * (1 - SLOWEST) + SLOWEST;
    }

    private read(pad: Gamepad): [number, number] | undefined {
        const x = pad.axes[this.axis] ?? 0, y = pad.axes[this.axis + 1] ?? 0;
        this.length = Math.hypot(x, y);
        this.out = this.length > this.limits[this.out ? 1 : 0];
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

const sticks = new Map<number, {move: Stick; shoot: Stick; menu: Stick}>();
let held = new Set<number>();
/** The buttons of `SKIP` that are down, and those of them that have done their work and do nothing else until they are released. */
let down = new Set<string>();
const used = new Set<string>();
/** The film that is being skipped, by its frame of the main timeline. */
let skipped = {film: 0, button: "", time: 0};

/** The intro, the screens in front of a boss and the endings, these are the frames of the main timeline besides the game and its menu. */
function film(): number {
    const frame = _root._currentframe;
    return frame === 2 || frame === 5 || frame > 24 ? 0 : frame;
}

function press(button: string, id: number): void {
    if (film()) {
        skipped = {film: film(), button, time: performance.now()};
        used.add(button);
    } else if (unlockShown()) {
        // in a room the buttons to shoot do both
        const shoots = id !== START && _root._currentframe === 2;
        if (!shoots) used.add(button);
        if (!shoots || unlockShown() > READ) closeUnlock();
    } else if (menuOpen()) {
        // Start ends the pause, that is a key of the game
        if (id === START && _root._currentframe === 2 && _root.pauseMenu._currentframe !== 3) return;
        used.add(button);
        menuPress(id === A ? "ok" : id === B ? "back" : id === X ? "x" : id === Y ? "y" : "start");
    }
}

export function pollGamepads(): void {
    const now = new Set<number>(), data = _root.saveFile?.data, french = !!data?.frog;
    // the options of the game can swap the hands and switch to a French keyboard
    const letters = french ? ZQSD : WASD, move = data?.left ? ARROWS : letters, shoot = data?.left ? letters : ARROWS;
    const pressed = new Set<string>();
    let direction: number | undefined;
    if (document.hasFocus()) for (const pad of navigator.getGamepads?.() ?? []) {
        // the order of the buttons is unknown without the standard mapping
        if (!pad?.connected || pad.mapping !== "standard") continue;
        let s = sticks.get(pad.index);
        if (!s) sticks.set(pad.index, s = {move: new Stick(0, WALK), shoot: new Stick(2, [0.35, 0.25]), menu: new Stick(0, MENU)});
        for (const id of SKIP) if (pad.buttons[id]?.value > PRESSED) {
            const name = `${pad.index} ${id}`;
            pressed.add(name);
            if (!down.has(name)) press(name, id);
        }
        const hold = (key: number, on: boolean | undefined) => on && now.add(key);
        const button = (i: number) => pad.buttons[i]?.value > PRESSED && !used.has(`${pad.index} ${i}`);
        const l = s.move.eight(pad), r = s.shoot.four(pad);
        if ([LEFT, UP, RIGHT, DOWN].some(button)) walk.speed = 1;
        else if (l.length) walk.speed = s.move.speed;
        [LEFT, UP, RIGHT, DOWN].forEach((b, i) => hold(move[i], l[i] || button(b)));
        [X, Y, B, A].forEach((b, i) => hold(shoot[i], r[i] || button(b)));
        hold(BOMB, button(LB));
        hold(ITEM, button(LT));
        hold(french ? PILL_FRENCH : PILL, button(RB));
        // without the comforts this key is another one for a bomb in the older versions
        hold(DROP, settings.qualityOfLife && button(RT));
        hold(PAUSE, button(START));
        const m = s.menu.four(pad), way = [LEFT, UP, RIGHT, DOWN].findIndex((b, i) => m[i] || button(b));
        if (way >= 0) direction = [LEFTWARDS, UPWARDS, RIGHTWARDS, DOWNWARDS][way];
    }
    down = pressed;
    for (const name of used) if (!down.has(name)) used.delete(name);
    if (film()) {
        // a button that was down before the film has begun, to shoot for example, does not skip it
        now.clear();
        if (skipped.film === film() && (down.has(skipped.button) || performance.now() - skipped.time < SKIPS)) now.add(SPACE);
    }
    if (menuOpen()) {
        const pause = now.has(PAUSE);
        now.clear();
        if (pause) now.add(PAUSE);
        direction ??= keysDirection();
        // the window about something new covers the page
        if (unlockShown()) direction = undefined;
        menuMove(direction);
        if (menuTurns() && (direction === LEFTWARDS || direction === RIGHTWARDS)) now.add(ARROWS[direction]);
    } else if (now.size) usePad(true);
    for (const key of held) if (!now.has(key)) setKey(key, false, "gamepad");
    for (const key of now) if (!held.has(key)) setKey(key, true, "gamepad");
    held = now;
}
