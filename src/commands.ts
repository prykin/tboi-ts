// What the console of src/console.ts can do. It is there for tests only, the build for players has neither of them.
//
// The commands use the scripts of the game wherever it has one for the same thing, so that what they do is what the game would do. What stays
// switched on, like `god`, wraps scripts of the room, see addCheats().
import {_root, queueAction, rootNode, scripts} from "./flash/display";
import {assets} from "./flash/library";
import {Boss, Card, Challenge, Character, Item, Kind, RoomCell, Trinket} from "./game/values";
import type {Room, Thing} from "./game/types";
import {useSeed} from "./seed";
import {settings} from "./settings";

/** Something is wrong with what was typed. */
export class Refusal extends Error {}
const refuse = (text: string): never => {
    throw new Refusal(text);
};

/** A command. `run` returns what the console answers; what `complete` returns can stand in the place of all its words. */
export interface Command {
    args: string;
    about: string;
    complete?: () => string[];
    run: (text: string) => string;
}

/** What stays switched on until it is switched off again. */
export const cheats = {god: false, doors: false, charge: false, kill: false, fly: false};
type Cheat = keyof typeof cheats;
const CHEATS: Record<Cheat, string> = {
    god: "nothing hurts Isaac", doors: "no door is locked or shut, in a fight neither", charge: "the active item is always charged",
    kill: "every hit kills", fly: "Isaac flies over rocks and pits",
};

/** Numbers of Isaac that stay as they are, whatever he has. */
export const fixed: {speed?: number; tears?: number; damage?: number; range?: number} = {};

const room = (): Room => _root.room?.player && _root._currentframe === 2 ? _root.room : refuse("Isaac is in no room now.");

/** "DukeOfFlies" -> "Duke Of Flies", "MonstroII" -> "Monstro II" */
const words = (name: string): string => name.replace(/([a-z])(?=[A-Z0-9])/g, "$1 ").replace(/([A-Z])(?=[A-Z][a-z])/g, "$1 ");
/** Only letters and numbers count when names are compared. */
const plain = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The names of an enumeration with their numbers. */
const namesOf = (of: Record<string, string | number>): [string, number][] =>
    Object.entries(of).filter((e): e is [string, number] => typeof e[1] === "number").map(([name, n]) => [words(name), n]);

// ------------------------------------------------------------------ what can be made

type Sort = "item" | "trinket" | "card" | "pill" | "pickup" | "monster";
/** `kind` is the number for createThing(), `n` the one that the game has for it among its own sort. */
interface Entry { name: string; sort: Sort; n: number; kind: number }

/** Pickups and machines: their frame and which one of it. The first release does not have those behind the line. */
const PICKUPS: Record<string, [frame: number, which: number]> = {
    "heart": [1, 1], "half heart": [1, 2], "soul heart": [1, 3], "penny": [2, 1], "nickel": [2, 2], "dime": [2, 3], "key": [3, 1], "bomb": [4, 1],
    "two bombs": [4, 2], "troll bomb": [4, 3], "chest": [5, 1], "golden chest": [6, 1], "slot machine": [8, 0], "blood machine": [8, 1],
    "beggar": [8, 2], "shell game": [8, 10], "trapdoor": [9, 0],
}, LATER: typeof PICKUPS = {
    "eternal heart": [1, 4], "golden key": [3, 2], "super troll bomb": [4, 5], "red chest": [5, 2], "devil beggar": [8, 31],
    "fortune machine": [8, 41],
};
const PILLS = 6;
/** These need something else of the room or are parts of it. */
const NO_MONSTERS: Kind[] = [Kind.Crosshair, Kind.EternalFly, Kind.Unnamed17];

/** The number of a pickup: its frame are hundredths, the item ten thousandths, and which one of them it is stands far behind. */
const pickup = (frame: number, which: number, item = 0): number => Kind.Pickup + frame / 100 + item / 1e4 + which / 1e9;

const hasTrinkets = (): boolean => !!_root.trinketPool;

/** Everything that this version has. The order decides when several have the same name. */
function everything(): Entry[] {
    const $ = room(), list: Entry[] = [];
    const add = (sort: Sort, name: string, n: number, kind: number) => list.push({sort, name, n, kind});
    _root.itemNames.forEach((name, n) => n && name && add("item", name, n, pickup(10, 0, n)));
    if (hasTrinkets()) for (const [name, n] of namesOf(Trinket)) add("trinket", name, n, pickup(7, n));
    for (const [name, n] of namesOf(Card)) if (n < Trinket.FishHead || hasTrinkets()) add("card", name, n, pickup(7, n));
    for (let n = 1; n <= PILLS; n++) add("pill", `pill ${n}`, n, pickup(7, n));
    for (const [name, [frame, which]] of Object.entries(hasTrinkets() ? {...PICKUPS, ...LATER} : PICKUPS))
        add("pickup", name, which, pickup(frame, which));
    for (const [name, n] of namesOf(Kind))
        if (n >= Kind.Gaper && n % 1 === 0 && $.healthByKind[n] !== undefined && !NO_MONSTERS.includes(n)) add("monster", name, n, n);
    return list;
}

/** The entry whose name is meant: the whole one, then the beginning, then a part of it. "item 45" and "monster 20" are the numbers of the game. */
function find<T extends {name: string}>(list: T[], text: string, what: string): T {
    const p = plain(text);
    if (!p) refuse(`Which ${what}?`);
    const found = [(x: string) => x === p, (x: string) => x.startsWith(p), (x: string) => x.includes(p)]
        .map(fits => list.filter(e => fits(plain(e.name))));
    const best = found.find(x => x.length) ?? refuse(`There is no ${what} "${text}" in this version.`), names = new Set(best.map(e => plain(e.name)));
    if (names.size > 1) refuse(`"${text}" can be ${best.slice(0, 12).map(e => e.name).join(", ")}${best.length > 12 ? " …" : ""}.`);
    return best[0];
}

const SORTS: Sort[] = ["item", "trinket", "card", "pill", "pickup", "monster"];
/** Reads "[sort] name|number [how many]" and, for monsters, "name.form". */
function read(text: string): {entry: Entry; times: number} {
    const list = everything(), [first, ...rest] = text.trim().split(/\s+/), sort = SORTS.find(s => s === first.toLowerCase());
    // a pill has its number in its name
    const isSorted = sort && rest.length > 0 && sort !== "pill";
    const of = isSorted ? list.filter(e => e.sort === sort) : list, name = isSorted ? rest.join(" ") : text.trim();
    const attempt = (name: string): Entry => {
        const [, base, form] = /^(.*?)\.(\d+)$/.exec(name) ?? [, name], isNumber = isSorted && /^\d+$/.test(base!);
        const entry = isNumber ? of.find(e => e.n === +base!) ?? refuse(`There is no ${sort} ${base}.`) : find(of, base!, isSorted ? sort! : "thing");
        return form && entry.sort === "monster" ? {...entry, name: `${entry.name}.${form}`, kind: entry.kind + +form / 10} : entry;
    };
    try {
        return {entry: attempt(name), times: 1};
    } catch (e) {
        const [, base, times] = /^(.*\S)\s+(\d+)$/.exec(name) ?? [];
        if (!base) throw e;
        return {entry: attempt(base), times: Math.min(+times, 50)};
    }
}

/** Pixels from Isaac: monsters do not come right beside him. */
const NEAR = 60, FAR = 160;

function spawn(text: string): string {
    const {entry, times} = read(text), $ = room(), {player} = $;
    for (let i = 0; i < times; i++) {
        const isMonster = entry.sort === "monster", away = isMonster ? FAR : NEAR;
        // to the middle of the room, there is always some place
        const angle = Math.atan2(280 - player.positionY, 320 - player.positionX) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5;
        $.spawnAtFreeSpot(player.positionX + Math.cos(angle) * away, player.positionY + Math.sin(angle) * away, 10, entry.kind);
    }
    return `${times > 1 ? `${times} × ` : ""}${entry.name} (${entry.sort} ${entry.n})`;
}

/** Isaac takes it, as if it had stood on a pedestal. */
function collect(item: number): void {
    const $ = room();
    $.higherThing = $.player;
    Object.assign($.player, {item, isEmpty: false});
    $.lastItemFrame = -100;
    $.collectItem();
}

function give(text: string): string {
    const {entry: {sort, name, n}, times} = read(text), $ = room();
    switch (sort) {
        case "item":
            for (let i = 0; i < times; i++) collect(n);
            break;
        case "trinket":
            Object.assign(_root, {trinket: n, trinketName: name});
            break;
        case "card": case "pill":
            _root.heldPillOrCard = n;
            break;
        default: return `${spawn(text)} lies in the room, it can not be given.`;
    }
    $.showTitle(name);
    return `Isaac has ${name} (${sort} ${n}).`;
}

function take(text: string): string {
    if (plain(text) === "all") {
        _root.itemCounts.fill(0);
        room().itemCounts.fill(0);
        Object.assign(_root, {passiveItems: [], activeItem: 0, activeItemId: 0});
        Object.assign(_root, {trinket: undefined, secondTrinket: undefined, heldPillOrCard: undefined});
        return "Isaac has nothing any more. What follows him goes with the room.";
    }
    const {entry: {sort, name, n}} = read(text), $ = room();
    if (sort === "trinket") for (const place of ["trinket", "secondTrinket"] as const) if (_root[place] === n) _root[place] = undefined;
    if (sort === "card" || sort === "pill") _root.heldPillOrCard = undefined;
    if (sort === "item") {
        if (_root.activeItemId === n) _root.activeItem = _root.activeItemId = 0;
        const at = _root.passiveItems.lastIndexOf(n);
        if (at >= 0) _root.passiveItems.splice(at, 1);
        _root.itemCounts[n] = $.itemCounts[n] = Math.max(0, Math.ceil(_root.itemCounts[n] || 0) - 1);
    }
    return `${name} is gone.`;
}

// ------------------------------------------------------------------ numbers

/** "5" is the new number, "+5" and "-5" change the old one. */
function amount(text: string, old: number, most: number): number {
    const x = /^[+-]?\d+(\.\d+)?$/.test(text.trim()) ? Number(text) : refuse("That needs a number: 5, +5 or -5.");
    return Math.max(0, Math.min(most, /^\s*[+-]/.test(text) ? old + x : x));
}

/** An item gives a red heart more or takes one: the game itself keeps the hearts that were bought or sold in the number of Lunch. */
function setContainers(n: number): void {
    const $ = room();
    _root.itemCounts[Item.Lunch] = $.itemCounts[Item.Lunch] = (_root.itemCounts[Item.Lunch] || 0) + n - $.player.maxHp;
    $.player.maxHp = n;
}

/** What can be counted: how it is asked and set, and the most of it. */
const COUNTS: Record<string, {about: string; most: number; get: () => number; set: (n: number) => void}> = {
    coins: {about: "coins", most: 99, get: () => _root.coins, set: n => _root.coins = n},
    keys: {about: "keys", most: 99, get: () => _root.keys, set: n => _root.keys = n},
    bombs: {about: "bombs", most: 99, get: () => _root.bombs, set: n => _root.bombs = n},
    hearts: {
        about: "red hearts, 0.5 is a half", most: 12, get: () => room().player.hp,
        set: n => room().player.hp = Math.min(n, room().player.maxHp),
    },
    containers: {about: "places for red hearts", most: 12, get: () => room().player.maxHp, set: setContainers},
    soul: {about: "soul hearts, 0.5 is a half", most: 12, get: () => _root.soulHearts, set: n => _root.soulHearts = n},
    eternal: {about: "the eternal heart, 0 or 1", most: 1, get: () => Number(!!_root.hasEternalHeart), set: n => _root.hasEternalHeart = n > 0},
    lives: {
        about: "lives of Dead Cat", most: 99, get: () => room().itemCounts[Item.DeadCat] || 0,
        set: n => _root.itemCounts[Item.DeadCat] = room().itemCounts[Item.DeadCat] = n,
    },
    luck: {about: "luck", most: 20, get: () => _root.luck || 0, set: n => _root.luck = n},
};

/** Frames of the logic in a second. */
const FRAMES = 30;
type Stat = keyof typeof fixed;
const STATS: Record<Stat, string> = {speed: "0.5 to 3", tears: "in a second, 30 at most", damage: "3.5 at first", range: "23.75 at first"};
const STAT_NAMES = Object.keys(STATS) as Stat[];

function stat(text: string): string {
    const [name = "", value = ""] = text.trim().split(/\s+/), stat = STAT_NAMES.find(s => s === name.toLowerCase());
    if (name === "reset") {
        for (const s of STAT_NAMES) delete fixed[s];
        return "All of them come from the items again.";
    }
    if (name === "luck") return count("luck", value);
    if (!stat) return refuse(`Which one? ${Object.entries(STATS).map(([s, about]) => `${s} (${about})`).join(", ")}, luck, reset.`);
    if (value === "reset") delete fixed[stat];
    else if (!(Number(value) > 0)) refuse(`${stat} needs a number above 0, or reset.`);
    else fixed[stat] = Number(value);
    return fixed[stat] === undefined ? `${stat} comes from the items again.` : `${stat} is ${value} until "stat ${stat} reset".`;
}

function count(name: string, text: string): string {
    const {get, set, most, about} = COUNTS[name];
    room();
    if (text.trim()) set(amount(text, get(), most));
    return `${about.split(",")[0]}: ${get()}`;
}

// ------------------------------------------------------------------ places

/** Leaves the room without a door; whatever `change` does comes before the next one is built. */
function leave(change: () => void): void {
    const $ = room();
    // like a teleport: a fight that is not over begins again
    if ($.enemyCount) _root.visitedRooms[_root.currentRoom] = false as unknown as number;
    $.hidePlayerThings();
    $.leaveRoom();
    change();
    Object.assign(_root, {arriveByTeleport: true, exitDoor: undefined, previousRoom: undefined});
    _root.gotoAndStop("reset");
}

/** What the next floor has to be; undefined if the game decides. */
let next: {isAlternative?: boolean; isDouble?: boolean} | undefined;
/** What is to be done as soon as Isaac stands in a room. */
let then: (() => void) | undefined;

const CHAPTERS = ["Basement", "Caves", "Depths", "Womb"], OTHERS = ["Cellar", "Catacombs", "Necropolis", "Utero"];
/** Names of all floors: their number and whether they are the other ones, which came with Wrath of the Lamb. */
const FLOORS = new Map<string, [floor: number, isAlternative: boolean]>([
    ...[CHAPTERS, OTHERS].flatMap((names, k) => names.flatMap((name, i) =>
        [1, 2].map((n): [string, [number, boolean]] => [`${name} ${n}`, [i * 2 + n, !!k]]))),
    ["Sheol", [9, false]], ["Cathedral", [9, true]], ["Chest", [11, false]],
]);

/** The later releases have other floors, curses and more rooms. */
const isLater = (): boolean => _root.altFloorOffset !== undefined;

function goToFloor(floor: number, how: typeof next): void {
    const $ = room();
    next = how;
    _root.floorNumber = floor - 1;
    _root.heavenlyLight = floor === 9 && how?.isAlternative ? 2 : 0;
    $.startNextFloor(false, true);
    // the first release does not know that nobody wants to see the way there
    _root.showsFloorCutscene = false;
}

function floor(text: string): string {
    if (!text.trim()) return `This is floor ${_root.floorNumber}${_root.altFloorOffset ? ", the other one" : ""}.`;
    const number = /^\d+$/.exec(text.trim()), list = [...FLOORS].map(([name, to]) => ({name, to}));
    const {name, to: [n, isAlternative]} = number
        ? list.find(f => f.to[0] === +number[0]) ?? refuse("The floors are 1 to 9 and 11.") : find(list, text, "floor");
    if (isAlternative && !isLater()) refuse(`${name} came with Wrath of the Lamb.`);
    if (n === 11 && !isLater()) refuse("The Chest came with Wrath of the Lamb.");
    // by its number the game decides which of both it is; two floors in one have a curse of their own
    goToFloor(n, {isDouble: false, isAlternative: number ? undefined : isAlternative});
    return number ? `Floor ${n}` : name;
}

const ROOMS: Record<string, () => number | undefined> = {
    start: () => RoomCell.Start, boss: () => _root.bossRoom, "first boss": () => _root.firstBossRoom, treasure: () => _root.treasureRoom,
    "second treasure": () => _root.secondTreasureRoom, shop: () => _root.shopRoom, secret: () => _root.secretRoom,
    "super secret": () => _root.superSecretRoom,
    arcade: () => _root.arcadeRoom, challenge: () => _root.challengeRoom, library: () => _root.libraryRoom, curse: () => _root.curseRoom,
    sacrifice: () => _root.sacrificeRoom, "mini boss": () => _root.miniBossRoom, devil: () => RoomCell.DevilOrAngel,
    angel: () => RoomCell.DevilOrAngel, error: () => RoomCell.Error,
};

function goToRoom(text: string): string {
    const isThere = (cell: number | undefined): cell is number => cell !== undefined && cell >= 0 && !!_root.roomLayouts[cell];
    const here = Object.keys(ROOMS).filter(name => isThere(ROOMS[name]()));
    if (!text.trim()) return `This is room ${_root.currentRoom}. This floor has ${here.join(", ")}.`;
    const number = /^\d+$/.test(text.trim()) ? Number(text) : undefined;
    const {name, cell} = number !== undefined ? {name: `room ${number}`, cell: number}
        : (({name, of}) => ({name, cell: of()}))(find(Object.entries(ROOMS).map(([name, of]) => ({name, of})), text, "room"));
    if (!isThere(cell)) return refuse(`There is no ${name} on this floor.`);
    if (name === "angel" && !isLater()) refuse("The first release has no angels.");
    leave(() => {
        if (name === "devil" || name === "angel") {
            _root.hasAngelRoom = name === "angel";
            _root.roomLayouts[cell] = (name === "angel" ? "sata" : "satan") as unknown as number;
            _root.visitedRooms[cell] = undefined as unknown as number;
        }
        _root.currentRoom = cell;
    });
    return name;
}

/** Forms of another boss: they have its room. The rest of the later ones have rooms with their own number. */
const FORMS: Partial<Record<Boss, [layout: string, form: true | 2]>> = {
    [Boss.Gish]: ["b5", true], [Boss.Steven]: ["a5", true], [Boss.CHAD]: ["b3", true], [Boss.Conquest]: ["h3", true],
}, OF_ANOTHER = [
    Boss.TheHollow, Boss.CarrionQueen, Boss.TheHusk, Boss.TheBloat, Boss.Lokii, Boss.BlightedOvum, Boss.Teratoma, Boss.TheWretched, Boss.Pin,
    Boss.BlueBaby, Boss.Triachnid,
];
/** The scripts of these fights ask for the floor. */
const HOMES: Partial<Record<Boss, [floor: number, isAlternative?: boolean]>> = {
    [Boss.Mom]: [6], [Boss.MomsHeart]: [8], [Boss.ItLives]: [8], [Boss.Satan]: [9], [Boss.Isaac]: [9, true], [Boss.BlueBaby]: [11],
};

/** The room of a boss as the game chooses it in chooseBoss(). */
function layoutOf(boss: Boss): [string, boolean | 2] {
    if (FORMS[boss]) return FORMS[boss];
    if (boss <= Boss.MomsHeart) return [`b${boss}`, false];
    if (boss <= Boss.Death) return [`h${boss - 8}`, false];
    if (boss <= Boss.Fistula) return [`a${boss - 12}`, false];
    if (boss === Boss.HeadlessHorseman) return ["h5", false];
    if (boss === Boss.TheFallen) return ["demon", false];
    if (boss === Boss.Satan) return ["stan", false];
    if (boss === Boss.ItLives) return ["b8", false];
    return [`b${boss}`, boss === Boss.BlightedOvum || boss === Boss.CarrionQueen ? 2 : OF_ANOTHER.includes(boss)];
}

/** The clip with all layouts, their names are its labels. */
const LAYOUTS = 6732;
const layouts = (): string[] => Object.keys((assets.library.chars[LAYOUTS] as {l?: Record<string, number>}).l ?? {});
const bosses = () => namesOf(Boss).map(([name, n]) => ({name, n}))
    .filter(({n}) => layouts().some(l => l.replace(/-\d+$/, "") === layoutOf(n)[0]) && (n < 26 || isLater()));

function boss(text: string): string {
    room();
    const {name, n} = find(bosses(), text, "boss"), [base, form] = layoutOf(n), home = HOMES[n as Boss];
    const names = layouts().filter(l => l === base || l.replace(/-\d+$/, "") === base);
    const go = () => leave(() => {
        const cell = _root.bossRoom;
        _root.roomLayouts[cell] = names[Math.floor(Math.random() * names.length)] as unknown as number;
        _root.visitedRooms[cell] = undefined as unknown as number;
        Object.assign(_root, {bossNumber: n, altBossForm: form, isDoubleFloor: false, currentRoom: cell});
        // the pickups of the fight before
        _root.roomPickups[cell] = [];
    });
    if (home && _root.floorNumber !== home[0]) {
        goToFloor(home[0], {isAlternative: !!home[1]});
        then = go;
    } else go();
    return `${name} (boss ${n})`;
}

// ------------------------------------------------------------------ the rest

const isMonster = ($: Room, t: Thing | undefined): t is Thing => !!t && t !== $.player && t.kind >= Kind.Gaper && !t.isEnding;

function kill(): string {
    const $ = room(), all = $.things.filter(t => isMonster($, t)) as Thing[];
    for (const t of all) $.hurtThing(t, 1e5);
    return `${all.length} hit`;
}

function clear(): string {
    const $ = room(), all = $.things.filter(t => t && t !== $.player && (t.kind >= Kind.Gaper || Math.floor(t.kind) === Kind.Pickup)) as Thing[];
    for (const t of all) t.isFinished = true;
    return `${all.length} taken away`;
}

function reveal(): string {
    const $ = room();
    _root.isFloorRevealed = true;
    // as the card The Sun does it
    $.itemCounts[Item.TheCompass] = $.itemCounts[Item.TreasureMap] = 1;
    $.drawMinimap();
    return "The whole floor is on the map.";
}

const onOff = (text: string, old: boolean): boolean => {
    const word = text.trim().toLowerCase();
    if (word === "") return !old;
    return ["on", "1", "true", "yes"].includes(word) || (["off", "0", "false", "no"].includes(word) ? false : refuse("That is on or off."));
};

const CURSES = ["lost", "darkness", "labyrinth"];
function curse(text: string): string {
    const $ = room(), [name = "", ...rest] = text.trim().split(/\s+/), which = CURSES.find(c => name && c.startsWith(name.toLowerCase()));
    if (!isLater()) refuse("Curses came with Wrath of the Lamb.");
    const now = () => [_root.hasLostCurse && "lost", _root.hasDarknessCurse && "darkness", _root.isDoubleFloor && "labyrinth"]
        .filter(Boolean).join(", ") || "none";
    if (name === "none") Object.assign(_root, {hasLostCurse: false, hasDarknessCurse: false});
    else if (which === "labyrinth") {
        const on = onOff(rest.join(" "), _root.isDoubleFloor), n = _root.floorNumber;
        // it has the size of two floors, so it is laid out anew
        if (on !== _root.isDoubleFloor) {
            if (n > 8) refuse("Only the floors before Sheol can be double ones.");
            goToFloor(n % 2 ? n : n - 1, {isDouble: on, isAlternative: !!_root.altFloorOffset});
        }
        return on ? "Curse of the Labyrinth: both floors in one" : "One floor again";
    } else if (which === "lost") _root.hasLostCurse = onOff(rest.join(" "), _root.hasLostCurse);
    else if (which === "darkness") {
        _root.hasDarknessCurse = onOff(rest.join(" "), _root.hasDarknessCurse);
        // the darkness is laid over a room when it is built
        leave(() => {});
    } else if (name) refuse(`The curses are ${CURSES.join(", ")} and none.`);
    $.drawMinimap?.();
    return `Curses: ${now()}`;
}

function restart(text: string): string {
    const $ = room(), [, name, signs] = /^(.*?)(?:\s*\b([a-z2-9]{4} ?[a-z2-9]{4}))?$/i.exec(text.trim())!;
    // eight letters can be a name as well: "Blue Baby" is no seed
    const list = [...namesOf(Character).map(([name, n]) => ({name, n})), {name: "???", n: Character.BlueBaby}];
    const isName = (x: string) => list.some(c => plain(c.name).startsWith(plain(x)));
    const seed = signs && !isName(text) && useSeed(signs) ? signs.toUpperCase() : "";
    if (!seed) useSeed("");
    const who = seed ? name : text.trim();
    if (who === "???") _root.character = Character.BlueBaby;
    else if (who) _root.character = find(list, who, "character").n;
    _root.challengeNumber = 0 as Challenge;
    $.startNextFloor(true, true);
    const withSeed = seed && `, seed ${seed}${settings.qualityOfLife ? "" : " (only with qualityOfLife)"}`;
    return `A new run with ${list.find(c => c.n === _root.character)?.name}${withSeed}`;
}

function info(): string {
    const $ = room(), {player} = $, monsters = $.things.filter(t => isMonster($, t)) as Thing[];
    const form = (t: Thing) => `${words(Kind[t.kind] ?? "?")} ${t.kind}${t.variant ? `.${t.variant}` : ""}`;
    return [
        `floor ${_root.floorNumber}, room ${_root.currentRoom}, layout ${_root.roomLayouts[_root.currentRoom]}, frame ${$.roomFrame}`,
        `Isaac at ${Math.round(player.positionX)}, ${Math.round(player.positionY)}, hearts ${player.hp} of ${player.maxHp}, soul ${_root.soulHearts}`,
        `items: ${_root.passiveItems.map(i => `${_root.itemNames[i]} (${i})`).join(", ") || "none"}`,
        `active: ${_root.activeItem > 0 ? `${_root.itemNames[_root.activeItemId]}, charge ${(+_root.itemCharge).toFixed(2)}` : "none"}`,
        ...monsters.slice(0, 20).map(t => `${form(t)}: ${+t.hp.toFixed(1)} of ${+t.maxHp.toFixed(1)}`),
    ].join("\n");
}

const isSetting = (name: string): name is keyof typeof settings => name in settings;
function setting(text: string): string {
    const [name = "", ...rest] = text.trim().split(/\s+/), found = Object.keys(settings).find(s => plain(s) === plain(name));
    if (found && isSetting(found)) settings[found] = onOff(rest.join(" "), settings[found]);
    else if (name) refuse(`The settings are ${Object.keys(settings).join(", ")}.`);
    return Object.entries(settings).map(([s, on]) => `${s} ${on ? "on" : "off"}`).join(", ");
}

/** The speed of the original, before anybody changed it. */
let normal: number | undefined;
function speed(text: string): string {
    const {stage} = assets.library, x = Number(text.trim().replace(/x$/, ""));
    normal ??= stage.fps;
    if (text.trim()) stage.fps = x >= 0.05 && x <= 10 ? normal * x : refuse("The speed is 0.05 to 10, 1 is the one of the game.");
    return `speed ${+(stage.fps / normal).toFixed(2)}`;
}

function calculate(text: string): string {
    const value: unknown = new Function("$", "_root", `return (${text});`)(_root.room, _root);
    if (typeof value !== "object" || value === null) return String(value);
    return Object.entries(value).filter(([, v]) => typeof v !== "function").slice(0, 60)
        .map(([k, v]) => `${k}: ${typeof v === "object" && v ? Array.isArray(v) ? `[${v.length}]` : "{…}" : String(v)}`).join(", ");
}

const names = (): string[] => everything().map(e => e.name);
const givable = (): string[] => everything().filter(e => e.sort !== "monster" && e.sort !== "pickup").map(e => e.name);
const floors = (): string[] => [...FLOORS.keys()].filter(f => isLater() || !FLOORS.get(f)![1] && f !== "Chest");
const owned = (): string[] => ["all", ..._root.passiveItems.map(i => _root.itemNames[i])];

export const commands: Record<string, Command> = {
    give: {args: "<item|trinket|card|pill> [times]", about: "Isaac has it at once", complete: givable, run: give},
    take: {args: "<item|trinket|card|all>", about: "takes it away from him", complete: owned, run: take},
    spawn: {args: "[item|trinket|card|pickup|monster] <name|number>[.form] [times]", about: "puts it into the room", complete: names, run: spawn},
    boss: {args: "<name>", about: "the whole fight, in the room of the boss", complete: () => bosses().map(b => b.name), run: boss},
    floor: {args: "[name|1-9|11]", about: "another floor", complete: floors, run: floor},
    room: {args: "[name|number]", about: "another room of this floor", complete: () => Object.keys(ROOMS), run: goToRoom},
    ...Object.fromEntries(Object.entries(COUNTS).map(([name, {about}]): [string, Command] =>
        [name, {args: "[n|+n|-n]", about, run: text => count(name, text)}])),
    stat: {
        args: "<speed|tears|damage|range|luck> <number|reset>, reset", about: "stays, whatever he has",
        complete: () => [...STAT_NAMES, "luck", "reset"], run: stat,
    },
    ...Object.fromEntries((Object.keys(CHEATS) as Cheat[]).map((name): [string, Command] => [name, {
        args: "[on|off]", about: CHEATS[name], complete: () => ["on", "off"],
        run: text => `${name} ${(cheats[name] = onOff(text, cheats[name])) ? "on" : "off"}`,
    }])),
    curse: {args: "[lost|darkness|labyrinth|none] [on|off]", about: "of this floor", complete: () => [...CURSES, "none"], run: curse},
    killall: {args: "", about: "hits every monster as hard as can be", run: kill},
    clear: {args: "", about: "takes monsters and pickups away, without a reward", run: clear},
    map: {args: "", about: "shows the whole floor", run: reveal},
    restart: {args: "[character] [seed]", about: "a new run", complete: () => namesOf(Character).map(([name]) => name), run: restart},
    speed: {args: "[0.05-10]", about: "of the game", run: speed},
    setting: {args: "[name] [on|off]", about: "of the port, at once", complete: () => Object.keys(settings), run: setting},
    info: {args: "", about: "where Isaac is, what he has and who is there", run: info},
    js: {args: "<expression>", about: "$ is the room, _root the movie", run: calculate},
};

/** Runs what was typed, the way the player runs scripts: after the timelines of the next frame have advanced. */
export function run(line: string, answer: (text: string, isWrong?: boolean) => void): void {
    const [, name, text] = /^\s*(\S+)\s*(.*?)\s*$/.exec(line)!, found = Object.keys(commands).filter(c => c === name.toLowerCase());
    if (!found.length) return answer(`There is no command "${name}", "help" shows them all.`, true);
    queueAction(rootNode, () => {
        try {
            answer(commands[found[0]].run(text));
        } catch (e) {
            answer(e instanceof Refusal ? e.message : String(e), true);
            if (!(e instanceof Refusal)) console.error(e);
        }
    });
}

/** Isaac is in a room and nothing is on its way: only then the game may stop behind the console again. */
export const isSettled = (): boolean => !then && !(_root._currentframe === 2 && !(_root.room?.roomFrame > 1));

// ------------------------------------------------------------------ what stays switched on

/** Frames after which the doors of a room without monsters are open by themselves. */
const SHUT = 12;
/** So hard hits every tear when `kill` is on. */
const DEADLY = 1e4;
/** Who hits Isaac when a deal with the devil is paid, and the least damage of the hit that comes if he can not pay. */
const DEVIL = 200, DEADLY_DEAL = 10;

/** What is still shut is opened as a bomb would do it. The later releases have a switch for that, but not for the doors that need a key. */
function openDoors($: Room, opened: WeakSet<object>): void {
    Object.assign(_root, {treasureUnlocked: true, secondTreasureUnlocked: true, shopUnlocked: true, libraryUnlocked: true, arcadeUnlocked: true});
    $.doorsForcedOpen = true;
    if ($.roomFrame < SHUT) return;
    for (const door of Object.values($.doors ?? [])) if (door?._visible && !opened.has(door)) {
        opened.add(door);
        if (!door.isSecretDoor && !door.isSuperSecretDoor && !door.isDevilDoor && $.tileValues[door.doorCell] >= 1) $.tileValues[door.doorCell] = 0;
    }
}

/** The game works out the speed and moves Isaac with it in the same script, so it has to read the fixed one there. */
function fixSpeed(): void {
    let speed = _root.playerSpeed;
    Object.defineProperty(_root, "playerSpeed", {
        configurable: true, enumerable: true, get: () => fixed.speed ?? speed, set: (x: number) => speed = x,
    });
}

/** Has to come after everybody else who wraps scripts of the room. */
export function addCheats(): void {
    const game = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...game,
        1($: Room) {
            if (!Object.getOwnPropertyDescriptor(_root, "playerSpeed")?.get) fixSpeed();
            const how = _root.roomLayouts?.length > 1 ? undefined : next, {challengeNumber, heavenlyLight} = _root;
            if (how) {
                next = undefined;
                // these make the game do it: the light of the Cathedral leads to the other floor everywhere, and a challenge has only double ones
                if (how.isAlternative) _root.heavenlyLight = 2;
                if (how.isDouble) _root.challengeNumber = Challenge.LargeMarge;
            }
            game[1].call($, $);
            if (how) {
                Object.assign(_root, {challengeNumber, heavenlyLight});
                const isOther = how.isAlternative !== undefined && isLater() && !!_root.altFloorOffset !== how.isAlternative;
                // the other way round only chance decides, so it gets another one
                if (isOther || how.isDouble === false && _root.isDoubleFloor) {
                    const after = then;
                    then = () => {
                        goToFloor(_root.floorNumber - Number(_root.isDoubleFloor), how);
                        then = after;
                    };
                }
            }
            const {hurtPlayer, onEnterFrame, getTearDamage, resetFireDelay, createThing, hurtThing} = $, opened = new WeakSet<object>();
            /** Whether he could fly before `fly`. */
            let flew: boolean | undefined;
            /** The soul hearts at the beginning of the frame. */
            let soul = 0;
            $.hurtPlayer = (...a) => {
                if (!cheats.god) return hurtPlayer.apply($, a);
                // a deal that is too dear takes all of them before it kills him, so he would go on without any heart
                if (a[1] === DEVIL && a[0] >= DEADLY_DEAL) {
                    _root.soulHearts = soul;
                    setContainers(soul > 0 || _root.hasEternalHeart ? 0 : 1);
                }
                return false;
            };
            $.hurtThing = (thing, damage) => hurtThing.call($, thing, cheats.kill && damage > 0 && thing !== $.player ? DEADLY : damage);
            $.getTearDamage = () => {
                const damage = getTearDamage.call($);
                return fixed.damage === undefined ? damage : _root.tearDamage = fixed.damage;
            };
            $.resetFireDelay = (thing: Thing) => {
                resetFireDelay.call($, thing);
                if (fixed.tears !== undefined) thing.fire = Math.max(0, FRAMES / fixed.tears - 1);
            };
            $.createThing = (...a) => {
                const thing = createThing.apply($, a);
                // the game works out the range of a tear in the same way
                if (fixed.range !== undefined && a[6] === Kind.Tear && $.familiarTearKind === undefined) {
                    _root.tearRange = fixed.range;
                    thing.fallSpeed = -(fixed.range + thing.heightOffset) / 5;
                }
                return thing;
            };
            $.onEnterFrame = function () {
                soul = _root.soulHearts;
                if (cheats.doors) openDoors($, opened);
                if (cheats.charge && _root.activeItem > 0) _root.itemCharge = 1;
                onEnterFrame!.call($);
                if (cheats.fly && $.player) {
                    flew ??= !!$.player.isFlying;
                    $.player.isFlying = true;
                } else if ($.player && flew !== undefined) {
                    $.player.isFlying = flew;
                    flew = undefined;
                }
                if (then && $.roomFrame > 1 && $.player) {
                    const run = then;
                    then = undefined;
                    queueAction(rootNode, run);
                }
            };
        },
    });
}
