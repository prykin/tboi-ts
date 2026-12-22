// Shows Isaac one frame of the movie ahead of the rest. The game first moves everything with the speed of the frame before and reads
// the keys only then, so a key moves Isaac one frame later. The speed after the keys is already known: the next frame will add it to
// the position, unless something is in the way. Only the picture changes, the game does not notice.
import {_root, raised} from "./flash/display";
import type {Node} from "./flash/display";
import type {Mat} from "./flash/geom";

/** Where the walls of a room stop Isaac: left, top, right, bottom; the doors are in the middle of each wall. */
const WALLS = [70, 150, 570, 410], CENTER = [320, 280], DOOR = 26;

/** What the last frame has promised. */
let promised: {player: any; at: [number, number]} | undefined;
/** Direction in which something has stopped Isaac, for each axis. */
const blocked = [0, 0];
/**
 * The objects of the room: their matrix in the last frame and for how many frames of movement they have made the same steps as Isaac,
 * like the knife in his hand or the ray from his mouth. Two such steps in a row are no coincidence.
 */
let before = new Map<Node, {m: Mat; steps: number}>();

/** Position in the next frame. */
function next(x: number, v: number, axis: 0 | 1, other: number): number {
    if (v * blocked[axis] > 0) return x;
    const lo = WALLS[axis], hi = WALLS[axis + 2];
    if (x < lo || x > hi || Math.abs(other - CENTER[1 - axis]) < DOOR) return x + v;
    return Math.min(hi, Math.max(lo, x + v));
}

/** Isaac and his room in the last frame, to know where the picture has left him when the room changes. */
let last: {room: Node; isaac: Node} | undefined;
/** A walk to the next room: where Isaac was on the screen, how far the new room was away and how far he was from his place in it. */
let passage: {room: Node; at: [number, number]; away: [number, number]; gap: [number, number] | undefined} | undefined;

/**
 * The game takes Isaac away at one door and puts him to the opposite one while the rooms slide, he is missing for a frame and comes in
 * from the edge of the screen. In the picture he walks through the wall between the two doors as long as the rooms move, in front of the
 * picture of the old room that covers the new one.
 */
function pass(room: Node, isaac: Node): void {
    if (last && last.room !== room) {
        const [r, i] = [last.room.before?.m, last.isaac.before?.m], away: [number, number] = [room.m[4], room.m[5]];
        passage = r && i && Math.hypot(...away) > 300 * 20 ? {room, at: [r[4] + i[4], r[5] + i[5]], away, gap: undefined} : undefined;
    }
    last = {room, isaac};
    raised.node = raised.above = undefined;
    if (passage?.room !== room) return;
    const {at, away} = passage, m = isaac.m, left = Math.hypot(room.m[4], room.m[5]) / Math.hypot(...away);
    // in the first frame he has no place yet
    const placed = m[4] !== 0 || m[5] !== 0;
    if (placed) passage.gap ??= [at[0] - away[0] - m[4], at[1] - away[1] - m[5]];
    const gap = passage.gap;
    if (left === 0 || gap && Math.hypot(...gap) > 250 * 20) {
        passage = undefined;
        return;
    }
    raised.node = isaac;
    raised.above = _root.olda?.__;
    const to = isaac.lead ?? m;
    isaac.lead = gap ? [m[0], m[1], m[2], m[3], to[4] + gap[0] * left, to[5] + gap[1] * left] : [m[0], m[1], m[2], m[3], at[0] - away[0], at[1] - away[1]];
    isaac.from = isaac.before;
}

export function lead(): void {
    ahead();
    const isaac: Node | undefined = _root.a?.player?.__;
    if (isaac?.parent) pass(isaac.parent, isaac);
    else last = passage = raised.node = raised.above = undefined;
}

function ahead(): void {
    const room = _root.a, player = room?.player, node: Node | undefined = player?.__;
    if (!node?.parent || !room.unpause || !Number.isFinite(player.xbew + player.ybew)) {
        promised = undefined;
        before.clear();
        return;
    }
    const now: [number, number] = [player.xp, player.yp], v = [player.xbew, player.ybew];
    for (const i of [0, 1]) {
        const miss = promised?.player === player ? promised!.at[i] - now[i] : 0;
        blocked[i] = Math.abs(miss) > 0.25 ? Math.sign(miss) : 0;
    }
    promised = {player, at: [now[0] + v[0], now[1] + v[1]]};
    const dx = (next(now[0], v[0], 0, now[1]) - now[0]) * 20, dy = (next(now[1], v[1], 1, now[0]) - now[1]) * 20;
    const old = before.get(node)?.m ?? node.m, mx = node.m[4] - old[4], my = node.m[5] - old[5];
    // while Isaac turns round he hardly moves, and neither do the stones
    const moved = Math.hypot(mx, my) > 20, objects: typeof before = new Map();
    for (const n of node.parent.children) {
        const {m} = n, b = before.get(n);
        const same = b && Math.abs(m[4] - b.m[4] - mx) <= 1 && Math.abs(m[5] - b.m[5] - my) <= 1;
        const steps = same ? b.steps + (moved ? 1 : 0) : 0;
        objects.set(n, {m, steps});
        if ((n === node || steps > 1) && (dx || dy)) n.lead = [m[0], m[1], m[2], m[3], m[4] + dx, m[5] + dy];
    }
    before = objects;
}
