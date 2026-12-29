// The mistakes that came to light by comparing the versions, the ones the Eternal Edition still has. Some are in the older versions too.
import type {Thing} from "../../src/game/types";
import {ActiveItem, Character, Item, Kind, Trinket} from "../../src/game/values";
import {enter, level, script, step} from "../bot";
import {ALWAYS, SINCE_WOTL, act, beside, clear, count, create, heard, inScript, instead, rolled, room, root, secretDoor, wait, withTrinkets, type Check} from "./helpers";

export const found: Check[] = [{
    name: "door from the challenge room to the super secret room with X-Ray Vision",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: () => secretDoor("superSecretRoom"),
    original: v => v === "open", repaired: v => v === "closed",
}, {
    name: "ways of Larry Jr. beyond the free tiles before him, of 1000",
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        const larry = create(Kind.LarryJr, 440, 280);
        return count(1000, () => {
            // he comes from the right, where the way is the longest
            Object.assign(larry, {positionX: 160, positionY: 280, lastDirection: 3, directionBefore: 3, aimX: undefined, aimY: undefined});
            act(larry, () => room().pickStraightRun());
            const r = room(), free = r.tmp8[r.tmp6];
            return larry.aimX !== undefined && Math.hypot(larry.aimX - 160, larry.aimY! - 280) > (free + 0.6) * r.tileSize;
        });
    },
    original: v => v > 0, repaired: v => v === 0,
}, {
    name: "a charge ends where it began",
    in: ALWAYS,
    setting: "questionableFixes",
    measure: async () => {
        await level(4);
        const off: number[] = [];
        // the frame of the charge, and whether he crosses the screen before
        for (const [kind, charge] of [[Kind.War, 8], [Kind.HorsemanHead, 6]]) for (const crossings of [0, 1]) {
            clear();
            const horseman = create(kind, 320, 250, {hp: 1e6, maxHp: 1e6}), begin = 450;
            step(30);
            script(() => {
                horseman.sprite.gotoAndStop(charge);
                act(horseman, () => room().faceSideways(100));
                Object.assign(horseman, {positionX: 30, positionY: 250, aimX: begin, aimY: 250, chargeState: crossings, isTangible: true, _visible: true});
            });
            for (let i = 0; i < 120 && horseman.sprite?._currentframe === charge; i++) wait(1, 320, 400, () => {});
            off.push(Math.round(horseman.positionX - begin));
        }
        return off.join();
    },
    original: v => v.split(",").every((n: string) => Math.abs(+n) > 100), repaired: v => v.split(",").every((n: string) => Math.abs(+n) < 40),
}, {
    name: "monsters mark their tile as taken",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        const charger = create(Kind.Charger, 320, 280);
        return inScript(r => {
            const tile = r.getTileAt(320, 280);
            r.tileValues[tile] = 0;
            r.markTile(charger);
            return r.tileValues[tile];
        });
    },
    original: v => v === 0, repaired: v => v === 0.9,
}, {
    name: "pill for the tears without the PHD, in 1000",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        root().heldPillOrCard = 1;
        return Math.round(count(20000, () => {
            root().pillEffects = [];
            room().choosePillEffect();
            return Math.floor(room().tmp1 as number) === 9;
        }) / 20);
    },
    // 168 and 75 by the chances in the script
    original: v => v > 130, repaired: v => v < 100,
}, {
    name: "Shoop da Whoop! with Brimstone, times the damage of a tear",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        return inScript(r => {
            r.itemCounts[Item.Brimstone] = 1;
            r.isBrimstone = false;
            r.fireLaser(r.player, false, true);
            const times = r.laserDamage / r.getTearDamage();
            r.itemCounts[Item.Brimstone] = 0;
            return Math.round(times * 10) / 10;
        });
    },
    original: v => v === 1, repaired: v => v === 3,
}, {
    name: "flies of The Husk that stay with him",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(4);
        clear();
        const husk = create(Kind.DukeOfFlies, 320, 220);
        return inScript(r => {
            r.bossVariant = 1;
            const before = new Set(r.things);
            act(husk, () => {
                husk.sprite.gotoAndStop(5);
                husk.sprite.sprite.gotoAndStop(19);
                rolled(0.3, () => r.updateGemini());
            });
            const flies = r.things.filter(t => !before.has(t) && t.kind === Kind.AttackFly);
            return `${flies.filter(t => t.orbitsDuke).length} of ${flies.length}`;
        });
    },
    original: v => v === "0 of 2", repaired: v => v === "2 of 2",
}, {
    name: "golden poops and poops with a fly, before and after Isaac has left the room",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    // a plan with sixteen poops
    measure: () => blocksAgain(7, t => t.isGolden ? "golden" : t.isFlyPoop ? "fly" : "", ["golden", "fly"]),
    original: v => v === "others", repaired: v => v === "the same",
}, {
    name: "red fires, before and after Isaac has left the room",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    // a plan with four fires
    measure: () => blocksAgain(33, t => t.name === "fireblock2" ? "red" : "", ["red"]),
    original: v => v === "others", repaired: v => v === "the same",
}, {
    name: "Daddy Long Legs can be hit at the beginning of action 6",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(3);
        clear();
        const daddy = create(Kind.DaddyLongLegs, 320, 220);
        step(3);
        return inScript(r => {
            act(daddy, () => {
                daddy.sprite.gotoAndStop(6);
                daddy.sprite.sprite.gotoAndStop(2);
                r.updateBoilsAndBosses();
            });
            return !!daddy.isTangible;
        });
    },
    original: v => v === false, repaired: v => v === true,
}, {
    name: "the brother of The Blighted Ovum gives up without a laser",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        script(() => {
            Object.assign(room().createThing(320, 220, 0, 0, 0, 0, Kind.Gemini), {hp: 1e6, maxHp: 1e6, championType: 0});
            // the brother comes only in the first seconds
            Object.assign(room(), {bossVariant: 2, roomFrame: 20});
        });
        step(60);
        const small = room().things.find(t => t.kind === Kind.Gemini && t.altState);
        if (!small) return "no brother";
        let rests = 0, before = 0, frame = 0;
        for (let i = 0; i < 1500; i++) {
            wait(1, 320, 400, () => {});
            if (frame !== 12 && small.fire > 50 && before < -180) rests++;
            frame = small.sprite._currentframe;
            before = small.fire;
        }
        return rests;
    },
    original: v => v === 0, repaired: v => v > 0,
}, {
    name: "Ultra Pride is only used up by a floor with a room for a mini-boss",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        let lost = 0;
        for (let n = 0; n < 60; n++) {
            root().ultraPrideMet = false;
            await level(4);
            if (root().ultraPrideMet && root().miniBossRoom === undefined) lost++;
        }
        return lost;
    },
    original: v => v > 0, repaired: v => v === 0,
}, {
    name: "flies around a monster fly in the direction of their number",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        const owner = create(Kind.Maw, 320, 220);
        return inScript(r => {
            // as a champion the monster may have one of its own already
            const before = new Set(r.things);
            r.eternalFlyCount = 1;
            r.addEternalFly(owner);
            r.addEternalFly(owner);
            return r.things.filter(t => !before.has(t) && t.linked === owner).map(fly => {
                const angles = [0, 1].map(later => {
                    r.roomFrame += later;
                    act(fly, () => r.updateEnemyGroups ? r.updateEnemyGroups() : r.updateSpidersAndSplitter());
                    r.roomFrame -= later;
                    return Math.atan2(fly.aimX - owner.positionX, fly.aimY - owner.positionY);
                });
                return Math.sin(angles[1] - angles[0]) > 0 ? "left" : "right";
            }).join();
        });
    },
    original: v => v === "left,left", repaired: v => v === "left,right",
}, {
    name: "Whore of Babylon, picked up with half a heart",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        script(() => {
            root().itemCounts[Item.WhoreOfBabylon] = 0;
            room().higherThing = create1(Item.WhoreOfBabylon);
            room().collectItem();
        });
        step(3);
        // the strength is there from the next hit on, if the room does not hold it for active already
        const isWaiting = !room().itemCounts[Item.WhoreOfBabylon];
        root().itemCounts[Item.WhoreOfBabylon] = room().itemCounts[Item.WhoreOfBabylon] = 0;
        return isWaiting;
    },
    original: v => v === false, repaired: v => v === true,
}, {
    name: "sound of the item of the first boss",
    in: SINCE_WOTL,
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        clear();
        const {bossRoom, firstBossRoom} = root();
        root().bossRoom = 99;
        root().firstBossRoom = root().currentRoom;
        const names = inScript(r => {
            r.roomFrame = 100;
            r.higherThing = create1(Item.Lunch);
            return heard(() => r.collectItem());
        });
        Object.assign(root(), {bossRoom, firstBossRoom});
        return names.find(n => /^(Powerup|Choir)/.test(n));
    },
    original: v => v === "Choir_unlock.wav", repaired: v => v === "Powerup2.mp",
}, {
    name: "Cursed Skull, hit in the first room of the way",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        let target: number | undefined;
        await withTrinkets([Trinket.CursedSkull], () => {
            script(() => {
                root().previousRoom = undefined!;
                root().soulHearts = 0;
                room().player.hp = 1;
                room().invulnerableUntil = -100;
                room().current = room().player;
                room().hurtPlayer(0.5, 200, false);
                target = room().teleportTarget;
                room().player.hp = room().player.maxHp;
            });
        });
        return target ?? "nowhere";
    },
    original: v => v === "nowhere", repaired: v => v === 35,
}, {
    name: "Pinky Eye with Technology, frames in 1000 with a poisoned laser",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        let poisoned = 0;
        root().itemCounts[Item.Technology] = room().itemCounts[Item.Technology] = 1;
        await withTrinkets([Trinket.PinkyEye], () => {
            for (let i = 0; i < 1000; i++) {
                step();
                if (room().itemCounts[Item.TheCommonCold]! > 0) poisoned++;
            }
        });
        root().itemCounts[Item.Technology] = room().itemCounts[Item.Technology] = 0;
        return poisoned;
    },
    original: v => v === 0, repaired: v => v > 50 && v < 200,
}, {
    name: "hearts of the first boss of a double floor",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const {bossRoom, firstBossRoom} = root();
        root().bossRoom = 99;
        root().firstBossRoom = root().currentRoom;
        const boss = create(Kind.Monstro, 320, 220);
        const hearts = inScript(r => {
            Object.assign(boss, {isLivingBoss: true, isEnding: true, dropsBossHeart: false, isEternal: false, miniBossLevel: false});
            r.bossesLeft = 1;
            r.bossHeartDropped = false;
            const before = new Set(r.things);
            r.prepareThingsUpdate();
            return r.things.filter(t => !before.has(t) && t.kind === Kind.Pickup).length;
        });
        Object.assign(root(), {bossRoom, firstBossRoom});
        return hearts;
    },
    original: v => v === 0, repaired: v => v > 0,
}, {
    name: "White Pony runs on the spot like A Pony",
    in: SINCE_WOTL,
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        clear();
        const frames = [ActiveItem.APony, ActiveItem.WhitePony].map(pony => {
            root().activeItem = pony;
            wait(5, 320, 280, () => {});
            script(() => room().player.sprite.body.sprite.gotoAndStop(3));
            wait(3, 320, 280, () => {});
            return room().player.sprite.body.sprite._currentframe;
        });
        root().activeItem = 0;
        return frames.join();
    },
    original: v => v === "3,1", repaired: v => v === "3,3",
}, {
    name: "Guppy's Tail in red chests without its unlock, in 24 items",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        root().unlocks = [];
        let tails = 0, items = 0;
        for (let i = 0; i < 700 && items < 24; i++) {
            const chest = create(Kind.Pickup, 320, 200, {c2: true});
            script(() => room().openingContainer = chest);
            for (const t of room().things) if (t.altState && t.item) {
                items++;
                if (t.item === Item.GuppysTail) tails++;
            }
            script(() => room().things.forEach(t => t !== room().player && (t.isFinished = true)));
        }
        return items < 20 ? `only ${items}` : tails;
    },
    original: v => v > 0, repaired: v => v === 0,
}, {
    name: "an item of the angel room does not come twice",
    in: SINCE_WOTL,
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        root().angelPool = [Item.TheHalo, Item.TheBible, Item.Rosary, Item.HolyGrail];
        const before = root().angelPool.length;
        const hadAngelRoom = root().hasAngelRoom, wasDevilRoom = room().isDevilRoom;
        script(() => {
            root().hasAngelRoom = true;
            room().isDevilRoom = true;
            room().pickItem();
        });
        root().hasAngelRoom = hadAngelRoom;
        room().isDevilRoom = wasDevilRoom;
        return before - root().angelPool.length;
    },
    original: v => v === 0, repaired: v => v === 1,
}, {
    name: "largest bonus against eternal monsters after 430 frames",
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        const gaper = create(Kind.Gaper, 320, 220, {isEternal: true, hp: 1e6, maxHp: 1e6});
        return inScript(r => {
            const frame = r.roomFrame, [first, later] = [100, 500].map(at => {
                r.roomFrame = at;
                r.nextHitCountFrame = 1000;
                gaper.hp = 1000;
                rolled(0.999, () => r.hurtThing(gaper, 10));
                return 1000 - gaper.hp;
            });
            r.roomFrame = frame;
            return Math.round(later / first * 100) / 100;
        });
    },
    original: v => v === 1.75, repaired: v => v > 1.06 && v < 1.08,
}, {
    name: "Cursed Skull for ??? with half a soul heart left",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const {player} = room(), {hp, maxHp} = player, {soulHearts} = root();
        let teleports = 0;
        await withTrinkets([Trinket.CursedSkull], () => instead("startTeleport", () => teleports++, () => script(() => {
            const r = room();
            player.hp = player.maxHp = 0;
            root().soulHearts = 1;
            r.invulnerableUntil = -100;
            r.current = player;
            r.hurtPlayer(0.5, 200, false);
            player.sprite.gotoAndStop(1);
            Object.assign(player, {hp, maxHp});
            root().soulHearts = soulHearts;
        })));
        return teleports;
    },
    original: v => v === 0, repaired: v => v === 1,
}, {
    name: "Chocolate Milk, damage of a charge that began in the room before",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        return inScript(r => {
            r.itemCounts[Item.ChocolateMilk] = 1;
            const before = r.chargeStartFrame, [none, charged] = [undefined, r.roomFrame - 60].map(start => {
                // the game sets a negative frame for a charge that comes through the door
                r.chargeStartFrame = start as number;
                if (start !== undefined) {
                    r.chargeStartFrame = -20;
                    r.roomFrame = 40;
                }
                return r.getTearDamage();
            });
            r.chargeStartFrame = before;
            r.itemCounts[Item.ChocolateMilk] = 0;
            return charged > none;
        });
    },
    original: v => v === false, repaired: v => v === true,
}, {
    name: "soul hearts given by a deal with the devil while nothing hurts Isaac",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const {player} = room(), {hp, maxHp} = player;
        const good = create(5.15, 320, 200);
        return inScript(r => {
            const {isDevilRoom, shieldTimer} = r, {soulHearts, devilDealCount} = root();
            good.sprite.sprite.gotoAndStop(10);
            good.item = Item.Lunch;
            player.hp = player.maxHp = 6;
            root().soulHearts = 0;
            r.isDevilRoom = true;
            r.shieldTimer = 100;
            r.lowerThing = player;
            r.higherThing = good;
            r.handleContact();
            const given = root().soulHearts;
            Object.assign(r, {isDevilRoom, shieldTimer});
            Object.assign(root(), {soulHearts, devilDealCount});
            Object.assign(player, {hp, maxHp});
            return given;
        });
    },
    original: v => v === 1, repaired: v => v === 0,
}, {
    name: "1up! brings Isaac back with a heart if he had no room for one",
    in: ALWAYS,
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        const [cell] = beside(), lunch = root().itemCounts[Item.Lunch] || 0, dinner = root().itemCounts[Item.Dinner] || 0;
        root().previousRoom = root().currentRoom;
        enter(cell);
        clear();
        step(40);
        root().itemCounts[Item.OneUp] = 1;
        script(() => {
            const {player} = room();
            root().itemCounts[Item.Lunch] = room().itemCounts[Item.Lunch] = lunch - player.maxHp;
            Object.assign(player, {maxHp: 0, isEnding: true});
            room().gameOverTimer = 60;
        });
        step(30);
        const {maxHp} = room().player;
        root().itemCounts[Item.Lunch] = room().itemCounts[Item.Lunch] = lunch;
        root().itemCounts[Item.Dinner] = room().itemCounts[Item.Dinner] = dinner;
        return maxHp;
    },
    original: v => v === 0, repaired: v => v === 1,
}, {
    name: "more strength never makes the tears weaker",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        return inScript(r => {
            const {razorBonus} = r, {isHardMode} = root();
            let last = 0, drop = 0;
            // the limits are there in the hard mode only
            root().isHardMode = true;
            for (r.razorBonus = 0; r.razorBonus < 400; r.razorBonus += 0.25) {
                const damage = r.getTearDamage();
                drop = Math.max(drop, last - damage);
                last = damage;
            }
            r.razorBonus = razorBonus;
            root().isHardMode = isHardMode;
            return Math.round(drop * 100) / 100;
        });
    },
    original: v => v > 0.3, repaired: v => v === 0,
}, {
    name: "champion of the first colour in a room that Isaac comes back to",
    setting: "questionableFixes",
    measure: () => again(Kind.Gaper, 0, t => !!t.isChampion),
    original: v => v === false, repaired: v => v === true,
}, {
    name: "Hive that is a mini-boss in a room that Isaac comes back to",
    setting: "questionableFixes",
    measure: async () => {
        await level(3);
        clear();
        const saved = inScript(r => {
            r.isRestoredRoom = false;
            r.allEternal = true;
            r.roomFrame = 5;
            const variants = root().savedEnemyVariants[root().currentRoom] = [] as number[];
            // the first number decides about the mini-boss, whichever chance comes before it
            const hive = rolled(0.01, () => r.createThing(320, 200, 0, 0, 0, 0, Kind.Hive));
            r.allEternal = false;
            return variants[hive.enemyNumber];
        });
        return saved ?? "nothing";
    },
    original: v => v === "nothing" || v === true, repaired: v => v === 23.1,
}, {
    name: "size of an eternal Mulligan",
    setting: "fixBugs",
    measure: () => again(Kind.Mulligan, 23, t => Math.round(t._xscale)),
    original: v => v === 120, repaired: v => v === 156,
}, {
    name: "stronger monsters in a room that Isaac comes back to, in 3000",
    setting: "questionableFixes",
    measure: async () => {
        await level(3);
        clear();
        root().savedEnemyVariants[root().currentRoom] = [];
        root().savedEnemyForms[root().currentRoom] = [];
        room().isRestoredRoom = true;
        let better = 0;
        for (let i = 0; i < 60; i++) {
            better += count(50, () => {
                const t = room().createThing(320, 200, 0, 0, 0, 0, Kind.Pooter);
                t.isFinished = true;
                return t.variant === 2;
            });
        }
        return better;
    },
    original: v => v > 0, repaired: v => v === 0,
}, {
    name: "eternal boss in a room that Isaac comes back to",
    setting: "questionableFixes",
    measure: () => again(Kind.Monstro, -23, t => !!t.isEternal),
    original: v => v === false, repaired: v => v === true,
}, {
    name: "loot of a champion that comes back with its room",
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        root().droppedLoot = [];
        const drops = [1, 2].map(() => {
            const gaper = create(Kind.Gaper, 320, 200);
            return inScript(r => {
                let n = 0;
                const {spawnAtFreeSpot} = r;
                r.spawnAtFreeSpot = (...args) => {
                    n++;
                    return spawnAtFreeSpot(...args);
                };
                Object.assign(gaper, {enemyNumber: 7, isChampion: true, isEnding: true, miniBossLevel: false});
                act(gaper, () => r.runDeathEffects());
                r.spawnAtFreeSpot = spawnAtFreeSpot;
                return n;
            });
        });
        return drops.join();
    },
    original: v => v === "1,1", repaired: v => v === "1,0",
}, {
    name: "tears that come back in one frame, out of 3",
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        script(() => room().reflectedShots = [100, 200, 1, 1, 200, 200, 1, 1, 300, 200, 1, 1]);
        step(2);
        return room().things.filter(t => t.kind === Kind.EnemyShot).length;
    },
    original: v => v === 1, repaired: v => v === 3,
}, {
    name: "wall between the secret room and the boss",
    setting: "questionableFixes",
    measure: async () => {
        await level(4);
        // the room in front of the boss becomes the secret one
        const boss = root().firstBossRoom ?? root().bossRoom;
        const next = [1, -1, 10, -10].map(d => boss + d).find(n => root().roomLayouts[n]);
        if (!next) return "no room beside";
        root().secretRoom = next;
        enter(next);
        const door = room().doors.find(d => d.targetRoom === boss);
        return door ? room().tileValues[door.doorCell] : "no door";
    },
    original: v => v === 1.85, repaired: v => v === 2,
}, {
    name: "third wave of the hard challenge room in the caves",
    setting: "questionableFixes",
    measure: async () => {
        await level(4);
        const {currentRoom, challengeRoom, challengeRoomType} = root();
        let met = 0;
        for (let n = 0; n < 40; n++) {
            clear();
            const kinds = new Set<number>();
            script(() => {
                root().challengeRoom = root().currentRoom;
                Object.assign(root(), {challengeRoomType: 2, cavesWaveFloor: undefined, challengeDone: false});
                Object.assign(room(), {challengeStage: 2, challengeTimer: 60, enemyCount: 0, challengeHeartsDropped: true});
            });
            for (let i = 0; i < 4; i++) {
                step();
                for (const t of room().things) kinds.add(t.kind);
            }
            if (kinds.has(Kind.Fistula) || kinds.has(Kind.Gluttony)) met++;
        }
        Object.assign(root(), {currentRoom, challengeRoom, challengeRoomType, challengeDone: true});
        room().challengeStage = 0;
        room().allEternal = false;
        return met;
    },
    original: v => v === 0, repaired: v => v > 0,
}, {
    name: "two hopping monsters side by side push each other, sideways to up and down",
    setting: "fixBugs",
    measure: async () => {
        await level(3);
        clear();
        const [a, b] = [create(Kind.Hopper, 320, 280), create(Kind.Hopper, 330, 290)];
        step(30);
        return inScript(r => {
            Object.assign(a, {positionX: 320, positionY: 280, hopState: 2, pushX: 0, pushY: 0});
            Object.assign(b, {positionX: 330, positionY: 290, hopState: 2, pushX: 0, pushY: 0});
            meet(a, b);
            return Math.round(a.pushX / a.pushY * 10) / 10;
        });
    },
    original: v => v === 100, repaired: v => v === 1,
}, {
    name: "a tear flings a fly in its own direction, sideways to up and down",
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        const fly = create(Kind.AttackFly, 330, 290, {hp: 1e6, maxHp: 1e6});
        step(30);
        return inScript(r => {
            const tear = r.createThing(320, 280, 0, 9, 9, 0, Kind.Tear);
            Object.assign(tear, {frame: -100, positionX: 320, positionY: 280, velocityX: 9, velocityY: 9});
            Object.assign(fly, {positionX: 325, positionY: 285, velocityX: 0, velocityY: 0});
            meet(tear, fly);
            return Math.round(tear.velocityX / tear.velocityY * 100) / 100;
        });
    },
    original: v => v < 0.9, repaired: v => v === 1,
}, {
    name: "Larry Jr. marks his last part when it is hit",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const larry = create(Kind.LarryJr, 320, 220);
        return inScript(r => {
            larry.hasFollower = false;
            r.hurtThing(larry, 1);
            return larry.hasFollower;
        });
    },
    original: v => v === false, repaired: v => v === -1,
}, {
    name: "speed of the fan of the eternal Gluttony",
    setting: "questionableFixes",
    measure: async () => {
        await level(3);
        clear();
        const gluttony = create(Kind.Gluttony, 320, 220, {isEternal: true});
        return inScript(r => {
            const speeds: number[] = [], {shootShot} = r;
            r.shootShot = (...args) => {
                speeds.push(Math.round(Math.hypot(args[3], args[4])));
                return shootShot(...args);
            };
            act(gluttony, () => r.shootPattern(320, 220, 0, -5, 23));
            r.shootShot = shootShot;
            return speeds.length < 5 ? `only ${speeds}` : speeds[0];
        });
    },
    original: v => v === 7, repaired: v => v === 9,
}, {
    name: "a blue fly keeps its monster behind one that circles around Isaac",
    setting: "questionableFixes",
    measure: async () => {
        await level(2);
        clear();
        const [monster, fly] = [create(Kind.Gaper, 320, 200), create(Kind.Familiar, 320, 250)];
        return inScript(r => {
            Object.assign(fly, {isBlueFly: 2, linked: monster});
            r.other = r.player;
            r.lastFamiliarTarget = undefined;
            act(fly, () => r.updateFamiliar());
            return fly.linked === monster ? "monster" : "Isaac";
        });
    },
    original: v => v === "Isaac", repaired: v => v === "monster",
}, {
    name: "Tough Love with Game Squid: teeth that are tinted like a tear and tears that are not",
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        clear();
        let wrong = 0;
        root().itemCounts[Item.ToughLove] = room().itemCounts[Item.ToughLove] = 1;
        await withTrinkets([Trinket.GameSquid], () => {
            for (let i = 0; i < 20; i++) script(() => {
                const r = room(), tinted = new Set<Thing>(), {setTint} = r;
                r.setTint = (thing, ...tint) => {
                    if (tint[3] === -150) tinted.add(thing as Thing);
                    setTint(thing, ...tint);
                };
                for (let n = 0; n < 50; n++) {
                    const tear = r.createThing(320, 280, 0, 5, 0, 0, Kind.Tear);
                    if (tear.trinketEffect === 3 && tinted.has(tear) === !!tear.isTooth) wrong++;
                    tear.isFinished = true;
                }
                r.setTint = setTint;
            });
        });
        root().itemCounts[Item.ToughLove] = room().itemCounts[Item.ToughLove] = 0;
        return wrong;
    },
    original: v => v > 0, repaired: v => v === 0,
}, {
    name: "speed of a tear that an eternal Knight sends back",
    setting: "questionableFixes",
    measure: async () => {
        await level(3);
        clear();
        const knight = create(Kind.Knight, 325, 290, {hp: 1e6, maxHp: 1e6});
        step(30);
        return inScript(r => {
            const tear = r.createThing(320, 280, 0, 0, -10, 0, Kind.Tear);
            Object.assign(tear, {frame: -100, positionX: 320, positionY: 280, velocityX: 0, velocityY: -10});
            Object.assign(knight, {positionX: 325, positionY: 285, velocityX: 0, velocityY: 0, isEternal: true});
            knight.sprite.variantSprite.headPicture.gotoAndStop(1);
            r.reflectedShots = [];
            meet(tear, knight);
            return r.reflectedShots[3] ?? "not sent back";
        });
    },
    original: v => v === 8, repaired: v => v === 9.5,
}, {
    name: "War as a champion drops a bomb while he rides",
    setting: "questionableFixes",
    measure: async () => {
        await level(4);
        clear();
        const war = create(Kind.War, 320, 250);
        step(30);
        return inScript(r => {
            const {roomFrame, bombRainTimer} = r, before = new Set(r.things);
            war.sprite.gotoAndStop(8);
            Object.assign(war, {championType: 2, hasCrossedScreen: true, chargeState: 0, aimX: 600});
            Object.assign(r, {roomFrame: 90, bombRainTimer: -100, bossVariant: 0});
            act(war, () => r.updateBosses());
            Object.assign(r, {roomFrame, bombRainTimer});
            return r.things.filter(t => !before.has(t) && t.kind === Kind.Pickup).length;
        });
    },
    original: v => v === 0, repaired: v => v === 1,
}, {
    name: "Lemon Mishap makes Isaac faster",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const speeds = [0, ActiveItem.LemonMishap].map(item => {
            root().activeItem = item;
            step(3);
            return root().playerSpeed;
        });
        root().activeItem = 0;
        return Math.round((speeds[1] - speeds[0]) * 10) / 10;
    },
    original: v => v === 0, repaired: v => v === 0.4,
}, {
    name: "scythes of the eternal Death on his left and right side",
    setting: "questionableFixes",
    measure: async () => {
        await level(4);
        clear();
        const death = create(Kind.Death, 320, 250);
        step(30);
        return inScript(r => {
            const before = new Set(r.things);
            death.sprite.gotoAndStop(5);
            death.sprite.sprite.gotoAndStop(19);
            Object.assign(death, {championType: 23, positionX: 320});
            act(death, () => r.updateBosses());
            const x = r.things.filter(t => !before.has(t) && t.kind === Kind.Death).map(t => Math.sign(Math.round(t.positionX - death.positionX)));
            return x.join();
        });
    },
    original: v => v === "-1,-1,-1", repaired: v => v === "-1,-1,1",
}, {
    name: "Chub closes his mouth after he has spat",
    setting: "fixBugs",
    measure: async () => {
        await level(3);
        clear();
        const parts = [340, 320, 300].map(x => create(Kind.Chub, x, 250, {hp: 1e6, maxHp: 1e6}));
        step(60);
        const head = parts.find(p => p.segmentNumber === 1);
        if (!head) return "no head";
        let mouth = 0;
        for (let i = 0; i < 4; i++) {
            script(() => {
                head.currentAction = 3;
                room().chubSpawnTimer = -5;
            });
            mouth = Math.max(mouth, head.sprite.sprite._currentframe);
        }
        return mouth;
    },
    original: v => v > 3 && v < 8, repaired: v => v > 9,
}, {
    name: "health of the parts of an eternal Larry Jr., times the usual one",
    setting: "questionableFixes",
    measure: async () => {
        await level(3);
        clear();
        const parts: Thing[] = [];
        script(() => {
            const r = room();
            r.bossVariant = 0;
            for (let i = 0; i < 4; i++) {
                const part = r.createThing(240 + i * 40, 280, 0, 0, 0, 0, Kind.LarryJr);
                part.championType = 23;
                part.hp = part.maxHp = 100;
                parts.push(part);
            }
        });
        step(2);
        return parts.map(p => Math.round(p.maxHp) / 100).join();
    },
    original: v => v !== "1,1,1,1", repaired: v => v === "1,1,1,1",
}, {
    name: "music after a teleport out of the challenge room",
    in: ALWAYS,
    setting: "fixBugs",
    measure: async () => {
        await level(3);
        const [cell, next] = beside(), music = (): string => root().music?.soundName?.replace(/-.*/, "") ?? "";
        root().challengeRoom = cell;
        // the tunes at the beginning of a floor come to their end by themselves only
        for (let i = 0; i < 20 && !/^m\d+-[01]/.test(root().music?.soundName ?? ""); i++) {
            script(() => root().music && (root().music.isFinished = true));
            step(30);
        }
        const floor = music();
        enter(cell);
        room().challengeStage = 2;
        const go = (frames: number) => wait(frames, 320, 280, () => {});
        go(150);
        const fight = music();
        script(() => {
            room().teleportTarget = next;
            room().startTeleport();
        });
        go(150);
        return [fight === floor ? "no fight" : "fight", root().currentRoom === next, music() === floor ? "floor" : music() === fight ? "fight" : music()].join();
    },
    original: v => v === "fight,true,fight", repaired: v => v === "fight,true,floor",
}];

/** Lets two things touch each other, inside of a script. */
function meet(a: Thing, b: Thing): void {
    const r = room(), [i, k] = [a, b].map(t => r.things.indexOf(t));
    r.testedPairs.setPixel(Math.max(i, k), Math.min(i, k), 0);
    r.collideThings(i, k);
}

/** An item on its pedestal, made inside of a script. */
function create1(item: Item): Thing {
    const thing = room().createThing(320, 200, 0, 0, 0, 0, Kind.ItemPickup);
    thing.item = item;
    return thing;
}

/** A monster of which the room remembers this variant, made as if Isaac came back. */
async function again<T>(kind: Kind, variant: number, look: (t: Thing) => T): Promise<T> {
    await level(3);
    clear();
    return inScript(r => {
        const {isRestoredRoom, roomFrame} = r, {isHardMode} = root();
        root().isHardMode = r.isRestoredRoom = true;
        r.roomFrame = 2;
        const variants: number[] = root().savedEnemyVariants[root().currentRoom] = [];
        variants[r.enemiesCreated + 1] = variant;
        const result = look(r.createThing(320, 200, 0, 0, 0, 0, kind));
        Object.assign(r, {isRestoredRoom, roomFrame});
        root().isHardMode = isHardMode;
        return result;
    });
}

/** Whether the poops or fires of a room are the same when Isaac comes back. The numbers of the first time make enough of each kind. */
async function blocksAgain(plan: number, look: (block: Thing) => string, kinds: string[]): Promise<string> {
    const blocks = () => inScript(r => [...r.tileValues.keys()].map(i => {
        const block = r[`de${i}` as `de${number}`] as Thing | undefined;
        return block ? look(block) : "";
    }).join());
    // the plans of the Cellar have other numbers than those of the Basement, and a floor may have only special rooms
    for (let i = 0; i < 20; i++) {
        await level(1);
        const {roomLayouts, currentRoom: start, bossRoom, firstBossRoom, miniBossRoom, treasureRoom, shopRoom, secretRoom} = root();
        const special = [start, bossRoom, firstBossRoom, miniBossRoom, treasureRoom, shopRoom, secretRoom];
        const cell = [...roomLayouts.keys()].find(c => roomLayouts[c] > 0 && !special.includes(c));
        if (cell === undefined) continue;
        roomLayouts[cell] = plan;
        rolled(Array.from({length: 5000}, (_, i) => i % 5 < 3 ? 0 : 0.5), () => enter(cell));
        const before = blocks();
        if (!kinds.every(k => before.includes(k))) continue;
        clear();
        step(30);
        enter(start);
        enter(cell);
        return before === blocks() ? "the same" : "others";
    }
    return "none";
}
