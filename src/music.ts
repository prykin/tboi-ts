// The order in which the sounds are loaded while the game is already running. What is playing always comes first, see flash/download.ts.
import {_root} from "./flash/display";
import {findExport} from "./flash/library";
import {isMissing, loadAhead, loadEffects, loadFilm} from "./flash/sound";
import {savedFloor} from "./resume";

/** The films before the menu, and how much of them has to be there before anything else is loaded. */
const LOGOS = "film_logos.mp3", INTRO = "film_intro.mp3", SECONDS = 15;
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

/** The rest, one after the other. The order is made again each time: the player may have come to another floor in the meantime. */
export async function loadSounds(): Promise<void> {
    await loadOpening();
    await loadFilm(INTRO, SECONDS).catch(() => {});
    await loadEffects();
    const failed = new Set<string>();
    for (let next; next = musicOrder().find(x => isMissing(x) && !failed.has(x));) {
        try {
            await loadAhead(next);
        } catch (e) {
            failed.add(next);
            console.error("Can not load sound", next, e);
        }
    }
}
