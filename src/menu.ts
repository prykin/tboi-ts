// The menus with a gamepad: the cross or the left stick choose one of the buttons on the page, A presses it, B goes back. keyboard.ts does the
// same with keys. The game itself knows only the mouse and some keys. The chosen button is larger and has the colour of blood, the one under
// the mouse too.
import {_root, ButtonNode, Container, DOWN, HIT, scripts, UP} from "./flash/display";
import type {Node} from "./flash/display";
import {addBox, emptyBox, invert, mul} from "./flash/geom";
import type {Box, Cx, Mat} from "./flash/geom";
import {assets, IDENTITY, isThere, unpack} from "./flash/library";
import type {MovieClip} from "./flash/movieclip";
import {buttonUnderMouse, click, point, pressKey} from "./flash/player";
import {STRIDE} from "./flash/pack";

/** The blood that drips from the logo, a bit lighter: the words have to differ from the dark grey ones too. */
const BLOOD = [146, 24, 24];
/** Size of the chosen button compared with one that is not chosen, how much wider it may get, in twips, and the milliseconds it takes. */
const LARGER = 1.18, WIDER = 19 * 20, GROWS = 90;
/** Size of the game in twips of `_root`. That one has another scale in full screen, so all places here are given in its coordinates. */
const WIDTH = 640 * 20, HEIGHT = 480 * 20;
/** Milliseconds until a direction that is held moves on, then those between two steps. */
const WAIT = 380, REPEAT = 120;
/** The latter for characters, as slow as the Eternal Edition turns them, and the milliseconds in which an arrow is red, half of them it fades. */
const TURNS = 270, FLASH = 500;
/** Milliseconds in which the screen after death takes no buttons: they were for shooting. */
const LATE = 700;

export const LEFT = 0, UPWARDS = 1, RIGHT = 2, DOWNWARDS = 3;

/**
 * A page of the menu. Buttons are named by their id or, if there are several with the same one, by the name of the clip around them.
 * `first` is chosen when the page opens, `back` is what B presses, `start` what Start presses, `x` and `y` belong to X and Y.
 */
interface Page {
    /** Pages that were opened from another one have a higher level. Going back finds the choice that was made there. */
    level: number;
    first: string[];
    back?: string;
    start?: string;
    x?: string;
    y?: string;
    /** Left and right are arrow keys of the game here. */
    turns?: boolean;
    /** In the first release the arrows here are buttons that wait for such a key, no script looks whether it is down. */
    waits?: boolean;
    /** Buttons that can not be chosen. */
    without?: string[];
    /** Neighbours that are not the nearest ones: left, up, right, down. "" is for none, of several names the first one that is there counts. */
    ways?: Record<string, (string | undefined)[]>;
}

const PAGES: Record<string, Page> = {
    // the pages of the main menu by `page`
    // 100003 is CONTINUE, see resume.ts
    main: {level: 0, first: ["100003", "7084"], start: "100003 7084", ways: {
        100003: ["7167", "", "7252"], 7084: ["7167", "", "7252"], 7167: [undefined, undefined, "100003 7084"], 7252: ["100003 7084"],
        7099: [undefined, "100003 7084"], 7096: [undefined, "100003 7084"],
    }},
    0: {level: 1, first: ["7167"], back: "7168"},
    1: {level: 1, first: ["7266", "7168"], back: "7168"},
    2: {level: 1, first: ["i0"], back: "7168"},
    3: {
        level: 1, first: ["7164"], back: "7168", start: "7164", x: "7157", y: "b5", turns: true, waits: true, without: ["7119", "7120"],
        ways: {7157: [undefined, "7164"]},
    },
    delete: {level: 2, first: ["1383"], back: "1383", without: ["7261"]},
    secrets: {level: 2, first: ["7282"], back: "7282", turns: true, without: ["7285", "7286"]},
    exit: {level: 1, first: ["7277"], back: "7277"},
    // the frames of the clip for the pause, the end of the game, the options and the challenges
    pause2: {level: 0, first: ["850"], back: "850"},
    pause3: {level: 0, first: ["1185"], start: "1185"},
    // row by row: Back, Fullscreen, Mute and Music, Controls
    pause5: {level: 1, first: ["b0"], back: "1308", ways: {
        1308: [undefined, undefined, "b0", "b0"], b0: [undefined, "1308", undefined, "b1"], b1: [undefined, "b0"], b2: [undefined, "b0"],
    }},
    pause6: {level: 1, first: ["1379"], back: "1379", without: ["1370", "1371", "1372"]},
    pause8: {level: 2, first: ["b3"], back: "1386"},
    pause9: {level: 1, first: ["c1"], back: "1421"},
};

/** A button that can be chosen, `box` is its place in the game when the page has come to rest. */
interface Choice { button: ButtonNode; key: string; box: Box }

let name = "", choices: Choice[] = [], chosen: Choice | undefined;
/** When the page was opened. */
let opened = 0;
/** What was chosen on the pages that are open below this one. */
const places = new Map<string, Box>();

/** Whether the gamepad or a key that chooses was used last. The mouse and the other keys take the choice away. */
let active = false;

// ---------------------------------------------------------------- pages

const frame = (clip: MovieClip | undefined): number => clip?._currentframe ?? 1;
const playing = (): boolean => _root._currentframe === 2;

/** Whether a menu gets the buttons of the gamepad and not the game. */
export function menuOpen(): boolean {
    return _root._currentframe === 5 || playing() && frame(_root.pauseMenu) > 1;
}

/** Whether left and right are keys of the game on this page. */
export const menuTurns = (): boolean => !!PAGES[name]?.turns;

/** Whether the game does nothing with the arrow keys on this page. */
export const arrowsFree = (): boolean => name.startsWith("pause");

/** The page that is open now, its clip and where that comes to rest; undefined while there is nothing to choose. */
function current(): {name: string; clip: MovieClip; at?: [number, number]} | undefined {
    const {pauseMenu, mainMenu, secretViewer} = _root;
    if (playing()) return frame(pauseMenu) > 1 ? {name: `pause${frame(pauseMenu)}`, clip: pauseMenu} : undefined;
    if (_root._currentframe !== 5) return undefined;
    if (frame(mainMenu?.exitPrompt) > 1) return {name: "exit", clip: mainMenu.exitPrompt};
    if (frame(pauseMenu) > 1) return {name: `pause${frame(pauseMenu)}`, clip: pauseMenu};
    if (frame(secretViewer) > 1) return {name: "secrets", clip: secretViewer};
    const page = mainMenu?.menuPages;
    // 4 is the fade to the game
    if (!page || page.page === 4) return undefined;
    const save = (page.__ as Container).children.find(n => n.id === 7262)?.object as MovieClip | undefined;
    if (save && page.page === 2 && frame(save) > 1) return {name: "delete", clip: save};
    return {name: page.page >= 0 && page.page <= 3 ? String(page.page) : "main", clip: page, at: [page.tmp1 * 20, page.tmp2 * 20]};
}

/** The clips around the on and off of the options, the challenges and the things in the collection have such names. */
const nameOf = (n: ButtonNode): string => /^[bci]\d+$/.test(n.parent!.name) ? n.parent!.name : String(n.id);

/** Whether a button does something. The things that Isaac has found tell their names in the collection only. */
const works = (n: ButtonNode, page: string): boolean => !!scripts.buttons.get(n.id)?.some(h => page === "2" || h.on.includes("release"));

/** Maps the inside of a clip to the game. */
const inGame = (n: Node): Mat => mul(invert(_root.__.global()) ?? IDENTITY, n.global());

/** What shows a button and its outline while it is not chosen, `m` maps its parent to the game. Some buttons are an area over a picture. */
function pictureOf(n: ButtonNode, m: Mat): {picture: Node; box: Box} {
    const own = n.def.r.filter(r => r.s & UP), box = emptyBox();
    for (const r of own) {
        const c = assets.library.chars[r.c];
        if ("b" in c) addBox(box, mul(mul(m, n.m), r.m), c.b as Box);
    }
    if (!own.length) for (const c of n.parent!.children) c.addBounds(box, m);
    return {picture: own.length ? n : n.parent!, box};
}

/** Collects the buttons in a clip, `m` maps its parent to the game. */
function collect(n: Node, m: Mat, page: string, out: Choice[]): void {
    if (!n.visible || !(n instanceof Container)) return;
    if (!(n instanceof ButtonNode)) {
        const at = mul(m, n.m);
        for (const c of n.children) collect(c, at, page, out);
        return;
    }
    const key = nameOf(n);
    if (!n.enabled || !n.def.r.some(r => r.s & HIT) || !works(n, page) || PAGES[page].without?.includes(key)) return;
    const {box} = pictureOf(n, m);
    const x = (box[0] + box[2]) / 2, y = (box[1] + box[3]) / 2;
    // the pages of the main menu are all in one clip, only those on the screen count
    if (x > 0 && y > 0 && x < WIDTH && y < HEIGHT) out.push({button: n, key, box});
}

/** Called after every frame of the movie, only then all clips are where the scripts want them. */
export function menuTicked(): void {
    const page = current(), known = page && PAGES[page.name];
    if (!known) {
        // the next pause begins with its first button
        if (!menuOpen()) places.clear();
        name = "";
        choices = [];
        select(undefined);
        return;
    }
    const {__: node} = page.clip as {__: Container}, parent = inGame(node.parent!);
    choices = [];
    if (!page.at) collect(node, parent, page.name, choices);
    else for (const c of node.children) collect(c, mul(parent, [node.m[0], node.m[1], node.m[2], node.m[3], ...page.at]), page.name, choices);
    const changed = name !== page.name;
    if (changed) {
        name = page.name;
        opened = performance.now();
        for (const other of places.keys()) if (PAGES[other].level > known.level) places.delete(other);
    }
    // the button may be another one now, the on and off of the options are
    const place = places.get(name), again = changed ? undefined : choices.find(c => c.button === chosen?.button);
    select(again ?? (place ? nearest(place) : undefined) ?? find(known.first));
}

const find = (keys: (string | undefined)[]): Choice | undefined => {
    for (const key of keys) {
        const c = key && choices.find(c => c.key === key);
        if (c) return c;
    }
    return undefined;
};

// ---------------------------------------------------------------- choice

const middle = (b: Box, i: 0 | 1): number => (b[i] + b[i + 2]) / 2;
const distance = (a: Box, b: Box): number => Math.hypot(middle(a, 0) - middle(b, 0), middle(a, 1) - middle(b, 1));

const nearest = (box: Box): Choice | undefined => choices.slice().sort((a, b) => distance(a.box, box) - distance(b.box, box))[0];

/** The next button in a direction. One that is rather in another direction is taken only if there is no other one. */
function next(from: Choice, direction: number): Choice | undefined {
    const way = PAGES[name].ways?.[from.key]?.[direction];
    if (way !== undefined) return find(way.split(" "));
    const along = direction % 2 as 0 | 1, across = 1 - along as 0 | 1, sign = direction < 2 ? -1 : 1, a = from.box;
    let best: Choice | undefined, least = Infinity;
    for (const c of choices) {
        const b = c.box, far = (middle(b, along) - middle(a, along)) * sign;
        // the words of a row are written a bit up and down
        if (c === from || far < Math.min(a[along + 2] - a[along], b[along + 2] - b[along]) / 2) continue;
        const beside = Math.max(0, a[across] - b[across + 2], b[across] - a[across + 2]);
        const off = Math.abs(middle(b, across) - middle(a, across)), score = far + 3 * beside + 0.3 * off + (beside && off > far ? 1e6 : 0);
        if (score < least) [best, least] = [c, score];
    }
    return best;
}

function select(c: Choice | undefined): void {
    chosen = c;
    if (c && name) places.set(name, c.box);
    // no button is under the mouse as long as the gamepad is used
    point(active && menuOpen() ? c?.button ?? null : undefined);
}

/** The picture that has the colour now, and when it got it. */
let lit: Node | undefined, since = 0;

/** The opacity of a drawing and how much of it is blood. The ink of some words lets the paper through, the blood does not. */
const inBlood = (n: Node, part = 1): Cx => {
    const [r, g, b] = BLOOD.map(c => c * part), ink = 1 - part;
    return [ink, ink, ink, ink + part * 255 / opacity(n), r, g, b, 0];
};

/** The arrow beside the characters or the secrets that was used last, and when. */
let arrow: {picture: Node; at: number} | undefined;

/** Lets the arrow for a direction turn red for a moment. */
export function showTurn(direction: number): void {
    const page = current(), arrows: ButtonNode[] = [], keys = page && PAGES[page.name].without;
    // while Random picks a character the arrows do nothing
    if (!page || !keys || _root.mainMenu?.menuPages?.characterPage?.isFinished) return;
    const search = (n: Node) => {
        if (n instanceof ButtonNode) keys.includes(nameOf(n)) && arrows.push(n);
        else if (n instanceof Container) n.children.forEach(search);
    };
    search(page.clip.__);
    arrows.sort((a, b) => a.global()[4] - b.global()[4]);
    const found = direction === LEFT ? arrows[0] : arrows.at(-1);
    if (!found) return;
    if (arrow && arrow.picture !== found) arrow.picture.look = undefined;
    arrow = {picture: found, at: performance.now()};
}

/** Called in front of every picture. */
export function menuShown(): void {
    if (arrow && arrow.picture !== lit) {
        const left = 1 - (performance.now() - arrow.at) / FLASH;
        arrow.picture.look = left > 0 ? {m: IDENTITY, cx: inBlood(arrow.picture, Math.min(1, 2 * left))} : undefined;
        if (left <= 0) arrow = undefined;
    }
    const b = !menuOpen() ? undefined : active ? chosen?.button : buttonUnderMouse();
    const shown = b && !b.removed && works(b, name) ? pictureOf(b, inGame(b.parent!)) : undefined;
    if (lit !== shown?.picture) {
        if (lit) lit.look = undefined;
        lit = shown?.picture;
        since = performance.now();
    }
    if (!b || !shown || !lit) return;
    const own = lit.bounds(), up = shown.box, now = emptyBox();
    // the picture for the mouse is already larger, some more than others
    addBox(now, inGame(lit.parent!), boxOf(lit.m, own));
    const grown = Math.sqrt((now[2] - now[0]) * (now[3] - now[1]) / ((up[2] - up[0]) * (up[3] - up[1])));
    const t = Math.min(1, (performance.now() - since) / GROWS), more = Math.min(LARGER - 1, WIDER / (up[2] - up[0]));
    // a button that is held down is as small as the others, as in the original
    const s = (b.state === DOWN ? 1 : 1 + more * (1 - (1 - t) ** 2)) / grown;
    const x = middle(own, 0), y = middle(own, 1);
    lit.look = {m: [s, 0, 0, s, x * (1 - s), y * (1 - s)], cx: inBlood(lit)};
}

function boxOf(m: Mat, b: Box): Box {
    const out = emptyBox();
    addBox(out, m, b);
    return out;
}

/** The highest opacity in the drawings of an object, 1 to 255. */
function opacity(n: Node): number {
    if (n instanceof Container) return Math.max(1, ...n.children.map(opacity));
    const mesh = "meshKey" in n ? assets.meshes[n.meshKey as string] : undefined;
    if (!mesh || !isThere(mesh)) return 1;
    const {vertices} = unpack(mesh);
    let a = 1;
    for (let i = STRIDE - 1; i < vertices.length; i += STRIDE) a = Math.max(a, vertices[i]);
    return a;
}

// ---------------------------------------------------------------- input

let held: number | undefined, due = 0;

/** Called in front of every picture with the direction that is held. */
export function menuMove(direction: number | undefined): void {
    const now = performance.now(), first = direction !== held;
    held = direction;
    if (direction === undefined || !first && now < due) return;
    const turns = menuTurns() && direction % 2 === 0;
    due = now + (first ? WAIT : turns ? TURNS : REPEAT);
    if (turns) {
        showTurn(direction);
        if (PAGES[name].waits) pressKey(direction === LEFT ? 37 : 39);
    }
    // the first press only shows what is chosen
    if (first && !active) return usePad(true);
    if (turns) return;
    const to = chosen && next(chosen, direction);
    if (to) select(to);
}

/** Presses the button for `what`. The choice stays where it is, so A does the same after X or Y as before. */
export function menuPress(what: "ok" | "back" | "start" | "x" | "y"): void {
    const page = PAGES[name], shown = active;
    usePad(true);
    if (!page || name === "pause3" && performance.now() - opened < LATE) return;
    const c = what === "ok" ? shown ? chosen : undefined : find(page[what]?.split(" ") ?? []);
    if (!c || c.button.removed) return;
    // the next page is known after the next frame of the movie
    choices = [];
    name = "";
    click(c.button);
}

export const usesPad = (): boolean => active;

export function usePad(on: boolean): void {
    if (active === on) return;
    active = on;
    select(chosen);
}

/** The mouse has to move for that: browsers report a movement also when only the page under the cursor has changed. */
export function watchMouse(): void {
    let x = -1, y = -1;
    window.addEventListener("pointermove", e => {
        if (e.clientX === x && e.clientY === y) return;
        [x, y] = [e.clientX, e.clientY];
        usePad(false);
    }, true);
    window.addEventListener("pointerdown", () => usePad(false), true);
}
