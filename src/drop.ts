// With `qualityOfLife` Isaac throws away what he has in his pockets: Ctrl or the right trigger, held for a while. The original only swaps a
// trinket, a card or a pill for another one.
import {_root, scripts} from "./flash/display";
import {keyCode} from "./flash/player";
import {Key, setKey} from "./flash/system";
import type {Room, Thing} from "./game/types";
import {Kind, Trinket} from "./game/values";
import {ARROWS, WASD, ZQSD} from "./keyboard";
import {settings} from "./settings";

/** Ctrl, the gamepad holds it with the right trigger. In the older versions it places a bomb, `bombOnlyOnE()` ends that. */
export const DROP = 17;
/** For so many frames, two and a half seconds. */
const HOLD = 75;
/** The scripts may not see the key, but this file does. */
const {isDown} = Key;

/** A card or a pill in the list of pickups, and the state in which the original puts down what Isaac has swapped. */
const POCKET = 7, PUT_DOWN = 3;
/** The label beside the pill goes away, as when Isaac uses it. */
const USED = 3;
/** Cards begin with this number, pills have smaller ones. From the first to the last trinket. */
const CARDS = 7, isTrinket = (n: number): boolean => n > 28 && n < 69;
/** Isaac stands, walks or shoots. */
const FREE = 3;
/** The game does not let him use a pill earlier either. */
const FIRST_FRAME = 30;

/** The inside of the walls. */
const LEFT = 80, RIGHT = 560, TOP = 160, BOTTOM = 400;
/** Less than 1 is a tile to walk on, less than 0.2 an empty one, without a web, spikes or something that has just been put there. */
const WALL = 1, TAKEN = 0.2;

/** The animation of a pickup that comes: from this frame on it is in the air, and after so many more it hits the floor. */
const IN_THE_AIR = 16, FLIGHT = 10;
interface Flight { thing: Thing; from: number[]; to: number[]; frame: number }

/** The empty places that Isaac can walk to, the nearest first. */
function placesAround($: Room): number[][] {
    const {gridColumns: columns, tileSize: size, tileValues, player} = $;
    const doors = new Set(Object.values($.doors).map(d => d.doorCell)), first = $.getTileAt(player.positionX, player.positionY, true);
    const at = (tile: number) => [tile % columns * size, Math.floor(tile / columns) * size], seen = new Set([first]), found: number[][] = [];
    for (const tile of seen) {
        const [x, y] = at(tile);
        if (tile !== first && !(tileValues[tile] >= TAKEN)) found.push([x, y]);
        for (const next of [tile - 1, tile + 1, tile + columns, tile - columns]) {
            const [a, b] = at(next);
            if (a >= LEFT && a <= RIGHT && b >= TOP && b <= BOTTOM && !doors.has(next) && !(tileValues[next] >= WALL)) seen.add(next);
        }
    }
    return found;
}

/** Tiles between two things and between them and Isaac, who should not take them again with his next step: at best, and if there is less room. */
const DISTANCES = [[1.9, 1.9], [1.9, 1], [1, 1]];

/** A place of its own for each thing, away from what lies there already: something could be taken together with it, or a trapdoor. */
function choosePlaces($: Room, count: number): number[][] {
    const {things, player, tileSize: size} = $, around = placesAround($), him = [[player.positionX, player.positionY]];
    const lying = things.filter(t => t?.kind === Kind.Pickup).map(t => [t.positionX, t.positionY]);
    const isFar = ([x, y]: number[], from: number[][], distance: number) => from.every(([a, b]) => Math.hypot(x - a, y - b) >= distance);
    for (const [apart, away] of DISTANCES) {
        const chosen: number[][] = [];
        for (const p of around) {
            if (chosen.length < count && isFar(p, him, away * size) && isFar(p, [...chosen, ...lying], apart * size)) chosen.push(p);
        }
        if (chosen.length === count) return chosen;
    }
    // hardly any room to walk, he flies or is walled in: the original has a way to find a free tile anywhere
    const chosen: number[][] = [];
    for (let i = 0; i < 100 && chosen.length < count; i++) {
        $.findFreeSpot(player.positionX, player.positionY, size);
        const p = [$.vectorX, $.vectorY];
        if (i > 90 || isFar(p, chosen, size)) chosen.push(p);
    }
    return chosen;
}

/** Empties the pockets. The Tick can not be taken off, that is what it is for. */
function emptyPockets($: Room): Flight[] {
    const things: number[] = [];
    for (const pocket of ["trinket", "secondTrinket", "heldPillOrCard"] as const) {
        const n = _root[pocket];
        if (!(n! > 0) || pocket !== "heldPillOrCard" && n === Trinket.Tick) continue;
        things.push(n!);
        _root[pocket] = undefined;
        if (pocket === "heldPillOrCard") _root.hud.pillLabel.gotoAndStop(USED);
    }
    if (!things.length) return [];
    for (const isCard of new Set(things.map(n => n >= CARDS && !isTrinket(n)))) {
        if (isCard) _root.playSound("Book Page Turn 12.wav", 100);
        else _root.playSound(`shellgame${Math.floor(Math.random() * 2)}.wav`);
    }
    const {positionX: x, positionY: y} = $.player;
    return choosePlaces($, things.length).map((to, i) => {
        const thing = $.createThing(x, y, 0, 0, 0, 0, Kind.CardPickup);
        thing.sprite.gotoAndStop(POCKET);
        thing.subtype = things[i];
        thing.sprite.sprite.gotoAndStop(PUT_DOWN);
        thing.sprite.sprite.sprite.gotoAndPlay(IN_THE_AIR);
        return {thing, from: [x, y], to, frame: 0};
    });
}

/** Moves what is in the air, Isaac can not catch it. */
function fly($: Room, flights: Flight[]): Flight[] {
    return flights.filter(f => {
        const {thing, from, to} = f, way = ++f.frame / FLIGHT;
        thing.positionX = from[0] + (to[0] - from[0]) * way;
        thing.positionY = from[1] + (to[1] - from[1]) * way;
        thing.velocityX = thing.velocityY = 0;
        thing.frame = $.roomFrame + 10;
        return f.frame < FLIGHT;
    });
}

export function dropPockets(): void {
    if (!settings.qualityOfLife) return;
    // with Ctrl the page leaves the keys to the browser, but Isaac should not stand still meanwhile
    window.addEventListener("keydown", e => {
        const code = keyCode(e);
        if (!e.ctrlKey || e.metaKey || e.altKey || !_root.room?.isRunning) return;
        if (![...ARROWS, ...(_root.saveFile?.data?.frog ? ZQSD : WASD)].includes(code)) return;
        e.preventDefault();
        setKey(code, true);
    });
    const room = scripts.clips.get(6765)!;
    let held = 0;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {onEnterFrame} = $;
            let flights: Flight[] = [];
            // before the game does its work, so that it draws the right picture in the same frame
            const look = () => {
                flights = fly($, flights);
                held = isDown(DROP) ? held + 1 : 0;
                if (held < HOLD || $.roomFrame <= FIRST_FRAME || !($.player.sprite._currentframe < FREE)) return;
                flights = [...flights, ...emptyPockets($)];
                // not again before the key was released
                held = -Infinity;
            };
            $.onEnterFrame = function () {
                if ($.isRunning && $.player) look();
                onEnterFrame!.call($);
            };
        },
    });
}
