// Shows Isaac one frame of the movie ahead of the rest. The game first moves everything with the speed of the frame before and reads
// the keys only then, so a key moves Isaac one frame later. The speed after the keys is already known: the next frame will add it to
// the position, unless something is in the way. Only the picture changes, the game does not notice. The older versions move after the keys,
// there only the way through the doors is left.
import {_root, copyOf, doorway, playCopy} from "./flash/display";
import type {Node} from "./flash/display";
import type {Box, Mat} from "./flash/geom";
import type {Thing} from "./game/types";

/** Where the walls of a room stop Isaac: left, top, right, bottom; the doors are in the middle of each wall. */
const WALLS = [70, 150, 570, 410], CENTER = [320, 280], DOOR = 26;

/** What the last frame has promised. */
let promised: {player: Thing; at: [number, number]} | undefined;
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

/** Where the lintels of the doors begin, and more than the size of a room for the sides without one: left, top, right, bottom. */
const LINTEL = [30, 107, 610, 450], FAR = [-400, -400, 1040, 880];
/** Frames until the game lets Isaac walk in the new room. */
const WAIT = 21;

/** Isaac and his room in the last frame, and how he looked in a door. */
let last: {room: Node; isaac: Node; copy: Node | undefined} | undefined;
/**
 * A walk to the next room. All places are in twips of the new room, a place in the old one is `shift` less. `side` is the wall of the new
 * room with the door.
 */
let passage: {room: Node; copy: Node; start: [number, number]; at: [number, number]; shift: [number, number]; side: number; frame: number} | undefined;

/** The part of a room in front of the lintel of one door, in twips. */
const front = (side: number): Box => FAR.map((v, i) => (i === side ? LINTEL[i] : v) * 20) as Box;

/** The door Isaac stands in. */
function door(m: Mat): number {
    const p = [m[4] / 20, m[5] / 20];
    for (const i of [0, 1] as const) if (Math.abs(p[1 - i] - CENTER[1 - i]) < DOOR + 10) {
        if (p[i] < WALLS[i] - 1) return i;
        if (p[i] > WALLS[i + 2] + 1) return i + 2;
    }
    return -1;
}

/**
 * The game takes Isaac away at one door, puts him to the opposite one and lets him stand there for two thirds of a second, while the rooms
 * slide. In the picture he walks through the wall between the two doors in that time: under the lintel of the old one, and out from under
 * the lintel of the new one.
 */
function pass(room: Node, isaac: Node): void {
    const m = isaac.lead ?? isaac.m, frame: number = _root.room.roomFrame;
    if (last && last.room !== room) {
        const from = last.isaac.before?.m, x = Math.sign(Math.round(room.m[4] / 6000)), y = Math.sign(Math.round(room.m[5] / 6000));
        passage = undefined;
        if (from && last.copy && Math.abs(x) + Math.abs(y) === 1) {
            // the picture of the old room is 40 pixels closer than the new room above or below
            const shift: [number, number] = [-x * 640 * 20, -y * 400 * 20], start: [number, number] = [from[4] + shift[0], from[5] + shift[1]];
            passage = {room, copy: last.copy, start, at: start, shift, side: x ? 1 - x : 2 - y, frame: -1};
        }
    }
    const side = passage?.room === room ? -1 : door(m);
    last = {room, isaac, copy: side >= 0 ? copyOf(isaac) : undefined};
    doorway.copy = doorway.room = undefined;
    doorway.isaac = side >= 0 ? isaac : undefined;
    doorway.area = side >= 0 ? front(side) : undefined;
    if (passage?.room !== room) return;
    if (frame >= WAIT || !isaac.visible) {
        passage = undefined;
        // he goes on from where the walk has ended
        return pass(room, isaac);
    }
    const {copy, start, shift, at} = passage, axis = shift[0] ? 0 : 1, lintel = LINTEL[passage.side] * 20;
    // the game puts him to his place at the end of the first frame and pushes him out of the lower wall in the last one
    const to = [_root.playerStartX * 20, Math.min(_root.playerEntryY, WALLS[3] + 2) * 20], q = (frame + 1) / WAIT;
    const place: [number, number] = q < 1 ? [start[0] + (to[0] - start[0]) * q, start[1] + (to[1] - start[1]) * q] : [m[4], m[5]];
    // his feet are at his place, so he is hidden between the lintels a little further down than in the middle
    const gate = (lintel + LINTEL[(passage.side + 2) % 4] * 20 + shift[axis]) / 2 + (axis ? 400 : 0), old = (place[axis] > gate) === (start[axis] > gate);
    if (old && !_root.oldRoomClip?._visible) {
        // the rooms have changed without sliding
        passage = undefined;
        return pass(room, isaac);
    }
    const back = old ? shift : [0, 0], put = (p: [number, number]): Mat => [copy.m[0], copy.m[1], copy.m[2], copy.m[3], p[0] - back[0], p[1] - back[1]];
    if (frame !== passage.frame) playCopy(copy);
    copy.from = {m: put(at), cx: copy.cx, scripted: false};
    copy.m = put(place);
    passage.at = place;
    passage.frame = frame;
    doorway.isaac = isaac;
    doorway.copy = copy;
    doorway.room = old ? _root.oldRoomClip?.__ : room;
    doorway.area = front(old ? (passage.side + 2) % 4 : passage.side);
}

export function lead(isBehind: boolean): void {
    if (isBehind) ahead();
    const isaac: Node | undefined = _root.room?.player?.__;
    if (isaac?.parent) pass(isaac.parent, isaac);
    else last = passage = doorway.isaac = doorway.copy = undefined;
}

function ahead(): void {
    const room = _root.room, player = room?.player, node: Node | undefined = player?.__;
    if (!node?.parent || !room.isRunning || !Number.isFinite(player.velocityX + player.velocityY)) {
        promised = undefined;
        before.clear();
        return;
    }
    const now: [number, number] = [player.positionX, player.positionY], v = [player.velocityX, player.velocityY];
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
