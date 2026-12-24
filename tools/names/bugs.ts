// Mistakes of the original game. The port has to behave like the SWF, so they are all in effect, but the converter puts a note that starts with
// "BUG OF THE ORIGINAL" above each of them and lists all of them in ORIGINAL-BUGS.md.
//
// `fix` is the repair, in the words of the generated code. It is printed beside the original, and a setting of src/settings.ts chooses between
// the two: `fixBugs`, or `questionableFixes` for an entry with `questionable`, whose repair changes how the game plays. `npm run verify` takes the
// repairs out again, so it always compares the original variant with the bytecode. A repair does what was meant and nothing more. Without a proof
// of what was meant, or if nothing would change, the mistake gets `unfixed` with the reason instead.
//
// Only what is proved by the code belongs here: what is written there, what was meant and what the difference is in the game. Names in the
// causes are those of the original, because most of these mistakes are misprints. Repeated or superfluous conditions without any effect are
// no bugs, those the compiler complains about are in `exceptions` in types.ts.
import type {Version} from "../versions.ts";

export type Fix = {
    /** Another line than the one of the mistake, found in the same way. */
    at?: string;
    above?: string;
} & (
    /** An expression of the line, and what it should have been. */
    | {change: string; by: string}
    /** Statements in place of the line, or of the whole block if the line starts one. */
    | {instead: string[]}
    /** Statements that are missing before the line. */
    | {before: string[]}
);

export interface Bug {
    /** A part of the line as it is printed, and of the two lines above it if that is not enough. */
    at: string;
    above?: string;
    /** The versions that have this mistake, all of them without it. */
    in?: Version[];
    /** In how many places it is, 1 without it. */
    times?: number | Partial<Record<Version, number>>;
    cause: string;
    effect: string;
    /** The compiler finds it too, so the line needs an exception. */
    found?: true;
    fix?: Fix[];
    /** The repair changes how the game plays, not only what is seen or heard: `questionableFixes` decides about it instead of `fixBugs`. */
    questionable?: true;
    /** What the repair changes in the game, if the effect does not tell it already. */
    fixed?: string;
    unfixed?: string;
}

const SINCE_WOTL: Version[] = ["wotl", "eternal"], ONLY_ETERNAL: Version[] = ["eternal"];

export const bugs: Bug[] = [
    // names
    {
        at: "$.randrom?.(3) == 0", found: true,
        in: ONLY_ETERNAL,
        cause: "Misprint: `randrom(3)` instead of `random(3)`. There is no such function, the call gives undefined and that is never 0.",
        effect: "As the champion 23 Mom always calls the monsters of the second list, those of the first one never come.",
        fix: [{change: "$.randrom?.(3)", by: "random(3)"}],
        questionable: true,
    }, {
        at: "?.sprite?.currentframe != 4", found: true,
        in: ONLY_ETERNAL,
        cause: "Misprint: `currentframe` instead of `_currentframe`. It is undefined and so never 4.",
        effect: "None in the game: in frame 4 of his picture Monstro spits, and this action has no extra step that the condition could prevent.",
        fix: [{change: "$.current?.sprite?.currentframe", by: "$.current?.sprite?._currentframe"}],
    }, {
        at: "?._curretnframe != 7", found: true,
        cause: "Misprint: `_curretnframe` instead of `_currentframe`. It is undefined and so never 7.",
        effect: "This part of the condition is always true: cards, pills and trinkets, the pickups with frame 7, stop as soon as they are pushed, " +
            "like chests, although they were to be left out.",
        fix: [{change: "$.current?.sprite?._curretnframe", by: "$.current?.sprite?._currentframe"}],
        fixed: "they slide about five times as far when Isaac pushes them.",
        questionable: true,
    }, {
        at: "_root.chap > 2 ||",
        in: SINCE_WOTL,
        cause: "Misprint: `chap` instead of `chaps`, the number of the floor. Nothing sets it, so the comparison is never true.",
        effect: "On the alternative floors this group of bosses never comes, instead of only from the third floor on.",
        fix: [{change: "_root.chap", by: "_root.floorNumber"}],
        questionable: true,
    }, {
        at: "_root.bosslv1 < 70",
        in: SINCE_WOTL,
        cause: "Wrong name: `bosslv1` is set nowhere, the three conditions next to it use `bossl`, the cell of the boss room. The comparison is never true.",
        effect: "On a floor with two bosses the second boss room is never tried below the first one.",
        fix: [{change: "_root.bosslv1", by: "_root.bossRoom"}],
        fixed: "more than half of these floors have the second boss room below the first one.",
        questionable: true,
    }, {
        at: "!eq(targetX, $.gro)",
        in: ONLY_ETERNAL,
        cause: "Misprint: `gro` instead of `grox`, which the function has set to the first tile of the line. Nothing sets `gro`.",
        effect: "The first tile is not left out: whoever is on a closed block himself never has a free line.",
        fix: [{change: "$.gro", by: "$.lineStartTile"}],
        questionable: true,
    }, {
        at: "$.tier == 3",
        cause: "The thing is missing: `tier == 3` instead of `trg.tier == 3`. The room has no `tier`, so the condition is never true.",
        effect: "The smallest parts of Envy keep the speed 0.25 + 3 * 0.1 = 0.55 instead of the 0.35 that is meant here.",
        fix: [{change: "$.tier", by: "$.current?.splitLevel"}],
        questionable: true,
    }, {
        at: "$.current?.speczo != 23",
        in: ONLY_ETERNAL,
        cause: "Misprint: `speczo` instead of `specoz`, the type of a champion. Nothing sets it, so the comparison is always true.",
        effect: "The exception for the champion 23 has no effect, he charges here like the others.",
        unfixed: "this branch has code of its own for the champion 23, which could never run then. So it is not certain what was meant.",
    }, {
        at: "thing?.freez + 1)",
        cause: "Misprint: `freez` instead of `frezz`, the timer that the lines above have set. The result is not a number.",
        effect: "None in the game: `updateTint` in the next line writes the right frame.",
        fix: [{change: "thing?.freez", by: "thing?.freezeTimer"}],
    }, {
        at: "safe($.tgr2).actsWhileAppearing = true;",
        in: SINCE_WOTL,
        cause: "Misprint: `tgr2` instead of `trg2`, and the hopper is in a local variable here anyway. Nothing gets the value.",
        effect: "None in the game: the hopper is switched to frame 2 above, and the value counts only in frame 4, while a monster appears.",
        fix: [{change: "$.tgr2", by: "hopper"}],
    }, {
        at: "if ($.mhheart) {",
        cause: "Misprint: `mhheart` instead of `mheart`, Mom's Heart. Nothing sets it, so the condition is never true.",
        effect: "In the fight with her heart Mom never laughs at a wounded Isaac: `Mom_Vox_Filtered_EvilLaugh`, the muffled laugh, is never heard.",
        fix: [{change: "$.mhheart", by: "$.momsHeart"}],
    }, {
        at: "$.playSound?.(", times: 2, found: true,
        cause: "`_root` is missing: the function belongs to the main timeline, the room has none of this name.",
        effect: "None any more: the movie has no sounds `bh` and `mh` either, so these bumps would be silent anyway.",
        unfixed: "there is nothing to play.",
    },
    // conditions
    {
        at: "(!$.blackBloodMode as any) == 2",
        cause: "`!x == 2` instead of `x != 2`: the `!` belongs to `x` alone, and true or false is never equal to 2.",
        effect: "A clotty never turns into the monster 17 when it dies, a lump of flesh that crawls about and bleeds. The game has it with its picture and " +
            "its behaviour, but nobody has ever met it.",
        fix: [{change: "(!$.blackBloodMode as any) == 2", by: "$.blackBloodMode != 2"}],
        fixed: "half of the clotties leave this monster behind, it has 13 health and its room stays closed as long as it lives.",
        questionable: true,
    }, {
        at: "(!$.current?.kind as any) == 88",
        in: SINCE_WOTL,
        cause: "`!x == 88` instead of `x != 88`: the `!` belongs to `x` alone, and true or false is never equal to 88.",
        effect: "This part of the condition is never true: every boil starts its attack only with a chance of 1 in 50 per frame.",
        fix: [{change: "(!$.current?.kind as any) == 88", by: "$.current?.kind != Kind.WalkingBoil"}],
        fixed: "as long as Isaac is near, a boil that is fully grown attacks without a pause and shoots two to three times as much, unless it belongs " +
            "to a boss. This makes rooms with boils harder.",
        questionable: true,
    }, {
        at: "(!$.current?.sprite?._currentframe as any) != 9",
        in: ONLY_ETERNAL,
        cause: "`!x != 9` instead of `x != 9`: the `!` belongs to `x` alone, and true or false is never equal to 9.",
        effect: "This part of the condition is always true, frame 9 is not left out. That is the cocoon of the eternal charger and maggot: it bleeds, and " +
            "now and then it begins anew, so the pooter in it often needs longer to hatch.",
        fix: [{change: "(!$.current?.sprite?._currentframe as any) != 9", by: "$.current?.sprite?._currentframe != 9"}],
        fixed: "it always hatches after 82 frames.",
        questionable: true,
    }, {
        at: "} else if ($.higherThing?.item == Item.WiggleWorm) {", above: "_root.headLook = 11;", found: true,
        cause: "The item 59 has two branches in this chain, only the first one is ever reached.",
        effect: "The item never sets `weaponLook` to 11.",
        unfixed: "the first branch gives the item a look of its own, and picture 11 is the same as the one without any item.",
    }, {
        at: "} else if ($.tmp9) {", above: "\"m28-1.mp3\"",
        in: ONLY_ETERNAL,
        cause: "`tmp9`, the super secret room, a second time instead of `tmp11`. That is the angel room: the function finds out whether it is one, but " +
            "never uses the answer.",
        effect: "The angel room has the music of the devil room, `m14`, instead of `m25`.",
        fix: [
            {change: "$.tmp9", by: "$.tmp11"},
            {at: "if ($.tmp7 && _root.music?.soundName != ", change: "$.tmp7", by: "$.tmp7 && !_root.hasAngelRoom"},
            {
                at: "if ($.tmp7 && _root.music?.soundName != ", before: [
                    "$.tmp11 = _root._currentframe == 2 && _root.currentRoom == RoomCell.DevilOrAngel && _root.hasAngelRoom;",
                    "if ($.tmp11 && _root.music?.soundName != \"m25-0.mp3\" && _root.music?.soundName != \"m25-1.mp3\") {",
                    "    _root.musicFadesOut = true;",
                    "}",
                    "// the alternative floor 9 has this music everywhere",
                    "if (!$.tmp11 && (_root.music?.soundName == \"m25-0.mp3\" || _root.music?.soundName == \"m25-1.mp3\") &&",
                    "    !(_root.floorNumber == 9 && _root.altFloorOffset)) {",
                    "    _root.musicFadesOut = true;",
                    "}",
                ],
            },
        ],
        fixed: "the angel room has the music `m25`, that of the Cathedral. The lines that end the music of another room know it now too.",
    }, {
        at: "if (_root.floorNumber > 1) {", above: "$.fillItemPools();",
        in: ONLY_ETERNAL,
        cause: "The function has set the floor to 1 further up, so this is never true.",
        effect: "The bombs, keys and items for a start on a later floor are never given.",
        unfixed: "every game starts on the first floor, so there is nobody to give them to.",
    }, {
        at: "if (_root.character == Character.Cain) {", above: "_root.tearRange -= 5;",
        in: SINCE_WOTL,
        cause: "The condition and the line below it are there twice.",
        effect: "Cain loses 5 of his range two times.",
        fix: [{at: "_root.tearRange -= 5;", above: "} if (_root.character", change: "5", by: "0"}],
        questionable: true,
    }, {
        at: "if (eq($.lastLibraryPick, index)) {",
        in: SINCE_WOTL,
        cause: "The variable is set only inside of the condition that asks for it, so it stays undefined and the condition is never true.",
        effect: "The library may offer the same item twice in a row, which this was to prevent.",
        fix: [{
            instead: [
                "// 0 lets the loop pick again, the -1 of the original would end it without an item",
                "if (eq($.lastLibraryPick, index)) {",
                "    item = 0;",
                "}",
                "$.lastLibraryPick = index;",
            ],
        }],
        questionable: true,
    },
    // values
    {
        at: "if (_root.unlocks?.[Unlock.LilChubby]) {",
        cause: "Two items are mixed up in this condition and the next one.",
        effect: "Lil Chubby unlocked brings Loki's Horns into the pool of the treasure rooms, and Loki's Horns unlocked bring Lil Chubby.",
        fix: [
            {at: "_root.treasurePool?.push?.(Item.LokisHorns);", change: "Item.LokisHorns", by: "Item.LilChubby"},
            {at: "_root.treasurePool?.push?.(Item.LilChubby);", change: "Item.LilChubby", by: "Item.LokisHorns"},
        ],
        questionable: true,
    }, {
        at: "safe(thing).pushX = safe(thing).velocityY = ",
        cause: "`xb` a second time instead of `yb`, copied from the line above.",
        effect: "What is created while other things die gets its vertical speed added to the horizontal one, and its vertical speed becomes " +
            "\"not a number\". Somebody has seen that and mended it for shards and gibs: `updatePhysics` gives them 0.7 of the first speed then.",
        fix: [{instead: ["safe(thing).pushY = safe(thing).velocityY = velocityY + Math.random() * 0.01;"]}],
        fixed: "the gibs of a dying monster fly in all directions alike, and about twice as far.",
    }, {
        at: "safe($.other).maxHp = safe($.third).hp *= 0.5;",
        in: ONLY_ETERNAL,
        cause: "`trg2.mhp` a second time instead of `trg3.mhp`, copied from the line above.",
        effect: "The third part of The Fallen keeps the full maximum: its share of the health bar is only half full, and it gets to the phase that " +
            "depends on the health sooner.",
        fix: [{instead: ["safe($.third).maxHp = safe($.third).hp *= 0.5;"]}],
        questionable: true,
    }, {
        at: "$.tmp5 = 15;", above: "amount > 15",
        cause: "The limit is written to `tmp5` instead of the amount.",
        effect: "There is no limit: after a hitch the fade leaps on by the whole time that has passed.",
        fix: [{instead: ["amount = Math.min(amount, 15);"]}],
    }, {
        at: "$.rateWalkTile = function",
        in: ONLY_ETERNAL,
        cause: "The parameter is replaced by the value of the tile, and then this value is compared with the number of the first tile.",
        effect: "The first tile is not left out. The same in `rateShotTile`.",
        fix: [
            {at: "tile = $.getTile(tile)!;", above: "rateWalkTile(", before: ["if (eq($.lineStartTile, tile)) {", "    return;", "}"]},
            {at: "tile = $.getTile(tile)!;", above: "rateShotTile(", before: ["if (eq($.lineStartTile, tile)) {", "    return;", "}"]},
        ],
        fixed: "a monster no longer stands in its own way, so it walks straight to Isaac more often.",
        questionable: true,
    }, {
        at: "$.optionsLeft = optionCount - 1;",
        cause: "The number is lowered by one here and once more below.",
        effect: "The last option of such a chain never comes, the others share its chance. There is only one chain, the colours in which Isaac flashes while " +
            "he is invincible: the violet one is missing.",
        fix: [{change: "optionCount - 1", by: "optionCount"}],
    }, {
        at: "if ($.vectorY < $.current?.positionX) {",
        cause: "The place from top to bottom is compared with the one from left to right: `trg.xp` instead of `trg.yp`.",
        effect: "None in the game: nothing calls this function.",
        fix: [{change: "$.current?.positionX", by: "$.current?.positionY"}],
    },
    // arguments
    {
        at: "$.getDistanceWithin($.current, $.targetTileX, ", found: true,
        in: ONLY_ETERNAL,
        cause: "A comma instead of a dot: `trg, xpp` instead of `trg.xpp`. So there is one argument more, and the first one is a thing instead of a number.",
        effect: "The distance is always undefined: the baby drops the place it has chosen every time, instead of only if it is near Isaac.",
        fix: [{
            change: "$.getDistanceWithin($.current, $.targetTileX, $.current?.aimY, $.player?.positionX, $.player?.positionY, 810000)",
            by: "$.getDistanceWithin($.current?.aimX, $.current?.aimY, $.player?.positionX, $.player?.positionY, 810000)",
        }],
        fixed: "it may appear at a distance of 100 from Isaac, in the original it is at least 200.",
        questionable: true,
    }, {
        at: "$.getVectorLength($.current?.velocityX + $.current?.velocityY)",
        cause: "A plus instead of a comma between the two arguments, so the second one is missing.",
        effect: "The speed is always 0.001, so whoever jumps always counts as slow and the branch for a fast jump below is never reached.",
        fix: [{
            change: "$.getVectorLength($.current?.velocityX + $.current?.velocityY)",
            by: "$.getVectorLength($.current?.velocityX, $.current?.velocityY)",
        }],
        questionable: true,
    }, {
        at: "$.current?.positionY - 10, $.aux1));",
        cause: "The bracket is in the wrong place: the strength is passed to `getTileAt` instead of `damageTile`.",
        effect: "The last of the five tiles around a tear is never damaged with the strength of a strong tear.",
        fix: [{instead: ["$.damageTile($.getTileAt($.current?.positionX, $.current?.positionY - 10), $.aux1);"]}],
    }, {
        at: "$.shootShot = function",
        cause: "16 calls pass the kind of the shooter as an eighth argument, as `createThing` has it, and only then the one that is meant here.",
        effect: "None in the game: the kind is never 0, so it counts as true like the argument that was meant.",
        unfixed: "nothing would change.",
    },
    // loops
    {
        at: "for ($.i = 0; $.i < $.doors?.length; $.i++) {", above: "let isBreakable = true;",
        in: ONLY_ETERNAL,
        cause: "The search for a door uses `trg`, which holds the thing that is moved in this loop, and does not put it back.",
        effect: "What breaks rocks, a shot of an embryo, is not handled further in this frame, the last door is instead. A door has no speed, so the rubble of " +
            "the rock always falls up and fills a pit there, wherever the shot came from.",
        fix: [{
            instead: [
                "for ($.i = 0; $.i < $.doors?.length; $.i++) {",
                "    if (eq($.doors?.[$.i]?.doorCell, $.tmp1)) {",
                "        isBreakable = false;",
                "    }",
                "}",
            ],
        }],
    }, {
        at: "$.things?.splice?.($.index, 1);",
        cause: "The loop goes on by one although the next thing has moved up to the place of the removed one.",
        effect: "The thing behind a removed one is left out, so of two finished neighbours the second one disappears a frame later.",
        fix: [{instead: ["$.things?.splice?.($.index, 1);", "$.index--;"]}],
    },
];
