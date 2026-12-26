// What Isaac can do, in numbers beside the game: speed, tears per second, damage, range and luck, and how likely the door to the devil or the
// angel is. With `qualityOfLife` only, the original shows no more than a few bars in the pause.
import {_root} from "./flash/display";
import {assets, isThere, unpack} from "./flash/library";
import type {Room, Thing} from "./game/types";
import {ActiveItem, Item, Kind} from "./game/values";
import {settings} from "./settings";

/** A drawing of the menu or the pause, or the `part` of it between left, top, right and bottom, in twips. */
interface Icon { shape: number; part?: [number, number, number, number] }

/** The sheet of the pause has several of them. */
const SHEET = 816;
const ICONS = {
    speed: {shape: 819},
    rate: {shape: SHEET, part: [2750, 1260, 3480, 1770]},
    damage: {shape: 817},
    range: {shape: SHEET, part: [6300, 1280, 6900, 1760]},
    // the rabbit's foot from the list of what was collected
    luck: {shape: 897},
    // the pentagram beside the list, and the halo from it
    devil: {shape: SHEET, part: [1060, 1900, 1760, 2540]},
    angel: {shape: 952},
} satisfies Record<string, Icon>;
type Stat = keyof typeof ICONS;
export type Stats = Record<Exclude<Stat, "angel">, number> & {angel?: number};

/** The icon in the colour of the text. */
function draw({shape, part: [left, top, right, bottom] = [-Infinity, -Infinity, Infinity, Infinity]}: Icon): string {
    const mesh = assets.meshes[shape], {positions, indices} = unpack(mesh), xs: number[] = [], ys: number[] = [];
    let path = "";
    for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map(k => [0, 1].map(xy => Math.round(positions[indices[i + k] * 4 + xy] * mesh.s)));
        if ([a, b, c].some(([x, y]) => x < left || x > right || y < top || y > bottom)) continue;
        // all of them have to turn the same way, otherwise there are gaps between them
        const isTurned = (b[0] - a[0]) * (c[1] - a[1]) < (b[1] - a[1]) * (c[0] - a[0]);
        path += `M${a}L${isTurned ? c : b}L${isTurned ? b : c}Z`;
        for (const [x, y] of [a, b, c]) {
            xs.push(x);
            ys.push(y);
        }
    }
    const [x, y] = [Math.min(...xs), Math.min(...ys)];
    return `<svg viewBox="${x} ${y} ${Math.max(...xs) - x} ${Math.max(...ys) - y}"><path d="${path}"/></svg>`;
}

/** Just below 1: whatever happens once in a few times does not. */
const NEVER = 1 - 1e-9;

/**
 * Damage and range of the next tear. The game knows them only after a tear was shot, and each one flies a bit further or less far, so its own
 * script makes one that is not in the room: without chance, without the charge of Chocolate Milk, and nothing of it stays.
 */
function tryTear($: Room, eye: number, delay: number): {damage: number; range: number} {
    const {tearDamage, tearRange, tearDelay} = _root, {random} = Math;
    const {things, thingsCreated, thingSymbol, tmp18, familiarTearKind, tearEyeSide, tearCharge, chargeStartFrame} = $;
    const {attachPicture, setTint, getRandomOffset} = $;
    try {
        Math.random = () => NEVER;
        // the hard mode asks for it
        _root.tearDelay = delay;
        Object.assign($, {
            things: [], familiarTearKind: undefined, tearEyeSide: eye, chargeStartFrame: $.roomFrame,
            attachMovie: () => ({sprite: {_xscale: 100, _yscale: 100}}), attachPicture() {}, setTint() {}, getRandomOffset: () => 0,
        });
        const {damage}: Thing = $.createThing(0, 0, 0, 10, 0, 0, Kind.Tear);
        return {damage, range: _root.tearRange};
    } finally {
        Math.random = random;
        delete ($ as Partial<Room>).attachMovie;
        Object.assign($, {
            things, thingsCreated, thingSymbol, tmp18, familiarTearKind, tearEyeSide, tearCharge, chargeStartFrame,
            attachPicture, setTint, getRandomOffset,
        });
        Object.assign(_root, {tearDamage, tearRange, tearDelay});
    }
}

/** Frames per second of the logic. */
const FRAMES = 30;

/** The frames between two shots: Isaac shoots again as soon as this number is below 0, one less with each frame. */
function delayOf($: Room): number {
    const {tmp1} = $, tried = {} as Thing;
    $.resetFireDelay(tried);
    $.tmp1 = tmp1;
    return tried.fire;
}

/** The frames of an open door to the devil or the angel, `devilRoomState` if there is one on this floor and if there will be none any more. */
const OPEN = [18, 19, 40, 41], THERE = 2, NONE = 3;

/**
 * How likely the door is when the boss is beaten, by the rules of the game. It asks whether Isaac was hurt in the fight, before it nobody knows,
 * so the number is the one without a wound. Whether it would be the angel is decided when the floor is made: the player can only know that it is
 * one half, if at all, until he sees the door.
 */
function doorChances($: Room): {devil: number; angel?: number} {
    const {floorNumber: floor, activeItem, devilRoomState: state, lastDevilFloor: last, hasAngelRoom} = _root;
    const door = Object.values($.doors ?? []).find(d => d?.isDevilDoor), isOpen = !!door && OPEN.includes(door._currentframe);
    let chance = 0;
    if (isOpen) chance = 1;
    else if (floor > 1 && floor < 9 && state !== NONE) {
        chance = Math.min(0.3, $.itemCounts[Item.Pentagram] * 0.2) + 0.01;
        if (activeItem === ActiveItem.TheBookOfBelial) chance += 0.25;
        if (activeItem === ActiveItem.BookOfRevelations) chance += 0.35;
        if (_root.beggarKilled) chance += 0.35;
        if (!door || $.unhurtInRoom) chance += 0.35;
        if (state) chance += 0.99;
        if (last + 3 > floor) chance *= 0.5;
        if (last + 2 > floor) chance *= 0.5;
        chance = Math.min(1, chance);
    }
    // the first release has no angels
    if (hasAngelRoom === undefined) return {devil: chance};
    const isKnown = isOpen || state === THERE, isPossible = hasAngelRoom || !_root.devilDealCount && last > 0;
    const share = isKnown ? Number(hasAngelRoom) : isPossible ? 0.5 : 0;
    return {devil: chance * (1 - share), angel: chance * share};
}

export function statsOf($: Room): Stats {
    // Chemical Peel makes only one eye stronger
    const delay = delayOf($), [a, b] = [-1, 1].map(eye => tryTear($, eye, delay));
    const rate = FRAMES / (Math.floor(delay) + 1), damage = (a.damage + b.damage) / 2, luck = _root.luck || 0;
    return {speed: _root.playerSpeed, rate, damage, range: a.range, luck, ...doorChances($)};
}

const percent = (x: number): string => `${x > 0 && x < 0.01 ? (x * 100).toFixed(1) : Math.round(x * 100)}%`;
const isChance = (stat: string): boolean => stat === "devil" || stat === "angel";

/** Frames between two looks at the numbers. */
const EVERY = 5;
/** The largest size of the letters in pixels, the smallest one that can be read, and how many times that size the panel is wide. */
const LARGE = 18, SMALL = 9, WIDTH = 6;
/** The picture of the game begins with a black edge of its own, this part of its width. */
const EDGE = 0.01;

let panel: HTMLElement | undefined, frames = 0, shown = "", icons: Record<Stat, string> | undefined;

/**
 * Called after each frame of the movie. The panel stands in the middle of the black field left of the game and only if there is room for it, it never
 * covers the picture.
 */
export function statsTicked(canvas: HTMLCanvasElement): void {
    if (frames++ % EVERY) return;
    const $ = _root.room, size = Math.min(LARGE, canvas.offsetLeft / WIDTH);
    let text = "";
    const isShown = settings.qualityOfLife && $?.player && $.itemCounts && size >= SMALL;
    if (isShown && Object.values(ICONS).every(({shape}) => isThere(assets.meshes[shape], false))) {
        icons ??= Object.fromEntries(Object.entries(ICONS).map(([stat, icon]) => [stat, draw(icon)])) as Record<Stat, string>;
        const stats = statsOf($);
        for (const stat of Object.keys(ICONS) as Stat[]) {
            const x = stats[stat];
            if (x !== undefined) text += `${icons[stat]}<span>${isChance(stat) ? percent(x) : stat === "luck" ? x : x.toFixed(2)}</span>`;
        }
    }
    panel ??= document.querySelector<HTMLElement>("#stats")!;
    panel.style.fontSize = `${size}px`;
    panel.style.width = `${canvas.offsetLeft + canvas.offsetWidth * EDGE}px`;
    if (text === shown) return;
    shown = text;
    panel.innerHTML = text;
}
