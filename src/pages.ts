// The comforts of the menus, with `qualityOfLife` only: SOUND instead of MUTE in the options, and the note beside the collection.
import {_root, scripts} from "./flash/display";
import {assets, IDENTITY} from "./flash/library";
import type {PlaceCmd, SpriteDef} from "./flash/library";
import type {Page, Root} from "./game/types";
import type {Letter} from "./letters";
import {write} from "./letters";
import {settings} from "./settings";

/** The drawing with the names of the options, and the words ON and MED. */
const OPTIONS = 1306, ON = 1309, MED = 1325;
/** Where MUTE: stands in the first of them, the next word is MUSIC. */
export const isMute = (x: number, y: number): boolean => x < 3000 && y > 4500;
/** S and U are from MUSIC, the colon stood behind MUTE. */
const S_U_: Letter[] = [
    {from: 4992, to: 5284, rows: [4563, 4942], size: 1.15, at: 1385, down: -671},
    {from: 4693, to: 4959, rows: [4609, 4942], size: 0.95, at: 2096, down: 289},
    {from: 2774, to: 2895, rows: [4618, 4934], at: 2962},
];
const O_N: Letter[] = [{from: 0, to: 404, size: 0.8, at: 1746, down: 4641}, {from: 430, to: 816, size: 0.8, at: 2372, down: 4626}];
const D: Letter[] = [{from: 668, to: 942, size: 0.84, at: 2706, down: 4610}];
/** The new drawings and the clip with them, their depth in the options, and how far the ON or OFF behind the longer word moves. */
const LETTERS = 100010, WORD = 100013, DEPTH = 17, FURTHER = 162;
/** The black of the options lets the paper through. */
const INK = [0, 0, 0, 102];
/** The clip with the pause and its pages, and the frame with the options. */
const PAUSE = 1422, FRAME = 5;

/** "Mute: off" means that there is sound. As "Sound: on" it says the same as "Music: on" beside it. The save keeps what the game writes there. */
function soundInsteadOfMute(): void {
    const {chars} = assets.library, {f} = chars[PAUSE] as SpriteDef;
    [[OPTIONS, S_U_], [ON, O_N], [MED, D]].forEach(([source, letters], i) => write(source as number, LETTERS + i, letters as Letter[], INK));
    chars[WORD] = {t: "sprite", n: 1, f: [[0, 1, 2].map(i => ({d: i + 1, c: LETTERS + i, m: IDENTITY}))]};
    f[FRAME - 1].push({d: DEPTH, c: WORD, m: IDENTITY, r: FRAME - 1});
    f[FRAME].unshift({k: "-", d: DEPTH});
    const place = f[FRAME - 1].find((c): c is PlaceCmd => "n" in c && c.n === "b1")!, [a, b, c, d, x, y] = place.m!;
    place.m = [a, b, c, d, x + FURTHER, y];

    const root = scripts.clips.get(0)!;
    scripts.clips.set(0, {
        ...root,
        1($: Root) {
            root[1]($);
            const {refreshOptions} = $;
            $.refreshOptions = function () {
                refreshOptions.call($);
                _root.pauseMenu?.muteSwitch?.gotoAndStop?.($.saveFile?.data?.soff ? 2 : 1);
            };
        },
    });
}

/** The pages of the main menu, the collection among them, and the characters. */
const PAGES = 7272, COLLECTION = 2, CHARACTERS = 3;
/** The frame of a thing in the collection that was not found yet, the game takes it for its number. The picture of the note is empty in frame 199. */
const UNKNOWN = 201, EMPTY = 199;
/** Frames until the menu has moved to another page. */
const MOVES = 15;

/**
 * The note beside the collection has the name and the picture of the thing under the mouse. The game never empties it, so a corner of the last one
 * was to be seen beside the characters. For things that Isaac has not found yet the note was empty, now it says so like the characters do.
 */
function noteOfCollection(): void {
    const pages = scripts.clips.get(PAGES)!;
    scripts.clips.set(PAGES, {
        ...pages,
        1($: Page) {
            pages[1]($);
            const {onEnterFrame} = $;
            let away = 0;
            $.onEnterFrame = function () {
                away = $.page === COLLECTION ? 0 : away + 1;
                if (settings.qualityOfLife && (away > MOVES || $.page === CHARACTERS)) _root.hoveredItem = 0;
                onEnterFrame!.call($);
                if (!settings.qualityOfLife || _root.hoveredItem !== UNKNOWN) return;
                $.hoveredItemName = "LOCKED";
                $.shellPrize?.gotoAndStop?.(EMPTY);
            };
        },
    });
}

export function addMenuComforts(): void {
    if (settings.qualityOfLife) soundInsteadOfMute();
    noteOfCollection();
}
