// The player: fixed frame rate of the movie, pictures at the rate of the display, stage scaling, mouse and keyboard.
import {ButtonNode, Container, createRoot, DOWN, HIT, OVER, queueAction, rootNode, runActions, scripts, settle, tick, tween, UP} from "./display";
import type {Node} from "./display";
import {invert} from "./geom";
import type {Mat} from "./geom";
import {input} from "./input";
import {assets} from "./library";
import {renderer} from "./render";
import type {Fade} from "./render";
import {broadcastMouse, flushSharedObjects, keysWaiting, mdm, releaseKeys, setKey, takeKeys} from "./system";
import {wakeAudio} from "./sound";
import {hideCursor, leftFullScreen, watchFullScreen, windowSize} from "./window";

/** Maps stage twips to canvas pixels. */
let view: Mat = [0.05, 0, 0, 0.05, 0, 0];
/** Place of the canvas on the page. */
let placed: string[] = [];

/** The canvas is as large as the window of the game on the page. Black bars beside it would cost time with each picture. */
function fit(canvas: HTMLCanvasElement): void {
    const {width, height} = assets.library.stage, dpr = window.devicePixelRatio || 1, [ww, wh] = windowSize();
    const pw = Math.round(window.innerWidth * dpr), ph = Math.round(window.innerHeight * dpr), s = Math.max(1 / ww, Math.min(pw / ww, ph / wh));
    const x = Math.round((pw - ww * s) / 2), y = Math.round((ph - wh * s) / 2), w = Math.max(1, pw - 2 * x), h = Math.max(1, ph - 2 * y);
    const now = [x, y, w, h].map(v => `${v / dpr}px`);
    if (now.some((v, i) => v !== placed[i])) {
        [canvas.style.left, canvas.style.top, canvas.style.width, canvas.style.height] = placed = now;
        [canvas.width, canvas.height] = [w, h];
    }
    view = [s / 20, 0, 0, s / 20, Math.round((pw - width * s) / 2) - x, Math.round((ph - height * s) / 2) - y];
}

// ---------------------------------------------------------------- buttons

let hovered: ButtonNode | undefined;
let pressed: ButtonNode | undefined;
/** A mouse button has changed since the last frame of the movie. */
let clicked = false;
/** The button that counts as the one under the mouse, null for none; undefined as long as the mouse itself decides. */
let pointed: ButtonNode | null | undefined;

/** Topmost button inside `n` under a point given in the coordinates of its parent. */
function buttonAt(n: Node, x: number, y: number): ButtonNode | undefined {
    if (!(n instanceof Container) || !n.visible) return undefined;
    const m = invert(n.glide ?? n.m);
    if (!m) return undefined;
    const px = m[0] * x + m[2] * y + m[4], py = m[1] * x + m[3] * y + m[5];
    if (n instanceof ButtonNode) return n.enabled && n.hitArea(px, py) ? n : undefined;
    for (let i = n.children.length - 1; i >= 0; i--) {
        const found = buttonAt(n.children[i], px, py);
        if (found) return found;
    }
    return undefined;
}

function updateHover(canvas: HTMLCanvasElement): void {
    if (hovered?.removed) {
        hovered = undefined;
        canvas.style.cursor = "default";
    }
    if (pressed?.removed) pressed = undefined;
    if (pointed?.removed) pointed = null;
    const now = pointed === undefined ? buttonAt(rootNode, input.x * 20, input.y * 20) : pointed ?? undefined, old = hovered;
    if (now === old) return;
    hovered = now;
    if (input.down) {
        if (old && old === pressed) {
            old.setState(OVER);
            old.dispatch("dragOut");
        }
        if (now && now === pressed) {
            now.setState(DOWN);
            now.dispatch("dragOver");
        }
    } else {
        old?.setState(UP);
        old?.dispatch("rollOut");
        now?.setState(OVER);
        now?.dispatch("rollOver");
    }
    // a button that shows nothing and has no script only keeps the mouse away from what is below it
    const cover = now?.def.r.every(r => r.s === HIT) && !scripts.buttons.has(now.id);
    canvas.style.cursor = now && !cover ? "pointer" : "default";
}

function mouse(canvas: HTMLCanvasElement, down?: boolean): void {
    updateHover(canvas);
    if (down !== undefined && down !== input.down) {
        input.down = down;
        if (down) {
            pressed = hovered;
            pressed?.setState(DOWN);
            pressed?.dispatch("press");
        } else {
            const p = pressed;
            pressed = undefined;
            if (p && p === hovered) {
                p.setState(OVER);
                p.dispatch("release");
            } else {
                p?.setState(UP);
                p?.dispatch("releaseOutside");
                hovered?.setState(OVER);
            }
        }
        broadcastMouse(down ? "onMouseDown" : "onMouseUp");
        clicked = true;
    }
    runActions();
}

export const buttonUnderMouse = (): ButtonNode | undefined => hovered;

/** For devices that choose a button without the mouse. The cursor is hidden until the mouse moves. */
export function point(button: ButtonNode | null | undefined): void {
    if (button === pointed) return;
    pointed = button;
    if (button !== undefined) hideCursor();
}

/** Presses and releases a button. */
export function click(button: ButtonNode): void {
    button.dispatch("press");
    button.dispatch("release");
    clicked = true;
    runActions();
}

/** `on (keyPress ...)`: the first visible button with a matching handler takes the key. */
function keyPress(c: Container, key: string): boolean {
    for (let i = c.children.length - 1; i >= 0; i--) {
        const n: Node = c.children[i];
        if (!(n instanceof Container) || !n.visible) continue;
        if (n instanceof ButtonNode ? n.dispatch("keyPress", key) : keyPress(n, key)) return true;
    }
    return false;
}

/** Some browsers report no key code for letters of a non-Latin layout, the position of the key is used then. */
export function keyCode(e: KeyboardEvent): number {
    if (e.keyCode && e.keyCode !== 229) return e.keyCode;
    return /^(Key|Digit).$/.test(e.code) ? e.code.charCodeAt(e.code.length - 1) : 0;
}

/** The keys that buttons of the game wait for. */
const KEY_NAMES: Record<number, string> = {13: "Enter", 27: "Escape", 32: "Space", 37: "Left", 38: "Up", 39: "Right", 40: "Down"};

/** A key as the buttons get it, at once and not in the next frame. */
export function pressKey(code: number): void {
    const name = KEY_NAMES[code];
    if (!name) return;
    keyPress(rootNode, name);
    runActions();
}

function listen(canvas: HTMLCanvasElement): void {
    const move = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect(), k = canvas.width / r.width;
        input.x = ((e.clientX - r.left) * k - view[4]) / view[0] / 20;
        input.y = ((e.clientY - r.top) * k - view[5]) / view[3] / 20;
    };
    canvas.addEventListener("pointermove", e => {
        move(e);
        mouse(canvas);
    });
    canvas.addEventListener("pointerdown", e => {
        if (e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        move(e);
        mouse(canvas, true);
    });
    canvas.addEventListener("pointerup", e => {
        if (e.button !== 0) return;
        move(e);
        mouse(canvas, false);
    });
    canvas.addEventListener("pointercancel", () => mouse(canvas, false));
    canvas.addEventListener("contextmenu", e => e.preventDefault());
    window.addEventListener("keydown", e => {
        const code = keyCode(e);
        if (e.metaKey || e.ctrlKey && code !== 17) return;
        // the page must not scroll or lose focus
        if (!/^F\d+$/.test(e.key)) e.preventDefault();
        setKey(code, true);
        pressKey(code);
    });
    window.addEventListener("keyup", e => setKey(keyCode(e), false));
    window.addEventListener("blur", releaseKeys);
    watchFullScreen();
}

// ---------------------------------------------------------------- main loop

/** Pictures and frames of the movie per second, milliseconds spent on the last of each, progress in the last picture, frames so far. */
export const stats = {fps: 0, ticks: 0, script: 0, render: 0, shown: 1, frames: 0};
export const control = {
    paused: false,
    /** The game has closed its window, nothing starts it again. */
    over: false,
    /** Called in front of every picture, for devices that have to be asked for their state. */
    poll: undefined as (() => void) | undefined,
    /** Called in front of every picture, after the frames of the movie, with the time of the picture. */
    shown: undefined as ((now?: number) => void) | undefined,
    /** Called after every frame of the movie. */
    ticked: undefined as (() => void) | undefined,
    /** Asked before each picture for the fade of the whole screen. */
    fade: undefined as (() => Fade | undefined) | undefined,
};

/** One frame of the movie. */
export function step(canvas: HTMLCanvasElement): void {
    const t0 = performance.now();
    if (leftFullScreen()) queueAction(rootNode, () => mdm.Application.onAppChangeFocus?.({focus: "false"}));
    stats.frames++;
    takeKeys();
    clicked = false;
    tick();
    updateHover(canvas);
    runActions();
    settle();
    control.ticked?.();
    stats.script = performance.now() - t0;
}

/** Draws the picture, `k` is the progress from the previous frame of the movie to the current one. False if a part of it is not loaded yet. */
export function render(canvas: HTMLCanvasElement, k = 1): boolean {
    const t0 = performance.now();
    fit(canvas);
    tween.k = stats.shown = k;
    const isDrawn = renderer.frame(rootNode, view, assets.library.stage.background, control.fade?.());
    tween.k = 1;
    stats.render = performance.now() - t0;
    return isDrawn;
}

/**
 * The movie has a frame at regular times, the next one is `due`. The picture shows the way to the current frame between `from` and `to`.
 * All times are those of requestAnimationFrame, `last` is the one of the last picture.
 */
const plan = {due: 0, from: 0, to: 0, last: 0};

const progress = (now: number): number => plan.to > plan.from ? Math.min(1, Math.max(0, (now - plan.from) / (plan.to - plan.from))) : 1;

function frameOfMovie(canvas: HTMLCanvasElement, now: number, interval: number): void {
    // the picture goes on from where it is; for a frame ahead of its time that is the last picture
    const from = Math.min(now < plan.due ? plan.last : now, plan.due);
    tween.k = progress(from);
    plan.from = from;
    plan.due += interval;
    plan.to = plan.due;
    step(canvas);
    tween.k = 1;
}

/** Runs the frames of the movie that a picture at the time `now` needs; returns the progress to the current one for `render`. */
export function advance(canvas: HTMLCanvasElement, now: number): number {
    const interval = 1000 / assets.library.stage.fps;
    if (!plan.due) plan.due = plan.from = plan.to = plan.last = now;
    // a slow machine shows fewer pictures; one that is far too slow slows the movie down, like the Flash player
    plan.due = Math.max(plan.due, now - 2 * interval);
    while (now >= plan.due) frameOfMovie(canvas, now, interval);
    // Input does not wait for the next frame of the movie: that frame is taken ahead of its time. The one after it stays where it was,
    // so the movie never runs faster than its frame rate.
    if ((keysWaiting() || clicked) && plan.due - now < interval) frameOfMovie(canvas, now, interval);
    plan.last = now;
    return progress(now);
}

export function play(canvas: HTMLCanvasElement, audio: AudioContext): void {
    createRoot();
    listen(canvas);
    let pictures = 0, frames = 0, since = 0, due = 0, isDrawn = true;
    const loop = (now: number) => {
        requestAnimationFrame(loop);
        if (control.paused) {
            plan.due = since = 0;
            return;
        }
        control.poll?.();
        // the movie does not go on before everybody has seen the frame that came last
        if (!isDrawn) {
            isDrawn = render(canvas);
            plan.due = since = 0;
            return;
        }
        const k = advance(canvas, now);
        control.shown?.(now);
        isDrawn = render(canvas, k);
        if (!since) {
            [since, due, frames, pictures] = [now, plan.due, stats.frames, 0];
            return;
        }
        pictures++;
        if (now - since >= 500) {
            stats.fps = pictures * 1000 / (now - since);
            // by the times the frames were due, those ahead of their time would make the number jump
            if (plan.due > due) stats.ticks = (stats.frames - frames) * 1000 / (plan.due - due);
            pictures = 0;
            frames = stats.frames;
            due = plan.due;
            since = now;
        }
    };
    requestAnimationFrame(loop);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            releaseKeys();
            flushSharedObjects();
            void audio.suspend();
        } else wake();
    });
    // the browser may have refused or interrupted the sound
    const wake = () => !control.over && audio.state !== "running" && void wakeAudio(audio);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    window.addEventListener("pagehide", flushSharedObjects);
    setInterval(flushSharedObjects, 5000);
}
