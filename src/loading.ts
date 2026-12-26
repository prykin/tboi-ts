// The order in which drawings and sounds are loaded while the game is already running. What is playing always comes first, see flash/download.ts.
// A sound that comes too late is not heard, but nothing may be shown with a hole in it: the movie stands still until the drawings of a frame are
// there, see `play` in flash/player.ts, and the way into the game waits in the dark.
import {getTimer} from "./flash/avm1";
import {_root, scripts} from "./flash/display";
import {missingGeometry} from "./flash/geometry";
import {assets, findExport} from "./flash/library";
import type {Room, Root} from "./game/types";
import {isMissing, loadAhead, loadEffects, loadFilm} from "./flash/sound";
import {savedFloor} from "./resume";

/** The films before the menu, and how much of them has to be there before anything else is loaded. */
const LOGOS = "film_logos.mp3", INTRO = "film_intro.mp3", SECONDS = 15;
/** The groups of drawings after the one that a game starts with, see `GROUPS` in tools/extract.ts. */
const MENU_PAGES = "menu", ROOMS = "rooms", REST = "rest";
/** The frame of the movie with the game itself. */
const GAME = 2;
/** The menu, what is heard while it goes dark for a new game, and the credits. */
const MENU = "isaactitleloop.mp3", BEGINS = "m1-2.mp3", CREDITS = ["credits1", "m11"];
/** What the first floor may need already: the shop, the time after a boss, death, a secret room and a fight in a room that closes. */
const SOON = ["m13", "m9", "m7", "m15", "m6"];
/** The devil, the arcade, the library, the super secret room and a challenge with bosses: not on the first floor, or seldom. */
const LATER = ["m14", "m12", "m30", "m28", "m27"];
/** No version ever plays it. */
const UNUSED = "m9-0.mp3";
const FLOORS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11];

interface Floor { floor: number; other: boolean }

// The next two are the choice of `_root` in src/game. What a version does not have is left out.
/** `other` is the second kind of a floor: Cellar instead of Basement, Cathedral instead of Sheol. */
function themeOf({floor, other}: Floor): string {
    if (floor === 11) return "m-b";
    if (floor === 9) return other ? "m25" : "m19";
    const chapter = Math.max(1, Math.min(4, Math.round(floor / 2)));
    return `m${other && chapter < 4 ? chapter + 20 : chapter}`;
}

function bossOf({floor, other}: Floor): string {
    if (floor === 11 || floor === 9 && other) return "m29";
    return floor === 6 ? "m10" : floor === 8 ? "m8" : floor === 9 ? "m20" : other ? "m26" : "m-b";
}

const both = (floor: number): Floor[] => [{floor, other: false}, {floor, other: true}];

/** The floor of the run that is going on or that CONTINUE leads to. A new run begins on one of two. */
function present(): Floor[] {
    if (_root._currentframe === GAME && _root.floorNumber > 0) return [{floor: _root.floorNumber, other: !!_root.altFloorOffset}];
    const saved = savedFloor();
    return saved ? [saved] : both(1);
}

/** The beginning of a music, and what follows it again and again. */
const names = (x: string): string[] => /^m-b/.test(x) ? [`${x}0.mp3`, `${x}1.mp3`] : [`${x}-0.mp3`, `${x}-1.mp3`];

/** The names of the sounds, what is needed first comes first. */
export function musicOrder(): string[] {
    const here = present(), at = FLOORS.indexOf(here[0].floor), musicOf = (f: Floor) => [themeOf(f), bossOf(f)];
    const [next, ...others] = [...FLOORS.slice(at + 1), ...FLOORS.slice(0, at + 1)].map(both);
    const [shop, ...soon] = SOON;
    const all = [
        ...here.map(themeOf), shop, ...here.map(bossOf), ...soon, ...next.flatMap(musicOf), ...LATER, ...others.flat().flatMap(musicOf), ...CREDITS,
    ];
    return [MENU, ...all.flatMap(names)].filter(x => x !== UNUSED && findExport(x) !== undefined);
}

/** Resolved when the first film can begin. */
export const loadOpening = (): Promise<void> => loadFilm(LOGOS, SECONDS).catch(e => console.error("The film has no sound:", e));

const drawingsOf = (group: string) => assets.geometry.filter(f => f.def.group === group);

const loadDrawings = (group: string): Promise<unknown> =>
    Promise.all(drawingsOf(group).map(f => f.load().catch(e => console.error("Can not load", f.def.file, e))));

/** All drawings at once, for the bot: it does not wait for anything. */
export const loadAllDrawings = (): Promise<unknown> => Promise.all([MENU_PAGES, ROOMS, REST].map(loadDrawings));

const failed = new Set<string>();

/** Loads the first of them that is not there yet, the list is made again each time. */
async function loadMusic(list: () => string[]): Promise<void> {
    for (let next; next = list().find(x => isMissing(x) && !failed.has(x));) {
        try {
            await loadAhead(next);
        } catch (e) {
            failed.add(next);
            console.error("Can not load sound", next, e);
        }
    }
}

/** The rest, one after the other. The player may have come to another floor in the meantime. */
export async function loadRest(): Promise<void> {
    await loadOpening();
    await loadFilm(INTRO, SECONDS).catch(() => {});
    // the game has to stop for a drawing that is not there, but not for a sound; only what is heard on the way into the game is small and comes first
    await loadDrawings(MENU_PAGES);
    await loadMusic(() => [BEGINS]);
    await loadDrawings(ROOMS);
    await loadMusic(() => present().map(f => names(themeOf(f))[0]).filter(x => findExport(x) !== undefined));
    await loadDrawings(REST);
    await loadEffects();
    await loadMusic(musicOrder);
}

/** `_root.fadeScreen(150)` starts a game: the screen is black when the darkness is 100, and at 160 the timeline goes on to the first room. */
const START_GAME = 150, BLACK = 100, LAST = 140;
/** The longest step of that fade as long as the rooms are not there, milliseconds. The game itself goes on by the whole time that has passed. */
const LONGEST_STEP = 100;

/** A game has been started, but its first room is not there yet. */
let isOnTheWay = false;

/** A room draws its floor and its walls into bitmaps when it is built. What is missing then would be missing for good, so it is not built earlier. */
export function waitInTheDark(): void {
    const root = scripts.clips.get(0)!, room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            isOnTheWay = false;
        },
    });
    scripts.clips.set(0, {
        ...root,
        1($: Root) {
            root[1].call($, $);
            const {fadeScreen, updateSound} = $;
            // In the original the way into the game is shorter than its music, here it may take longer. Then the menu, which is still there, began
            // to play its own music from the start, and in the first frame of the game, without a room, it was that of the library or the arcade.
            $.updateSound = function () {
                if (!isOnTheWay || $.music || $.nextMusic) updateSound.call($);
            };
            $.fadeScreen = function (amount?: number) {
                if (amount === START_GAME) isOnTheWay = true;
                const missing = amount === START_GAME || $.isStartingGame ? drawingsOf(ROOMS).filter(f => !f.data) : [];
                if (missing.length) {
                    for (const f of missing) f.need();
                    $.lastFadeTime = $.darkness > LAST ? getTimer() : Math.max($.lastFadeTime, getTimer() - LONGEST_STEP);
                }
                fadeScreen.call($, amount);
            };
        },
    });
}

/** Milliseconds before the player is told why nothing happens. */
const PATIENCE = 200;
let waitingSince = 0;

/** What to tell the player, called in front of every picture. */
export function loadingMessage(now = performance.now()): string {
    const missing = missingGeometry();
    if (!missing) {
        waitingSince = 0;
        return "";
    }
    if (missing.failure) return `Can not load the drawings. ${missing.failure}`;
    waitingSince ||= now;
    // the menu goes dark first
    if (now - waitingSince < PATIENCE || _root.isStartingGame && _root.darkness < BLACK) return "";
    return `Loading ${Math.floor(missing.progress * 100)}%`;
}
