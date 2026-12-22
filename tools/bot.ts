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
            const note = (what: string, px: number) => {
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

const middle = (b: Rect, axis: number) => (b[axis] + b[axis + 2]) / 2;
const around = (list: Part[]): Rect => [0, 1, 2, 3].map(i => (i < 2 ? Math.min : Math.max)(...list.map(p => p.box[i]))) as Rect;

/**
 * Checks the figures in `pictures` pictures: their parts must stay together ("torn") and their middle on the way that the last frames of the
 * movie have taken ("off"). `each` plays.
 */
function figures(pictures: number, hz: number, each: () => void, wrong: Record<string, {n: number; px: number}>): number {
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
            ways.set(n, way.slice(-10));
        }
    };
    for (let i = 0; i < pictures && game()?.player; i++) {
        each();
        displayTime += 1000 / hz;
        time += 1000 / hz;
        (globalThis as any).loops = 0;
        tween.k = advance(displayTime);
        for (const n of stats.frames - first < 5 ? [] : game()?.__.children ?? []) {
            tween.on = true;
            const list = parts(n, still).slice(0, 14), way = ways.get(n);
            tween.on = false;
            // tears splash and grow, what is outside of the room is not a figure
            if (!list.length || !way || n.object?.s === 2 || n.object?.s === undefined && !n.object?.nam && n.depth > 0 && around(list)[2] < 0) continue;
            checked++;
            const note = (what: string, px: number) => {
                if (px < 1) return;
                const e = wrong[`kind ${n.object?.s ?? n.object?.nam ?? n.id} ${what}`] ??= {n: 0, px: 0};
                e.n++;
                e.px = Math.max(e.px, Math.round(px * 10) / 10);
            };
            const outside = (v: number, known: number[]) => Math.max(Math.min(...known) - v, v - Math.max(...known), 0);
            let torn = 0;
            for (const a of list) for (const b of list) {
                const past = way.filter(s => s.parts.has(a.slot) && s.parts.has(b.slot));
                if (a === b || !past.length || past.length === 1 && (a.parent !== b.parent || a.scripted !== b.scripted)) continue;
                for (const x of [0, 1]) torn = Math.max(torn, outside(middle(a.box, x) - middle(b.box, x), past.map(s => middle(s.parts.get(a.slot)!.box, x) - middle(s.parts.get(b.slot)!.box, x))));
            }
            note("torn", torn);
            if (list.length < 14) note("off", Math.max(...[0, 1].map(x => outside(middle(around(list), x), way.map(s => middle(s.box, x))))));
        }
        tween.k = 1;
    }
    control.ticked = ticked;
    return checked;
}

/**
 * Puts every kind of enemy and a fire into a room and shoots at them. Returns the figures that were torn apart or out of place in the picture
 * by 10 pixels or more; changes of a drawing look like up to 8.
 */
export function zoo(kinds: number[], pictures = 300, hz = 120): any {
    const wrong: Record<string, {n: number; px: number}> = {};
    let checked = 0, i = 0;
    const fires: string[] = [];
    for (const kind of kinds) {
        const g = game(), p = g?.player, made: any[] = [];
        if (!p) break;
        for (const b of g.ball) if (b && b !== p && b.s > 1) b.done = true;
        step(3);
        script(() => {
            for (const [x, y] of [[180, 200], [460, 200], [320, 350]]) made.push(g.create(x, y, 0, 0, 0, 0, kind));
            const e = g.ingrid(420, 300);
            g.savv = 9999;
            g.levz[e] = 1.4;
            g.turd("fireblock", e);
            made.push(g["de" + e]);
        });
        const fire = made.pop();
        step(12);
        checked += figures(pictures, hz, () => {
            p.hp = p.mhp;
            for (const m of made) if (m?.hp !== undefined) m.hp = Math.max(m.hp, 20);
            if (i++ % 40) return;
            [p.xp, p.yp] = [300, 320];
            for (const [code, on] of [[37, i % 160 > 80], [39, i % 160 <= 80], [65, i % 320 < 160], [68, i % 320 >= 160]] as const) key(code, on);
        }, wrong);
        fires.push(String(fire?._currentframe));
        for (const code of [...held]) key(code, false);
    }
    return {checked, fires: fires.join(" "), wrong: Object.fromEntries(Object.entries(wrong).filter(([, e]) => e.px >= 10))};
}

/** Walks through `n` doors and returns the largest gap in Isaac's way on the screen while the rooms change, and how often he was missing. */
export function doors(n: number, hz = 120): {passed: number; missing: number; jump: number} {
    const {display, advance} = f(), {tween} = display, result = {passed: 0, missing: 0, jump: 0};
    for (let i = 0; i < n; i++) {
        for (let k = 0; k < 10 && !game()?.player; k++) step();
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
        let last: number[] | undefined, slid = 0;
        for (let k = 0; k < hz * 1.5; k++) {
            displayTime += 1000 / hz;
            time += 1000 / hz;
            (globalThis as any).loops = 0;
            tween.k = advance(displayTime);
            const now = game()?.player?.__;
            tween.on = true;
            const list = now?.parent ? parts(now, now.parent.shownMatrix()) : [], m = now?.parent && product(now.parent.shownMatrix(), now.shownMatrix());
            tween.on = false;
            tween.k = 1;
            if (root().lev === room && slid === 0) {
                last = m && [m[4], m[5]];
                continue;
            }
            slid++;
            if (!list.length) result.missing++;
            // the rooms move by less than a third of their size in a frame
            if (m && last) result.jump = Math.max(result.jump, Math.hypot(m[4] - last[0], m[5] - last[1]) / 20 - 200 * 30 / hz);
            last = m && [m[4], m[5]];
        }
        key(code, false);
        if (slid) result.passed++;
    }
    result.jump = Math.round(Math.max(0, result.jump));
    return result;
}
