// Measures in real time how fast the picture answers to the keyboard and how evenly it moves. In the console of the dev server:
// (await import("/tools/latency.ts")).measure()
import {start} from "./bot";

const flash = () => (window as any).flash;
const frame = () => new Promise<number>(r => requestAnimationFrame(r));
const key = (code: number, down: boolean) => window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", {keyCode: code, key: "x"} as any));

/** Horizontal position of the player in the last picture, stage pixels. */
function shownX(): number {
    const {tween} = flash().display;
    let x = 0, y = 0;
    tween.on = true;
    tween.k = flash().stats.shown;
    for (let p = flash().display._root.room.player.__; p; p = p.parent) {
        const m = p.shownMatrix();
        [x, y] = [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    }
    tween.on = false;
    tween.k = 1;
    return x / 20;
}

const summary = (a: number[]) => {
    const s = a.slice().sort((x, y) => x - y), q = (p: number) => Math.round(s[Math.floor((s.length - 1) * p)] * 10) / 10;
    return {n: s.length, median: q(0.5), p90: q(0.9), max: q(1), mean: Math.round(s.reduce((x, y) => x + y, 0) / s.length * 10) / 10};
};

async function wait(ms: number): Promise<void> {
    for (const t = performance.now(); performance.now() - t < ms;) await frame();
}

export async function measure(presses = 40, taps = 40): Promise<any> {
    const random = Math.random;
    if (flash().display._root._currentframe !== 2) await start(5);
    flash().control.paused = false;
    Math.random = random;
    const p = flash().display._root.room.player;
    const idle = async () => {
        await wait(350);
        p.positionX = 320;
        p.positionY = 280;
        p.velocityX = p.velocityY = 0;
        await wait(120 + random() * 33);
    };
    // from the key press to the first picture where the player has moved
    const latency: number[] = [];
    for (let i = 0; i < presses; i++) {
        await idle();
        const x = shownX(), t = performance.now();
        key(68, true);
        while (Math.abs(shownX() - x) < 0.05 && performance.now() - t < 400) await frame();
        latency.push(performance.now() - t);
        key(68, false);
    }
    // key presses that are shorter than a frame of the game
    let seen = 0;
    for (let i = 0; i < taps; i++) {
        await idle();
        const x = shownX();
        key(68, true);
        await new Promise(r => setTimeout(r, 8));
        key(68, false);
        await wait(100);
        if (Math.abs(shownX() - x) > 0.05) seen++;
    }
    // how evenly the player walks
    await idle();
    key(68, true);
    await wait(250);
    const steps: number[] = [], times: number[] = [];
    let x = shownX(), t = await frame();
    for (const t0 = t; t - t0 < 700;) {
        const n = await frame(), y = shownX();
        steps.push(y - x);
        times.push(n - t);
        [x, t] = [y, n];
    }
    key(68, false);
    const moving = steps.filter(s => Math.abs(s) > 0.01).length;
    return {latency: summary(latency), taps: `${seen} of ${taps}`, walk: {pictures: steps.length, different: moving, step: summary(steps.map(Math.abs)), interval: summary(times)}};
}
