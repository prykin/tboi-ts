// Comforts of the setting `qualityOfLife` in the rooms. They are no repairs: the original means it that way, in all its versions.
import {random} from "./flash/avm1";
import {_root, scripts} from "./flash/display";
import type {Geometry} from "./flash/library";
import {assets} from "./flash/library";
import {STRIDE} from "./flash/pack";
import {Key} from "./flash/system";
import type {Room, Root, Thing} from "./game/types";
import {Character, Kind} from "./game/values";
import {settings} from "./settings";

/** The frame of a door that shows the hole in the wall of a secret room. */
const HOLE = 17;

/** The walls of the secret rooms that were blown open, for each floor; its list of rooms is made anew with it. */
const blown = new WeakMap<object, Set<string>>();

/** The ways that are open on this floor, for a run that is saved, and back again. */
export const openWays = (): string[] => [...blown.get(_root.roomLayouts) ?? []];
export function reopenWays(ways: string[]): void {
    if (_root.roomLayouts) blown.set(_root.roomLayouts, new Set(ways));
}

/**
 * A way into the secret or the super secret room that was blown open stays open. In the original it is a wall again as soon as Isaac comes back
 * to the room, only the way he has just taken is open. Ordinary doors close as before: only a fight closes them, and it begins anew with the room.
 */
function secretWaysStay(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            const {setUpRoom, onEnterFrame} = $;
            let walls: {door: Thing; way: string}[] = [];
            $.setUpRoom = function () {
                setUpRoom.call($);
                walls = [];
                const open = blown.get(_root.roomLayouts);
                for (const door of Object.values($.doors)) {
                    const tile = $.tileValues[door.doorCell];
                    // 2 is a wall that no bomb opens
                    if (!(door.isSecretDoor || door.isSuperSecretDoor) || !(tile > 1 && tile < 2)) continue;
                    const way = [_root.currentRoom, door.targetRoom].sort().join();
                    if (settings.qualityOfLife && open?.has(way)) {
                        // what the original does with the way Isaac has taken
                        door._visible = true;
                        door.gotoAndStop(HOLE);
                        $.tileValues[door.doorCell] = 0;
                    } else walls.push({door, way});
                }
            };
            $.onEnterFrame = function () {
                const floor = _root.roomLayouts;
                onEnterFrame!.call($);
                for (const {door, way} of walls) if (door.isBlownOpen) {
                    if (!blown.has(floor)) blown.set(floor, new Set());
                    blown.get(floor)!.add(way);
                }
            };
        },
    });
}

/** Isaac holds something over his head: an item, a card, a pill or a trinket that he has just taken. */
const LIFTS = 4;

/**
 * Isaac can walk while he holds up what he has found. The original stops him until the end of the animation (the Eternal Edition cuts it short as
 * soon as he wants to walk) and lets him neither walk nor shoot. He still can not shoot: the script asks for the same variable a second time
 * for that, so only the first answer after each decision is another one.
 */
function walksWhileLifting(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            if (!settings.qualityOfLife) return;
            let isBlocked = $.isMovementBlocked, isNew = false;
            Object.defineProperty($, "isMovementBlocked", {
                configurable: true, enumerable: true,
                set(x: boolean) {
                    isBlocked = x;
                    isNew = true;
                },
                get(): boolean {
                    const isForWalking = isNew;
                    isNew = false;
                    // a new room keeps him in the door for the first frames
                    return isBlocked && !(isForWalking && $.player?.sprite?._currentframe === LIFTS && $.roomFrame >= 20);
                },
            });
        },
    });
}

/** A wave counts as beaten after so many frames without a monster, that is how long the game waits before it opens the doors of a room. */
const BEATEN = 10;
/**
 * The number of the challenge in a room: 1 before Isaac has taken its item, 2 before the first wave, one more as soon as a wave is there, so ALL
 * with the last one. `_root.challengeDone` is true from then on, although nobody has beaten that one yet.
 */
const BEGUN = 2, ALL = 5;
let stage = 0, isWaveThere = false;

/** Frames without a monster until the next wave comes. */
const WAIT = 50;

/** The number that brings the wave which is not beaten yet, nothing if there is no challenge going on. */
export const waveToBeat = (): number | undefined => stage < BEGUN || stage === ALL && !isWaveThere ? undefined : stage - (isWaveThere ? 1 : 0);

/**
 * Each wave of the challenge room charges the active item like a room that is cleared. In the original only the last one does: the frames without
 * a monster have long been more than 10 when the first wave comes, and the game sets them back only with the last one. Some challenges have only
 * two waves, the third one is empty: there the game charges the item for the second one.
 */
function wavesCharge(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            stage = 0;
            isWaveThere = false;
            const {onEnterFrame, spawnAtFreeSpot} = $;
            // a kind and how many of it for each wave; the game has the list only while it brings one, the first monster already overwrites it
            let clear = 0, isLast = false, list: number[] | undefined;
            $.spawnAtFreeSpot = function (...a) {
                if ($.challengeStage >= BEGUN && $.challengeTimer > WAIT) list ??= $.tmp0;
                return spawnAtFreeSpot.apply($, a);
            };
            $.onEnterFrame = function () {
                list = undefined;
                onEnterFrame!.call($);
                const before = stage;
                stage = $.challengeStage ?? 0;
                // a run that goes on begins with a higher number, there is no wave yet
                if (before >= BEGUN && stage > before) {
                    isWaveThere = true;
                    clear = 0;
                    isLast = !(list?.[(stage - BEGUN) * 2 + 1]! > 0);
                } else if (!isWaveThere || !$.isRunning) return;
                else if ($.enemyCount > 0) clear = 0;
                else if (++clear === BEATEN) {
                    isWaveThere = false;
                    const rooms = $.roomsToCharge[_root.activeItem];
                    if (!settings.qualityOfLife || isLast || !(rooms > 0) || !(_root.itemCharge < 1)) return;
                    _root.itemCharge += 1 / rooms;
                    $.chargeFlashTimer = 5;
                    _root.playSound(_root.itemCharge < 1 ? "beep.wav" : "itemrecharge.wav");
                }
            };
        },
    });
}

/**
 * With less than one red heart Isaac wets himself when he comes into a room, and Eve bleeds. The original does not ask for the other hearts,
 * here it only happens with the last half of a heart of any kind.
 */
function onlyLastHalfHeart(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            const {updatePlayer, drawStain} = $;
            let isUpdating = false;
            $.updatePlayer = function () {
                isUpdating = true;
                try {
                    updatePlayer.call($);
                } finally {
                    isUpdating = false;
                }
            };
            $.drawStain = function (x: number, y: number, picture: number, stainScale: number) {
                const {player} = $;
                // every other stain of this script lies beside him
                if (settings.qualityOfLife && isUpdating && x === player.positionX && y === player.positionY) {
                    const red = _root.character === Character.BlueBaby ? 0 : Math.max(0, player.hp);
                    if (red + (_root.soulHearts || 0) + (_root.hasEternalHeart ? 0.5 : 0) > 0.5) return;
                }
                drawStain.call($, x, y, picture, stainScale);
            };
        },
    });
}

/**
 * A new run forgets on which floor the last door to the devil room was. The older versions keep it, so a door of the run before still makes the
 * next ones less likely. The Eternal Edition forgets it itself, there it changes nothing.
 */
function newRunForgetsDevil(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {resetRun} = $;
            $.resetRun = function () {
                resetRun.call($);
                if (settings.qualityOfLife) _root.lastDevilFloor = undefined;
            };
        },
    });
}

/**
 * The shop of the first floor needs no key, like the treasure room there: the original always locks it. Basement XL is the first floor too. The
 * game asks for the same variable after a door was unlocked, so no key is taken either.
 */
function firstShopIsOpen(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {floorNumber, isDoubleFloor} = _root;
            if (settings.qualityOfLife && (floorNumber === 1 || floorNumber === 2 && isDoubleFloor)) _root.shopUnlocked = true;
        },
    });
}

/** An Eternal Fly that circles around its owner. Without the owner it is an attack fly of 20 health, before that nothing can hurt it. */
const isCircling = (thing?: Thing): thing is Thing => thing?.kind === Kind.EternalFly;
/** What may look for a target by itself while it is updated: familiars, tears and bombs, but neither a beam of light nor the fire of a candle. */
const isHunter = (thing?: Thing): boolean => !!thing &&
    // the kind first: a fly would ask itself whether it is dying, see below
    (thing.kind === Kind.Familiar || thing.kind === Kind.Tear || thing.kind === Kind.Bomb && !thing.isLightBeam && !thing.isFlame) && !thing.isEnding;
/** Monstro's Tooth and The High Priestess take whoever has the most health and more than 4. */
const LEAST = 4.01;
/** The size of a fly that has lost its owner, in percent. */
const FREED = 118;

/**
 * Dead Bird, blue flies and other familiars, tears and bombs that seek a monster, Monstro's Tooth and The High Priestess leave an Eternal Fly alone
 * as long as it circles around its owner. The original does not ask whether a target can be hurt, and this fly has 300 health on paper, more than
 * most monsters.
 *
 * Without its owner it blinks red like any other attack fly. So it does in Wrath of the Lamb, in the Eternal Edition it stays white and looks as if
 * nothing could hurt it. Its size and its health stay as they are.
 */
function eternalFlies(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {runGameLogic} = $, known = new WeakSet<Thing>();
            let isUpdating = false;
            const leaveAlone = (fly: Thing) => {
                known.add(fly);
                fly.hp = LEAST;
                // the game says so only after it has appeared
                fly.isInvulnerable = true;
                let {isEnding} = fly;
                // whoever looks for a target leaves out those that are dying
                Object.defineProperty(fly, "isEnding", {
                    configurable: true, enumerable: true,
                    set(x: boolean) {
                        isEnding = x;
                    },
                    get: (): boolean => isEnding || isUpdating && isCircling(fly) && isHunter($.current),
                });
            };
            $.runGameLogic = function () {
                const circling = settings.qualityOfLife ? $.things.filter(isCircling).map(fly => ({fly, white: fly.sprite})) : [];
                if (settings.qualityOfLife) {
                    for (const {fly} of circling) if (!known.has(fly)) leaveAlone(fly);
                    // familiars also follow whom Isaac has hit and who has hit him
                    if (isCircling($.blueFlyTarget)) $.blueFlyTarget = undefined;
                    if (isCircling($.lastFamiliarTarget)) $.lastFamiliarTarget = undefined;
                }
                isUpdating = true;
                try {
                    runGameLogic.call($);
                } finally {
                    isUpdating = false;
                }
                for (const {fly, white} of circling) if (fly.kind === Kind.AttackFly && fly.sprite === white) {
                    $.attachPicture(fly, Kind.AttackFly);
                    fly.sprite._xscale = fly.sprite._yscale = FREED;
                }
            };
        },
    });
}

/** Fistula, large, medium and small. */
const FISTULA = [4215, 4220, 4225];

/**
 * In the first release each of them is two drawings that differ in their place only, 5 pixels, the small one 3.5, and nothing stops the clip: Fistula
 * and all its pieces tremble with every frame. The later versions have Teratoma in the place of the second drawing and stop at the first one, so
 * they do not tremble there. With the setting they do not in the first release either.
 */
function fistulaKeepsStill(): void {
    for (const id of FISTULA) {
        const clip = scripts.clips.get(id);
        if (!clip?.[1]) scripts.clips.set(id, {...clip, 1: $ => settings.qualityOfLife && $.stop()});
    }
}

/** From three Cubes of Meat on they walk on legs of their own, small ones first, and the body without a head has a higher number than both. */
const WALKS = 3, LARGE = 4;
/** Pixels between two stains of its trail. */
const STEP = 6;

/** Meat that walks leaves a trail of blood behind. In the original there is only a small stain now and then, whether it walks or stands. */
function meatLeavesTrail(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {runGameLogic} = $, last = new WeakMap<Thing, [number, number]>();
            $.runGameLogic = function () {
                runGameLogic.call($);
                if (settings.qualityOfLife) for (const meat of $.things) if (meat?.meatLevel >= WALKS && meat.meatLevel <= LARGE) {
                    const {positionX: x, positionY: y} = meat, [x0, y0] = last.get(meat) ?? [x, y];
                    if (!last.has(meat)) last.set(meat, [x, y]);
                    if (Math.hypot(x - x0, y - y0) < STEP) continue;
                    last.set(meat, [x, y]);
                    $.drawStain(x, y, 1 + random(10), (0.3 + Math.random() * 0.25) * (meat.meatLevel === LARGE ? 1.4 : 1));
                }
            };
        },
    });
}

/** The keys on the floor of the first room, the row of them, and how far E moves to the left: to where the Eternal Edition has it. */
const HINT = 6313, isKeys = (y: number): boolean => y > 2400 && y < 2830, TO_THE_MIDDLE = 605;
/** Shift and Ctrl. */
const NO_BOMB = [16, 17];

/**
 * Shift and Ctrl place no bomb, as in the Eternal Edition, and the hint on the floor says only "E". It has never said anything about Ctrl, which
 * empties the pockets now, see drop.ts.
 */
export function bombOnlyOnE(): void {
    if (!settings.qualityOfLife) return;
    const {isDown} = Key, mesh = assets.meshes[HINT], {s} = mesh;
    // nothing else in the game asks for these keys
    Key.isDown = code => !NO_BOMB.includes(Number(code)) && isDown(code);
    mesh.edit = ({vertices, positions}: Geometry) => {
        for (let i = 0, a = STRIDE - 1; a < vertices.length; i += 4, a += STRIDE) {
            const x = positions[i] * s;
            if (!isKeys(positions[i + 1] * s) || x < 5900 || x > 7500) continue;
            if (x < 7040) vertices[a] = 0;
            else positions[i] -= Math.round(TO_THE_MIDDLE / s);
        }
    };
}

/** The frame of `_root` with the credits after Mom. */
const CREDITS = 20;

/** Space skips the credits after Mom too, like those of the other endings. The original only allows it when they were opened from the menu. */
function creditsCanBeSkipped(): void {
    const root = scripts.clips.get(0)!;
    scripts.clips.set(0, {
        ...root,
        1($: Root) {
            root[1].call($, $);
            const {onEnterFrame} = $;
            $.onEnterFrame = function () {
                if (settings.qualityOfLife && $._currentframe === CREDITS) $.canSkipCredits = true;
                onEnterFrame!.call($);
            };
        },
    });
}

export function addComforts(): void {
    secretWaysStay();
    walksWhileLifting();
    wavesCharge();
    onlyLastHalfHeart();
    newRunForgetsDevil();
    firstShopIsOpen();
    eternalFlies();
    fistulaKeepsStill();
    meatLeavesTrail();
    creditsCanBeSkipped();
}
