import type {FunctionNames} from "./index.ts";

/** Names of the functions and of what is inside of them: "game.create" is a function of the room, "7272.xxs" one of the clip 7272. */
export const functions: Record<string, FunctionNames> = {
    "root.nooo": {
        name: "quitGame",
        about: "Closes the program: through the Windows shell (mdm), without it with fscommand quit.",
    },
    "root.ffss1": {
        name: "toNumberFlag", params: ["value"],
        types: ["number | boolean | undefined -> any"],
        returns: "number",
        about: "Makes a value fit for the text save: true becomes 1, everything that is not greater than 0 becomes 0, other numbers " +
            "stay. Returns it.",
    },
    "root.add": {
        name: "appendToSave", params: ["value"],
        types: ["(boolean | number)[] | boolean | number | undefined -> any"],
        about: "Adds a comma and one field of the save to the text in tmp1. The elements of a list are joined with an apostrophe; " +
            "false and undefined become 0.",
    },
    "root.sub": {
        name: "readFromSave", params: ["asList"], locals: {loc1: "field"},
        types: ["boolean"],
        optional: 1,
        returns: "any",
        localTypes: {field: "any"},
        about: "Returns the next field of the text save (tmp1 counts them) as a number, boolean or undefined, with asList as a list " +
            "of numbers.",
    },
    "root.aloc": {
        name: "encodeTextSave",
        about: "Puts the unlocks (as changed digits of the cipher) and the counters of the save into one line of text, textSave, for " +
            "serial.txt. The field frog is written twice, so both sides skip the first one.",
    },
    "root.aloc2": {
        name: "loadTextSave", locals: {loc3: "appPath", loc2: "text"},
        about: "Reads serial.txt next to the program. Counters are taken over only once and only by a young save (so.data.cocks marks " +
            "that), unlocks whose digits match are added each time. Does nothing without the Windows shell.",
    },
    "root.soundy": {
        name: "playSound", params: ["soundName", "volume", "always"],
        types: ["string", "number", "boolean"],
        optional: 2,
        returns: "SoundClip | undefined",
        about: "Plays a sound of the library, each name at most once in a frame and only if the sound is on, unless always is set. " +
            "Music becomes the next music (nextMusic) and lets the current one fade out; the boss intro is replaced by the music " +
            "of Mom, Mom's Heart and Satan. Returns the clip that owns the sound, or undefined.",
    },
    "root.soz": {
        name: "loadSave",
        about: "Opens the SharedObject 'so', fills in what is missing and takes over options, unlocks and found items to the main " +
            "timeline.",
    },
    "root.unlos": {
        name: "checkUnlocks",
        about: "Every frame: opens the window for the lowest unlock that has not been announced yet, at most one in 90 frames, and " +
            "reports its achievement. Then gives the unlocks that follow from the number of wins (2 to 10) and from other unlocks " +
            "(1..3 also open 15..17, 54 opens 56 and 57).",
    },
    "root.soundfra": {
        name: "updateSound",
        about: "Every frame: allows each sound again, handles the M key, chooses the music for the screen or room, fades the old " +
            "music out and the new one in, loops sounds and removes the finished ones. The branch for the music m25 can never run.",
    },
    "root.prelod": {
        name: "updatePreloader",
        about: "Every frame of the first screen: the shown percentage follows the loaded bytes smoothly, over 99.5 the intro begins. " +
            "Holding A only raises the speed limit. Removes itself after the first frame of the timeline.",
    },
    "root.fullf": {
        name: "applyWindowSize", params: ["toggleFullscreen"],
        types: ["boolean -> any"],
        optional: 1,
        about: "Applies full screen or the chosen window size with the shell and scales the main timeline to it, with true it " +
            "switches full screen first. The parameter is used again for the resolution of the screen.",
    },
    "root.callit": {
        name: "reportAchievements", params: ["names"], locals: {loc2: "appPath", loc3: "process"},
        types: ["unknown"],
        about: "Starts the program FlashAchievements next to the game with one or more names of achievements. Without the shell " +
            "nothing happens; on a Mac it alternates between two ways to pass the names.",
    },
    "root.doit": {
        name: "toggleOption", params: ["option"],
        types: ["MovieClip"],
        about: "Switches the option of the clicked ON/OFF text by its instance name: b0 full screen, b1 mute, b2 music, b3 left " +
            "handed keys, b4 azerty keys, b5 hard mode.",
    },
    "root.wiq": {
        name: "setWindowSize", params: ["windowSize"],
        types: ["boolean | number"],
        about: "Saves the size of the window (2 large, true medium, false small), shows it in the options and applies it.",
    },
    "root.reser": {
        name: "setResolution", params: ["resolutionIndex"],
        types: ["number"],
        about: "Saves the resolution for full screen and applies it if full screen is on. Only on Windows.",
    },
    "root.showit": {
        name: "refreshOptions",
        about: "Shows the current options on the open page of the pause menu (ON, OFF, underlined size and resolution) and hard mode " +
            "in the main menu.",
    },
    "root.qshow": {
        name: "refreshQualityButtons",
        about: "Marks the current picture quality among HIGH, MED, LOW and AUTO of the options.",
    },
    "root.qua": {
        name: "setQuality", params: ["level"],
        types: ["string"],
        optional: 1,
        about: "Sets the picture quality and saves it. Without a level it goes on to the next one: AUTO, HIGH, MEDIUM, LOW, AUTO. " +
            "AUTO draws with MEDIUM.",
    },
    "root.goblack": {
        name: "coverSceneChange",
        about: "When the scene changes (cutscenes, menu and intro each count as one, all other frames as 0) it hides the display of " +
            "the player and makes sceneCover opaque, which onEnterFrame would fade away. There is no clip with that name in the " +
            "movie, so nothing gets black.",
    },
    "root.colorit": {
        name: "tintClip", params: ["clip", "red", "green", "blue", "redOffset", "greenOffset", "blueOffset"], locals: {loc1: "color", loc2: "transform"},
        types: ["Thing | Picture | Page", "number", "number", "number", "number", "number", "number"],
        about: "Gives a clip a color transform. The game uses its own copy, this one is never called.",
    },
    "root.uncolera": {
        name: "tickUnusedCountdown",
        about: "Without effect: counts _root.itb down, which nobody sets or reads.",
    },
    "root.darky": {
        name: "fadeScreen", params: ["amount"], locals: {loc4: "transform"},
        types: ["number"],
        optional: 1,
        about: "Without an amount one step of the fade: the screen gets brighter by the time that has passed. An amount above 0 sets " +
            "the darkness; 150 starts a new game: the menu closes, the screen gets black and the timeline goes to 'game'. In the " +
            "Cathedral it fades from white.",
    },
    "root.onEnterFrame": {
        locals: {loc2: "appPath"},
        about: "One frame of everything outside of the room: sound, unlocks, fade, scene cover, preloader, which pause menu is in " +
            "use, saving (every 100 frames outside of the game or when asked), Space to skip films, and the keys I quality, H " +
            "window size, F full screen.",
    },
    "root.onAppChangeFocus": {
        params: ["event"],
        about: "Called by the shell. Leaves full screen when the window loses the focus, but not within 100 frames after a change of " +
            "the window size.",
    },
    "game.levzz": {
        name: "getTile", params: ["tile"],
        types: ["number"],
        returns: "number | undefined",
        about: "Returns the value of a tile of the room ($.tileValues). While an enemy (kind above 10) is being handled, the tiles of " +
            "the four doors count as 2, so enemies can not leave.",
    },
    "game.horsch": {
        name: "showPonyColor", params: ["clip"],
        types: ["MovieClip"],
        about: "Called by the picture of the pony: frame 2 while White Pony is the active item, frame 1 otherwise.",
    },
    "game.sloter": {
        name: "showSlotMachineKind", params: ["clip"],
        types: ["MovieClip"],
        about: "Called by parts of the slot machine picture: frame 2 if the machine above them is the fortune teller (subtype 41), " +
            "frame 1 otherwise.",
    },
    "game.pffx": {
        name: "tryAddRoom", params: ["cell"], locals: {loc3: "neighborCount"},
        types: ["Index"],
        about: "Step of the floor generator: makes the cell a room if it is empty, has less than two neighbours and the floor is not " +
            "full yet. The start cell 35 is always accepted.",
    },
    "game.hat": {
        name: "wearCostume", params: ["costume"], locals: {loc2: "slot"},
        types: ["number"],
        about: "Remembers a costume as owned and puts it into its slot of the head (0 to 5), over the costume that was there. " +
            "Costumes 42 and 58 are listed twice, the first case wins.",
    },
    "game.gish": {
        name: "showAltBossPicture", params: ["clip", "mode"],
        types: ["MovieClip", "boolean | number"],
        optional: 1,
        about: "Called by pictures of bosses to show the look of the alternate boss. Without mode: frame 1, 2 or 3 for bossVariant " +
            "false, 1 or 2. With a mode only bossVariant 2 changes the frame, and mode 2 inside of the player always gives frame " +
            "1.",
    },
    "game.dmgdo": {
        name: "getTearDamage", locals: {loc2: "damage", loc3: "characterBonus", loc5: "fullDamage", loc4: "delayFactor"},
        returns: "number",
        about: "Computes the damage of a tear from items, trinkets, character and effects. Stores the value for the pause screen in " +
            "_root.tearDamage before the trinkets are added. In hard mode high values are reduced.",
    },
    "game.omgz": {
        name: "addToTreasureOrDevilPool", params: ["item"], values: {f1: "Item"},
        types: ["Item"],
        about: "Adds an item to the treasure pool, or with a chance of one in three to the devil pool.",
    },
    "game.itemzz": {
        name: "fillItemPools",
        about: "Fills the item pools of all kinds of rooms and the trinket pool, with the unlocked items and some chance. Items of the " +
            "boss, shop and chest pools are then taken out of the treasure pool, one copy each.",
    },
    "game.picc": {
        name: "mixInPillLook", params: ["look"],
        types: ["number"],
        about: "In one of 2 cases replaces a random one of the six pill looks of this run by the given one. Defined twice with the " +
            "same body.",
    },
    "game.newstats": {
        name: "resetRun", locals: {loc2: "characterBonus"},
        about: "Sets all values of a new run: items, money, starting costume and the values of the character, item pools and pill " +
            "effects.",
    },
    "game.ender": {
        name: "takeDeadEnd", locals: {loc1: "index"},
        returns: "number",
        about: "Takes a random dead end of the floor out of $.deadEnds and returns its cell.",
    },
    "game.nch": {
        name: "checkSecretRoomNeighbor", params: ["cell"],
        types: ["number"],
        returns: "boolean | number",
        about: "Tells if a secret room may touch this cell: true for a normal room, 2 for an empty cell, false for the boss rooms, " +
            "the secret rooms and dead ends that are still free. Sets $.tmp4 to false if the cell is anything but a plain room.",
    },
    "game.ncheck1": {
        name: "canPlaceSecretRoom", params: ["cell"],
        types: ["number"],
        returns: "boolean | number",
        about: "True if all four neighbours of the cell allow a secret room next to them.",
    },
    "game.nxx": {
        name: "countRoom", params: ["cell"],
        types: ["Index"],
        returns: "number",
        about: "1 if there is a room in the cell, 0 if not.",
    },
    "game.ncheck": {
        name: "countNeighborRooms", params: ["cell"],
        types: ["Index"],
        returns: "number",
        about: "Number of rooms (0 to 4) next to the cell.",
    },
    "game.bosschoose": {
        name: "chooseBoss",
        about: "Chooses the boss of the floor. The number goes to _root.bossNumber, the frame with the room of the boss to $.tmp1, " +
            "and _root.altBossForm tells if it is an alternate form of the same enemy.",
    },
    "game.sams": {
        name: "countSkippedTreasure",
        about: "Counts the treasure rooms of the floor from which no item was taken. The first floor does not count.",
    },
    "game.hider": {
        name: "revealSecretRoom",
        about: "Marks the secret room as found and plays the music for it, once for each floor.",
    },
    "game.hider2": {
        name: "revealSuperSecretRoom",
        about: "Marks the super secret room as found and plays the music for it, once for each floor.",
    },
    "game.itmc": {
        name: "showPickupIcon",
        about: "Shows on the current map tile which pickup was left behind in the room $.index.",
    },
    "game.mapd": {
        name: "drawMinimap",
        about: "Draws the map of the floor into the bitmap of the small map: first the known rooms, then the pictures of the special " +
            "rooms that were found. In the devil room, the error room and on dark floors only one tile is drawn.",
    },
    "game.outgrid": {
        name: "getTilePosition", params: ["tile"], locals: {loc1: "column", loc2: "row"},
        types: ["number"],
        about: "Turns a tile of the room into a position, returned in $.vectorX and $.vectorY.",
    },
    "game.ingrid": {
        name: "getTileAt", params: ["posX", "posY", "keepInside"],
        types: ["number", "number", "boolean"],
        optional: 1,
        returns: "number",
        about: "Returns the tile at a position. Positions outside of the room are moved to its edge, with keepInside to the area " +
            "inside of the walls.",
    },
    "game.gridp": {
        name: "getGridCell", params: ["posX", "posY", "columnOffset", "rowOffset"],
        types: ["number", "number", "number", "number"],
        optional: 2,
        returns: "number[]",
        about: "Returns [x, y] of the first pixel of a cell of the collision grid. The grid is a bitmap, a cell of 100x100 is a row " +
            "of 10 pixels.",
    },
    "game.gridput": {
        name: "addToGrid", params: ["cell", "thingNumber"],
        types: ["number[]", "number"],
        about: "Writes the number of a thing (index + 1) into the next free pixel of a cell of the collision grid. Changes the array " +
            "that was passed.",
    },
    "game.gridput2": {
        name: "addToPassiveGrid", params: ["cell", "thingNumber"],
        types: ["number[]", "number"],
        about: "The same for the second grid. Things in it are not tested against each other, only against the player, tears, " +
            "familiars, bombs and the kinds 28 and 44.",
    },
    "game.topz": {
        name: "startProfiling", params: ["section"],
        types: ["number"],
        about: "Remembers the time at which a section of the code starts.",
    },
    "game.tip": {
        name: "stopProfiling", params: ["section"],
        types: ["number"],
        about: "Adds the time since startProfiling to the total of the section.",
    },
    "game.crand": {
        name: "getRandomVectorPart", params: ["distance"],
        types: ["number"],
        optional: 1,
        returns: "number",
        about: "Returns one part of a random vector of the given length: the first call x, the next call y of the same vector. The " +
            "second call ignores its argument.",
    },
    "game.itzz": {
        name: "isOrdinaryItem", params: ["item"], locals: {loc2: "isOrdinaryAddonItem"}, values: {f1: "Item"},
        types: ["Item"],
        returns: "boolean",
        about: "False for the strong passive items. Those are given less often the more of them Isaac already has.",
    },
    "game.itz": {
        name: "acceptItem", params: ["item"], locals: {loc2: "familiarItems", loc4: "isFamiliar", loc5: "familiarCount", loc6: "rejection"}, values: {f1: "Item"},
        types: ["Item"],
        returns: "number",
        about: "Returns the item if it may be given now and 0 if another one has to be rolled: no item twice, not more than three " +
            "shooting familiars, strong items less often. In the devil room it also sets the frame with the price.",
    },
    "game.giveit": {
        name: "pickItem", locals: {loc3: "index", loc2: "item", loc4: "attempts"}, values: {loc2: "Item"},
        returns: "number",
        about: "Picks an item from the pool that belongs to the current room, chest or beggar and takes it out of the pool. Some bosses " +
            "have items of their own. After 100 failed attempts it uses the treasure pool.",
    },
    "game.speco": {
        name: "updateTint", params: ["thing", "baseOnly"],
        types: ["Thing", "boolean"],
        optional: 1,
        about: "Sets the tint of a thing: the one of its boss variant or champion colour, and unless baseOnly the one for frozen, " +
            "poisoned, slowed or scared things over it. tintEndFrame gets the frame at which this has to be done again.",
    },
    "game.momlo": {
        name: "callIsaac",
        about: "Mom calls Isaac and one of her four doors, not the part with index 2, shows its frame 2.",
    },
    "game.atta": {
        name: "hasOwnPicture", params: ["kind"], values: {f7: "Kind"},
        types: ["Kind"],
        returns: "boolean",
        about: "True if the picture of a kind is a symbol of its own (b10, b13 ...). False for 6, 33 and 37, which are frames of the " +
            "common clip.",
    },
    "game.trgdy": {
        name: "applyHeight", params: ["curved"], locals: {loc1: "nearGround"},
        types: ["boolean"],
        optional: 1,
        about: "Moves the picture of a flying thing to its height heightOffset and keeps the shadow on the ground. With curved the " +
            "path bends down near the ground.",
    },
    "game.attach": {
        name: "attachPicture", params: ["thing", "picture"],
        types: ["Thing", "number | string -> any"],
        about: "Gives a thing the picture of a kind, or a named variant like 80-. 72 and 73 share the picture of 71, 75 to 77 the one " +
            "of 74, gibs are red from floor 7 on.",
    },
    "game.abr": {
        name: "getGruntLetter",
        returns: "string",
        about: "Returns A or B, changing with every frame, for the names of the grunt sounds.",
    },
    "game.efly": {
        name: "addEternalFly", params: ["owner"], locals: {loc1: "fly"},
        types: ["Thing"],
        returns: "Thing",
        about: "Creates a fly that circles around the owner and returns it. It can not be hurt and does not keep the doors closed.",
        in: {wotl: {returns: "undefined", about: "Creates a fly that circles around the owner. It can not be hurt and does not keep the doors closed."}},
    },
    "game.create": {
        name: "createThing", params: ["xOrTemp", "yOrTemp", "angle", "velocityX", "velocityY", "unused", "kind", "shooterKind"], locals: {loc5: "variant", loc13: "instanceName", loc11: "index", loc8: "depth", loc10: "isOwnPicture", loc2: "thing", loc9: "isMiniboss", loc12: "clipTransform", loc7: "shotSpeed"}, values: {f7: "Kind", f9: "Kind"},
        types: ["Scratch", "Scratch", "number", "number -> any", "number", "number", "number", "number"],
        optional: 1,
        returns: "Thing",
        about: "Creates a thing, adds it to $.things and returns it. The fraction of kind is the variant: 5.02 is a coin, 5.1 an " +
            "item, 26.2 the third form of enemy 26. Decides about forms, champions, eternal enemies and boss variants. The first " +
            "two parameters are the position and later on scratch variables.",
    },
    "game.specoo": {
        name: "applyBossVariant", params: ["boss"],
        types: ["Thing"],
        about: "Applies the colour variant of a boss: tint, health and size. The small variants 1 and 7 also let the loop that fills " +
            "the room run once more, so there are two bosses.",
    },
    "game.parc": {
        name: "createEffect", params: ["effect", "posX", "posY", "angle", "scalePercent", "depth"],
        types: ["string", "number", "number", "number", "number", "number"],
        optional: 3,
        returns: "Thing",
        about: "Creates an effect that nothing can collide with, like blood splashes or hearts, and returns it. Creep (bloo) goes " +
            "into the layer of its own.",
    },
    "game.rotc": {
        name: "returnUnchanged", params: ["value"],
        types: ["unknown"],
        returns: "unknown",
        about: "Returns its argument. Never called.",
    },
    "game.rand": {
        name: "getRandomOffset",
        returns: "number",
        about: "Random number from -0.5 to 0.5.",
    },
    "game.rotrund": {
        name: "normalizeAngle", params: ["angle"],
        types: ["number"],
        returns: "number",
        about: "Brings an angle in degrees into the range from -180 to 180.",
    },
    "game.rotget2": {
        name: "getAngle", params: ["deltaX", "deltaY"],
        types: ["number", "number"],
        returns: "number",
        about: "Returns the angle of a vector in degrees, from 0 to 360. 0 is up.",
    },
    "game.rotget": {
        name: "getHalfAngle", params: ["deltaX", "deltaY"],
        types: ["number", "number"],
        returns: "number",
        about: "The same without the difference between a direction and its opposite. Never called.",
    },
    "game.absmax": {
        name: "clampMagnitude", params: ["value", "limit"],
        types: ["number", "number"],
        returns: "number",
        about: "Limits a value to the range from -limit to limit.",
    },
    "game.enfget": {
        name: "getVectorLength", params: ["deltaX", "deltaY"],
        types: ["number", "number"],
        optional: 1,
        returns: "number",
        about: "Length of a vector, at least 0.001 so that one can divide by it.",
    },
    "game.enfcheckx": {
        name: "getAlignedDistance", params: ["fromX", "fromY", "toX", "toY", "limit"],
        types: ["number", "number", "number", "number", "number"],
        returns: "number | undefined",
        about: "Distance between two points if they are nearly in the same row or column (less than half a tile) and closer than " +
            "limit, otherwise undefined. The difference is left in $.vectorX and $.vectorY.",
    },
    "game.enfcheck": {
        name: "getDistanceWithin", params: ["fromX", "fromY", "toX", "toY", "limit"],
        types: ["number", "number", "number", "number", "number"],
        returns: "number | undefined",
        extra: true,
        about: "Distance between two points if it is less than limit, otherwise undefined. The difference is left in $.vectorX and " +
            "$.vectorY, the distance in $.distance.",
    },
    "game.t3d": {
        name: "showAngleFrame", params: ["clip", "angle"],
        types: ["MovieClip", "number"],
        about: "Shows one of 72 frames for the direction of a clip. Never called.",
    },
    "game.pff": {
        name: "visitPathTile", params: ["tile", "cost"],
        types: ["number", "number"],
        about: "Step of the path search: gives a tile that was not visited its (negative) distance and adds it to the next ones. " +
            "Tiles that slow down count as 7 steps.",
    },
    "game.pff1": {
        name: "considerPathTile", params: ["tile", "penalty"],
        types: ["number", "number"],
        about: "Remembers the tile as the next step of the path if it is nearer to the goal than the best one so far. Best value in " +
            "$.aux3, tile in $.bestPathTile.",
    },
    "game.pff2": {
        name: "limitByTile", params: ["tile"],
        types: ["number"],
        about: "Limits the free area around $.current by a solid tile next to it. Never called.",
    },
    "game.momkill": {
        name: "killMom",
        about: "Starts the death of Mom, of her heart or of Satan once: the sound, the red flash (bossDeathTimer) and 100 damage for " +
            "everything in the room.",
    },
    "game.hurtcol": {
        name: "flashHurt", params: ["thing"], locals: {loc2: "endFrame"},
        types: ["Thing"],
        about: "Tints a thing red after a hit, or in the matching way if it is slowed. Keeps the end of the tint that hurtThing() has " +
            "set.",
    },
    "game.hurt": {
        name: "hurtThing", params: ["thing", "damage"], locals: {loc4: "bonusFactor"},
        types: ["Thing", "number"],
        about: "Deals damage to a thing. Bosses made of several parts share it. Handles exceptions of single enemies, healing by " +
            "items after a kill, and what happens at the end of the health: some enemies turn into another one instead of dying. " +
            "Eternal enemies take more damage the longer the fight lasts.",
    },
    "game.colorit": {
        name: "setTint", params: ["thing", "redFactor", "greenFactor", "blueFactor", "redAdd", "greenAdd", "blueAdd"], locals: {loc1: "tint", loc2: "clipTransform"},
        types: ["Root | Thing | Picture | Page", "number", "number", "number", "number", "number", "number"],
        about: "Sets the colour transform of a clip and remembers it in tint.",
    },
    "game.pilcol": {
        name: "dyePlayer", params: ["red", "green", "blue"],
        types: ["number", "number", "number"],
        about: "Colours the player strongly for 30 frames and mixes the colour into his lasting tint. Used by pills and by " +
            "Infestation.",
    },
    "game.playcol": {
        name: "updatePlayerTint", params: ["hidden"],
        types: ["boolean"],
        optional: 1,
        about: "Sets tint and visibility of the player: rainbow colours while invincible, invisible in the blink frames, otherwise " +
            "his lasting tint, which gets redder with Bloody Lust.",
    },
    "game.teller": {
        name: "startTeleport",
        about: "Starts the teleport animation of the player, the room changes at its end. Does nothing in the eternal challenge room.",
    },
    "game.trixx": {
        name: "hasTrinket", params: ["trinket"], values: {f111: "Trinket"},
        types: ["Trinket"],
        returns: "boolean",
        about: "True if Isaac carries this trinket in one of his two places.",
    },
    "game.playerhurt": {
        name: "hurtPlayer", params: ["damage", "killer", "isNotDeadly"],
        types: ["number", "number", "boolean"],
        optional: 1,
        returns: "boolean | undefined",
        about: "Hurts the player if he is not protected at the moment, first the soul hearts and then the red ones, and triggers all " +
            "effects of items and trinkets that react to it. killer is the kind of the attacker, 200 and more for what the player " +
            "does to himself. Returns true if it hurt.",
    },
    "game.splater": {
        name: "drawStain", params: ["x", "y", "picture", "stainScale"], locals: {arg1: "stainY", arg2: "stainX"},
        types: ["number", "number", "number", "number"],
        about: "Draws a stain into the bitmap of stains on the floor, moved a little and turned upside down at random. Picture is the " +
            "frame of the stain clip (1 to 10 blood, others other colours), below 1 nothing is drawn.",
    },
    "game.shadow": {
        name: "drawShadow", params: ["x", "y"],
        types: ["number", "number"],
        about: "Stamps a round shadow and the shadow clip into a bitmap of shadows. Never called, and that bitmap is never created.",
    },
    "game.turd": {
        name: "placeBlock", params: ["blockName", "tile", "byMonster"], locals: {loc3: "block", loc6: "savedFrame"},
        types: ["string", "number", "boolean"],
        optional: 1,
        returns: "Thing | undefined",
        about: "Attaches a block that can be destroyed (poop, fire, egg, key block) on a tile at the point `$.vectorX`, `$.vectorY` " +
            "and returns it. After the tenth frame a free tile first becomes a poop tile; a tile whose value is not above 1.1 gets " +
            "nothing. Damage from an earlier visit is put back from the saved frames.",
        in: {
            original: {
                returns: "undefined",
                about: "Attaches a block that can be destroyed (poop, fire, egg, key block) on a tile at the point `$.vectorX`, `$.vectorY`. After " +
                    "the tenth frame a free tile first becomes a poop tile; a tile whose value is not above 1.1 gets nothing. Damage from an " +
                    "earlier visit is put back from the saved frames.",
            },
        },
    },
    "game.upa": {
        name: "loadRoomItems",
        about: "Copies the counts of the items of Isaac for this room and changes the copy: items that switch each other off, a " +
            "random item for 191, Whore of Babylon only at half a heart or less, a random item for the Liberty Cap.",
    },
    "game.curs": {
        name: "becomeBabylon",
        about: "Whore of Babylon starts: black skin, sound, overlay, and Isaac holds up item 122.",
    },
    "game.cloo": {
        name: "updateSolidTiles", locals: {loc2: "diagonal", loc1: "otherDiagonal"},
        about: "Makes a copy of the tiles with 1 for solid and 0 for free and closes gaps between two solid tiles that touch only at " +
            "a corner. Nothing reads the result.",
    },
    "game.golev": {
        name: "setUpRoom",
        about: "Builds the room once in its first frame: items the character or the challenge starts with, pictures of the tiles, " +
            "blocks, monsters and things of the layout, doors, map and the pickups left behind on an earlier visit.",
    },
    "game.spawnb": {
        name: "placeTile", params: ["marker", "value"], locals: {loc3: "tile"},
        types: ["MovieClip", "number"],
        about: "Called by the markers inside the layout clips: writes the value of the marker to the tile below it. A half " +
            "transparent marker (alpha below 75) lowers the value by 0.1, a fainter one (below 30) by 0.2, which stands for a " +
            "variant; a half transparent rock becomes a wall (1.9).",
    },
    "game.sideflip": {
        name: "faceSideways", params: ["direction", "clip"],
        types: ["number", "MovieClip"],
        optional: 1,
        about: "Mirrors a clip of `$.current` when its sign does not fit the direction. Without a clip it takes the last one used for " +
            "this thing or its picture. Small directions do nothing.",
    },
    "game.pathfind": {
        name: "walkTo", params: ["thing", "targetX", "targetY", "speedFactor"], locals: {loc6: "distanceX", loc7: "distanceY"},
        types: ["Thing", "number", "number", "number"],
        about: "One frame of walking to a point. With a free line it goes straight, otherwise along a grid of steps from the target " +
            "that is kept for a while; only one thing may search such a grid in a frame. Marks its own tile as occupied and leaves " +
            "the vector to the next point in `$.vectorX`, `$.vectorY`. targetX is reused as an index.",
    },
    "game.mhity": {
        name: "blocksShot", params: ["x", "y"],
        types: ["number", "number"],
        returns: "boolean | undefined",
        about: "True if the point is outside of the room or on a solid tile that is not a pit. Remembers the tile in " +
            "`$.lastCheckedTile`. x is reused for the value of the tile.",
    },
    "game.mhitx": {
        name: "blocksFlyer", params: ["x", "y"],
        types: ["number", "number"],
        returns: "boolean | undefined",
        about: "True if the point is outside of the room or on a wall or closed door (above 1.8, not a pit). x is reused for the " +
            "value of the tile.",
    },
    "game.mhix": {
        name: "findShotContacts",
        about: "Adds up the points of the outline number `$.aux1` that lie in something solid when it is put at `$.tmp1`, `$.tmp2`; " +
            "the sum goes to `$.tmp5`, `$.tmp6`. Tests every second point first and the others only if something was hit or the " +
            "thing touched a wall before.",
    },
    "game.shit": {
        name: "touchesCreep", params: ["x", "y"],
        types: ["number", "number"],
        returns: "boolean",
        about: "True if the point of the room lies on a puddle of creep.",
    },
    "game.mhit": {
        name: "blocksWalker", params: ["x", "y"],
        types: ["number", "number"],
        returns: "boolean | undefined",
        about: "True if the point is outside of the room or on any solid tile, pits included. x is reused for the value of the tile.",
    },
    "game.pff3": {
        name: "rateWalkTile", params: ["tile"],
        types: ["number"],
        about: "Used along a line: a solid tile sets the rating `$.tmp5` to -1, a tile occupied by a monster takes 0.1 away. Spikes and " +
            "webs (0.99) count as free.",
    },
    "game.pff3x1": {
        name: "rateShotTile", params: ["tile"],
        types: ["number"],
        about: "The same as `rateWalkTile` for shots: pits do not count, while 0.99 takes 0.1 away.",
    },
    "game.linecheckxx": {
        name: "isWallFreeLine", params: ["x", "y", "targetX", "targetY"], locals: {loc5: "stepX", loc6: "stepY", loc7: "distance", loc8: "clearness", loc2: "travelled"},
        types: ["number", "number", "number", "number"],
        returns: "boolean",
        about: "True if no wall or closed block (1.8 and more, without 1.85 and pits) lies on the line. Rocks do not stop it. targetX " +
            "is reused for the tile.",
    },
    "game.linecheckx": {
        name: "isThinLineClear", params: ["x", "y", "targetX", "targetY"], locals: {loc5: "stepX", loc6: "stepY", loc4: "distance", loc1: "travelled"},
        types: ["number", "number", "number", "number"],
        returns: "boolean",
        about: "True if a walker could go along the line; tests one point every 10 pixels, so it can slip past corners.",
    },
    "game.linecheck": {
        name: "isWideLineClear", params: ["x", "y", "targetX", "targetY"], locals: {loc5: "stepX", loc6: "stepY", loc4: "distance", loc3: "travelled"},
        types: ["number", "number", "number", "number"],
        returns: "boolean",
        about: "True if a walker 10 pixels wide could go along the line; tests four points every 6 pixels. Many occupied tiles on the " +
            "way also close it.",
    },
    "game.linechecky": {
        name: "isShotLineClear", params: ["x", "y", "targetX", "targetY"], locals: {loc5: "stepX", loc6: "stepY", loc4: "distance", loc3: "travelled"},
        types: ["number", "number", "number", "number"],
        returns: "boolean",
        about: "True if a shot could fly along the line: four points 2 pixels around it every 10 pixels, pits do not stop it. targetX " +
            "is reused for the first tile.",
    },
    "game.st11": {
        name: "showTitle", params: ["text"],
        types: ["string | number -> any"],
        about: "Shows a big line of text on the screen: name of an item, pill, boss fight or fortune.",
    },
    "game.itn2": {
        name: "getActiveItemOffset", params: ["activeItem"], values: {f1: "ActiveItem"},
        types: ["ActiveItem"],
        returns: "number",
        about: "What has to be added to the number of an active item (`_root.activeItem`) to get the id of the item: 40 for 16 and " +
            "from 18 on, otherwise 32.",
    },
    "game.itn": {
        name: "getItemIdOffset", params: ["itemId"], values: {f1: "Item"},
        types: ["Item"],
        returns: "number",
        about: "What has to be taken from the id of an item to get its number as an active item: 32 below 55, otherwise 40.",
    },
    "game.powerlevel": {
        name: "collectItem", locals: {loc2: "itemPicture", loc3: "weaponBefore"},
        about: "Gives Isaac the item of `$.higherThing`: title, sound, counts, health, looks, pickups it brings, unlocks. An active " +
            "item changes places with the one he has. Does nothing for an empty pedestal or within 30 frames after the last item. " +
            "weaponBefore is never read.",
    },
    "game.invp": {
        name: "hidePlayerThings",
        about: "Makes Isaac and everything of his (kinds up to 3: tears and familiars) invisible.",
    },
    "game.st22": {
        name: "showSubtitle", params: ["text"],
        types: ["string | number -> any"],
        about: "Shows the small line of text at the right side of the screen, 10 pixels for each letter. Nothing for 0, which the " +
            "list of texts uses for items without one. text is reused for its letters.",
    },
    "game.frez": {
        name: "freezeThing", params: ["thing"],
        types: ["Thing"],
        about: "Freezes a monster for 70 frames, Isaac as a boss (102) for 25, unless it is frozen already.",
    },
    "game.spida": {
        name: "slowThing", params: ["isDark", "thing"],
        types: ["boolean | undefined", "Thing"],
        about: "Slows a monster: 120 frames without the first argument, otherwise 60. With true it is coloured dark, otherwise pale.",
    },
    "game.spidcol": {
        name: "applyTearEffects", params: ["thing"],
        types: ["Thing"],
        about: "What a hit of a tear or laser may do besides damage: freeze (item 110), call blue flies (151 or Guppy), poison (103, " +
            "some tears), slow (89, baby 3, some tears). Chains such as Larry Jr. freeze as a whole.",
    },
    "game.eta": {
        name: "takeEternalHeart",
        about: "Takes a half eternal heart. The second one becomes a heart container.",
    },
    "game.junx": {
        name: "pickTrinket", locals: {loc2: "trinket"}, values: {loc2: "Trinket"},
        returns: "number",
        about: "Returns the id of a trinket and takes it out of the pool: The Polaroid if it is due, Counterfeit Penny from golden " +
            "poop, otherwise a random one. Returns a card if the pool is empty.",
    },
    "game.tater": {
        name: "pickCard",
        returns: "Card",
        about: "Returns the id of a random card: four times out of five a tarot card (7 to 28), otherwise a playing card (70 to 74).",
    },
    "game.pillc": {
        name: "takePocketItem", params: ["pickup"], locals: {loc3: "isRefused"},
        types: ["Thing | number -> any"],
        about: "Isaac takes a pill (1 to 6), card or trinket (29 to 68) and drops the one he had. The argument is a pickup, or 4 for " +
            "a random pill, 3 for a random card, above 7 the id itself. A second trinket fits only with item 139, and the Tick " +
            "(53) can not be put down.",
    },
    "game.coincol": {
        name: "getCoinValue", params: ["coin"],
        types: ["Thing"],
        returns: "number",
        about: "Returns what a coin is worth (1, 5 for a nickel, 10 for a dime), plays its sound and shows its name.",
    },
    "game.ader": {
        name: "payHalfHeart", params: ["isSilent"], locals: {loc2: "isCovered"},
        types: ["boolean"],
        optional: 1,
        about: "Isaac pays half a heart, for the blood machine or the IV bag. Red hearts are used before soul hearts, and in late " +
            "chapters he can not die of his last half of a red heart as long as he has soul hearts. More than 20 payments unlock " +
            "36.",
    },
    "game.coinzz": {
        name: "loseCoins", params: ["stealsKeysOrBombs"],
        types: ["boolean | number"],
        about: "Makes Isaac drop coins in this frame, if he can be hurt at the moment. With true two times out of three keys or bombs " +
            "instead.",
    },
    "game.balljunk": {
        name: "handleContact",
        about: "What happens when `$.lowerThing` and `$.higherThing` touch, by their kinds: Isaac is hurt, takes pickups, uses " +
            "machines, buys, opens chests, leaves the floor; parts of Envy grow together. Sets `$.hasNoEffect` when they shall not " +
            "push each other.",
    },
    "game.ballhit": {
        name: "collideThings", params: ["firstIndex", "secondIndex"],
        types: ["Index", "number"],
        about: "Two things touch. Handles each pair once in a frame: orders them by kind into `$.lowerThing` and `$.higherThing`, " +
            "damage by tears and familiars, then pushes them apart by their mass.",
    },
    "game.nextcha": {
        name: "goToNextChapter",
        about: "Leaves the floor for the next chapter.",
    },
    "game.pull": {
        name: "pullTogether", params: ["firstIndex", "secondIndex", "ropeLength", "strength", "legIndex"],
        types: ["number -> any", "number -> any", "number", "number", "number -> any"],
        about: "Holds two things at a distance like a rope and lays a leg between them. Never called. The indexes are replaced by the " +
            "things themselves.",
    },
    "game.trgnextd": {
        name: "playNextFrame", params: ["clip", "staysAtEnd"], locals: {loc2: "finishedFrame"},
        types: ["MovieClip", "boolean"],
        optional: 2,
        returns: "number | undefined",
        about: "Plays an animation one frame further, slowed things only every second frame. At its last frame it returns the frame " +
            "of the clip around it, and puts that clip back to frame 1 unless staysAtEnd is set. Without a clip it takes the " +
            "animation of `$.current`.",
    },
    "game.walkframe": {
        name: "showWalking", params: ["speedFactor"],
        types: ["number"],
        optional: 1,
        about: "Shows the walking picture (frame 2) if `$.current` moves, otherwise the standing one (frame 1). Other pictures stay.",
    },
    "game.randrunc": {
        name: "scurry",
        about: "Moves `$.current` like a small spider: waits half a second, then runs at Isaac if he is near and visible, otherwise " +
            "to a random free place.",
    },
    "game.randrun": {
        name: "wander",
        about: "Lets `$.current` walk to random free places near it.",
    },
    "game.randruny": {
        name: "hopAround",
        about: "Lets `$.current` jump: chooses a place at Isaac if he is near, otherwise a random one, and moves only in the middle of " +
            "the jump. Leapers (34) sometimes start their high jump here.",
    },
    "game.markhere": {
        name: "markTile", params: ["thing"], locals: {loc2: "tile"},
        types: ["Thing"],
        optional: 1,
        about: "Remembers the tile a thing is on and marks it as occupied, the latter only for Chub (28) and short chains.",
    },
    "game.borderliner": {
        name: "crawlAlongWalls", params: ["speed"],
        types: ["number"],
        about: "Lets `$.current` go from tile to tile along the walls and around blocks.",
    },
    "game.newxx": {
        name: "pickStraightRun", locals: {loc1: "acceptsShortRun"},
        about: "Chooses one of the four directions and how far `$.current` can go there, and writes the way to aimX, aimY as a " +
            "vector. It does not turn back the way it came, except for one time out of a hundred. Tries up to 20 times.",
    },
    "game.randrunx": {
        name: "runStraight", params: ["speed"],
        types: ["number"],
        about: "Lets `$.current` run in straight lines along the tiles and choose a new direction when it arrives or gets stuck. " +
            "Takes the vector in aimX, aimY as a point after it has been limited to the room.",
    },
    "game.cirf": {
        name: "shootRing", params: ["x", "y", "speed", "count", "angle"], locals: {loc4: "angleStep", loc5: "skipsShotsAway", loc1: "index"},
        types: ["number", "number", "number", "number", "number"],
        optional: 1,
        about: "`$.current` fires shots in all directions. Without an angle it starts at a random one. Eternal Isaac (102) leaves out " +
            "the shots that would fly away from the player.",
    },
    "game.quadf": {
        name: "shootCross", params: ["x", "y", "speed", "pattern"],
        types: ["number", "number", "number", "boolean | number"],
        optional: 1,
        about: "`$.current` fires four shots up, down, left and right. With a pattern four diagonal ones too, with 2 only the " +
            "diagonal ones.",
    },
    "game.ffmo": {
        name: "shootShot", params: ["x", "y", "rotation", "velocityX", "velocityY", "unused", "kind", "fallsNormally"], locals: {loc1: "shot", loc2: "transform"}, values: {f7: "Kind"},
        types: ["number", "number", "number", "number", "number", "number", "number", "boolean | number"],
        optional: 1,
        returns: "Thing",
        extra: true,
        about: "`$.current` fires one shot; returns it. Height, fall, colour, size, homing and damage depend on the kind of the " +
            "shooter. Without the last argument the shot flies farther. A ninth argument of some callers is ignored.",
    },
    "game.shots": {
        name: "shootPattern", params: ["x", "y", "velocityX", "velocityY", "pattern"], locals: {loc6: "count"},
        types: ["number", "number", "number", "number", "boolean | number"],
        optional: 1,
        about: "`$.current` fires in the way of its kind: one shot, a fan of two to five, or a wide spread. pattern: true adds two at " +
            "the sides, 2 a fan of four, 23 the wide spread.",
    },
    "game.firemode": {
        name: "updateAimedAttack", params: ["range", "cooldown", "checkNow"],
        types: ["number", "number", "boolean | number"],
        optional: 1,
        about: "Attack of an enemy that aims at the player: when its `fire` has run out, the player is in range and nothing is in " +
            "between, it starts the attack picture, the cooldown and a wind-up, at the end of the wind-up it shoots. The check " +
            "runs every 7th frame unless `checkNow` is set; the eternal kind 38 with variant 3 sprays a stream instead, there the " +
            "parameters are reused as scratch values.",
    },
    "game.firewalk": {
        name: "shootWhileWalking", locals: {loc3: "shotX", loc2: "shotY", loc4: "canShoot", loc1: "shot"},
        about: "Shoots an enemy shot in the walking direction when `fire` is over, then sets a new pause. Kind 19 only shoots with a " +
            "free line to the player.",
    },
    "game.angstfind": {
        name: "fleeAndHide", params: ["threatX", "threatY"], locals: {loc4: "awayX", loc5: "awayY"},
        types: ["number", "number"],
        optional: 2,
        about: "Lets an enemy run from a point (the player if none is given): it looks for a random free cell that it can see and the " +
            "threat can not, and goes there; without a threat nearby it wanders. It plays a whimper when it starts to flee.",
    },
    "game.pffy": {
        name: "checkHazardAt", params: ["pointX", "pointY"], locals: {loc4: "tile"},
        types: ["number", "number"],
        returns: "boolean | undefined",
        about: "Returns true if the cell at this point is a burning tile or spikes and nearer than $.reach; leaves the position of " +
            "the hazard in tmp4 and tmp5, its distance in tmp6 and whether it is spikes in tmp7. Also turns kind 29 into kind 54 " +
            "with 20 more hp at a fire and ends kind 27. The first parameter becomes the cell.",
    },
    "game.firecheck": {
        name: "checkHazards", params: ["thing"], locals: {loc3: "probeOffset", loc4: "isHurt"},
        types: ["Thing"],
        returns: "boolean | undefined",
        about: "Looks at four points around the thing and returns true if fire, spikes, a creep pool (only the player) or a fire of " +
            "kind 33 (only enemies on the ground) hurts it. Fire also pushes it away; with black blood or $.puddlesSlowPlayer " +
            "creep only slows the player down.",
    },
    "game.breakfloor": {
        name: "markCellBetweenPits", params: ["cell"], locals: {loc1: "isNew"},
        types: ["number"],
        about: "Remembers a free cell near an explosion once: in `cellsBetweenPits` if there are pits on two opposite sides, " +
            "otherwise in `otherBlastedCells`.",
    },
    "game.breakall": {
        name: "drawCellsBetweenPits",
        about: "Draws frame 67 of the tiles on all cells of `cellsBetweenPits`. The level grid does not change.",
    },
    "game.pathcheck": {
        name: "measurePath", params: ["thing", "targetCell", "blockedCells"],
        types: ["Thing", "number", "number[]"],
        returns: "boolean | number",
        about: "Flood fill over the free cells from the thing to a cell, with additional blocked cells. Returns the number of steps " +
            "as a negative number, or false without a way. Nobody calls it.",
    },
    "game.bloww": {
        name: "destroyCell", params: ["cell", "pushX", "pushY"],
        types: ["number", "number", "number"],
        optional: 2,
        about: "Removes a web or a rock from the room for good and draws its remains. Rubble falls in the push direction and fills a " +
            "pit there, a tinted rock gives its reward.",
    },
    "game.gosplash": {
        name: "burstThing", locals: {loc2: "blastDistance"},
        about: "What happens when the handled thing bursts. A bomb or a stomp (kinds 4, 45, 84, 101) destroys cells, hurts and pushes " +
            "things, breaks machines and leaves a crater; every other thing only leaves gibs and a death sound. The eternal kind " +
            "24 also shoots four shots.",
    },
    "game.flya": {
        name: "releaseFlies",
        about: "Creates about four flies (kinds 13, 14, 18) around the handled thing, fewer if many enemies are alive, more for kind " +
            "67 and for eternal ones, which get 14.1 and 18. Leaves 8 in tmp1.",
    },
    "game.gibs": {
        name: "spawnGibs", params: ["gibX", "gibY"], locals: {loc1: "gib"},
        types: ["number", "number"],
        optional: 2,
        about: "Throws gibs (kind 8) from the handled thing or from the given point and sets `deathSize` for the death sound. For the " +
            "kinds 4, 45 and 84 there are none without a point and pieces of kind 7 with one. Kind 25 and 55 also put a bomb into " +
            "`pendingExplosions`. Fewer gibs if many have been made lately.",
    },
    "game.bombfail": {
        name: "spawnExplosion", params: ["blastX", "blastY", "blastType", "poisonType"], locals: {loc1: "bomb"},
        types: ["number", "number", "boolean | number", "number <- boolean"],
        optional: 2,
        returns: "Thing",
        about: "Creates a bomb that explodes at once and returns it. Type 6 is huge (damage 60, double size), 4 is a rocket (damage " +
            "30), 5 only sets `mager` on the handled thing, any other true value is a poison burst, none is a normal explosion.",
    },
    "game.bomb": {
        name: "placeBomb", params: ["specialType"],
        types: ["boolean | number"],
        optional: 1,
        returns: "Thing | false | undefined",
        about: "The handled thing puts down a bomb and gets it back. Without a parameter it costs one of the bombs, with a pause of " +
            "30 frames, and returns false without bombs. With one it is free, any but 2 is a big one, and 4 is the decoy.",
    },
    "game.killshit": {
        name: "damageTile", params: ["cell", "damage"],
        types: ["Index", "number <- boolean"],
        optional: 1,
        returns: "boolean | undefined",
        about: "Damages a destructible tile (tileValues between 1 and 1.8) by one stage or more and returns true if it did. A " +
            "destroyed tile may drop something, a golden one pays out and resists two of three hits, breakblock2 grows back after " +
            "120 frames, `isExplosive` explodes. Returns nothing if a golden tile resists.",
    },
    "game.moveon": {
        name: "leaveRoom",
        about: "Ends the room: saves its state, remembers it as the last room, hides the map and the hud and stops the frame " +
            "function.",
    },
    "game.getf": {
        name: "pickDirectionFrame",
        about: "Puts the picture for the direction of the vector vectorX, vectorY into `$.tmp1`: 1 for x not above 0, 2 for x above " +
            "0, 3 for y not below 0, 4 for y below 0; 4 more for kind 19 with bossVariant.",
    },
    "game.bosssp": {
        name: "rewardBossKill",
        about: "Once per room after the boss is dead: creates the trapdoor and an item, or the chest at the end of the game, sets the " +
            "unlocks for the character and the chapter and counts killed bosses.",
    },
    "game.firr": {
        name: "resetFireDelay", params: ["thing"], locals: {loc3: "tearsUp"},
        types: ["Thing"],
        about: "Computes the pause between two shots from the items and stores it in `fire` of the thing, for the player also in " +
            "_root.tearDelay.",
    },
    "game.bossfire": {
        name: "fireShotBurst", params: ["shotCount", "isAimed", "extraArc", "aimScaleX", "aimScaleY"], locals: {loc3: "shotTransform"},
        types: ["number", "boolean", "number", "number", "number"],
        optional: 4,
        returns: "Thing",
        about: "Shoots several enemy shots with random spread, at the player or in all directions, and returns the last one. A scale " +
            "of 0 switches an axis off, any other one also forbids one of its two directions. Several Monstros (kind 20) shoot " +
            "fewer.",
        in: {
            original: {
                returns: "undefined",
                about: "Shoots several enemy shots with random spread, at the player or in all directions. A scale of 0 switches an axis off, " +
                    "any other one also forbids one of its two directions. Several Monstros (kind 20) shoot fewer.",
            },
        },
    },
    "game.newstart": {
        name: "startNextFloor", params: ["isNewRun", "skipCutscene"],
        types: ["boolean", "boolean"],
        optional: 1,
        about: "Leaves the room and builds a new floor: with `isNewRun` everything starts from the beginning, otherwise the next " +
            "chapter follows, with a cutscene unless it is skipped.",
    },
    "game.plff": {
        name: "firePlayerWeapon", locals: {loc4: "shotX", loc3: "shotY"},
        about: "Shoots what the items of the player give in the direction vectorX, vectorY: tears, lasers, bombs or rockets, with " +
            "double, triple and quad shots. Then the familiars in `shootingFamiliars` shoot too if their own pause is over. loc2 " +
            "is the bomb in the first part and the familiar in the second.",
    },
    "game.chaxx": {
        name: "setChargeDirection",
        returns: "boolean",
        about: "Sets aimX, aimY of the handled thing to a step of 1 along the longer axis of vectorX, vectorY, against its sign, " +
            "which is towards the target. Always returns true.",
    },
    "game.chaxy": {
        name: "predictPlayerPosition",
        about: "Puts the centre of the cell of the handled thing into tmp3, tmp4 and the position of the player in 0 to 7 frames into " +
            "tmp1, tmp2.",
    },
    "game.chaa": {
        name: "tryStartCharge", params: ["sightMode"],
        types: ["boolean | number"],
        optional: 1,
        returns: "boolean | undefined",
        about: "Returns true and sets the direction of the charge if the player is in the same row or column within 200 and visible. " +
            "Mode 2 does not look for obstacles, no mode uses isWideLineClear, any other isWallFreeLine.",
    },
    "game.eyefly": {
        name: "driftDiagonally",
        about: "Moves the handled thing diagonally at an even speed and turns it at the walls of the room.",
    },
    "game.friends": {
        name: "updateFamiliar", locals: {f11: "previousBabyType"},
        about: "One frame of a familiar: its kind of movement (behind the player, around him, chasing enemies, collecting things), " +
            "its pictures and its gifts. Shooting familiars get their kind in `babyType` anew in every frame, by the order in the " +
            "row.",
    },
    "game.slotf": {
        name: "rollSlotResult", locals: {loc1: "result"},
        returns: "number",
        about: "Rolls the result of the slot machine, a number from 3 upwards; higher ones mostly mean nothing. Item 46 makes the " +
            "blanks rarer.",
    },
    "game.sloty": {
        name: "applySlotResult", params: ["result"],
        types: ["number"],
        about: "Puts the prize of a slot machine into tmp2 (kind to create) and the amount into tmp12. 3 is a fly, as an enemy or as " +
            "a friend, 9 destroys the machine and gives an item, everything unknown is a blank.",
    },
    "game.actions2": {
        name: "prepareThingsUpdate", locals: {loc2: "creepTransform"},
        about: "Runs in every frame before the things are updated: colours of the shots and pools, counters set back, fires that " +
            "shoot, falling bombs, blood rain, the fades at the end of a floor and the hearts that bosses drop.",
    },
    "game.deathscripts": {
        name: "runDeathEffects", locals: {loc2: "savedAllEternal"},
        about: "First part of what depends on the life of a thing: counts bosses and their health for the bar, shows the title of " +
            "mini bosses, and for the dying creates rewards, smaller enemies and shots.",
    },
    "game.deathscripts2": {
        name: "runMoreDeathEffects", locals: {loc1: "thingNumber"},
        about: "Second part of the effects of death: tears split with item 104, more enemies burst into shots or others. Also " +
            "remembers the last velocity and position of living tears and counts down freezing and poison.",
    },
    "game.alive": {
        name: "updateEnemy",
        about: "One frame of an enemy: damage by hazards, counting for the doors, the picture of its appearance, the movement of " +
            "flies and then its own behaviour in runEnemyAi().",
    },
    "game.aicol": {
        name: "updatePickup",
        about: "One frame of a pickup, a machine or a beggar: sounds of landing, results of the machines, look of the pedestals, fuse " +
            "of troll bombs. Writes what still lies in the room to _root.roomPickups and its symbol for the map to _root.mapPickupIcons.",
    },
    "game.aistuff": {
        name: "updateAllThings", locals: {loc2: "shotTransform"},
        about: "One frame of every thing in `$.things`: death scripts, end of the hurt colour, then a switch by kind for familiars, " +
            "tears, bombs, pickups, enemy shots and gibs; living kinds above 9 go on to `updateEnemy()`. The cases run on into " +
            "each other on purpose (2, 9, 8, 7).",
    },
    "game.actions1": {
        name: "runGameLogic", locals: {arg1: "velocityY", arg2: "velocityX", arg3: "shotY"},
        about: "The logic of one frame apart from the physics: prepareThingsUpdate, all things, the reflected shots, the end of the " +
            "decoy, the health bar of the boss. The loop over `reflectedShots` creates only the last reflected shot, because " +
            "`createThing()` empties that list; the others are lost.",
    },
    "game.green": {
        name: "fireExplodingShot", params: ["tintMode", "randomDirection"],
        types: ["boolean | number", "boolean"],
        optional: 2,
        returns: "Thing",
        about: "Fires one slow, high shot of `$.current` that explodes where it lands and returns it. It flies at Isaac unless " +
            "randomDirection is set. tintMode: nothing or false paints it green, 2 dark, any other value leaves the colour.",
        in: {
            original: {
                returns: "undefined",
                about: "Fires one slow, high shot of `$.current` that explodes where it lands. It flies at Isaac unless randomDirection is set. " +
                    "tintMode: nothing or false paints it green, 2 dark, any other value leaves the colour.",
            },
        },
    },
    "game.boiler": {
        name: "updateBoilAttack", params: ["isIdle", "isAttacking"],
        types: ["boolean", "boolean"],
        optional: 1,
        about: "Attack of the boils (30) and walking boils (88) for `$.current`. While idle it picks the attack picture (frame 5) or, " +
            "for 88, the walk (frame 2); while attacking it calls spitSpidersOrShots() at count 10.",
    },
    "game.boil": {
        name: "spitSpidersOrShots", params: ["towardsPlayer", "attackType"],
        types: ["boolean -> any", "number"],
        optional: 2,
        about: "One attack of `$.current`. attackType 2, or variant 3 and some bosses: a spider (85, or 94 with `spitBigSpider`) " +
            "jumps out and lands near the thing or half way to Isaac. attackType 1, or variant 2: one exploding shot, there the " +
            "first parameter means a random direction. Otherwise, or with attackType 0, 3 to 4 normal shots. `tmp1 = tmp2 / tmp1` " +
            "is overwritten by 0.04 at once; tmp1 is reused as that factor.",
    },
    "game.braz": {
        name: "crushNearbyEnemies",
        about: "Hurts every other thing of a kind above 10 within 60 pixels of `$.current` by 100. Used when the boss 100 lands after " +
            "a jump.",
    },
    "game.spih": {
        name: "throwHopperAtPlayer", locals: {loc1: "hopper"},
        about: "Creates a hopper (kind 29, variant 2) that starts at `$.current` and lands near Isaac.",
    },
    "game.bawssmart2": {
        name: "updateSpidersAndSplitter",
        about: "One frame of `$.current` for the kinds 85 and 94 (spiders), 96 (fly that circles its owner), 74 to 77 (boss that " +
            "splits), 71 to 73 (boss in three sizes) and 57. Other kinds are left alone.",
    },
    "game.splush": {
        name: "fireRotatingCross", locals: {loc1: "shotIndex", loc2: "previousX"},
        about: "Fires four shots in the form of a cross that turns by 0.45 radians with each call. Shots that would fly away from " +
            "Isaac are left out, and none of them homes in by chance (`noHomingShots`).",
    },
    "game.bawssmart": {
        name: "updateBoilsAndBosses", locals: {arg1: "velocityY", arg2: "velocityX", arg3: "puddleY", arg4: "smallPuddleY", arg5: "splatterScale", arg6: "splatterY"},
        about: "One frame of `$.current` for the kinds 32, 88, 30 (boils), 91, 25 (exploding flies) and the bosses 102 (Isaac), 101, " +
            "100 and 99. Other kinds are left alone.",
    },
    "game.smarts3": {
        name: "updateMonstro",
        about: "One frame of Monstro (20) and Monstro II (43) for `$.current`. `currentAction` is the action: 10 appearing, 0 small " +
            "hop, 1 spit or laser, 2 jump up, 3 come down. Other kinds are left alone.",
    },
    "game.smarts4": {
        name: "updateMasksAndMaggots", locals: {arg1: "splatterScale", arg2: "splatterY", arg3: "puddleY"},
        about: "One frame of `$.current` for the hearts and their masks (92, 93 and the bosses 98, 97) and the crawling chargers (55, " +
            "31, 23, 21). Other kinds are left alone.",
    },
    "game.smarts5": {
        name: "updateHoppersAndChub", locals: {arg1: "heartY", arg2: "secondKind", arg3: "secondY", arg4: "spawnKind", arg5: "spawnY"}, values: {arg2: "Kind", arg4: "Kind"},
        about: "One frame of `$.current` for the jumping enemies (34, 54, 29, 86) and for Chub (28), whose three segments are three " +
            "things. Other kinds are left alone.",
    },
    "game.smartsx": {
        name: "updateEnemyGroups",
        about: "Calls the five functions that each handle some kinds of enemies. Only the one that knows the kind of `$.current` does " +
            "something.",
    },
    "game.breakdance": {
        name: "smashTileAhead", params: ["kind"], locals: {loc1: "lookAhead", arg1: "targetY"}, values: {f0: "Kind"},
        types: ["number"],
        about: "If `$.current` moves, breaks the rock or damages the poop on the tile in front of it. The thing counts as a bomb " +
            "(kind 4) for that moment and gets the kind of the parameter back afterwards.",
    },
    "game.ssmarts": {
        name: "updateMomAndSins", locals: {arg1: "puddleY", arg2: "spawnKind", arg3: "velocityY", arg4: "velocityX"}, values: {arg2: "Kind"},
        about: "One frame of `$.current` for Mom (45), the puddle of Lemon Mishap (33), 41, 44, 40, the mini-bosses (46 to 48, 50 to " +
            "52), 53 and the hook 222, then updateGluttonyVisGurdy() for the next kinds.",
    },
    "game.smux": {
        name: "updateGluttonyVisGurdy",
        about: "One frame of Vis and its variants (39), Gluttony (49) and Gurdy (36) for the thing in `$.current`. 39 runs on into " +
            "the code of 49: walk, look for Isaac in line, then shots, the worm of Chubber or a laser. Gurdy takes turns between " +
            "resting and an attack picked by where Isaac is.",
    },
    "game.telpx": {
        name: "chooseTeleportTarget", params: ["mode"],
        types: ["boolean | number -> any"],
        optional: 1,
        about: "Tries one random point around `$.current` and, if it is far enough from Isaac and on a free tile, writes the middle " +
            "of that tile to aimX, aimY; otherwise nothing changes and the caller tries again in the next frame. Without mode the " +
            "point must be out of line and more than 200 away (kind 38 with variant 2: 100 to 230 away), with true 130 to 1000 " +
            "away, with 2 between 180 and 700 away. The parameter is reused for the result of the test and for the tile.",
    },
    "game.smartd": {
        name: "updateGemini",
        about: "One frame of Gemini, Steven and Blighted Ovum (79). `altState` marks the small brother, who is created by the big one " +
            "in its first frame and hangs on it until the big one dies. Afterwards it calls updateHeartLokiPeepDuke for the next " +
            "bosses, whatever the kind is.",
    },
    "game.gem": {
        name: "updateGeminiCord", params: ["sibling", "cordIndex"], locals: {loc2: "segment"},
        types: ["Thing", "number"],
        about: "Pulls the small brother towards Gemini and lays the pieces of the cord (clips `n<i> <cordIndex>`) in a sagging curve " +
            "between the two; hides them if the brother is dead or of another kind. With the eternal Gemini both slowly heal here.",
    },
    "game.smux2": {
        name: "updateHeartLokiPeepDuke",
        about: "One frame of Mom's Heart (78), Loki (69), Peep and The Bloat (68) and the Duke of Flies and The Husk (67). The heart " +
            "gets a phase from its health and in each phase calls the next wave of a list of enemies, with other and longer lists " +
            "once It Lives is unlocked.",
    },
    "game.devl": {
        name: "updateSatanFoot",
        about: "One frame of a stomping foot of Satan: jumps to Isaac while it is invisible, keeps 111 away from the other foot, " +
            "sometimes calls a leech and explodes on frame 26 of the stomp. The second foot (`third` set) hands its damage on to " +
            "the first one and ends the fight when that one has no health left.",
    },
    "game.smarties": {
        name: "updateSatanHorsemenScolex",
        about: "One frame of Satan (84), the Headless Horseman (body 82, head 83), Pestilence (64), Famine (63) and Scolex or Pin " +
            "(62). Every segment of them comes here as a thing of its own: the first one leaps and dives, the others follow its " +
            "recorded path, the last one is the dust on the ground.",
    },
    "game.smartb": {
        name: "updateBosses",
        about: "Runs the functions of the other bosses first (Gemini, heart, Loki, Peep, Duke, Satan, horsemen, Scolex) and then " +
            "handles Death with his scythes and his horse (66), War and Conquest (65) and The Fallen and Krampus (81).",
    },
    "game.bord": {
        name: "clampToRoom", params: ["maxX", "minX", "maxY", "minY"],
        types: ["number", "number", "number", "number"],
        optional: 4,
        returns: "boolean",
        about: "Keeps `$.current` inside of a rectangle, without arguments inside of the floor (60..575, 150..410). Returns true if " +
            "it stands on the edge now; The Hollow (19 with a boss variant) also bounces off.",
    },
    "game.cetf": {
        name: "setTiltOffset",
        about: "Sets how far the picture of the handled chain segment (kind 19) is shifted sideways to make up for its tilt: 0.3 of " +
            "its rotation. updatePhysics subtracts it from _x.",
    },
    "game.smarts": {
        name: "runEnemyAi", locals: {arg1: "trailY", arg2: "cloudY", arg3: "splatScale", arg4: "splatY"},
        about: "One frame of behaviour of the handled enemy. Runs the three other big behaviour functions first, then its own switch " +
            "over the kinds 10, 11, 12, 15, 16, 17, 19, 22, 24, 26, 26.5, 27, 35, 38, 42, 56, 58, 59, 60, 87, 89 and 90; several " +
            "cases fall through on purpose (90 into 26 into 12, 35 into 10). Returns nothing.",
    },
    "game.physix": {
        name: "updatePhysics", locals: {loc3: "splashTransform", loc2: "isBreakable"},
        about: "One frame of physics for all things: moves them by their speed (slowed or frozen if needed), plays the deaths and " +
            "removes what is finished, finds pairs that may touch with the help of small bitmaps and collides them, pushes things out " +
            "of blocked tiles, then places the clips and their depths.",
    },
    "game.emo": {
        name: "showThumb", params: ["isDown"],
        types: ["boolean"],
        optional: 1,
        about: "Lets Isaac show a thumb: down (frame 10) if the parameter is true, up (frame 9) otherwise, with the voice if " +
            "hasEmotionSound is on.",
    },
    "game.lsou": {
        name: "playLaserSound",
        about: "Plays the laser sound of the handled thing, which depends on its kind, unless it had a laser within the last 27 " +
            "frames. Every call renews that time, so a lasting beam is heard once.",
    },
    "game.linearcut": {
        name: "getComponentAlong", params: ["x", "y", "axisX", "axisY", "otherX", "otherY"],
        types: ["number", "number", "number", "number", "number", "number"],
        returns: "number",
        about: "Splits the vector (x, y) into a part along the axis and a part along the other direction and returns the factor of " +
            "the axis (Cramer's rule).",
    },
    "game.lasershowx": {
        name: "fireLaserAtAngle", params: ["angle"],
        types: ["number"],
        about: "Fires a laser from the handled thing in any direction, for one frame, and hurts what it crosses: Isaac by 1, others " +
            "by 22 (bosses only if Isaac is the shooter). The angle is in radians, 0 points down. Walls do not stop it. Leaves " +
            "cosine and sine of the angle in vectorX and vectorY.",
    },
    "game.lasershow": {
        name: "fireLaser", params: ["shooter", "thinBeamMode", "dealsDamage"], locals: {loc7: "isVertical", loc4: "offsetInTile", loc5: "stopsAtRocks"},
        types: ["Thing", "boolean | number", "boolean"],
        optional: 2,
        about: "One frame of a laser along the direction aimX/aimY of the shooter, damages things and tiles in its way. Without a " +
            "mode it is the thick beam of Shoop da Whoop, Brimstone and enemies; with a mode it is the thin beam of Technology " +
            "that ends at rocks unless Isaac has the Ouija Board (5 = Technology 2, 2 = a familiar whose damage is already set). " +
            "With dealsDamage false only the length and the strength are worked out; left out it counts as true.",
    },
    "game.laps": {
        name: "interactWithTileAhead",
        about: "Handles the tile in the direction Isaac walks: breaks it with the Notched Axe, The Nail or while invincible, opens a " +
            "key block after pushing it for some frames, notes the tile for the doors with a lock and lays or removes The Ladder. " +
            "Expects Isaac to be the handled thing.",
    },
    "game.roll": {
        name: "rollNextOption", params: ["optionCount"],
        types: ["number"],
        optional: 1,
        returns: "boolean",
        about: "Random choice in an if-else chain: the first call gets the number of options, the following calls none, each returns " +
            "true with 1 / (options that are left).",
    },
    "game.tart": {
        name: "showCardName", params: ["card", "returnsName"], locals: {loc1: "cardName"},
        types: ["Card", "boolean"],
        optional: 1,
        returns: "string | undefined",
        about: "Finds the name of a tarot or playing card (numbers 7 to 28 and 70 to 74). Shows it as the big text or, with the " +
            "second parameter, only returns it.",
    },
    "game.goodpill": {
        name: "playPowerupSound",
        about: "Plays the sound of a good pill.",
    },
    "game.fart": {
        name: "releasePoisonGas", locals: {loc2: "thing"},
        about: "Creates a gas cloud (kind 4.5) at Isaac and hurts and poisons all enemies closer than 85 plus their radius. Also " +
            "turns off showing the used item. The local is first the cloud, then each thing.",
    },
    "game.horss": {
        name: "startPonyCharge", params: ["isReversed"],
        types: ["boolean"],
        optional: 1,
        about: "If the pony waits for a direction, takes the one in vectorX/vectorY, keeps only one axis of it and starts the charge. " +
            "The shooting keys have the opposite sign to the walking keys, for them the parameter turns the direction around.",
    },
    "game.piller": {
        name: "choosePillEffect",
        about: "Finds the effect of the pill Isaac holds; if its colour has none yet, picks a random one that no other colour has and " +
            "remembers it for the run. Leaves the number of the effect in tmp1 and in tmp2 whether it is the good version (stored " +
            "as a fraction of 0.2, always good with Lucky Foot or PHD).",
    },
    "game.toot": {
        name: "doubleAmount", params: ["amount"],
        types: ["number"],
        returns: "number",
        about: "Returns twice the amount, at least 2. For the playing cards with a 2.",
    },
    "game.spaceitem": {
        name: "useActiveItem",
        about: "Uses the active item when SPACE is pressed and it is charged: a switch over all active items, then Isaac holds the " +
            "item up and the charge is spent. Dead Sea Scrolls replaces the item by a random one for the time of the call. For " +
            "Teleport! the second branch repeats the condition of the first, so it never leads to the devil room.",
    },
    "game.playc": {
        name: "updatePlayer", locals: {loc3: "index", arg1: "dropKind", arg2: "dropVelocityY", arg3: "dropVelocityX"}, values: {arg1: "Kind"},
        localTypes: {index: "Index"},
        about: "One frame of Isaac: pickups he loses or attracts, effects of fear, slowness and freezing on the others, spikes and " +
            "creep, leaving through doors, bombs, cards and pills, the active item, looks of head and body, shooting with all " +
            "special weapons, speed and walking. Ends the room (jumps to the frame reset) when he goes through a door.",
    },
    "game.posw": {
        name: "findFreeSpot", params: ["x", "y", "radius", "keepAway"], locals: {loc1: "spotX", loc2: "spotY", loc7: "isFree", loc3: "index", loc5: "thing", loc6: "minDistance", loc4: "pickup"},
        types: ["number", "number", "number", "boolean"],
        optional: 1,
        about: "Tries random points around (x, y) until one is free, the radius grows by 5 with each try and starts again above 500. " +
            "Snaps to the middle of a tile and returns the spot in vectorX, vectorY; one try in 100 ignores the pickups nearby.",
    },
    "game.spaw": {
        name: "spawnAtFreeSpot", params: ["x", "y", "radius", "kind"], values: {f0: "Kind"},
        types: ["number", "number", "number", "number"],
        returns: "Thing",
        about: "Looks for a free spot around (x, y), marks its tile as taken, creates a thing of this kind there and returns it. In " +
            "the challenge room enemies keep away from other things.",
    },
    "game.scerf": {
        name: "takePauseSnapshot",
        about: "Draws the room once into a bitmap that lies above everything while the game is paused. The scratch variable tmp1 is " +
            "used as an offset of the height, whatever is in it.",
    },
    "game.dirkey": {
        name: "readDirectionKeys", params: ["useArrows"],
        types: ["boolean"],
        about: "Reads the arrow keys or WASD (Q and Z instead of A and W with the option for AZERTY) into vectorX, vectorY and notes " +
            "if one of them is down. The option for the left hand swaps the two sets, and the vector of the letters has the " +
            "opposite sign.",
    },
    "game.xox": {
        name: "rollTrinketDrop", params: ["boosted"],
        types: ["boolean"],
        returns: "boolean",
        about: "True in one of 7 cases; with boosted additionally in one of 2.",
    },
    "game.trixies": {
        name: "pickTrinketDrop", params: ["boosted"],
        types: ["boolean"],
        about: "Puts the kind of pickup that the held trinket favours into tmp2: card for Ace of Spades, pill for Safety Cap, bomb " +
            "for Match Stick, key or locked chest for Rusted Key, heart for Child's Heart. Each of them has to win the roll of " +
            "rollTrinketDrop.",
    },
    "game.pic": {
        name: "getPillFrame", params: ["card"],
        types: ["Card"],
        returns: "number",
        about: "Returns the frame of the picture of a held pill or card: pills 1 to 6 have the look that belongs to them in this run, " +
            "all others are returned as they are.",
    },
    "game.cspawn": {
        name: "throwOutPickups", params: ["kind", "count"], locals: {loc2: "pickup"}, values: {f0: "Kind"},
        types: ["Kind", "number"],
        about: "Throws count pickups of a kind out of the chest at chestX, chestY. Chests come out smaller, an item (5.1) ends the " +
            "chest, a negative tmp10 stops after one. With current set to 2 it is a bombed tinted rock: hearts become soul hearts " +
            "and it can give The Small Rock.",
    },
    "game.onEnterFrame": {
        about: "One frame of the room: death and revival, new familiars, the HUD, doors, waves of the challenge room, the reward for " +
            "a cleared room, pause, opened chests, picture quality and the look of the player. Calls all other parts of the logic.",
    },
    "game.onMouseDown": {
        about: "Notes that the mouse button is held.",
    },
    "game.onMouseUp": {
        about: "Notes that the mouse button is released.",
    },
    "1422.itit": {
        name: "showItems",
        about: "Fills the 20 pictures i0..i19 of the page: found items, then once the active item, then once the card or pill in " +
            "hand; the rest is hidden.",
    },
    "1422.chal": {
        name: "startChallenge", params: ["challenge"],
        types: ["Page"],
        about: "Starts the challenge of the clicked line with Isaac: `_root.challengeNumber` is the number of the line, " +
            "`_root.fadeScreen(150)` starts the game. The first line reads a clip that does not exist here and only sets a debug " +
            "text.",
    },
    "4111.onEnterFrame": {
        about: "Shows as many eyes as Peep has left: frame peepEyeState, below 1 the frames from 10 on.",
    },
    "7160.rander": {
        name: "pickRandomCharacter",
        about: "Chooses one of the unlocked characters at random and starts the game. Works once and only if there is more than one.",
    },
    "7160.onEnterFrame": {
        about: "One frame of the choice of the character: R picks at random, the wheel turns to the chosen one, its name and stats " +
            "are shown, and the figures are placed on an ellipse, larger in front, locked ones as shadows. Collects the unlocked " +
            "characters for the random choice.",
    },
    "7272.myass": {
        name: "showNumber", params: ["clip", "number"],
        types: ["Page", "number -> any"],
        about: "Shows a number with the digits n0..n9 of a clip, frame 1 is zero, frame 11 is empty.",
    },
    "7272.xxs": {
        name: "chooseSidePage",
        about: "Left or right on the title page: the credits (0) or the choice of the character (3).",
    },
    "7272.yys": {
        name: "chooseVerticalPage",
        about: "Up or down on the title page: the statistics (1) or the collection (2).",
    },
    "7272.achsh": {
        name: "toggleSecrets",
        about: "Opens or closes the viewer of the found secrets on the page of the statistics.",
    },
    "7272.itz": {
        name: "showCollection",
        about: "Shows the 200 items of the collection, 201 is an item that was not found yet, and adds the found ones to the two " +
            "counters.",
    },
    "7272.onEnterFrame": {
        about: "One frame of the main menu: arrow keys, Space, Escape, O and C choose the page, the menu slides to it, the item under " +
            "the mouse is named, the secret viewer is moved in. In its second frame it fills the statistics and checks the unlocks " +
            "for a full collection (53, 90, 105).",
    },
};
