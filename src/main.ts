import {clock} from "./flash/avm1";
import {scripts} from "./flash/display";
import {loadAssets} from "./flash/library";
import {advance, control, play, render, stats, step} from "./flash/player";
import {createRenderer} from "./flash/render";
import {createAudio, preloadSounds} from "./flash/sound";
import * as display from "./flash/display";
import {onClose} from "./flash/window";
import {buttons} from "./game/buttons";
import {clips} from "./game/clips";
import {game} from "./game/game";
import {names} from "./game/names";
import {root} from "./game/root";
import {applyChanges} from "./changes";
import {fade, fadeTicked} from "./fade";
import {pollGamepads} from "./gamepad";
import {lead} from "./lead";
import {menuShown, menuTicked, watchOtherDevices} from "./menu";
import {slide} from "./slide";

const canvas = document.querySelector<HTMLCanvasElement>("#stage")!;
const message = document.querySelector<HTMLElement>("#message")!;
const fps = document.querySelector<HTMLElement>("#fps")!;

/** Browsers do not allow sound before the first click or key press. */
function firstGesture(): Promise<void> {
    return new Promise(done => {
        const go = () => {
            window.removeEventListener("pointerdown", go);
            window.removeEventListener("keydown", go);
            done();
        };
        window.addEventListener("pointerdown", go);
        window.addEventListener("keydown", go);
    });
}

async function main(): Promise<void> {
    const params = new URLSearchParams(location.search);
    await loadAssets((n, total) => message.textContent = `Loading ${Math.round(n / total * 100)}%`);
    scripts.clips.set(0, root);
    scripts.clips.set(6765, game);
    for (const [id, s] of Object.entries(clips)) scripts.clips.set(Number(id), s);
    for (const [id, s] of Object.entries(buttons)) scripts.buttons.set(Number(id), s);
    const variables = {root: new Map(Object.entries(names.root)), game: new Map(Object.entries(names.game)), other: new Map(Object.entries(names.other))};
    scripts.variable = (id, name) => (id === 0 ? variables.root : id === 6765 ? variables.game : variables.other).get(name) ?? name;
    applyChanges();
    const renderer = createRenderer(canvas);
    const audio = createAudio();
    const sounds = preloadSounds();
    if (audio.state !== "running" && !params.has("nowait")) {
        message.textContent = "Click to start";
        await firstGesture();
        message.textContent = "Loading sounds";
        await sounds;
        // not every device has sound, some browsers never answer then
        await Promise.race([audio.resume(), new Promise(done => setTimeout(done, 1000))]);
    }
    message.remove();
    if (import.meta.env.MODE !== "production") Object.assign(window, {
        flash: {
            display, stats, control, audio, clock, renderer, step: () => step(canvas), render: (k?: number) => render(canvas, k),
            advance: (now: number) => advance(canvas, now),
        },
    });
    // tools/bot.ts plays the same game twice only if it has every frame from the first one on
    if (import.meta.env.MODE !== "production" && params.has("paused")) control.paused = true;
    control.poll = pollGamepads;
    control.ticked = () => {
        lead();
        fadeTicked();
        menuTicked();
    };
    control.shown = (now = performance.now()) => {
        slide(now);
        menuShown();
    };
    watchOtherDevices();
    control.fade = fade;
    onClose(() => {
        control.paused = control.over = true;
        void audio.suspend();
        canvas.hidden = true;
        message.textContent = "The game is saved, you can close this tab. Click to play again";
        document.body.append(message);
        // not the second click of a double click on the button of the game
        setTimeout(() => window.addEventListener("pointerdown", () => location.reload()), 500);
    });
    play(canvas, audio);
    setInterval(() => fps.textContent = control.paused ? "" : `${Math.round(stats.fps)} fps, logic ${Math.round(stats.ticks)}`, 500);
    // Draws the floor, walls and blood at four times the size. The game does this itself outside of its Windows shell; inside it the
    // bitmaps match a window of 800×600 and would be blurred in a larger one. Nothing else depends on this flag.
    display._root.runsWithoutShell = true;
}

main().catch(e => {
    console.error(e);
    message.textContent = String(e?.message ?? e);
});
