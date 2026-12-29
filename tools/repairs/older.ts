// The mistakes that only the older versions have, the Eternal Edition has got rid of them.
import type {Thing} from "../../src/game/types";
import {ActiveItem, Boss, Character, Item, Kind, Trinket} from "../../src/game/values";
import type {Version} from "../../src/versions";
import {enter, level, press, script, start, step} from "../bot";
import {act, beside, clear, count, create, heard, inScript, instead, room, root, secretDoor, wait, withTrinkets, type Check} from "./helpers";

/** The arrow keys. */
const LEFT = 37, RIGHT = 39;
const OLDER: Version[] = ["original", "wotl"], WOTL: Version[] = ["wotl"], FIRST: Version[] = ["original"];

/** Gives Isaac items for the time of `run`. */
function withItems<T>(items: number[], run: () => T): T {
    for (const i of items) root().itemCounts[i] = room().itemCounts[i] = 1;
    try {
        return run();
    } finally {
        for (const i of items) root().itemCounts[i] = room().itemCounts[i] = 0;
    }
}

/** A floor again and again: how many of them are as `test` says. */
async function floors(n: number, chapter: number, test: () => boolean): Promise<number> {
    let hits = 0;
    for (let i = 0; i < n; i++) {
        await level(chapter);
        if (test()) hits++;
    }
    return hits;
}

const near = (a: Thing, b: Thing, distance: number) => Math.hypot(a.positionX - b.positionX, a.positionY - b.positionY) < distance;

export const older: Check[] = [{
    name: "1up!: the room where Isaac died is still done, without monsters and with some",
    in: OLDER,
    setting: "questionableFixes",
    measure: async () => {
        const done: boolean[] = [];
        for (const monsters of [0, 2]) {
            await level(2);
            const [cell] = beside();
            root().previousRoom = root().currentRoom;
            enter(cell);
            clear();
            step(40);
            root().itemCounts[Item.OneUp] = 1;
            for (let i = 0; i < monsters; i++) create(Kind.Gaper, 320, 200 + i * 60);
            step(2);
            root().visitedRooms[cell] = true;
            script(() => {
                room().player.isEnding = true;
                room().gameOverTimer = 60;
            });
            done.push(!!root().visitedRooms[cell]);
        }
        return done.join();
    },
    original: v => v === "false,false", repaired: v => v === "true,false",
}, {
    name: "whoever can not pay the devil dies",
    in: OLDER,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const {player} = room(), good = create(5.15, 320, 200), {soulHearts, devilDealCount} = root(), lunch = root().itemCounts[Item.Lunch];
        const isDead = inScript(r => {
            const {isDevilRoom} = r;
            good.sprite.sprite.gotoAndStop(10);
            good.item = Item.TheInnerEye;
            player.hp = player.maxHp = 1;
            root().soulHearts = 6;
            Object.assign(r, {isDevilRoom: true, lowerThing: player, higherThing: good});
            r.handleContact();
            r.isDevilRoom = isDevilRoom;
            return !!player.isEnding;
        });
        Object.assign(player, {isEnding: false, hp: 3});
        Object.assign(root(), {soulHearts, devilDealCount});
        root().itemCounts[Item.Lunch] = room().itemCounts[Item.Lunch] = lunch;
        return isDead;
    },
    original: v => v === false, repaired: v => v === true,
}, {
    name: "a block that comes later is an obstacle",
    in: OLDER,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        return inScript(r => {
            const tile = r.getTileAt(320, 200);
            r.tileValues[tile] = r.solidTiles[tile] = 0;
            r.placeBlock("locktile", tile, false);
            return r.solidTiles[tile];
        });
    },
    original: v => v === 0, repaired: v => v === 1.5,
}, {
    name: "damage of a tear with Chocolate Milk that nobody has charged",
    in: OLDER,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        return withItems([Item.ChocolateMilk], () => inScript(r => {
            r.chargeStartFrame = undefined;
            return Math.round(r.getTearDamage() * 10) / 10;
        }));
    },
    original: v => Number.isNaN(v), repaired: v => v > 0,
}, {
    name: "scythes of Death that appear beside Isaac, of 160 calls",
    in: OLDER,
    setting: "questionableFixes",
    measure: async () => {
        await level(5);
        clear();
        const death = create(Kind.Death, 320, 160);
        // he has to appear first
        wait(60, 320, 400, () => {});
        let hits = 0;
        for (let n = 0; n < 160; n++) {
            const before = new Set(room().things);
            Object.assign(room().player, {positionX: 320, positionY: 400});
            script(() => {
                for (const t of room().things) if (t.isScythe) t.isFinished = true;
                Object.assign(death, {championType: 0, positionX: 320, positionY: 160, hp: death.maxHp});
                death.sprite.gotoAndStop(5);
                death.sprite.sprite.gotoAndStop(19);
            });
            wait(1, 320, 400, () => {});
            hits += room().things.filter(t => !before.has(t) && t.isScythe && !t.isFinished && near(t, room().player, 130)).length;
        }
        return hits;
    },
    original: v => v > 0, repaired: v => v === 0,
}, {
    name: "pill for Explosive Diarrhea, in 1000",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        return count(1000, () => {
            root().pillEffects = [];
            root().heldPillOrCard = 1;
            room().choosePillEffect();
            return room().tmp1 === 3;
        });
    },
    original: v => v === 0, repaired: v => v > 0,
}, {
    name: "rewards that Rusted Key turns into a locked chest, in 1000",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        let chests = 0;
        await withTrinkets([Trinket.RustedKey], () => {
            chests = count(1000, () => {
                room().tmp2 = 0;
                room().pickTrinketDrop(false);
                return room().tmp2 === 5.06;
            });
        });
        return chests;
    },
    original: v => v === 0, repaired: v => v > 0,
}, {
    name: "throw for the reward of a room with a luck of -20",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        let luck: number | undefined;
        // some rooms have no reward
        for (let i = 0; i < 10 && luck === undefined; i++) {
            await level(2);
            const [cell] = beside();
            enter(cell);
            create(Kind.Gaper, 320, 200);
            await instead("pickTrinketDrop", (original, boosted) => {
                if (!boosted) luck ??= room().tmp1;
                original(boosted);
            }, () => {
                step(40);
                root().luck = -20;
                clear();
                step(10);
            });
        }
        root().luck = 0;
        return luck === undefined ? "no reward" : luck > 1 ? "above every threshold" : luck < 0 ? "below every threshold" : luck;
    },
    original: v => v === "above every threshold", repaired: v => v === "below every threshold",
}, {
    name: "speed that SMB Super Fan brings",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        step(2);
        const before = root().playerSpeed;
        return withItems([Item.SMBSuperFan], () => {
            step(2);
            return Math.round((root().playerSpeed - before) * 100) / 100;
        });
    },
    original: v => v < 0, repaired: v => v > 0,
}, {
    name: "Pride, hurt by a bomb of Dr. Fetus alone, with Mr. Mega",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        const isHurt: boolean[] = [];
        for (const items of [[Item.DrFetus], [Item.DrFetus, Item.MrMega]]) {
            await level(2);
            clear();
            const pride = create(Kind.Pride, 330, 280, {hp: 1e4, maxHp: 1e4});
            for (const i of items) root().itemCounts[i] = room().itemCounts[i] = 1;
            for (let n = 0; n < 3; n++) {
                wait(30, 200, 280, () => {});
                await press(39, 2, 0);
                wait(60, 200, 280, () => Object.assign(pride, {positionX: 330, positionY: 280}));
            }
            for (const i of items) root().itemCounts[i] = room().itemCounts[i] = 0;
            isHurt.push(pride.hp < 1e4);
        }
        return isHurt.join();
    },
    original: v => v === "true,false", repaired: v => v === "true,true",
}, {
    name: "times that Mom's Heart screams at the beginning of the last phase",
    in: WOTL,
    setting: "fixBugs",
    measure: async () => {
        await level(8);
        clear();
        const heart = create(Kind.MomsHeart, 320, 200, {hp: 1000, maxHp: 1000});
        step(20);
        return heard(() => {
            script(() => {
                heart.sprite.gotoAndStop(5);
                heart.hp = 10;
            });
            wait(60, 320, 400, () => heart.hp = 10);
        }).filter(name => name === "heartout.wav").length;
    },
    original: v => v > 5, repaired: v => v === 1,
}, {
    name: "eyes that Peep loses if one hit takes two phases",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        script(() => {
            room().bossVariant = 0;
            root().peepEyeState = 1;
        });
        const peep = create(Kind.Peep, 320, 200, {championType: 0});
        script(() => peep.championType = 0);
        step(35);
        const few = peep.hp * 0.2;
        const eyes = new Set<Thing>();
        wait(60, 320, 400, () => {
            peep.hp = few;
            for (const t of room().things) if (t.kind === Kind.BoomFly && t.altState) eyes.add(t);
        });
        return eyes.size;
    },
    original: v => v === 1, repaired: v => v === 2,
}, {
    name: "hits that ??? survives with half a soul heart and an eternal one",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        const character = root().character;
        root().character = Character.BlueBaby;
        step(5);
        root().soulHearts = 0.5;
        root().hasEternalHeart = true;
        room().player.hp = 0;
        let hits = 0;
        for (; hits < 5; hits++) {
            script(() => {
                room().invulnerableUntil = -100;
                room().current = room().player;
                room().hurtPlayer(0.5, 5, false);
            });
            step(20);
            if (room().player.isEnding) break;
        }
        root().character = character;
        return hits;
    },
    original: v => v === 0, repaired: v => v === 1,
}, {
    name: "Cursed Skull brings ??? away with three soul hearts, with the last half",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        const away: boolean[] = [];
        for (const hearts of [3, 0.5]) await withTrinkets([Trinket.CursedSkull], () => instead("startTeleport", () => away[away.length - 1] = true, () => {
            away.push(false);
            script(() => {
                const r = room();
                Object.assign(r.player, {maxHp: 0, hp: 0.5});
                root().soulHearts = hearts + 0.5;
                r.invulnerableUntil = -100;
                r.current = r.player;
                r.hurtPlayer(0.5, 5, false);
            });
        }));
        return away.join();
    },
    original: v => v === "true,true", repaired: v => v === "false,true",
}, {
    name: "door from the challenge room to the secret room with X-Ray Vision",
    in: WOTL,
    setting: "questionableFixes",
    measure: () => secretDoor("secretRoom"),
    original: v => v === "open", repaired: v => v === "closed",
}, {
    name: "Isaac on a web, wounded by creep, by the web alone",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        const wounds: boolean[] = [];
        for (const isWet of [true, false]) await instead("touchesCreep", () => isWet, () => {
            script(() => {
                const r = room(), tile = r.getTileAt(300, 260);
                r.tileValues[tile] = 0.99;
                r.webCells[tile] = 1;
                Object.assign(r, {hasCreatedEffect: true, blackBloodMode: 0, puddlesSlowPlayer: false});
                Object.assign(r.player, {positionX: 320, positionY: 280});
                root().soulHearts = 0;
            });
            let isHurt = false;
            for (let i = 0; i < 20; i++) {
                room().invulnerableUntil = -100;
                wait(1, 320, 280, () => isHurt ||= room().player.hp < room().player.maxHp);
            }
            wounds.push(isHurt);
        });
        return wounds.join();
    },
    original: v => v === "false,false", repaired: v => v === "true,false",
}, {
    name: "searches of a knight on the left side that find no way, of 1000",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        script(() => room().tileValues.forEach((v, i) => v > 0.3 && v < 1.5 && (room().tileValues[i] = 0)));
        const knight = create(Kind.Knight, 60, 280);
        return count(1000, () => {
            Object.assign(knight, {positionX: 60, positionY: 280, lastDirection: -5, aimX: undefined, aimY: undefined});
            act(knight, () => room().pickStraightRun());
            return knight.aimX === undefined;
        });
    },
    original: v => v > 100, repaired: v => v < 20,
}, {
    name: "rubble of a rock falls into the pit behind it: right, left, down, up",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        return inScript(r => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => {
            const cell = (n: number) => r.getTileAt(320 + x * n * r.tileSize, 280 + y * n * r.tileSize);
            r.getTilePosition(cell(0));
            Object.assign(r.player, {positionX: r.vectorX, positionY: r.vectorY, velocityX: x * 5, velocityY: y * 5});
            r.tileValues[cell(1)] = 1;
            r.tileValues[cell(2)] = 3;
            root().holdsNotchedAxe = true;
            act(r.player, () => r.interactWithTileAhead());
            const isFilled = r.tileValues[cell(2)] === 0;
            r.tileValues[cell(1)] = r.tileValues[cell(2)] = 0;
            root().holdsNotchedAxe = false;
            return isFilled ? 1 : 0;
        }).join());
    },
    original: v => v !== "1,1,1,1", repaired: v => v === "1,1,1,1",
}, {
    name: "A Pony and White Pony in the first second of a room",
    in: WOTL,
    setting: "questionableFixes",
    measure: async () => {
        const runs: string[] = [];
        for (const pony of [ActiveItem.APony, ActiveItem.WhitePony]) {
            await level(2);
            enter(beside()[0]);
            script(() => {
                root().activeItem = pony;
                root().itemCharge = 1;
                room().player.velocityX = 5;
            });
            await press(32, 3, 0);
            runs.push(root().itemCharge < 1 ? "charges" : "stands");
        }
        root().activeItem = 0;
        return runs.join();
    },
    original: v => v === "charges,stands", repaired: v => v === "charges,charges",
}, {
    name: "a locked chest and another one, touched together: which are open with one key",
    in: FIRST,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        const orders: string[] = [];
        // the newest one is touched first
        for (const kinds of [[5.05, 5.06], [5.06, 5.05]]) {
            clear();
            root().keys = 0;
            const chests = kinds.map(kind => create(kind, 200, 200));
            step(40);
            root().keys = 1;
            const locked = chests[kinds.indexOf(5.06)];
            for (let i = 0; i < 10 && root().keys; i++) wait(1, 200, 200, () => {});
            orders.push(`${root().keys ? "key left" : "key gone"} ${locked.isEmpty ? "open" : "locked"}`);
        }
        return orders.join();
    },
    original: v => v.includes("key gone locked"), repaired: v => !v.includes("key gone locked"),
}, {
    name: "item of the Headless Horseman with Little C.H.A.D. and with A Pony",
    in: FIRST,
    setting: "questionableFixes",
    measure: async () => {
        await level(3);
        root().bossNumber = Boss.HeadlessHorseman;
        const cell = root().currentRoom, bossRoom = root().bossRoom;
        root().bossRoom = cell;
        const ponies = [Item.LittleChad, Item.APony].map(item => withItems([item], () => inScript(r => r.pickItem() === Item.APony ? "A Pony" : "another")));
        root().bossRoom = bossRoom;
        return ponies.join();
    },
    original: v => v === "another,A Pony", repaired: v => v === "A Pony,another",
}, {
    name: "blanks of a slot machine with Lucky Foot, with Bob's Rotten Head, of 300",
    in: FIRST,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const machine = create(5.08, 320, 200, {subtype: 0});
        step(20);
        return [Item.LuckyFoot, Item.BobsRottenHead].map(item => withItems([item], () => {
            let blanks = 0;
            for (let i = 0; i < 300; i++) {
                script(() => {
                    Object.assign(machine, {isInUse: true, isBroken: false, isEmpty: true, wtf: false, isEnding: false, isFinished: false});
                    room().openingContainer = undefined;
                    machine.sprite.sprite.gotoAndStop(2);
                    machine.sprite.sprite.sprite.gotoAndStop(machine.sprite.sprite.sprite._totalframes);
                });
                if (machine.sprite.sprite._currentframe > 18 && machine.sprite.sprite._currentframe < 30) blanks++;
            }
            return blanks;
        })).join();
    },
    original: v => /^[1-9]\d*,0$/.test(v), repaired: v => /^0,[1-9]\d*$/.test(v),
}, {
    name: "sounds of a shot of the stone faces",
    in: FIRST,
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        return heard(() => shoot(Kind.StoneGrimace)).length;
    },
    original: v => v === 2, repaired: v => v === 1,
}, {
    name: "blood bank in the Womb with one red heart and three soul hearts",
    in: FIRST,
    setting: "questionableFixes",
    measure: async () => {
        await level(7);
        clear();
        const bank = create(5.08, 200, 200, {subtype: 1});
        step(20);
        script(() => {
            room().player.hp = 1;
            root().soulHearts = 3;
            room().invulnerableUntil = -100;
            const r = room();
            Object.assign(r.player, {positionX: 200, positionY: 200});
            Object.assign(bank, {positionX: 200, positionY: 200, isInUse: false, isBroken: false});
        });
        for (let i = 0; i < 30 && !bank.isInUse; i++) script(() => Object.assign(room().player, {positionX: bank.positionX, positionY: bank.positionY + 10}));
        return !bank.isInUse ? "not used" : room().player.isEnding ? "dies" : `lives with ${room().player.hp}`;
    },
    original: v => v === "dies", repaired: v => v === "lives with 0.5",
}, {
    name: "coins lost by a shot of Greed that does not hurt, by one that does",
    in: FIRST,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        return [1e6, -100].map(until => {
            script(() => {
                root().coins = 20;
                root().playerHp = 1000;
                Object.assign(room(), {invulnerableUntil: until, pickupToDrop: false});
                Object.assign(room().player, {positionX: 320, positionY: 280});
                room().createThing(320, 280, 0, 0, 0, 0, Kind.EnemyShot, Kind.Greed);
            });
            step(4);
            return root().coins < 20 ? 1 : 0;
        }).join();
    },
    original: v => v === "1,1", repaired: v => v === "0,1",
}, {
    name: "health that Mom loses by her own foot beside an open door, in percent",
    in: FIRST,
    setting: "questionableFixes",
    measure: async () => {
        await level(6);
        script(() => root().bossNumber = Boss.Mom);
        root().visitedRooms = [];
        enter(root().bossRoom!);
        for (let i = 0; i < 40 && !(room()?.momParts?.length > 4); i++) await press(32, 3, 10);
        const parts = () => room().things.filter(t => t.kind === Kind.Mom && !t.weapon), foot = room().momParts?.[2], door = room().momParts?.[0];
        if (!foot || !door) return `no Mom: ${root()._currentframe} ${room()?.things.map(t => t.kind)}`;
        const health = () => Math.min(...parts().map(t => t.hp)), before = health();
        // in the first frames she closes them again
        while (room().roomFrame < 25) step();
        for (let i = 0; i < 3; i++) script(() => door.sprite.gotoAndStop(2));
        script(() => {
            door.sprite.gotoAndStop(2);
            Object.assign(foot, {positionX: door.positionX, positionY: door.positionY + 20, aimX: door.positionX, aimY: door.positionY + 20, stompFrame: 3});
        });
        step(3);
        return Math.round((1 - health() / before) * 100);
    },
    original: v => v > 20, repaired: v => v === 0,
}, {
    name: "floors whose first dead end is a special room, of 25",
    in: FIRST,
    setting: "questionableFixes",
    measure: () => floors(25, 2, () => {
        const r = root();
        return [r.shopRoom, r.treasureRoom, r.miniBossRoom, r.challengeRoom, r.arcadeRoom].includes(room().deadEnds[0]);
    }),
    original: v => v === 0, repaired: v => v > 0,
}, {
    name: "tiles on the map with the Treasure Map, frame by frame in a new room",
    in: OLDER,
    setting: "fixBugs",
    measure: async () => {
        await level(2);
        // some floors have the curse with which the map shows nothing but one tile
        root().hasDarknessCurse = false;
        const map: any = root().minimapBitmap, {fillRect, draw} = map, [cell, next] = beside();
        let tiles = 0;
        map.fillRect = (...a: any[]) => (tiles = 0, fillRect.apply(map, a));
        map.draw = (...a: any[]) => (tiles++, draw.apply(map, a));
        try {
            return withItems([Item.TreasureMap], () => {
                // all that is beside the two rooms is known by then
                for (const at of [next, cell]) {
                    enter(at);
                    step(5);
                }
                script(() => {
                    room().hidePlayerThings();
                    room().leaveRoom();
                    root().currentRoom = next;
                    root().gotoAndStop("reset");
                });
                return Array.from({length: 5}, () => (step(1), tiles));
            });
        } finally {
            delete map.fillRect;
            delete map.draw;
        }
    },
    original: v => v[0] < v[4], repaired: v => v[0] > 3 && v.every((n: number) => n === v[0]),
}, {
    name: "an arrow key on the page of the found secrets",
    in: OLDER,
    setting: "fixBugs",
    measure: async () => {
        script(() => {
            room().leaveRoom();
            root().gotoAndStop("menu");
        });
        step(30);
        const page = root().mainMenu.menuPages, {foundSecrets} = root(), before = [...foundSecrets];
        foundSecrets.splice(0, Infinity, 1, 2, 3, 4, 5, 6, 7);
        page.page = 1;
        step(60);
        page.toggleSecrets();
        step(60);
        const seen: number[] = [];
        for (const key of [RIGHT, RIGHT, LEFT]) {
            await press(key, 2, 20);
            seen.push(page.secretIndex);
        }
        foundSecrets.splice(0, Infinity, ...before);
        page.page = -1;
        step(30);
        await start();
        return seen.join();
    },
    original: v => v === "2,4,2", repaired: v => v === "1,2,1",
}, {
    // runs the first script of the game once more, so it is the last one
    name: "line under the name of Sacred Heart and of MEAT!",
    in: WOTL,
    setting: "fixBugs",
    measure: async () => {
        const scripts = (await import("../../src/game/wotl/root")).root, stage = Object.create(root());
        scripts[1](stage);
        return [182, 193].map(item => stage.itemSubtitles[item]).join();
    },
    original: v => v === "Tears Up,Tears + HP Up", repaired: v => v === "Dmg + Homing,Dmg + HP Up",
}];

/** A shot of this monster. */
function shoot(shooter: number): void {
    script(() => room().createThing(320, 200, 0, 0, 0, 0, Kind.EnemyShot, shooter));
}
