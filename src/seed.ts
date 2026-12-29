// The seed of a run, with the setting `qualityOfLife`. The original has none: it takes every number from the generator of Flash and even skips
// some by the clock before it lays out a floor. Here the floors, and the rooms when Isaac sees them for the first time, get their numbers from
// the seed. Everything else, fights for example, stays as random as it was.
import {_root, scripts} from "./flash/display";
import type {Room, Thing} from "./game/types";
import {settings} from "./settings";

/** Without I, O, 0 and 1, which look alike. */
const SIGNS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", LENGTH = 8;

/** The seed of this run, empty if it has begun without the setting. */
let seed = "";
/** How many floors were laid out in this run. The number of the floor is not enough: Forget Me Now makes the same one again. */
let floors = 0;
/** What the address asks for, every run gets this one. */
let wanted = "";

const newSeed = (): string => Array.from({length: LENGTH}, () => SIGNS[Math.floor(Math.random() * SIGNS.length)]).join("");

/** Takes a seed as it is shown, with or without the space. Returns whether it is one. With nothing the next run gets a new one again. */
export function useSeed(text: string): boolean {
    const signs = text.toUpperCase().replace(/[^A-Z0-9]/g, ""), isSeed = signs.length === LENGTH && [...signs].every(s => SIGNS.includes(s));
    if (isSeed || !signs) wanted = signs;
    return isSeed;
}

/** Numbers from 0 to 1 that depend on the text only: FNV-1a makes a number of it, mulberry32 goes on from there. */
function numbersOf(text: string): () => number {
    let a = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) a = Math.imul(a ^ text.charCodeAt(i), 0x01000193);
    return () => {
        a = a + 0x6d2b79f5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
    };
}

/** Things with a higher kind than this are monsters. */
export const MONSTERS = 9;

/** Everything random in `run` comes from the seed and the text. */
function fromSeed(text: string, run: () => void): void {
    const {random} = Math;
    Math.random = numbersOf(`${seed} ${text}`);
    try {
        run();
    } finally {
        Math.random = random;
    }
}

/** The game is about to lay out a floor; then to begin a run. */
export const isFloor = (): boolean => !(_root.roomLayouts?.length > 1);
export const isRun = (): boolean => isFloor() && (_root.isNewRun || _root.activeItem === undefined);

/** The seed of the run that is about to begin is known already. */
let isChosen = false;

/** The seed of this run or, if one is about to begin, of that one. Asked before the script of the room. */
export function seedOfRun(): {seed: string; floors: number} {
    if (isRun() && !isChosen) {
        seed = settings.qualityOfLife ? wanted || newSeed() : "";
        floors = 0;
        isChosen = true;
    }
    return {seed, floors};
}

/** For a run that goes on. */
export function setSeed(ofRun: string, floorsBefore: number): void {
    [seed, floors] = [ofRun, floorsBefore];
    isChosen = isRun();
}

export function seedRuns(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            seedOfRun();
            isChosen = false;
            if (isFloor() && seed) {
                const {fadeScreen} = _root, floor = `floor ${++floors}`;
                // it comes right after the numbers that are skipped by the clock
                _root.fadeScreen = function (amount?: number) {
                    _root.fadeScreen = fadeScreen;
                    Math.random = numbersOf(`${seed} ${floor}`);
                    fadeScreen.call(_root, amount);
                };
                try {
                    fromSeed(floor, () => room[1]($));
                } finally {
                    _root.fadeScreen = fadeScreen;
                }
            // the first release tosses a coin here for what the shop sells
            } else if (seed && !_root.visitedRooms?.[_root.currentRoom]) fromSeed(`door ${floors} ${_root.currentRoom}`, () => room[1]($));
            else room[1]($);
            const {setUpRoom} = $;
            $.setUpRoom = function () {
                if (!seed || $.wasVisited) return setUpRoom.call($);
                // Each monster has its own numbers. For the second time the game asks for less of them before, and other champions would come.
                const {createThing} = $, room = `${floors} ${_root.currentRoom}`;
                let monsters = 0;
                $.createThing = function (...a) {
                    let thing!: Thing;
                    if (a[6] > MONSTERS) fromSeed(`monster ${room} ${monsters++}`, () => thing = createThing.apply($, a));
                    else thing = createThing.apply($, a);
                    return thing;
                };
                try {
                    fromSeed(`room ${room}`, () => setUpRoom.call($));
                } finally {
                    $.createThing = createThing;
                }
            };
        },
    });
}

let label: HTMLElement | undefined, shown = "";

/** Called before each picture: during a run the seed stands in the lower right corner of the page, above the frames per second. */
export function seedShown(): void {
    // without a room the old one fades with the picture
    if (settings.qualityOfLife && !_root.room) return;
    const text = settings.qualityOfLife ? seed : "";
    if (text === shown) return;
    shown = text;
    label ??= document.querySelector<HTMLElement>("#seed")!;
    label.textContent = text && `${text.slice(0, 4)} ${text.slice(4)}`;
}
