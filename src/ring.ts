// A ring beside Isaac that fills while he charges a shot, with `qualityOfLife`, like the charge bars of Repentance: for Chocolate Milk, Brimstone and
// Mom's Knife. The original only shows Brimstone in his face, and with the other two nobody sees how much is still missing.
import {drawing} from "./drawings";
import {_root, createNode, doorway, scripts} from "./flash/display";
import type {ClipNode, Node} from "./flash/display";
import type {Cx} from "./flash/geom";
import {assets, IDENTITY} from "./flash/library";
import {Item} from "./game/values";
import type {Room} from "./game/types";
import {settings} from "./settings";

/** Its number among the clips, behind those of pages.ts and resume.ts, and its place in the room: in front of everything. */
const RING = 100020, DEPTH = 2000000;
/** How many parts it has, see drawings/ring-part.svg. */
const PARTS = 32;
/** Where it is seen from the feet of Isaac, in pixels: beside the upper half of his head. */
const BESIDE = 29, ABOVE = 45;
/** Frames until it is there, so that it does not flicker with each short shot, and until it has come and gone. */
const WAIT = 3, COMES = 3, GOES = 5;

/** Frames that a shot takes from the first damage to the most, in getTearDamage(), in the script of the head and in fireLaser(). */
const MILK = 40, BRIMSTONE = 36, BOTH = 60;
/** The picture of the head from which on Brimstone comes, and a ring that is not quite full. */
const READY = 4.7, NEARLY = 0.99;
/** With less than this the knife stays in the hand, and nothing makes it faster than that. */
const KNIFE = 0.35, FASTEST = 20;

const white = (x: number, alpha: number): Cx => [x, x, x, alpha, 0, 0, 0, 0];
/** A full ring blinks between white and this. */
const FULL: Cx = [1, 0.78, 0.2, 1, 0, 0, 0, 0], BLINK = 6;

/** How much of the shot is ready, 0 to 1; undefined while nothing is charged. */
export function charged($: Room): number | undefined {
    const {itemCounts, chargeStartFrame, roomFrame} = $;
    if (_root.heldThrowable || !itemCounts) return undefined;
    if (itemCounts[Item.MomsKnife]) {
        // the speed with which it leaves the hand: from the range, and from what is charged, which loses a little before that
        const most = (FASTEST / Math.max(10, (_root.tearRange || 0) * 0.51) - 0.3) / 0.2 / 0.98;
        return _root.knifeCharge > KNIFE ? Math.min(1, _root.knifeCharge / most) : undefined;
    }
    const isMilk = !!itemCounts[Item.ChocolateMilk], isBrimstone = !!itemCounts[Item.Brimstone];
    if (chargeStartFrame === undefined || !isMilk && !isBrimstone) return undefined;
    // a key that is let go now shoots with the next frame
    const share = Math.max(0, Math.min(1, (roomFrame + 1 - chargeStartFrame) / (isBrimstone ? isMilk ? BOTH : BRIMSTONE : MILK)));
    // Brimstone alone does not come at all before the head is ready, in the later releases that is one frame behind
    return isBrimstone && !isMilk && !($.chargeFrame > READY) ? Math.min(share, NEARLY) : share;
}

let ring: ClipNode | undefined, parts: Node[] = [];
/** Frames for which something was charged, how much it was at last, and how much of the ring can be seen. */
let frames = 0, share = 0, seen = 0;

function make(room: ClipNode): ClipNode {
    const n = createNode(RING) as ClipNode, empty = createNode(drawing("ring"))!;
    n.add(empty, 0, "");
    parts = Array.from({length: PARTS}, (_, i) => {
        const part = createNode(drawing("ring-part"))!, a = i / PARTS * 2 * Math.PI;
        part.m = [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
        n.add(part, i + 1, "");
        return part;
    });
    room.add(n, DEPTH, "");
    return n;
}

/** Has to come after lead(), which knows where Isaac is in the next picture. */
export function ringTicked(): void {
    const $ = _root.room, isaac: Node | undefined = $?.player?.__, room = isaac?.parent as ClipNode | undefined;
    if (ring && ring.parent !== room) {
        ring.parent?.remove(ring);
        ring = undefined;
        seen = 0;
    }
    if (!room || !$.isRunning) return;
    // while he walks from one room to the next only a copy of him is seen, see lead.ts
    const isSeen = settings.qualityOfLife && isaac!.visible && !doorway.copy, now = isSeen ? charged($) : undefined;
    if (now === undefined) frames = 0;
    else {
        frames++;
        share = now;
    }
    seen = now !== undefined && frames > WAIT ? Math.min(1, seen + 1 / COMES) : Math.max(0, seen - 1 / GOES);
    if (!isSeen) seen = 0;
    if (!seen && !ring) return;
    ring ??= make(room);
    ring.visible = seen > 0;
    ring.cx = white(1, seen);
    // it is as large as ever when he is, but not on his face
    const {m, lead} = isaac!, size = Math.abs(m[0]);
    const at = (of: typeof m): typeof m => [1, 0, 0, 1, of[4] + BESIDE * size * 20, of[5] - ABOVE * size * 20];
    ring.m = at(m);
    ring.lead = lead && at(lead);
    const isFull = share >= 1 && frames > 0, blinks = isFull && Math.floor(frames / BLINK) % 2 === 0;
    parts.forEach((part, i) => {
        const x = Math.max(0, Math.min(1, share * PARTS - i));
        part.visible = x > 0;
        part.cx = blinks ? FULL : white(1, x);
    });
}

/** The picture of the old room, which goes away while the new one comes, is taken without it, as without Isaac. */
export function addRing(): void {
    assets.library.chars[RING] = {t: "sprite", n: 1, f: [[]]};
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {hidePlayerThings} = $;
            $.hidePlayerThings = () => {
                hidePlayerThings.call($);
                if (ring) ring.visible = false;
            };
        },
    });
}
