// Going on with a run after the page was closed or the menu was opened, with the setting `qualityOfLife`. The original forgets a run with its page.
//
// The game makes the clip of the room anew behind every door, so all that a run is made of lies in `_root` at that moment, as plain numbers,
// texts and lists. These are written down just before the room is built and put back at the same place later. After that they are written down
// whenever something has changed, even in a fight: the game keeps up to date what it needs to build a room for the second time. A fight begins
// again then, with everything on the floor where it was. The original has the same case, when Isaac is teleported out of a fight.
import {isFloor, MONSTERS, seedOfRun, setSeed} from "./seed";
import {openWays, reopenWays, waveToBeat} from "./comforts";
import {_root, ButtonNode, HIT, scripts} from "./flash/display";
import type {Node} from "./flash/display";
import type {Mat} from "./flash/geom";
import {assets} from "./flash/library";
import type {PlaceCmd, ShapeDef, SpriteDef} from "./flash/library";
import {load, remove, save} from "./flash/storage";
import {names} from "./game/names";
import type {Page, Room} from "./game/types";
import type {Letter} from "./letters";
import {write} from "./letters";
import {settings} from "./settings";

// ---------------------------------------------------------------- the run

/** What belongs to the player and not to the run: unlocks, secrets, the collection and the options. A run must not take them back. */
const PROGRESS = [
    "unlocks", "announcedUnlocks", "foundSecrets", "collectedItems", "killedBosses", "defeatedMiniBosses", "chapterClearCount", "winCount",
    "itemsFound", "basicItemsFound", "canSkipCredits", "cipherDigits", "unlockDigits", "textSave", "saveFields", "musicOff", "resolution",
    "windowSize", "quality",
];
/** What belongs to the movie as it runs right now: loading, window, clock, sounds, the keys that are down and the fade. */
const MOVIE = [
    "runsWithoutShell", "updatePreloader", "withoutShell", "loadedPercent", "loadedBytes", "totalBytes", "movieUrl", "screenWidth", "wideScreen",
    "colorDepth", "macVersion", "windowsVersion", "isWindows", "lastResizeFrame", "resolutions", "soundsThisFrame", "soundCounter", "soundVolume",
    "musicVolume", "musicLoopStart", "musicLoopMargin", "musicIntro", "skipMusicIntro", "musicFadesOut", "nextMusic", "lastSoundName", "flyBuzz",
    // clips, but the list of them may be empty and would look like a value of the run then
    "playingSounds", "music", "jingle", "lightningSound",
    "isLibrarySound", "frameCount", "framesSinceSave", "saveNow", "unlockDelay", "darkness", "wasDark", "lastFadeTime", "coveredScene",
    "isStartingGame", "sizeKeyReleased", "muteKeyReleased", "qualityKeyReleased", "fullscreenKeyReleased", "debugText", "menubeen",
    // the same in every run
    "itemNames", "itemSubtitles", "achievementNames",
];
/** Names that scripts use for a moment only. */
const SCRATCH = /^(tmp|aux)\d*$|^(j|index)$/;
const out = new Set([...PROGRESS, ...MOVIE]);
const belongs = (name: string): boolean => !out.has(name) && !SCRATCH.test(name);

/** Lists of the game have holes and undefined, and JSON knows neither them nor NaN. */
type Packed = null | string | number | boolean | {u: 1} | {n: string} | {a: number; v: Record<string, Packed>} | {o: Record<string, Packed>};

/** Returns nothing if there is a clip or something else in it that is not plain. */
function pack(x: unknown): Packed | undefined {
    if (x === undefined) return {u: 1};
    if (x === null || typeof x === "string" || typeof x === "boolean") return x;
    if (typeof x === "number") return Number.isFinite(x) ? x : {n: String(x)};
    const isList = Array.isArray(x);
    if (!isList && (typeof x !== "object" || Object.getPrototypeOf(x) !== Object.prototype)) return undefined;
    const v: Record<string, Packed> = {};
    for (const [k, y] of Object.entries(x)) {
        const p = pack(y);
        if (p === undefined) return undefined;
        v[k] = p;
    }
    return isList ? {a: x.length, v} : {o: v};
}

function unpack(x: Packed): unknown {
    if (x === null || typeof x !== "object") return x;
    if ("u" in x) return undefined;
    if ("n" in x) return Number(x.n);
    const v = "a" in x ? x.v : x.o, all: any = "a" in x ? new Array(x.a) : {};
    for (const [k, y] of Object.entries(v)) all[k] = unpack(y);
    return all;
}

/** `form` changes when older ones can not be read any more. */
interface Saved {
    form: 1; seed: string; floors: number; ways: string[]; values: Record<string, Packed>;
    /** Isaac was in the middle of a challenge: which wave comes next, and whether it has already given the hearts that it begins with. */
    challenge?: {stage: number; heartsDropped: boolean};
}
const FORM = 1, KEY = "run";

/** The values are stored under the names of the original, those of the dictionary may still change. */
const originalNames = new Map(Object.entries(names.root).map(([old, now]) => [now, old] as const));
/** `_root` is there only when the movie has begun. */
const variables = () => _root as unknown as Record<string, unknown>;

let saved: Saved | undefined;
/** The next room is the one of the saved run. */
let resumes = false;
/**
 * What decided about the monsters of this room when Isaac came into it: whether he had been there before, what the game knew of its champions, and
 * how many Eternal monsters it could afford. With the same values the same fight begins again.
 */
const OF_ROOM = ["visitedRooms", "savedEnemyVariants", "savedEnemyForms"], OF_RUN = "eternalBudget";
let before: Record<string, unknown> = {};

/** Before the script of the room, or after it if that has laid out a new floor: nobody has been in any room there. */
function remember(isNewFloor: boolean): void {
    const values = variables();
    before = {[OF_RUN]: values[OF_RUN]};
    for (const name of OF_ROOM) {
        const x = isNewFloor ? undefined : (values[name] as unknown[] | undefined)?.[_root.currentRoom];
        before[name] = Array.isArray(x) ? x.slice() : x;
    }
}

/**
 * With `isFight` the room will be as unknown as it was when Isaac came in. What it has given stays: `roomsSetUp` tells the game not to give it
 * again.
 */
function writeDown(isFight = false): void {
    const list: Record<string, Packed> = {}, values = variables(), stage = isFight ? waveToBeat() : undefined;
    // without the undefined ones: some of them are clips that are not there yet, the pause menu for example
    for (const name of Object.keys(values)) if (belongs(name) && values[name] !== undefined) {
        let x: unknown = values[name];
        if (isFight && name in before) {
            if (Array.isArray(x)) (x = x.slice() as unknown[])[_root.currentRoom] = before[name];
            else x = before[name];
        }
        // the game says so as soon as the last wave is there
        if (stage && name === "challengeDone") x = false;
        const p = pack(x);
        if (p !== undefined) list[originalNames.get(name) ?? name] = p;
    }
    saved = {form: FORM, ...seedOfRun(), ways: openWays(), values: list};
    if (stage) saved.challenge = {stage, heartsDropped: !!_root.room.challengeHeartsDropped};
    save(KEY, JSON.stringify(saved));
}

function putBack({seed, floors, ways, values: list}: Saved): void {
    const values = variables();
    // what the run did not know yet may be left from another one
    for (const name of Object.keys(values)) if (belongs(name) && pack(values[name]) !== undefined) values[name] = undefined;
    for (const [old, x] of Object.entries(list)) {
        const name = scripts.variable(0, old);
        // an older version of the port may have written down more
        if (belongs(name)) values[name] = unpack(x);
    }
    setSeed(seed, floors);
    reopenWays(ways);
}

/** The run is over, or the player has deleted everything. */
export function forgetRun(): void {
    if (!saved) return;
    saved = undefined;
    remove(KEY);
}

const canResume = (): boolean => settings.qualityOfLife && !!saved;

/** Where CONTINUE leads to, `other` for the second kind of the floor. */
export function savedFloor(): {floor: number; other: boolean} | undefined {
    if (!canResume()) return undefined;
    const value = (name: string) => unpack(saved!.values[originalNames.get(name) ?? name] ?? null);
    return {floor: Number(value("floorNumber")) || 1, other: !!value("altFloorOffset")};
}

/** Frames of the movie: the game, the two films on the way to a room, the menu, and `reset`, which leads to the next room. Then come the endings. */
const GAME = 2, MENU = 5, RESET = 41;
/** The frame of the pause menu that tells how Isaac died. */
const DEATH = 3;
let frame = 0, isPaused = false;

/** Frames without a monster: after 10 of them the doors open and the reward appears, a moment later it is in the list of what lies in the room. */
const CLEAR = 20;
/** The game keeps that list only from the 11th frame of a room on. Before that every room counts as one with a monster, even an empty one. */
const SETTLED = 10;
/** After a change the game gets so many frames of the movie to finish what it does, a coin that is taken for example, but not longer than that. */
const QUIET = 8, LONGEST = 30;
/** Where Isaac is, and since when. Nothing is written down between two rooms. */
let place = "", ticks = 0;
const placeNow = (): string => [_root.floorNumber, _root.currentRoom].join();
/** The frame of the movie in which something has changed first and last since the run was written down. */
let first = 0, last = 0, unsaved = false;
/** There were monsters, or the run was written down as if there were. */
let hasFight = false;
/**
 * What Isaac has, what lies where on the floor and how far poops and fires are broken: the flies around a poop do not count as monsters, but they
 * must not come back with it. `settled` is the frame of the room from which on a new item is in its place and the pedestal is empty.
 */
let known: string | undefined, knownItems = "", settled = 0;
/** The challenge that has to go on as soon as its room is there: its item is taken, nothing else would bring the waves that are left. */
let challenge: Saved["challenge"];

function roomTicked(): void {
    const room = _root.room;
    if (frame !== GAME || !room?.player || place !== placeNow()) return;
    ticks++;
    if (challenge && room.challengeStage === 1) {
        // the game does the same when Isaac takes the item, but always with the first wave
        room.challengeStage = challenge.stage;
        room.challengeHeartsDropped = challenge.heartsDropped;
        challenge = undefined;
    }
    const {currentRoom: here} = _root;
    const items = [_root.activeItem, _root.trinket, _root.secondTrinket, _root.itemCounts].join(" ");
    const lying = _root.roomPickups?.[here]?.map(([kind, x, y]) => [kind, Math.round(x), Math.round(y)]);
    const present = [
        items, _root.playerHp, _root.playerMaxHp, _root.soulHearts, _root.hasEternalHeart, _root.coins, _root.bombs, _root.keys, _root.hasGoldenKey,
        _root.itemCharge, _root.heldPillOrCard, _root.roomBlockFrames?.[here], lying, waveToBeat(),
    ].join(" ");
    if (known !== undefined && known !== present) {
        if (!unsaved) first = ticks;
        last = ticks;
        unsaved = true;
        if (knownItems !== items) settled = room.roomFrame + CLEAR;
    }
    known = present;
    knownItems = items;
    if (!isSettled(room)) return;
    if (room.lastEnemyCount > 0) hasFight = true;
    const isDue = unsaved && (ticks - last >= QUIET || ticks - first >= LONGEST);
    if (isDue || hasFight && isOver(room)) writeNow(room);
}

/** Everything is in its place and Isaac is alive, with a heart of any kind. */
const isSettled = (room: Room): boolean =>
    room.roomFrame > Math.max(SETTLED, settled) && (room.player.hp > 0 || _root.soulHearts > 0 || !!_root.hasEternalHeart);
/** Between two waves of a challenge there is no monster either, but the doors stay closed. */
const isOver = (room: Room): boolean => room.lastEnemyCount === 0 && room.framesSinceClear > CLEAR && !waveToBeat();

function writeNow(room: Room): void {
    unsaved = false;
    hasFight = !isOver(room);
    writeDown(hasFight);
}

/**
 * The player may leave the game now: the pause is the only way to the menu, and the page can be closed or put aside at any time. Outside of a
 * fight everything is written down as it is, in a fight only what has just changed.
 */
function leaving(): void {
    if (!settings.qualityOfLife || frame !== GAME) return;
    const {room} = _root;
    if (!room?.player || place !== placeNow() || !isSettled(room)) return;
    if (unsaved || isOver(room)) writeNow(room);
}

/** Called after every frame of the movie. The endings can be seen from the menu too, there they end nothing. */
export function resumeTicked(): void {
    const before = frame, wasPaused = isPaused;
    frame = _root._currentframe;
    isPaused = frame === GAME && _root.pauseMenu?._currentframe > 1;
    // a run that was played without the setting is not the saved one
    if (!settings.qualityOfLife) return;
    if (frame === GAME ? _root.pauseMenu?._currentframe === DEATH : before === GAME && frame > MENU && frame !== RESET) forgetRun();
    else {
        roomTicked();
        if (isPaused && !wasPaused) leaving();
    }
}

// ---------------------------------------------------------------- the word in the menu

/**
 * CONTINUE is made of letters of the game, there is no font for the menu: the C of "Credits" and letters of "Exit to main menu". The first E
 * there is the only whole one, it is larger than the others.
 */
const CREDITS = 7165, EXIT = 851;
const C: Letter[] = [{from: 0, to: 419}];
const ONTINUE: Letter[] = [
    {from: 1570, to: 1906, without: [[1569, 100, 1577, 150]]}, {from: 2973, to: 3311}, {from: 1255, to: 1576, without: [[1569, 250, 1577, 340]]},
    {from: 2801, to: 2924, without: [[2800, 340, 2806, 390]]}, {from: 4233, to: 4637}, {from: 4649, to: 4945},
    {from: 0, to: 375, size: 0.88, down: 45, without: [[359, 160, 376, 260], [373, 435, 376, 445]]},
];
/** The new drawings and the button; 100000 is taken by changes.ts. */
const CAPITAL = 100001, REST = 100002, CONTINUE = 100003;
/** The button START, its drawing and the clip with the pages of the main menu. */
const START = 7084, WORD = 7080, PAGES = 7272;
/** The grey of START. */
const INK = [51, 51, 51, 153];

/** As long as there is a run to go on with, CONTINUE stands in the place of START. */
function continueButton(): void {
    const {chars} = assets.library;
    write(CREDITS, CAPITAL, C, INK);
    const c = [0.85, 0, 0, 0.85, 0, 60], rest = [1, 0, 0, 1, 385, 205], all = 385 + write(EXIT, REST, ONTINUE, INK, 22);
    const large = (m: number[], k: number): Mat => [m[0] * k, 0, 0, m[3] * k, m[4] * k - all * (k - 1) / 2, m[5] * k - 366 * (k - 1)];
    chars[CONTINUE] = {t: "button", r: [
        {s: 1 | 4, c: CAPITAL, d: 1, m: c as Mat}, {s: 1 | 4, c: REST, d: 2, m: rest as Mat},
        {s: 2, c: CAPITAL, d: 1, m: large(c, 1.05)}, {s: 2, c: REST, d: 2, m: large(rest, 1.05)},
        // 1346 is a rectangle
        {s: HIT, c: 1346, d: 3, m: [all / 1395, 0, 0, 700 / 544, 308 * all / 1395, -190]},
    ]};
    const [first] = (chars[PAGES] as SpriteDef).f, start = first.find((x): x is PlaceCmd => "c" in x && x.c === START)!;
    const [k, , , , x, y] = start.m as Mat;
    const [, , right] = (chars[WORD] as ShapeDef).b, size = 1.2;
    first.push({...start, d: start.d + 1, c: CONTINUE, m: [size, 0, 0, size, x + (right * k - all * size) / 2, y + 40]});

    // Start has the space bar too, and that does something else on the other pages
    const [begin] = scripts.buttons.get(START)!;
    scripts.buttons.set(CONTINUE, [{
        ...begin,
        run($: Page) {
            const isAsked = $._parent?.exitPrompt?._currentframe === 2;
            if (!canResume() || $.page === 4 || $.page === 1 || isAsked || $.positionX !== 0) return begin.run($);
            resumes = true;
            // the way START goes
            _root.fadeScreen(150);
        },
    }]);
    const pages = scripts.clips.get(PAGES)!;
    scripts.clips.set(PAGES, {
        ...pages,
        1($: Page) {
            pages[1]($);
            const frame = $.onEnterFrame, find = (id: number) => $.__.children.find((n: Node) => n.id === id) as ButtonNode;
            const show = () => {
                const word = find(CONTINUE), start = find(START), is = canResume();
                word.visible = word.enabled = is;
                start.visible = start.enabled = !is;
            };
            show();
            $.onEnterFrame = function () {
                frame!.call($);
                show();
            };
        },
    });
}

/** The game decides about champions only when it builds a room for the first time, so for each monster it has to be the first time again. */
function sameMonsters($: Room): void {
    const {setUpRoom} = $;
    $.setUpRoom = function () {
        const {createThing} = $, {roomsSetUp, currentRoom: here} = _root;
        $.createThing = function (...a) {
            const wasSetUp = roomsSetUp[here];
            if (a[6] > MONSTERS && !$.wasVisited) roomsSetUp[here] = false;
            try {
                return createThing.apply($, a);
            } finally {
                roomsSetUp[here] = wasSetUp;
            }
        };
        try {
            setUpRoom.call($);
        } finally {
            $.createThing = createThing;
        }
    };
}

/** The last one of the changes: the values have to be there before any other script of the room, and nothing may have changed them. */
export function resumeRuns(): void {
    try {
        const text = load(KEY), run = text && JSON.parse(text) as Saved;
        if (run && run.form === FORM) saved = run;
    } catch (e) {
        console.warn("The saved run can not be read:", e);
    }
    continueButton();
    window.addEventListener("pagehide", leaving);
    document.addEventListener("visibilitychange", () => document.hidden && leaving());
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            const isAgain = resumes;
            challenge = resumes ? saved?.challenge : undefined;
            if (resumes && saved) putBack(saved);
            else if (settings.qualityOfLife) writeDown();
            resumes = unsaved = hasFight = false;
            known = undefined;
            settled = 0;
            const isNewFloor = isFloor();
            if (!isNewFloor) remember(false);
            room[1]($);
            if (isNewFloor) remember(true);
            place = placeNow();
            if (isAgain) sameMonsters($);
        },
    });
}
