// The charge of the active item: with `qualityOfLife` the bar has as many parts as the item needs rooms, so that each fight fills one of them. The
// original always has six: Bob's Rotten Head, which needs three rooms, gets two with each fight.
import {drawing} from "./drawings";
import {_root, createNode, scripts} from "./flash/display";
import type {Cx} from "./flash/geom";
import type {Room} from "./game/types";
import {settings} from "./settings";

/** The bar of the game: how many parts it has, the clip of a part, and the one of all six when they flash. */
const SIX = 6, PART = 785, FLASH = 793;
/** Its place in twips, and the space between two parts. */
const LEFT = 616, TOP = -689, BOTTOM = 673, SPACE = 40;
/** Frames of the clip around it: from the first one to FULL the bar fills up, in the last one it flashes. */
const FULL = 7, FLASHES = 16;
/** Where the new parts are among those of the clip: in front of everything that the game has there. */
const DEPTH = 10;

const grey = (x: number): Cx => [0, 0, 0, 1, x, x, x, 0];
const EMPTY = grey(0), CHARGED = grey(102), BRIGHT = grey(153);

function divide(rooms: number): void {
    const {item} = _root.hud, bar = item.__, own = bar.children.filter(n => n.depth >= DEPTH);
    const parts = settings.qualityOfLife && rooms > 0 && rooms < SIX ? rooms : 0;
    for (const n of bar.children) if (n.id === PART || n.id === FLASH) n.visible = !parts;
    const id = parts ? drawing(`charge-${parts}`) : 0;
    if (own.length !== parts || own.some(n => n.id !== id)) {
        for (const n of own) bar.remove(n);
        own.length = 0;
        const high = (BOTTOM - TOP - SPACE * (parts - 1)) / parts;
        for (let i = 0; i < parts; i++) {
            const n = createNode(id)!;
            bar.add(n, DEPTH + i, "");
            n.m = [1, 0, 0, 1, LEFT, BOTTOM - high * (i + 1) - SPACE * i];
            own.push(n);
        }
    }
    // a full bar fills up frame by frame after the item was taken; a little more than nothing is missing in three thirds
    const frame = item._currentframe, full = _root.itemCharge < 1 ? _root.itemCharge : Math.min(1, (frame - 1) / (FULL - 1));
    own.forEach((n, i) => n.cx = frame === FLASHES ? BRIGHT : i < Math.floor(full * parts + 1e-6) ? CHARGED : EMPTY);
}

export function chargeByRooms(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {onEnterFrame} = $;
            $.onEnterFrame = function () {
                onEnterFrame!.call($);
                if (_root.hud?.item) divide($.roomsToCharge?.[_root.activeItem]);
            };
        },
    });
}
