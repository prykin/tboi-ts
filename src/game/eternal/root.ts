// Main timeline.
// Converted from ActionScript 2 bytecode by tools/convert.ts.
import type {FrameScripts} from "../../flash/scripts";
import {ContextMenu, Key, SharedObject, Sound, _root, eq, flash, fscommand, getTimer, keys, mdm, random, removeMovieClip, safe} from "../../flash";
import {RoomCell, Unlock} from "../values";
import type {MovieClip} from "../../flash/movieclip";
import type {Page, Picture, Root, SoundClip, Thing} from "../types";
import {settings} from "../../settings";

export const root: FrameScripts = {
    1($: Root) {
        /** Closes the program: through the Windows shell (mdm), without it with fscommand quit. */
        $.quitGame = function quitGame(): void {
            if (!$.withoutShell) {
                mdm.Application.exit();
            } else {
                fscommand("quit", "");
            }
        };
        /**
         * Makes a value fit for the text save: true becomes 1, everything that is not greater than 0 becomes 0, other numbers stay.
         * Returns it.
         */
        $.toNumberFlag = function toNumberFlag(value: any): number {
            if (value == true) {
                value = 1;
            }
            if (!(value > 0)) {
                value = 0;
            }
            return value;
        };
        /**
         * Adds a comma and one field of the save to the text in tmp1. The elements of a list are joined with an apostrophe; false and
         * undefined become 0.
         */
        $.appendToSave = function appendToSave(value: any): void {
            if (value?.length > 0) {
                $.tmp1 += "," + $.toNumberFlag(value?.[0]);
                for ($.j = 1; $.j < value?.length; $.j++) {
                    $.tmp1 += "'" + $.toNumberFlag(value?.[$.j]);
                }
            } else {
                if (value == undefined || !value || value == "false") {
                    value = 0;
                }
                $.tmp1 += "," + value;
            }
        };
        /**
         * Returns the next field of the text save (tmp1 counts them) as a number, boolean or undefined, with asList as a list of
         * numbers.
         */
        $.readFromSave = function readFromSave(asList: boolean): any {
            $.tmp1++;
            let field: any = $.saveFields?.[$.tmp1];
            if (asList) {
                field = field?.split?.("'");
                for ($.j of keys(field)) {
                    safe(field)[$.j] *= 1;
                    if (!(field?.[$.j] > 0)) {
                        safe(field)[$.j] = 0;
                    }
                }
                return field;
            } else {
                if (field * 1 > 0) {
                    field *= 1;
                }
                if (field == "undefined") {
                    field = undefined;
                }
                if (field == "true") {
                    field = true;
                }
                if (field == "false") {
                    field = false;
                }
                if (field == "0") {
                    field = 0;
                }
                return field;
            }
        };
        /**
         * Puts the unlocks (as changed digits of the cipher) and the counters of the save into one line of text, textSave, for
         * serial.txt. The field frog is written twice, so both sides skip the first one.
         */
        $.encodeTextSave = function encodeTextSave(): void {
            $.unlockDigits = new Array(400);
            for ($.index = 0; $.index < 400; $.index++) {
                safe($.unlockDigits)[$.index] = $.cipherDigits?.[$.index];
            }
            for ($.index of keys($.unlocks)) {
                if ($.index > 0) {
                    if ($.unlocks?.[$.index]) {
                        $.tmp1 = $.index * 2 + 11;
                        safe($.unlockDigits)[$.tmp1] += $.index % 4 + 1;
                        if ($.unlockDigits?.[$.tmp1] > 9) {
                            safe($.unlockDigits)[$.tmp1] -= 9;
                        }
                    }
                }
            }
            $.tmp1 = "";
            for ($.index = 0; $.index < 400; $.index++) {
                $.tmp1 += $.unlockDigits?.[$.index];
            }
            $.appendToSave($.saveFile?.data?.frog);
            $.appendToSave($.saveFile?.data?.left);
            $.appendToSave($.saveFile?.data?.frog);
            $.appendToSave($.saveFile?.data?.wins);
            $.appendToSave($.saveFile?.data?.shits);
            $.appendToSave($.saveFile?.data?.pill);
            $.appendToSave($.saveFile?.data?.dde);
            $.appendToSave($.saveFile?.data?.gams);
            $.appendToSave($.saveFile?.data?.bomb);
            $.appendToSave($.saveFile?.data?.deads);
            $.appendToSave($.saveFile?.data?.rocks);
            $.appendToSave($.saveFile?.data?.cols);
            $.appendToSave($.saveFile?.data?.boss);
            $.appendToSave($.saveFile?.data?.lcomp);
            $.appendToSave($.saveFile?.data?.mwin);
            $.appendToSave($.saveFile?.data?.rox);
            $.appendToSave($.saveFile?.data?.icer);
            $.textSave = $.tmp1;
        };
        /**
         * Reads serial.txt next to the program. Counters are taken over only once and only by a young save (so.data.cocks marks that),
         * unlocks whose digits match are added each time. Does nothing without the Windows shell.
         */
        $.loadTextSave = function loadTextSave(): void {
            if (!$.withoutShell) {
                let appPath = mdm.Application.path;
                let text = mdm.FileSystem.loadFile(appPath + "serial.txt");
                $.saveFields = text?.split?.(",");
                $.tmp1 = 0;
                if (!$.saveFile?.data?.cocks) {
                    if ($.saveFile?.data?.deads > 5) {
                        safe($.saveFile?.data).cocks = true;
                    }
                    if ($.saveFields?.length > 10) {
                        safe($.saveFile?.data).cocks = true;
                        safe($.saveFile?.data).frog = $.readFromSave();
                        safe($.saveFile?.data).left = $.readFromSave();
                        safe($.saveFile?.data).frog = $.readFromSave();
                        safe($.saveFile?.data).wins = $.readFromSave();
                        safe($.saveFile?.data).shits = $.readFromSave();
                        safe($.saveFile?.data).pill = $.readFromSave();
                        safe($.saveFile?.data).dde = $.readFromSave();
                        safe($.saveFile?.data).gams = $.readFromSave();
                        safe($.saveFile?.data).bomb = $.readFromSave();
                        safe($.saveFile?.data).deads = $.readFromSave();
                        safe($.saveFile?.data).rocks = $.readFromSave();
                        safe($.saveFile?.data).cols = $.readFromSave(true);
                        safe($.saveFile?.data).boss = $.readFromSave(true);
                        safe($.saveFile?.data).lcomp = $.readFromSave(true);
                        safe($.saveFile?.data).mwin = $.readFromSave(true);
                        safe($.saveFile?.data).rox = $.readFromSave();
                        safe($.saveFile?.data).icer = $.readFromSave();
                    }
                }
                $.unlockDigits = $.saveFields?.[0]?.split?.("");
                for ($.index = 0; $.index < 400; $.index++) {
                    if (!$.unlocks?.[$.index]) {
                        $.tmp1 = $.index * 2 + 11;
                        $.tmp2 = $.cipherDigits?.[$.tmp1] * 1 + $.index % 4 * 1 + 1;
                        if ($.tmp2 > 9) {
                            $.tmp2 -= 9;
                        }
                        if (eq($.tmp2, $.unlockDigits?.[$.tmp1])) {
                            safe($.unlocks)[$.index] = safe($.announcedUnlocks)[$.index] = true;
                            _root.foundSecrets?.unshift?.($.index);
                        }
                    }
                }
            }
        };
        /**
         * Plays a sound of the library, each name at most once in a frame and only if the sound is on, unless always is set. Music
         * becomes the next music (nextMusic) and lets the current one fade out; the boss intro is replaced by the music of Mom, Mom's
         * Heart and Satan. Returns the clip that owns the sound, or undefined.
         */
        $.playSound = function playSound(soundName: string, volume: number, always: boolean): SoundClip | undefined {
            $.lastSoundName = soundName;
            if (_root.soundsThisFrame?.[soundName] == undefined || always) {
                safe(_root.soundsThisFrame)[soundName] = true;
                if (!$.saveFile?.data?.soff || always) {
                    $.isLibrarySound = !(soundName?.indexOf?.(".mp3") > 0);
                    if (soundName?.indexOf?.(".mp") > 0 && $.isLibrarySound) {
                        soundName += "3";
                    }
                    $.isLibrarySound = true;
                    if (volume == undefined) {
                        volume = 100;
                    }
                    volume *= _root.soundVolume;
                    $.aux0 = _root.playingSounds?.length;
                    $.tmp2 = $.tmp1 = false;
                    if (eq(_root.bossRoom, _root.currentRoom) || eq(_root.firstBossRoom, _root.currentRoom)) {
                        if (soundName == "bossintro.mp3" && _root.floorNumber == 6) {
                            $.tmp1 = true;
                            soundName = "m10-0.mp3";
                            _root.bossMusic = true;
                        } else if (soundName == "bossintro.mp3" && _root.floorNumber == 8) {
                            $.tmp1 = true;
                            soundName = "m8-0.mp3";
                            _root.bossMusic = true;
                        } else if (soundName == "bossintro.mp3" && _root.floorNumber == 9 && !_root.altFloorOffset) {
                            $.tmp1 = true;
                            soundName = "m20-0.mp3";
                            _root.bossMusic = true;
                        }
                    }
                    _root.soundCounter++;
                    safe(_root.playingSounds)[$.aux0] = _root.attachMovie("soundz", "sz" + _root.soundCounter, _root.soundCounter + 2000000000);
                    safe(_root.playingSounds?.[$.aux0]).soundName = soundName;
                    safe(_root.playingSounds?.[$.aux0]).sound = new Sound(_root.playingSounds?.[$.aux0]);
                    if ($.isLibrarySound) {
                        _root.playingSounds?.[$.aux0]?.sound?.attachSound?.(soundName);
                    } else {
                        _root.playingSounds?.[$.aux0]?.sound?.loadSound?.(soundName, false);
                    }
                    for ($.j = 0; $.j < 40; $.j++) {
                        if (eq(soundName, "m" + $.j + "-1.mp3")) {
                            $.tmp1 = true;
                            $.tmp2 = true;
                            if ($.j == 19) {
                                volume = 0;
                            }
                        }
                        if (eq(soundName, "m" + $.j + "-0.mp3")) {
                            $.tmp1 = true;
                        }
                    }
                    if ($.tmp1 || soundName == "bossintro.mp3" || soundName == "isaacbosswin.mp3" || soundName == "ambushwin.mp3" || soundName == "levelbumper.mp3" || soundName == "m1-2.mp3" || eq(soundName, $.bossMusicName) || soundName == "m-b0.mp3" || soundName == "m-b1.mp3" || soundName == "isaactitleloop.mp3" || soundName == "credits1-0.mp3" || soundName == "credits1-1.mp3") {
                        if (soundName == "bossintro.mp3") {
                            _root.bossMusic = true;
                        }
                        if (_root.music != undefined) {
                            _root.musicFadesOut = true;
                        }
                        if (soundName == "isaacbosswin.mp3" || soundName == "ambushwin.mp3") {
                            safe(_root.playingSounds?.[$.aux0]).isWinJingle = true;
                        }
                        if (_root.nextMusic == undefined) {
                            if ($.tmp2 || soundName == "m-b1.mp3" || soundName == "isaactitleloop.mp3") {
                                safe(_root.playingSounds?.[$.aux0]).loopsMusic = true;
                                _root.playingSounds?.[$.aux0]?.sound?.start?.($.musicLoopStart, 0);
                            } else {
                                _root.playingSounds?.[$.aux0]?.sound?.start?.(0, 0);
                            }
                            _root.nextMusic = _root.playingSounds?.[$.aux0];
                            volume = $.musicVolume;
                        }
                    } else {
                        if (soundName?.indexOf?.("loop") > 0) {
                            _root.playingSounds?.[$.aux0]?.sound?.start?.(0, 999999);
                            safe(_root.playingSounds?.[$.aux0]).loopsForever = true;
                        } else {
                            _root.playingSounds?.[$.aux0]?.sound?.start?.(0, 0);
                        }
                        if (soundName?.indexOf?.("Lightning_Zap") > 0) {
                            safe($.lightningSound).isFadingOut = true;
                            $.lightningSound = _root.playingSounds?.[$.aux0];
                        }
                    }
                    _root.playingSounds?.[$.aux0]?.sound?.setVolume?.(volume);
                    return _root.playingSounds?.[$.aux0];
                }
            }
        };
        /** Opens the SharedObject 'so', fills in what is missing and takes over options, unlocks and found items to the main timeline. */
        $.loadSave = function loadSave(): void {
            $.saveFile = SharedObject.getLocal("so", "/");
            if ($.saveFile?.data?.qqal == undefined) {
                $.setQuality("MEDIUM");
            } else {
                $.setQuality($.saveFile?.data?.qqal);
            }
            _root.musicOff = $.saveFile?.data?.moff;
            _root.isHardMode = $.saveFile?.data?.hard;
            if ($.saveFile?.data?.wins == undefined) {
                safe($.saveFile?.data).wins = 0;
            }
            if ($.saveFile?.data?.rox == undefined) {
                safe($.saveFile?.data).rox = 0;
            }
            if (!($.saveFile?.data?.icer > 0)) {
                safe($.saveFile?.data).icer = 0;
            }
            if ($.saveFile?.data?.shits == undefined) {
                safe($.saveFile?.data).shits = 0;
            }
            if ($.saveFile?.data?.pill == undefined) {
                safe($.saveFile?.data).pill = 0;
            }
            if ($.saveFile?.data?.dde == undefined) {
                safe($.saveFile?.data).dde = 0;
            }
            if ($.saveFile?.data?.gams == undefined) {
                safe($.saveFile?.data).gams = 0;
            }
            if ($.saveFile?.data?.bomb == undefined) {
                safe($.saveFile?.data).bomb = 0;
            }
            if ($.saveFile?.data?.deads == undefined) {
                safe($.saveFile?.data).deads = 0;
            }
            if (!($.saveFile?.data?.rocks > 0)) {
                safe($.saveFile?.data).rocks = 0;
            }
            if ($.saveFile?.data?.cols == undefined) {
                safe($.saveFile?.data).cols = [];
            }
            if ($.saveFile?.data?.lock == undefined) {
                safe($.saveFile?.data).lock = [];
            }
            if ($.saveFile?.data?.lockor == undefined) {
                safe($.saveFile?.data).lockor = [];
            }
            if ($.saveFile?.data?.ulock == undefined) {
                safe($.saveFile?.data).ulock = [];
            }
            if ($.saveFile?.data?.boss == undefined) {
                safe($.saveFile?.data).boss = [];
            }
            if ($.saveFile?.data?.lcomp == undefined) {
                safe($.saveFile?.data).lcomp = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            }
            if ($.saveFile?.data?.mwin == undefined) {
                safe($.saveFile?.data).mwin = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            }
            _root.defeatedMiniBosses = $.saveFile?.data?.mwin;
            $.tmp1 = [];
            for ($.index = 0; $.index < 200; $.index++) {
                safe($.tmp1)[$.index] = $.saveFile?.data?.lock?.[$.index];
            }
            safe($.saveFile?.data).lock = [];
            for ($.index = 0; $.index < 200; $.index++) {
                safe($.saveFile?.data?.lock)[$.index] = $.tmp1?.[$.index];
            }
            _root.unlocks = $.saveFile?.data?.lock;
            _root.foundSecrets = $.saveFile?.data?.lockor;
            _root.announcedUnlocks = $.saveFile?.data?.ulock;
            _root.resolution = $.saveFile?.data?.res;
            if ($.saveFile?.data?.wind == undefined) {
                _root.windowSize = true;
            } else {
                _root.windowSize = $.saveFile?.data?.wind;
            }
            $.loadTextSave();
            $.encodeTextSave();
            if ($.saveFile?.data?.cols == undefined) {
                safe($.saveFile?.data).cols = [];
            }
            if ($.saveFile?.data?.lock == undefined) {
                safe($.saveFile?.data).lock = [];
            }
            if ($.saveFile?.data?.lockor == undefined) {
                safe($.saveFile?.data).lockor = [];
            }
            if ($.saveFile?.data?.ulock == undefined) {
                safe($.saveFile?.data).ulock = [];
            }
            if ($.saveFile?.data?.boss == undefined) {
                safe($.saveFile?.data).boss = [];
            }
            if ($.saveFile?.data?.lcomp == undefined) {
                safe($.saveFile?.data).lcomp = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            }
            if ($.saveFile?.data?.mwin == undefined) {
                safe($.saveFile?.data).mwin = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            }
            _root.collectedItems = $.saveFile?.data?.cols;
            _root.killedBosses = $.saveFile?.data?.boss;
            _root.chapterClearCount = $.saveFile?.data?.lcomp;
        };
        /**
         * Every frame: opens the window for the lowest unlock that has not been announced yet, at most one in 90 frames, and reports its
         * achievement. Then gives the unlocks that follow from the number of wins (2 to 10) and from other unlocks (1..3 also open
         * 15..17, 54 opens 56 and 57).
         */
        $.checkUnlocks = function checkUnlocks(): void {
            $.unlockDelay--;
            if ($.unlockDelay < 0) {
                safe(_root.unlockWindow).chargeState = false;
                $.tmp1 = 0;
                $.tmp3 = 1000;
                for ($.j of keys(_root.unlocks)) {
                    if (_root.unlocks?.[$.j] && !_root.announcedUnlocks?.[$.j]) {
                        $.tmp4 = $.j;
                        if ($.tmp4 < $.tmp3) {
                            $.tmp3 = $.tmp4;
                            $.tmp1 = $.j;
                        }
                    }
                }
                if ($.tmp1 == 0) {
                } else {
                    safe(_root.unlockWindow).isUnlockShown = true;
                    _root.unlockWindow?.gotoAndPlay?.(4);
                    safe(_root.announcedUnlocks)[$.tmp1] = true;
                    _root.foundSecrets?.unshift?.($.tmp1);
                    _root.shownUnlock = $.tmp3;
                    _root.unlockWindow?.gotoAndPlay?.(2);
                    _root.playSound("Choir_unlock.wav", 100);
                    $.unlockDelay = 90;
                    if ($.achievementNames?.[$.tmp1] != 0) {
                        $.reportAchievements($.achievementNames?.[$.tmp1]);
                    }
                }
            }
            if (_root._currentframe > 2) {
                _root.winCount = $.saveFile?.data?.wins;
                if (!(_root.winCount < 2)) {
                    safe(_root.unlocks)[Unlock.Noose] = true;
                }
                if (!(_root.winCount < 3)) {
                    safe(_root.unlocks)[Unlock.Nail] = true;
                }
                if (!(_root.winCount < 4)) {
                    safe(_root.unlocks)[Unlock.Quarter] = true;
                }
                if (!(_root.winCount < 5)) {
                    safe(_root.unlocks)[Unlock.FetusInAJar] = true;
                }
                if (!(_root.winCount < 6)) {
                    safe(_root.unlocks)[Unlock.EverythingIsTerrible] = true;
                }
                if (!(_root.winCount < 7)) {
                    safe(_root.unlocks)[Unlock.Wafer] = true;
                }
                if (!(_root.winCount < 8)) {
                    safe(_root.unlocks)[Unlock.MoneyIsPower] = true;
                }
                if (!(_root.winCount < 9)) {
                    safe(_root.unlocks)[Unlock.ItLives] = true;
                }
                if (!(_root.winCount < 10)) {
                    safe(_root.unlocks)[Unlock.Poop] = true;
                    safe(_root.unlocks)[Unlock.BlueBaby] = true;
                }
                for ($.j = 0; $.j < 3; $.j++) {
                    safe(_root.unlocks)[$.j + 15] = _root.unlocks?.[$.j + 1];
                }
                if (_root.unlocks?.[Unlock.Eve]) {
                    safe(_root.unlocks)[Unlock.DeadBird] = true;
                    safe(_root.unlocks)[Unlock.Curse] = true;
                }
            }
        };
        /**
         * Every frame: allows each sound again, handles the M key, chooses the music for the screen or room, fades the old music out and
         * the new one in, loops sounds and removes the finished ones. The branch for the music m25 can never run.
         */
        $.updateSound = function updateSound(): void {
            _root.soundsThisFrame = [];
            if (Key.isDown(77)) {
                if ($.muteKeyReleased) {
                    $.muteKeyReleased = false;
                    _root.musicOff = !_root.musicOff;
                }
            } else {
                $.muteKeyReleased = true;
            }
            if (_root.music == undefined) {
                _root.music = _root.nextMusic;
                _root.nextMusic = undefined;
            }
            safe($.saveFile?.data).moff = _root.musicOff;
            if (_root.music?.soundName == "bossintro.mp3" && _root.music?.sound?.position! > 4000) {
                $.musicFadesOut = true;
            }
            if (_root.room?.flyCount > 0) {
                if (_root.flyBuzz == undefined) {
                    _root.flyBuzz = _root.playSound("insect_swarm_loop.wav", 100);
                }
                _root.flyBuzz?.sound?.setVolume?.(Math.min(150, _root.room?.flyCount * 30 + 30));
            } else {
                safe(_root.flyBuzz).isFadingOut = true;
                _root.flyBuzz = undefined;
            }
            if (_root.deathMusic && (_root.room?.player?.hp > 0 || _root._currentframe != 2)) {
                _root.deathMusic = false;
                _root.musicFadesOut = true;
            }
            if (_root.ambushMusicPlays && !_root.fightMusic) {
                _root.ambushMusicPlays = false;
                _root.musicFadesOut = true;
            }
            if ($._currentframe == 2 && _root.music?.soundName == "m1-2.mp3") {
                _root.musicFadesOut = false;
            }
            if (_root.musicOff || _root.musicFadesOut) {
                $.tmp1 = _root.music?.sound?.getVolume?.();
                if ($.tmp1 > 5) {
                    _root.music?.sound?.setVolume?.($.tmp1 - 5);
                } else {
                    safe(_root.music).isFinished = true;
                    _root.music = undefined;
                    _root.musicFadesOut = false;
                    if ($.skipMusicIntro || $.musicIntro == 2) {
                        $.skipMusicIntro = false;
                    } else {
                        $.musicIntro = true;
                    }
                }
            } else if ($._currentframe != 1 && !(_root._currentframe > 5) || $._currentframe == 20 || $._currentframe == 21 || $._currentframe == 24 || $._currentframe == 41) {
                $.tmp10 = _root._currentframe == 2 && eq(_root.currentRoom, _root.libraryRoom) || _root._currentframe == 24;
                $.tmp9 = _root._currentframe == 2 && eq(_root.currentRoom, _root.superSecretRoom);
                $.tmp5 = _root._currentframe == 2 && eq(_root.currentRoom, _root.arcadeRoom);
                $.tmp6 = _root._currentframe == 2 && eq(_root.currentRoom, _root.shopRoom) && !eq(_root.currentRoom, _root.miniBossRoom);
                $.tmp7 = _root._currentframe == 2 && _root.currentRoom == RoomCell.DevilOrAngel && !eq(_root.krampusFloor, _root.floorNumber);
                $.tmp11 = _root._currentframe == 2 && _root.currentRoom == RoomCell.DevilOrAngel && _root.hasAngelRoom;
                $.tmp8 = _root._currentframe == 2 && eq(_root.currentRoom, _root.secretRoom) && !eq(_root.currentRoom, _root.miniBossRoom);
                if (_root.music == undefined && _root.nextMusic == undefined) {
                    $.menubeen--;
                    if ($.tmp10) {
                        if ($.musicIntro) {
                            $.playSound("m30-0.mp3");
                            $.musicIntro = false;
                        } else {
                            $.playSound("m30-1.mp3");
                        }
                    } else if ($.tmp9) {
                        if ($.musicIntro) {
                            $.playSound("m28-0.mp3");
                            $.musicIntro = false;
                        } else {
                            $.playSound("m28-1.mp3");
                        }
                    // BUG OF THE ORIGINAL: `tmp9`, the super secret room, a second time instead of `tmp11`. That is the angel room: the
                    // function finds out whether it is one, but never uses the answer. Effect: The angel room has the music of the devil
                    // room, `m14`, instead of `m25`.
                    } else if (settings.fixBugs ? $.tmp11 : $.tmp9) {
                        if ($.musicIntro) {
                            $.playSound("m25-0.mp3");
                            $.musicIntro = false;
                        } else {
                            $.playSound("m25-1.mp3");
                        }
                    } else if ($.tmp8) {
                        if ($.musicIntro) {
                            $.playSound("m15-0.mp3");
                            $.musicIntro = false;
                        } else {
                            $.playSound("m15-1.mp3");
                        }
                    } else if ($.tmp7) {
                        if ($.musicIntro) {
                            $.playSound("m14-0.mp3");
                            $.musicIntro = false;
                        } else {
                            $.playSound("m14-1.mp3");
                        }
                    } else if ($.tmp6) {
                        if ($.musicIntro) {
                            $.playSound("m13-0.mp3");
                            $.musicIntro = false;
                        } else {
                            $.playSound("m13-1.mp3");
                        }
                    } else if ($.tmp5) {
                        if ($.musicIntro) {
                            $.playSound("m12-0.mp3");
                            $.musicIntro = false;
                        } else {
                            $.playSound("m12-1.mp3");
                        }
                    } else if (_root._currentframe == 20 || _root._currentframe == 21) {
                        if ($.saveFile?.data?.wins > 9) {
                            if ($.musicIntro) {
                                $.playSound("m11-0.mp3");
                                $.musicIntro = false;
                            } else {
                                $.playSound("m11-1.mp3");
                            }
                        } else if ($.musicIntro) {
                            $.playSound("credits1-0.mp3");
                            $.musicIntro = false;
                        } else {
                            $.playSound("credits1-1.mp3");
                        }
                    } else if (_root._currentframe == 5) {
                        $.playSound("isaactitleloop.mp3");
                    } else if (_root.bossMusic && !_root.deathMusic) {
                        if (_root.room?.lastEnemyCount > 0.9 || _root._currentframe == 4) {
                            $.tmp1 = eq(_root.currentRoom, _root.bossRoom) || eq(_root.firstBossRoom, _root.currentRoom);
                            if (_root.floorNumber == 11 || _root.floorNumber == 9 && _root.altFloorOffset) {
                                if (_root.musicIntro) {
                                    $.playSound("m29-0.mp3");
                                    _root.musicIntro = false;
                                } else {
                                    $.playSound("m29-1.mp3");
                                }
                            } else if (_root.floorNumber == 6 && $.tmp1) {
                                $.playSound("m10-1.mp3");
                            } else if (_root.floorNumber == 8 && $.tmp1) {
                                $.playSound("m8-1.mp3");
                            } else if (_root.floorNumber == 9 && $.tmp1 && !_root.altFloorOffset) {
                                $.playSound("m20-1.mp3");
                            } else if (_root.altFloorOffset) {
                                if (_root.musicIntro) {
                                    $.playSound("m26-0.mp3");
                                    _root.musicIntro = false;
                                } else {
                                    $.playSound("m26-1.mp3");
                                }
                            } else if (_root.musicIntro) {
                                $.playSound("m-b0.mp3");
                                _root.musicIntro = false;
                            } else {
                                $.playSound("m-b1.mp3");
                            }
                            $.bossMusicName = $.lastSoundName;
                        } else if ($._currentframe == 24) {
                            if (_root.musicIntro) {
                                $.playSound("m30-0.mp3");
                                $.musicIntro = false;
                            } else {
                                $.playSound("m30-1.mp3");
                            }
                        } else if (_root.musicIntro == 2) {
                            $.playSound("m9-1.mp3");
                        } else if (_root.musicIntro) {
                            if (_root.room?.roomFrame > 50) {
                                if (eq(_root.currentRoom, _root.bossRoom) || eq(_root.firstBossRoom, _root.currentRoom)) {
                                    $.playSound("isaacbosswin.mp3", 35);
                                } else {
                                    $.playSound("ambushwin.mp3", 85);
                                }
                            }
                            _root.musicIntro = 2;
                        } else {
                            $.playSound("m9-1.mp3");
                        }
                    } else {
                        $.tmp1 = Math.min(Math.round(_root.floorNumber / 2), 4);
                        if (!($.tmp1 > 0)) {
                            $.tmp1 = 1;
                        }
                        if (_root.altFloorOffset && $.tmp1 != 4) {
                            $.tmp1 += 20;
                        }
                        if (_root.floorNumber == 9) {
                            if (_root.altFloorOffset) {
                                $.tmp1 = 25;
                            } else {
                                $.tmp1 = 19;
                            }
                        }
                        if (_root.deathMusic) {
                            _root.bossMusic = false;
                            $.tmp1 = 7;
                        } else if (_root.fightMusic) {
                            $.tmp1 = 6;
                            if (eq(_root.currentRoom, _root.challengeRoom) && _root.challengeRoomType || (eq(_root.currentRoom, _root.shopRoom) || eq(_root.currentRoom, _root.miniBossRoom)) && _root.hasSuperMiniBosses) {
                                $.tmp1 = 27;
                            }
                            // BUG OF THE ORIGINAL: `ambushMusicPlays` is the mark by which the music of a fight ends as soon as Isaac is in
                            // another room. The challenge room does not get it, as if nobody could leave it during the fight. Effect:
                            // Whoever teleports out of the challenge room or comes back to life in another room hears the music of the
                            // fight there until its track is over, almost a minute at worst.
                            if (settings.fixBugs) {
                                _root.ambushMusicPlays = true;
                            } else {
                                if (!eq(_root.currentRoom, $.challengeRoom)) {
                                    _root.ambushMusicPlays = true;
                                }
                            }
                        }
                        if (_root.floorNumber == 11) {
                            if ($.musicIntro) {
                                $.playSound("m-b0.mp3");
                                $.musicIntro = false;
                            } else {
                                $.playSound("m-b1.mp3");
                            }
                            _root.bossMusic = false;
                        } else if ($.musicIntro) {
                            $.playSound("m" + $.tmp1 + "-0.mp3");
                            $.musicIntro = false;
                        } else {
                            $.playSound("m" + $.tmp1 + "-1.mp3");
                        }
                    }
                } else if (_root.jingle == undefined && _root.music?.sound?.getVolume?.() < $.musicVolume) {
                    if (!_root.music?.waitTimer) {
                        const arg1 = $.musicVolume;
                        $.tmp11 = Math.min(_root.music?.sound?.getVolume?.() + 1, arg1);
                        _root.music?.sound?.setVolume?.($.tmp11);
                    }
                }
                if (_root.music?.soundName != undefined && !$.isStartingGame) {
                    if (_root.bossMusic) {
                        if (!eq(_root.currentRoom, _root.bossRoom) && !eq(_root.firstBossRoom, _root.currentRoom) && !eq(_root.currentRoom, _root.arcadeRoom) && (_root.currentRoom != RoomCell.DevilOrAngel || !eq(_root.krampusFloor, _root.floorNumber)) && !eq(_root.currentRoom, _root.miniBossRoom) && !eq(_root.currentRoom, _root.challengeRoom) && _root._currentframe != 4) {
                            _root.bossMusic = false;
                            $.musicFadesOut = true;
                        }
                        if (_root.room?.lastEnemyCount == 0 && _root.music?.soundName != "m9-0.mp3" && _root.music?.soundName != "m9-1.mp3" && _root.room?.roomFrame > 20 && _root.bossMusic != 2) {
                            _root.bossMusic = 2;
                            $.musicFadesOut = true;
                        }
                    }
                    if ($._currentframe != 5 && _root.music?.soundName == "isaactitleloop.mp3") {
                        _root.musicFadesOut = true;
                    }
                    if ($._currentframe == 5 && _root.music?.soundName != "isaactitleloop.mp3") {
                        _root.musicFadesOut = true;
                    }
                    if ($.tmp5 && _root.music?.soundName != "m12-1.mp3" && _root.music?.soundName != "m12-0.mp3") {
                        _root.musicFadesOut = true;
                    }
                    if (!$.tmp5 && (_root.music?.soundName == "m12-1.mp3" || _root.music?.soundName == "m12-0.mp3")) {
                        _root.musicFadesOut = true;
                    }
                    if ($.tmp6 && _root.music?.soundName != "m13-0.mp3" && _root.music?.soundName != "m13-1.mp3") {
                        _root.musicFadesOut = true;
                    }
                    if (!$.tmp6 && (_root.music?.soundName == "m13-0.mp3" || _root.music?.soundName == "m13-1.mp3")) {
                        _root.musicFadesOut = true;
                        $.skipMusicIntro = true;
                    }
                    // Repair of mistake 17 in ORIGINAL-BUGS.md.
                    if (settings.fixBugs) {
                        $.tmp11 = _root._currentframe == 2 && _root.currentRoom == RoomCell.DevilOrAngel && _root.hasAngelRoom;
                        if ($.tmp11 && _root.music?.soundName != "m25-0.mp3" && _root.music?.soundName != "m25-1.mp3") {
                            _root.musicFadesOut = true;
                        }
                        // the alternative floor 9 has this music everywhere
                        if (!$.tmp11 && (_root.music?.soundName == "m25-0.mp3" || _root.music?.soundName == "m25-1.mp3") &&
                            !(_root.floorNumber == 9 && _root.altFloorOffset)) {
                            _root.musicFadesOut = true;
                        }
                    }
                    if ((settings.fixBugs ? $.tmp7 && !_root.hasAngelRoom : $.tmp7) && _root.music?.soundName != "m14-0.mp3" && _root.music?.soundName != "m14-1.mp3") {
                        _root.musicFadesOut = true;
                    }
                    if (!$.tmp7 && (_root.music?.soundName == "m14-0.mp3" || _root.music?.soundName == "m14-1.mp3")) {
                        _root.musicFadesOut = true;
                    }
                    if ($.tmp8 && _root.music?.soundName != "m15-0.mp3" && _root.music?.soundName != "m15-1.mp3") {
                        _root.musicFadesOut = true;
                    }
                    if (!$.tmp8 && (_root.music?.soundName == "m15-0.mp3" || _root.music?.soundName == "m15-1.mp3")) {
                        _root.musicFadesOut = true;
                        $.skipMusicIntro = true;
                    }
                    if ($.tmp9 && _root.music?.soundName != "m28-0.mp3" && _root.music?.soundName != "m28-1.mp3") {
                        _root.musicFadesOut = true;
                    }
                    if (!$.tmp9 && (_root.music?.soundName == "m28-0.mp3" || _root.music?.soundName == "m28-1.mp3")) {
                        _root.musicFadesOut = true;
                        $.skipMusicIntro = true;
                    }
                    if ($.tmp10 && _root.music?.soundName != "m30-0.mp3" && _root.music?.soundName != "m30-1.mp3") {
                        _root.musicFadesOut = true;
                    }
                    if (!$.tmp10 && (_root.music?.soundName == "m30-0.mp3" || _root.music?.soundName == "m30-1.mp3")) {
                        _root.musicFadesOut = true;
                        $.skipMusicIntro = true;
                    }
                    if ($._currentframe != 20 && $._currentframe != 21 && (_root.music?.soundName == "credits1-0.mp3" || _root.music?.soundName == "credits1-1.mp3" || _root.music?.soundName == "m11-0.mp3" || _root.music?.soundName == "m11-1.mp3")) {
                        _root.musicFadesOut = true;
                    }
                    if (($._currentframe == 20 || $._currentframe == 21) && (_root.music?.soundName != "credits1-0.mp3" && _root.music?.soundName != "credits1-1.mp3" && _root.music?.soundName != "m11-0.mp3" && _root.music?.soundName != "m11-1.mp3")) {
                        _root.musicFadesOut = true;
                    }
                }
            } else {
                $.musicFadesOut = true;
            }
            for ($.index of keys($.playingSounds)) {
                $.current = $.playingSounds?.[$.index];
                if ($.current?.isFadingOut) {
                    $.tmp1 = $.current?.sound?.getVolume?.() - 20;
                    $.current?.sound?.setVolume?.($.tmp1);
                    if ($.tmp1 < 20) {
                        safe($.current).isFinished = true;
                    }
                }
                if ($.current?.loopsMusic && $.current?.sound?.duration! - $.musicLoopMargin < $.current?.sound?.position!) {
                    $.current?.sound?.stop?.();
                    $.current?.sound?.start?.($.musicLoopStart, 0);
                }
                if (eq(_root.music, $.current) && $.current?.sound?.duration! - $.musicLoopMargin < $.current?.sound?.position!) {
                    $.current?.sound?.stop?.();
                    safe($.current).isFinished = true;
                    _root.music = undefined;
                }
                if (eq(_root.music, $.current) && $.current?.isWinJingle && $.current?.sound?.duration! - 2500 < $.current?.sound?.position!) {
                    _root.music = undefined;
                }
                if (eq(_root.jingle, $.current) && $.current?.sound?.duration! - 1000 < $.current?.sound?.position!) {
                    _root.jingle = undefined;
                }
                if (eq($.current?.sound?.duration, $.current?.sound?.position) && !$.current?.loopsMusic && !$.current?.loopsForever || $.current?.isFinished) {
                    if (eq(_root.jingle, $.current)) {
                        _root.jingle = undefined;
                    }
                    if (eq(_root.music, $.current)) {
                        _root.music = undefined;
                    }
                    $.current?.sound?.stop?.();
                    $.current?.swapDepths?.(100);
                    removeMovieClip($.current);
                    $.playingSounds?.splice?.($.index, 1);
                }
            }
            if (random(1000) == 0) {
                $.tmp1 = [];
                for ($.index = 0; $.index < $.playingSounds?.length; $.index++) {
                    safe($.tmp1)[$.index] = $.playingSounds?.[$.index];
                }
                $.playingSounds = [];
                for ($.index = 0; $.index < $.tmp1?.length; $.index++) {
                    safe($.playingSounds)[$.index] = $.tmp1?.[$.index];
                }
            }
            if (_root.jingle != undefined) {
                const arg2 = Math.max(5, _root.music?.sound?.getVolume?.() - 7);
                _root.music?.sound?.setVolume?.(arg2);
            }
        };
        /**
         * Every frame of the first screen: the shown percentage follows the loaded bytes smoothly, over 99.5 the intro begins. Holding A
         * only raises the speed limit. Removes itself after the first frame of the timeline.
         */
        $.updatePreloader = function updatePreloader(): void {
            $.loadedBytes = _root.getBytesLoaded();
            $.totalBytes = _root.getBytesTotal();
            $.aux1 = Math.round($.loadedBytes / $.totalBytes * 100);
            $.aux2 = ($.aux1 - $.loadedPercent) * 0.5;
            $.aux3 = 100;
            if (Key.isDown(65)) {
                $.aux3 += 5;
            }
            $.loadedPercent += Math.min($.aux3, $.aux2);
            if ($._currentframe != 1) {
                $.updatePreloader = undefined;
            }
            if ($.loadedPercent > 99.5) {
                $.aux1 = $.passw?.toLowerCase?.();
                _root.gotoAndStop("intro");
            }
        };
        /**
         * Applies full screen or the chosen window size with the shell and scales the main timeline to it, with true it switches full
         * screen first. The parameter is used again for the resolution of the screen.
         */
        $.applyWindowSize = function applyWindowSize(toggleFullscreen: any): void {
            if ($.withoutShell) {
                $.windowSize = true;
                _root._yscale = _root._xscale = 125;
                _root.room?.drawMinimap?.();
                _root._x = (1 - _root._xscale / 125) * 800 / 2;
                _root._y = (1 - _root._yscale / 125) * 600 / 2;
            } else if ($.isWindows || $.macVersion != undefined) {
                $.lastResizeFrame = $.frameCount;
                if (toggleFullscreen) {
                    safe($.saveFile?.data).full = !$.saveFile?.data?.full;
                }
                fscommand("allowscale", "false");
                if (!(_root.resolution > 0) || !$.isWindows) {
                    if (!$.wideScreen) {
                        if ($.screenWidth > 1000) {
                            _root.resolution = 6;
                        } else {
                            _root.resolution = 1;
                        }
                    } else if ($.screenWidth > 1200) {
                        if ($.wideScreen == 2) {
                            _root.resolution = 5;
                        } else {
                            _root.resolution = 4;
                        }
                    } else {
                        _root.resolution = 2;
                    }
                }
                if ($.saveFile?.data?.full) {
                    $.tmp2 = $.resolutions?.[_root.resolution]?.[0];
                    $.tmp3 = $.resolutions?.[_root.resolution]?.[1];
                    mdm.Forms.thisForm.showFullScreen(true);
                    if ($.isWindows) {
                        mdm.System.DirectX.enable($.tmp2, $.tmp3, $.colorDepth);
                        mdm.Forms.thisForm.hideCaption(true);
                    }
                    if (!($.tmp2 < 1000) && !($.tmp3 < 800)) {
                        _root._xscale = 166.7;
                    } else if (!($.tmp2 < 800) && !($.tmp3 < 700)) {
                        _root._xscale = 154;
                    } else if (!($.tmp2 < 720) && !($.tmp3 < 600)) {
                        _root._xscale = 125;
                    } else {
                        _root._xscale = 100;
                    }
                } else {
                    mdm.Forms.thisForm.showFullScreen(false);
                    mdm.Application.restore();
                    if ($.isWindows) {
                        mdm.System.DirectX.disable();
                        mdm.Forms.thisForm.hideCaption(false);
                    }
                    if ($.windowSize == 2) {
                        mdm.Forms.thisForm.width = 1024;
                        mdm.Forms.thisForm.height = 800;
                        _root._xscale = 163.5;
                    } else if ($.windowSize) {
                        mdm.Forms.thisForm.width = 800;
                        mdm.Forms.thisForm.height = 620;
                        _root._xscale = 125;
                    } else {
                        mdm.Forms.thisForm.width = 640;
                        mdm.Forms.thisForm.height = 510;
                        _root._xscale = 100;
                    }
                    if ($.isWindows) {
                        mdm.System.DirectX.enable();
                    }
                }
                _root._yscale = _root._xscale;
                _root.room?.drawMinimap?.();
                _root._x = (1 - _root._xscale / 125) * 800 / 2;
                _root._y = (1 - _root._yscale / 125) * 600 / 2;
                if (!$.saveFile?.data?.full) {
                    toggleFullscreen = mdm.System.getResolution();
                    mdm.Forms.thisForm.x = (toggleFullscreen?.[0] - mdm.Forms.thisForm.width) / 2 - 2;
                    mdm.Forms.thisForm.y = (toggleFullscreen?.[1] - mdm.Forms.thisForm.height) / 2 - 20;
                }
            } else {
                _root._yscale = _root._xscale = 125;
                $.runsWithoutShell = true;
            }
        };
        /**
         * Starts the program FlashAchievements next to the game with one or more names of achievements. Without the shell nothing
         * happens; on a Mac it alternates between two ways to pass the names.
         */
        $.reportAchievements = function reportAchievements(names: unknown): void {
            let process;
            if (!$.withoutShell) {
                let appPath = mdm.Application.path;
                if ($.isWindows) {
                    process = mdm.Process.create("My App", 0, 0, 500, 600, "", appPath + "FlashAchievements.exe " + names, appPath, 2, 4);
                } else {
                    if ($.passParamsSeparately) {
                        mdm.Process.setParams(names);
                        names = "";
                    } else {
                        names = " " + names;
                    }
                    $.passParamsSeparately = !$.passParamsSeparately;
                    process = mdm.Process.create("My App", 0, 0, 500, 600, "", appPath + "FlashAchievements " + names, appPath, 2, 4);
                }
            }
        };
        /**
         * Switches the option of the clicked ON/OFF text by its instance name: b0 full screen, b1 mute, b2 music, b3 left handed keys,
         * b4 azerty keys, b5 hard mode.
         */
        $.toggleOption = function toggleOption(option: MovieClip): void {
            switch (option?._name) {
                case "b4":
                    safe($.saveFile?.data).frog = !$.saveFile?.data?.frog;
                    break;
                case "b3":
                    safe($.saveFile?.data).left = !$.saveFile?.data?.left;
                    break;
                case "b0":
                    $.applyWindowSize(true);
                    break;
                case "b1":
                    safe($.saveFile?.data).soff = !$.saveFile?.data?.soff;
                    break;
                case "b2":
                    _root.musicOff = !_root.musicOff;
                    break;
                case "b5":
                    safe($.saveFile?.data).hard = _root.isHardMode = !_root.isHardMode;
            }
        };
        /** Saves the size of the window (2 large, true medium, false small), shows it in the options and applies it. */
        $.setWindowSize = function setWindowSize(windowSize: boolean | number): void {
            safe($.saveFile?.data).wind = _root.windowSize = windowSize;
            $.refreshOptions();
            $.applyWindowSize();
        };
        /** Saves the resolution for full screen and applies it if full screen is on. Only on Windows. */
        $.setResolution = function setResolution(resolutionIndex: number): void {
            if ($.isWindows) {
                $.tmp2 = $.resolutions?.[resolutionIndex];
                safe($.saveFile?.data).res = _root.resolution = resolutionIndex;
                $.refreshOptions();
                if ($.saveFile?.data?.full) {
                    $.applyWindowSize();
                }
            }
        };
        /**
         * Shows the current options on the open page of the pause menu (ON, OFF, underlined size and resolution) and hard mode in the
         * main menu.
         */
        $.refreshOptions = function refreshOptions(): void {
            $.current = _root.pauseMenu;
            _root.pauseMenu?.fullscreenSwitch?.gotoAndStop?.(1);
            _root.pauseMenu?.muteSwitch?.gotoAndStop?.(1);
            _root.pauseMenu?.musicSwitch?.gotoAndStop?.(1);
            _root.pauseMenu?.leftySwitch?.gotoAndStop?.(1);
            _root.pauseMenu?.azertySwitch?.gotoAndStop?.(1);
            _root.mainMenu?.menuPages?.hardModeSwitch?.gotoAndStop?.(2);
            $.current?.largeSizeButton?.gotoAndStop?.(2);
            $.current?.mediumSizeButton?.gotoAndStop?.(2);
            $.current?.smallSizeButton?.gotoAndStop?.(2);
            if (_root.windowSize == 2) {
                $.current?.largeSizeButton?.gotoAndStop?.(1);
            } else if (_root.windowSize) {
                $.current?.mediumSizeButton?.gotoAndStop?.(1);
            } else {
                $.current?.smallSizeButton?.gotoAndStop?.(1);
            }
            if (!$.saveFile?.data?.full) {
                _root.pauseMenu?.fullscreenSwitch?.gotoAndStop?.(2);
            }
            if (!$.saveFile?.data?.soff) {
                _root.pauseMenu?.muteSwitch?.gotoAndStop?.(2);
            }
            if (!$.saveFile?.data?.frog) {
                _root.pauseMenu?.azertySwitch?.gotoAndStop?.(2);
            }
            if (!$.saveFile?.data?.left) {
                _root.pauseMenu?.leftySwitch?.gotoAndStop?.(2);
            }
            if (_root.musicOff) {
                _root.pauseMenu?.musicSwitch?.gotoAndStop?.(2);
            }
            if (_root.isHardMode) {
                _root.mainMenu?.menuPages?.hardModeSwitch?.gotoAndStop?.(1);
            }
            $.current?.r0?.gotoAndStop?.(_root.resolution);
            for ($.index = 1; $.index < 8; $.index++) {
                $.other = $.current?.["r" + $.index as `r${number}`];
                $.other?.gotoAndStop?.($.index);
                safe($.other?.chosenMark)._visible = eq($.index, _root.resolution);
            }
        };
        /** Marks the current picture quality among HIGH, MED, LOW and AUTO of the options. */
        $.refreshQualityButtons = function refreshQualityButtons(): void {
            $.tmp1 = ["HIGH", "MEDIUM", "LOW", "AUTO"];
            for ($.j = 0; $.j < 4; $.j++) {
                $.current = _root.pauseMenu?.["bq" + $.j as `bq${number}`];
                if (eq($.tmp1?.[$.j], $.quality) || $.j == 3 && $.quality == undefined) {
                    $.current?.gotoAndStop?.(1);
                } else {
                    $.current?.gotoAndStop?.(2);
                }
            }
        };
        /**
         * Sets the picture quality and saves it. Without a level it goes on to the next one: AUTO, HIGH, MEDIUM, LOW, AUTO. AUTO draws
         * with MEDIUM.
         */
        $.setQuality = function setQuality(level: string): void {
            $.quality = $.saveFile?.data?.qqal;
            if (level) {
                $.quality = level;
            } else if ($.quality == "AUTO") {
                $.quality = "HIGH";
            } else if ($.quality == "MEDIUM") {
                $.quality = "LOW";
            } else if ($.quality == "LOW") {
                $.quality = "AUTO";
            } else {
                $.quality = "MEDIUM";
            }
            if ($.quality == "AUTO") {
                $._quality = "MEDIUM";
            } else {
                $._quality = $.quality;
            }
            _root.room?.showSubtitle?.($.quality);
            safe($.saveFile?.data).qqal = $.quality;
            $.refreshQualityButtons();
        };
        /**
         * When the scene changes (cutscenes, menu and intro each count as one, all other frames as 0) it hides the display of the player
         * and makes sceneCover opaque, which onEnterFrame would fade away. There is no clip with that name in the movie, so nothing gets
         * black.
         */
        $.coverSceneChange = function coverSceneChange(): void {
            if (!($._currentframe < 3) && $._currentframe < 10) {
                $.tmp1 = $._currentframe;
            } else {
                $.tmp1 = 0;
            }
            if (!eq($.coveredScene, $.tmp1)) {
                $.coveredScene = $.tmp1;
                safe($.sceneCover)._alpha = 100;
                safe(_root.hud)._visible = false;
            }
        };
        /** Gives a clip a color transform. The game uses its own copy, this one is never called. */
        $.tintClip = function tintClip(clip: Thing | Picture | Page, red: number, green: number, blue: number, redOffset: number, greenOffset: number, blueOffset: number): void {
            let color = new flash.geom.ColorTransform();
            safe(color).redMultiplier = red;
            safe(color).greenMultiplier = green;
            safe(color).blueMultiplier = blue;
            safe(color).redOffset = redOffset;
            safe(color).greenOffset = greenOffset;
            safe(color).blueOffset = blueOffset;
            let transform = new flash.geom.Transform(clip);
            safe(transform).colorTransform = color;
        };
        /** Without effect: counts _root.itb down, which nobody sets or reads. */
        $.tickUnusedCountdown = function tickUnusedCountdown(): void {
            $.other = $.hud?.item;
            if (!($.itb < 0)) {
                if ($.itb % 5 == 0) {
                }
            }
            $.itb--;
        };
        /**
         * Without an amount one step of the fade: the screen gets brighter by the time that has passed. An amount above 0 sets the
         * darkness; 150 starts a new game: the menu closes, the screen gets black and the timeline goes to 'game'. In the Cathedral it
         * fades from white.
         */
        $.fadeScreen = function fadeScreen(amount: number): void {
            let transform;
            if (amount != 150) {
                if (amount > 0) {
                    $.darkness = amount;
                }
            } else {
                $.darkness = 5;
                safe(_root.mainMenu?.menuPages).page = 4;
                $.isStartingGame = true;
                safe(_root.music).isFinished = true;
                if (!_root.musicOff) {
                    _root.playSound("m1-2.mp3");
                }
                _root.musicIntro = true;
                _root.musicFadesOut = false;
                _root.floorNumber = 1;
            }
            if ($.darkness > 0 || $.wasDark) {
                amount = 2.5;
                amount = getTimer() - $.lastFadeTime;
                amount /= 15;
                if (amount > 15 || !(amount > 0)) {
                    // BUG OF THE ORIGINAL: The limit is written to `tmp5` instead of the amount. Effect: There is no limit: after a hitch
                    // the fade leaps on by the whole time that has passed.
                    if (settings.fixBugs) {
                        amount = Math.min(amount, 15);
                    } else {
                        $.tmp5 = 15;
                    }
                }
                if ($.isStartingGame) {
                    $.darkness += amount * 2;
                    if ($.darkness > 160) {
                        $.isStartingGame = false;
                        _root.gotoAndStop("game");
                    }
                }
                $.darkness -= amount;
                $.wasDark = $.darkness > 0;
                amount = 1 - $.darkness / 100;
                if (_root.floorNumber == 9 && _root.altFloorOffset) {
                    $.tmp2 = 255 * (1 - amount);
                } else {
                    $.tmp2 = 0;
                }
                $.fadeTransform = new flash.geom.ColorTransform();
                safe($.fadeTransform).redMultiplier = amount;
                safe($.fadeTransform).greenMultiplier = amount;
                safe($.fadeTransform).blueMultiplier = amount;
                safe($.fadeTransform).redOffset = $.tmp2;
                safe($.fadeTransform).greenOffset = $.tmp2;
                safe($.fadeTransform).blueOffset = $.tmp2;
                transform = new flash.geom.Transform(this);
                safe(transform).colorTransform = $.fadeTransform;
            } else if (_root.room?.roomFrame < 50) {
                $.fadeTransform = new flash.geom.ColorTransform();
                transform = new flash.geom.Transform(this);
                safe(transform).colorTransform = $.fadeTransform;
            }
            $.lastFadeTime = getTimer();
        };
        /**
         * One frame of everything outside of the room: sound, unlocks, fade, scene cover, preloader, which pause menu is in use, saving
         * (every 100 frames outside of the game or when asked), Space to skip films, and the keys I quality, H window size, F full
         * screen.
         */
        $.onEnterFrame = function onEnterFrame() {
            if ($._currentframe == 2) {
                if (!eq(_root.pauseMenu, _root.hud?.pauseMenu)) {
                    _root.pauseMenu = _root.hud?.pauseMenu;
                    $.encodeTextSave();
                }
            } else if (!eq(_root.pauseMenu, _root.menuOptions)) {
                $.encodeTextSave();
                _root.pauseMenu = _root.menuOptions;
            }
            $.frameCount++;
            $.framesSinceSave++;
            if ($.framesSinceSave > 100 && $._currentframe != 2 || $.saveNow) {
                $.framesSinceSave = 0;
                $.saveNow = false;
                if (!$.withoutShell) {
                    let appPath = mdm.Application.path;
                    mdm.FileSystem.saveFile(appPath + "myFile.txt", "10");
                    appPath = mdm.Application.path;
                    mdm.FileSystem.saveFile(appPath + "serial.txt", $.textSave);
                }
            }
            $.fadeScreen();
            $.updateSound();
            $.tickUnusedCountdown();
            if ($.sceneCover?._alpha > 0) {
                safe($.sceneCover)._alpha -= 7;
            } else {
                safe($.sceneCover)._alpha = 0;
            }
            if (Key.isDown(32) && ($._currentframe == 3 && $.cutscene?._currentframe > 5 || $._currentframe == 4 && $.cutscene?._currentframe > 21)) {
                _root.gotoAndStop("game");
                _root.musicFadesOut = true;
            }
            if (Key.isDown(32) && $._currentframe == 6) {
                _root.gotoAndStop(7);
                $.spaceUsed = true;
            }
            if (Key.isDown(32) && ($._currentframe == 21 || $._currentframe == 7 || _root.canSkipCredits && $._currentframe == 20) && !$.spaceUsed) {
                _root.canSkipCredits = false;
                _root.gotoAndStop("menu");
            }
            if (Key.isDown(32) && $._currentframe == 9 && !$.spaceUsed) {
                _root.gotoAndStop(20);
                $.spaceUsed = true;
            }
            if (Key.isDown(32) && ($._currentframe > 9 && $._currentframe < 20 || $._currentframe == 22 || $._currentframe == 23) && !$.spaceUsed) {
                _root.gotoAndStop(21);
                $.spaceUsed = true;
            }
            if (!Key.isDown(32)) {
                $.spaceUsed = false;
            }
            $.checkUnlocks();
            $.updatePreloader?.();
            if (Key.isDown(73)) {
                if ($.qualityKeyReleased) {
                    $.setQuality();
                    $.qualityKeyReleased = false;
                    _root.playSound("butt");
                }
            } else {
                $.qualityKeyReleased = true;
            }
            if (Key.isDown(72)) {
                if ($.sizeKeyReleased) {
                    if ($.windowSize == 2) {
                        $.windowSize = true;
                    } else if ($.windowSize) {
                        $.windowSize = false;
                    } else {
                        $.windowSize = 2;
                    }
                    $.applyWindowSize();
                    $.sizeKeyReleased = false;
                    safe($.saveFile?.data).wind = $.windowSize;
                }
            } else {
                $.sizeKeyReleased = true;
            }
            if (Key.isDown(70)) {
                if ($.fullscreenKeyReleased) {
                    if (!_root.room?.isRunning) {
                        $.applyWindowSize(true);
                        $.fullscreenKeyReleased = false;
                    }
                }
            } else {
                $.fullscreenKeyReleased = true;
            }
            if (Key.isDown(90)) {
            }
        };
        $.withoutShell = false;
        $.itemNames = [0, "The Sad Onion", "The Inner Eye", "Spoon Bender", "Max's Head", "My Reflection", "Number one", "Blood of the Martyr", "Brother Bobby", "Skatole", "Halo of Flies", "1up!", "Magic Mushroom", "The Virus", "Roid Rage", "<3", "Raw Liver", "Skeleton Key", "A dollar!", "Boom!", "Transcendence", "The Compass", "Lunch", "Dinner", "Dessert", "Breakfast", "Rotten Meat ", "Wooden Spoon", "The Belt", "Moms Underwear", "Moms Heels ", "Moms Lipstick", "Wire Coat hanger!", "The Bible", "The Book of Belial", "The Necronomicon", "The Poop!", "Mr. Boom!", "Tammys Head", "Moms Bra", "kamikaze!", "Moms Pad ", "Bobs Rotten Head", "Pills here!", "Teleport!", "Yum Heart", "Lucky Foot", "Doctors Remote", "Cupids arrow", "Shoop da Whoop!", "Steven", "Pentagram", "Dr Fetus", "Magneto", "Treasure Map", "Moms Eye", "Lemon Mishap", "Distant Admiration", "Book of shadows", "Wiggle Worm", "The Ladder", "Tarot Card", "Charm of the vampire", "The Battery", "Steam Sale", "Anarchist Cookbook", "The Hourglass", "Sister Maggy", "Technology", "Chocolate Milk", "Growth Hormones", "Mini Mush", "Rosary", "Cube of Meat", "A Quarter", "PHD", "Xray-Vision", "My little Unicorn", "Book of Revelations", "The Mark", "The Pact", "Dead Cat", "Lord of the Pit", "the Nail", "We need to go deeper!", "Deck of Cards", "Monstros Tooth", "Lokis Horns", "Lil Chubby", "Spider Bite", "The Small Rock", "Spelunker Hat", "Super Bandage", "The Gamekid", "Sack of pennies", "Robo-Baby", "Little Chad", "The Book of Sin", "The Relic", "Little Gish", "Little Steve", "The Halo", "Moms Bottle of Pills", "The common cold", "The Parasite", "The Dice", "Mr. Mega", "The Pinking Shears", "The Wafer", "Money = Power", "Moms Contacts", "The Bean", "Guardian Angel", "Demon Baby", "Moms Knife", "Ouija Board", "9 Volt", "Dead Bird", "Brimstone", "Blood Bag", "Odd Mushroom", "Odd Mushroom", "Whore of Babylon", "Monster Manuel", "Dead Sea Scrolls", "Bobby - Bomb", "Razor Blade", "Forget Me Now", "Forever alone", "Bucket of Lard", "A Pony", "Bomb Bag", "A Lump of Coal", "Guppys Paw", "Guppys Tail", "IV Bag", "Best Friend", "Remote Detonator", "Stigmata", "Moms Purse", "Bobs Curse", "Pageant Boy", "Scapular", "Speed Ball", "Bum friend", "Guppys Head", "Prayer Card", "Notched Axe", "Infestation", "Ipecac", "Tough love", "The Mulligan", "Technology 2", "Mutant Spider", "Chemical peel", "The Peeper!", "Habit", "Bloody Lust", "Crystal Ball", "Spirit of the night", "Crack the Sky", "Ankh", "Celtic cross", "Ghost Baby", "The Candle", "Cat-o-nine-tails", "D20", "Harlequin baby", "Epic Fetus", "Polyphemus", "Daddy longlegs", "Spider Butt", "Sacrificial Dagger", "Mitre", "Rainbow Baby", "Dads Key", "Stem cells", "Portable Slot!", "Holy Water", "Fate", "The Black Bean", "White Pony", "Sacred Heart", "Tooth Picks", "Holy Grail", "Dead Dove", "Blood Rights", "Guppys Hairball", "Abel", "SMB Super Fan!", "Pyro", "3 Dollar bill", "Telepathy for Dummies", "MEAT!", "Magic 8 ball", "Moms coin purse", "Squeezy", "Jesus Juice", "BOX"];
        $.itemSubtitles = [0, "Tears up!", "Triple Shot", "Homing shots", "Dmg up!", 0, "Tears up!", "Dmg up!", 0, "Fly Love", 0, "1up!", "All stats up!", "Poison touch", "Speed & Range up!", "HP up!", "HP up!", 0, "$$$", 0, 0, 0, "HP up!", "HP up!", "HP up!", "HP up!", "HP up!", "Speed up!", "Speed up!", "Range up!", "Range up!", "Range up!", "Tears up!", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", 0, "SPACE to use", "Piercing shots", "SPACE to use", "Damage Up", "Damage Up", "???", "Item snatcher", 0, "Extra Tears", "SPACE to use", "Attack Fly", "SPACE to use", "SSSSS!  ", "Building Bridges", 0, "kills heal", "items recharge", "50% off", "Space to Use", 0, 0, "Laser Tears", "Charge Shots", "Speed + Dmg", "Speed + Range", "Faith Up!", 0, "+25 coins", "better Pills!", "Ive seen everything!", "SPACE to use", "SPACE to use", "Dmg + Speed!", "Dmg + Tears!", "9 lives", "Deamon wings!", "SPACE to use", "SPACE to use", "SPACE to use", "SPACE to use", "Extra Tears", 0, "Slow Effect", "Dmg Up + Tears", "see thru doors", "+2 hearts", "SPACE to use", "Gives Money", 0, "Gives Hearts", "SPACE to use", 0, 0, 0, "all stats up", "SPACE to use", "Poison dmg", "Split Shot", "SPACE to use", "Blast dmg", "SPACE to use", "dmg resistence", "$$$ = Damage", "freeze effect", "SPACE to use", "Faith up", 0, "Stab Stab Stab!", "Spectral Tears", "Quicker charge", 0, 0, "HP Up", "Tears + Speed", "Dmg + HP + Range", "Curse Up", "SPACE to use", "SPACE to use", "Homing Bombs", "SPACE to use", "SPACE to use", "Attack Fly", "HP Up", "SPACE to use", "Gives Bombs", "My Xmas Present", "SPACE to use", "Cursed?", "Portable blood bank", "Friends till the end!", "SPACE to Detonate!", "Dmg + Health +", "more trinket room!", "+5 Poison Bombs", "", "you have been blessed", "Speed + Shot Speed +", "hes greedy!", "SPACE to use", "SPACE to use", "SPACE to use", "They grow inside!", "explosive shots!", "tooth shot!", "They grow inside!", "laser!", "Quad shot", "Dmg up!", "plop", "Item Martyr ", "RAGE!", "SPACE to use", "scary", "SPACE to use", "eternal life?", "you feel blessed", "", "SPACE to use", "shot speed up!", "SPACE to use", "", "", "", "Daddys love", "SPACE to use", "", "you feel blessed", "", "SPACE to use", "HP + Shot Speed", "SPACE to use", "Don't spill it", "", "Panic Farts", "SPACE to Use", "Dmg + Homing", "Shot Speed Up", "Hp Up", "Spectral Shots", "SPACE to Use", "Yuck!", "", "All Stats Up", "", "Random Tears", "SPACE to use", "Dmg + HP Up", "Shot Speed up", "", "Tears Up", "Dmg Up + Range", "", "", "", 0];
        $.achievementNames = [0, "Maggy", "Cain", "Judas", "Killed_Mom", 0, 0, 0, "The_Noose", "The_Nail", "The_Quarter", "The_Fetus", 0, "The_Spider", "The_Spelunker", 0, 0, 0, "The_Rock", "Monstros_Tooth", "Lil_Chubby", "Lokis_Horns", 0, 0, 0, "The_Bandage", "The_Cross", "The_Bag", "The_Robo-Baby", "Book_of_Sin", "Gish", "Steven", "Chad", "The_Gamekid", "The_Halo", "Mr_Mega", "Pill_Bottle", "Common_Cold", "The_D6", "The_Shears", "The_Parasite", "Baby", "Terrible", "The_Wafer", "Money_Power", "It_Lives", "The_Bean", "Moms_Contact", "The_Necronomicon", "Basement_Boy", "Cave_Boy", "Depths_Boy", "Womb_Boy", "Golden_God", "Eve", "Moms_Knife", 0, 0, "The_Razor_Blade", "The_Guardian_Angel", "bombs", "The_Demon_Baby", "Forget_Me_Now", "The_Monster_Manual", "a_gift_from_krampus"];
        $.achievementNames?.push?.("_d20", "_cross", "_abel", "_horn", "_knife2", "_rainbow", "_bloodlust", "_bloodpenny", "_bloodrights", "_polaroid", "_dadskey", "_toe", "_candle", "_burntpenny", "_tail", "_megafetus", "_fish", "_superfan", "_spiderbutt", "_counterfeit", "_hairball", "_eggsack", 0, "_samson", 0, "_platinum");
        $.achievementNames?.push?.("_head", "_faith", "_eye", "_tongue", "_birdfoot", "_soul", "_lock", "_hand");
        $.achievementNames?.push?.("emom", "esatan", "eisaac", "eheart", "hardgame", "ppers", "egod", "pisaac", "pjudas", "pmaggy", "pcain", "peve", "psam", "pblue", "elife");
        fscommand("showmenu", "false");
        fscommand("trapallkeys", "true");
        $.stop();
        $.loadedPercent = 0;
        _root.playingSounds = [];
        _root.soundCounter = 0;
        _root.soundsThisFrame = [];
        _root.soundVolume = 0.7;
        $.musicVolume = 35;
        $.darkness = 0;
        $.musicLoopStart = 0.03;
        $.cipherDigits = new Array(400);
        $.tmp1 = 5;
        $.tmp2 = 6;
        for ($.index = 0; $.index < 400; $.index++) {
            safe($.cipherDigits)[$.index] = 0;
        }
        for ($.index = 0; $.index < 1000; $.index++) {
            $.tmp1 += $.tmp2;
            $.tmp2++;
            if ($.tmp2 > 5) {
                $.tmp2 = 2;
            }
            if (!($.tmp1 < 200)) {
                $.tmp1 -= 200;
            }
            safe($.cipherDigits)[$.tmp1] += $.index % 5;
            if (!($.cipherDigits?.[$.tmp1] < 9)) {
                safe($.cipherDigits)[$.tmp1] -= 9;
            }
            safe($.cipherDigits)[$.tmp1 + 201] = $.cipherDigits?.[$.tmp1];
        }
        _root.collectedItems = [];
        $.loadSave();
        $.unlockDelay = 0;
        $.musicIntro = true;
        $.menubeen = 0;
        $.musicLoopMargin = 30;
        $.gof = 0;
        $.updatePreloader?.();
        $.movieUrl = $._url?.toLowerCase?.();
        $.pass = true;
        $.current = _root.createEmptyMovieClip("olda", 299);
        $.oldRoomBitmap = new flash.display.BitmapData(640, 480, true, 0);
        $.current?.attachBitmap?.(_root.oldRoomBitmap, 1);
        $.current = $.createEmptyMovieClip("mapa", 301);
        $.minimapBitmap = new flash.display.BitmapData(450, 150, true, 0);
        $.current?.attachBitmap?.($.minimapBitmap, 1, true, false);
        safe($.current)._x = -45;
        $.screenFrame?.swapDepths?.(500);
        if (!$.withoutShell) {
            $.tmp1 = mdm.System.getResolution();
        }
        $.screenWidth = $.tmp1?.[0];
        $.wideScreen = $.tmp1?.[0] / $.tmp1?.[1];
        $.colorDepth = $.tmp1?.[2];
        if (!($.colorDepth > 10)) {
            $.colorDepth = 32;
        }
        if (!($.wideScreen > 1.5)) {
            $.wideScreen = false;
        } else if ($.wideScreen > 1.7) {
            $.wideScreen = 2;
        }
        if ($.withoutShell) {
            $.isWindows = false;
        } else {
            _root.debugText = $.macVersion = mdm.System.macVerString;
            $.windowsVersion = mdm.System.winVerString;
            // @ts-expect-error Right: the version is a text such as "6.1", Flash compares it as a number.
            $.isWindows = ($.macVersion + " ")?.indexOf?.("type Function") > 0 || $.windowsVersion > 0;
            _root.debugText = $.isWindows + " " + $.windowsVersion;
            /**
         * Called by the shell. Leaves full screen when the window loses the focus, but not within 100 frames after a change of the
         * window size.
         */
        mdm.Application.onAppChangeFocus = function onAppChangeFocus(event) {
            if (event?.focus == "true") {
            } else if ($.lastResizeFrame + 100 < $.frameCount) {
                if ($.saveFile?.data?.full) {
                    safe($.saveFile?.data).full = false;
                    $.applyWindowSize();
                }
            }
        };
        }
        $.lastResizeFrame = 0;
        $.resolutions = [0, [800, 600], [720, 480], [640, 480], [1280, 800], [1280, 720], [1024, 768]];
        safe($.sceneCover)._alpha = 0;
        $.coveredScene = 0;
        $.attachMovie("hud", "hud", 300);
        $.applyWindowSize();
        $.frameCount = 0;
        $.framesSinceSave = 0;
        $.tmp1 = "";
        $.tmp3 = false;
        for ($.index of keys(_root.unlocks)) {
            if (_root.unlocks?.[$.index]) {
                if ($.achievementNames?.[$.index]) {
                    if ($.tmp3) {
                        $.tmp1 += " ";
                    }
                    $.tmp1 += $.achievementNames?.[$.index];
                    $.tmp3 = true;
                }
            }
        }
        _root.debugText = $.tmp1;
        if ($.tmp3) {
            $.reportAchievements($.tmp1);
            if (!$.isWindows) {
                $.reportAchievements($.tmp1);
            }
        }
        $.contextMenu = new ContextMenu();
        $.contextMenu?.hideBuiltInItems?.();
        _root.menu = $.contextMenu;
    },
    2($: MovieClip) {
        _root.coverSceneChange();
        $.stop();
    },
    3($: MovieClip) {
        _root.coverSceneChange();
    },
    4($: Root) {
        $.coverSceneChange();
        safe(_root.oldRoomClip)._visible = false;
        _root.exitDoor = undefined;
    },
    5($: MovieClip) {
        _root.coverSceneChange();
        _root.isNewRun = true;
    },
    41($: Root) {
        _root.pauseMenu = undefined;
        if (_root.showsFloorCutscene) {
            _root.showsFloorCutscene = false;
            $.gotoAndStop("cuts");
        } else if ((eq($.currentRoom, $.bossRoom) || eq($.currentRoom, $.firstBossRoom)) && !$.visitedRooms?.[$.currentRoom]) {
            $.gotoAndStop("bosscuts");
        } else {
            _root.saveNow = true;
            $.gotoAndStop("game");
        }
    },
};
