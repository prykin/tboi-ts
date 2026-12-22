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
