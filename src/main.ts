import {clock} from "./flash/avm1";
import {scripts} from "./flash/display";
import {assets, loadAssets, versionsThere} from "./flash/library";
import {advance, control, play, render, stats, step} from "./flash/player";
import {createRenderer} from "./flash/render";
import {createAudio, wakeAudio} from "./flash/sound";
import * as display from "./flash/display";
import {onClose} from "./flash/window";
import {keepSavesUnder} from "./flash/storage";
import {names} from "./game/names";
import {applyChanges} from "./changes";
import {drawing, loadDrawings} from "./drawings";
import {fade, fadeTicked, isGameSeen} from "./fade";
import {pollGamepads} from "./gamepad";
import {itemsTicked} from "./items";
import {watchKeys} from "./keyboard";
import {lead} from "./lead";
import {loadAllDrawings, loadingMessage, loadOpening, loadRest} from "./loading";
import {menuShown, menuTicked, watchMouse} from "./menu";
import {muffleTicked} from "./muffle";
import {resumeTicked} from "./resume";
import {ringTicked} from "./ring";
import {seedShown, useSeed} from "./seed";
import {settings} from "./settings";
import {slide} from "./slide";
import {choose} from "./start";
import {statsOf, statsShown, statsTicked} from "./stats";
import {unlockTicked} from "./unlock";
import {releases} from "./versions";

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
    const there = await versionsThere();
    // ?version=wotl&fixBugs goes past the page with the choice
    let release = releases.find(r => r.id === params.get("version") && there[r.id]);
    if (release) for (const name of Object.keys(settings) as (keyof typeof settings)[]) settings[name] = params.has(name);
    else {
        message.textContent = "";
        release = await choose(releases.filter(r => there[r.id]));
    }
    // &seed=… for every run, with the setting for comforts
    useSeed(params.get("seed") ?? "");
    keepSavesUnder(release.saves);
    document.title = release.id === "original" ? release.title : `${releases[0].title}: ${release.title}`;
    // right after the click, that is what allows the sound
    const audio = createAudio();
    void wakeAudio(audio);
    const [{root, game, clips, buttons}] = await Promise.all([
        release.code(), loadAssets(release.id, there[release.id], (n, total) => message.textContent = `Loading ${Math.round(n / total * 100)}%`),
    ]);
    await loadDrawings();
    scripts.clips.set(0, root);
    scripts.clips.set(6765, game);
    for (const [id, s] of Object.entries(clips)) scripts.clips.set(Number(id), s);
    for (const [id, s] of Object.entries(buttons)) scripts.buttons.set(Number(id), s);
    const variables = {root: new Map(Object.entries(names.root)), game: new Map(Object.entries(names.game)), other: new Map(Object.entries(names.other))};
    scripts.variable = (id, name) => (id === 0 ? variables.root : id === 6765 ? variables.game : variables.other).get(name) ?? name;
    applyChanges(release);
    // the console for tests, on ~; the build for players has neither the key nor the code
    const dev = import.meta.env.MODE !== "production" ? await import("./console") : undefined;
    dev?.startConsole();
    const renderer = createRenderer(canvas);
    const opening = loadOpening();
    if (!params.has("nowait")) {
        // the choice was a click or a key, unless it was made with a gamepad
        if (audio.state !== "running" && !navigator.userActivation?.hasBeenActive) {
            message.textContent = "Click to start";
            await firstGesture();
        }
        // Not every device has sound, some browsers never answer then. The film begins without its sound too if the server does not hurry.
        await Promise.race([Promise.all([wakeAudio(audio), opening]), new Promise(done => setTimeout(done, 1000))]);
    }
    // the bot of tools/bot.ts plays the same game twice only if it has every frame from the first one on, and it does not wait for the drawings
    const isForBot = import.meta.env.MODE !== "production" && params.has("paused");
    if (isForBot) await loadAllDrawings();
    void loadRest();
    message.textContent = "";
    if (import.meta.env.MODE !== "production") Object.assign(window, {
        flash: {
            display, stats, control, audio, clock, renderer, settings, useSeed, statsOf, drawing,
            type: dev?.enter, typeable: dev?.namesFor, geometry: assets.geometry, step: () => step(canvas), render: (k?: number) => render(canvas, k),
            advance: (now: number) => advance(canvas, now),
        },
    });
    if (isForBot) control.paused = true;
    control.poll = () => {
        pollGamepads();
        const text = loadingMessage();
        if (message.textContent !== text) message.textContent = text;
    };
    control.ticked = () => {
        lead(release.movesBeforeKeys);
        ringTicked();
        fadeTicked();
        // the seed, the numbers of Isaac and his items, see index.html
        document.body.classList.toggle("playing", isGameSeen());
        menuTicked();
        unlockTicked();
        resumeTicked();
        statsTicked(canvas);
        itemsTicked(canvas);
        muffleTicked();
        dev?.consoleTicked();
    };
    control.shown = (now = performance.now()) => {
        slide(now);
        menuShown();
        seedShown();
        statsShown(now);
    };
    watchMouse();
    watchKeys();
    control.fade = fade;
    // Exit Game leads back to the page with the choice, without what the address says about the version
    onClose(() => {
        control.paused = control.over = true;
        void audio.suspend();
        canvas.hidden = true;
        location.replace(location.pathname);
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
