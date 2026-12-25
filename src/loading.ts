// The order in which drawings and sounds are loaded while the game is already running. What is playing always comes first, see flash/download.ts.
// A sound that comes too late is not heard, but nothing may be shown with a hole in it: the movie stands still until the drawings of a frame are
// there, see `play` in flash/player.ts, and the way into the game waits in the dark.
import {getTimer} from "./flash/avm1";
import {_root, scripts} from "./flash/display";
import {missingGeometry} from "./flash/geometry";
import {assets, findExport} from "./flash/library";
import type {Root} from "./game/types";
import {isMissing, loadAhead, loadEffects, loadFilm} from "./flash/sound";
import {savedFloor} from "./resume";

/** The films before the menu, and how much of them has to be there before anything else is loaded. */
const LOGOS = "film_logos.mp3", INTRO = "film_intro.mp3", SECONDS = 15;
/** The groups of drawings after the one that a game starts with, see `GROUPS` in tools/extract.ts. */
const MENU_PAGES = "menu", ROOMS = "rooms", REST = "rest";
/** The frame of the movie with the game itself. */
const GAME = 2;
const MENU = "isaactitleloop.mp3", CREDITS = ["credits1", "m11"];
/** The shop. With it comes everything that any floor may need. */
const ANY_FLOOR = "m13-1.mp3";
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

/** The names of the sounds, what is needed first comes first. */
export function musicOrder(): string[] {
    const here = present(), at = FLOORS.indexOf(here[0].floor), after = [...FLOORS.slice(at + 1), ...FLOORS.slice(0, at + 1)].flatMap(both);
    const names = (x: string) => /^m-b/.test(x) ? [`${x}0.mp3`, `${x}1.mp3`] : [`${x}-0.mp3`, `${x}-1.mp3`];
    return [
        MENU, ...here.map(themeOf).flatMap(names), ANY_FLOOR, ...here.map(bossOf).flatMap(names),
        ...after.flatMap(f => [themeOf(f), bossOf(f)]).flatMap(names), ...CREDITS.flatMap(names),
    ].filter(x => findExport(x) !== undefined);
}

/** Resolved when the first film can begin. */
export const loadOpening = (): Promise<void> => loadFilm(LOGOS, SECONDS).catch(e => console.error("The film has no sound:", e));

const drawingsOf = (group: string) => assets.geometry.filter(f => f.def.group === group);

const loadDrawings = (group: string): Promise<unknown> =>
    Promise.all(drawingsOf(group).map(f => f.load().catch(e => console.error("Can not load", f.def.file, e))));

/** All drawings at once, for the bot: it does not wait for anything. */
export const loadAllDrawings = (): Promise<unknown> => Promise.all([MENU_PAGES, ROOMS, REST].map(loadDrawings));

/** The rest, one after the other. The order is made again each time: the player may have come to another floor in the meantime. */
export async function loadRest(): Promise<void> {
    await loadOpening();
    await loadFilm(INTRO, SECONDS).catch(() => {});
    await loadDrawings(MENU_PAGES);
    await loadDrawings(ROOMS);
    await loadEffects();
    const failed = new Set<string>();
    const loadMusic = async (names: () => string[]) => {
        for (let next; next = names().find(x => isMissing(x) && !failed.has(x));) {
            try {
                await loadAhead(next);
            } catch (e) {
                failed.add(next);
                console.error("Can not load sound", next, e);
            }
        }
    };
    await loadMusic(() => musicOrder().slice(0, musicOrder().indexOf(ANY_FLOOR)));
    await loadDrawings(REST);
    await loadMusic(musicOrder);
}

/** `_root.fadeScreen(150)` starts a game: the screen is black when the darkness is 100, and at 160 the timeline goes on to the first room. */
const START_GAME = 150, BLACK = 100, LAST = 140;
/** The longest step of that fade as long as the rooms are not there, milliseconds. The game itself goes on by the whole time that has passed. */
const LONGEST_STEP = 100;

/** A room draws its floor and its walls into bitmaps when it is built. What is missing then would be missing for good, so it is not built earlier. */
export function waitInTheDark(): void {
    const root = scripts.clips.get(0)!;
    scripts.clips.set(0, {
        ...root,
        1($: Root) {
            root[1].call($, $);
            const {fadeScreen} = $;
            $.fadeScreen = function (amount?: number) {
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
