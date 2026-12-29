// Smoke test for the browser: plays the game faster than real time with random but repeatable input.
// Run in the console of the dev server: (await import("/tools/bot.ts")).start(seed)
import type * as Display from "../src/flash/display";
import type {Room, Thing} from "../src/game/types";

/** What src/main.ts puts into `window.flash`. */
const f = () => (window as any).flash;
const root = (): typeof Display._root => f().display._root;
/** The clip of the room. It is only there in a game, the bot looks at the frame of `_root` before. */
const game = (): Room => root().room as Room;

const held = new Set<number>();
function key(code: number, down: boolean): void {
    if (held.has(code) === down) return;
    if (down) held.add(code); else held.delete(code);
    window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", {keyCode: code, key: code === 32 ? " " : code === 27 ? "Escape" : "x"} as any));
}

/** The game takes items out of the lists that it can still give, and loops forever once a list has only owned ones. */
function takeFromPools(item: number): void {
    const pools = root() as unknown as Record<string, unknown>;
    for (const k of Object.keys(pools)) {
        const pool = pools[k];
        if (/^(?!trinket).*Pool$/.test(k) && Array.isArray(pool)) pools[k] = pool.filter(x => x !== item);
    }
}

export const errors: string[] = [];
const consoleError = console.error;
const trueRandom = Math.random;
let time = 0;

export function seed(s: number): void {
    Math.random = () => {
        s = s + 0x6d2b79f5 | 0;
        let t = Math.imul(s ^ s >>> 15, 1 | s);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

/** Takes over the player: from now on only step() advances the movie. */
export function takeOver(s?: number): void {
    f().control.paused = true;
    time = f().clock.now();
    f().clock.now = () => time;
    if (s === undefined) Math.random = trueRandom; else seed(s);
    console.error = (...a) => {
        errors.push(a.map(x => x?.stack ?? String(x)).join(" ").slice(0, 600));
        consoleError(...a);
    };
}

export function step(n = 1): void {
    for (let i = 0; i < n; i++) {
        time += 1000 / 30;
        // see the loop guard in vite.config.ts
        (globalThis as any).loops = 0;
        f().step();
    }
}

/** Lets the browser breathe; timers would be throttled in background tabs. */
const breathe = () => new Promise<void>(r => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
        c.port1.close();
        r();
    };
    c.port2.postMessage(0);
});

export async function press(code: number, frames = 3, after = 8): Promise<void> {
    key(code, true);
    step(frames);
    key(code, false);
    step(after);
    await breathe();
}

/** From any screen to the first room. */
export async function start(s = 1): Promise<number> {
    takeOver(s);
    for (let i = 0; i < 40 && root()._currentframe !== 2; i++) await press(32, 3, 30);
    step(60);
    return root()._currentframe;
}

export const isEnemy = (b: Thing | undefined) => b && b !== game().player && b.kind > 9 && b.hp > 0 && !b.isEnding && b._parent;

const log: any[] = [];
/** Clears rooms and walks through doors; returns a summary. */
export async function play(frames: number, options: {god?: boolean; shot?: (n: number) => void} = {}): Promise<any> {
    let wander = [0, 0], room = -1, since = 0, target: Thing | undefined, visited = new Set<number>(), slowest = 0, total = 0;
    const began = performance.now();
    for (let i = 0; i < frames; i++) {
        const g = game(), p = g?.player;
        if (root()._currentframe !== 2 || !p) {
            // cut scenes, game over
            if (i % 40 === 0) await press(32, 3, 5);
            step();
            continue;
        }
        if (options.god) {
            p.hp = p.maxHp;
        }
        if (root().currentRoom !== room) {
            log.push([i, room = root().currentRoom, root().floorNumber, g.things.length]);
            visited.add(room);
            since = i;
            target = undefined;
        }
        const enemies = g.things.filter(isEnemy);
        let dx = 0, dy = 0, ax = 0, ay = 0;
        if (enemies.length && i - since < 1500) {
            const e = enemies.reduce((a, b) => Math.hypot(a.positionX - p.positionX, a.positionY - p.positionY) < Math.hypot(b.positionX - p.positionX, b.positionY - p.positionY) ? a : b);
            const ex = e.positionX - p.positionX, ey = e.positionY - p.positionY;
            if (Math.abs(ex) > Math.abs(ey)) {
                ax = Math.sign(ex);
                dy = Math.abs(ey) > 12 ? Math.sign(ey) : 0;
                dx = Math.abs(ex) < 120 ? -Math.sign(ex) : 0;
            } else {
                ay = Math.sign(ey);
                dx = Math.abs(ex) > 12 ? Math.sign(ex) : 0;
                dy = Math.abs(ey) < 120 ? -Math.sign(ey) : 0;
            }
            // something is in the way: wander about, in the end help a little
            const stuck = i - since;
            if (stuck % 200 > 120) {
                if (stuck % 40 === 0) wander = [Math.sign(trueRandom() - 0.5), Math.sign(trueRandom() - 0.5)];
                [dx, dy] = wander;
            }
            if (options.god && stuck > 400) e.hp = Math.min(e.hp, 1);
            if (options.god && stuck > 600 && stuck % 50 === 0) {
                p.positionX = Math.max(80, Math.min(560, e.positionX + (trueRandom() - 0.5) * 300));
                p.positionY = e.positionY;
            }
        } else {
            if (!target || i % 240 === 0) {
                const open = g.doors.filter(d => d._visible && !d.leadsToSecret);
                const fresh = open.filter(d => !visited.has(d.targetRoom));
                target = (fresh.length ? fresh : open)[Math.floor(trueRandom() * (fresh.length || open.length))];
            }
            if (target) {
                const vertical = Math.abs(target._x - 320) < 100, tx = target._x, ty = target._y;
                dx = Math.abs(tx - p.positionX) > 6 ? Math.sign(tx - p.positionX) : 0;
                dy = Math.abs(ty - p.positionY) > 6 ? Math.sign(ty - p.positionY) : 0;
                // line up with the door first, then walk through it
                if (vertical) dy = dx ? 0 : Math.sign(ty - 280);
                else dx = dy ? 0 : Math.sign(tx - 320);
                if (options.god && i % 200 === 100) {
                    p.positionX = vertical ? tx : tx + Math.sign(320 - tx) * 50;
                    p.positionY = vertical ? ty + Math.sign(280 - ty) * 50 : ty;
                }
                if (i % 200 > 170) {
                    dx = Math.sign(trueRandom() - 0.5);
                    dy = Math.sign(trueRandom() - 0.5);
                }
            }
        }
        key(68, dx > 0);
        key(65, dx < 0);
        key(83, dy > 0);
        key(87, dy < 0);
        key(39, ax > 0);
        key(37, ax < 0);
        key(40, ay > 0);
        key(38, ay < 0);
        const t = performance.now();
        step();
        const ms = performance.now() - t;
        total += ms;
        if (ms > slowest) slowest = ms;
        if (options.shot && i % 100 === 0) options.shot(i);
        if (i % 60 === 0) await breathe();
    }
    for (const k of [...held]) key(k, false);
    return {
        frame: root()._currentframe, chapter: root().floorNumber, room: root().currentRoom, visited: [...visited], errors: errors.length, log: log.slice(-30),
        msPerFrame: +(total / frames).toFixed(2), slowest: +slowest.toFixed(1), seconds: +((performance.now() - began) / 1000).toFixed(1),
        clips: f().display.runningClips(), heap: Math.round(((performance as any).memory?.usedJSHeapSize ?? 0) / 1e6), hp: game()?.player?.hp,
    };
}

/** Runs a script the way the player does: after the timelines of the next frame have advanced. */
export function script(run: () => void): void {
    const d = f().display;
    d.queueAction(d.rootNode, run);
    step();
}

/** Goes on until Isaac stands in a room. */
async function arrive(): Promise<void> {
    for (let i = 0; i < 60 && (root()._currentframe !== 2 || !game()?.player); i++) await press(32, 3, 20);
}

export async function level(chapter: number, alternative = false): Promise<void> {
    // a way to another floor that has begun comes to its end first, the first release never finds rooms for a floor 0
    await arrive();
    script(() => {
        root().floorNumber = chapter - 1;
        // the Cathedral instead of Sheol
        root().heavenlyLight = alternative ? 2 : 0;
        game()?.startNextFloor(false);
    });
    await arrive();
    step(40);
}

export function enter(room: number, frames = 2): void {
    script(() => {
        game()?.hidePlayerThings();
        game()?.leaveRoom();
        root().currentRoom = room;
        root().gotoAndStop("reset");
    });
    step(frames);
}

/** Visits every room of the given chapters, with a few random items in each level. */
export async function tour(chapters: number[], options: {frames?: number; alternative?: boolean; items?: number; shot?: (name: string) => Promise<void> | void} = {}): Promise<any[]> {
    const report: any[] = [];
    for (const c of chapters) {
        await level(c, options.alternative);
        if (!game()?.itemCounts) {
            report.push({chapter: c, failed: root()._currentframe});
            continue;
        }
        const items: number[] = [];
        for (let i = 0; i < (options.items ?? 3); i++) {
            const n = 1 + Math.floor(Math.random() * 190);
            items.push(n);
            script(() => {
                if (game()) game().itemCounts[n] = root().itemCounts[n] = 1;
                takeFromPools(n);
            });
        }
        const rooms = Object.keys(root().roomLayouts ?? []).map(Number).filter(n => n > 0 && root().roomLayouts[n]);
        const before = errors.length;
        let worst = 0;
        for (const r of rooms) {
            enter(r);
            if (options.shot) {
                await play(45, {god: true});
                await options.shot(`c${c}${options.alternative ? "b" : ""}-r${r}`);
            }
            const x = await play(options.frames ?? 300, {god: true});
            worst = Math.max(worst, x.slowest);
        }
        report.push({chapter: root().floorNumber, rooms: rooms.length, items, boss: root().bossNumber, errors: errors.length - before, worst, frame: root()._currentframe});
    }
    return report;
}

/**
 * Plays the same game each time and returns a checksum of everything on the screen for each room: two versions of the logic that are meant to
 * do the same have to give the same list. Open the page with `?version=eternal&nowait&paused` and call it first.
 */
export async function trace(chapters: [number, boolean][], frames = 150, s = 1, notes?: (list: string[]) => void): Promise<string[]> {
    const {display, control, clock} = f(), list: string[] = [];
    if (location.hostname !== "test.localhost") throw new Error("This deletes the saves, open http://test.localhost:5173/?version=eternal&nowait&paused");
    window.addEventListener("pagehide", () => localStorage.clear());
    if (localStorage.length) throw new Error("There were saves when the page was opened, now it can be reloaded");
    clock.now = () => 1e5;
    takeOver(s);
    // the game waits for the end of sounds, they have to go by the time of the bot too
    await f().audio.suspend();
    Object.defineProperty(f().audio, "currentTime", {get: () => time / 1000});
    Object.defineProperty(f().audio, "state", {get: () => "suspended"});
    performance.now = () => time;
    const draw = Math.random;
    let sum = 0, draws = 0, dice = s;
    Math.random = () => {
        draws++;
        return draw();
    };
    const words = new Uint32Array(2), number = new Float64Array(words.buffer);
    const add = (v: number) => {
        // -0 and the many kinds of NaN are not a difference
        const x = v + 0;
        number[0] = x === x ? x : 12345;
        for (const w of words) sum = Math.imul(sum ^ w, 0x01000193) >>> 0;
    };
    const look = (n: any) => {
        add(n.id);
        add(n.visible ? 1 : 0);
        for (const v of n.m) add(v);
        for (const v of n.cx) add(v);
        if (n.frame) add(n.frame);
        for (const c of n.children ?? []) look(c);
    };
    // not Math.random: the game must not get other numbers because of the bot
    const roll = (n: number) => (dice = Math.imul(dice ^ dice >>> 15, 0x2c1b3c6d) + 0x9e3779b9 >>> 0) % n;
    const run = (n: number) => {
        for (let i = 0; i < n; i++) {
            if (i % 9 === 0) for (const k of [65, 68, 83, 87, 37, 38, 39, 40]) key(k, roll(3) === 0);
            if (i % 50 === 20) key(32, true);
            if (i % 50 === 24) key(32, false);
            if (i % 70 === 40) key(69, true);
            if (i % 70 === 44) key(69, false);
            const p = game()?.player;
            // a third of the rooms with an Isaac who can not die, but he is hurt
            if (p && list.length % 3) p.hp = Math.max(p.hp, 2);
            // something always dies
            if (p && i === frames - 50) for (const b of game().things) if (isEnemy(b)) b.hp = Math.min(b.hp, 1);
            if (p && i === frames - 30) for (const b of game().things) if (isEnemy(b)) b.hp = 0;
            step();
            look(display.rootNode);
            add(draws);
        }
        for (const k of [...held]) key(k, false);
    };
    const note = (what: string) => {
        list.push(`${what}: ${sum.toString(16)} ${draws}`);
        notes?.(list);
    };
    control.paused = true;
    for (let i = 0; i < 40 && root()._currentframe !== 2; i++) {
        await press(32, 3, 30);
        look(display.rootNode);
    }
    note("start");
    for (const [chapter, alternative] of chapters) {
        await level(chapter, alternative);
        if (!game()?.itemCounts) {
            note(`${chapter}: no room`);
            continue;
        }
        script(() => {
            for (let i = 0; i < 4; i++) {
                const n = 1 + roll(197);
                game().itemCounts[n] = root().itemCounts[n] = 1;
                takeFromPools(n);
            }
            root().activeItem = 33 + roll(150);
            root().itemCharge = 100;
            root().bombs = root().keys = root().coins = 20;
        });
        for (const r of Object.keys(root().roomLayouts ?? []).map(Number).filter(n => n > 0 && root().roomLayouts[n])) {
            if (root()._currentframe !== 2) break;
            enter(r);
            run(frames);
            note(`${chapter}${alternative ? "b" : ""}/${r}`);
            await breathe();
        }
    }
    note(`end, ${errors.length} errors`);
    return list;
}

/** Time of the made up display, it must not go back. */
let displayTime = 1e6;

/**
 * Walks and shoots left and right as fast as fingers can and checks every picture: each object has to be where the last frames of the
 * movie took it ("strayed") and on the way from its place in the picture before to its new place ("jumped"), and no tear may come up from
 * the floor ("rose"). The time is made up, so neither the speed of the machine nor its display matters.
 */
export async function shake(pictures = 1200, hz = 120): Promise<any> {
    const {display, stats, control, advance} = f(), {tween} = display;
    const rooms = Object.keys(root().roomLayouts).map(Number).filter(n => n > 0 && root().roomLayouts[n]);
    for (const r of rooms) {
        enter(r);
        step(30);
        if ((game()?.things ?? []).filter(isEnemy).length > 2) break;
    }
    const enemies = game().things.filter(isEnemy).length;
    // The last true positions of every object of the room, in twips. Frames ahead of their time cut the way of the picture short, so after
    // several of them in a row it can still be on its way to a place where the object has been for a while.
    const ways = new Map<any, [number, number][]>(), wrong: Record<string, {n: number; px: number; first: string}> = {};
    /** Distance of the objects from Isaac and for how many frames it has been the same. */
    const apart = new Map<any, {x: number; y: number; frames: number}>();
    let shown = new Map<any, {at: number[]; to: number[]}>();
    let side = 0, checked = 0, change = 0;
    const first = stats.frames, ticked = control.ticked;
    control.ticked = () => {
        ticked();
        const g = game();
        for (const n of g?.__.children ?? []) {
            const w = ways.get(n) ?? [], isaac = n === g.player?.__;
            w.push([n.m[4], n.m[5]]);
            // the picture may take Isaac one frame ahead, and with him what he carries or pushes
            const to = g.player?.__.m ?? n.m, x = n.m[4] - to[4], y = n.m[5] - to[5], o = apart.get(n);
            const together = o && Math.abs(o.x - x) <= 2 && Math.abs(o.y - y) <= 2 ? o.frames + 1 : 0;
            apart.set(n, {x, y, frames: together});
            if (n.lead && together > 1) w.push([n.lead[4], n.lead[5]]);
            ways.set(n, w.slice(isaac || together > 1 ? -16 : -8));
        }
    };
    for (let i = 0; i < pictures; i++) {
        const g = game(), p = g?.player;
        if (!p || root()._currentframe !== 2) break;
        p.hp = p.maxHp;
        if (i === change) {
            side = 1 - side;
            for (const [k, on] of [[65, !side], [68, side], [37, !side], [39, side]] as const) key(k, !!on);
            change = i + 4 + Math.floor(Math.random() * 10);
        }
        displayTime += 1000 / hz;
        time += 1000 / hz;
        (globalThis as any).loops = 0;
        const k = advance(displayTime), objects: any[] = g.__.children;
        tween.on = true;
        tween.k = k;
        const picture: typeof shown = new Map();
        for (const n of objects) {
            const w = ways.get(n), old = shown.get(n), to = n.lead ?? n.m, m = n.shownMatrix();
            // the first pictures show the way from places that are not known here
            if (!w || !n.visible || stats.frames - first < 4) continue;
            picture.set(n, {at: [m[4], m[5]], to: [to[4], to[5]]});
            checked++;
            const outside = (points: number[][]) => Math.max(...[0, 1].map(a => {
                const values = points.map(q => q[a]);
                return Math.max(Math.min(...values) - m[4 + a], m[4 + a] - Math.max(...values), 0);
            })) / 20;
            const who = n === p.__ ? "Isaac" : n.object?.kind === 2 ? "tears" : isEnemy(n.object) ? "enemies" : "others";
            const text = (q: any) => `${(q[4] / 20).toFixed(1)},${(q[5] / 20).toFixed(1)}`;
            const note = (what: string, px: number, pair = "") => {
                if (px < 0.25) return;
                const e = wrong[`${who} ${what}`] ??= {n: 0, px: 0, first: `kind ${n.object?.kind}, picture ${i}, shown ${text(m)}, was ${w.map(q => text([0, 0, 0, 0, ...q])).join(" ")}, lead ${n.lead ? text(n.lead) : "-"}`};
                e.n++;
                e.px = Math.max(e.px, Math.round(px * 10) / 10);
            };
            note("strayed", outside(w));
            // tears fall to the floor, they never rise from it
            const d = n.object?.kind === 2 && n.object.sprite?.__;
            if (d) note("rose", Math.max(0, (d.shownMatrix()[5] - d.m[5]) / 20 - 8));
            if (old) note("jumped", outside([old.at, old.to, [to[4], to[5]]]));
        }
        shown = picture;
        tween.on = false;
        tween.k = 1;
    }
    control.ticked = ticked;
    for (const k of [...held]) key(k, false);
    return {enemies, checked, wrong, framesPerSecond: +((stats.frames - first) / (pictures / hz)).toFixed(1)};
}

/**
 * Lets the game cut to black and come back on a made up display of 120 Hz. Returns the brightness before, at the darkest and at the end,
 * and the largest step between two pictures.
 */
export function fade(): {before: number; darkest: number; after: number; step: number} {
    const {display, clock, step: frame, render} = f(), canvas = document.querySelector<HTMLCanvasElement>("#stage")!, now = clock.now;
    const g = Object.assign(document.createElement("canvas"), {width: 64, height: 48}).getContext("2d", {willReadFrequently: true})!;
    const bright = () => {
        g.drawImage(canvas, 0, 0, 64, 48);
        const d = g.getImageData(0, 0, 64, 48).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
        return sum / (64 * 48 * 3);
    };
    let t = now();
    clock.now = () => t;
    const go = () => {
        t += 1000 / 30;
        frame();
    };
    for (let i = 0; i < 90; i++) go();
    render(1);
    const shown = [bright()];
    display.queueAction(root().__, ($: typeof Display._root) => $.fadeScreen(120));
    for (let i = 0; i < 70; i++) {
        go();
        for (let k = 1; k <= 4; k++) {
            render(k / 4);
            shown.push(bright());
        }
    }
    clock.now = now;
    return {before: shown[0], darkest: Math.min(...shown), after: shown.at(-1)!, step: Math.max(...shown.slice(1).map((v, i) => Math.abs(v - shown[i])))};
}

// ------------------------------------------------------------ figures

type Rect = [number, number, number, number];
interface Part { slot: string; parent: any; scripted: boolean; box: Rect }
const product = (a: number[], b: number[]) => [
    a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
];

/** The visible drawings of an object in pixels of the game, with their places in it. */
function parts(n: any, m: number[], out: Part[] = [], slot = "", scripted = false): Part[] {
    if (!n.visible) return out;
    const w = product(m, n.shownMatrix());
    for (const c of n.children ?? []) parts(c, w, out, `${slot}/${c.depth}`, slot !== "" && (scripted || n.scripted));
    const b = n.def?.b;
    if (n.children || !b) return out;
    const x = [b[0], b[2]].flatMap(u => [b[1], b[3]].map(v => (w[0] * u + w[2] * v + w[4]) / 20)), y = [b[0], b[2]].flatMap(u => [b[1], b[3]].map(v => (w[1] * u + w[3] * v + w[5]) / 20));
    out.push({slot, parent: n.parent, scripted: scripted || n.scripted, box: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]});
    return out;
}

/** How often something was wrong, by how many pixels at most, and in which picture of which enemy first. */
interface Wrong { n: number; px: number; first?: string }
/** What figures() is looking at, for its report. */
let scene = "";
/** Findings with the largest first, without those below 10 pixels or in only two frames: a new drawing of another size looks like that. */
const serious = (wrong: Record<string, Wrong>) => Object.fromEntries(Object.entries(wrong).filter(([, e]) => e.px >= 10 && e.n > 8).sort((a, b) => b[1].px - a[1].px));

const middle = (b: Rect, axis: number) => (b[axis] + b[axis + 2]) / 2;
const side = (i: number) => (b: Rect, axis: number) => b[axis + i];
const apart = (a: Rect, b: Rect) => a.map((v, i) => v - middle(b, i % 2)) as Rect;
const around = (list: Part[]): Rect => [0, 1, 2, 3].map(i => (i < 2 ? Math.min : Math.max)(...list.map(p => p.box[i]))) as Rect;

/**
 * Checks the figures in `pictures` pictures: their parts must stay together ("torn") and their middle on the way that the last three frames of the
 * movie have taken ("off"). `each` plays.
 */
function figures(pictures: number, hz: number, each: (picture: number) => void, wrong: Record<string, Wrong>, seen?: (picture: number) => void): number {
    const {display, stats, control, advance} = f(), {tween} = display, ticked = control.ticked, first = stats.frames;
    const ways = new Map<any, {box: Rect; parts: Map<string, Part>}[]>(), still = [1, 0, 0, 1, 0, 0];
    let checked = 0;
    control.ticked = () => {
        ticked();
        for (const n of game()?.__.children ?? []) {
            const list = parts(n, still), way = ways.get(n) ?? [];
            if (!list.length) {
                ways.delete(n);
                continue;
            }
            const state = {box: around(list), parts: new Map(list.map(p => [p.slot, p]))};
            if (n.lead) {
                const [x, y] = [(n.lead[4] - n.m[4]) / 20, (n.lead[5] - n.m[5]) / 20], b = state.box;
                way.push({...state, box: [b[0] + x, b[1] + y, b[2] + x, b[3] + y]});
            }
            way.push(state);
            ways.set(n, way.slice(-3));
        }
    };
    for (let i = 0; i < pictures && game()?.player; i++) {
        each(i);
        displayTime += 1000 / hz;
        time += 1000 / hz;
        (globalThis as any).loops = 0;
        tween.k = advance(displayTime);
        seen?.(i);
        for (const n of stats.frames - first < 5 ? [] : game()?.__.children ?? []) {
            tween.on = true;
            const list = parts(n, still).slice(0, 14), way = ways.get(n), thing = n.object as Thing | undefined;
            tween.on = false;
            // tears splash and grow, what is outside of the room is not a figure
            if (!list.length || !way || thing?.kind === 2 || thing?.kind === undefined && !thing?.name && n.depth > 0 && around(list)[2] < 0) continue;
            checked++;
            const note = (what: string, px: number, pair = "") => {
                if (px < 1) return;
                const e = wrong[`kind ${thing?.kind ?? thing?.name ?? n.id} ${what}`] ??= {n: 0, px: 0, first: `${scene} ${i} at ${n.depth} ${pair}`};
                e.n++;
                e.px = Math.max(e.px, Math.round(px * 10) / 10);
            };
            // a new drawing may be larger or smaller, so one of its sides or its middle has to be in place
            const outside = (now: Rect, known: Rect[]) => Math.max(...[0, 1].map(axis => Math.min(...[side(0), middle, side(2)].map(at => {
                const v = at(now, axis), all = known.map(b => at(b, axis));
                return Math.max(Math.min(...all) - v, v - Math.max(...all), 0);
            }))));
            let torn = 0, pair = "";
            for (const a of list) for (const b of list) {
                const past = way.filter(s => s.parts.has(a.slot) && s.parts.has(b.slot));
                if (a === b || !past.length || past.length === 1 && (a.parent !== b.parent || a.scripted !== b.scripted)) continue;
                const px = outside(apart(a.box, b.box), past.map(s => apart(s.parts.get(a.slot)!.box, s.parts.get(b.slot)!.box)));
                if (px > torn) [torn, pair] = [px, `${a.slot} ${b.slot}`];
            }
            note("torn", torn, pair);
            if (list.length < 14) note("off", outside(around(list), way.map(s => s.box)));
        }
        tween.k = 1;
    }
    control.ticked = ticked;
    return checked;
}

/** Numbers of all enemies and bosses, the game has nothing for the two that are left out. */
const KINDS = Array.from({length: 93}, (_, i) => i + 10).filter(kind => kind !== 70 && kind !== 95);

/**
 * Every enemy and boss alone in a room: 2 seconds of its life, 2 seconds of being hurt and 2 seconds of dying. The figures must be on the way
 * between the last frames of the movie in each picture. `seen` gets every picture to have a look at it.
 */
export async function parade(kinds = KINDS, hz = 120, seen?: (kind: number, picture: number, enemy: Thing | undefined) => void): Promise<any> {
    const wrong: Record<string, Wrong> = {}, missing: number[] = [], alive: number[] = [];
    let checked = 0;
    for (const kind of kinds) {
        seed(kind);
        if (kind % 10 === 0 || !game()?.player) await level(1);
        for (const b of game().things) if (b && b !== game().player && b.kind > 1) b.isFinished = true;
        step(4);
        let enemy: Thing | undefined;
        script(() => enemy = game().createThing(250, 240, 0, 0, 0, 0, kind));
        if (!enemy?._parent) {
            missing.push(kind);
            continue;
        }
        step(2);
        scene = `kind ${kind} picture`;
        const second = hz, all = () => (game()?.things ?? []).filter(b => b && b !== game().player && b.kind > 9 && b._parent);
        checked += figures(second * 6, hz, i => {
            const p = game().player;
            p.hp = p.maxHp;
            if (i === 0) [p.positionX, p.positionY] = [480, 380];
            if (i % (second / 4) || i < 2 * second) return;
            // hurt four times in a second, for the last two seconds until everything is dead
            for (const e of all()) f().display.queueAction(e.__, () => game()?.hurtThing(e, i < 4 * second ? 1 : 1e4));
        }, wrong, i => seen?.(kind, i, enemy));
        if (all().some(e => e === enemy && !e.isEnding)) alive.push(kind);
        await breathe();
    }
    return {checked, missing, alive, wrong: serious(wrong)};
}

/**
 * The same for everything else: things to pick up, chests, machines, bombs and troll bombs with their explosions, fires and blocks that are
 * destroyed, and the companions that come with the items.
 */
export async function things(hz = 120, seen?: (name: string, picture: number, thing: Thing | undefined) => void): Promise<any> {
    const wrong: Record<string, Wrong> = {}, names: string[] = [];
    let checked = 0, thing: Thing | undefined;
    const show = async (name: string, seconds: number, make: ($: Room) => Thing | false | undefined | void, act?: ($: Room, second: number) => void) => {
        const g = game(), p = g?.player;
        if (!p || root()._currentframe !== 2) return void await level(1);
        for (const b of g.things) if (b && b !== p && b.kind > 2) b.isFinished = true;
        [p.positionX, p.positionY, p.velocityX, p.velocityY] = [130, 250, 0, 0];
        step(4);
        script(() => thing = make(game()) || undefined);
        scene = `${name} picture`;
        names.push(name);
        checked += figures(seconds * hz, hz, i => {
            const now = game();
            now.player.hp = now.player.maxHp;
            if (i % (hz / 2) === 0 && i) f().display.queueAction(now.__, () => act?.(game(), i / hz));
            key(68, i > hz && i < seconds * hz - hz / 2);
        }, wrong, i => seen?.(name, i, thing));
        for (const code of [...held]) key(code, false);
        await breathe();
    };
    seed(1);
    await level(1);
    const at = [250, 250, 0, 0, 0, 0] as const;
    for (let kind = 500; kind < 542; kind++) await show(`thing ${kind / 100}`, 3, $ => {
        root().coins = root().keys = 9;
        return $.createThing(...at, kind / 100);
    });
    // the colour of a bomb is random, 3 and 5 are troll bombs
    for (const col of [1, 2, 3, 5]) await show(`bomb to pick up ${col}`, 5, $ => {
        let b: Thing | undefined;
        for (let i = 0; i < 400 && b?.subtype !== col; i++) {
            if (b) b.isFinished = true;
            b = $.createThing(...at, 5.04);
        }
        return b;
    });
    for (const kind of [2, 3, 4]) for (const ups of [0, 106, 140]) await show(`bomb ${kind} with ${ups}`, 4, $ => {
        if (ups) $.itemCounts[ups] = 1;
        $.current = {positionX: 250, positionY: 250} as Thing;
        const b = $.placeBomb(kind);
        if (ups) $.itemCounts[ups] = 0;
        return b;
    });
    for (const kind of [0, 1, 4, 5, 6]) await show(`explosion ${kind}`, 2, $ => ($.current = $.player, $.spawnExplosion(250, 250, kind, kind === 1 ? 4 : 0)));
    await show("fart", 2, $ => $.releasePoisonGas());
    for (const [name, life] of [["breakblock", 1.9], ["breakblock2", 1.9], ["breakblock3", 1.9], ["breakblock4", 1.9], ["egg", 1.3], ["fireblock", 1.4], ["fireblock2", 1.41], ["locktile", 4]] as const) {
        let e = 0;
        await show(name, 5, $ => {
            e = $.getTileAt(320, 300);
            $.nextBlockIndex = 9999;
            $.tileValues[e] = life;
            $.placeBlock(name, e);
            return $[`de${e}`];
        }, $ => $.damageTile(e, 0));
        if (game()?.tileValues) script(() => game().tileValues[e] = 0);
    }
    for (let item = 1; item < 197; item += 7) await show(`items from ${item}`, 3, $ => {
        for (let i = item; i < item + 7; i++) {
            $.itemCounts[i] = root().itemCounts[i] = 1;
            takeFromPools(i);
        }
        return $.player;
    });
    return {checked, shown: names.length, wrong: serious(wrong)};
}

/**
 * How far Isaac moves in the picture with each frame, in the empty room: he walks to the right, slows down and turns round. `jerk` is the largest
 * change of that, 3 pixels are usual.
 */
export function walk(): {steps: number[]; jerk: number} {
    const g = game(), p = g.player, steps: number[] = [];
    for (const b of g.things) if (b && b !== p) b.isFinished = true;
    step(3);
    g.tileValues.fill(0);
    [p.positionX, p.positionY, p.velocityX, p.velocityY] = [320, 280, 0, 0];
    step(3);
    const place = () => (p.__.lead ?? p.__.m)[4] / 20;
    let last = place();
    for (const [code, frames] of [[68, 9], [0, 5], [65, 9]]) {
        if (code) key(code, true);
        for (let i = 0; i < frames; i++) {
            step();
            steps.push(place() - last);
            last = place();
        }
        if (code) key(code, false);
    }
    return {steps, jerk: Math.round(Math.max(...steps.slice(1).map((s, i) => Math.abs(s - steps[i]))) * 10) / 10};
}

/**
 * Walks through `n` doors. In each picture Isaac has to go on his way through a door or its wall at the pace of a walk (`jump`: by how many
 * pixels he was too fast, `worst` says where), he must not be `missing` nor drawn `over` a lintel. The old room must not be `lost` while it slides
 * away.
 */
export function doors(n: number, hz = 120): {passed: number; missing: number; jump: number; over: number; lost: number; worst?: object} {
    const {display, advance} = f(), {tween, doorway} = display, result = {passed: 0, missing: 0, jump: 0, over: 0, lost: 0, worst: undefined as object | undefined};
    for (let i = 0; i < n; i++) {
        // also through the pictures between two levels
        for (let k = 0; k < 40 && (root()._currentframe !== 2 || !game()?.player || game().trapdoorX > 0); k++) {
            key(32, true);
            step(3);
            key(32, false);
            step(20);
        }
        const g = game(), p = g?.player, room = root().currentRoom;
        if (!p) break;
        for (const b of g.things) if (b && b !== p && b.kind > 9) b.isFinished = true;
        step(60);
        const open = g.doors.filter(d => d._visible && !d.leadsToSecret), d = open[i % open.length];
        if (!d) continue;
        const vertical = Math.abs(d._x - 320) < 100, side = vertical ? Math.sign(d._y - 280) : Math.sign(d._x - 320);
        const code = vertical ? (side < 0 ? 87 : 83) : side < 0 ? 65 : 68;
        [p.positionX, p.positionY, p.velocityX, p.velocityY] = [vertical ? 320 : d._x - side * 60, vertical ? d._y - side * 60 : 280, 0, 0];
        key(code, true);
        let last: {home: any; at: number[]} | undefined, entered = false;
        for (let k = 0; k < hz * 1.5; k++) {
            displayTime += 1000 / hz;
            time += 1000 / hz;
            (globalThis as any).loops = 0;
            tween.k = advance(displayTime);
            // the introduction of a boss
            if (root()._currentframe !== 2) break;
            // the game hides him when he falls through a trap door to the next level
            if (game()?.trapdoorX > 0) break;
            if (!entered && root().currentRoom !== room) {
                entered = true;
                if (root().oldRoomBitmap.empty) result.lost++;
            }
            const isaac = game()?.player?.__, node = doorway.copy ?? isaac, home = doorway.copy ? doorway.room : isaac?.parent;
            tween.on = true;
            const m = home?.visible && node?.visible && node.shownMatrix();
            tween.on = false;
            tween.k = 1;
            if (!m) result.missing++;
            const at = m ? [m[4] / 20, m[5] / 20] : undefined;
            if (at && (at[0] < 60 || at[0] > 580 || at[1] < 140 || at[1] > 420) && !doorway.area) result.over++;
            if (at && entered && last?.home === home) {
                const {roomFrame, player: {velocityX, velocityY, positionX, positionY}} = game();
                // The walk through the wall takes 21 frames, 5 to 6 pixels each. In the last one Isaac begins to go on by himself, and things
                // that he has found can make him faster than the usual 9 pixels.
                const pace = doorway.copy && roomFrame < 20 ? 6.5 : Math.max(9, Math.hypot(velocityX, velocityY));
                const jump = Math.hypot(at[0] - last!.at[0], at[1] - last!.at[1]) - pace * 30 / hz;
                // in the room behind the door something may push him
                if (roomFrame < 27 && jump > result.jump) {
                    result.jump = jump;
                    result.worst = {door: i, side: code, picture: k, frame: roomFrame, from: last!.at, at, positionX, positionY, velocityX, velocityY, copy: !!doorway.copy};
                }
            }
            last = at && {home, at};
        }
        key(code, false);
        if (entered) result.passed++;
    }
    result.jump = Math.round(Math.max(0, result.jump) * 10) / 10;
    return result;
}

// ------------------------------------------------------------ pictures

/**
 * Plays and compares the picture, of which only the changes were drawn, with the same one drawn from scratch: `wrong` is the largest number
 * of pixels that differ visibly, `drawn` the average share of the screen that was drawn.
 */
export async function redraw(frames: number, every = 5): Promise<{wrong: number; drawn: number; draws: number}> {
    const {renderer, step: next} = f(), result = {wrong: 0, drawn: 0, draws: 0};
    let n = 0;
    f().step = () => {
        next();
        const k = [1, 0.3, 0.7][n++ % 3];
        f().render(k);
        result.drawn += renderer.drawn;
        result.draws += renderer.draws;
        if (n % every) return;
        const a = renderer.pixels();
        renderer.reset();
        f().render(k);
        const b = renderer.pixels();
        let wrong = 0;
        for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 24) wrong++;
        result.wrong = Math.max(result.wrong, wrong);
    };
    try {
        await play(frames, {god: true});
    } finally {
        f().step = next;
    }
    return {wrong: result.wrong, drawn: +(result.drawn / n).toFixed(3), draws: Math.round(result.draws / n)};
}

/** The poops with an Eternal Fly that belong to the plan of the room: their tiles, how many are whole, and the flies around them. */
export function flyPoops(): {tiles: number[]; whole: number; flies: number} {
    const g = game(), poop = (tile: number) => g[`de${tile}` as `de${number}`];
    const tiles = [...g.tileValues.keys()].filter(i => poop(i)?.isFlyPoop && g.tileValues[i] !== 1.5);
    return {
        tiles, whole: tiles.filter(i => g.tileValues[i] > 1).length,
        flies: g.things.filter(t => t?.kind === 96 && tiles.some(i => poop(i) === t.linked)).length,
    };
}

/** What a run has to bring along when the page was closed: Isaac, the floor, what lies in this room and which doors are there. */
function sight(): string {
    const r = root(), {player, things, doors} = game(), {whole, flies} = flyPoops();
    // Things push each other apart for as long as Isaac is there, and what flies around him comes only with the next room. An Eternal Fly (96)
    // belongs to something else. The game makes new ones for the whole poops each time it builds the room. Only how many are missing is compared:
    // for a room that Isaac knows it no longer rolls the dice, so a golden poop is one with a fly then, and one that got its fly by chance has none.
    const pickups = r.roomPickups.map((list: number[][], room: number) =>
        list?.map(([kind, x, y]) => room === r.currentRoom ? [kind] : [kind, Math.round(x), Math.round(y)]));
    return JSON.stringify([
        r.floorNumber, r.roomLayouts, r.currentRoom, r.visitedRooms, pickups, player.hp, player.maxHp, r.soulHearts, r.coins, r.bombs, r.keys, r.activeItem,
        r.itemCounts, r.treasurePool, things.filter(t => t && t.kind > 3 && t.kind !== 96 && !t.isEmpty).map(t => [t.kind, t.item, t.subtype]), Object.values(doors).map(d => d._visible),
        document.querySelector("#seed")!.textContent, whole - flies,
    ]);
}

/**
 * Plays a bit with `qualityOfLife` and stops in the treasure room, there with the item, after a fight or after the one with the boss, for goOn()
 * after the page was opened again. The poops are the ones that an Eternal Fly circles around, not every seed has them.
 */
export async function leave(where: "treasure" | "item" | "fight" | "boss" | "poop" | "broken poop" = "treasure"): Promise<string> {
    f().settings.qualityOfLife = true;
    // the run gets its seed when it begins
    script(() => game().startNextFloor(true));
    do await level(3); while (!(root().treasureRoom > 0));
    const r = root(), {bossRoom, firstBossRoom, miniBossRoom, treasureRoom} = r;
    r.coins = 17;
    r.bombs = 5;
    r.soulHearts = 1.5;
    script(() => r.itemCounts[12] = game().itemCounts[12] = 1);
    const rooms = [...r.roomLayouts.keys()].filter(i => r.roomLayouts[i] && ![bossRoom, firstBossRoom, miniBossRoom, treasureRoom].includes(i));
    for (const room of rooms.slice(0, 4)) {
        enter(room);
        for (const t of game().things) if (isEnemy(t)) t.isFinished = true;
        script(() => game().createThing(260, 260, 0, 0, 0, 0, 5.02));
        step(20);
    }
    if (where === "treasure" || where === "item") {
        enter(treasureRoom);
        step(40);
        const has = () => [r.activeItem, r.itemCounts].join(), before = has(), item = game().things.find(t => t?.item > 0)!;
        for (let i = 0; where === "item" && has() === before; i++) {
            if (i > 200) throw new Error("Isaac can not take the item");
            game().player.positionX = item.positionX;
            game().player.positionY = item.positionY + 20;
            step();
        }
        // the Eternal Fly around it would hurt him, and the game does not bring it back either when he comes again
        for (const t of game().things) if (t?.kind === 96) t.isFinished = true;
    } else if (where === "poop" || where === "broken poop") {
        const clear = () => {
            for (let i = 0; i < 60; i++) {
                for (const t of game().things) if (isEnemy(t) && t!.kind !== 96) t!.isFinished = true;
                step();
            }
        };
        const room = rooms.slice(4).find(room => {
            enter(room);
            step(20);
            return flyPoops().flies;
        });
        if (room === undefined) throw new Error("There is no poop with a fly");
        clear();
        // the fly attacks as soon as its poop is broken
        if (where === "broken poop") for (const tile of flyPoops().tiles) for (let i = 0; i < 40 && game().tileValues[tile] > 1; i++)
            script(() => game().damageTile(tile, 0));
        step(5);
        clear();
    } else {
        // without going through another door
        const some = where === "boss" ? [bossRoom] : rooms.slice(4);
        do {
            if (!some.length) throw new Error("There is no room with a fight");
            enter(some.shift()!);
            // the picture of the boss comes first
            await arrive();
            step(20);
        } while (!monsters().length);
        r.coins = 23;
        for (let i = 0; i < 300 && game().framesSinceClear < 30; i++) {
            for (const t of monsters()) t.isFinished = true;
            step();
        }
    }
    step(40);
    f().control.shown();
    return sight();
}

/** What belongs to Isaac in the middle of a fight, what lies on the floor and which monsters there are. */
interface Fight { has: string; lying: number[][]; enemies: string }
/** The Eternal Flies (96) belong to their poops, see flyPoops(). */
const monsters = () => game().things.filter(t => isEnemy(t) && t!.kind !== 96) as Thing[];
/** With what the game has decided by chance: the variant, and champions. */
const look = (t: Thing) => [t.kind, t.variant || 0, t.isChampion ? "champion" : "", t.championType || ""].filter(x => x !== "").join(":");
function inFight(enemies = monsters().map(look).sort().join()): Fight {
    const r = root(), {player} = game();
    const has = [player.hp, player.maxHp, r.soulHearts, r.hasEternalHeart, r.coins, r.bombs, r.keys, r.activeItem, r.itemCharge, r.heldPillOrCard];
    return {
        has: [...has, "items", ...r.itemCounts.map((n, i) => n ? `${i}:${n}` : "").filter(Boolean)].join(" "), enemies,
        lying: r.roomPickups[r.currentRoom].map(([kind, x, y]) => [+kind.toFixed(4), Math.round(x), Math.round(y)]).sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    };
}

/** Goes to a floor with a challenge room. Only even floors can have the challenge with bosses, that one has two waves and the other one three. */
async function challengeFloor(bosses: boolean): Promise<void> {
    for (let i = 0; i < 100; i++) {
        await level(bosses ? 4 : 3);
        if (root().challengeRoom > 0 && !!root().challengeRoomType === bosses) return;
    }
    const r = root();
    throw new Error(`No challenge: ${[r._currentframe, r.floorNumber, r.challengeRoom, r.challengeRoomType, game()?.player?.hp, r.pauseMenu?._currentframe]}`);
}

/**
 * Stops in the middle of a fight, for fightAgain(): Isaac has taken a coin and laid a bomb, a shot of Greed has hit him and knocked coins out of
 * him, and one of the monsters is dead if there are more. In the challenge he has taken the item, `wave` is the one that he does not beat any
 * more; with `isBetween` it is not there yet. Then the game is paused.
 */
export async function leaveFight(where: "fight" | "boss" | "challenge", wave = 1, isBetween = false, tries = 5): Promise<Fight> {
    f().settings.qualityOfLife = true;
    script(() => game().startNextFloor(true));
    await challengeFloor(false);
    const r = root(), {bossRoom, firstBossRoom, miniBossRoom, treasureRoom, challengeRoom} = r, special = [bossRoom, firstBossRoom, miniBossRoom, treasureRoom, challengeRoom];
    Object.assign(r, {coins: 17, bombs: 5, keys: 2, soulHearts: 3});
    const rooms = where === "boss" ? [bossRoom] : where === "challenge" ? [challengeRoom] : [...r.roomLayouts.keys()].filter(i => r.roomLayouts[i] && !special.includes(i));
    const fights = () => monsters().length > 0;
    do {
        if (!rooms.length) throw new Error("There is no room with a fight");
        enter(rooms.shift()!);
        await arrive();
        step(20);
    } while (!fights() && where !== "challenge");
    const {player} = game(), here = r.currentRoom;
    if (where === "challenge") {
        // an item, a chest or one with a lock
        const prize = game().things.find(t => t?.kind === 5 && [5, 6, 10].includes(t.sprite._currentframe))!;
        for (let i = 0; !(game().challengeStage === wave + (isBetween ? 1 : 2) && fights() !== isBetween); i++) {
            if (i > 1500) throw new Error("The wave does not come");
            if (game().challengeStage === 1) Object.assign(player, {positionX: prize.positionX, positionY: prize.positionY + 20});
            if (game().challengeStage < wave + 2 && i % 5 === 0) for (const t of monsters()) t.isFinished = true;
            game().invulnerableUntil = game().roomFrame + 100;
            step();
        }
        step(isBetween ? 12 : 5);
    }
    const all = inFight().enemies;
    script(() => game().createThing(player.positionX, player.positionY, 0, 0, 0, 0, 5.02));
    step(isBetween ? 5 : 30);
    script(() => {
        r.bombs--;
        game().spawnAtFreeSpot(200, 330, 0, 5.01);
        game().spawnAtFreeSpot(420, 330, 0, 5.03);
    });
    // the rest of the monsters may do what they want, but Isaac stays as he is
    game().invulnerableUntil = game().roomFrame + 1000;
    const [one, other] = monsters();
    if (other) one.isFinished = true;
    // the next wave is there after 40 frames
    step(isBetween ? 1 : 60);
    // he may catch the coins again at once
    for (let i = 0; i < 8 && !isBetween && !inFight().lying.some(([kind]) => Math.floor(kind) === 2); i++) {
        game().invulnerableUntil = -100;
        script(() => game().createThing(player.positionX, player.positionY, 0, 0, 0, 0, 9, 50));
        step(20);
    }
    // when all monsters are dead the doors open, and the shots of Greed may push him out or kill him, or he has caught every coin again
    const hasCoins = isBetween || inFight().lying.some(([kind]) => Math.floor(kind) === 2);
    const isLost = r.currentRoom !== here || !(player.hp > 0 || r.soulHearts > 0) || !hasCoins;
    // some monsters die without Isaac, and then the next wave comes
    if (isLost || fights() === isBetween) {
        if (!tries) throw new Error(isLost ? "Isaac does not stay in the fight" : isBetween ? "The next wave is there" : "The fight is over");
        return leaveFight(where, wave, isBetween, tries - 1);
    }
    // so does the player before the page is closed
    await press(80, 3, 10);
    if (game().isRunning) throw new Error("There is no pause");
    f().control.shown();
    return inFight(all);
}

/**
 * Goes on with that fight from the menu, wins it and comes back into the room: how many monsters he has beaten, which waves of a challenge have
 * come, and how many monsters are left then.
 */
export async function fightAgain(): Promise<{again: Fight; beaten: number; waves: string; left: number}> {
    f().settings.qualityOfLife = true;
    takeOver();
    for (let i = 0; i < 40 && root()._currentframe !== 5; i++) await press(32, 2, 8);
    step(60);
    await press(32);
    for (let i = 0; i < 600 && !(root()._currentframe === 2 && game()?.roomFrame >= 14); i++) {
        step();
        if (i % 10 === 0) await breathe();
    }
    if (!game()?.player) throw new Error(`The run does not go on: frame ${root()._currentframe}, words ${words()}, dark ${root().darkness}`);
    const again = inFight();
    const waves = new Set<number>();
    let beaten = 0;
    for (let i = 0; i < 1200 && (game().framesSinceClear < 30 || game().challengeStage > 1 && !root().challengeDone); i++) {
        if (game().challengeStage > 2 && monsters().length) waves.add(game().challengeStage - 2);
        for (const t of monsters()) {
            t.isFinished = true;
            beaten++;
        }
        step();
    }
    const here = root().currentRoom;
    enter(35);
    enter(here);
    step(20);
    return {again, beaten, waves: [...waves].join(), left: monsters().length};
}

/** The words of the menu that can be seen, CONTINUE and START. */
const words = (): string => [100003, 7084].map(id => (root().mainMenu.menuPages as any).__.children.find((n: any) => n.id === id).visible).join();

/** Goes on from the menu with the space bar, then Isaac dies. */
export async function goOn(): Promise<{words: string[]; seen: string; saved: number[]; flies: ReturnType<typeof flyPoops>[]}> {
    // the other versions have their own
    const {settings} = f(), saved = () => Object.keys(localStorage).filter(k => k.endsWith(":run")).length, seen: string[] = [], kept: number[] = [];
    settings.qualityOfLife = true;
    takeOver();
    const menu = async () => {
        for (let i = 0; i < 40 && root()._currentframe !== 5; i++) await press(32, 2, 8);
        step(60);
        seen.push(words());
    };
    await menu();
    await press(32);
    for (let i = 0; i < 300 && !(root()._currentframe === 2 && game()?.player); i++) step();
    step(40);
    f().control.shown();
    const now = sight(), flies = [flyPoops()];
    kept.push(saved());
    if (flies[0].tiles.length) {
        // out through a door and back again
        const here = root().currentRoom;
        enter(Object.values(game().doors).find(d => d._visible && d.targetRoom > 0)!.targetRoom);
        step(40);
        enter(here);
        step(40);
        flies.push(flyPoops());
    }
    script(() => {
        root().itemCounts.fill(0);
        game().itemCounts.fill(0);
        root().soulHearts = 0;
        game().player.hp = 0.5;
        game().hurtPlayer(1, 10, false);
    });
    for (let i = 0; i < 300 && root().pauseMenu._currentframe !== 3; i++) step();
    step(2);
    kept.push(saved());
    script(() => {
        game().leaveRoom();
        root().gotoAndStop("menu");
    });
    step(60);
    seen.push(words());
    settings.qualityOfLife = false;
    return {words: seen, seen: now, saved: kept, flies};
}

/** How often the active item gets a charge in the challenge room: before the first wave and after each of the two or three. */
export async function waves(on: boolean, bosses = false): Promise<string> {
    f().settings.qualityOfLife = on;
    await challengeFloor(bosses);
    const r = root(), charges = [0];
    r.keys = 2;
    enter(r.challengeRoom);
    await arrive();
    step(40);
    const {player} = game(), prize = game().things.find(t => t?.kind === 5 && [5, 6, 10].includes(t.sprite._currentframe))!;
    let wave = 0;
    for (let i = 0; i < 1500 && !(r.challengeDone && game().framesSinceClear > 40); i++) {
        if (game().challengeStage === 1) Object.assign(player, {positionX: prize.positionX, positionY: prize.positionY + 20});
        game().invulnerableUntil = game().roomFrame + 100;
        // the challenge may give another item, and an item that needs 12 rooms is never full here
        r.activeItem = 1;
        game().roomsToCharge[1] = 12;
        r.itemCharge = 0.1;
        step();
        // an active item out of the chest is full at once
        if (r.itemCharge > 0.15 && r.itemCharge < 1) charges[wave] += Math.round((r.itemCharge - 0.1) * 12);
        const enemies = game().things.filter(isEnemy);
        if (enemies.length && game().challengeStage - 2 > wave) charges[wave = game().challengeStage - 2] = 0;
        if (i % 5 === 0) for (const t of enemies) t!.isFinished = true;
    }
    f().settings.qualityOfLife = false;
    return charges.join();
}

/**
 * What the setting changes in the menus and for the keys, as the page was opened with it or without it: whether the options say SOUND and which
 * frame its switch has with and without sound, the note beside the collection for something unknown, for the first item and among the
 * characters, the bombs before and after Shift and E, and the coins of the saved run when the page is closed.
 */
export async function menuComforts(): Promise<{sound: string; note: string[]; bombs: string; coins: unknown}> {
    takeOver(1);
    const r = root(), pages = () => r.mainMenu?.menuPages;
    for (let i = 0; i < 40 && !(r._currentframe === 5 && pages()); i++) await press(32, 3, 30);
    step(20);
    await press(79, 3, 40);
    const frames = [false, true].map(isOff => {
        r.saveFile.data.soff = isOff;
        script(() => r.refreshOptions());
        return r.pauseMenu.muteSwitch._currentframe;
    });
    const isSound = (r.pauseMenu as any).__.children.some((n: any) => n.id === 100013);
    r.saveFile.data.soff = false;
    script(() => r.pauseMenu.gotoAndStop(1));
    r.collectedItems[1] = true;
    const note = [201, 1, 1].map((item, i) => {
        pages().page = i < 2 ? 2 : 3;
        r.hoveredItem = item;
        step(i < 2 ? 1 : 40);
        return `${pages().hoveredItemName} ${pages().shellPrize._currentframe}`;
    });
    await start(1);
    r.bombs = 5;
    const bombs = [r.bombs];
    for (const code of [16, 69]) {
        game().invulnerableUntil = game().roomFrame + 1000;
        await press(code, 4, 80);
        bombs.push(r.bombs);
    }
    r.coins = 33;
    dispatchEvent(new Event("pagehide"));
    const run = Object.keys(localStorage).find(k => k.endsWith(":run"));
    return {sound: `${isSound} ${frames}`, note, bombs: bombs.join(), coins: run && JSON.parse(localStorage[run]).values.coins};
}

/** Everything a script could read there, without looking behind the properties that are calculated. */
const plain = (clip: any): string => Object.entries(Object.getOwnPropertyDescriptors(clip)).filter(([, d]) => d.value !== undefined).map(([k, {value}]) =>
    `${k}=${typeof value === "object" && value ? Array.isArray(value) ? `[${value.length}]` : "{}" : typeof value === "function" ? "f" : String(value)}`).join();

/**
 * Whether the numbers beside the game are true: Isaac shoots with several items, the tears that fly and the pause between them are compared with
 * what was promised, then the chance for the door to the devil or the angel with the one the script asks for. Gives what is `wrong`.
 */
export async function numbers(): Promise<{wrong: string[]; seen: string[]; doors: string[]}> {
    const statsOf: () => any = () => f().statsOf(game()), wrong: string[] = [], seen: string[] = [], doors: string[] = [];
    const {settings} = f(), before = settings.qualityOfLife, near = (a: number, b: number, by: number) => Math.abs(a - b) <= by;
    settings.qualityOfLife = true;
    await level(1);
    const {isHardMode} = root();
    // nothing, then: the tears come faster, three at once, more damage, one large tear, one eye, homing, shorter and further, and in the hard mode
    for (const items of [[], [1], [2], [4, 12], [169], [154], [182], [6], [31, 71], [7, 79, 80], [90, 110], [1, 4, 12, 79]]) {
        root().itemCounts.fill(0);
        if (items.length > 3) root().isHardMode = true;
        root().hadDeadCat = 0;
        enter(35);
        for (const n of items) root().itemCounts[n] = game().itemCounts[n] = 1;
        step(30);
        const all = plain(game()) + plain(root()), promised = statsOf();
        if (plain(game()) + plain(root()) !== all) wrong.push(`${items}: something is left of the try`);
        const known = new Set(game().things), tears: {at: number; damage: number}[] = [], ranges: number[] = [];
        key(38, true);
        for (let i = 0; i < 160; i++) {
            step();
            for (const t of game().things) if (t && !known.has(t)) {
                known.add(t);
                if (t.kind !== 2 || t.babyKind) continue;
                tears.push({at: i, damage: t.damage});
                ranges.push(root().tearRange);
            }
        }
        key(38, false);
        root().isHardMode = isHardMode;
        const at = [...new Set(tears.map(t => t.at))], n = Math.floor((at.length - 1) / 2) * 2, rate = 30 * n / (at[n] - at[0]);
        const volleys = tears.filter(t => t.at < at[n]), damage = volleys.reduce((sum, t) => sum + t.damage, 0) / volleys.length;
        const text = `${items}: ${[promised.speed, promised.rate, promised.damage, promised.range].map(x => x?.toFixed(2)).join(" ")}`;
        seen.push(text);
        if (!near(rate, promised.rate, 0.01) || !near(damage, promised.damage, 0.01) || ranges.some(r => !near(r, promised.range, 0.51)))
            wrong.push(`${text}, but ${rate.toFixed(2)} ${damage.toFixed(2)} ${Math.min(...ranges)} to ${Math.max(...ranges)}`);
    }
    root().itemCounts.fill(0);
    // unhurt on this floor, the floor of the last door, pentagrams, the item in the hand, a dead beggar
    for (const [unhurt, last, pentagrams, active, beggar] of [
        [true, undefined, 0, 0, false], [false, undefined, 0, 0, false], [false, undefined, 1, 0, false], [false, 2, 2, 34, false],
        [true, 3, 0, 0, false], [false, undefined, 0, 78, true], [false, 1, 0, 0, true],
    ] as const) {
        do await level(4); while (root().isDoubleFloor);
        const {bossRoom, visitedRooms, roomsSetUp} = root();
        Object.assign(root(), {devilRoomState: unhurt, lastDevilFloor: last, activeItem: active, beggarKilled: beggar, floorNumber: 4});
        root().itemCounts[51] = game().itemCounts[51] = pentagrams;
        const promised = statsOf(), sum = promised.devil + (promised.angel ?? 0), {random} = Math;
        visitedRooms[bossRoom] = roomsSetUp[bossRoom] = true;
        let asked: number | undefined;
        Math.random = () => {
            const {current, tmp1} = game() ?? {};
            if (current?.isDevilDoor && root().currentRoom === bossRoom) asked ??= tmp1;
            return random();
        };
        enter(bossRoom);
        for (const t of game().things) if (t?.kind > 9) t.isFinished = true;
        step(60);
        Math.random = random;
        const {devil, angel = 0} = statsOf(), isThere = Object.values(game().doors).some(d => d.isDevilDoor && d._currentframe !== 12);
        doors.push(`${promised.devil.toFixed(3)} ${promised.angel?.toFixed(3)} then ${devil} ${angel}`);
        if (!near(sum, Math.min(1, asked ?? -1), 0.001) || devil + angel !== Number(isThere) || !!angel !== (isThere && root().hasAngelRoom === true))
            wrong.push(`${doors.at(-1)}, but ${asked} and the door is ${isThere ? "" : "not "}there`);
    }
    settings.qualityOfLife = before;
    return {wrong, seen, doors};
}

/**
 * What stands beside the game while Isaac finds the Magic Mushroom, loses it and finds two things one after the other: the damage and its change at
 * several times after that. Then a new run, which is no change, and the next floor: how bright the game is when the seed and the numbers come back,
 * and when they go.
 */
export async function changes(): Promise<{found: string[]; lost: string[]; both: string[]; floors: {changed: string[]; comes: number[]; dark: number}}> {
    const {settings, control} = f(), before = settings.qualityOfLife, has = (...items: number[]) => {
        for (const n of [4, 12]) root().itemCounts[n] = game().itemCounts[n] = Number(items.includes(n));
        step(10);
    };
    let now = 1e6;
    // room for the numbers in every window
    const width = Object.getOwnPropertyDescriptor(window, "innerWidth")!;
    window.innerWidth = innerHeight * 2;
    f().render();
    settings.qualityOfLife = true;
    const texts = () => [...document.querySelectorAll<HTMLElement>("#stats i")].map(e => e.textContent!).filter(Boolean);
    const watch = (times: number[]) => times.map(t => {
        control.shown(now + t);
        const [number, change] = document.querySelectorAll("#stats span")[2].children as any;
        return [number.textContent, ...change.textContent ? [change.textContent, change.className, (+change.style.opacity).toFixed(1)] : []].join(" ");
    });
    await level(1);
    root().itemCounts.fill(0);
    enter(35);
    step(60);
    now += 1e4;
    control.shown(now);
    control.shown(now += 1e4);
    const look = (...items: number[]) => {
        has(...items);
        const seen = watch([0, 200, 650, 1100, 2100, 2500]);
        now += 1e4;
        return seen;
    };
    const found = look(12), lost = look();
    has(12);
    const both = watch([0, 1100]);
    now += 1100;
    both.push(...look(4, 12));
    const changed: string[] = [], comes: number[] = [];
    let dark = 0;
    for (const isNewRun of [true, false]) {
        script(() => game().startNextFloor(isNewRun));
        let was = true;
        for (let i = 0; i < 400 && !(root()._currentframe === 2 && game()?.roomFrame > 60); i++) {
            // the picture between two floors goes on with a key
            if (i % 30 === 29 && root()._currentframe !== 2) await press(32, 2, 0);
            step();
            control.shown(now += 33);
            const is = document.body.classList.contains("playing"), light = (root() as any).__.cx[0];
            if (is && !was) comes.push(+light.toFixed(2));
            if (is && !game()?.player || is && light < 0.1) dark++;
            if (isNewRun) changed.push(...texts());
            was = is;
        }
    }
    settings.qualityOfLife = before;
    Object.defineProperty(window, "innerWidth", width);
    f().render();
    return {found, lost, both, floors: {changed, comes, dark}};
}

/** How often Fistula, its medium and its small pieces show another drawing in ten frames, without the setting and then with it. */
export async function trembles(): Promise<number[]> {
    const {settings} = f(), before = settings.qualityOfLife, changes: number[] = [];
    await level(1);
    for (const on of [false, true]) for (const kind of [71, 72, 73]) {
        settings.qualityOfLife = on;
        for (const b of game().things) if (b && b !== game().player && b.kind > 1) b.isFinished = true;
        step(4);
        let boss: Thing | undefined;
        script(() => boss = game().createThing(320, 240, 0, 0, 0, 0, kind));
        // first it takes shape
        step(40);
        const drawing = () => {
            let n: any = boss!.sprite.__;
            while (n.children?.length) n = n.children.filter((c: any) => c.visible).at(-1);
            // the object stays the same when the timeline gives it another shape
            return n.def;
        };
        let last = drawing(), n = 0;
        for (let i = 0; i < 10; i++) {
            step();
            if (drawing() !== last) n++;
            last = drawing();
        }
        changes.push(n);
        boss!.isFinished = true;
    }
    settings.qualityOfLife = before;
    return changes;
}

/**
 * Who goes after an Eternal Fly while it circles around its owner, without the setting and with it, and after whom else: familiars, tears and bombs
 * by what they are, and those that Monstro's Tooth and The High Priestess fall on. Then the owner dies: the health of the fly, whether it looks like an
 * attack fly, its size and who goes after it now. The first release has no such fly.
 */
export async function flies(): Promise<{circling: string[]; others: string[]; freed: string[]}> {
    const {settings} = f(), before = settings.qualityOfLife, circling: string[] = [], others: string[] = [], freed: string[] = [];
    if (!game().addEternalFly) return {circling, others, freed};
    const items = {bird: 117, demon: 113, spider: 170, meat: 73, tears: 3, bombs: 125};
    const what = (t: Thing) => t.kind === 3 ? t.birdType ? "bird" : t.isBlueFly ? "blue" : t.isDaddyLonglegs ? "spider" : t.meatLevel ? "meat" : "demon"
        : t.kind === 2 ? "tear" : t.kind === 4 ? "bomb" : undefined;
    for (const on of [false, true]) {
        settings.qualityOfLife = on;
        await level(3);
        root().itemCounts.fill(0);
        enter(35);
        step(40);
        const $ = game(), r = root(), {player} = $;
        for (const n of Object.values(items)) r.itemCounts[n] = $.itemCounts[n] = 1;
        r.itemCounts[items.meat] = $.itemCounts[items.meat] = 3;
        // what the game sets when Isaac is hurt: the bird comes
        $.itemCounts[items.bird] = 0.55;
        r.bombs = 9;
        $.blueFliesToSpawn = 3;
        const places: [Thing, number, number][] = [[player, 200, 330]], make = (kind: number, x: number, y: number) => {
            let thing!: Thing;
            script(() => {
                thing = $.createThing(x, y, 0, 0, 0, 0, kind);
                thing.hp = thing.maxHp = 1e4;
            });
            places.push([thing, x, y]);
            return thing;
        };
        // the monster comes first: whoever looks for one takes the last in the list
        const monster = make(10, 420, 300), owner = make(10, 300, 330);
        let fly!: Thing;
        script(() => {
            $.addEternalFly(owner);
            fly = $.things.findLast(t => t?.kind === 96)!;
        });
        // everybody stays where he is, a monster would push Isaac through a door
        const hold = (health: number, frames = 1) => {
            for (let i = 0; i < frames; i++) {
                $.invulnerableUntil = $.roomFrame + 100;
                for (const [thing, positionX, positionY] of places) if (!thing.isEnding) Object.assign(thing, {positionX, positionY, velocityX: 0, velocityY: 0});
                // the monster has always more than the owner
                if (monster.hp > 0) monster.hp = health;
                if (owner.hp > 0) owner.hp = health - 40;
                step();
            }
        };
        const hunt = (frames: number) => {
            const onFly = new Set<string>(), onOthers = new Set<string>();
            key(39, true);
            for (let i = 0; i < frames; i++) {
                if (i % 60 === 0) key(69, true);
                if (i % 60 === 3) key(69, false);
                hold(1e4);
                if (fly.kind !== 96) fly.hp = 20;
                for (const t of $.things) {
                    const name = t && !t.isEnding && what(t);
                    if (name && t.linked === fly) onFly.add(name);
                    else if (name && (t.linked === monster || t.linked === owner)) onOthers.add(name);
                }
            }
            key(39, false);
            // the last bomb has gone off
            hold(1e4, 90);
            return [onFly, onOthers].map(names => [...names].sort().join() || "nobody");
        };
        const [a, b] = hunt(900), state = [fly.kind, fly.hp > 4.01 ? "much" : fly.hp, !!fly.isInvulnerable].join();
        // whom the stomp is meant for: the place where it begins
        const stomp = (kind: number, code: number): string => {
            const old = new Set($.things), names = [["fly", fly], ["monster", monster], ["owner", owner]] as const;
            let thing: Thing | undefined;
            key(code, true);
            // less than the fly, which loses some of its 300 while it appears
            for (let i = 0; i < 20 && !thing; i++) {
                hold(200);
                thing = $.things.find(t => t?.kind === kind && t.weapon && !old.has(t));
            }
            key(code, false);
            const far = (t: Thing) => Math.hypot(thing!.positionX - t.positionX, thing!.positionY - t.positionY);
            const name = thing ? [...names].sort((x, y) => far(x[1]) - far(y[1]))[0][0] : "nobody";
            hold(1e4, 120);
            return name;
        };
        Object.assign(r, {activeItem: 46, itemCharge: 1});
        const tooth = stomp(20, 32);
        r.heldPillOrCard = 25;
        const card = stomp(45, 81);
        circling.push([a, state, tooth, card, fly.kind].join(" "));
        others.push(b);
        // the old targets are gone, another monster keeps the fight going from far away
        make(10, 570, 190);
        for (const thing of [monster, owner]) {
            thing.hp = 1;
            script(() => $.hurtThing(thing, 1000));
        }
        for (let i = 0; i < 60 && fly.kind === 96; i++) step();
        // the next frame a tear may hit it
        const {hp} = fly;
        let attack!: Thing;
        script(() => attack = $.createThing(560, 400, 0, 0, 0, 0, 18));
        const picture = (t: Thing) => (t.sprite as any).__.id, look = picture(fly) === picture(attack) ? "red" : "white";
        attack.isFinished = true;
        const health = [fly.kind, hp, !!fly.isInvulnerable, look, Math.round(fly.sprite._xscale)].join();
        places.push([fly, 300, 330]);
        freed.push(`${health} ${hunt(900)[0]} ${r.room === $}`);
        r.itemCounts.fill(0);
        r.heldPillOrCard = undefined;
    }
    settings.qualityOfLife = before;
    return {circling, others, freed};
}

/** Isaac comes into the room `from` without its monsters and walks against the door to `room`: whether he gets there. */
function walkInto(room: number, from: number): boolean {
    enter(from);
    for (const thing of game().things) if (thing?.kind > 9) thing.isFinished = true;
    step(60);
    const {player, doors} = game(), {_x, _y} = doors.find(d => d.targetRoom === room)!;
    const isVertical = Math.abs(_x - 320) < 100, side = Math.sign(isVertical ? _y - 280 : _x - 320);
    const [positionX, positionY] = isVertical ? [320, _y - side * 60] : [_x - side * 60, 280];
    const code = isVertical ? (side < 0 ? 87 : 83) : side < 0 ? 65 : 68;
    Object.assign(player, {positionX, positionY, velocityX: 0, velocityY: 0});
    key(code, true);
    for (let i = 0; i < 40 && root().currentRoom === from; i++) step();
    key(code, false);
    step(30);
    return root().currentRoom === room;
}

/** What the setting `qualityOfLife` changes in the rooms, without and with it. The seed of the address counts only with it. */
export async function comforts(): Promise<Record<"ways" | "stains" | "floors" | "shops" | "doors", string[]> & {lifts: Record<string, number>[]}> {
    const {settings} = f(), before = settings.qualityOfLife, ways: string[] = [], stains: string[] = [], floors: string[] = [], shops: string[] = [];
    const lifts: Record<string, number>[] = [], doors: string[] = [];
    const beside = (cell: number) => [cell - 1, cell + 1, cell - 10, cell + 10].find(c => {
        const {roomLayouts, bossRoom, firstBossRoom, miniBossRoom, challengeRoom} = root();
        // there is no fight in the first room
        return roomLayouts[c] > 0 && ![35, bossRoom, firstBossRoom, miniBossRoom, challengeRoom].includes(c);
    });
    for (const on of [false, true]) {
        settings.qualityOfLife = on;
        // the wall of the secret room: before a bomb, after it and when Isaac comes back
        do await level(3); while (!beside(root().secretRoom));
        const cell = beside(root().secretRoom)!, wall = () => Object.values(game().doors).find(d => d.targetRoom === root().secretRoom)!;
        // with X-Ray Vision, which the bot may have found before, the wall is open from the beginning
        root().itemCounts[76] = game().itemCounts[76] = 0;
        enter(cell);
        const seen = [wall()._currentframe];
        script(() => game().spawnExplosion(wall()._x, wall()._y));
        step(5);
        seen.push(wall()._currentframe);
        enter(35);
        enter(cell);
        step(5);
        seen.push(wall()._currentframe);
        ways.push(seen.join());
        // the stains Isaac leaves in the first frames of a room, with half a red heart alone and with blue ones, and with half a blue one
        const counts: number[] = [];
        for (const [red, blue] of [[0.5, 0], [0.5, 2], [0, 0.5]]) {
            enter(35);
            game().player.hp = root().playerHp = red;
            root().soulHearts = blue;
            enter(35);
            const bitmap: any = game().stainBitmap, {draw} = bitmap;
            let n = 0;
            bitmap.draw = (...a: any[]) => {
                if (a[0] === game().stainClip) n++;
                draw.apply(bitmap, a);
            };
            step(12);
            delete bitmap.draw;
            counts.push(n);
        }
        stains.push(counts.map(n => n > 0 ? "yes" : "no").join());
        root().soulHearts = 0;
        game().player.hp = root().playerHp = 3;
        // how far he walks to the right while he holds up a card, how long that takes, and whether he shoots meanwhile
        enter(35);
        step(40);
        const {player} = game(), shots = () => game().things.filter(t => t?.kind === 2 && !t.isKnife).length;
        Object.assign(player, {positionX: 200, positionY: 330});
        script(() => game().createThing(200, 330, 0, 0, 0, 0, 5.3));
        for (let i = 0; i < 60 && player.sprite._currentframe !== 4; i++) step();
        const from = player.positionX, lift = {frames: 0, way: 0, shots: 0};
        key(68, true);
        key(38, true);
        while (player.sprite._currentframe === 4 && lift.frames < 60) {
            step();
            if (player.sprite._currentframe !== 4) break;
            lift.frames++;
            lift.shots = Math.max(lift.shots, shots());
            if (lift.frames === 10) lift.way = Math.round(player.positionX - from);
        }
        key(68, false);
        key(38, false);
        lifts.push(lift);
        // two new runs, the clock is another one each time
        for (let i = 0; i < 2; i++) {
            script(() => game().startNextFloor(true));
            await arrive();
            step(40 + i);
            const {roomLayouts, bossNumber, treasureRoom} = root();
            enter(treasureRoom);
            step(5);
            const items = game().things.map(t => t?.item).filter(n => n > 0);
            floors.push([bossNumber, ...roomLayouts.map((r, c) => r ? `${c}:${r}` : "").filter(Boolean), "item", ...items].join(" "));
        }
        // into the shop without and with a key, and how many are left: on the first floor, on the same as if it was a double one, on the third
        const visits: string[] = [];
        for (const floor of [1, 2, 3]) {
            if (floor !== 2) do await level(floor); while (!beside(root().shopRoom));
            const {shopRoom, isDoubleFloor} = root();
            for (const keys of [0, 1]) {
                Object.assign(root(), {floorNumber: floor, isDoubleFloor: floor === 2, shopUnlocked: false, hasGoldenKey: false, keys});
                visits.push(`${walkInto(shopRoom, beside(shopRoom)!) ? "in" : "out"} ${root().keys}`);
            }
            // its door as a fight begins, during the fight and after it; then the same after a key was used
            const clip = () => Object.values(game().doors).find(d => d.targetRoom === shopRoom)!, door = () => clip()._currentframe;
            // the drawings of the port have the highest numbers
            const isOwn = (n: any): boolean => n.charId >= 200000 || !!n.children?.some(isOwn);
            for (const shopUnlocked of [false, true]) {
                const room = beside(shopRoom)!, {roomLayouts, visitedRooms} = root(), seen: number[] = [];
                Object.assign(root(), {floorNumber: floor, isDoubleFloor: floor === 2, shopUnlocked});
                // a room without monsters, or where they come later, opens its doors at once: the layout of another room of this floor then
                for (const layout of [roomLayouts[room], ...roomLayouts.filter(n => n > 0)]) {
                    roomLayouts[room] = layout;
                    visitedRooms[room] = undefined as unknown as number;
                    enter(room);
                    seen[0] = door();
                    step(5);
                    if (game().enemyCount && door() !== 1) break;
                }
                step(35);
                seen.push(door());
                for (const thing of game().things) if (thing?.kind > 9) thing.isFinished = true;
                step(40);
                doors.push([...seen, door()].join(" ") + (isOwn(clip().__) ? " cent" : ""));
            }
            root().isDoubleFloor = isDoubleFloor;
        }
        shops.push(visits.join());
    }
    settings.qualityOfLife = before;
    return {ways, stains, floors, shops, doors, lifts};
}

/**
 * Throws away what Isaac has in his pockets, with Ctrl held shorter and longer: what is left, what lies there, how far from each other and from
 * him, whether he can take the card again and whether the Tick stays; the bombs of 9 that are left, and the floor of the last door to the devil
 * room, which was the sixth, after a new run has begun.
 */
export async function pockets(): Promise<{
    short: string; long: string; lying: string; apart: number; far: number; back: string; tick: string; bombs: number; devil: string;
}> {
    await level(3);
    enter(35);
    step(40);
    const r = root(), hasTrinkets = !!r.trinketPool, has = () => [r.trinket, r.secondTrinket, r.heldPillOrCard].map(n => n ?? "-").join();
    const hold = (frames: number) => {
        key(17, true);
        step(frames);
        key(17, false);
        step(2);
    };
    const pickups = () => game().things.filter(t => t?.kind === 5 && t.sprite._currentframe === 7) as Thing[];
    const fill = (a?: number, b?: number, c?: number) => {
        for (const t of pickups()) t.isFinished = true;
        [r.trinket, r.secondTrinket] = hasTrinkets ? [a, b] : [];
        r.heldPillOrCard = c;
        step(3);
    };
    Object.assign(game().player, {positionX: 320, positionY: 280, velocityX: 0, velocityY: 0});
    game().invulnerableUntil = game().roomFrame + 5000;
    r.bombs = 9;
    fill(30, 41, 12);
    hold(60);
    const short = has();
    hold(80);
    step(12);
    const long = has(), things = pickups(), {player} = game(), at = things.map(t => [t.positionX, t.positionY]);
    const distance = ([a, b]: number[], [c, d]: number[]) => Math.round(Math.hypot(a - c, b - d));
    const apart = Math.min(...at.flatMap((p, i) => at.slice(i + 1).map(q => distance(p, q))));
    const far = Math.max(...at.map(p => distance(p, [player.positionX, player.positionY])));
    const lying = things.map(t => t.subtype).sort((x, y) => x - y).join(), {bombs} = r;
    // he walks over the card
    const card = things.find(t => t.subtype === 12)!;
    for (let i = 0; i < 60 && r.heldPillOrCard !== 12; i++) {
        // first from the other side of the room, he has to leave it alone for a moment
        Object.assign(player, {positionX: i < 12 ? card.positionX > 320 ? 120 : 520 : card.positionX, positionY: card.positionY + 5});
        step();
    }
    const back = has();
    step(40);
    fill(53, 41, 3);
    hold(80);
    const tick = has();
    r.lastDevilFloor = 6;
    script(() => game().startNextFloor(true));
    await arrive();
    step(40);
    return {short, long, lying, apart: Number.isFinite(apart) ? apart : 0, far, back, tick, bombs, devil: String(r.lastDevilFloor)};
}

/** Red and soul hearts, and whether the eternal one is there. */
const health = (): string => {
    const {player} = game(), r = root();
    return player.isEnding ? "dead" : `${player.hp}/${r.soulHearts}${r.hasEternalHeart ? "e" : ""}`;
};

/**
 * Isaac pays with his hearts until he has none left: at the blood donation machine on an early floor and in the Womb, at the devil beggar and with the
 * Razor Blade, where there are such things. Then what two hits do to the soul hearts behind an empty red one, whether a payment that he is protected from
 * takes something, and what the empty heart looks like: its frame, and in how many colours it blinks.
 */
export async function payments(on: boolean): Promise<Record<"machine" | "womb" | "beggar" | "razor" | "hits" | "free" | "empty", string>> {
    const {settings} = f(), before = settings.qualityOfLife, r = root(), hasEternal = r.hasEternalHeart !== undefined;
    settings.qualityOfLife = on;
    await level(1);
    const begin = (red: number, soul: number, eternal = false) => {
        const {player} = game();
        r.itemCounts.fill(0);
        game().itemCounts.fill(0);
        Object.assign(player, {hp: red, maxHp: 3, isEnding: false});
        r.soulHearts = soul;
        if (hasEternal) r.hasEternalHeart = eternal;
        game().gameOverTimer = 0;
        player.sprite.gotoAndStop(1);
    };
    const pay = (once: () => void, floor = 1): string => {
        enter(35);
        step(30);
        begin(1.5, 1, true);
        const seen = [health()], real = r.floorNumber;
        for (let i = 0; i < 12 && seen.at(-1) !== "dead"; i++) {
            script(() => {
                Object.assign(game(), {invulnerableUntil: 0, shieldTimer: -1, unicornTimer: -1});
                r.floorNumber = floor;
                once();
                r.floorNumber = real;
                seen.push(health());
                game().player.isEnding = false;
            });
        }
        return seen.join(" ");
    };
    const touch = (kind: number) => () => {
        const $ = game(), machine = $.createThing(320, 200, 0, 0, 0, 0, kind);
        [$.lowerThing, $.higherThing] = [$.player, machine];
        $.handleContact();
        machine.isFinished = true;
    };
    const razor = () => {
        const $ = game();
        // twice, as in the script of the item
        for (let i = 0; i < 2; i++) {
            if ($.player.hp > 0.5 || !(r.soulHearts > 0)) {
                $.tmp11 = r.soulHearts;
                r.soulHearts = 0;
                $.hurtPlayer(0.5, 202, undefined!);
                r.soulHearts = $.tmp11;
            } else $.hurtPlayer(0.5, 202, undefined!);
            $.invulnerableUntil = 0;
        }
    };
    const machine = pay(touch(5.080000001)), womb = pay(touch(5.080000001), 7), beggar = hasEternal ? pay(touch(5.080000031)) : "", blade = pay(razor);
    const hits: string[] = [];
    begin(0, 1);
    for (let i = 0; i < 2; i++) script(() => {
        game().invulnerableUntil = 0;
        game().hurtPlayer(0.5, 10, undefined!);
        hits.push(health());
        game().player.isEnding = false;
    });
    begin(1, 1, true);
    let free = "";
    script(() => {
        game().shieldTimer = 100;
        touch(5.080000001)();
        free = health();
        game().shieldTimer = -1;
    });
    begin(0, 1);
    const colours = new Set<string>(), heart = (r.hud.heartBar as any).h0;
    step(30);
    for (let i = 0; i < 40; i++) {
        step();
        colours.add(heart.__.cx.join());
    }
    const empty = `${heart._currentframe},${colours.size}`;
    settings.qualityOfLife = before;
    return {machine, womb, beggar, razor: blade, hits: hits.join(" "), free, empty};
}

/** The number beside the hearts with Dead Cat, with 1up! and with both, how often the cat brings Isaac back, and the number after each time. */
export async function lives(on: boolean): Promise<{cat: string; up: string; both: string; back: number; after: string}> {
    const {settings} = f(), before = settings.qualityOfLife, r = root();
    settings.qualityOfLife = on;
    const take = (...items: number[]): string => {
        r.itemCounts.fill(0);
        game().itemCounts.fill(0);
        r.passiveItems = [];
        for (const item of items) {
            script(() => {
                // the game gives a character his first item in the same way
                const $ = game();
                $.higherThing = $.player;
                Object.assign($.player, {item, isEmpty: false});
                $.lastItemFrame = -100;
                $.collectItem();
            });
            step(40);
        }
        return r.hud.livesText;
    };
    await level(1);
    enter(35);
    step(40);
    // whoever has died before has no red heart, and the first release does not hurt him then
    game().player.hp = game().player.maxHp;
    const up = take(11), both = take(81, 11), cat = take(81), after: string[] = [];
    let back = 0;
    for (; back < 15; back++) {
        script(() => {
            const $ = game();
            r.soulHearts = 0;
            Object.assign($, {invulnerableUntil: 0, shieldTimer: -1, unicornTimer: -1});
            $.hurtPlayer(100, 200, undefined!);
        });
        const room = game();
        for (let i = 0; i < 200 && (game() === room || !game()?.player); i++) step();
        if (game() === room) break;
        step(40);
        after.push(r.hud.livesText);
    }
    // the way out of the death page
    settings.qualityOfLife = before;
    return {cat, up, both, back, after: after.join()};
}

/** Kinds of pickups, machines and beggars, as the game writes them down, and the symbol of each on the map. */
const LEFT: Record<string, [frame: number, kind: number, item?: number]> = {
    heart: [1, 1], "soul-heart": [1, 3], "eternal-heart": [1, 4], coin: [2, 1], key: [3, 1], bomb: [4, 1], chest: [5, 1], "red-chest": [5, 2], "golden-chest": [6, 1], pill: [7, 3],
    card: [7, 12], trinket: [7, 30], "slot-machine": [8, 0], "fortune-machine": [8, 41], "blood-machine": [8, 1], beggar: [8, 2], "devil-beggar": [8, 31], "shell-game": [8, 10],
    item: [10, 0, 45],
};
/** The symbols of the game itself, see src/minimap.ts. */
const SYMBOLS = ["heart", "coin", "key", "bomb", "chest", "golden-chest", "card", "pill", "slot-machine", "item"];

/**
 * Each of these things is left behind in a room, and Isaac comes back: what the map shows for it. The last ones are several things at once, and a
 * machine that was blown up.
 */
export async function leftBehind(): Promise<Record<string, string>> {
    const {settings, drawing} = f(), before = settings.qualityOfLife, seen: Record<string, string> = {}, r = root();
    settings.qualityOfLife = true;
    await level(1);
    const old = r.itemCounts;
    const names = Object.keys(LEFT).map(name => [name, SYMBOLS.includes(name) ? 6552 + SYMBOLS.indexOf(name) : drawing(name)]);
    const leave = (list: [number, number, number?][], destroy = false): string => {
        enter(35);
        step(12);
        script(() => {
            for (const t of game().things) if (t?.kind === 5) t.isFinished = true;
        });
        step(3);
        list.forEach(([frame, kind, item = 0], i) => script(() => game().createThing(140 + i * 110, 180, 0, 0, 0, 0, 5 + frame / 100 + item / 1e4 + kind / 1e9)));
        // a bomb does nothing to a machine that has just come
        step(40);
        if (destroy) {
            script(() => {
                const machine = game().things.find(t => t?.kind === 5)!;
                Object.assign(game().player, {positionX: 480, positionY: 400});
                game().invulnerableUntil = 1e5;
                // beside it, the game divides by the distance
                game().spawnExplosion(machine.positionX, machine.positionY + 15);
            });
            step(100);
            // what falls out of it is taken away, only the wreck stays
            for (const t of game().things) if (t?.kind === 5 && t.sprite._currentframe !== 8) t.isFinished = true;
            step(5);
        }
        const tile = game().minimapTile as any;
        script(() => {
            game().index = r.currentRoom;
            game().showPickupIcon();
        });
        return tile.__.children.filter((n: any) => n.depth >= 0).map((n: any) => names.find(([, id]) => id === n.id)?.[0] ?? n.id).join();
    };
    // the first release has neither trinkets nor these three
    const there = Object.entries(LEFT).filter(([name]) => r.trinketPool || !["trinket", "devil-beggar", "fortune-machine", "eternal-heart", "red-chest"].includes(name));
    for (const [name, kind] of there) seen[name] = leave([kind]);
    seen.several = leave([LEFT.coin, LEFT.beggar, LEFT["soul-heart"], LEFT["blood-machine"]]);
    seen.broken = leave([LEFT["blood-machine"]], true);
    // the map in the first frames of a room that was seen before: it is there at once and does not change any more
    leave([LEFT.coin, LEFT["soul-heart"]]);
    const beside = [25, 34, 36, 45].find(c => r.roomLayouts[c] > 0)!, maps: string[] = [];
    enter(beside);
    step(20);
    const last = game();
    enter(35, 0);
    for (let i = 0; i < 12; i++) {
        if (game() !== last && game()?.minimapTile) maps.push(r.minimapBitmap.toImage().data.join());
        step();
    }
    seen.steady = `${new Set(maps).size} of ${maps.length}`;
    r.itemCounts = old;
    settings.qualityOfLife = before;
    return seen;
}

/** The bar of each active item that has to be charged: how many parts it has and how many are lit after each room, for all that differ from `1/2 2/2`. */
export async function charges(on: boolean): Promise<Record<string, string>> {
    const {settings} = f(), before = settings.qualityOfLife, r = root(), seen: Record<string, string> = {};
    settings.qualityOfLife = on;
    await level(1);
    enter(35);
    step(20);
    const rooms = game().roomsToCharge as number[];
    for (const [item, n] of rooms.entries()) if (n > 0 && !seen[n]?.includes(`(${item})`)) {
        r.activeItem = item;
        r.itemCharge = 0;
        const steps: string[] = [];
        for (let k = 0; k <= n; k++) {
            step(20);
            const parts = (r.hud.item as any).__.children.filter((c: any) => c.visible && (c.depth >= 0 || c.id === 785));
            steps.push(`${parts.filter((c: any) => c.cx[4] > 0).length}/${parts.length}`);
            // the way the game does it after a fight
            if (k < n) r.itemCharge += 1 / n;
        }
        const text = steps.join(" ");
        seen[n] = !seen[n] ? text : seen[n] === text ? text : `${seen[n]} | ${item}: ${text}`;
    }
    r.activeItem = 0;
    settings.qualityOfLife = before;
    return seen;
}

/** The meat from three cubes follows Isaac around the room: how many pixels it walks for each stain of blood. */
export async function trail(on: boolean): Promise<number> {
    const {settings} = f(), before = settings.qualityOfLife, r = root();
    settings.qualityOfLife = on;
    await level(1);
    enter(35);
    step(20);
    const $ = game(), {drawStain} = $;
    r.itemCounts[73] = $.itemCounts[73] = 3;
    step(20);
    const meat = $.things.find(t => t?.meatLevel >= 3)!;
    let stains = 0, way = 0;
    $.drawStain = function (...a) {
        if (Math.hypot(a[0] - meat.positionX, a[1] - meat.positionY) < 12) stains++;
        return drawStain.apply($, a);
    };
    for (let i = 0; i < 240; i++) {
        const [x, y] = [[480, 380], [480, 220], [160, 220], [160, 380]][Math.floor(i / 30) % 4], {player} = $, {positionX, positionY} = meat;
        player.positionX += Math.max(-9, Math.min(9, x - player.positionX));
        player.positionY += Math.max(-7, Math.min(7, y - player.positionY));
        step();
        way += Math.hypot(meat.positionX - positionX, meat.positionY - positionY);
    }
    r.itemCounts[73] = 0;
    settings.qualityOfLife = before;
    return +(way / Math.max(1, stains)).toFixed(1);
}

/** Where the numbers and the items stand on a wide page: in the window, then in full screen, where the pattern of the game is behind them. */
export async function besideTheGame(): Promise<Record<"window" | "full", {page: number; fields: number; stats: number[]; items: number[]; ground: string[]}>> {
    const {settings} = f(), before = settings.qualityOfLife, r = root(), {passiveItems} = r;
    settings.qualityOfLife = true;
    await level(1);
    enter(35);
    r.passiveItems = [1, 4, 12, 73, 73, 120, 7];
    const width = Object.getOwnPropertyDescriptor(window, "innerWidth")!;
    window.innerWidth = Math.round(innerHeight * 16 / 9);
    const look = () => {
        f().render();
        step(10);
        const canvas = document.querySelector<HTMLElement>("#stage")!, {clientWidth: w} = canvas, stage = r.saveFile.data.full ? (r.resolutions as any)[r.resolution][0] : 800;
        const fields = Math.round((window.innerWidth - 6.4 * r._xscale * w / stage) / 2), panels = ["#stats", "#items"].map(s => document.querySelector<HTMLElement>(s)!);
        const [stats, items] = panels.map(p => p.getBoundingClientRect()).map(b => [b.left, b.right, b.top, b.bottom].map(Math.round));
        return {page: window.innerWidth, fields, stats, items, ground: panels.map(p => getComputedStyle(p).backgroundColor)};
    };
    const result = {window: look(), full: undefined as any};
    // a wide display, the game takes 1280×720 for it
    const {screenWidth, wideScreen, resolution} = r;
    Object.assign(r, {screenWidth: 1920, wideScreen: 2, resolution: undefined});
    r.saveFile.data.full = true;
    script(() => r.applyWindowSize(undefined));
    result.full = look();
    r.saveFile.data.full = false;
    Object.assign(r, {screenWidth, wideScreen, resolution});
    script(() => r.applyWindowSize(undefined));
    Object.defineProperty(window, "innerWidth", width);
    f().render();
    r.passiveItems = passiveItems;
    step(10);
    settings.qualityOfLife = before;
    return result;
}

/** What the commands of the console for tests do: the answer that is an error begins with "!". */
export async function typed(): Promise<Record<string, string>> {
    const {type, typeable, statsOf} = f(), results: Record<string, string> = {};
    const say = (line: string, frames = 30) => {
        type(line);
        step(frames);
        const last = document.querySelector("#console pre")!.lastElementChild!;
        return `${last.className === "wrong" ? "!" : ""}${last.textContent}`;
    };
    const there = async () => {
        for (let i = 0; i < 60 && !(root()._currentframe === 2 && game()?.player && game().roomFrame > 20); i++) await press(32, 3, 20);
    };
    const kinds = (from: number) => game().things.filter(t => t && t !== game().player && t.kind >= from && !t.isEnding).map(t => t!.kind).join(" ");
    say("restart isaac", 60);
    await there();
    say("god on");
    say("coins 40");
    say("keys +3");
    say("bombs 7");
    say("bombs -2");
    say("containers 6");
    say("hearts 5");
    say("soul 3");
    results.numbers = [root().coins, root().keys, root().bombs, game().player.hp, game().player.maxHp, root().soulHearts].join();
    say("give magic mushroom");
    say("give the bible");
    results.items = [...root().passiveItems, root().activeItemId].join();
    say("take magic mushroom");
    results.taken = [...root().passiveItems, root().activeItemId].join();
    for (const s of ["speed 2", "tears 10", "damage 50", "range 40"]) say(`stat ${s}`);
    const {speed, rate, damage, range} = statsOf(game());
    results.stats = [speed, rate, damage, range].map(x => +(+x).toFixed(2)).join();
    say("stat reset");
    say("clear");
    // a number beside the game is not enough, he has to walk with it
    const walk = (speed: string) => {
        say(`stat speed ${speed}`);
        Object.assign(game().player, {positionX: 320, positionY: 280, velocityX: 0, velocityY: 0});
        step(5);
        const from = game().player.positionX;
        key(68, true);
        step(15);
        key(68, false);
        const way = game().player.positionX - from;
        step(20);
        return way;
    };
    const [slow, normal, fast] = ["0.5", "1", "2"].map(walk);
    results.walks = String(slow > 20 && normal > slow * 1.2 && fast > normal * 1.5);
    say("stat reset");
    say("spawn gaper 3");
    results.monsters = kinds(10);
    say("killall", 40);
    results.killed = kinds(10);
    results.later = say("spawn red chest");
    results.unknown = say("spawn nothing at all");
    const hp = game().player.hp;
    game().hurtPlayer(1, 0);
    results.god = String(game().player.hp === hp);
    say("floor necropolis 1", 60);
    await there();
    results.floor = `${root().floorNumber} ${!!root().altFloorOffset}`;
    say("floor caves 2", 60);
    await there();
    results.other = `${root().floorNumber} ${!!root().altFloorOffset}`;
    // each boss that this version has, with the monsters that belong to it
    const missing: string[] = [], names: string[] = typeable("boss");
    const comes = async (name: string) => {
        say(`boss ${name}`, 5);
        for (let i = 0; i < 3; i++) {
            await press(32, 3, 20);
            await there();
        }
        return root().currentRoom === root().bossRoom && !!kinds(10);
    };
    // once in some thousand times Isaac has gone out through a door by then
    for (const name of names) if (!await comes(name) && !await comes(name)) missing.push(name);
    results.bosses = `${names.length} ${missing.join()}`;
    say("curse lost on");
    results.curse = String(!!root().hasLostCurse);
    say("curse none");
    say("god off");
    say("restart", 60);
    await there();
    return results;
}

/** How many parts of the ring beside Isaac are full, see src/ring.ts; undefined if it is not seen. */
function ringParts(): number | undefined {
    const ring = (game() as any)?.__.children.find((n: any) => n.id === 100020);
    return ring?.visible ? ring.children.slice(1).filter((n: any) => n.visible && n.cx[3] === 1).length : undefined;
}

/**
 * What comes of a charged shot if the key is let go when the ring is full, and one frame before: how many times the damage, whether there is a
 * ray, and how fast the knife is. "none" if no ring was seen.
 */
export async function rings(on: boolean): Promise<Record<"milk" | "brimstone" | "knife", [full: number | boolean, before: number | boolean] | "none">> {
    const {type, settings} = f(), before = settings.qualityOfLife, results: Record<string, any> = {};
    settings.qualityOfLife = on;
    await level(1);
    enter(35);
    step(40);
    const weapons: [string, number, () => number | boolean][] = [
        ["milk", 69, () => game().tearCharge], ["brimstone", 118, () => game().player.fire > 15], ["knife", 114, () => game().knifeSpeed],
    ];
    for (const [name, item, result] of weapons) {
        type(`give item ${item}`);
        step(100);
        /** Until the ring is full, or for so many frames. */
        const shoot = (frames?: number): [number, number | boolean] => {
            Object.assign(game().player, {positionX: 320, positionY: 280, velocityX: 0, velocityY: 0});
            step(80);
            Object.assign(game(), {tearCharge: 0});
            // the knife is charged by chance, both shots shall have the same
            const {random} = Math;
            let seed = 1, n = 0;
            Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
            key(39, true);
            while (n < (frames ?? 100) && (frames || ringParts() !== 32)) {
                step();
                n++;
            }
            key(39, false);
            Math.random = random;
            let best: number | boolean = false;
            for (let i = 0; i < 6; i++) {
                step();
                if (result() > best) best = result();
            }
            step(60);
            return [n, typeof best === "number" ? +best.toFixed(2) : best];
        };
        const [frames, full] = shoot();
        results[name] = frames < 100 ? [full, shoot(frames - 1)[1]] : "none";
        type(`take item ${item}`);
        step(20);
    }
    settings.qualityOfLife = before;
    return results as Awaited<ReturnType<typeof rings>>;
}

/** The drawings of the prices in the devil room, that of the port is the only one without a name here. */
const PRICES: Record<number, string> = {3363: "1 red", 3364: "2 red", 3365: "3 soul"};

/**
 * Deals with the devil, "places for red hearts, soul hearts, red hearts of the price": the price that is seen, and the hearts of both kinds
 * afterwards or that Isaac dies. "refused" if he can not have the thing.
 */
export async function deals(on: boolean): Promise<Record<string, string>> {
    const {type, settings} = f(), before = settings.qualityOfLife, results: Record<string, string> = {};
    settings.qualityOfLife = on;
    for (const [places, soul, price] of [[3, 2, 2], [2, 6, 2], [1, 6, 2], [1, 2, 2], [1, 1, 2], [1, 0, 2], [1, 6, 1], [0, 6, 1], [0, 6, 2], [0, 3, 1], [0, 2, 1]]) {
        type("restart isaac");
        step(150);
        type("room devil");
        step(60);
        for (const line of [`containers ${places}`, `soul ${soul}`, `hearts ${places}`]) {
            type(line);
            step(5);
        }
        let thing!: Thing;
        script(() => {
            thing = game().createThing(320, 200, 0, 0, 0, 0, 5.15);
            thing.sprite.sprite.gotoAndStop(8 + price);
            thing.item = 51;
        });
        step(3);
        const hearts = (thing.sprite.sprite as any).__.children.find((n: any) => n.depth === -16383).charId, bought = root().devilDealCount;
        script(() => {
            const $ = game();
            $.lowerThing = $.player;
            $.higherThing = thing;
            $.handleContact();
        });
        const isBought = root().devilDealCount > bought;
        step(20);
        const {maxHp, isEnding} = game().player, left = isEnding ? "dies" : `${maxHp}+${root().soulHearts}`;
        results[[places, soul, price].join()] = `${PRICES[hearts] ?? "1 red 2 soul"}: ${isBought ? left : "refused"}`;
    }
    settings.qualityOfLife = before;
    return results;
}

/** Whether Space leads from the credits after Mom to the menu: the frame of the movie after it. */
export async function skipCredits(on: boolean): Promise<number> {
    const {settings} = f(), before = settings.qualityOfLife;
    settings.qualityOfLife = on;
    root().canSkipCredits = false;
    script(() => root().gotoAndStop(20));
    step(30);
    await press(32, 3, 30);
    const frame = root()._currentframe;
    settings.qualityOfLife = before;
    if (frame === 20) script(() => root().gotoAndStop("menu"));
    step(30);
    return frame;
}
