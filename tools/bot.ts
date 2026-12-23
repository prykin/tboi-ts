// Smoke test for the browser: plays the game faster than real time with random but repeatable input.
// Run in the console of the dev server: (await import("/tools/bot.ts")).start(seed)
const f = () => (window as any).flash;
const root = () => f().display._root;
const game = () => root().a;

const held = new Set<number>();
function key(code: number, down: boolean): void {
    if (held.has(code) === down) return;
    if (down) held.add(code); else held.delete(code);
    window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", {keyCode: code, key: code === 32 ? " " : code === 27 ? "Escape" : "x"} as any));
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

export const isEnemy = (b: any) => b && b !== game().player && b.s > 9 && b.hp > 0 && !b.dones && b._parent;

const log: any[] = [];
/** Clears rooms and walks through doors; returns a summary. */
export async function play(frames: number, options: {god?: boolean; shot?: (n: number) => void} = {}): Promise<any> {
    let wander = [0, 0], room = -1, since = 0, target: any, visited = new Set<number>(), slowest = 0, total = 0;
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
            p.hp = p.mhp;
            root().hud && (root().dam = 20);
        }
        if (root().lev !== room) {
            log.push([i, room = root().lev, root().chaps, g.ball.length]);
            visited.add(room);
            since = i;
            target = undefined;
        }
        const enemies = (g.ball as any[]).filter(isEnemy);
        let dx = 0, dy = 0, ax = 0, ay = 0;
        if (enemies.length && i - since < 1500) {
            const e = enemies.reduce((a, b) => Math.hypot(a.xp - p.xp, a.yp - p.yp) < Math.hypot(b.xp - p.xp, b.yp - p.yp) ? a : b);
            const ex = e.xp - p.xp, ey = e.yp - p.yp;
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
                p.xp = Math.max(80, Math.min(560, e.xp + (trueRandom() - 0.5) * 300));
                p.yp = e.yp;
            }
        } else {
            if (!target || i % 240 === 0) {
                const open = (g.door as any[]).filter(d => d._visible && !d.govo);
                const fresh = open.filter(d => !visited.has(d.gol));
                target = (fresh.length ? fresh : open)[Math.floor(trueRandom() * (fresh.length || open.length))];
            }
            if (target) {
                const vertical = Math.abs(target._x - 320) < 100, tx = target._x, ty = target._y;
                dx = Math.abs(tx - p.xp) > 6 ? Math.sign(tx - p.xp) : 0;
                dy = Math.abs(ty - p.yp) > 6 ? Math.sign(ty - p.yp) : 0;
                // line up with the door first, then walk through it
                if (vertical) dy = dx ? 0 : Math.sign(ty - 280);
                else dx = dy ? 0 : Math.sign(tx - 320);
                if (options.god && i % 200 === 100) {
                    p.xp = vertical ? tx : tx + Math.sign(320 - tx) * 50;
                    p.yp = vertical ? ty + Math.sign(280 - ty) * 50 : ty;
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
        frame: root()._currentframe, chapter: root().chaps, room: root().lev, visited: [...visited], errors: errors.length, log: log.slice(-30),
        msPerFrame: +(total / frames).toFixed(2), slowest: +slowest.toFixed(1), seconds: +((performance.now() - began) / 1000).toFixed(1),
        clips: f().display.runningClips(), heap: Math.round(((performance as any).memory?.usedJSHeapSize ?? 0) / 1e6), hp: game()?.player?.hp,
    };
}

/** Runs a script the way the player does: after the timelines of the next frame have advanced. */
function script(run: () => void): void {
    const d = f().display;
    d.queueAction(d.rootNode, run);
    step();
}

export async function level(chapter: number, alternative = false): Promise<void> {
    script(() => {
        root().chaps = chapter - 1;
        // the Cathedral instead of Sheol
        root().heaven = alternative ? 2 : 0;
        game()?.newstart(false);
    });
    for (let i = 0; i < 60 && (root()._currentframe !== 2 || !game()?.player); i++) await press(32, 3, 20);
    step(40);
}

export function enter(room: number): void {
    script(() => {
        game()?.invp();
        game()?.moveon();
        root().lev = room;
        root().gotoAndStop("reset");
    });
    step(2);
}

/** Visits every room of the given chapters, with a few random items in each level. */
export async function tour(chapters: number[], options: {frames?: number; alternative?: boolean; items?: number; shot?: (name: string) => Promise<void> | void} = {}): Promise<any[]> {
    const report: any[] = [];
    for (const c of chapters) {
        await level(c, options.alternative);
        if (!game()?.ups) {
            report.push({chapter: c, failed: root()._currentframe});
            continue;
        }
        const items: number[] = [];
        for (let i = 0; i < (options.items ?? 3); i++) {
            const n = 1 + Math.floor(Math.random() * 190);
            items.push(n);
            script(() => {
                if (game()) game().ups[n] = root().ups[n] = 1;
                // the game takes items out of its pools too, and loops forever once a pool has only owned ones
                for (const k of Object.keys(root())) if (/^ittt\d*$/.test(k) && Array.isArray(root()[k])) root()[k] = root()[k].filter((x: number) => x !== n);
            });
        }
        const rooms = Object.keys(root().levz ?? []).map(Number).filter(n => n > 0 && root().levz[n]);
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
        report.push({chapter: root().chaps, rooms: rooms.length, items, boss: root().bosss, errors: errors.length - before, worst, frame: root()._currentframe});
    }
    return report;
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
    const rooms = Object.keys(root().levz).map(Number).filter(n => n > 0 && root().levz[n]);
    for (const r of rooms) {
        enter(r);
        step(30);
        if ((game()?.ball ?? []).filter(isEnemy).length > 2) break;
    }
    const enemies = game().ball.filter(isEnemy).length;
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
        p.hp = p.mhp;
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
            const who = n === p.__ ? "Isaac" : n.object?.s === 2 ? "tears" : isEnemy(n.object) ? "enemies" : "others";
            const text = (q: any) => `${(q[4] / 20).toFixed(1)},${(q[5] / 20).toFixed(1)}`;
            const note = (what: string, px: number, pair = "") => {
                if (px < 0.25) return;
                const e = wrong[`${who} ${what}`] ??= {n: 0, px: 0, first: `kind ${n.object?.s}, picture ${i}, shown ${text(m)}, was ${w.map(q => text([0, 0, 0, 0, ...q])).join(" ")}, lead ${n.lead ? text(n.lead) : "-"}`};
                e.n++;
                e.px = Math.max(e.px, Math.round(px * 10) / 10);
            };
            note("strayed", outside(w));
            // tears fall to the floor, they never rise from it
            const d = n.object?.s === 2 && n.object.d?.__;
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
    display.queueAction(root().__, ($: any) => $.darky(120));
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
            const list = parts(n, still).slice(0, 14), way = ways.get(n);
            tween.on = false;
            // tears splash and grow, what is outside of the room is not a figure
            if (!list.length || !way || n.object?.s === 2 || n.object?.s === undefined && !n.object?.nam && n.depth > 0 && around(list)[2] < 0) continue;
            checked++;
            const note = (what: string, px: number, pair = "") => {
                if (px < 1) return;
                const e = wrong[`kind ${n.object?.s ?? n.object?.nam ?? n.id} ${what}`] ??= {n: 0, px: 0, first: `${scene} ${i} at ${n.depth} ${pair}`};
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
export async function parade(kinds = KINDS, hz = 120, seen?: (kind: number, picture: number, enemy: any) => void): Promise<any> {
    const wrong: Record<string, Wrong> = {}, missing: number[] = [], alive: number[] = [];
    let checked = 0;
    for (const kind of kinds) {
        seed(kind);
        if (kind % 10 === 0 || !game()?.player) await level(1);
        for (const b of game().ball) if (b && b !== game().player && b.s > 1) b.done = true;
        step(4);
        let enemy: any;
        script(() => enemy = game().create(250, 240, 0, 0, 0, 0, kind));
        if (!enemy?._parent) {
            missing.push(kind);
            continue;
        }
        step(2);
        scene = `kind ${kind} picture`;
        const second = hz, all = () => (game()?.ball ?? []).filter((b: any) => b && b !== game().player && b.s > 9 && b._parent);
        checked += figures(second * 6, hz, i => {
            const p = game().player;
            p.hp = p.mhp;
            if (i === 0) [p.xp, p.yp] = [480, 380];
            if (i % (second / 4) || i < 2 * second) return;
            // hurt four times in a second, for the last two seconds until everything is dead
            for (const e of all()) f().display.queueAction(e.__, () => game()?.hurt(e, i < 4 * second ? 1 : 1e4));
        }, wrong, i => seen?.(kind, i, enemy));
        if (all().some((e: any) => e === enemy && !e.dones)) alive.push(kind);
        await breathe();
    }
    return {checked, missing, alive, wrong: serious(wrong)};
}

/**
 * The same for everything else: things to pick up, chests, machines, bombs and troll bombs with their explosions, fires and blocks that are
 * destroyed, and the companions that come with the items.
 */
export async function things(hz = 120, seen?: (name: string, picture: number, thing: any) => void): Promise<any> {
    const wrong: Record<string, Wrong> = {}, names: string[] = [];
    let checked = 0, thing: any;
    const show = async (name: string, seconds: number, make: ($: any) => any, act?: ($: any, second: number) => void) => {
        const g = game(), p = g?.player;
        if (!p || root()._currentframe !== 2) return void await level(1);
        for (const b of g.ball) if (b && b !== p && b.s > 2) b.done = true;
        [p.xp, p.yp, p.xbew, p.ybew] = [130, 250, 0, 0];
        step(4);
        script(() => thing = make(game()));
        scene = `${name} picture`;
        names.push(name);
        checked += figures(seconds * hz, hz, i => {
            const now = game();
            now.player.hp = now.player.mhp;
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
        return $.create(...at, kind / 100);
    });
    // the colour of a bomb is random, 3 and 5 are troll bombs
    for (const col of [1, 2, 3, 5]) await show(`bomb to pick up ${col}`, 5, $ => {
        let b: any;
        for (let i = 0; i < 400 && b?.col !== col; i++) {
            if (b) b.done = true;
            b = $.create(...at, 5.04);
        }
        return b;
    });
    for (const kind of [2, 3, 4]) for (const ups of [0, 106, 140]) await show(`bomb ${kind} with ${ups}`, 4, $ => {
        if (ups) $.ups[ups] = 1;
        $.trg = {xp: 250, yp: 250};
        const b = $.bomb(kind);
        if (ups) $.ups[ups] = 0;
        return b;
    });
    for (const kind of [0, 1, 4, 5, 6]) await show(`explosion ${kind}`, 2, $ => ($.trg = $.player, $.bombfail(250, 250, kind, kind === 1 ? 4 : 0)));
    await show("fart", 2, $ => $.fart());
    for (const [name, life] of [["breakblock", 1.9], ["breakblock2", 1.9], ["breakblock3", 1.9], ["breakblock4", 1.9], ["egg", 1.3], ["fireblock", 1.4], ["fireblock2", 1.41], ["locktile", 4]] as const) {
        let e = 0;
        await show(name, 5, $ => {
            e = $.ingrid(320, 300);
            $.savv = 9999;
            $.levz[e] = life;
            $.turd(name, e);
            return $["de" + e] ?? $["dede" + e];
        }, $ => $.killshit(e, 0));
        if (game()?.levz) script(() => game().levz[e] = 0);
    }
    for (let item = 1; item < 197; item += 7) await show(`items from ${item}`, 3, $ => {
        for (let i = item; i < item + 7; i++) {
            $.ups[i] = root().ups[i] = 1;
            for (const k of Object.keys(root())) if (/^ittt\d*$/.test(k) && Array.isArray(root()[k])) root()[k] = root()[k].filter((x: number) => x !== i);
        }
        return $.player;
    });
    return {checked, shown: names.length, wrong: serious(wrong)};
}

/**
 * Walks through `n` doors. In each picture Isaac has to go on his way through a door or its wall at the pace of a walk (`jump`: by how many
 * pixels he was too fast, `worst` says where), he must not be `missing` nor drawn `over` a lintel.
 */
export function doors(n: number, hz = 120): {passed: number; missing: number; jump: number; over: number; worst?: object} {
    const {display, advance} = f(), {tween, doorway} = display, result = {passed: 0, missing: 0, jump: 0, over: 0, worst: undefined as object | undefined};
    for (let i = 0; i < n; i++) {
        // also through the pictures between two levels
        for (let k = 0; k < 40 && (root()._currentframe !== 2 || !game()?.player || game().plxxx > 0); k++) {
            key(32, true);
            step(3);
            key(32, false);
            step(20);
        }
        const g = game(), p = g?.player, room = root().lev;
        if (!p) break;
        for (const b of g.ball) if (b && b !== p && b.s > 9) b.done = true;
        step(60);
        const open = g.door.filter((d: any) => d._visible && !d.govo), d = open[i % open.length];
        if (!d) continue;
        const vertical = Math.abs(d._x - 320) < 100, side = vertical ? Math.sign(d._y - 280) : Math.sign(d._x - 320);
        const code = vertical ? (side < 0 ? 87 : 83) : side < 0 ? 65 : 68;
        [p.xp, p.yp, p.xbew, p.ybew] = [vertical ? 320 : d._x - side * 60, vertical ? d._y - side * 60 : 280, 0, 0];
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
            if (game()?.plxxx > 0) break;
            entered ||= root().lev !== room;
            const isaac = game()?.player?.__, node = doorway.copy ?? isaac, home = doorway.copy ? doorway.room : isaac?.parent;
            tween.on = true;
            const m = home?.visible && node?.visible && node.shownMatrix();
            tween.on = false;
            tween.k = 1;
            if (!m) result.missing++;
            const at = m ? [m[4] / 20, m[5] / 20] : undefined;
            if (at && (at[0] < 60 || at[0] > 580 || at[1] < 140 || at[1] > 420) && !doorway.area) result.over++;
            if (at && entered && last?.home === home) {
                const {fra, player: {xbew, ybew, xp, yp}} = game();
                // The walk through the wall takes 21 frames, 5 to 6 pixels each. In the last one Isaac begins to go on by himself, and things
                // that he has found can make him faster than the usual 9 pixels.
                const pace = doorway.copy && fra < 20 ? 6.5 : Math.max(9, Math.hypot(xbew, ybew));
                const jump = Math.hypot(at[0] - last!.at[0], at[1] - last!.at[1]) - pace * 30 / hz;
                // in the room behind the door something may push him
                if (fra < 27 && jump > result.jump) {
                    result.jump = jump;
                    result.worst = {door: i, side: code, picture: k, frame: fra, from: last!.at, at, xp, yp, xbew, ybew, copy: !!doorway.copy};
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
