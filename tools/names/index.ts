// The dictionary that turns the names of the original into readable ones. tools/convert.ts prints the new names, tools/verify.ts puts the
// old ones back and compares the result with the bytecode, so a name can be wrong, but it can not change what the game does.
//
// A name belongs to what is on the left of the dot:
//   root   the main timeline: `_root.x`, and `$.x` in root.ts
//   game   the clip of the room: `$.x` in game.ts, and `_root.room.x`
//   sound  a clip that holds a sound, see `SOUNDS`; names that are not in this list come from `other`
//   other  everything else: things in the room, parts of the menus, doors
// Names of the saves (`so.data`) and of the player (`_x`, `Math.random`) are never changed.
//
// Two more parts are only printed, so they can not change anything either: the types (types.ts, annotate.ts) and the mistakes of the original
// (bugs.ts).
import type {Version} from "../versions.ts";
import {MAIN} from "../versions.ts";
import {functions} from "./functions.ts";
import {properties} from "./properties.ts";
import {enums, valuesOf} from "./values.ts";

export type Owner = "root" | "game" | "other" | "sound";
/** `fixed`: names that belong to the player, the browser or the saves. */
export type Receiver = Owner | "fixed";

export interface FunctionNames {
    name?: string;
    /** In the order of the original. */
    params?: string[];
    /** `loc2` and variables declared with `var`. */
    locals?: Record<string, string>;
    /** Printed as a comment above the function. */
    about?: string;
    /** Types of the parameters, how many of the last ones can be left out, and the type of the result, `void` without it. */
    types?: string[];
    optional?: number;
    returns?: string;
    /** Some calls pass more arguments than the function has, it does nothing with them. */
    extra?: boolean;
    /** Types of local variables, by their new names, where the compiler can not tell. */
    localTypes?: Record<string, string>;
    /** Parameters and local variables, by their original names, that hold a value of an enumeration. */
    values?: Record<string, string>;
    /** What is not true for an older version. */
    in?: Partial<Record<Version, {about?: string; returns?: string}>>;
}

let version: Version = MAIN;
/** From now on the dictionary is about this version. */
export const setVersion = (v: Version): void => {
    version = v;
};
/** An entry as it is for the current version. */
export const forVersion = (f: FunctionNames | undefined): FunctionNames | undefined => f?.in?.[version] ? {...f, ...f.in[version]} : f;

export const GAME = 6765;
export const ownerOf = (timeline: number): Owner => timeline === 0 ? "root" : timeline === GAME ? "game" : "other";

/**
 * Variables of the main timeline that hold a clip with a sound, and the list of all of them. `trg` holds other things there too, but none of
 * the names of `sound` are used with those.
 */
export const SOUNDS = new Set(["music", "nextMusic", "jingle", "flyBuzz", "lightningSound", "current"]), SOUND_LIST = "playingSounds";

/** Names put together from a string and a number, `$["r" + $.e]`. */
const FAMILY = /^(r|bq|de|n|s|h|hat|i|c)\d+( |$)/;

/** What the player calls or offers itself. */
const PLAYER = new Set([
    "onEnterFrame", "onMouseDown", "onMouseUp", "onAppChangeFocus", "onSoundComplete", "onLoad", "prototype", "constructor", "toString", "valueOf", "length",
    "push", "pop", "shift", "unshift", "splice", "slice", "concat", "join", "reverse", "sort", "sortOn", "indexOf", "charAt", "charCodeAt", "split", "substr",
    "substring", "toLowerCase", "toUpperCase", "gotoAndStop", "gotoAndPlay", "stop", "play", "nextFrame", "prevFrame", "attachMovie", "createEmptyMovieClip",
    "removeMovieClip", "swapDepths", "attachBitmap", "hitTest", "getBytesLoaded", "getBytesTotal", "clear", "filters", "blendMode", "cacheAsBitmap", "enabled",
    "draw", "fillRect", "getPixel", "getPixel32", "setPixel", "setPixel32", "copyPixels", "dispose", "applyFilter", "colorTransform", "translate", "scale", "rotate",
    "identity", "createBox", "matrix", "width", "height", "rectangle", "start", "attachSound", "loadSound", "setVolume", "getVolume", "setPan", "position", "duration",
    "data", "flush", "getLocal", "size", "x", "y", "tx", "ty", "rgb", "redMultiplier", "greenMultiplier", "blueMultiplier", "alphaMultiplier", "redOffset",
    "greenOffset", "blueOffset", "alphaOffset", "customItems", "hideBuiltInItems", "menu", "focus", "call", "apply",
]);

const own = (o: Record<string, string> | undefined, k: string): string | undefined => o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;

const byOwner: Record<Owner, Record<string, string>> = {root: {...properties.root}, game: {...properties.game}, other: {...properties.other}, sound: properties.sound};
for (const [key, f] of Object.entries(functions)) {
    const [clip, name] = key.split(".") as [string, string], owner = clip === "root" || clip === "game" ? clip : "other";
    if (!f.name) continue;
    const known = own(byOwner[owner], name);
    if (known && known !== f.name) throw new Error(`${key} has two names: ${known}, ${f.name}`);
    byOwner[owner][name] = f.name;
}
/** All owners whose names count, the first one that has one wins. */
const lookup: Record<Owner, Record<string, string>[]> = {
    root: [byOwner.root, properties.all], game: [byOwner.game, properties.all], other: [byOwner.other, properties.all],
    sound: [byOwner.sound, byOwner.other, properties.all],
};
export const newName = (owner: Owner, name: string): string => {
    for (const map of lookup[owner]) {
        const to = own(map, name);
        if (to !== undefined) return to;
    }
    return name;
};

export const isFixed = (name: string): boolean => name[0] === "_" || PLAYER.has(name);

const used: Record<Owner, Set<string>> = {root: new Set(), game: new Set(), other: new Set(), sound: new Set()};

/** New name of a property. */
export function rename(owner: Receiver, name: string): string {
    if (owner === "fixed" || isFixed(name)) return name;
    used[owner].add(name);
    return newName(owner, name);
}

export const functionNames = (timeline: number, name: string): FunctionNames | undefined => {
    const key = `${timeline === 0 ? "root" : timeline === GAME ? "game" : timeline}.${name}`;
    return Object.prototype.hasOwnProperty.call(functions, key) ? forVersion(functions[key]) : undefined;
};

/** Enumeration of the values of a property, for example Kind for the kind of a thing. */
export const enumOf = (owner: Receiver, name: string): string | undefined =>
    owner === "fixed" || owner === "sound" ? undefined : own(valuesOf[owner], name) ?? own(valuesOf.all, name);
/** Enumeration of an argument of a function of the game. */
export const enumOfArgument = (owner: Receiver, name: string, i: number): string | undefined =>
    owner === "fixed" ? undefined : valuesOf.arguments[`${owner}.${name}`]?.[i];

const memberByValue = new Map(Object.entries(enums).map(([e, {members}]) => [e, new Map(Object.entries(members).map(([n, v]) => [v, n]))]));
export const memberOf = (e: string, v: number): string | undefined => memberByValue.get(e)!.get(v);
export {enums, functions, properties};

/** Finds the reasons why the new names could behave differently. Called after everything has been renamed once. */
export function problems(names: Record<Owner, Set<string>> = used): string[] {
    const out: string[] = [];
    for (const [owner, map] of [...Object.entries(byOwner), ["all", properties.all]] as [string, Record<string, string>][]) for (const [from, to] of Object.entries(map)) {
        if (isFixed(from)) out.push(`${owner}.${from}: a name of the player`);
        if (FAMILY.test(from)) out.push(`${owner}.${from}: the game puts this name together from a string and a number`);
        if (!/^[a-z][A-Za-z0-9]*$/.test(to) || isFixed(to) || FAMILY.test(to)) out.push(`${owner}.${from}: ${to} can not be used`);
        const unused = owner === "all" ? !Object.values(names).some(s => s.has(from))
            : !names[owner as Owner].has(from) && !(owner === "other" && names.sound.has(from) && !own(byOwner.sound, from));
        if (unused) out.push(`${owner}.${from}: there is no such name`);
    }
    for (const owner of ["root", "game", "other", "sound"] as const) {
        const taken = new Map<string, string>();
        for (const n of names[owner]) {
            const to = newName(owner, n);
            if (taken.has(to)) out.push(`${owner}: ${n} and ${taken.get(to)} are both ${to}`);
            taken.set(to, n);
        }
    }
    for (const [e, {members}] of Object.entries(enums)) {
        if (new Set(Object.values(members)).size !== Object.keys(members).length) out.push(`${e}: two names for one value`);
        for (const n of Object.keys(members)) if (!/^[A-Z][A-Za-z0-9]*$/.test(n)) out.push(`${e}.${n} can not be used`);
    }
    return out;
}

/** The new names of clips and text variables that the player binds, by the owner of the clip they are in. */
export function boundNames(candidates: Iterable<string>): Record<"root" | "game" | "other", Record<string, string>> {
    const out: ReturnType<typeof boundNames> = {root: {}, game: {}, other: {}};
    for (const n of new Set([...candidates].sort())) for (const owner of ["root", "game", "other"] as const) {
        const to = isFixed(n) ? n : newName(owner, n);
        if (to !== n) out[owner][n] = to;
    }
    return out;
}
