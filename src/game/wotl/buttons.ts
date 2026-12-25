// Button handlers by character id; `$` is the clip that contains the button.
// Converted from ActionScript 2 bytecode by tools/convert.ts.
import type {ButtonScript} from "../../flash/scripts";
import {SharedObject, _root, gone, mdm, safe} from "../../flash";
import {Character, Unlock} from "../values";
import type {MovieClip} from "../../flash/movieclip";
import type {Page} from "../types";
import {settings} from "../../settings";

export const buttons: Record<number, ButtonScript[]> = {
    850: [
        {
            on: ["release"],
            key: "Space",
            run($: MovieClip) {
                safe(_root.room).isRunning = true;
            },
        },
    ],
    853: [
        {
            on: ["release"],
            key: "Escape",
            run($: MovieClip) {
                $.gotoAndStop(6);
            },
        },
    ],
    856: [
        {
            on: ["rollOver"],
            run($: MovieClip) {
                _root.hoveredItem = $._currentframe;
            },
        },
    ],
    1056: [
        {
            on: ["release"],
            key: "Enter",
            run($: MovieClip) {
                $.gotoAndStop(5);
            },
        },
    ],
    1182: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.roomLayouts = undefined;
                _root.room?.leaveRoom?.();
                _root.exitDoor = undefined;
                _root.gotoAndStop("menu");
                if (gone($)) return;
            },
        },
    ],
    1185: [
        {
            on: ["release"],
            key: "Space",
            run($: MovieClip) {
                _root.room?.leaveRoom?.();
                _root.roomLayouts = undefined;
                _root.exitDoor = undefined;
                _root.room?.startNextFloor?.(true);
                _root.gotoAndStop("reset");
                if (gone($)) return;
            },
        },
    ],
    1305: [
        {
            on: ["release"],
            run($: MovieClip) {
                $.gotoAndStop(8);
            },
        },
    ],
    1308: [
        {
            on: ["release"],
            key: "Escape",
            run($: MovieClip) {
                if (_root._currentframe == 2) {
                    $.gotoAndStop(2);
                } else {
                    $.gotoAndStop(1);
                    safe(_root.mainMenu?.menuPages).page = -1;
                    safe(_root.mainMenu?.menuPages).fire = 30;
                }
            },
        },
    ],
    1312: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.toggleOption?.($);
                _root.refreshOptions();
            },
        },
    ],
    1316: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.toggleOption?.($);
                _root.refreshOptions();
            },
        },
    ],
    1322: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.setQuality("HIGH");
            },
        },
    ],
    1328: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.setQuality("MEDIUM");
            },
        },
    ],
    1334: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.setQuality("AUTO");
            },
        },
    ],
    1340: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.setQuality("LOW");
            },
        },
    ],
    1347: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.setResolution($._currentframe);
            },
        },
    ],
    1359: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.setWindowSize(2);
            },
        },
    ],
    1361: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.setWindowSize(true);
            },
        },
    ],
    1366: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.setWindowSize(false);
            },
        },
    ],
    1370: [
        {
            on: ["release"],
            run($: MovieClip) {
                safe(_root.room).isRunning = true;
            },
        },
    ],
    1371: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.roomLayouts = undefined;
                _root.room?.leaveRoom?.();
                _root.exitDoor = undefined;
                _root.gotoAndStop("menu");
                if (gone($)) return;
            },
        },
    ],
    1376: [
        {
            on: ["release"],
            key: "Enter",
            run($: MovieClip) {
                _root.roomLayouts = undefined;
                _root.room?.leaveRoom?.();
                _root.exitDoor = undefined;
                _root.gotoAndStop("menu");
                if (gone($)) return;
            },
        },
    ],
    1379: [
        {
            on: ["release"],
            key: "Escape",
            run($: MovieClip) {
                $.gotoAndStop(2);
            },
        },
    ],
    1382: [
        {
            on: ["release"],
            run($: Page) {
                $.saveFile = SharedObject.getLocal("so", "/");
                $.saveFile?.clear?.();
                $.saveFile?.flush?.();
                $.appPath = mdm.Application.path;
                mdm.FileSystem.deleteFile($.appPath + "serial.txt");
                _root.loadSave();
                $._parent?.prevFrame?.();
                if (gone($)) return;
            },
        },
    ],
    1383: [
        {
            on: ["release"],
            key: "Escape",
            run($: MovieClip) {
                $._parent?.prevFrame?.();
                if (gone($)) return;
            },
        },
    ],
    1386: [
        {
            on: ["release"],
            key: "Escape",
            run($: MovieClip) {
                $.gotoAndStop(5);
            },
        },
    ],
    1390: [
        {
            on: ["release"],
            run($: MovieClip) {
                $._parent?.startChallenge?.($);
            },
        },
    ],
    1421: [
        {
            on: ["release"],
            key: "Escape",
            run($: MovieClip) {
                if (_root._currentframe == 2) {
                    $.gotoAndStop(5);
                } else {
                    $.gotoAndStop(1);
                    safe(_root.mainMenu?.menuPages).page = -1;
                    safe(_root.mainMenu?.menuPages).fire = 30;
                }
            },
        },
    ],
    7084: [
        {
            on: ["release"],
            key: "Space",
            run($: Page) {
                if ($.page == 4) {
                } else if ($.page == 1) {
                    $.toggleSecrets?.();
                } else if ($._parent?.exitPrompt?._currentframe == 2) {
                    _root.quitGame();
                } else if ($.positionX > 0) {
                    $.page = undefined;
                } else if ($.positionX == 0) {
                    $.page = 3;
                } else if (_root.character == Character.Isaac || _root.unlocks?.[_root.character] && _root.character < 5 || _root.character == Character.Eve && _root.unlocks?.[Unlock.Eve] || _root.character == Character.Samson && _root.unlocks?.[Unlock.Samson]) {
                    _root.challengeNumber = undefined;
                    _root.fadeScreen(150);
                    if (gone($)) return;
                }
            },
        },
    ],
    7096: [
        {
            on: ["release"],
            run($: Page) {
                $.page = 2;
            },
        },
    ],
    7099: [
        {
            on: ["release"],
            run($: Page) {
                $.page = 1;
            },
        },
    ],
    7100: [
        {
            on: ["release"],
            run($: Page) {
                $.page = 5;
            },
        },
    ],
    7104: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.playSound("character_select_right.wav");
                $.gotoAndStop(3);
            },
        },
    ],
    7105: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.playSound("character_select_right.wav");
                $.gotoAndStop(1);
            },
        },
    ],
    7119: [
        {
            on: ["release"],
            run($: Page) {
                if ($._parent?.page == 3) {
                    $.chosenCharacter--;
                    _root.playSound("character_select_left.wav");
                }
            },
        },
    ],
    7120: [
        {
            on: ["release"],
            run($: Page) {
                if ($._parent?.page == 3) {
                    $.chosenCharacter++;
                    _root.playSound("character_select_right.wav");
                }
            },
        },
    ],
    7157: [
        {
            on: ["release"],
            run($: Page) {
                $.pickRandomCharacter?.();
            },
        },
    ],
    7164: [
        {
            on: ["release"],
            run($: Page) {
                if ($.page == 3) {
                    if (_root.character == Character.Isaac || _root.unlocks?.[_root.character] && _root.character < 5 || _root.character == Character.Eve && _root.unlocks?.[Unlock.Eve] || _root.character == Character.Samson && _root.unlocks?.[Unlock.Samson]) {
                        _root.challengeNumber = undefined;
                        _root.fadeScreen(150);
                        if (gone($)) return;
                    }
                }
            },
        },
    ],
    7167: [
        {
            on: ["release"],
            run($: Page) {
                if ($.page == 0) {
                    _root.canSkipCredits = true;
                    if (_root.saveFile?.data?.wins > 0) {
                        _root.gotoAndStop(21);
                        if (gone($)) return;
                    } else {
                        _root.gotoAndStop(20);
                        if (gone($)) return;
                    }
                } else {
                    $.page = 0;
                }
            },
        },
    ],
    7168: [
        {
            on: ["release"],
            run($: Page) {
                $.page = undefined;
            },
        },
    ],
    7174: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(22);
                if (gone($)) return;
            },
        },
    ],
    7180: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(23);
                if (gone($)) return;
            },
        },
    ],
    7186: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(24);
                if (gone($)) return;
            },
        },
    ],
    7191: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(9);
                if (gone($)) return;
            },
        },
    ],
    7195: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(10);
                if (gone($)) return;
            },
        },
    ],
    7199: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(11);
                if (gone($)) return;
            },
        },
    ],
    7203: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(12);
                if (gone($)) return;
            },
        },
    ],
    7207: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(13);
                if (gone($)) return;
            },
        },
    ],
    7211: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(14);
                if (gone($)) return;
            },
        },
    ],
    7215: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(15);
                if (gone($)) return;
            },
        },
    ],
    7219: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(16);
                if (gone($)) return;
            },
        },
    ],
    7223: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(17);
                if (gone($)) return;
            },
        },
    ],
    7227: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(18);
                if (gone($)) return;
            },
        },
    ],
    7231: [
        {
            on: ["release"],
            run($: MovieClip) {
                _root.gotoAndStop(19);
                if (gone($)) return;
            },
        },
    ],
    7252: [
        {
            on: ["release"],
            run($: MovieClip) {
                if (_root.withoutShell) {
                    $._parent?.exitPrompt?.gotoAndStop?.(3);
                } else {
                    $._parent?.exitPrompt?.nextFrame?.();
                }
            },
        },
    ],
    7261: [
        {
            on: ["release"],
            run($: MovieClip) {
                $.nextFrame();
            },
        },
    ],
    7266: [
        {
            on: ["release"],
            run($: Page) {
                $.toggleSecrets?.();
            },
        },
    ],
    7270: [
        {
            on: ["release"],
            run($: Page) {
                $.page = 7;
            },
        },
    ],
    7276: [
        {
            on: ["release"],
            key: "Enter",
            run($: MovieClip) {
                _root.quitGame();
            },
        },
    ],
    7277: [
        {
            on: ["release"],
            run($: MovieClip) {
                $.gotoAndStop(1);
            },
        },
    ],
    7282: [
        {
            on: ["release"],
            run($: Page) {
                $.closeRequested = true;
            },
        },
    ],
    7285: [
        {
            on: ["release"],
            key: "Left",
            run($: Page) {
                $.current = _root.mainMenu?.menuPages;
                if ($.current?.page == 1) {
                    // BUG OF THE ORIGINAL: The two arrows beside the found secrets are buttons that wait for the arrow keys, `on
                    // (keyPress)`, but the script of the page looks whether these keys are down too. The buttons of the Eternal Edition do
                    // not wait for a key any more. Effect: An arrow key goes on by two secrets instead of one, with an even number of them
                    // half of them can only be seen with the mouse.
                    if (settings.fixBugs) {
                        safe($.current).secretIndex--;
                        safe($.current).fire = 6;
                    } else {
                        safe($.current).secretIndex--;
                    }
                    _root.playSound("character_select_left.wav");
                }
            },
        },
    ],
    7286: [
        {
            on: ["release"],
            key: "Right",
            run($: Page) {
                $.current = _root.mainMenu?.menuPages;
                if ($.current?.page == 1) {
                    // Repair of mistake 110 in ORIGINAL-BUGS.md.
                    if (settings.fixBugs) {
                        safe($.current).secretIndex++;
                        safe($.current).fire = 6;
                    } else {
                        safe($.current).secretIndex++;
                    }
                    _root.playSound("character_select_right.wav");
                }
            },
        },
    ],
};
