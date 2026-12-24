// Semantics of ActionScript 2 (SWF 8) that differ from JavaScript.
import {MovieClip} from "./movieclip";

const sink: any = new Proxy({}, {set: () => true, get: () => undefined});

/** Target of an assignment: writes to undefined and to primitive values are ignored. */
export function safe<T>(o: T): NonNullable<T> {
    return typeof o === "object" && o !== null || typeof o === "function" ? o as NonNullable<T> : sink;
}

/** `==` between dynamic values: NaN equals NaN and clips are compared by path. */
export function eq(a: any, b: any): boolean {
    if (a == b) return true; // eslint-disable-line eqeqeq
    if (a !== a && b !== b) return true;
    return a instanceof MovieClip && b instanceof MovieClip && a.toString() === b.toString();
}

/** The operator `or` of the older compiler: both sides are evaluated in any case, so a function on the right is always called. */
export function either(a: any, b: any): boolean {
    return !!a || !!b;
}

/** `and`, in the same way. */
export function both(a: any, b: any): boolean {
    return !!a && !!b;
}

/** `for..in` goes from the most recently added key to the oldest one. */
export function keys(o: any): string[] {
    return typeof o === "object" && o !== null || typeof o === "function" ? Object.keys(o).reverse() : [];
}

export function random(n: any): number {
    const m = int(n);
    return m > 0 ? Math.floor(Math.random() * m) : 0;
}

export function int(n: any): number {
    return toNumber(n) | 0;
}

export function toNumber(v: any): number {
    if (typeof v === "number") return v;
    if (v === undefined || v === null || v === "") return NaN;
    return Number(v);
}

export const num = toNumber;

/** Number formatting with 15 significant digits. */
export function toText(v: any): string {
    if (typeof v !== "number") return String(v);
    if (!Number.isFinite(v) || Number.isInteger(v)) return String(v);
    return String(Number(v.toPrecision(15)));
}

const start = performance.now();

/** Replaceable, so that tests can run faster than real time. */
export const clock = {now: (): number => performance.now() - start};

export function getTimer(): number {
    return Math.floor(clock.now());
}

/** True when the clip of the running script has left the stage: AVM1 stops the script in this case. */
export function gone(clip: any): boolean {
    return clip.__.removed;
}
