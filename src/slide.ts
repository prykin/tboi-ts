// The way from one page of the main menu to another. The game goes a fifth of the rest 30 times per second: it starts with a leap of a
// hundred pixels and moves in steps. The picture glides there instead in about the same time, like on a spring that does not swing over,
// and its place is calculated for the time of each picture. The scripts see the page where the game has it.
import {_root} from "./flash/display";
import type {Node} from "./flash/display";

/** Stiffness of the spring, per second: a twentieth of the way is left after 0.45 seconds, as in the game. */
const SPRING = 10.5;
/** After a hitch the page goes on from where it was instead of leaping, like the frames of the movie. */
const LONGEST = 1 / 15;

let page: Node | undefined, last = 0;
/** Place, in twips, and speed, in twips per second. */
let at: [number, number] = [0, 0], speed: [number, number] = [0, 0];

/** Called in front of every picture with its time in milliseconds. */
export function slide(now: number): void {
    const clip = _root._currentframe === 5 ? _root.mainMenu?.menuPages : undefined, node: Node | undefined = clip?.__, dt = Math.min(LONGEST, Math.max(0, now - last) / 1000);
    last = now;
    if (page !== node) {
        page = node;
        if (node) [at, speed] = [[node.m[4], node.m[5]], [0, 0]];
    }
    // the place where the page comes to rest is known after its first frame
    if (!clip || !node || clip.tmp1 === undefined) return;
    for (const i of [0, 1] as const) {
        const goal = (i ? clip.tmp2 : clip.tmp1) * 20, way = at[i] - goal, pull = speed[i] + SPRING * way, rest = Math.exp(-SPRING * dt);
        at[i] = goal + (way + pull * dt) * rest;
        speed[i] = (speed[i] - SPRING * pull * dt) * rest;
        if (Math.abs(at[i] - goal) < 1 && Math.abs(speed[i]) < 20) [at[i], speed[i]] = [goal, 0];
    }
    const {m} = node;
    node.glide = [m[0], m[1], m[2], m[3], at[0], at[1]];
}
