// Mistakes of the original game. They stay as they are, because the port has to behave like the SWF, but the converter puts a note that starts
// with "BUG OF THE ORIGINAL" above each of them and lists all of them in ORIGINAL-BUGS.md.
//
// Only what is proved by the code belongs here: what is written there, what was meant and what the difference is in the game. Names in the
// causes are those of the original, because most of these mistakes are misprints. Repeated or superfluous conditions without any effect are
// no bugs, those the compiler complains about are in `exceptions` in types.ts.
export interface Bug {
    /** A part of the line as it is printed, and of the two lines above it if that is not enough. */
    at: string;
    above?: string;
    /** In how many places it is, 1 without it. */
    times?: number;
    cause: string;
    effect: string;
    /** The compiler finds it too, so the line needs an exception. */
    found?: true;
}

export const bugs: Bug[] = [
    // names
    {
        at: "$.randrom?.(3) == 0", found: true,
        cause: "Misprint: `randrom(3)` instead of `random(3)`. There is no such function, the call gives undefined and that is never 0.",
        effect: "As the champion 23 Mom always calls the monsters of the second list, those of the first one never come.",
    }, {
        at: "?.sprite?.currentframe != 4", found: true,
        cause: "Misprint: `currentframe` instead of `_currentframe`. It is undefined and so never 4.",
        effect: "This part of the condition is always true: as the champion 23 Monstro makes his extra step in frame 4 of his picture too.",
    }, {
        at: "?._curretnframe != 7", found: true,
        cause: "Misprint: `_curretnframe` instead of `_currentframe`. It is undefined and so never 7.",
        effect: "This part of the condition is always true: the pickups with frame 7 are slowed down too, although they were to be left out.",
    }, {
        at: "_root.chap > 2 ||",
        cause: "Misprint: `chap` instead of `chaps`, the number of the floor. Nothing sets it, so the comparison is never true.",
        effect: "On the alternative floors this group of bosses never comes, instead of only from the third floor on.",
    }, {
        at: "_root.bosslv1 < 70",
        cause: "Wrong name: `bosslv1` is set nowhere, the three conditions next to it use `bossl`, the cell of the boss room. The comparison is never true.",
        effect: "On a floor with two bosses the second boss room is never tried below the first one.",
    }, {
        at: "!eq(targetX, $.gro)",
        cause: "Misprint: `gro` instead of `grox`, which the function has set to the first tile of the line. Nothing sets `gro`.",
        effect: "The first tile is not left out: whoever is on a closed block himself never has a free line.",
    }, {
        at: "$.tier == 3",
        cause: "The thing is missing: `tier == 3` instead of `trg.tier == 3`. The room has no `tier`, so the condition is never true.",
        effect: "The smallest parts of Envy keep the speed 0.25 + 3 * 0.1 = 0.55 instead of the 0.35 that is meant here.",
    }, {
        at: "$.current?.speczo != 23",
        cause: "Misprint: `speczo` instead of `specoz`, the type of a champion. Nothing sets it, so the comparison is always true.",
        effect: "The exception for the champion 23 has no effect, he charges here like the others.",
    }, {
        at: "thing?.freez + 1)",
        cause: "Misprint: `freez` instead of `frezz`, the timer that the lines above have set. The result is not a number.",
        effect: "None in the game: `updateTint` in the next line writes the right frame.",
    }, {
        at: "safe($.tgr2).actsWhileAppearing = true;",
        cause: "Misprint: `tgr2` instead of `trg2`, and the hopper is in a local variable here anyway. Nothing gets the value.",
        effect: "None in the game: the hopper is switched to frame 2 above, and the value counts only in frame 4, while a monster appears.",
    }, {
        at: "if ($.mhheart) {",
        cause: "Forgotten variable: nothing sets `mhheart`.",
        effect: "The muffled laugh of Mom, `Mom_Vox_Filtered_EvilLaugh`, is never heard.",
    }, {
        at: "$.playSound?.(", times: 2, found: true,
        cause: "`_root` is missing: the function belongs to the main timeline, the room has none of this name.",
        effect: "None any more: the movie has no sounds `bh` and `mh` either, so these bumps would be silent anyway.",
    },
    // conditions
    {
        at: "(!$.blackBloodMode as any) == 2",
        cause: "`!x == 2` instead of `x != 2`: the `!` belongs to `x` alone, and true or false is never equal to 2.",
        effect: "A clotty never turns into the monster 17 when it dies.",
    }, {
        at: "(!$.current?.kind as any) == 88",
        cause: "`!x == 88` instead of `x != 88`: the `!` belongs to `x` alone, and true or false is never equal to 88.",
        effect: "This part of the condition is never true: every boil starts its attack only with a chance of 1 in 50 per frame.",
    }, {
        at: "(!$.current?.sprite?._currentframe as any) != 9",
        cause: "`!x != 9` instead of `x != 9`: the `!` belongs to `x` alone, and true or false is never equal to 9.",
        effect: "This part of the condition is always true, frame 9 is not left out.",
    }, {
        at: "} else if ($.higherThing?.item == Item.WiggleWorm) {", above: "_root.headLook = 11;", found: true,
        cause: "The item 59 has two branches in this chain, only the first one is ever reached.",
        effect: "The item never sets `weaponLook` to 11.",
    }, {
        at: "} else if ($.tmp9) {", above: "\"m28-1.mp3\"",
        cause: "The same condition as in the branch above, the super secret room, instead of another room.",
        effect: "The music `m25` is never played.",
    }, {
        at: "if (_root.floorNumber > 1) {", above: "$.fillItemPools();",
        cause: "The function has set the floor to 1 further up, so this is never true.",
        effect: "The bombs, keys and items for a start on a later floor are never given.",
    }, {
        at: "if (_root.character == Character.Cain) {", above: "_root.tearRange -= 5;",
        cause: "The condition and the line below it are there twice.",
        effect: "Cain loses 5 of his range two times.",
    }, {
        at: "if (eq($.lastLibraryPick, index)) {",
        cause: "The variable is set only inside of the condition that asks for it, so it stays undefined and the condition is never true.",
        effect: "The library may offer the same item twice in a row, which this was to prevent.",
    },
    // values
    {
        at: "if (_root.unlocks?.[Unlock.LilChubby]) {",
        cause: "Two items are mixed up in this condition and the next one.",
        effect: "Lil Chubby unlocked brings Loki's Horns into the pool of the treasure rooms, and Loki's Horns unlocked bring Lil Chubby.",
    }, {
        at: "safe(thing).pushX = safe(thing).velocityY = ",
        cause: "`xb` a second time instead of `yb`, copied from the line above.",
        effect: "What is created while other things die gets its vertical speed added to the horizontal one, and its vertical speed becomes " +
            "\"not a number\". Somebody has seen that and mended it for shards and gibs: `updatePhysics` gives them 0.7 of the first speed then.",
    }, {
        at: "safe($.other).maxHp = safe($.third).hp *= 0.5;",
        cause: "`trg2.mhp` a second time instead of `trg3.mhp`, copied from the line above.",
        effect: "The third part of The Fallen keeps the full maximum: its share of the health bar is only half full, and it gets to the phase that " +
            "depends on the health sooner.",
    }, {
        at: "$.tmp5 = 15;", above: "amount > 15",
        cause: "The limit is written to `tmp5` instead of the amount.",
        effect: "There is no limit: after a hitch the fade leaps on by the whole time that has passed.",
    }, {
        at: "$.rateWalkTile = function",
        cause: "The parameter is replaced by the value of the tile, and then this value is compared with the number of the first tile.",
        effect: "The first tile is not left out. The same in `rateShotTile`.",
    }, {
        at: "$.optionsLeft = optionCount - 1;",
        cause: "The number is lowered by one here and once more below.",
        effect: "The last option of every such chain never comes, the others share its chance.",
    }, {
        at: "if ($.vectorY < $.current?.positionX) {",
        cause: "The place from top to bottom is compared with the one from left to right: `trg.xp` instead of `trg.yp`.",
        effect: "None in the game: nothing calls this function.",
    },
    // arguments
    {
        at: "$.getDistanceWithin($.current, $.targetTileX, ", found: true,
        cause: "A comma instead of a dot: `trg, xpp` instead of `trg.xpp`. So there is one argument more, and the first one is a thing instead of a number.",
        effect: "The distance is always undefined: the baby drops the place it has chosen every time, instead of only if it is near Isaac.",
    }, {
        at: "$.getVectorLength($.current?.velocityX + $.current?.velocityY)",
        cause: "A plus instead of a comma between the two arguments, so the second one is missing.",
        effect: "The speed is always 0.001, so whoever jumps always counts as slow and the branch for a fast jump below is never reached.",
    }, {
        at: "$.current?.positionY - 10, $.aux1));",
        cause: "The bracket is in the wrong place: the strength is passed to `getTileAt` instead of `damageTile`.",
        effect: "The last of the five tiles around a tear is never damaged with the strength of a strong tear.",
    }, {
        at: "$.shootShot = function",
        cause: "16 calls pass the kind of the shooter as an eighth argument, as `createThing` has it, and only then the one that is meant here.",
        effect: "None in the game: the kind is never 0, so it counts as true like the argument that was meant.",
    },
    // loops
    {
        at: "$.current = $.doors?.[$.i];", above: "$.i < $.doors?.length",
        cause: "The search for a door uses `trg`, which holds the thing that is moved in this loop, and does not put it back.",
        effect: "What breaks rocks is not handled further in this frame, the last door is instead: the rock flies apart without a direction and " +
            "the thing does not bounce off it.",
    }, {
        at: "$.things?.splice?.($.index, 1);",
        cause: "The loop goes on by one although the next thing has moved up to the place of the removed one.",
        effect: "The thing behind a removed one is left out, so of two finished neighbours the second one disappears a frame later.",
    },
];
