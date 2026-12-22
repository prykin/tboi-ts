// The player: fixed frame rate, stage scaling, mouse and keyboard.
import {ButtonNode, Container, createRoot, DOWN, OVER, queueAction, rootNode, runActions, tick, UP} from "./display";
import type {Node} from "./display";
import {invert} from "./geom";
import type {Mat} from "./geom";
import {input} from "./input";
import {assets} from "./library";
import {renderer} from "./render";
import {broadcastMouse, flushSharedObjects, mdm, releaseKeys, setKey} from "./system";
import {leftFullScreen, watchFullScreen, windowSize} from "./window";

/** Maps stage twips to canvas pixels. */
let view: Mat = [0.05, 0, 0, 0.05, 0, 0];
/** The area of the canvas covered by the window of the game: x, y, width, height. */
let shown: [number, number, number, number] = [0, 0, 0, 0];

function fit(canvas: HTMLCanvasElement): void {
    const {width, height} = assets.library.stage, dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
    }
    const [ww, wh] = windowSize(), s = Math.min(w / ww, h / wh);
    view = [s / 20, 0, 0, s / 20, Math.round((w - width * s) / 2), Math.round((h - height * s) / 2)];
    const x = Math.round((w - ww * s) / 2), y = Math.round((h - wh * s) / 2);
    shown = [x, y, w - 2 * x, h - 2 * y];
}

// ---------------------------------------------------------------- buttons

let hovered: ButtonNode | undefined;
let pressed: ButtonNode | undefined;

/** Topmost button inside `n` under a point given in the coordinates of its parent. */
function buttonAt(n: Node, x: number, y: number): ButtonNode | undefined {
    if (!(n instanceof Container) || !n.visible) return undefined;
    const m = invert(n.m);
    if (!m) return undefined;
    const px = m[0] * x + m[2] * y + m[4], py = m[1] * x + m[3] * y + m[5];
    if (n instanceof ButtonNode) return n.hitArea(px, py) ? n : undefined;
    for (let i = n.children.length - 1; i >= 0; i--) {
        const found = buttonAt(n.children[i], px, py);
        if (found) return found;
    }
    return undefined;
}

function updateHover(canvas: HTMLCanvasElement): void {
    if (hovered?.removed) hovered = undefined;
    if (pressed?.removed) pressed = undefined;
    const now = buttonAt(rootNode, input.x * 20, input.y * 20), old = hovered;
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
    canvas.style.cursor = now ? "pointer" : "default";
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
    }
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
function keyCode(e: KeyboardEvent): number {
    if (e.keyCode && e.keyCode !== 229) return e.keyCode;
    return /^(Key|Digit).$/.test(e.code) ? e.code.charCodeAt(e.code.length - 1) : 0;
}

const KEY_NAMES: Record<number, string> = {13: "Enter", 27: "Escape", 32: "Space"};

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
        const name = KEY_NAMES[code];
        if (name) {
            keyPress(rootNode, name);
            runActions();
        }
    });
    window.addEventListener("keyup", e => setKey(keyCode(e), false));
    window.addEventListener("blur", releaseKeys);
    watchFullScreen();
}

// ---------------------------------------------------------------- main loop

export const stats = {fps: 0, script: 0, render: 0};
export const control = {paused: false};

export function step(canvas: HTMLCanvasElement): void {
    const t0 = performance.now();
    if (leftFullScreen()) queueAction(rootNode, () => mdm.Application.onAppChangeFocus?.({focus: "false"}));
    tick();
    updateHover(canvas);
    runActions();
    stats.script = performance.now() - t0;
}

export function render(canvas: HTMLCanvasElement): void {
    const t0 = performance.now();
    fit(canvas);
    renderer.frame(rootNode, view, assets.library.stage.background, shown);
    stats.render = performance.now() - t0;
}

export function play(canvas: HTMLCanvasElement, audio: AudioContext): void {
    createRoot();
    listen(canvas);
    const interval = 1000 / assets.library.stage.fps;
    let last = performance.now(), due = 0, count = 0, since = last;
    const loop = (now: number) => {
        requestAnimationFrame(loop);
        const elapsed = Math.max(0, now - last);
        last = now;
        if (control.paused) return;
        // like the Flash player, a slow machine slows the movie down instead of skipping frames
        due = Math.min(due + elapsed, 2 * interval);
        // the display refresh is not an exact multiple of the frame rate
        if (due < interval - 2) return;
        due -= interval;
        step(canvas);
        render(canvas);
        count++;
        if (now - since >= 1000) {
            stats.fps = count * 1000 / (now - since);
            count = 0;
            since = now;
        }
    };
    requestAnimationFrame(loop);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            releaseKeys();
            flushSharedObjects();
            void audio.suspend();
        } else {
            last = performance.now();
            void audio.resume();
        }
    });
    // the browser may have refused or interrupted the sound
    const wake = () => audio.state !== "running" && void audio.resume();
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    window.addEventListener("pagehide", flushSharedObjects);
    setInterval(flushSharedObjects, 5000);
}
