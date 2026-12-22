// Shows Isaac one frame of the movie ahead of the rest. The game first moves everything with the speed of the frame before and reads
// the keys only then, so a key moves Isaac one frame later. The speed after the keys is already known: the next frame will add it to
// the position, unless something is in the way. Only the picture changes, the game does not notice.
import {_root} from "./flash/display";
import type {Node} from "./flash/display";
import type {Mat} from "./flash/geom";

/** Where the walls of a room stop Isaac: left, top, right, bottom; the doors are in the middle of each wall. */
const WALLS = [70, 150, 570, 410], CENTER = [320, 280], DOOR = 26;

/** What the last frame has promised. */
let promised: {player: any; at: [number, number]} | undefined;
/** Direction in which something has stopped Isaac, for each axis. */
const blocked = [0, 0];
/** Matrices of the objects of the room in the last frame. */
let before = new Map<Node, Mat>();

/** Position in the next frame. */
function next(x: number, v: number, axis: 0 | 1, other: number): number {
    if (v * blocked[axis] > 0) return x;
    const lo = WALLS[axis], hi = WALLS[axis + 2];
    if (x < lo || x > hi || Math.abs(other - CENTER[1 - axis]) < DOOR) return x + v;
    return Math.min(hi, Math.max(lo, x + v));
}

export function lead(): void {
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
    const old = before.get(node), mx = old ? node.m[4] - old[4] : 0, my = old ? node.m[5] - old[5] : 0;
    const objects = new Map<Node, Mat>();
    for (const n of node.parent.children) {
        const m = n.m, b = before.get(n);
        objects.set(n, m);
        // what has moved exactly like Isaac belongs to him
        const own = n === node || b && (mx || my) && Math.abs(m[4] - b[4] - mx) <= 1 && Math.abs(m[5] - b[5] - my) <= 1;
        if (own && (dx || dy)) n.lead = [m[0], m[1], m[2], m[3], m[4] + dx, m[5] + dy];
    }
    before = objects;
}
