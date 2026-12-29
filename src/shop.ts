// The shop, with the setting `qualityOfLife`: on the first floor it is open without a key, and its door is copper with a cent above, as in
// Repentance. The original gives a frame of their own to the treasure room, the arcade and others, but the shop has the door of any room with a
// keyhole in it.
import {drawing} from "./drawings";
import {_root, scripts} from "./flash/display";
import type {ClipNode} from "./flash/display";
import type {Cx} from "./flash/geom";
import {assets} from "./flash/library";
import type {SpriteDef} from "./flash/library";
import type {Room} from "./game/types";
import {settings} from "./settings";

/** The clip of all doors, and those in it: a door that opens, that closes, that was blown open, that a key opens, and a locked one. */
const DOOR = 6550, STATES = [6471, 6472, 6477, 6481, 6482];
/** The numbers of these states for the shop begin here, behind the one of ring.ts. */
const FIRST = 100030;
/** The frame of an ordinary door. */
const FRAME = 6470;
/** What is behind it, its leaves and the keyhole, with less red than the original has; the keyhole is darker, or it would hardly be seen. */
const WOOD: Cx = [1.13, 1.01, 0.75, 1, 0, 0, 0, 0], HOLE: Cx = [0.75, 0.68, 0.5, 1, 0, 0, 0, 0];
const COLOURS: Record<number, Cx> = {3378: WOOD, 3380: WOOD, 6479: HOLE};
/** The frame of the clip with an ordinary door that is closed. The one of the shop, 9, has a keyhole. */
const CLOSED = 4;

/** The same clip with another frame and other colours, all movements stay as they are. */
function painted(id: number): SpriteDef {
    const {snapshots, ...def} = assets.library.chars[id] as SpriteDef;
    return {...def, f: def.f.map(changes => changes.map(c => {
        if (c.k || c.c === undefined) return c;
        if (c.c === FRAME) return {...c, c: drawing("shop-door")};
        if (COLOURS[c.c]) return {...c, x: COLOURS[c.c]};
        return STATES.includes(c.c) ? {...c, c: FIRST + STATES.indexOf(c.c)} : c;
    }))};
}

/**
 * The shop of the first floor needs no key, like the treasure room there: the original always locks it. Basement XL is the first floor too. The
 * game asks for the same variable after a door was unlocked, so no key is taken either. As long as a fight keeps the door closed it is one without
 * a keyhole: the game has such a picture for the treasure room, but it never asks whether the shop is locked before it draws the door.
 */
const isOpen = (): boolean => settings.qualityOfLife && (_root.floorNumber === 1 || _root.floorNumber === 2 && _root.isDoubleFloor);

export function shopHasOwnDoor(): void {
    for (const [i, id] of STATES.entries()) {
        assets.library.chars[FIRST + i] = painted(id);
        scripts.clips.set(FIRST + i, scripts.clips.get(id)!);
    }
    const door = painted(DOOR), room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            if (isOpen()) _root.shopUnlocked = true;
            const {setUpRoom} = $;
            $.setUpRoom = function () {
                setUpRoom.call($);
                if (!settings.qualityOfLife) return;
                for (const d of Object.values($.doors)) {
                    // the way out has it too, as in the treasure room, but not the wall of a secret room
                    if (!d.shop && !(_root.currentRoom === _root.shopRoom && d._currentframe === CLOSED)) continue;
                    const frame = d.shop && isOpen() ? CLOSED : d._currentframe;
                    (d.__ as ClipNode).def = door;
                    // a clip that is at a frame already does not build it anew
                    d.gotoAndStop(1);
                    d.gotoAndStop(frame);
                }
            };
        },
    });
}
