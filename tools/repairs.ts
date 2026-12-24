// Shows in the running game what `fixBugs` and `questionableFixes` of src/settings.ts change: every repair of tools/names/bugs.ts that can be seen
// is tried without a setting, with the one that is not its own, which must not change anything, and with its own. In the console of the dev server, opened with ?version=eternal&nowait&paused: (await import("/tools/repairs.ts")).repairs()
// It turns the game upside down: reload the page before anything else is tried.
import type * as Display from "../src/flash/display";
import type {Room, Thing} from "../src/game/types";
import {Challenge, Character, Item, Kind, RoomCell, Unlock} from "../src/game/values";
import {settings} from "../src/settings";
import {errors, level, script, start, step} from "./bot";

const flash = () => (window as any).flash;
const root = (): typeof Display._root => flash().display._root;
const room = (): Room => root().room as Room;

/** Lets everything in the room vanish, apart from Isaac, who can not die. */
function clear(): void {
    script(() => {
        for (const t of room().things) if (t !== room().player) t.isFinished = true;
    });
    step(3);
    root().playerHp = 1000;
    room().player.hp = room().player.maxHp;
}

function create(kind: number, x: number, y: number, more: Partial<Thing> = {}): Thing {
    let thing!: Thing;
    script(() => {
        thing = room().createThing(x, y, 0, 0, 0, 0, kind);
        Object.assign(thing, more);
    });
    return thing;
}

/** Runs something with another function in the place of one of the room. */
async function instead(name: string, by: (original: any, ...args: any[]) => any, run: () => unknown): Promise<void> {
    const owner = room() as any, original = owner[name];
    owner[name] = (...args: any[]) => by(original, ...args);
    try {
        await run();
    } finally {
        owner[name] = original;
    }
}

/** How often something is true in a number of attempts. */
const count = (n: number, test: () => unknown) => {
    let hits = 0;
    script(() => {
        for (let i = 0; i < n; i++) if (test()) hits++;
    });
    return hits;
};

/** Keeps Isaac where he is while the monsters do something. */
function wait(frames: number, x: number, y: number, each: () => void): void {
    for (let i = 0; i < frames; i++) {
        Object.assign(room().player, {positionX: x, positionY: y, velocityX: 0, velocityY: 0, hp: room().player.maxHp});
        step();
        each();
    }
}

interface Check {
    name: string;
    setting: keyof typeof settings;
    measure: () => unknown;
    original: (v: any) => boolean;
    repaired: (v: any) => boolean;
}

const checks: Check[] = [{
    name: "Mom, champion 23: monsters of the first list",
    setting: "questionableFixes",
    measure: async () => {
        const kinds = new Set<number>();
        await level(6);
        for (let n = 0; n < 20; n++) {
            clear();
            const m = create(Kind.Mom, 320, 200, {championType: 23});
            step(12);
            script(() => {
                // the door is open and somebody comes out
                m.sprite.gotoAndStop(3);
                m.sprite.sprite.gotoAndStop(2);
            });
            wait(4, 320, 400, () => room().things.forEach(t => kinds.add(t.kind)));
        }
        return [Kind.Baby, Kind.BigSpider, Kind.Spider].filter(k => kinds.has(k)).length;
    },
    original: v => v === 0, repaired: v => v > 0,
}, {
    name: "Monstro, champion 23: extra step in frame 4",
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        clear();
        const m = create(Kind.Monstro, 320, 200, {championType: 23});
        step(20);
        const steps = count(1, () => {
            m.sprite.gotoAndStop(4);
            room().current = m;
            room().isEvenFrame = true;
            room().updateMonstro();
            return room().monstroExtraStep;
        });
        return steps;
    },
    original: v => v === 1, repaired: v => v === 0,
}, {
    name: "bosses of the group of Gemini on the alternative floor 3",
    setting: "questionableFixes",
    measure: async () => {
        await level(3, true);
        root().altFloorOffset = 20;
        return count(400, () => {
            root().isGeminiGroupAvailable = true;
            root().isDukeGroupAvailable = false;
            root().areBossesSwapped = false;
            room().chooseBoss();
            return !root().isGeminiGroupAvailable;
        });
    },
    original: v => v === 0, repaired: v => v > 0,
}, {
    name: "second boss room below the first one",
    setting: "questionableFixes",
    measure: async () => {
        let below = 0;
        for (let i = 0; i < 40; i++) {
            // every floor of this challenge has two bosses
            root().challengeNumber = Challenge.LargeMarge;
            await level(3);
            if (root().bossRoom - root().firstBossRoom === 10) below++;
        }
        root().challengeNumber = 0;
        return below;
    },
    original: v => v === 0, repaired: v => v > 0,
}, {
    name: "free lines from a closed tile: wall, walk, shot",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const r = room();
        let result: unknown;
        script(() => {
            const tile = r.getTileAt(320, 280);
            r.tileValues[tile] = 2;
            const rate = (name: "rateWalkTile" | "rateShotTile") => {
                r.lineStartTile = tile;
                r.tmp5 = 1;
                r[name](tile);
                return r.tmp5;
            };
            result = [r.isWallFreeLine(320, 280, 420, 280), rate("rateWalkTile"), rate("rateShotTile")];
        });
        return result;
    },
    original: v => `${v}` === "false,-1,-1", repaired: v => `${v}` === "true,1,1",
}, {
    name: "speed of the smallest parts of Envy",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const e = create(Kind.Envy, 320, 280, {splitLevel: 3});
        let sum = 0;
        wait(200, 100, 400, () => sum += Math.hypot(e.velocityX, e.velocityY));
        return +(sum / 200).toFixed(2);
    },
    original: v => v > 5, repaired: v => v > 2 && v < 5,
}, {
    name: "Mom's Heart laughs at a wounded Isaac",
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        clear();
        const r = root() as any, playSound = r.playSound, heard: string[] = [];
        r.playSound = (name: string) => heard.push(name);
        script(() => {
            room().momsHeart = room().player;
            room().lastMomLaughFrame = -1000;
            room().hurtPlayer(0.5, Kind.MomsHeart, false);
            room().momsHeart = undefined as any;
        });
        r.playSound = playSound;
        return heard.filter(n => n.includes("Laugh")).join();
    },
    original: v => v === "", repaired: v => v === "Mom_Vox_Filtered_EvilLaugh.mp",
}, {
    name: "clotties that leave the monster 17 behind, of 40",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        let left = 0;
        for (let i = 0; i < 40; i++) {
            clear();
            const c = create(Kind.Clotty, 320, 280);
            step(12);
            script(() => room().hurtThing(c, 20));
            step(3);
            if (room().things.some(t => t.kind === Kind.Unnamed17 && t.hp > 0)) left++;
        }
        return left;
    },
    original: v => v === 0, repaired: v => v > 8 && v < 32,
}, {
    name: "shots of a full-grown boil near Isaac in 30 seconds",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const b = create(Kind.Boil, 320, 280);
        b.hp = room().healthByKind[Kind.Boil] * 1.1;
        const shots = new Set<Thing>();
        wait(900, 320, 400, () => room().things.forEach(t => t.kind === Kind.EnemyShot && shots.add(t)));
        return shots.size;
    },
    original: v => v > 0, repaired: v => v > 90,
}, {
    name: "trail of an eternal charger in frame 9",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const c = create(Kind.Charger, 320, 280, {isEternal: true});
        step(15);
        let drops = 0;
        await instead("createEffect", (original, ...args) => {
            if (room().current === c && args[0] === "bloo") drops++;
            return original(...args);
        }, () => wait(40, 100, 400, () => {
            c.cocoonTimer = undefined as any;
            c.sprite?.gotoAndStop(9);
        }));
        return drops;
    },
    original: v => v > 0, repaired: v => v === 0,
}, {
    name: "music of the angel room",
    setting: "fixBugs",
    measure: async () => {
        await level(2);
        root().hasAngelRoom = true;
        // he never comes to the floors with an angel
        root().krampusFloor = false;
        script(() => {
            room().teleportTarget = RoomCell.DevilOrAngel;
            room().startTeleport();
        });
        const heard: string[] = [];
        for (let i = 0; i < 500; i++) {
            step();
            root().hasAngelRoom = true;
            const name = root().music?.soundName;
            if (root().currentRoom == RoomCell.DevilOrAngel && name && heard[heard.length - 1] !== name) heard.push(name);
        }
        return heard.slice(1).join();
    },
    original: v => v === "m14-0.mp3", repaired: v => v === "m25-0.mp3",
}, {
    name: "way of a pushed trinket in 20 frames",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        const c = create(Kind.TrinketPickup, 200, 280);
        step(20);
        const from = c.positionX;
        c.velocityX = 8;
        step(20);
        return Math.round(c.positionX - from);
    },
    original: v => v < 40, repaired: v => v > 80,
}, {
    name: "range that Cain loses",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        const range = (character: Character) => {
            script(() => {
                root().character = character;
                room().resetRun();
            });
            return root().tearRange;
        };
        const lost = range(Character.Isaac) - range(Character.Cain);
        range(Character.Isaac);
        return lost;
    },
    original: v => v === 10, repaired: v => v === 5,
}, {
    name: "the same book twice in a row, of 200",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        const {currentRoom, libraryRoom} = root();
        let last = 0, noItem = 0;
        root().libraryRoom = root().currentRoom;
        const twice = count(200, () => {
            const item = room().pickItem(), again = item === last && item > 0;
            if (!(item > 0)) noItem++;
            last = item;
            return again;
        });
        Object.assign(root(), {currentRoom, libraryRoom});
        return [twice, noItem];
    },
    original: v => v[0] > 0 && v[1] === 0, repaired: v => v[0] === 0 && v[1] === 0,
}, {
    name: "Lil Chubby unlocked: items in the pool",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        const {unlocks} = root();
        let pool: Item[] = [];
        script(() => {
            root().unlocks = [];
            root().unlocks[Unlock.LilChubby] = true;
            room().fillItemPools();
            pool = root().treasurePool.filter(i => i === Item.LilChubby || i === Item.LokisHorns);
            root().unlocks = unlocks;
            room().fillItemPools();
        });
        return pool.map(i => Item[i]).join();
    },
    original: v => v === "LokisHorns", repaired: v => v === "LilChubby",
}, {
    name: "gibs of a hive without a vertical speed",
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        let broken = 0, all = 0;
        for (let i = 0; i < 6; i++) {
            clear();
            const h = create(Kind.Hive, 320, 280);
            step(12);
            script(() => room().hurtThing(h, 5000));
            const seen = new Set<Thing>();
            for (let k = 0; k < 6; k++) {
                for (const t of room().things) if (t.kind === Kind.Gib && !seen.has(t)) {
                    seen.add(t);
                    all++;
                    if (Number.isNaN(t.velocityY)) broken++;
                }
                step();
            }
        }
        return [broken, all];
    },
    original: v => v[0] > 0, repaired: v => v[0] === 0 && v[1] > 0,
}, {
    name: "The Fallen: health of the two parts",
    setting: "questionableFixes",
    measure: async () => {
        await level(3);
        clear();
        const f = create(Kind.TheFallen, 320, 220);
        step(15);
        f.sprite.gotoAndStop(9);
        for (let i = 0; i < 60 && room().things.filter(t => t.kind === Kind.TheFallen).length < 3; i++) wait(1, 320, 420, () => 0);
        return room().things.filter(t => t.kind === Kind.TheFallen && t !== f).map(t => +(t.hp / t.maxHp).toFixed(2)).join();
    },
    original: v => /0\.5/.test(v), repaired: v => v === "1,1",
}, {
    name: "darkness of 100 after a hitch of 1.5 seconds",
    setting: "fixBugs",
    measure: () => {
        let left = 0;
        script(() => {
            const {darkness} = root();
            root().darkness = 100;
            root().lastFadeTime = flash().clock.now() - 1500;
            root().fadeScreen(undefined as any);
            left = root().darkness;
            root().darkness = darkness;
        });
        return Math.round(left);
    },
    original: v => v <= 0, repaired: v => v === 85,
}, {
    name: "each of six options, of 6000",
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        const hits = [0, 0, 0, 0, 0, 0, 0];
        script(() => {
            for (let n = 0; n < 6000; n++) {
                let k = 0;
                if (!room().rollNextOption(6)) for (k = 1; k < 6 && !(room() as any).rollNextOption(); k++);
                hits[k]++;
            }
        });
        return hits;
    },
    original: v => v[5] === 0, repaired: v => v[6] === 0 && v.slice(0, 6).every((n: number) => n > 850 && n < 1150),
}, {
    name: "places that a baby gives up far from Isaac, of 20",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        let given = 0;
        for (let i = 0; i < 20; i++) {
            clear();
            const b = create(Kind.Baby, 160, 200);
            step(15);
            let hasGiven = false;
            await instead("chooseTeleportTarget", (original, ...args) => {
                hasGiven = true;
                return original(...args);
            }, () => {
                // the end of the picture that lets it vanish
                b.sprite.gotoAndStop(6);
                b.sprite.sprite.gotoAndStop(b.sprite.sprite._totalframes);
                Object.assign(b, {aimX: 480, aimY: 200});
                wait(3, 160, 400, () => 0);
            });
            if (hasGiven) given++;
        }
        return given;
    },
    original: v => v === 20, repaired: v => v === 0,
}, {
    name: "largest speed that a hopper notices",
    setting: "questionableFixes",
    measure: async () => {
        await level(1);
        clear();
        create(Kind.Hopper, 200, 200);
        let speed = 0;
        wait(200, 460, 400, () => speed = Math.max(speed, room().currentSpeed || 0));
        return +speed.toFixed(3);
    },
    original: v => v <= 0.001, repaired: v => v > 0.75,
}, {
    name: "strength of a strong tear for the tile above it",
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        clear();
        const strengths: unknown[] = [];
        await instead("damageTile", (_, ...args) => {
            strengths.push(args[1]);
            return false;
        }, () => {
            script(() => {
                const t = room().createThing(320, 400, 0, 0, 14, 0, Kind.Tear);
                Object.assign(t, {damage: 10, heightOffset: -40});
            });
            for (let i = 0; i < 30 && strengths.length < 5; i++) step();
        });
        return strengths.slice(0, 5).join();
    },
    original: v => v === "true,true,true,true,", repaired: v => v === "true,true,true,true,true",
}, {
    name: "direction of a rock that a shot of an embryo breaks",
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        clear();
        const directions: unknown[] = [];
        await instead("destroyCell", (_, __, x, y) => directions.push(Number.isFinite(x) && Number.isFinite(y) && Math.abs(y) > 1), () => {
            script(() => {
                const t = room().createThing(200, 400, 0, 0, 12, 0, Kind.EnemyShot, Kind.Embryo);
                Object.assign(t, {breaksRocks: true, heightOffset: -40});
            });
            for (let i = 0; i < 30 && !directions.length; i++) step();
        });
        return directions.join();
    },
    original: v => v === "false", repaired: v => v === "true",
}, {
    name: "finished neighbours that are left after a frame",
    setting: "fixBugs",
    measure: async () => {
        await level(1);
        clear();
        const things = [0, 1, 2, 3].map(i => create(Kind.Fly, 200 + i * 60, 240));
        step(12);
        script(() => things.forEach(t => t.isFinished = true));
        return things.filter(t => room().things.includes(t)).length;
    },
    original: v => v > 0, repaired: v => v === 0,
}];

interface Result { ok: boolean; name: string; setting: string; original: unknown; other: unknown; repaired: unknown }

/** Every check with the values without a setting, with the wrong and with the right one; `ok` tells whether all are what the dictionary says. */
export async function repairs(only = "", notes?: (list: Result[]) => void): Promise<Result[]> {
    const list: Result[] = [], before = {...settings};
    const set = (fixBugs: boolean, questionableFixes: boolean) => Object.assign(settings, {fixBugs, questionableFixes});
    await start(1);
    try {
        for (const c of checks) if (c.name.includes(only)) {
            const values: unknown[] = [], isVisible = c.setting === "fixBugs";
            for (const [mine, other] of [[false, false], [false, true], [true, false]]) {
                set(isVisible ? mine : other, isVisible ? other : mine);
                try {
                    values.push(await c.measure());
                } catch (e) {
                    values.push(String((e as Error).stack).slice(0, 300));
                }
            }
            let ok = false;
            try {
                ok = c.original(values[0]) && c.original(values[1]) && c.repaired(values[2]) && String(values[0]) !== String(values[2]);
            } catch { /* a value of another type */ }
            list.push({ok, name: c.name, setting: c.setting, original: values[0], other: values[1], repaired: values[2]});
            notes?.(list);
        }
    } finally {
        Object.assign(settings, before);
    }
    if (errors.length) list.push({ok: false, name: "errors", setting: "", original: errors.length, other: undefined, repaired: errors[0]});
    return list;
}
