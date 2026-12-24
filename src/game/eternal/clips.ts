// Frame scripts of all other movie clips, by character id.
// Converted from ActionScript 2 bytecode by tools/convert.ts.
import type {FrameScripts} from "../../flash/scripts";
import {Key, _root, eq, gone, random, safe} from "../../flash";
import {ActiveItem, Character, Kind, Unlock} from "../values";
import type {MovieClip} from "../../flash/movieclip";
import type {Page, Picture, Thing} from "../types";

export const clips: Record<number, FrameScripts> = {
    /** Picture b499: tooth shot, frame 1 stops */
    // "b499"
    486: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Splash of a teleport, removed after its last frame */
    // "bloodsplash-teleport"
    491: {
        19($: Thing) {
            $.isFinished = true;
        },
    },
    /** Picture b500: red shot with its splash from frame 2 on, done at 18, and labels for a thrown head */
    // "b500"
    536: {
        1($: MovieClip) {
            $.stop();
        },
        18($: Thing) {
            $.isFinished = true;
        },
    },
    /** Picture b96: eternal fly (white) */
    // "b96"
    557: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Picture b94-: big spider, eternal version */
    // "b94-"
    569: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Picture b80-: moter, eternal version */
    // "b80-"
    580: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Dark circle that grows and fades (effect p0), removed after its last frame */
    // "p0"
    584: {
        19($: Thing) {
            $.isFinished = true;
        },
    },
    /** Piece of a neck, pink (necksegment2), hidden until the game places it */
    // "necksegment2"
    586: {
        1($: MovieClip) {
            $._visible = false;
        },
    },
    /** Red filling of the health bar of a boss */
    594: {
        4($: MovieClip) {
            $.stop();
        },
    },
    /** One heart of the display: 1 full, 3 empty, 5 soul, 8 half with an eternal heart */
    609: {
        4($: MovieClip) {
            $.stop();
        },
    },
    /** Hearts of the player: frame 1 has room for 12, frame 3 for 48 */
    610: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Charge of the tear in the ARROWS box of the display */
    638: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Picture of a pill, card or trinket */
    720: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Pictures of all items by their number, also pocket items; frame 60 is empty */
    782: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** SPACE box: active item with its charge, frames 1 to 7 charging, 8 and more full */
    794: {
        8($: MovieClip) {
            $.stop();
        },
    },
    /** Random doodle on the pages of the pause menu */
    847: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Name of the character on paper */
    1071: {
        1($: MovieClip) {
            $.gotoAndStop(_root.character + 1);
        },
    },
    /** Random doodle on the page of the death */
    1179: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Pictures of the 113 unlocks, frame _root.shownUnlock */
    1299: {
        1($: MovieClip) {
            $.gotoAndStop(_root.shownUnlock);
        },
    },
    /** Window about something new: frame 1 hidden, plays from 2 to 89 */
    1300: {
        1($: Page) {
            $.stop();
            $.chargeState = true;
        },
        87($: Page) {
            $.isUnlockShown = false;
        },
    },
    /** Pause menu: 1 hidden, 2 paused, 3 death, 4 unlock, 5 options, 6 back to the menu?, 7 delete everything?, 8 controls, 9 challenges */
    1422: {
        1($: Page) {
            /**
             * Fills the 20 pictures i0..i19 of the page: found items, then once the active item, then once the card or pill in hand; the
             * rest is hidden.
             */
            $.showItems = function showItems(): void {
                $.tmp2 = true;
                $.tmp3 = true;
                for ($.i = 0; $.i < 20; $.i++) {
                    $.current = this["i" + $.i as `i${number}`];
                    $.tmp1 = _root.passiveItems?.[$.i];
                    if ($.tmp1 > 0) {
                        $.current?.gotoAndStop?.($.tmp1);
                    } else if (_root.activeItemId > 0 && $.tmp2) {
                        $.tmp2 = false;
                        $.current?.gotoAndStop?.(_root.activeItemId);
                    } else if (_root.activeItem == ActiveItem.PillsHere && $.tmp3) {
                        $.tmp3 = false;
                        if (!(_root.heldPillOrCard < 7)) {
                            $.current?.gotoAndStop?.(61);
                        } else {
                            $.current?.gotoAndStop?.(43);
                        }
                    } else {
                        safe($.current)._visible = false;
                    }
                }
            };
            $.stop();
        },
        2($: Page) {
            $.showItems();
        },
        3($: Page) {
            $.showItems();
            safe(_root.unlockWindow).chargeState = true;
        },
        5($: Page) {
            _root.refreshQualityButtons();
            $.showItems();
            _root.refreshOptions();
        },
        6($: Page) {
            $.showItems();
        },
        8($: Page) {
            _root.refreshQualityButtons();
            $.showItems();
            _root.refreshOptions();
        },
        9($: Page) {
            /**
             * Starts the challenge of the clicked line with Isaac: `_root.challengeNumber` is the number of the line,
             * `_root.fadeScreen(150)` starts the game. The first line reads a clip that does not exist here and only sets a debug text.
             */
            $.startChallenge = function startChallenge(challenge: Page): void {
                _root.debugText = $.menuPages?.characterPage?.chosenCharacter;
                safe(_root.mainMenu?.menuPages?.characterPage).chosenCharacter = _root.character = Character.Isaac;
                _root.challengeNumber = challenge?.index;
                _root.fadeScreen(150);
                if (gone($)) return;
            };
            _root.challengeUnlocks = [0, 76, 78, 77, 79, 81, 80, 82, 83, 84, 86];
            $.openChallenges = 4;
            if (_root.unlocks?.[Unlock.TheWomb]) {
                $.openChallenges = 9;
            }
            if (_root.saveFile?.data?.icer > 0) {
                $.openChallenges = 11;
            }
            for ($.index = 0; $.index < 11; $.index++) {
                $.current = $["c" + $.index as `c${number}`];
                safe($.current).index = $.index;
                if ($.openChallenges < $.index) {
                    $.current?.gotoAndStop?.(3);
                } else if (_root.unlocks?.[_root.challengeUnlocks?.[$.index]]) {
                    $.current?.gotoAndStop?.(2);
                } else {
                    $.current?.gotoAndStop?.(1);
                }
            }
            _root.challengeNumber = 0;
        },
    },
    /** Card window of the display while it opens or closes, goes back one frame at the end */
    1429: {
        9($: MovieClip) {
            $._parent?.prevFrame?.();
            if (gone($)) return;
        },
    },
    /** Card window of the display while it turns, goes on one frame at the end */
    1430: {
        7($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Strip with a name or text over the display, hides itself at 83 */
    1440: {
        83($: MovieClip) {
            $.stop();
            $._visible = false;
        },
    },
    /** The display (hud): hearts, coins, keys, bombs, active item, map, pause menu; hidden until a room runs */
    // "hud"
    1441: {
        1($: MovieClip) {
            $._visible = false;
        },
    },
    /** Flame of a fireplace going out */
    1454: {
        41($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Fireplace: 1 to 4 burning lower and lower, 5 going out, 6 out */
    // "fireblock"
    1455: {
        1($: Thing) {
            $.stop();
            $.fire = true;
        },
    },
    /** Shot of an enemy (bullet1) */
    1458: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Poop falling apart */
    1467: {
        23($: MovieClip) {
            $.stop();
        },
    },
    /** Poop appearing again */
    1470: {
        19($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Poop: 1 to 4 damaged more and more, 5 destroyed, 6 appearing */
    // "breakblock"
    1471: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Splash of blood, removed after its last frame */
    // "bloodsplash"
    1488: {
        17($: Thing) {
            $.isFinished = true;
        },
    },
    /** One of 4 looks of a pool of blood at random */
    1493: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Pool of blood that dries, removed after 141 frames */
    // "bloo"
    1494: {
        141($: Thing) {
            $.isFinished = true;
        },
    },
    /** Fly (b13), one frame for each state */
    // "b13"
    1517: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Familiar: sack of pennies */
    1530: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Familiar: red figure of meat */
    1545: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Familiar: red figure of meat */
    1574: {
        1($: Picture) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Familiar: blue cross */
    1593: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Familiar: headless body, skin colour */
    1621: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Familiar: headless body, blue */
    1636: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Familiar: headless body, black */
    1651: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Familiar: bag of bombs */
    1665: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Bottle that breaks, stops as a heap of glass */
    1694: {
        26($: MovieClip) {
            $.stop();
        },
    },
    /** Familiar: blue fly */
    1699: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Body of a baby or beggar, 2 = demon */
    1705: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Arm of a baby or beggar, 2 = demon */
    1708: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of a baby or beggar, 2 = demon */
    1712: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Second face of a baby or beggar, 2 = demon */
    1715: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Part of the leg that stomps for Daddy Long Legs, as familiar and as boss; 2 = Triachnid */
    1735: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the leg that stomps for Daddy Long Legs, as familiar and as boss; 2 = Triachnid */
    1738: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the leg that stomps for Daddy Long Legs, as familiar and as boss; 2 = Triachnid */
    1741: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the leg that stomps for Daddy Long Legs, as familiar and as boss; 2 = Triachnid */
    1743: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Leg that stomps, one of 4 by the number of stomps of its owner */
    1744: {
        1($: MovieClip) {
            $.gotoAndStop($._parent?._parent?._parent?.stompNumber + 1);
        },
    },
    /** Familiars (b3), one frame for each kind; some frames switch cacheAsBitmap */
    // "b3"
    1788: {
        1($: MovieClip) {
            $.stop();
        },
        22($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        33($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        39($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        40($: MovieClip) {
            $.cacheAsBitmap = false;
        },
        51($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        52($: MovieClip) {
            $.cacheAsBitmap = false;
        },
        74($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        75($: MovieClip) {
            $.cacheAsBitmap = false;
        },
        77($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        94($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        95($: MovieClip) {
            $.cacheAsBitmap = false;
        },
        97($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        126($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        127($: MovieClip) {
            $.cacheAsBitmap = false;
        },
        130($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        132($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        134($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        135($: MovieClip) {
            $.cacheAsBitmap = false;
        },
        148($: MovieClip) {
            $.cacheAsBitmap = true;
        },
        149($: MovieClip) {
            $.cacheAsBitmap = false;
        },
    },
    /** Tear (b2): frame 1 flies, then its splash until 18 */
    // "b2"
    1838: {
        1($: MovieClip) {
            $.stop();
        },
        18($: Thing) {
            $.isFinished = true;
        },
    },
    /** Puddle on the floor, removed after 192 frames */
    1841: {
        192($: Picture) {
            $.isFinished = true;
        },
    },
    /** Shot of an enemy (b9): frame 1 flies, then its splash until 18 */
    // "b9"
    1851: {
        1($: MovieClip) {
            $.stop();
        },
        18($: Thing) {
            $.isFinished = true;
        },
    },
    /** One of 3 red gibs at random */
    // "gibs-red"
    1855: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Drop of blood (b8): frame 1 flies, then its splash until 18 */
    // "b8"
    1865: {
        1($: MovieClip) {
            $.stop();
        },
        18($: Thing) {
            $.isFinished = true;
        },
    },
    /** Blastocyst: one movement, goes on to the next state at 15 */
    1884: {
        15($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Blastocyst (b74), one frame for each state */
    // "b74"
    1906: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** One of 3 pieces of rock or dirt at random */
    1910: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Piece of rock or dirt (b7) with its splash */
    // "b7"
    1911: {
        1($: MovieClip) {
            $.stop();
        },
        18($: Thing) {
            $.isFinished = true;
        },
    },
    /** Flaming hopper (b54) */
    // "b54"
    1922: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Picture of a heart: 1 full, 2 half, 3 soul, 4 eternal */
    1927: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Heart appearing */
    1946: {
        35($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture of a coin: 1 penny, 2 nickel, 3 dime, one more look in 4 */
    1952: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Coin appearing */
    1976: {
        35($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture of a key, 2 = golden */
    1984: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Key appearing */
    2002: {
        35($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Sparks of a fuse, hidden unless the owner is a lit bomb (kind 4) */
    2011: {
        1($: MovieClip) {
            if ($._parent?._parent?._parent?._parent?.kind != Kind.Bomb) {
                $._visible = false;
            }
        },
    },
    /** Picture of a bomb: single, double, troll bombs (3, 5) */
    2021: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Bomb landing, sound at 26 */
    2038: {
        26($: MovieClip) {
            _root.playSound("Fetus_Land_1.wav", 100);
        },
        35($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Bomb pickup ending, marks its thing for removal at 59 */
    2039: {
        59($: MovieClip) {
            safe($._parent?._parent).isEnding = true;
            $._parent?.gotoAndStop?.(3);
            if (gone($)) return;
        },
    },
    /** Chest opening */
    2065: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** Chest appearing */
    2072: {
        22($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Red chest opening */
    2083: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** Red chest appearing */
    2088: {
        22($: MovieClip) {
            $._parent?.gotoAndStop?.(5);
            if (gone($)) return;
        },
    },
    /** Golden chest opening */
    2113: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** Golden chest appearing */
    2125: {
        19($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Pill, card or trinket appearing */
    2157: {
        35($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Lever of the slot machine, 2 = fortune telling machine */
    2168: {
        1($: MovieClip) {
            _root.room?.showSlotMachineKind?.($);
        },
    },
    /** Body of the slot machine, 2 = fortune telling machine */
    2172: {
        1($: MovieClip) {
            _root.room?.showSlotMachineKind?.($);
        },
    },
    /** Lever pulled down, 2 = fortune telling machine */
    2175: {
        1($: MovieClip) {
            _root.room?.showSlotMachineKind?.($);
        },
    },
    /** Wreck of the slot machine, 2 = fortune telling machine */
    2206: {
        1($: MovieClip) {
            _root.room?.showSlotMachineKind?.($);
        },
    },
    /** Slot machine blowing up, stops as a wreck */
    2207: {
        41($: MovieClip) {
            $.stop();
        },
    },
    /** Blood donation machine blowing up, stops as a wreck */
    2221: {
        37($: MovieClip) {
            $.stop();
        },
    },
    /** Sign of a beggar, 2 = devil beggar */
    2225: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of a beggar, 2 = devil beggar */
    2232: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Beggar leaving, marks its thing as done at 61 */
    2236: {
        61($: MovieClip) {
            safe($._parent?._parent?._parent).isFinished = true;
        },
    },
    /** Head of a beggar, 2 = with skull, devil beggar */
    2239: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Machines and beggars (pickup 5.08): idle, playing, paying and destroyed frames of each kind */
    2246: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: plain */
    2261: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hat: hair of Magdalene */
    2302: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hat: eye patch of Cain */
    2307: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hat: fez of Judas */
    2312: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hat: crosses over the eyes */
    2404: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hat: hair of Eve */
    2442: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hat: hair of Samson */
    2459: {
        1($: MovieClip) {
            $.stop();
            $.stop();
        },
    },
    /** Hat: headband */
    2468: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hats and hair of the player (hat0..hat5), one frame for each kind */
    2593: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: crying */
    2606: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: third eye */
    2615: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: variant 4 */
    2624: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: big eyes */
    2633: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: moon */
    2642: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: smile */
    2651: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: bloody cross */
    2660: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: space helmet, also one of Wrath */
    2670: {
        1($: MovieClip) {
            $.stop();
        },
        5($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: Technology */
    2687: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: angry */
    2696: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: pale with pox */
    2705: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: lipstick */
    2714: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Part of the face with the big mouth (2741), 40 frames */
    2731: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: big mouth */
    2741: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: vampire */
    2750: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: crooked */
    2759: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: fat */
    2785: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: big eye */
    2794: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: horn of a unicorn */
    2803: {
        1($: MovieClip) {
            $.stop();
        },
        5($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: horns, black */
    2812: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: demon */
    2821: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: black */
    2830: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: big teeth */
    2850: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: blue */
    2859: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: green */
    2868: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: Technology on black */
    2881: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: Technology on blue */
    2894: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: raw meat, also one of the Dople */
    2903: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: demon with horns */
    2912: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Mouth of the Brimstone face (2960), 15 frames */
    2951: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: Brimstone */
    2960: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: pale, screaming */
    2969: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: dead, green */
    2978: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: cute */
    2987: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: green, sick */
    2996: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: mutated */
    3005: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: half red */
    3014: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: black mask with teeth */
    3023: {
        1($: MovieClip) {
            $.stop();
        },
        5($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: cyclops */
    3032: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: glowing white eyes */
    3041: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: red meat cube */
    3050: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: cat */
    3059: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Face of the player: blushing */
    3068: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** All faces of the player, frame by his items (facingDirection); each has 8 frames for the direction and for shooting */
    3069: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hand or leg of a character getting into the trapdoor, frame by the skin, gish(…, 2) */
    3077: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($, 2);
        },
    },
    /** Hand or leg of a character getting into the trapdoor, frame by the skin, gish(…, 2) */
    3087: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($, 2);
        },
    },
    /** Hat: hair of Samson, while he gets into the trapdoor */
    3157: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Character getting into the trapdoor or chest, one frame for each character */
    3163: {
        1($: MovieClip) {
            $.gotoAndStop(Math.min(8, _root.room?.skin));
        },
    },
    /** Picture of the way down: the character gets in, the next floor starts at 56 */
    3164: {
        1($: MovieClip) {
            $.stop();
        },
        56($: MovieClip) {
            _root.room?.goToNextChapter?.();
        },
    },
    /** What an item lies on: 1 pedestal, 2 golden chest, 3 slot machine, 4 blood machine, 5 red chest */
    3168: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Item floating over its pedestal, loops until 20; 21 stands still */
    3355: {
        20($: MovieClip) {
            $.gotoAndPlay(1);
        },
        21($: MovieClip) {
            $.stop();
        },
    },
    /** Light over the big golden chest appearing */
    3371: {
        49($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Big golden chest opening */
    3374: {
        17($: MovieClip) {
            $.stop();
        },
    },
    /** Explosion of a bomb, marks the bomb as done at the end */
    3406: {
        93($: MovieClip) {
            $._parent?.gotoAndStop?.(6);
            if (gone($)) return;
            safe($._parent?._parent).isEnding = true;
        },
    },
    /** Bomb (b4): kinds, explosion in 7 */
    // "b4"
    3407: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Gurdy pushes, attack at 9 */
    3424: {
        9($: Picture) {
            $.actsNow = true;
        },
    },
    /** Gurdy shoots, attack at 16 */
    3431: {
        16($: Picture) {
            $.actsNow = true;
        },
    },
    /** Gurdy shoots, attack at 16 */
    3432: {
        16($: Picture) {
            $.actsNow = true;
        },
    },
    /** Gurdy shoots, attack at 16 */
    3433: {
        16($: Picture) {
            $.actsNow = true;
        },
    },
    /** Gurdy lets flies out, at 5 and, with fewer than 15 things, at 8 */
    3434: {
        5($: Picture) {
            $.actsNow = true;
        },
        8($: Picture) {
            if (_root.room?.things?.length < 15) {
                $.actsNow = true;
            }
        },
    },
    /** Gurdy screams, attack at 18 */
    3435: {
        18($: Picture) {
            $.actsNow = true;
        },
    },
    /** Monstro (b20), one frame for each state */
    // "b20"
    3462: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Enemy b17: red clot with a bone, 4 states; name not proved */
    // "b17"
    3467: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Gusher (b11), one frame for each state */
    // "b11"
    3483: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hanger (b90), one frame for each state */
    // "b90"
    3495: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Head of a swarmer, 18 looks */
    3503: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Swarmer (b91), one frame for each state */
    // "b91"
    3505: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Heart (b92), one frame for each state */
    // "b92"
    3510: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Mask (b93), one frame for each state */
    // "b93"
    3520: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Boil on a head, red, 34 sizes */
    3599: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Boil on a head, green, 34 sizes */
    3613: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Boil on a head, white, 34 sizes */
    3628: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of the keeper by direction */
    3640: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Keeper (b86), one frame for each state */
    // "b86"
    3645: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Big spider (b94), one frame for each state */
    // "b94"
    3659: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Spider (b85), one frame for each state */
    // "b85"
    3670: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Part of Daddy Long Legs; 2 = Triachnid */
    3672: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Daddy Long Legs; 2 = Triachnid */
    3675: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Daddy Long Legs; 2 = Triachnid */
    3680: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Daddy Long Legs; 2 = Triachnid */
    3683: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Daddy Long Legs; 2 = Triachnid */
    3687: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Daddy Long Legs; 2 = Triachnid */
    3691: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Daddy Long Legs (b101), one frame for each state */
    // "b101"
    3694: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Part of the Mask of Infamy, frame by bossVariant */
    3697: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the Mask of Infamy, frame by bossVariant */
    3702: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the Mask of Infamy, frame by bossVariant */
    3705: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the Mask of Infamy, frame by bossVariant */
    3708: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Statue of the devil room: 1 Satan, 2 angel in the angel room */
    3729: {
        1($: MovieClip) {
            $.stop();
            if (_root.hasAngelRoom && !eq(_root.currentRoom, _root.bossRoom)) {
                $.gotoAndStop(2);
            }
        },
    },
    /** Mom's Heart, 2 = It Lives (unlock 45) */
    3788: {
        1($: MovieClip) {
            if (_root.unlocks?.[Unlock.ItLives]) {
                $.gotoAndStop(2);
            } else {
                $.gotoAndStop(1);
            }
        },
    },
    /** Veins of Mom's Heart, one beat */
    3792: {
        9($: MovieClip) {
            $.stop();
        },
    },
    /** Mom's Heart coming down, starts the veins */
    3796: {
        1($: MovieClip) {
            $._parent?.veins?.gotoAndPlay?.(1);
        },
    },
    /** Mom's Heart beating, starts the veins at 7 */
    3797: {
        7($: MovieClip) {
            $._parent?.veins?.gotoAndPlay?.(1);
        },
        14($: MovieClip) {
            $.stop();
        },
    },
    /** Head of Pride */
    3835: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Pride (b52), one frame for each state */
    // "b52"
    3853: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** The Fallen: attack, goes on to the next state at 15 */
    3890: {
        15($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Horse of the Headless Horseman, 2 = White Pony look */
    3906: {
        1($: MovieClip) {
            _root.room?.showPonyColor?.($);
        },
    },
    /** Part of War; 2 = Conquest */
    3940: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of War; 2 = Conquest */
    3945: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of War; 2 = Conquest */
    3948: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of War; 2 = Conquest */
    3951: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of War; 2 = Conquest */
    3954: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of War; 2 = Conquest */
    3957: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of War; 2 = Conquest */
    3963: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of War; 2 = Conquest */
    3967: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** War riding, repeats its last frames */
    3968: {
        37($: MovieClip) {
            $.gotoAndStop($._currentframe - 2);
        },
    },
    /** Part of War; 2 = Conquest */
    3971: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** War charging, goes on to the next state at 27 */
    3972: {
        27($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Part of War; 2 = Conquest */
    3993: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Death: attack, goes on to state 11 at 33 */
    4022: {
        33($: MovieClip) {
            $._parent?.gotoAndStop?.(11);
            if (gone($)) return;
        },
    },
    /** Famine: attack, goes on to the next state at 27 */
    4049: {
        27($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Part of Monstro II; 2 = Gish */
    4059: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Monstro II; 2 = Gish */
    4062: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Monstro II; 2 = Gish */
    4065: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Monstro II; 2 = Gish */
    4069: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Monstro II; 2 = Gish */
    4072: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Monstro II; 2 = Gish */
    4076: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Monstro II; 2 = Gish */
    4079: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Monstro II; 2 = Gish */
    4084: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Monstro II (b43), one frame for each state */
    // "b43"
    4088: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Head of the Headless Horseman: attack, goes on to the next state at 24 */
    4096: {
        24($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Part of Peep; 2 = The Bloat */
    4103: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Peep; 2 = The Bloat */
    4106: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Peep; 2 = The Bloat */
    4110: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Eyes of Peep, as many as he has left (peepEyeState) */
    4111: {
        1($: MovieClip) {
            /** Shows as many eyes as Peep has left: frame peepEyeState, below 1 the frames from 10 on. */
            $.onEnterFrame = function onEnterFrame() {
                if (_root.peepEyeState < 1) {
                    $.gotoAndStop(10 - _root.peepEyeState);
                } else {
                    $.gotoAndStop(_root.peepEyeState);
                }
            };
            if (_root.peepEyeState < 1) {
                $.gotoAndStop(10 - _root.peepEyeState);
            } else {
                $.gotoAndStop(_root.peepEyeState);
            }
        },
    },
    /** Part of Peep; 2 = The Bloat */
    4113: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Peep; 2 = The Bloat */
    4118: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Peep; 2 = The Bloat */
    4121: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Peep; 2 = The Bloat */
    4126: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Peep; 2 = The Bloat */
    4129: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Peep: attack, goes on to the next state at 33 */
    4136: {
        33($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Peep (b68), one frame for each state */
    // "b68"
    4140: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Part of the Duke of Flies; 2 = The Husk */
    4142: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the Duke of Flies; 2 = The Husk */
    4147: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the Duke of Flies; 2 = The Husk */
    4154: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the Duke of Flies; 2 = The Husk */
    4159: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the Duke of Flies; 2 = The Husk */
    4165: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** The Duke of Flies (b67), one frame for each state */
    // "b67"
    4168: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Envy (b51), one frame for each state */
    // "b51"
    4180: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Part of Loki; 2 = Lokii */
    4182: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Loki; 2 = Lokii */
    4185: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Loki; 2 = Lokii */
    4188: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Loki; 2 = Lokii */
    4191: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Loki; 2 = Lokii */
    4197: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Loki; 2 = Lokii */
    4200: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Loki; 2 = Lokii */
    4206: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Loki; 2 = Lokii */
    4210: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Loki (b69), one frame for each state */
    // "b69"
    4212: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Fistula, large; 2 = Teratoma */
    4215: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Fistula, medium; 2 = Teratoma */
    4220: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Fistula, small; 2 = Teratoma */
    4225: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Fistula (b71), one frame for each state */
    // "b71"
    4227: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Eyeball of the Eye, looks at the player */
    4233: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Eye shooting, laser at 9 */
    4235: {
        9($: Picture) {
            $.firesNow = true;
        },
    },
    /** Eye shooting a series of 8 lasers */
    4236: {
        8($: Picture) {
            $.firesNow = true;
        },
        10($: Picture) {
            $.firesNow = true;
        },
        13($: Picture) {
            $.firesNow = true;
        },
        15($: Picture) {
            $.firesNow = true;
        },
        17($: Picture) {
            $.firesNow = true;
        },
        19($: Picture) {
            $.firesNow = true;
        },
        21($: Picture) {
            $.firesNow = true;
        },
        23($: Picture) {
            $.firesNow = true;
        },
    },
    /** Eye (b60), one frame for each state */
    // "b60"
    4238: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Fred (b59), one frame for each state */
    // "b59"
    4261: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Lump (b56), one frame for each state */
    // "b56"
    4270: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of a dople, 8 directions */
    4289: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Dople (b53), one frame for each state */
    // "b53"
    4294: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Body, plain, also the small brother of Gemini */
    4308: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4312: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4316: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4320: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4324: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4329: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4333: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4336: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4341: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the small brother of Gemini, frame by bossVariant */
    4352: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($, true);
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4357: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Gemini; 2 = Steven, 3 = The Blighted Ovum */
    4361: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Gemini: one movement, goes on to the next state at 18 */
    4363: {
        18($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Para-Bite (b58), one frame for each state */
    // "b58"
    4382: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Membrain (b57), one frame for each state */
    // "b57"
    4391: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4395: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4399: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4403: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4407: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4411: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4415: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4419: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4423: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4427: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4431: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4435: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4439: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4443: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4447: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub seen from one of 15 sides; 2 = C.H.A.D., 3 = Carrion Queen */
    4451: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Head of Chub, 15 directions and mouths */
    4452: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Body or tail of Chub; 2 = C.H.A.D., 3 = Carrion Queen */
    4456: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Body or tail of Chub; 2 = C.H.A.D., 3 = Carrion Queen */
    4460: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Body or tail of Chub; 2 = C.H.A.D., 3 = Carrion Queen */
    4466: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Segment of Chub that was hit, back to 1 after 22 frames */
    4467: {
        22($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Segment of Chub that was hit, back to 1 after 22 frames */
    4468: {
        22($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Segment of Chub that was hit, back to 1 after 22 frames */
    4469: {
        22($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Poky, body */
    4483: {
        1($: Picture) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Poky (b44), one frame for each state */
    // "b44"
    4485: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Leech (b55), one frame for each state */
    // "b55"
    4535: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Vis (b39), one frame for each state */
    // "b39"
    4604: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Guts (b40), one frame for each state */
    // "b40"
    4610: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Locked block opening */
    4614: {
        26($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Locked block: 1 closed, 2 opening, 3 gone */
    // "locktile"
    4615: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Brain (b32), one frame for each state */
    // "b32"
    4623: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Piece of a neck, red (necksegment), hidden until the game places it */
    // "necksegment"
    4629: {
        1($: MovieClip) {
            $._visible = false;
        },
    },
    /** Head of Mr. Maw or a maw */
    4640: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Mr. Maw (b35), one frame for each state */
    // "b35"
    4655: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Head of a knight, 4 directions */
    4690: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Second look of the head of a knight, 4 directions */
    4695: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Knight (b41), one frame for each state */
    // "b41"
    4699: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Leaper (b34), one frame for each state */
    // "b34"
    4710: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of a globin */
    4714: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Globin pulling itself together: sound at 50, at 74 it lives again with 15 more hp */
    4728: {
        50($: MovieClip) {
            _root.playSound("death_reverse.wav");
        },
        74($: MovieClip) {
            safe($._parent).hp += 15;
            safe($._parent).passesThroughEnemies = false;
        },
    },
    /** Second look of a globin pulling itself together: sound at 50, at 74 it lives again with 15 more hp */
    4738: {
        50($: MovieClip) {
            _root.playSound("death_reverse.wav");
        },
        74($: MovieClip) {
            safe($._parent).hp += 15;
            safe($._parent).passesThroughEnemies = false;
        },
    },
    /** Globin (b24), one frame for each state */
    // "b24"
    4739: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Gurgle (b87), one frame for each state */
    // "b87"
    4764: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Boom fly (b25), one frame for each state */
    // "b25"
    4773: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Spitty (b31), one frame for each state */
    // "b31"
    4791: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Maw (b26), one frame for each state */
    // "b26"
    4802: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Host: hidden shape for the hit */
    4806: {
        1($: MovieClip) {
            $._visible = false;
        },
    },
    /** Host opening, can be hurt from 9 to 55, then closes */
    4808: {
        9($: Picture) {
            $.isOpen = true;
        },
        55($: Picture) {
            $.isOpen = false;
        },
        62($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Host opening, can be hurt from 9 to 55, then closes */
    4809: {
        9($: Picture) {
            $.isOpen = true;
        },
        55($: Picture) {
            $.isOpen = false;
        },
        62($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Host (b27), one frame for each state */
    // "b27"
    4810: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Cocoon from which a charger comes */
    4832: {
        6($: MovieClip) {
            $.stop();
        },
    },
    /** Charger (b23), one frame for each state */
    // "b23"
    4833: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** TNT barrel (egg) */
    // "egg"
    4839: {
        1($: Thing) {
            $.stop();
            $.isExplosive = true;
        },
    },
    /** Maggot (b21), one frame for each state */
    // "b21"
    4847: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of a hive */
    4851: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of a hive, attacking */
    4857: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hive (b22), one frame for each state */
    // "b22"
    4859: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Sucker (b61), one frame for each state */
    // "b61"
    4872: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Moter (b80), one frame for each state */
    // "b80"
    4904: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of a mulligan */
    4918: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Mulligan (b16), one frame for each state */
    // "b16"
    4932: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Hopper (b29), one frame for each state */
    // "b29"
    4935: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Pooter (b14), one frame for each state */
    // "b14"
    4990: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Horf (b12), one frame for each state */
    // "b12"
    5024: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of a gaper, 22 looks */
    5043: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Gaper (b10), one frame for each state */
    // "b10"
    5051: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Attack fly (b18), one frame for each state */
    // "b18"
    5053: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Sloth (b46), one frame for each state */
    // "b46"
    5070: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Baby (b38), one frame for each state */
    // "b38"
    5080: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5083: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5087: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5091: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5094: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5105: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5108: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5111: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5114: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5130: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Scolex or of the earth he comes out of; 2 = Pin */
    5131: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Hole that Scolex leaves */
    5132: {
        17($: MovieClip) {
            $.stop();
        },
    },
    /** Part of the boss Isaac; 2 = ??? */
    5140: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the boss Isaac; 2 = ??? */
    5151: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the boss Isaac; 2 = ??? */
    5154: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the boss Isaac; 2 = ??? */
    5159: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the boss Isaac; 2 = ??? */
    5164: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of the boss Isaac; 2 = ??? */
    5169: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($, true);
        },
    },
    /** Part of Widow; 2 = The Wretched */
    5177: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Widow; 2 = The Wretched */
    5180: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Widow; 2 = The Wretched */
    5183: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Widow; 2 = The Wretched */
    5186: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Widow; 2 = The Wretched */
    5189: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Widow; 2 = The Wretched */
    5194: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Widow; 2 = The Wretched */
    5199: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Widow; 2 = The Wretched */
    5203: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Part of Widow; 2 = The Wretched */
    5207: {
        1($: MovieClip) {
            _root.room?.showAltBossPicture?.($);
        },
    },
    /** Widow (b100), one frame for each state */
    // "b100"
    5209: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Head of Larry Jr., 8 directions, 5 and more = The Hollow */
    5218: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Body of Larry Jr., 8 looks, 5 and more = The Hollow */
    5228: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Part of Larry Jr. dying, from 7 on as The Hollow if bossVariant */
    5229: {
        7($: Picture) {
            if (_root.room?.bossVariant) {
                $.sprite?.gotoAndStop?.(5);
            }
        },
    },
    /** Part of Larry Jr. dying, from 7 on as The Hollow if bossVariant */
    5231: {
        7($: Picture) {
            if (_root.room?.bossVariant) {
                $.sprite?.sprite?.gotoAndStop?.(5);
            }
        },
    },
    /** Larry Jr. (b19), one frame for each state */
    // "b19"
    5232: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Golden poop falling apart */
    5242: {
        23($: MovieClip) {
            $.stop();
        },
    },
    /** Golden poop */
    // "breakblock4"
    5243: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of Greed, 8 directions */
    5252: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Second look of the head of Greed, 8 directions */
    5261: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Greed (b50), one frame for each state */
    // "b50"
    5269: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Second look of the head of Wrath */
    5274: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Wrath (b48), one frame for each state */
    // "b48"
    5280: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Second look of the head of Lust */
    5286: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Lust (b47), one frame for each state */
    // "b47"
    5302: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Gluttony (b49), one frame for each state */
    // "b49"
    5313: {
        1($: Thing) {
            $.stop();
            $.headPicture?.stop?.();
        },
    },
    /** Body with underwear */
    5418: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Body with a brace on the leg */
    5444: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Body, blue */
    5467: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Head of the pony below the player, 2 = White Pony */
    5506: {
        1($: MovieClip) {
            _root.room?.showPonyColor?.($);
        },
    },
    /** Body on the pony */
    5507: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Body, variant 17 */
    5510: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Body, variant 18 */
    5514: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Body, red */
    5590: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Bodies of the player, by the items he has */
    5591: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Pony from the side, 2 = White Pony */
    5595: {
        1($: MovieClip) {
            _root.room?.showPonyColor?.($);
        },
    },
    /** The player lifts a found item over his head, look 1 of 8 (_root.playerSkin) */
    5639: {
        42($: MovieClip) {
            $.stop();
        },
    },
    /** The player lifts a found item over his head, look 2 of 8 (_root.playerSkin) */
    5641: {
        42($: MovieClip) {
            $.stop();
        },
    },
    /** The player lifts a found item over his head, look 3 of 8 (_root.playerSkin) */
    5642: {
        42($: MovieClip) {
            $.stop();
        },
    },
    /** The player lifts a found item over his head, look 4 of 8 (_root.playerSkin) */
    5643: {
        42($: MovieClip) {
            $.stop();
        },
    },
    /** The player lifts a found item over his head, look 5 of 8 (_root.playerSkin) */
    5646: {
        42($: MovieClip) {
            $.stop();
        },
    },
    /** The player lifts a found item over his head, look 6 of 8 (_root.playerSkin) */
    5647: {
        42($: MovieClip) {
            $.stop();
        },
    },
    /** The player lifts a found item over his head, look 7 of 8 (_root.playerSkin) */
    5650: {
        42($: MovieClip) {
            $.stop();
        },
    },
    /** The player lifts a found item over his head, look 8 of 8 (_root.playerSkin) */
    5651: {
        42($: MovieClip) {
            $.stop();
        },
    },
    /** The player rises in a beam of light, look 1 of 8 (_root.playerSkin) */
    5683: {
        78($: MovieClip) {
            $.stop();
        },
    },
    /** The player rises in a beam of light, look 2 of 8 (_root.playerSkin) */
    5687: {
        78($: MovieClip) {
            $.stop();
        },
    },
    /** The player rises in a beam of light, look 3 of 8 (_root.playerSkin) */
    5691: {
        78($: MovieClip) {
            $.stop();
        },
    },
    /** The player rises in a beam of light, look 4 of 8 (_root.playerSkin) */
    5695: {
        78($: MovieClip) {
            $.stop();
        },
    },
    /** The player rises in a beam of light, look 5 of 8 (_root.playerSkin) */
    5699: {
        78($: MovieClip) {
            $.stop();
        },
    },
    /** The player rises in a beam of light, look 6 of 8 (_root.playerSkin) */
    5703: {
        78($: MovieClip) {
            $.stop();
        },
    },
    /** The player rises in a beam of light, look 7 of 8 (_root.playerSkin) */
    5707: {
        78($: MovieClip) {
            $.stop();
        },
    },
    /** The player rises in a beam of light, look 8 of 8 (_root.playerSkin) */
    5709: {
        78($: MovieClip) {
            $.stop();
        },
    },
    /** The player holds up the used item, look 1 of 8 (_root.playerSkin) */
    5816: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** The player holds up the used item, look 2 of 8 (_root.playerSkin) */
    5817: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** The player holds up the used item, look 3 of 8 (_root.playerSkin) */
    5818: {
        21($: MovieClip) {
            $.stop();
        },
    },
    /** The player holds up the used item, look 4 of 8 (_root.playerSkin) */
    5819: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** The player holds up the used item, look 5 of 8 (_root.playerSkin) */
    5820: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** The player holds up the used item, look 6 of 8 (_root.playerSkin) */
    5821: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** The player holds up the used item, look 7 of 8 (_root.playerSkin) */
    5822: {
        21($: MovieClip) {
            $.stop();
        },
    },
    /** The player holds up the used item, look 8 of 8 (_root.playerSkin) */
    5823: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** Isaac, the player (b1): 1 walks, 4 lifts a found item, 6 rises in a beam of light, 11 holds up the used item */
    // "b1"
    5825: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Red poop falling apart */
    5832: {
        23($: MovieClip) {
            $.stop();
        },
    },
    /** Red poop appearing again */
    5835: {
        19($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Red poop */
    // "breakblock2"
    5836: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Poop with corn falling apart */
    5843: {
        23($: MovieClip) {
            $.stop();
        },
    },
    /** Poop with corn */
    // "breakblock3"
    5844: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Red fireplace */
    5845: {
        1($: Picture) {
            $.stop();
            $.fire = true;
        },
    },
    /** Stone grimace falling apart */
    5852: {
        18($: MovieClip) {
            $.stop();
        },
    },
    /** Drawing of the last ending on the title page */
    5909: {
        1($: MovieClip) {
            if (_root.unlocks?.[Unlock.EternalGod]) {
                $.gotoAndStop(16);
            } else if (_root.unlocks?.[Unlock.PlatinumGod]) {
                $.gotoAndStop(14);
            } else if (_root.saveFile?.data?.wins > 200) {
                $.gotoAndStop(15);
            } else if (_root.unlocks?.[Unlock.DadsKey]) {
                $.gotoAndStop(13);
            } else if (_root.unlocks?.[Unlock.GoldenGod]) {
                $.gotoAndStop(7);
            } else if (_root.saveFile?.data?.icer > 0) {
                $.gotoAndStop(Math.min(12, 7 + _root.saveFile?.data?.icer));
            } else if (_root.unlocks?.[Unlock.BlueBaby]) {
                $.gotoAndStop(6);
            } else if (_root.unlocks?.[Unlock.ItLives]) {
                $.gotoAndStop(5);
            } else if (_root.unlocks?.[Unlock.EverythingIsTerrible]) {
                $.gotoAndStop(4);
            } else if (_root.unlocks?.[Unlock.Judas]) {
                $.gotoAndStop(3);
            } else if (_root.unlocks?.[Unlock.TheWomb]) {
                $.gotoAndStop(2);
            } else {
                $.gotoAndStop(1);
            }
        },
    },
    /** Name of the character before a boss fight */
    6023: {
        1($: MovieClip) {
            $.gotoAndStop(_root.character + 1);
        },
    },
    /** First credits, then the menu */
    6047: {
        1766($: MovieClip) {
            _root.gotoAndStop("menu");
            if (gone($)) return;
        },
    },
    /** Credits of Wrath of the Lamb, then the menu */
    6082: {
        2940($: MovieClip) {
            _root.gotoAndStop("menu");
            if (gone($)) return;
        },
    },
    /** Pictures of the bosses, frame _root.bossNumber */
    6174: {
        1($: MovieClip) {
            $.gotoAndStop(_root.bossNumber);
        },
    },
    /** Names of the bosses, frame _root.bossNumber */
    6218: {
        1($: MovieClip) {
            $.gotoAndStop(_root.bossNumber);
        },
    },
    /** Floor of frame 1 (Basement), look by the number of the room */
    6251: {
        1($: MovieClip) {
            $.gotoAndStop((_root.currentRoom + _root.currentRoom * _root.currentRoom + _root.currentRoom * _root.currentRoom * _root.currentRoom) % $._totalframes + 1);
        },
    },
    /** Grey floor, look by the number of the room */
    6259: {
        1($: MovieClip) {
            $.gotoAndStop((_root.currentRoom + _root.currentRoom * _root.currentRoom + _root.currentRoom * _root.currentRoom * _root.currentRoom) % $._totalframes + 1);
        },
    },
    /** Floor of bricks, look by the number of the room */
    6281: {
        1($: MovieClip) {
            $.gotoAndStop((_root.currentRoom + _root.currentRoom * _root.currentRoom + _root.currentRoom * _root.currentRoom * _root.currentRoom) % $._totalframes + 1);
        },
    },
    /** Floor of earth, look by the number of the room */
    6297: {
        1($: MovieClip) {
            $.gotoAndStop((_root.currentRoom + _root.currentRoom * _root.currentRoom + _root.currentRoom * _root.currentRoom * _root.currentRoom) % $._totalframes + 1);
        },
    },
    /** Dark floor, look by the number of the room */
    6299: {
        1($: MovieClip) {
            $.gotoAndStop((_root.currentRoom + _root.currentRoom * _root.currentRoom + _root.currentRoom * _root.currentRoom * _root.currentRoom) % $._totalframes + 1);
        },
    },
    /** Floor of stone, look by the number of the room */
    6303: {
        1($: MovieClip) {
            $.gotoAndStop((_root.currentRoom + _root.currentRoom * _root.currentRoom + _root.currentRoom * _root.currentRoom * _root.currentRoom) % $._totalframes + 1);
        },
    },
    /** Floors of all chapters and special rooms */
    6314: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Side wall of frame 1 (Basement), one of 5 at random */
    6325: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Side wall of one chapter or special room, frame set by the game */
    6336: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Side wall of one chapter or special room, frame set by the game */
    6341: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Side wall of one chapter or special room, frame set by the game */
    6365: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Side wall of one chapter or special room, frame set by the game */
    6375: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Side walls (leftWall, rightWall) of all chapters and special rooms */
    6400: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Upper or lower wall of one chapter or special room, look at random */
    6405: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Upper or lower wall of one chapter or special room, look at random */
    6417: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Upper or lower wall of one chapter or special room, look at random */
    6422: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Upper or lower wall of one chapter or special room, look at random */
    6427: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Upper and lower walls (topWall, bottomWall) of all chapters and special rooms */
    6466: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Normal door opening */
    6471: {
        9($: MovieClip) {
            $.stop();
        },
    },
    /** Normal door closing, sound at 14 */
    6472: {
        14($: MovieClip) {
            _root.playSound("Door_Heavy_Close.mp", 100);
        },
        23($: MovieClip) {
            $.stop();
        },
    },
    /** Door blown open */
    6477: {
        8($: MovieClip) {
            $.stop();
        },
    },
    /** Key that turns in a door */
    6480: {
        20($: MovieClip) {
            $.stop();
        },
    },
    /** Locked door opened with a key */
    6481: {
        1($: Picture) {
            safe($.doorKey)._rotation = -$._parent?._rotation - 90;
        },
        27($: MovieClip) {
            $.stop();
        },
    },
    /** Unlocked door closing */
    6482: {
        11($: MovieClip) {
            $.stop();
        },
    },
    /** Boss door opening */
    6493: {
        19($: MovieClip) {
            $.stop();
        },
    },
    /** Boss door closing */
    6494: {
        11($: MovieClip) {
            $.stop();
        },
    },
    /** Door to the devil room appearing */
    6499: {
        42($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Arcade door opened with a coin */
    6515: {
        22($: MovieClip) {
            $.stop();
        },
    },
    /** Sign over the door of the challenge room by challengeRoomType: 1 normal, 2 boss, 3 eternal */
    6533: {
        1($: MovieClip) {
            if (_root.challengeRoomType == 2) {
                $.gotoAndStop(3);
            } else if (_root.challengeRoomType) {
                $.gotoAndStop(2);
            } else {
                $.gotoAndStop(1);
            }
        },
    },
    /** Door of the challenge room opening */
    6534: {
        7($: MovieClip) {
            _root.playSound("Door_Heavy_Open.mp", 100);
        },
        21($: MovieClip) {
            $.stop();
        },
    },
    /** Door of the challenge room closing */
    6535: {
        5($: MovieClip) {
            _root.playSound("Door_Heavy_Close.mp", 100);
        },
        11($: MovieClip) {
            $.stop();
        },
    },
    /** Door of the treasure room opened with a key */
    6540: {
        1($: Picture) {
            safe($.doorKey)._rotation = -$._parent?._rotation - 90;
        },
        27($: MovieClip) {
            $.stop();
        },
    },
    /** Door of the treasure room closing */
    6541: {
        14($: MovieClip) {
            _root.playSound("Door_Heavy_Close.mp", 100);
        },
        23($: MovieClip) {
            $.stop();
        },
    },
    /** Door of the treasure room opening */
    6542: {
        9($: MovieClip) {
            $.stop();
        },
    },
    /** Door of the curse room opening */
    6545: {
        9($: MovieClip) {
            $.stop();
        },
    },
    /** Door of the curse room closing */
    6546: {
        14($: MovieClip) {
            _root.playSound("Door_Heavy_Close.mp", 100);
        },
        23($: MovieClip) {
            $.stop();
        },
    },
    /** Door to the angel room appearing */
    6549: {
        42($: MovieClip) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    /** Door (leftDoor..topDoor): one frame for each kind and state */
    6550: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Marker in the room plans: enemy 18 (Attack fly) */
    6589: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -9);
        },
    },
    /** Marker in the room plans: decoration of the floor, its instance name a<n> gives the value n/100 */
    6591: {
        1($: Picture) {
            for ($.index = 0; $.index < 100; $.index++) {
                if (eq($._name, "a" + $.index)) {
                    _root.room?.placeTile?.($, $.index / 100);
                    $.index = 101;
                }
            }
        },
    },
    /** Marker in the room plans: rock (1) */
    6593: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 1);
        },
    },
    /** Marker in the room plans: poop (1.5) */
    6595: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 1.5);
        },
    },
    /** Marker in the room plans: enemy 10 (Gaper) */
    6597: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -1);
        },
    },
    /** Marker in the room plans: enemy 12 (Horf) */
    6599: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -3);
        },
    },
    /** Marker in the room plans: enemy 13 (Fly) */
    6601: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -4);
        },
    },
    /** Marker in the room plans: enemy 14 (Pooter) */
    6603: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -5);
        },
    },
    /** Marker in the room plans: pickup 5.0n, n from its instance name a<n>; without such a name -0.01 (5.01, heart) */
    6605: {
        1($: Picture) {
            for ($.index = 0; $.index < 50; $.index++) {
                if (eq($._name, "a" + $.index)) {
                    $.tmp1 = true;
                    _root.room?.placeTile?.($, -$.index * 0.01);
                }
            }
            if (!$.tmp1) {
                _root.room?.placeTile?.($, -0.01);
            }
        },
    },
    /** Picture inside of the marker for the gusher (6610) */
    6609: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Marker in the room plans: enemy 11 (Gusher) */
    6610: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -2);
        },
    },
    /** Marker in the room plans: fireplace (1.4) */
    6611: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 1.4);
        },
    },
    /** Marker in the room plans: enemy 29 (Hopper) */
    6612: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -20);
        },
    },
    /** Marker in the room plans: enemy 77 (Embryo) */
    6613: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -68);
        },
    },
    /** Marker in the room plans: enemy 16 (Mulligan) */
    6615: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -7);
        },
    },
    /** Marker in the room plans: enemy 80 (Moter) */
    6616: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -71);
        },
    },
    /** Marker in the room plans: enemy 15 (Clotty) */
    6618: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -6);
        },
    },
    /** Marker in the room plans: enemy 61 (Sucker) */
    6619: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -52);
        },
    },
    /** Marker in the room plans: enemy 19 (Larry Jr.) */
    6621: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -10);
        },
    },
    /** Marker in the room plans: enemy 22 (Hive) */
    6625: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -13);
        },
    },
    /** Marker in the room plans: enemy 21 (Maggot) */
    6626: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -12);
        },
    },
    /** Marker in the room plans: pickup by its instance name a<n>, without a name a pit (3) */
    6628: {
        1($: Picture) {
            for ($.index = 0; $.index < 20; $.index++) {
                if (eq($._name, "a" + $.index)) {
                    $.tmp1 = true;
                    _root.room?.placeTile?.($, -$.index * 0.01);
                }
            }
            if (!$.tmp1) {
                _root.room?.placeTile?.($, 3);
            }
        },
    },
    /** Marker in the room plans: TNT barrel (1.3) */
    6630: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 1.3);
        },
    },
    /** Marker in the room plans: enemy 23 (Charger) */
    6631: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -14);
        },
    },
    /** Marker in the room plans: enemy 27 (Host) */
    6632: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -18);
        },
    },
    /** Marker in the room plans: enemy 26 (Maw) */
    6633: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -17);
        },
    },
    /** Marker in the room plans: enemy 31 (Spitty) */
    6634: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -22);
        },
    },
    /** Marker in the room plans: enemy 25 (Boom fly) */
    6635: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -16);
        },
    },
    /** Marker in the room plans: enemy 73 (Fistula, small) */
    6636: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -64);
        },
    },
    /** Marker in the room plans: enemy 87 (Gurgle) */
    6637: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -78);
        },
    },
    /** Marker in the room plans: enemy 24 (Globin) */
    6638: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -15);
        },
    },
    /** Marker in the room plans: enemy 34 (Leaper) */
    6639: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -25);
        },
    },
    /** Marker in the room plans: enemy 41 (Knight) */
    6640: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -32);
        },
    },
    /** Marker in the room plans: enemy 72 (Fistula, medium) */
    6641: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -63);
        },
    },
    /** Marker in the room plans: pickup by its instance name a<n>, without a name spikes (1.93) */
    6643: {
        1($: Picture) {
            for ($.index = 0; $.index < 20; $.index++) {
                if (eq($._name, "a" + $.index)) {
                    $.tmp1 = true;
                    _root.room?.placeTile?.($, -$.index * 0.01);
                }
            }
            if (!$.tmp1) {
                _root.room?.placeTile?.($, 1.93);
            }
        },
    },
    /** Marker in the room plans: enemy 35 (Mr. Maw) */
    6644: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -26);
        },
    },
    /** Marker in the room plans: enemy 30 (Boil) */
    6647: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -21);
        },
    },
    /** Marker in the room plans: enemy 32 (Brain) */
    6648: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -23);
        },
    },
    /** Marker in the room plans: enemy 42 (Stone grimace) */
    6649: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -33);
        },
    },
    /** Marker in the room plans: locked block (4) */
    6650: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 4);
        },
    },
    /** Marker in the room plans: enemy 40 (Guts) */
    6651: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -31);
        },
    },
    /** Marker in the room plans: enemy 39 (Vis) */
    6652: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -30);
        },
    },
    /** Marker in the room plans: enemy 76 (Blastocyst, small) */
    6653: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -67);
        },
    },
    /** Marker in the room plans: enemy 55 (Leech) */
    6654: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -46);
        },
    },
    /** Marker in the room plans: enemy 38 (Baby) */
    6655: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -29);
        },
    },
    /** Marker in the room plans: enemy 44 (Poky) */
    6656: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -35);
        },
    },
    /** Marker in the room plans: enemy 28 (Chub) */
    6658: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -19);
        },
    },
    /** Marker in the room plans: enemy 57 (Membrain) */
    6659: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -48);
        },
    },
    /** Marker in the room plans: enemy 58 (Para-Bite) */
    6662: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -49);
        },
    },
    /** Marker in the room plans: enemy 20 (Monstro) */
    6664: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -11);
        },
    },
    /** Marker in the room plans: enemy 79 (Gemini) */
    6665: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -70);
        },
    },
    /** Marker in the room plans: enemy 53 (Dople) */
    6666: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -44);
        },
    },
    /** Marker in the room plans: enemy 56 (Lump) */
    6667: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -47);
        },
    },
    /** Marker in the room plans: enemy 59 (Fred) */
    6668: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -50);
        },
    },
    /** Marker in the room plans: enemy 60 (Eye) */
    6669: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -51);
        },
    },
    /** Marker in the room plans: enemy 71 (Fistula, large) */
    6670: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -62);
        },
    },
    /** Marker in the room plans: enemy 75 (Blastocyst, medium) */
    6671: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -66);
        },
    },
    /** Marker in the room plans: enemy 49 (Gluttony) */
    6672: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -40);
        },
    },
    /** Marker in the room plans: enemy 46 (Sloth) */
    6673: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -37);
        },
    },
    /** Marker in the room plans: enemy 47 (Lust) */
    6674: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -38);
        },
    },
    /** Marker in the room plans: enemy 48 (Wrath) */
    6675: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -39);
        },
    },
    /** Marker in the room plans: enemy 69 (Loki) */
    6676: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -60);
        },
    },
    /** Marker in the room plans: enemy 51 (Envy) */
    6677: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -42);
        },
    },
    /** Marker in the room plans: enemy 67 (The Duke of Flies) */
    6678: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -58);
        },
    },
    /** Marker in the room plans: enemy 68 (Peep) */
    6679: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -59);
        },
    },
    /** Marker in the room plans: enemy 50 (Greed) */
    6682: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -41);
        },
    },
    /** Marker in the room plans: enemy 83 (Head of the Headless Horseman) */
    6683: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -74);
        },
    },
    /** Marker in the room plans: enemy 43 (Monstro II) */
    6685: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -34);
        },
    },
    /** Marker in the room plans: enemy 63 (Famine) */
    6686: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -54);
        },
    },
    /** Marker in the room plans: enemy 66 (Death) */
    6687: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -57);
        },
    },
    /** Marker in the room plans: enemy 65 (War) */
    6688: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -56);
        },
    },
    /** Marker in the room plans: enemy 64 (Pestilence) */
    6689: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -55);
        },
    },
    /** Marker in the room plans: enemy 82 (Headless Horseman) */
    6690: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -73);
        },
    },
    /** Marker in the room plans: enemy 81 (The Fallen) */
    6691: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -72);
        },
    },
    /** Marker in the room plans: enemy 52 (Pride) */
    6694: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -43);
        },
    },
    /** Marker in the room plans: enemy 36 (Gurdy) */
    6696: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -27);
        },
    },
    /** Marker in the room plans: enemy 45 (Mom) */
    6698: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -36);
        },
    },
    /** Marker in the room plans: enemy 62 (Scolex) */
    6699: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -53);
        },
    },
    /** Marker in the room plans: enemy 78 (Mom's Heart) */
    6700: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -69);
        },
    },
    /** Marker in the room plans: enemy 84 (Satan) */
    6701: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -75);
        },
    },
    /** Marker in the room plans: enemy 74 (Blastocyst, large) */
    6702: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -65);
        },
    },
    /** Hanged shopkeeper, one of 7 at random */
    6711: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Sitting shopkeeper, one of 6 at random */
    6718: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Marker in the room plans: enemy 99 (Gurdy Jr.) */
    6727: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -90);
        },
    },
    /** Marker in the room plans: enemy 100 (Widow) */
    6728: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -91);
        },
    },
    /** Marker in the room plans: enemy 97 (Mask of Infamy) */
    6729: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -88);
        },
    },
    /** Marker in the room plans: enemy 102 (Isaac as a boss) */
    6730: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -93);
        },
    },
    /** Marker in the room plans: enemy 101 (Daddy Long Legs) */
    6731: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -92);
        },
    },
    /** Marker in the room plans: enemy 85 (Spider) */
    6734: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -76);
        },
    },
    /** Marker in the room plans: cobweb (1.94) */
    6736: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 1.94);
        },
    },
    /** Marker in the room plans: enemy 94 (Big spider) */
    6737: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -85);
        },
    },
    /** Marker in the room plans: red fireplace (1.41) */
    6738: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 1.41);
        },
    },
    /** Marker in the room plans: enemy 86 (Keeper) */
    6741: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -77);
        },
    },
    /** Marker in the room plans: poop with corn (1.495) */
    6743: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 1.495);
        },
    },
    /** Marker in the room plans: enemy 88 (Walking boil) */
    6744: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -79);
        },
    },
    /** Marker in the room plans: enemy 89 (Buttlicker) */
    6745: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -80);
        },
    },
    /** Marker in the room plans: enemy 93 (Mask) */
    6748: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -84);
        },
    },
    /** Marker in the room plans: enemy 92 (Heart) */
    6749: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -83);
        },
    },
    /** Marker in the room plans: enemy 91 (Swarmer) */
    6750: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -82);
        },
    },
    /** Marker in the room plans: enemy 90 (Hanger) */
    6751: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -81);
        },
    },
    /** Marker in the room plans: red poop (1.49) */
    6759: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 1.49);
        },
    },
    /** Marker in the room plans: golden poop (1.4955) */
    6762: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, 1.4955);
        },
    },
    /** Marker in the room plans: enemy 19 (Larry Jr.) */
    6764: {
        1($: MovieClip) {
            _root.room?.placeTile?.($, -10);
        },
    },
    /** Picture over the screen: The Book of Belial, card The Devil */
    6771: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: The Necronomicon */
    6775: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: Mom's Bra */
    6779: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: Mom's Pad */
    6783: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: Anarchist Cookbook */
    6787: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: The Hourglass */
    6790: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: The Bible */
    6794: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: book with a cross; no script asks for it (frame 9) */
    6798: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: card Death */
    6802: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: Monster Manual */
    6806: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: Whore of Babylon (becomeBabylon()) */
    6818: {
        34($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: Dead Sea Scrolls */
    6822: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: card The Sun */
    6826: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the screen: eternal heart, two make a new container */
    6831: {
        32($: MovieClip) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    /** Picture over the whole screen for an item or card: 1 nothing, other frames play once */
    6832: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Black strip with the name of an item, hides itself at 124 */
    6834: {
        124($: MovieClip) {
            $.stop();
            $._visible = false;
        },
    },
    /** Background of the film between floors, by chapter */
    6840: {
        1($: Page) {
            _root.debugText = $.tmp1 = Math.round(_root.floorNumber / 2);
            $.gotoAndStop($.tmp1);
        },
    },
    /** Character lying in the film between floors */
    6853: {
        1($: MovieClip) {
            $.gotoAndStop(_root.character + 1);
        },
    },
    /** Random dream in the film between floors */
    7063: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Film between two floors: nightmare, goes to the game at its end */
    7064: {
        1($: MovieClip) {
            _root.playSound("levelbumper.mp3", 100);
        },
        2($: Page) {
            if (_root.unlocks?.[Unlock.TheWomb]) {
                $.tmp1?.gotoAndStop?.(2);
            } else {
                $.tmp1?.gotoAndStop?.(1);
            }
            $.tmp2?.gotoAndStop?.(_root.floorNumber);
            $.tmp1?.sprite?.gotoAndStop?.(_root.floorNumber);
        },
        224($: MovieClip) {
            _root.gotoAndStop("game");
            if (gone($)) return;
        },
    },
    /** Heads of the audience before a boss fight, one of 3 at random */
    7066: {
        1($: MovieClip) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    /** Character before a boss fight */
    7068: {
        1($: MovieClip) {
            $.gotoAndStop(_root.character + 1);
        },
    },
    /** Film before a boss fight: 'character vs boss', goes to the game at 158 */
    7071: {
        20($: MovieClip) {
            _root.playSound("bossintro.mp3", 100);
        },
        158($: MovieClip) {
            _root.gotoAndStop("game");
            if (gone($)) return;
        },
    },
    /** Collection of the items in the menu, 3 pages */
    7106: {
        1($: MovieClip) {
            $.stop();
            $._parent?.showCollection?.();
        },
        3($: MovieClip) {
            $._parent?.showCollection?.();
        },
    },
    /** First item of Isaac in the menu: 1 none, 2 The D6 (unlock 38) */
    7127: {
        1($: MovieClip) {
            if (_root.unlocks?.[Unlock.TheD6]) {
                $.gotoAndStop(2);
            } else {
                $.gotoAndStop(1);
            }
        },
    },
    /** Name, hearts, stats and item of each character in the menu */
    7145: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Choice of the character: wheel with all figures */
    7160: {
        1($: Page) {
            /** Chooses one of the unlocked characters at random and starts the game. Works once and only if there is more than one. */
            $.pickRandomCharacter = function pickRandomCharacter(): void {
                if (!$.isFinished) {
                    $.isFinished = true;
                    $.tmp2 = $.chosenCharacter;
                    if ($.unlockedCharacters?.length > 1) {
                        $.tmp1 = $.unlockedCharacters?.[random($.unlockedCharacters?.length)];
                        $.chosenCharacter = $.tmp1;
                        safe($._parent).page = 3;
                        _root.challengeNumber = undefined;
                        _root.fadeScreen(150);
                        if (gone($)) return;
                        _root.debugText = $.unlockedCharacters + " " + $.chosenCharacter;
                    }
                }
            };
            /**
             * One frame of the choice of the character: R picks at random, the wheel turns to the chosen one, its name and stats are
             * shown, and the figures are placed on an ellipse, larger in front, locked ones as shadows. Collects the unlocked characters
             * for the random choice.
             */
            $.onEnterFrame = function onEnterFrame() {
                if (Key.isDown(82)) {
                    if ($.randomKeyReleased) {
                        $.pickRandomCharacter();
                        if (gone($)) return;
                        $.randomKeyReleased = false;
                    }
                } else {
                    $.randomKeyReleased = true;
                }
                if (!_root.unlocks?.[Unlock.BlueBaby]) {
                    $.characterCount = 6;
                } else {
                    $.characterCount = 7;
                }
                if ($.characterCount == 6) {
                    while ($.chosenCharacter > 5) {
                        $.chosenCharacter -= 6;
                    }
                    while ($.chosenCharacter < 0) {
                        $.chosenCharacter += 6;
                    }
                } else {
                    while ($.chosenCharacter > 6) {
                        $.chosenCharacter -= 7;
                    }
                    while ($.chosenCharacter < 0) {
                        $.chosenCharacter += 7;
                    }
                }
                $.tmp2 = 360 / $.characterCount;
                _root.character = $.chosenCharacter;
                if ($.chosenCharacter == Character.Eve) {
                    if ($.characterCount == 6) {
                        _root.character = Character.Samson;
                    } else {
                        _root.character = Character.BlueBaby;
                    }
                } else if ($.chosenCharacter == Character.BlueBaby) {
                    _root.character = Character.Eve;
                }
                for ($.vectorX = $.angle + $.turnSpeed * 3 - $.chosenCharacter * $.tmp2; !($.vectorX < 180); $.vectorX -= 360) {
                }
                while (!($.vectorX < 180)) {
                    $.vectorX -= 360;
                }
                while ($.angle < 180) {
                    $.angle += 360;
                }
                $.turnSpeed -= $.vectorX * 0.1;
                $.turnSpeed *= 0.8;
                $.angle += $.turnSpeed;
                $.characterInfo?.gotoAndStop?.($.chosenCharacter + 1);
                $.tmp1 = !!(_root.unlocks?.[$.chosenCharacter] && $.chosenCharacter != Character.BlueBaby || $.chosenCharacter == Character.BlueBaby && _root.unlocks?.[Unlock.Eve]);
                if (_root.character == Character.Samson) {
                    $.characterInfo?.gotoAndStop?.(7);
                    $.tmp1 = _root.unlocks?.[Unlock.Samson];
                }
                if ($.tmp1) {
                    $.characterInfo?.sprite?.gotoAndStop?.(1);
                } else {
                    $.characterInfo?.sprite?.gotoAndStop?.(2);
                }
                $.unlockedCharacters = [0];
                for ($.index = 0; $.index < $.characterCount; $.index++) {
                    $.current = this["i" + $.index as `i${number}`];
                    if ($.index == 5) {
                        if ($.characterCount == 6) {
                            $.current = $.i6;
                        } else {
                            $.current = $.i4;
                        }
                    } else if ($.index == 4) {
                        $.current = $.i5;
                    }
                    if ($.characterCount == 6) {
                        $.tmp1 = [0, 3, 2, 1, 4, 5];
                        $.n = -$.tmp1?.[$.index];
                    } else {
                        $.n = $.index;
                        $.tmp1 = [0, 3, 2, 1, 4, 5, 6];
                        $.n = -$.tmp1?.[$.index];
                    }
                    $.tmp1 = ($.angle + $.n * $.tmp2) / 180 * 3.141592653589793;
                    safe($.current)._x = -Math.sin($.tmp1) * 100 + 100;
                    $.tmp1 = Math.cos($.tmp1) * 25 + 65;
                    safe($.current)._y = $.tmp1;
                    safe($.current)._alpha = safe($.current)._xscale = safe($.current)._yscale = $.tmp1;
                    safe($.current)._alpha += 20;
                    $.current?.swapDepths?.(Math.round($.current?._y) * 10 + $.index);
                    if ($.characterCount == 6) {
                        $.tmp1 = [0, 3, 2, 1, 54, 88];
                    } else {
                        $.tmp1 = [0, 3, 2, 1, 54, 41, 88];
                    }
                    if (_root.unlocks?.[$.tmp1?.[$.index]]) {
                        $.current?.gotoAndStop?.(1);
                        $.unlockedCharacters?.push?.(-$.n);
                    } else {
                        $.current?.gotoAndStop?.(2);
                    }
                }
            };
            $.angle = 360;
            $.turnSpeed = $.chosenCharacter = Character.Isaac;
        },
    },
    /** List of the endings, longer with each win */
    7232: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** 'Delete save?' next to the collection, 2 asks again */
    7262: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** All pages of the main menu with its script */
    7272: {
        1($: Page) {
            /** Shows a number with the digits n0..n9 of a clip, frame 1 is zero, frame 11 is empty. */
            $.showNumber = function showNumber(clip: Page, number: any): void {
                number += "";
                number = number?.split?.("");
                for ($.index = 0; $.index < 10; $.index++) {
                    $.linked = clip?.["n" + $.index as `n${number}`];
                    $.tmp6 = number?.[$.index] * 1 + 1;
                    if (!($.tmp6 > 0)) {
                        $.tmp6 = 11;
                    }
                    $.linked?.gotoAndStop?.($.tmp6);
                }
            };
            /** Left or right on the title page: the credits (0) or the choice of the character (3). */
            $.chooseSidePage = function chooseSidePage(): void {
                if ($.vectorX < 0) {
                    $.page = 0;
                }
                if ($.vectorX > 0) {
                    $.page = 3;
                }
            };
            /** Up or down on the title page: the statistics (1) or the collection (2). */
            $.chooseVerticalPage = function chooseVerticalPage(): void {
                if ($.vectorY < 0) {
                    $.page = 1;
                }
                if ($.vectorY > 0) {
                    $.page = 2;
                }
            };
            /** Opens or closes the viewer of the found secrets on the page of the statistics. */
            $.toggleSecrets = function toggleSecrets(): void {
                $.showsSecrets = !$.showsSecrets;
            };
            /** Shows the 200 items of the collection, 201 is an item that was not found yet, and adds the found ones to the two counters. */
            $.showCollection = function showCollection(): void {
                for ($.index = 0; $.index < 200; $.index++) {
                    $.current = $.subtype?.["i" + $.index as `i${number}`];
                    if (_root.collectedItems?.[$.index + 1]) {
                        if ($.index < 132) {
                            _root.basicItemsFound++;
                        }
                        _root.itemsFound++;
                        $.current?.gotoAndStop?.($.index + 1);
                    } else {
                        $.current?.gotoAndStop?.(201);
                    }
                }
            };
            /**
             * One frame of the main menu: arrow keys, Space, Escape, O and C choose the page, the menu slides to it, the item under the
             * mouse is named, the secret viewer is moved in. In its second frame it fills the statistics and checks the unlocks for a
             * full collection (53, 90, 105).
             */
            $.onEnterFrame = function onEnterFrame() {
                if (_root.hoveredItem > 0 && _root.hoveredItem < 200) {
                    $.shellPrize?.gotoAndStop?.(_root.hoveredItem);
                    $.hoveredItemName = _root.itemNames?.[_root.hoveredItem];
                } else {
                    $.hoveredItemName = " ";
                    $.shellPrize?.gotoAndStop?.(199);
                }
                $.vectorX = $.vectorY = 0;
                if (Key.isDown(39)) {
                    $.vectorX++;
                }
                if (Key.isDown(37)) {
                    $.vectorX--;
                }
                if (Key.isDown(38)) {
                    $.vectorY--;
                }
                if (Key.isDown(40)) {
                    $.vectorY++;
                }
                if (Key.isDown(79)) {
                    $.page = 5;
                }
                if (Key.isDown(67)) {
                    $.page = 7;
                }
                $.fire--;
                $.escapePressed = Key.isDown(27);
                if ($.page != 1 || _root.secretViewer?.closeRequested || _root.foundSecrets?.length < 1) {
                    safe(_root.secretViewer).closeRequested = false;
                    $.showsSecrets = false;
                }
                _root.secretViewer?.sprite?.gotoAndStop?.(_root.foundSecrets?.[$.secretIndex]);
                if (!$.showsSecrets && _root.secretViewer?._currentframe != 1 && _root.secretViewer?._currentframe < 65) {
                    _root.secretViewer?.gotoAndPlay?.("goplay");
                }
                if ($.showsSecrets && _root.secretViewer?._currentframe == 1) {
                    _root.secretViewer?.gotoAndPlay?.(4);
                }
                if ($.showsSecrets) {
                    $.tmp1 = _root.foundSecrets?.length;
                    while ($.secretIndex > $.tmp1 - 1) {
                        $.secretIndex -= $.tmp1;
                    }
                    while ($.secretIndex < 0) {
                        $.secretIndex += $.tmp1;
                    }
                } else if (_root.secretViewer?._currentframe == 1) {
                    $.secretIndex = 0;
                }
                if ($.page != 5 && $.page != 7) {
                    _root.pauseMenu?.gotoAndStop?.(1);
                }
                if ($.fire < 0) {
                    $.tmp1 = $.page;
                    switch ($.page) {
                        case 7:
                            _root.pauseMenu?.gotoAndStop?.(9);
                            break;
                        case 5:
                            if (_root.pauseMenu?._currentframe != 8) {
                                _root.pauseMenu?.gotoAndStop?.(5);
                            }
                            break;
                        default:
                            $.chooseVerticalPage();
                            $.chooseSidePage();
                            break;
                        case 4:
                            break;
                        case 0:
                            if ($.vectorX > 0) {
                                $.page = -1;
                            }
                            $.chooseVerticalPage();
                            break;
                        case 3:
                            if ($.vectorY < 0) {
                                $.page = -1;
                            }
                            if (!$.characterPage?.isFinished) {
                                safe($.characterPage).chosenCharacter += $.vectorX;
                                if ($.vectorX == 1) {
                                    _root.playSound("character_select_right.wav");
                                } else if ($.vectorX == -1) {
                                    _root.playSound("character_select_left.wav");
                                }
                            }
                            if ($.vectorX != 0) {
                                $.fire = 8;
                            }
                            break;
                        case 1:
                            if ($.showsSecrets) {
                                if ($.vectorX < 0) {
                                    $.secretIndex--;
                                    _root.playSound("character_select_left.wav");
                                    $.fire = 6;
                                } else if ($.vectorX > 0) {
                                    $.secretIndex++;
                                    _root.playSound("character_select_right.wav");
                                    $.fire = 6;
                                }
                            } else {
                                $.chooseSidePage();
                            }
                            if ($.vectorY > 0) {
                                $.page = -1;
                            }
                            break;
                        case 2:
                            if ($.vectorY < 0) {
                                $.page = -1;
                            }
                            $.chooseSidePage();
                    }
                    if ($.escapePressed) {
                        if ($._parent?.exitPrompt?._currentframe != 1 && $.page != 5) {
                            $._parent?.exitPrompt?.prevFrame?.();
                            $.fire = 30;
                        } else if ($.page > -1) {
                            $.fire = 30;
                            $.page = -1;
                        } else {
                            $._parent?.exitPrompt?.nextFrame?.();
                            $.fire = 30;
                        }
                    }
                    if (!eq($.tmp1, $.page)) {
                        $.fire = 18;
                    }
                }
                if ($.vectorX == 0 && $.vectorY == 0 && !$.escapePressed) {
                    $.fire = 0;
                }
                switch ($.page) {
                    case 7:
                    case 5:
                    default:
                        $.positionX = $.positionY = 0;
                        break;
                    case 0:
                        $.positionX = 400;
                        $.positionY = 200;
                        break;
                    case 1:
                        $.positionX = -545;
                        $.positionY = 270;
                        break;
                    case 2:
                        $.positionX = 50;
                        $.positionY = -500;
                        break;
                    case 3:
                    case 4:
                        $.positionX = -450;
                        $.positionY = -230;
                }
                $.tmp1 = $.positionX + $.aimX;
                $.tmp2 = $.positionY + $.aimY - 10;
                $._x = $._x * 0.8 + $.tmp1 * 0.2;
                $._y = $._y * 0.8 + $.tmp2 * 0.2;
                $.frame++;
                if ($.frame == 2) {
                    _root.basicItemsFound = 0;
                    _root.itemsFound = 0;
                    $.showCollection();
                    if (!(_root.basicItemsFound < 131)) {
                        safe(_root.unlocks)[Unlock.GoldenGod] = true;
                    }
                    $.tmp8 = $.tmp7 = 0;
                    for ($.index = 0; $.index < 99; $.index++) {
                        if (_root.unlocks?.[$.index + 1]) {
                            $.tmp7++;
                        }
                    }
                    for ($.index = 0; $.index < 120; $.index++) {
                        if (_root.unlocks?.[$.index + 1]) {
                            $.tmp8++;
                        }
                    }
                    if (!(_root.itemsFound < 197) && !($.tmp7 < 97)) {
                        safe(_root.unlocks)[Unlock.PlatinumGod] = true;
                    }
                    if (_root.unlocks?.[Unlock.PlatinumGod] && _root.unlocks?.[Unlock.EternalMom] && _root.unlocks?.[Unlock.EternalSatan] && _root.unlocks?.[Unlock.EternalIsaac] && _root.unlocks?.[Unlock.EternalHeart] && _root.unlocks?.[Unlock.EternalBlueBaby] && _root.unlocks?.[Unlock.EternalPersonalities] && _root.unlocks?.[Unlock.EternalAsIsaac] && _root.unlocks?.[Unlock.EternalAsJudas] && _root.unlocks?.[Unlock.EternalAsMagdalene] && _root.unlocks?.[Unlock.EternalAsCain] && _root.unlocks?.[Unlock.EternalAsEve] && _root.unlocks?.[Unlock.EternalAsSamson] && _root.unlocks?.[Unlock.EternalAsBlueBaby] && _root.unlocks?.[Unlock.EternalLife]) {
                        safe(_root.unlocks)[Unlock.EternalGod] = true;
                    }
                    $.tmp3 = _root.saveFile?.data?.deads;
                    $.tmp4 = _root.saveFile?.data?.wins;
                    $.tmp5 = Math.max(1, Math.min(11, $.tmp4 * 1 + 1));
                    if (_root.unlocks?.[Unlock.TheWomb]) {
                        $.tmp5++;
                    }
                    if (_root.unlocks?.[Unlock.MonsterManuel] || _root.unlocks?.[Unlock.ForgetMeNow] || _root.unlocks?.[Unlock.DemonBaby] || _root.unlocks?.[Unlock.BagOfBombs] || _root.unlocks?.[Unlock.GuardianAngel] || _root.unlocks?.[Unlock.MomsKnife]) {
                        $.statsPage?.endingsList?.ending11?.gotoAndStop?.(1);
                    } else {
                        $.statsPage?.endingsList?.ending11?.gotoAndStop?.(2);
                    }
                    if (_root.unlocks?.[Unlock.DadsKey]) {
                        $.statsPage?.endingsList?.ending13?.gotoAndStop?.(1);
                    } else {
                        $.statsPage?.endingsList?.ending13?.gotoAndStop?.(2);
                    }
                    if (_root.saveFile?.data?.icer > 0) {
                        $.statsPage?.endingsList?.ending12?.gotoAndStop?.(1);
                    } else {
                        $.statsPage?.endingsList?.ending12?.gotoAndStop?.(2);
                    }
                    $.statsPage?.endingsList?.gotoAndStop?.($.tmp5);
                    $.tmp5 = _root.itemsFound;
                    $.showNumber($.statsPage?.n1, $.tmp3);
                    $.showNumber($.statsPage?.n2, $.tmp4);
                    $.showNumber($.statsPage?.n3, $.tmp5);
                    $.showNumber($.statsPage?.n4, $.tmp8);
                }
            };
            $.positionX = $.positionY = 0;
            $.aimX = $._x;
            $.aimY = $._y;
            $.frame = 0;
            $.fire = 0;
            $.secretIndex = 0;
            _root.refreshOptions();
        },
    },
    /** Question before leaving the game: 1 hidden, 2 yes or no, 3 'press Alt+F4' */
    7280: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Main menu: the pages (menuPages) and the question to leave (exitPrompt) */
    7281: {
        1($: MovieClip) {
            $.stop();
        },
    },
    /** Window that shows the found secrets one by one */
    7287: {
        1($: Page) {
            $.stop();
            $.chargeState = true;
        },
        2($: MovieClip) {
            _root.playSound("Choir_unlock.wav", 100);
        },
        22($: MovieClip) {
            $.stop();
        },
    },
    /** Logos before the film */
    7317: {
        373($: MovieClip) {
            _root.nextFrame();
            if (gone($)) return;
        },
    },
    /** Film at the start of the game, then the menu */
    7563: {
        4364($: MovieClip) {
            _root.gotoAndStop("menu");
            if (gone($)) return;
        },
    },
    /** Epilogue after Mom, then the credits */
    7678: {
        1315($: MovieClip) {
            _root.gotoAndStop(20);
            if (gone($)) return;
        },
    },
    /** Ending 1, then the credits */
    7706: {
        290($: Page) {
            $.chargeState = true;
        },
        442($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 2, then the credits */
    7712: {
        263($: Page) {
            $.chargeState = true;
        },
        491($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 3, then the credits */
    7717: {
        291($: Page) {
            $.chargeState = true;
        },
        558($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 4, then the credits */
    7720: {
        289($: Page) {
            $.chargeState = true;
        },
        448($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 5, then the credits */
    7727: {
        292($: Page) {
            $.chargeState = true;
        },
        579($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 6, then the credits */
    7738: {
        267($: Page) {
            $.chargeState = true;
        },
        419($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 7, then the credits */
    7741: {
        300($: Page) {
            $.chargeState = true;
        },
        455($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 8, then the credits */
    7745: {
        294($: Page) {
            $.chargeState = true;
        },
        452($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 9, then the credits */
    7749: {
        232($: Page) {
            $.chargeState = true;
        },
        382($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 10, then the credits */
    7758: {
        277($: Page) {
            $.chargeState = true;
        },
        427($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 11, then the credits */
    7777: {
        627($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 12, then the credits */
    7790: {
        415($: MovieClip) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    /** Ending 13, then the menu */
    7808: {
        1047($: MovieClip) {
            _root.gotoAndStop("menu");
            if (gone($)) return;
        },
    },
};
