// What the checks of the repairs use to bring the running game into the state they need.
import type * as Display from "../../src/flash/display";
import type {Room, Thing} from "../../src/game/types";
import {Item} from "../../src/game/values";
import {settings} from "../../src/settings";
import type {Version} from "../../src/versions";
import {enter, level, script, step} from "../bot";

export const flash = () => (window as any).flash;
export const root = (): typeof Display._root => flash().display._root;
export const room = (): Room => root().room as Room;

/** Lets everything in the room vanish, apart from Isaac, who can not die. */
export function clear(): void {
    script(() => {
        for (const t of room().things) if (t !== room().player) t.isFinished = true;
    });
    step(3);
    root().playerHp = 1000;
    room().player.hp = room().player.maxHp;
}

export function create(kind: number, x: number, y: number, more: Partial<Thing> = {}): Thing {
    let thing!: Thing;
    script(() => {
        thing = room().createThing(x, y, 0, 0, 0, 0, kind);
        Object.assign(thing, more);
    });
    return thing;
}

/** Runs something with another function in the place of one of the room. */
export async function instead(name: string, by: (original: any, ...args: any[]) => any, run: () => unknown): Promise<void> {
    const owner = room() as any, original = owner[name];
    owner[name] = (...args: any[]) => by(original, ...args);
    try {
        await run();
    } finally {
        owner[name] = original;
    }
}

/** How often something is true in a number of attempts. */
export const count = (n: number, test: () => unknown) => {
    let hits = 0;
    script(() => {
        for (let i = 0; i < n; i++) if (test()) hits++;
    });
    return hits;
};

/** Keeps Isaac where he is while the monsters do something. */
export function wait(frames: number, x: number, y: number, each: () => void): void {
    for (let i = 0; i < frames; i++) {
        Object.assign(room().player, {positionX: x, positionY: y, velocityX: 0, velocityY: 0, hp: room().player.maxHp});
        step();
        each();
    }
}

/** The versions of a mistake that was never corrected, since the first release and since Wrath of the Lamb. */
export const ALWAYS: Version[] = ["original", "wotl", "eternal"], SINCE_WOTL: Version[] = ["wotl", "eternal"];

export interface Check {
    name: string;
    /** The versions that have the mistake, only the Eternal Edition without it. */
    in?: Version[];
    setting: keyof typeof settings;
    measure: () => unknown;
    original: (v: any) => boolean;
    repaired: (v: any) => boolean;
}

/** Runs something while `Math.random` gives always the same, or one number after the other and the last one for ever. */
export function rolled<T>(values: number | number[], run: () => T): T {
    const random = Math.random, list = [values].flat();
    Math.random = () => list.length > 1 ? list.shift()! : list[0];
    try {
        return run();
    } finally {
        Math.random = random;
    }
}

/** The sounds that something plays. */
export function heard(run: () => void): string[] {
    const r = root() as any, playSound = r.playSound, names: string[] = [];
    r.playSound = (name: string) => {
        names.push(name);
        return {};
    };
    try {
        run();
    } finally {
        r.playSound = playSound;
    }
    return names;
}

/** Runs something in a script of the room and gives its result. */
export function inScript<T>(run: (r: Room) => T): T {
    let result!: T;
    script(() => result = run(room()));
    return result;
}

/** Isaac has these trinkets for a while. */
export const withTrinkets = (list: number[], run: () => void): Promise<void> => instead("hasTrinket", (_, t) => list.includes(t), run);

/** What a part of the script does with one thing. */
export function act(thing: Thing, run: () => void): void {
    room().current = thing;
    run();
}

/** An ordinary room and another one beside it. */
export function beside(): [number, number] {
    const {roomLayouts: rooms, bossRoom, firstBossRoom, treasureRoom, shopRoom, currentRoom} = root(), taken = [bossRoom, firstBossRoom, treasureRoom, shopRoom, currentRoom];
    const isFree = (cell: number) => rooms[cell] > 0 && !taken.includes(cell);
    for (let cell = 1; cell < 100; cell++) if (isFree(cell)) for (const next of [cell + 1, cell - 1, cell + 10, cell - 10]) if (isFree(next)) return [cell, next];
    throw new Error("no rooms side by side");
}

/** Looks from the challenge room at the door to one of the hidden rooms with X-Ray Vision. */
export async function secretDoor(hidden: "secretRoom" | "superSecretRoom"): Promise<string> {
    await level(2);
    const [cell, next] = beside();
    root().challengeRoom = cell;
    root()[hidden] = next;
    root().itemCounts[Item.XrayVision] = 1;
    enter(cell);
    const door = Object.values(room().doors).find(d => d.targetRoom === next);
    root().itemCounts[Item.XrayVision] = 0;
    return !door ? "no door" : door._currentframe === 17 ? "open" : "closed";
}
