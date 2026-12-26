// What Isaac can do, in numbers beside the game: speed, tears per second, damage, range and luck, and how likely the door to the devil or the
// angel is. What was added or taken stands beside its number for a moment. With `qualityOfLife` only, the original shows no more than a few bars in
// the pause.
import {isGameSeen} from "./fade";
import {_root, scripts} from "./flash/display";
import {assets, isThere, unpack} from "./flash/library";
import type {Room, Thing} from "./game/types";
import {ActiveItem, Item, Kind} from "./game/values";
import {isRun} from "./seed";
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

const isChance = (stat: Stat): boolean => stat === "devil" || stat === "angel";
/** As exact as it is shown, chances in percent. */
function rounded(stat: Stat, x: number): number {
    const [shown, steps] = isChance(stat) ? [x * 100, x < 0.01 ? 10 : 1] : [x, 100];
    return Math.round(shown * steps) / steps;
}
function written(stat: Stat, x: number): string {
    if (isChance(stat)) return `${x && Math.abs(x) < 1 ? x.toFixed(1) : Math.round(x)}%`;
    return stat === "luck" ? String(Math.round(x)) : x.toFixed(2);
}

/** Milliseconds after a change: the number stays, then it runs to the new one, and what was added or taken stays longer and fades. */
const WAITS = 300, RUNS = 700, STAYS = 1800, FADES = 600;

/** A number on the page: the one that is seen, where it runs from and to, and the one before the changes that still stand beside it. */
interface Row {
    stat: Stat; number: HTMLElement; change: HTMLElement; seen: number; from: number; to: number; before: number;
    /** It runs or fades, since that time; the time is known with the next picture. */
    isMoving: boolean; since?: number;
}

/** Frames between two looks at the numbers, and frames until those of a new room are right. */
const EVERY = 5, SETTLED = 5;
/**
 * The largest size of the letters in pixels, the smallest one that can be read, and how many times that size the panel is wide with what is added and
 * without.
 */
const LARGE = 18, SMALL = 9, WIDE = 10, NARROW = 6;
/** The picture of the game begins with a black edge of its own, this part of its width. */
const EDGE = 0.01;
/** The frame of `_root` with the main menu. */
const MENU = 5;

let panel: HTMLElement | undefined, frames = 0, icons: Record<Stat, string> | undefined, rows: Row[] = [], isNew = true;

/** The numbers of another run are no change. */
export function runsHaveOwnStats(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            if (isRun()) isNew = true;
            room[1].call($, $);
        },
    });
}

function begin(stats: [Stat, number][]): void {
    icons ??= Object.fromEntries(Object.entries(ICONS).map(([stat, icon]) => [stat, draw(icon)])) as Record<Stat, string>;
    panel!.innerHTML = stats.map(([stat, x]) => `${icons![stat]}<span><b>${written(stat, x)}</b><i></i></span>`).join("");
    const spans = [...panel!.querySelectorAll("span")];
    rows = stats.map(([stat, x], i) => {
        const [number, change] = spans[i].children as unknown as HTMLElement[];
        return {stat, number, change, seen: x, from: x, to: x, before: x, isMoving: false};
    });
}

/**
 * Called after each frame of the movie. The panel stands in the middle of the black field left of the game and only if there is room for it, it never
 * covers the picture.
 */
export function statsTicked(canvas: HTMLCanvasElement): void {
    if (_root._currentframe === MENU) isNew = true;
    if (frames++ % EVERY) return;
    const $ = _root.room, left = canvas.offsetLeft;
    panel ??= document.querySelector<HTMLElement>("#stats")!;
    panel.hidden = !settings.qualityOfLife || left < SMALL * NARROW;
    // without a room the old numbers fade with the picture
    if (panel.hidden || !$?.player || !$.itemCounts || $.roomFrame < SETTLED) return;
    if (!Object.values(ICONS).every(({shape}) => isThere(assets.meshes[shape], false))) return;
    panel.style.fontSize = `${Math.min(LARGE, Math.max(SMALL, left / WIDE))}px`;
    panel.style.width = `${left + canvas.offsetWidth * EDGE}px`;
    const all = statsOf($), stats = (Object.keys(ICONS) as Stat[]).filter(stat => all[stat] !== undefined).map((stat): [Stat, number] =>
        [stat, rounded(stat, all[stat]!)]);
    if (isNew || stats.length !== rows.length) {
        begin(stats);
        isNew = !isGameSeen();
    }
    // what the next floor changes is seen as soon as the floor is
    if (!isGameSeen()) return;
    rows.forEach((row, i) => {
        const [, x] = stats[i];
        if (Object.is(x, row.to)) return;
        // one after the other they add up as long as the first one is still there
        if (!row.isMoving) row.before = row.to;
        Object.assign(row, {from: row.seen, to: x, isMoving: true, since: undefined});
    });
}

const part = (time: number, from: number, length: number): number => Math.min(1, Math.max(0, (time - from) / length));

/** Called before each picture. */
export function statsShown(now: number): void {
    for (const row of rows) if (row.isMoving) {
        const {stat, number, change, from, to, before} = row, time = now - (row.since ??= now);
        const run = part(time, WAITS, RUNS), fade = part(time, STAYS, FADES), by = Math.round((to - before) * 100) / 100;
        row.seen = run < 1 ? from + (to - from) * run * (2 - run) : to;
        row.isMoving = fade < 1;
        number.textContent = written(stat, row.seen);
        change.textContent = by && fade < 1 ? `${by > 0 ? "+" : ""}${written(stat, by)}` : "";
        change.className = by > 0 ? "more" : "less";
        change.style.opacity = String(1 - fade);
    }
}
