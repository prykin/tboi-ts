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
    /** The versions that need this part of the repair, without it all that have the mistake. */
    in?: Version[];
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

const SINCE_WOTL: Version[] = ["wotl", "eternal"], ONLY_ETERNAL: Version[] = ["eternal"], UNTIL_WOTL: Version[] = ["original", "wotl"],
    ONLY_WOTL: Version[] = ["wotl"], ONLY_ORIGINAL: Version[] = ["original"];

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
        effect: "The speed is always 0.001, so whoever jumps always counts as slow. In Eternal Edition the branch for a fast jump below is never reached " +
            "because of that.",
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
    // found by comparing the three versions: in all of them, or since the first release
    {
        at: "($.current?.positionX - $.current?.aimY) * $.current?.velocityX > 0",
        times: {original: 3, wotl: 3, eternal: 2},
        cause: "`aimY` instead of `aimX`: the place from left to right is compared with the height where the charge began. Eternal Edition has it right " +
            "for Famine.",
        effect: "War and the head of the Headless Horseman, in the older versions Famine too, end a charge at a column that depends on the height of the " +
            "charge instead of the place where it began.",
        fix: [
            {change: "$.current?.aimY", by: "$.current?.aimX"},
            // the newer versions write the edge of the room over the start of War's charge, for the riders that follow Conquest
            {at: "safe($.current).aimX = safe($.current).positionX = 10;", in: SINCE_WOTL, instead: ["safe($.current).positionX = 10;"]},
            {at: "safe($.current).aimX = safe($.current).positionX = 630;", in: SINCE_WOTL, instead: ["safe($.current).positionX = 630;"]},
            {
                at: "$.other = $.createThing($.current?.aimX, random(300) + 150, 0, $.current?.velocityX, 0, 0, Kind.War);", in: SINCE_WOTL,
                change: "$.current?.aimX", by: "$.current?.velocityX > 0 ? 10 : 630",
            },
        ],
        questionable: true,
    }, {
        at: "} else if ($.tmp1 == 0 && _root.floorNumber != 1) {",
        times: {eternal: 2},
        cause: "The condition `tmp1 == 0` is there twice, the branch with the first one has already taken it.",
        effect: "Telepills, in Eternal Edition Teleport! too, never lead to the devil or angel room, only to the error room and the others.",
        unfixed: "a way to a deal for one pill would be too good, so the game is better as it is.",
    },
    // since Wrath of the Lamb
    {
        at: "if (thing?.chubSegments?.length < 2 || ",
        in: SINCE_WOTL,
        cause: "The list of the thing instead of the one of the room, `trg` is too much. Only Chub has a list of his own, for all others the comparison is " +
            "never true. The first release has it right.",
        effect: "Apart from Chub no monster marks its tile as taken any more: Brain, Leech, Spitty, Charger, Knight and others plan their way through each other.",
        fix: [{change: "thing?.chubSegments?.length", by: "$.chubSegments?.length"}],
        questionable: true,
    }, {
        at: "random(4) == 0 && $.itemCounts)",
        in: SINCE_WOTL,
        cause: "The index is missing: `ups` instead of `ups[75]`, the PHD, as in the first release. A list is always true.",
        effect: "The pill for more or fewer tears comes with 2 of 5 instead of 1 of 5 at this point without the PHD too, so all pills behind it are rarer.",
        fix: [{change: "$.itemCounts", by: "$.itemCounts?.[Item.PHD]"}],
        questionable: true,
    }, {
        at: "if ($.isBrimstone) {",
        in: SINCE_WOTL,
        cause: "The first release asks for the item Brimstone here. The new variable is set only while Brimstone itself fires, not for Shoop da Whoop!, but the " +
            "branch of Brimstone below takes both.",
        effect: "With Brimstone the laser of Shoop da Whoop! does a third of its damage, and it is only as long as the laser before it: without one it hits nobody.",
        fix: [{
            change: "$.isBrimstone",
            by: "$.isBrimstone || !thinBeamMode && eq(shooter, $.player) && $.itemCounts?.[Item.Brimstone]",
        }],
        questionable: true,
    }, {
        at: "$.spitSpidersOrShots(true);", above: "if ($.bossVariant) { if (random(2) == 0) {",
        in: SINCE_WOTL,
        cause: "`spitSpidersOrShots` writes the spider into `trg2`, which holds the list of the new flies here.",
        effect: "Whenever The Husk spits a spider too, the loop below misses his flies: they attack at once instead of circling around him.",
        fix: [{instead: ["const flies = $.other;", "$.spitSpidersOrShots(true);", "$.other = flies;"]}],
        questionable: true,
    }, {
        at: "$.current?.sprite?.sprite?._currentframe < 6 && $.current?.sprite?.sprite?._currentframe > 73",
        in: SINCE_WOTL,
        cause: "`&&` instead of `||`: no number is below 6 and above 73.",
        effect: "Daddy Long Legs and Triachnid can not be hit during the whole action 6, although its beginning and its end were meant to be open.",
        fix: [{
            change: "$.current?.sprite?.sprite?._currentframe < 6 && $.current?.sprite?.sprite?._currentframe > 73",
            by: "($.current?.sprite?.sprite?._currentframe < 6 || $.current?.sprite?.sprite?._currentframe > 73)",
        }],
        questionable: true,
    }, {
        at: "} else if (random(40) == 0 && $.current?.fire < -180) {",
        in: SINCE_WOTL,
        cause: "The condition above has already taken every number below 0, so this one is never true.",
        effect: "The brother of The Blighted Ovum does not give up any more: once he goes for the height of Isaac, he stays with it until he can fire his laser.",
        fix: [{at: "if ($.current?.fire < 0) {", above: "safe($.current).fire--;", change: "$.current?.fire < 0", by: "$.current?.fire < 0 && !($.current?.fire < -180)"}],
        questionable: true,
    }, {
        at: "if (_root.floorNumber > 2 && !_root.ultraPrideMet && random(10) == 0) {",
        in: SINCE_WOTL,
        cause: "Nothing asks whether the floor has a room for a mini-boss at all, about three of four have none.",
        effect: "Ultra Pride counts as met without having been there, so he comes about four times less often than the 1 of 10 says.",
        fix: [{change: "!_root.ultraPrideMet", by: "!_root.ultraPrideMet && _root.miniBossRoom != undefined"}],
        questionable: true,
    }, {
        at: "$.tmp11 = $.roomFrame * 0.04 * 3.141592653589793 + $.current?.wtf / 2;",
        in: SINCE_WOTL,
        cause: "The sign is turned before the line that sets the variable instead of after it. The branch for the Hanger above has the right order.",
        effect: "All flies that circle around a monster go the same way round, instead of every second one the other way.",
        fix: [{
            change: "$.roomFrame * 0.04 * 3.141592653589793 + $.current?.wtf / 2",
            by: "($.roomFrame * 0.04 * 3.141592653589793 + $.current?.wtf / 2) * ($.current?.wtf % 2 == 0 ? -1 : 1)",
        }],
        questionable: true,
    }, {
        at: "safe($.itemCounts)[Item.WhoreOfBabylon] = false",
        in: SINCE_WOTL,
        cause: "The first release copies the number of the item before this line, the newer ones at the end of the function, which overwrites it.",
        effect: "In the room where Isaac finds it, Whore of Babylon works with any number of hearts instead of only with half a one.",
        fix: [{
            at: "safe($.itemCounts)[$.higherThing?.item] = _root.itemCounts?.[$.higherThing?.item];",
            change: "_root.itemCounts?.[$.higherThing?.item]",
            by: "($.higherThing?.item == Item.WhoreOfBabylon && !($.player?.hp < 1) ? 0 : _root.itemCounts?.[$.higherThing?.item])",
        }],
        questionable: true,
    }, {
        at: "} else if (eq(_root.currentRoom, _root.bossRoom) || eq(_root.currentRoom, _root.miniBossRoom)) {", above: "band aid pick up.wav",
        in: SINCE_WOTL,
        cause: "`firstBossRoom`, the room of the first of two bosses, is missing.",
        effect: "The item of the first boss on a double floor sounds like one from any other room.",
        fix: [{
            change: "eq(_root.currentRoom, _root.bossRoom)",
            by: "(eq(_root.currentRoom, _root.bossRoom) || eq(_root.currentRoom, _root.firstBossRoom))",
        }],
    }, {
        at: "if (!(_root.currentRoom > 0)) {", above: "$.teleportTarget = _root.previousRoom;",
        in: SINCE_WOTL,
        cause: "`currentRoom` instead of `previousRoom`: Isaac always is in a room, but after a teleport there is none before it.",
        effect: "After a teleport the Cursed Skull brings Isaac to any room instead of the first one of the floor.",
        fix: [{change: "_root.currentRoom", by: "_root.previousRoom"}],
        questionable: true,
    }, {
        at: "safe($.itemCounts)[Item.TheCommonCold] = 0;",
        in: SINCE_WOTL,
        cause: "0 instead of 1: Pinky Eye gives poison, as it does with tears, and takes it away here.",
        effect: "With Technology the trinket never poisons, and with The Common Cold a tenth of the lasers has no poison either.",
        fix: [{instead: ["safe($.itemCounts)[Item.TheCommonCold] = 1;"]}],
        questionable: true,
    }, {
        at: "if (eq(_root.bossRoom, _root.currentRoom)", above: "$.tmp2 = $.current?.positionY; }",
        in: SINCE_WOTL,
        cause: "`firstBossRoom`, the room of the first of two bosses, is missing.",
        effect: "The first boss of a double floor leaves no hearts.",
        fix: [{
            change: "eq(_root.bossRoom, _root.currentRoom)",
            by: "(eq(_root.bossRoom, _root.currentRoom) || eq(_root.firstBossRoom, _root.currentRoom))",
        }],
        questionable: true,
    }, {
        at: "if (_root.activeItem != ActiveItem.APony || $.roomFrame < 3) {",
        in: SINCE_WOTL,
        cause: "The new White Pony was forgotten beside A Pony, the lines around it know both.",
        effect: "A White Pony that stands still turns to the front, A Pony looks where it has gone.",
        fix: [{
            change: "_root.activeItem != ActiveItem.APony",
            by: "_root.activeItem != ActiveItem.APony && _root.activeItem != ActiveItem.WhitePony",
        }],
    }, {
        at: "$.tmp1 = [81, 134, 133, 145];",
        in: SINCE_WOTL,
        cause: "134, Guppy's Tail, is in the list already, and the next line adds it once it is unlocked.",
        effect: "Red chests give Guppy's Tail from the beginning, unlocked it comes twice as often as the others.",
        fix: [{change: "[81, 134, 133, 145]", by: "[81, 133, 145]"}],
        questionable: true,
    }, {
        at: "item = $.acceptItem(_root.angelPool?.[index]);",
        in: SINCE_WOTL,
        cause: "The item is not taken out of the pool, all other pools do that right behind this line.",
        effect: "An angel room can offer the same item twice.",
        fix: [{
            instead: [
                "item = $.acceptItem(_root.angelPool?.[index]);",
                "if (item > 0) {",
                "    _root.angelPool?.splice?.(index, 1);",
                "}",
            ],
        }],
        questionable: true,
    }, {
        at: "eq(_root.currentRoom, _root.superSecretRoom) && (!eq(_root.secretRoom, $.current?.targetRoom)",
        in: SINCE_WOTL,
        cause: "The challenge room is missing in the list of the rooms whose wall stays closed, Eternal Edition has added it for the other secret room only.",
        effect: "With X-Ray Vision the way from the challenge room into the super secret room is open.",
        fix: [{
            change: "!eq(_root.currentRoom, _root.miniBossRoom)",
            by: "!eq(_root.currentRoom, _root.miniBossRoom) && !eq(_root.currentRoom, _root.challengeRoom)",
        }],
        questionable: true,
    },
    // since Eternal Edition
    {
        at: "bonusFactor = 1 + Math.random() * 0.75;",
        in: ONLY_ETERNAL,
        cause: "0.75 instead of 0.075: the steps around it are 0.05, 0.125 and 0.175.",
        effect: "From second 14 to 22 of a room eternal monsters lose up to 75 % more health per hit, in the steps before and after it 5 and 12.5 %.",
        fix: [{change: "0.75", by: "0.075"}],
        questionable: true,
    }, {
        at: "if ($.nextHitCountFrame < $.roomFrame + 7) {",
        in: ONLY_ETERNAL,
        cause: "This condition and the next one stand inside of `nextHitCountFrame < roomFrame`, so both are always true.",
        effect: "Every hit on an eternal monster counts three times, and the damage that grows with the number of hits grows three times as fast.",
        unfixed: "it seems that the time since the last hit was to decide, but nothing tells how.",
    }, {
        at: "|| $.current?.maxHp < 0 && _root.soulHearts < 1)) {",
        in: ONLY_ETERNAL,
        cause: "`cur` instead of `pl`, and the number of red hearts is never below 0. In Wrath of the Lamb the skull worked for ???, at every hit even.",
        effect: "The Cursed Skull never does anything for ???, who has no red hearts.",
        fix: [{change: "$.current?.maxHp < 0", by: "!($.player?.maxHp > 0)"}],
        fixed: "it brings him away when he has half a soul heart left, like the others with half a heart.",
        questionable: true,
    }, {
        at: "&& $.chargeStartFrame > 0) {",
        in: ONLY_ETERNAL,
        cause: "Whoever goes through a door while charging starts with -20 in the next room, and this condition takes only numbers above 0.",
        effect: "With Chocolate Milk the charge that Isaac has brought along does no more damage than a normal tear, however long he holds it.",
        fix: [{change: "$.chargeStartFrame > 0", by: "$.chargeStartFrame != undefined"}],
        questionable: true,
    }, {
        at: "$.hurtPlayer(1, 200);",
        in: ONLY_ETERNAL,
        cause: "The soul heart that is to take the hit is given before it, and nobody takes it back if there is no hit. Wrath of the Lamb puts back the " +
            "old number.",
        effect: "A deal with the devil while Isaac is invincible, right after another one or with the Book of Shadows, gives him a soul heart. With The " +
            "Wafer it is always half of one.",
        fix: [{instead: ["const soulHearts = _root.soulHearts - 1;", "$.hurtPlayer(1, 200);", "_root.soulHearts = soulHearts;"]}],
        questionable: true,
    }, {
        at: "$.hurtPlayer(10, 200);",
        in: UNTIL_WOTL,
        cause: "The hit for the price comes first, and after a hit nothing hurts Isaac for a while. So the deadly one right after it does nothing, but " +
            "the soul hearts are gone already. The Eternal Edition sets `lasth` back between the two.",
        effect: "A deal with the devil for two red hearts with room for only one, and with soul hearts: Isaac should die, but he lives on without " +
            "any heart, the place of the hearts is empty, and the next hit of any kind kills him.",
        fix: [{before: ["$.invulnerableUntil = -100;"]}],
        fixed: "he dies at once, as in the Eternal Edition.",
        questionable: true,
    }, {
        at: "if ($.player?.maxHp < 0 && $.higherThing?.item != Item.DeadCat) {",
        in: ONLY_ETERNAL,
        cause: "Only less than no room for red hearts kills Isaac. The older versions also ask whether he has any other heart when the last room is sold.",
        effect: "Whoever sells the last red heart to the devil and has no soul heart lives on without any heart. The place of the hearts is empty, and " +
            "the next hit of any kind kills him. In the older versions he dies at once.",
        unfixed: "The three soul hearts of ??? are taken so that he lives on without any as well, so it may be meant like this.",
    }, {
        at: "safe(_root.itemCounts)[Item.OneUp] = 0;",
        cause: "1up! gives back the red hearts, but nobody asks whether there is room for one. Dead Cat makes room, and ??? gets three soul hearts.",
        effect: "Whoever has no room for red hearts and lives of soul hearts comes back with 1up! without any heart. The place of the hearts is empty, " +
            "and the next hit of any kind kills him.",
        fix: [{before: [
            "if (_root.itemCounts?.[Item.OneUp] && _root.character != Character.BlueBaby && $.player?.maxHp < 1) {",
            "safe(_root.itemCounts)[Item.Dinner] += 1 - $.player?.maxHp;", "}",
        ]}],
        fixed: "he comes back with one red heart, as with Dead Cat.",
        questionable: true,
    }, {
        at: "damage = 25 + (damage - 25) * 0.85;",
        in: ONLY_ETERNAL,
        cause: "25 instead of 30, the limit in the condition above. The three steps before it use their own limit.",
        effect: "In the hard mode damage just above 30 drops to 29.3, so a bit more damage does less.",
        fix: [{instead: ["damage = 30 + (damage - 30) * 0.85;"]}],
        questionable: true,
    }, {
        at: "safe(thing).isChampion = _root.savedEnemyVariants?.[_root.currentRoom]?.[thing?.enemyNumber];",
        in: ONLY_ETERNAL,
        cause: "The list holds the number of the colour, and the first colour has the number 0, which counts as false.",
        effect: "A champion of the first colour is an ordinary monster when Isaac comes back into its room.",
        fix: [{
            change: "_root.savedEnemyVariants?.[_root.currentRoom]?.[thing?.enemyNumber]",
            by: "(_root.savedEnemyVariants?.[_root.currentRoom]?.[thing?.enemyNumber] as unknown) !== false",
        }],
        questionable: true,
    }, {
        at: "safe(thing).isEternal = 2;",
        in: ONLY_ETERNAL,
        cause: "Three conditions ask whether 23.1 is saved for this monster, but nothing ever saves it.",
        effect: "The Hive that is a mini-boss is an ordinary Hive when Isaac comes back into its room.",
        fix: [{before: ["safe(_root.savedEnemyVariants?.[_root.currentRoom])[thing?.enemyNumber] = 23.1;"]}],
        questionable: true,
    }, {
        at: "$.tmp7 = $.tmp8?.[$.k];", above: "if ($.tmp8?.[$.k] > $.tmp7) {",
        in: ONLY_ETERNAL,
        cause: "The length of a way is taken before the lines below find out whether the monster may go there. Wrath of the Lamb sets both together.",
        effect: "If the longest way is the one back, a running monster keeps another direction with this length: its goal lies behind a rock and it pushes " +
            "against it.",
        fix: [
            {change: "$.tmp8?.[$.k]", by: "$.tmp7"},
            {at: "$.tmp6 = $.k;", above: "random(100) == 0; if ($.tmp1) {", before: ["$.tmp7 = $.tmp8?.[$.k];"]},
        ],
        questionable: true,
    }, {
        at: "safe(thing).maxHp = safe(thing).hp *= 2;", above: "case Kind.Mulligan:",
        in: ONLY_ETERNAL,
        cause: "The switch has `case Mulligan` a second time, with a factor for the size. That one is never reached.",
        effect: "The eternal Mulligan is as small as an ordinary one, other eternal monsters are larger.",
        fix: [{before: ["safe(thing)._xscale = safe(thing)._yscale *= 1.3;"]}],
    }, {
        at: "random(25) == 0 && !yOrTemp || random(100) == 0 && !isMiniboss",
        in: ONLY_ETERNAL,
        cause: "Only the first of the three chances asks whether Isaac has already been in the room.",
        effect: "When he comes back into a room, a monster can be a stronger one than before.",
        fix: [{
            change: "random(25) == 0 && !yOrTemp || random(100) == 0 && !isMiniboss",
            by: "!$.isRestoredRoom && (random(25) == 0 && !yOrTemp || random(100) == 0 && !isMiniboss)",
        }],
        questionable: true,
    }, {
        at: "safe(thing).championType = -_root.savedEnemyVariants",
        in: ONLY_ETERNAL,
        cause: "Only the type 23 is given back, not `isEternal`, which belongs to it.",
        effect: "An eternal boss that Isaac has left has its colour and its health when he comes back, but some of its attacks are the ordinary ones.",
        fix: [{
            before: [
                "if (_root.savedEnemyVariants?.[_root.currentRoom]?.[thing?.enemyNumber] == -23) {",
                "    safe(thing).isEternal = true;",
                "}",
            ],
        }],
        questionable: true,
    }, {
        at: "!_root.droppedLoot?.[_root.currentRoom]?.[$.current?.current?.enemyNumber]",
        in: ONLY_ETERNAL,
        cause: "`cur` is there twice, a monster has none, and nothing creates the list of a room.",
        effect: "The guard against loot that is given twice does nothing: a champion that comes back with its room leaves something again.",
        fix: [
            {
                change: "_root.droppedLoot?.[_root.currentRoom]?.[$.current?.current?.enemyNumber]",
                by: "_root.droppedLoot?.[_root.currentRoom]?.[$.current?.enemyNumber]",
            },
            {
                at: "safe(_root.droppedLoot?.[_root.currentRoom])[$.current?.current?.enemyNumber] = true;",
                instead: [
                    "if (!_root.droppedLoot?.[_root.currentRoom]) {",
                    "    safe(_root.droppedLoot)[_root.currentRoom] = [];",
                    "}",
                    "safe(_root.droppedLoot?.[_root.currentRoom])[$.current?.enemyNumber] = true;",
                ],
            },
        ],
        questionable: true,
    }, {
        at: "random(3) == 0 && $.challengeStage == 1 && ",
        in: ONLY_ETERNAL,
        cause: "This is inside of `challengeStage > 1`, the first wave has the number 2.",
        effect: "The third set of monsters for the challenge room of the Caves, a Fistula and two of Gluttony, never comes.",
        fix: [{change: "$.challengeStage == 1", by: "$.challengeStage == 2"}],
        questionable: true,
    }, {
        at: "$.reflectedShots = [];", above: "safe(thing).frame = $.roomFrame;",
        in: ONLY_ETERNAL,
        cause: "The list belongs to the room, but it is emptied here for everything that is created.",
        effect: "The loop that turns reflected tears into shots empties its own list with the first one: of several tears in one frame only one comes back.",
        fix: [{change: "[]", by: "$.reflectedShots"}],
        questionable: true,
    }, {
        at: "if (eq(_root.currentRoom, _root.bossRoom) || eq(_root.currentRoom, _root.firstBossRoom) || eq(_root.currentRoom, _root.bossRoom)",
        in: ONLY_ETERNAL,
        cause: "`currentRoom` a second time instead of `cur.targetRoom`, the room behind the door, as in Wrath of the Lamb and in the next branch.",
        effect: "If the secret room lies beside the room of the boss, a bomb opens the wall between them.",
        fix: [{
            change: "eq(_root.currentRoom, _root.bossRoom) || eq(_root.currentRoom, _root.firstBossRoom) || eq(_root.currentRoom, _root.bossRoom)",
            by: "eq($.current?.targetRoom, _root.bossRoom) || eq($.current?.targetRoom, _root.firstBossRoom) || eq(_root.currentRoom, _root.bossRoom)",
        }],
        questionable: true,
    }, {
        at: "$.vectorY *= 0.1;", above: "$.vectorY *= 0.1;",
        in: ONLY_ETERNAL,
        cause: "`yd` a second time instead of `xd`, copied from the line above.",
        effect: "Two jumping monsters that meet in the air push each other sideways with full strength, up and down with a hundredth of it.",
        fix: [{instead: ["$.vectorX *= 0.1;"]}],
    }, {
        at: "safe($.lowerThing).velocityX /= $.tmp1;", above: "safe($.lowerThing).velocityX /= $.tmp1;",
        in: ONLY_ETERNAL,
        cause: "`xb` a second time instead of `yb`, copied from the line above.",
        effect: "A fly or Pooter that a tear hits is flung too weakly to the side and too strongly up and down.",
        fix: [{instead: ["safe($.lowerThing).velocityY /= $.tmp1;"]}],
        questionable: true,
    }, {
        at: "if (thing?.kind == Kind.LarryJr) {", above: "if (damage > 0 && thing?.maxHp > 0",
        in: ONLY_ETERNAL,
        cause: "The branch is empty: the line that marks the last part of Larry Jr. after a hit is gone, but the condition for his poop still asks for the mark.",
        effect: "When he is hit, Larry Jr. no longer drops poop five times as often.",
        fix: [{before: ["if (thing?.kind == Kind.LarryJr && !thing?.hasFollower) {", "    safe(thing).hasFollower = -1;", "}"]}],
        questionable: true,
    }, {
        at: "$.tmp7 = 9;", above: "if (!($.current?.kind < 49)) {",
        in: ONLY_ETERNAL,
        cause: "`tmp7` instead of `tmp3`, the speed. The loop below overwrites `tmp7`.",
        effect: "The shots of Gluttony's fan fly with the speed 7 of the others instead of 9.",
        fix: [{instead: ["$.tmp3 = 9;"]}],
        questionable: true,
    }, {
        at: "|| $.other?.kind < 10) {", above: "* 3.141592653589793;",
        in: ONLY_ETERNAL,
        cause: "`trg2` still holds the target of the fly before, `trg.linked` is meant.",
        effect: "A blue fly gives up its monster if the fly before it circles around Isaac.",
        fix: [{change: "$.other?.kind", by: "$.current?.linked?.kind"}],
        questionable: true,
    }, {
        at: "if ($.itemCounts?.[Item.ToughLove] && random(Math.max(1, 10 - _root.luck)) == 0) {", above: "71, 0, 116);",
        in: ONLY_ETERNAL,
        cause: "The chance for a tooth is rolled a second time instead of asking whether this tear is one.",
        effect: "With Tough Love teeth can have the colour of the tears, and tears can miss theirs.",
        fix: [{change: "$.itemCounts?.[Item.ToughLove] && random(Math.max(1, 10 - _root.luck)) == 0", by: "thing?.isTooth"}],
    }, {
        at: "if ($.current?.kind == Kind.Knight) {", above: "safe($.lowerThing).isEnding = true;",
        in: ONLY_ETERNAL,
        cause: "`trg` instead of the thing that reflects the tear, `trg` can be the tear as well.",
        effect: "How fast a Knight sends a tear back depends on who of the two is first in the list of things.",
        fix: [{change: "$.current?.kind", by: "$.higherThing?.kind"}],
        questionable: true,
    }, {
        at: "if ($.current?.championType == 23) {", above: "$.suppressEternal = true;",
        in: ONLY_ETERNAL,
        cause: "The condition around it lets the other champions in, but everything inside is only for the eternal one, and `|| true` keeps even him from " +
            "the bombs in the last branch.",
        effect: "War as a champion no longer drops bombs while he rides across the room.",
        fix: [{
            before: [
                "if ($.current?.championType != 23) {",
                "    safe($.current).hasCrossedScreen = false;",
                "    $.other = $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, Kind.BombPickup);",
                "    safe($.other).subtype = 3;",
                "}",
            ],
        }],
        questionable: true,
    }, {
        at: "_root.unusedPlayerSpeed += 0.4;",
        in: ONLY_ETERNAL,
        cause: "Misprint: `playersp` instead of `playsp`, the speed that the line above has set. Nothing reads it.",
        effect: "Lemon Mishap does not make Isaac faster.",
        fix: [{instead: ["_root.playerSpeed += 0.4;"]}],
        questionable: true,
    }, {
        at: "if ($.i > 2) {", above: "0, 0, 0, 0, Kind.Death);",
        in: ONLY_ETERNAL,
        cause: "The loop ends at 2, so `i > 2` is never true, `i > 1` fits to the other condition.",
        effect: "All three scythes of the eternal Death appear on his left side, two of them in the same place.",
        fix: [{change: "$.i > 2", by: "$.i > 1"}],
        questionable: true,
    }, {
        at: "if ($.tmp1 < 0) {", above: "case 3:",
        in: ONLY_ETERNAL,
        cause: "`tmp1` was the time since Chub began to spit, but nothing calculates it here any more. The timer `chubSpawnTimer` counts down now.",
        effect: "Chub closes his mouth again only by chance, after he has spat out a monster.",
        fix: [{change: "$.tmp1", by: "$.chubSpawnTimer"}],
    }, {
        at: "if (!otherScope.other?.championType) {", above: "if ($.current?.kind != Kind.Buttlicker) {",
        in: ONLY_ETERNAL,
        cause: "The variable holds the part behind this one. The last part has none, so it counts as an ordinary one, although it is a champion already.",
        effect: "The last part of a champion Larry Jr. gets the factors of its colour twice, as the eternal one 1.56 times the health instead of 1.25 times.",
        fix: [{change: "otherScope.other?.championType", by: "$.current?.championType"}],
        questionable: true,
    },
    // only in the older versions, Eternal Edition has repaired them
    {
        at: "if (!($.ahsut > 0)) {",
        in: UNTIL_WOTL,
        cause: "Nothing sets `ahsut`, so this is always true. Eternal Edition asks for the number of monsters here.",
        effect: "Whoever comes back to life in a room that was already cleared finds all its monsters again.",
        fix: [{change: "!($.ahsut > 0)", by: "$.lastEnemyCount > 0"}],
        questionable: true,
    }, {
        at: "safe($.clevzc)[tile] = 1.5;",
        in: UNTIL_WOTL,
        cause: "Misprint: `clevzc` instead of `clevz`, the list in which monsters look for their way. Nothing reads it.",
        effect: "Monsters plan their way through the poop that Larry Jr. and others have dropped.",
        fix: [{instead: ["safe($.solidTiles)[tile] = 1.5;"]}],
        questionable: true,
    }, {
        at: "if ($.itemCounts?.[Item.ChocolateMilk] && !$.itemCounts?.[Item.Brimstone]) {",
        in: UNTIL_WOTL,
        cause: "While Isaac does not charge a tear, `chargeStartFrame` is undefined, and the damage becomes \"not a number\".",
        effect: "With Chocolate Milk Mom's Knife, in Wrath of the Lamb the blue flies too, hurt nobody unless Isaac is charging.",
        fix: [{change: "!$.itemCounts?.[Item.Brimstone]", by: "!$.itemCounts?.[Item.Brimstone] && $.chargeStartFrame != undefined"}],
        questionable: true,
    }, {
        at: "if ($.getDistanceWithin($.other?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 150)) {",
        in: UNTIL_WOTL,
        cause: "`trg.yp`, the height of Death, instead of `trg2.yp`, that of the scythe.",
        effect: "A scythe can appear right on Isaac, and others are taken away although they are far from him.",
        fix: [{change: "$.current?.positionY", by: "$.other?.positionY"}],
        questionable: true,
    }, {
        at: "random(10) == 0 && !$.itemCounts) {",
        in: ONLY_WOTL,
        cause: "The index is missing: `ups` instead of `ups[75]`, the PHD, as in the other versions. A list is never false.",
        effect: "The pill Explosive Diarrhea does not exist in the whole game.",
        fix: [{change: "!$.itemCounts", by: "!$.itemCounts?.[Item.PHD]"}],
        questionable: true,
    }, {
        at: "$.tmp0 = 5.06;", above: "$.hasTrinket(Trinket.RustedKey)) { if (random(2) == 0) {",
        in: ONLY_WOTL,
        cause: "`tmp0` instead of `tmp2`, which all trinkets around it set and the callers read.",
        effect: "The Rusted Key does nothing.",
        fix: [
            {instead: ["$.tmp2 = 5.06;"]},
            {at: "$.tmp0 = 5.03;", above: "$.tmp0 = 5.06; } else {", instead: ["$.tmp2 = 5.03;"]},
        ],
        questionable: true,
    }, {
        at: "$.tmp1 -= _root.luck * 0.1;",
        in: ONLY_WOTL,
        cause: "Minus instead of plus: the luck is below 0 here, so the number grows, and a high number is a good reward.",
        effect: "Bad luck brings more: with -1 88 % of the cleared rooms give something and 15 % a chest, instead of 78 % and 5 %.",
        fix: [{instead: ["$.tmp1 += _root.luck * 0.1;"]}],
        questionable: true,
    }, {
        at: "_root.playerSpeed = 1 + Math.min(1, (",
        in: ONLY_WOTL,
        cause: "SMB Super Fan is in the group of the items that make slower.",
        effect: "The item takes 0.2 of the speed, although it is said to raise everything (\"All Stats Up\").",
        fix: [
            {change: "$.itemCounts?.[Item.SMBSuperFan]", by: "0"},
            {
                at: "_root.playerSpeed = 1 + Math.min(1, (", change: "$.itemCounts?.[Item.TheBelt]",
                by: "$.itemCounts?.[Item.TheBelt] + $.itemCounts?.[Item.SMBSuperFan]",
            },
        ],
        fixed: "it adds 0.3, as in Eternal Edition.",
        questionable: true,
    }, {
        at: "safe(loc2).subtype = 5;",
        in: ONLY_WOTL,
        cause: "5 is the troll bomb now, the large bomb of Mr. Mega has got the number 4. This place was forgotten.",
        effect: "With Dr. Fetus and Mr. Mega Isaac can not hurt Pride, who is immune to troll bombs.",
        fix: [{instead: ["safe(loc2).subtype = 4;"]}],
        questionable: true,
    }, {
        at: "} else if ($.current?.sprite?._currentframe == 5 || $.heartPhase == 3) {",
        in: ONLY_WOTL,
        cause: "The condition for the phase 3 belongs into the next line, where Eternal Edition has it.",
        effect: "If the last phase begins while Mom's Heart comes down, she starts to scream anew in every frame.",
        fix: [
            {change: "$.current?.sprite?._currentframe == 5 || $.heartPhase == 3", by: "$.current?.sprite?._currentframe == 5"},
            {
                at: "if ($.current?.fire < 40) {", above: "} else if ($.current?.sprite?._currentframe == 5 || $.heartPhase == 3) {",
                change: "$.current?.fire < 40", by: "$.current?.fire < 40 || $.heartPhase == 3",
            },
        ],
    }, {
        at: "if (!eq(_root.peepEyeState, $.tmp3) && $.roomFrame > 30",
        in: ONLY_WOTL,
        cause: "The number of eyes is set to the phase below, whether an eye has come out or not, instead of growing by one with each.",
        effect: "Peep loses an eye too few if one hit takes two phases, or if a phase begins in the first second.",
        fix: [
            {change: "!eq(_root.peepEyeState, $.tmp3)", by: "_root.peepEyeState < $.tmp3"},
            {
                at: "_root.peepEyeState = $.tmp3;",
                instead: ["if (_root.peepEyeState < $.tmp3 && $.roomFrame > 30) {", "    _root.peepEyeState++;", "}"],
            },
        ],
        questionable: true,
    }, {
        at: "!($.player?.maxHp > 0 || _root.soulHearts > 0)) && !isNotDeadly) {",
        in: ONLY_WOTL,
        cause: "The eternal heart is missing in the condition for the death.",
        effect: "Whoever has no red hearts, like ???, dies with the last soul heart, although he still has an eternal one.",
        fix: [{change: "!isNotDeadly", by: "!isNotDeadly && !_root.hasEternalHeart"}],
        questionable: true,
    }, {
        at: "if ($.hasTrinket(Trinket.CursedSkull)) {", above: "$.shieldTimer = 150;",
        in: ONLY_WOTL,
        cause: "The condition around it asks for half a red heart and forgets the soul hearts.",
        effect: "The Cursed Skull brings ??? away at every hit, and the others too as long as they have half a red heart and any number of soul hearts.",
        fix: [{
            change: "$.hasTrinket(Trinket.CursedSkull)",
            by: "$.hasTrinket(Trinket.CursedSkull) && (_root.soulHearts < 0.5 || !($.player?.maxHp > 0) && _root.soulHearts < 1)",
        }],
        questionable: true,
    }, {
        at: "eq(_root.currentRoom, _root.secretRoom) && (eq(_root.previousRoom, $.current?.targetRoom)",
        in: ONLY_WOTL,
        cause: "The challenge room is missing in the list of the rooms whose wall stays closed.",
        effect: "With X-Ray Vision the way from the challenge room into the secret room is open.",
        fix: [{
            change: "!eq(_root.currentRoom, _root.miniBossRoom)",
            by: "!eq(_root.currentRoom, _root.miniBossRoom) && !eq(_root.currentRoom, _root.challengeRoom)",
        }],
        questionable: true,
    }, {
        at: "if ($.ignoresSpikes) {", above: "if ($.checkHazards($.player)) {",
        in: ONLY_WOTL,
        cause: "The variable tells that a web covers the spikes of one tile, but it is still set when the other tiles are looked at.",
        effect: "Whoever touches a web is safe from creep and fire on the tiles beside it.",
        fix: [{change: "$.ignoresSpikes", by: "false"}],
        questionable: true,
    }, {
        at: "if ($.tmp8?.[$.k] > $.tmp7 && $.tmp1) {",
        in: ONLY_WOTL,
        cause: "`tmp1` is left over from the last of the four directions, the one to the left, but it is asked for all of them.",
        effect: "On the left side of a room Larry Jr., Knight, Poky and Mask often find no way at all and hesitate.",
        fix: [{change: "$.tmp8?.[$.k] > $.tmp7 && $.tmp1", by: "$.tmp8?.[$.k] > $.tmp7"}],
        questionable: true,
    }, {
        at: "$.destroyCell($.tmp3, $.current?.velocityX, $.current?.velocityY);",
        in: ONLY_WOTL,
        cause: "`destroyCell` takes no direction, it uses `tmp5` and `tmp6`. Bombs set them before the call, this place does not.",
        effect: "With the Notched Axe or The Nail the rubble of a rock falls to a side that is left to chance, so the pit behind the rock is often not filled.",
        fix: [{before: ["$.tmp5 = $.current?.velocityX;", "$.tmp6 = $.current?.velocityY;"]}],
        questionable: true,
    }, {
        at: "$.isSpaceDown && ($.roomFrame > 30 || _root.activeItem == ActiveItem.APony",
        in: ONLY_WOTL,
        cause: "The new White Pony was forgotten beside A Pony.",
        effect: "The White Pony can not be used in the first second of a room, A Pony can.",
        fix: [{
            change: "_root.activeItem == ActiveItem.APony",
            by: "(_root.activeItem == ActiveItem.APony || _root.activeItem == ActiveItem.WhitePony)",
        }],
        questionable: true,
    }, {
        at: "$.itemSubtitles = [",
        in: ONLY_WOTL,
        cause: "Five of the lines under the names belong to other items, Eternal Edition has corrected them.",
        effect: "Sacred Heart, Tooth Picks and Magic 8 Ball are said to bring more tears, MEAT! and Jesus Juice too, although none of them does.",
        fix: [{
            at: "$.achievementNames = [0, \"Maggy\"",
            before: [
                "$.itemSubtitles[182] = \"Dmg + Homing\";",
                "$.itemSubtitles[183] = \"Shot Speed Up\";",
                "$.itemSubtitles[193] = \"Dmg + HP Up\";",
                "$.itemSubtitles[194] = \"Shot Speed up\";",
                "$.itemSubtitles[197] = \"Dmg Up + Range\";",
            ],
        }],
    }, {
        at: "$.chestopenchestopen == undefined",
        in: ONLY_ORIGINAL,
        cause: "Wrong name: `chestopenchestopen` instead of `chestopen`, the chest that is being opened. Nothing sets it.",
        effect: "A chest that is touched in the same frame as a golden one takes its place: the key is gone and the content too.",
        fix: [{change: "$.chestopenchestopen", by: "$.openingContainer"}],
        questionable: true,
    }, {
        at: "} else if (_root.bossNumber == Boss.HeadlessHorseman && !$.itemCounts?.[Item.LittleChad]) {",
        in: ONLY_ORIGINAL,
        cause: "The condition for Little C.H.A.D. is copied from the branch below, A Pony is meant.",
        effect: "Whoever has Little C.H.A.D. never gets A Pony from the Headless Horseman, whoever has A Pony can get it again.",
        fix: [{change: "Item.LittleChad", by: "Item.APony"}],
        questionable: true,
    }, {
        at: "if ($.itemCounts?.[Item.BobsRottenHead]) {", above: "\"boss1_explosions\"",
        in: ONLY_ORIGINAL,
        cause: "42, Bob's Rotten Head, instead of 46, the Lucky Foot. The other lines of the machines have it right.",
        effect: "Bob's Rotten Head brings luck at the slot machine, and the Lucky Foot does nothing there.",
        fix: [{change: "Item.BobsRottenHead", by: "Item.LuckyFoot"}],
        questionable: true,
    }, {
        at: "_root.playSound(\"stoneshoot\" + random(3) + \".wav\");",
        in: ONLY_ORIGINAL,
        cause: "The `break` is missing.",
        effect: "The shots of the stone faces make the sound of the other monsters as well.",
        fix: [{instead: ["_root.playSound(\"stoneshoot\" + random(3) + \".wav\");", "break;"]}],
    }, {
        at: "if (!($.player?.hp > 0) || !($.player?.maxHp > 0 || _root.soulHearts > 0)) {",
        in: ONLY_ORIGINAL,
        cause: "The blood bank takes red hearts, so it puts the soul hearts aside for this call, and here nobody knows of them.",
        effect: "From floor 7 on, where every hit takes a whole heart, the blood bank kills whoever has only one red heart left, whatever soul hearts he has.",
        fix: [{
            before: [
                "// 201 is the blood bank, tmp11 the soul hearts that it gives back",
                "if (killer == 201 && $.tmp11 > 0 && !($.player?.hp > 0)) {",
                "    safe($.player).hp = 0.5;",
                "}",
            ],
        }],
        questionable: true,
    }, {
        at: "if ($.higherThing?.shooterKind == Kind.Greed) {", above: "$.hurtPlayer(0.5, $.higherThing?.shooterKind); }",
        in: ONLY_ORIGINAL,
        cause: "Nothing asks whether the shot has hurt Isaac, `hurtPlayer` tells it.",
        effect: "The shots of Greed take coins from Isaac while he is invincible too.",
        fix: [
            {
                at: "if ($.higherThing?.sprite?._xscale > 115) {", above: "safe($.higherThing).isEnding = true;",
                instead: [
                    "if ($.hurtPlayer($.higherThing?.sprite?._xscale > 115 ? 1 : 0.5, $.higherThing?.shooterKind) && $.higherThing?.shooterKind == Kind.Greed) {",
                    "    $.pickupToDrop = true;",
                    "}",
                ],
            },
            {change: "$.higherThing?.shooterKind == Kind.Greed", by: "false"},
        ],
        questionable: true,
    }, {
        at: "$.other?.kind == Kind.HorsemanHead) && $.current?.keepsFrameOnDeath || $.other?.kind == Kind.Pride && $.current?.subtype == 3) {",
        in: ONLY_ORIGINAL,
        cause: "Mom is missing among those who are safe from their own stomps.",
        effect: "If Mom's foot comes down near one of her open doors, it takes half of her health.",
        fix: [{
            change: "$.other?.kind == Kind.Pride && $.current?.subtype == 3",
            by: "($.other?.kind == Kind.Pride && $.current?.subtype == 3 || $.other?.kind == Kind.Mom && $.current?.kind == Kind.Mom)",
        }],
        questionable: true,
    }, {
        at: "$.deadEnds?.[random($.deadEnds?.length) + 1];",
        in: ONLY_ORIGINAL, times: 5,
        cause: "The numbers go from 1 to the length instead of from 0: the first dead end is never taken, and the last number finds nothing.",
        effect: "The first dead end of a floor never becomes a special room.",
        fix: [{change: "random($.deadEnds?.length) + 1", by: "random($.deadEnds?.length)"}],
        questionable: true,
    }, {
        at: "if (!eq(_root.currentRoom, $.challengeRoom)) {",
        cause: "`ambushMusicPlays` is the mark by which the music of a fight ends as soon as Isaac is in another room. The challenge room does not " +
            "get it, as if nobody could leave it during the fight.",
        effect: "Whoever teleports out of the challenge room or comes back to life in another room hears the music of the fight there until its " +
            "track is over, almost a minute at worst.",
        fix: [{instead: ["_root.ambushMusicPlays = true;"]}],
        fixed: "the music of the floor comes back at once, as after every other fight.",
    }, {
        at: "$.drawMinimap();", above: "$.shadowPoint = ",
        in: UNTIL_WOTL,
        cause: "The map is drawn before `loadroomups` has loaded the items of the room, so it does not know The Compass, the Treasure Map and what " +
            "The Sun has shown. The Eternal Edition draws it once more behind that.",
        effect: "With one of them the small map loses rooms and pictures for two frames whenever Isaac goes into another room, moves aside and " +
            "is put together again.",
        fix: [
            {at: "if (!($.tileValues?.length > 1)) {", above: "$.loadRoomItems();", before: ["$.drawMinimap();"]},
        ],
        fixed: "only the tiles of the two rooms change.",
    }, {
        at: "safe($.current).secretIndex--;",
        in: UNTIL_WOTL,
        cause: "The two arrows beside the found secrets are buttons that wait for the arrow keys, `on (keyPress)`, but the script of the page looks " +
            "whether these keys are down too. The buttons of the Eternal Edition do not wait for a key any more.",
        effect: "An arrow key goes on by two secrets instead of one, with an even number of them half of them can only be seen with the mouse.",
        fix: [
            {instead: ["safe($.current).secretIndex--;", "safe($.current).fire = 6;"]},
            {at: "safe($.current).secretIndex++;", instead: ["safe($.current).secretIndex++;", "safe($.current).fire = 6;"]},
        ],
        fixed: "after the button the page waits as long as after a step of its own.",
    }, {
        at: "if (random(20) != 0 || $.wasVisited) {",
        in: SINCE_WOTL,
        cause: "Chance decides whether a poop is a golden one or one with an Eternal Fly and whether a fire is a red one, but nothing remembers " +
            "the result. For a room that Isaac knows `wasVisited` only prevents that it is decided again, and then each becomes what most " +
            "of them are.",
        effect: "When Isaac comes back into a room, a golden poop has turned into one with an Eternal Fly or into an ordinary one, a poop that got " +
            "its fly by chance has lost it, and a red fire that came by chance is an ordinary one that does not shoot.",
        fix: [
            {
                at: "_root.roomBlockFrames = [];",
                before: [
                    "// what chance has made of the blocks of each room: 1 is a poop with a fly, 2 a golden one, 3 a red fire",
                    "_root.roomBlockForms = [];",
                ],
            },
            {
                at: "if (random(40) != 0 || $.wasVisited) {", above: "case 1.4:", change: "random(40) != 0 || $.wasVisited",
                by: "(random(40) != 0 || $.wasVisited) && !_root.roomBlockForms?.[_root.currentRoom]?.[$.index]",
            },
            {at: "safe($.tileValues)[$.index] = 1.4;", before: ["((_root.roomBlockForms ??= [])[_root.currentRoom] ??= [])[$.index] = 3;"]},
            {
                at: "if (random(40) != 0 || $.wasVisited) {", above: "case 1.5:", change: "random(40) != 0 || $.wasVisited",
                by: "(random(40) != 0 || $.wasVisited) && !_root.roomBlockForms?.[_root.currentRoom]?.[$.index]",
            },
            {
                change: "random(20) != 0 || $.wasVisited",
                by: "(random(20) != 0 || $.wasVisited || _root.roomBlockForms?.[_root.currentRoom]?.[$.index] == 1) && " +
                    "_root.roomBlockForms?.[_root.currentRoom]?.[$.index] != 2",
            },
            {at: "safe($.current).isFlyPoop = true;", before: ["((_root.roomBlockForms ??= [])[_root.currentRoom] ??= [])[$.index] = 1;"]},
            {at: "safe($.current).isGolden = true;", before: ["((_root.roomBlockForms ??= [])[_root.currentRoom] ??= [])[$.index] = 2;"]},
        ],
        fixed: "a golden poop stays golden, a fly stays with its poop until that is broken, and a red fire stays red.",
        questionable: true,
    }, {
        at: "_root.lastGreedFloor = 0;",
        in: UNTIL_WOTL,
        cause: "A new run sets back the floor of the last Greed, `lastkeeps`, but not the one of the last door to the devil room, `lastdev`. The " +
            "Eternal Edition does.",
        effect: "Until the game is started again a door of the run before still counts: a door on the sixth floor leaves a quarter of the chance on " +
            "the floors 2 to 7 of the next run, until a new one opens. In Wrath of the Lamb the first door of a run can be that of an angel then.",
        unfixed: "it is a matter of taste, so the setting `qualityOfLife` of the port does it, outside of the generated code.",
    },
];
