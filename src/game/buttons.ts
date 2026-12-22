// Button handlers by character id; `$` is the clip that contains the button.
// Converted from ActionScript 2 bytecode by tools/convert.ts.
import type {ButtonScript} from "../flash/scripts";
import {SharedObject, _root, gone, mdm, safe} from "../flash";

export const buttons: Record<number, ButtonScript[]> = {
    850: [
        {
            on: ["release"],
            key: "Space",
            run($) {
                safe(_root.a).unpause = true;
            },
        },
    ],
    853: [
        {
            on: ["release"],
            key: "Escape",
            run($) {
                $.gotoAndStop(6);
            },
        },
    ],
    856: [
        {
            on: ["rollOver"],
            run($) {
                _root.showoff = $._currentframe;
            },
        },
    ],
    1056: [
        {
            on: ["release"],
            key: "Enter",
            run($) {
                $.gotoAndStop(5);
            },
        },
    ],
    1182: [
        {
            on: ["release"],
            run($) {
                _root.levz = undefined;
                _root.a?.moveon?.();
                _root.door = undefined;
                _root.gotoAndStop("menu");
                if (gone($)) return;
            },
        },
    ],
    1185: [
        {
            on: ["release"],
            key: "Space",
            run($) {
                _root.a?.moveon?.();
                _root.levz = undefined;
                _root.door = undefined;
                _root.a?.newstart?.(true);
                _root.gotoAndStop("reset");
                if (gone($)) return;
            },
        },
    ],
    1305: [
        {
            on: ["release"],
            run($) {
                $.gotoAndStop(8);
            },
        },
    ],
    1308: [
        {
            on: ["release"],
            key: "Escape",
            run($) {
                if (_root._currentframe == 2) {
                    $.gotoAndStop(2);
                } else {
                    $.gotoAndStop(1);
                    safe(_root.men?.men).pos = -1;
                    safe(_root.men?.men).fire = 30;
                }
            },
        },
    ],
    1312: [
        {
            on: ["release"],
            run($) {
                _root.doit?.($);
                _root.showit();
            },
        },
    ],
    1316: [
        {
            on: ["release"],
            run($) {
                _root.doit?.($);
                _root.showit();
            },
        },
    ],
    1322: [
        {
            on: ["release"],
            run($) {
                _root.qua("HIGH");
            },
        },
    ],
    1328: [
        {
            on: ["release"],
            run($) {
                _root.qua("MEDIUM");
            },
        },
    ],
    1334: [
        {
            on: ["release"],
            run($) {
                _root.qua("AUTO");
            },
        },
    ],
    1340: [
        {
            on: ["release"],
            run($) {
                _root.qua("LOW");
            },
        },
    ],
    1347: [
        {
            on: ["release"],
            run($) {
                _root.reser($._currentframe);
            },
        },
    ],
    1359: [
        {
            on: ["release"],
            run($) {
                _root.wiq(2);
            },
        },
    ],
    1361: [
        {
            on: ["release"],
            run($) {
                _root.wiq(true);
            },
        },
    ],
    1366: [
        {
            on: ["release"],
            run($) {
                _root.wiq(false);
            },
        },
    ],
    1370: [
        {
            on: ["release"],
            run($) {
                safe(_root.a).unpause = true;
            },
        },
    ],
    1371: [
        {
            on: ["release"],
            run($) {
                _root.levz = undefined;
                _root.a?.moveon?.();
                _root.door = undefined;
                _root.gotoAndStop("menu");
                if (gone($)) return;
            },
        },
    ],
    1376: [
        {
            on: ["release"],
            key: "Enter",
            run($) {
                _root.levz = undefined;
                _root.a?.moveon?.();
                _root.door = undefined;
                _root.gotoAndStop("menu");
                if (gone($)) return;
            },
        },
    ],
    1379: [
        {
            on: ["release"],
            key: "Escape",
            run($) {
                $.gotoAndStop(2);
            },
        },
    ],
    1382: [
        {
            on: ["release"],
            run($) {
                $.so = SharedObject.getLocal("so", "/");
                $.so?.clear?.();
                $.so?.flush?.();
                $.myAppPath = mdm.Application.path;
                mdm.FileSystem.deleteFile($.myAppPath + "serial.txt");
                _root.soz();
                $._parent?.prevFrame?.();
                if (gone($)) return;
            },
        },
    ],
    1383: [
        {
            on: ["release"],
            key: "Escape",
            run($) {
                $._parent?.prevFrame?.();
                if (gone($)) return;
            },
        },
    ],
    1386: [
        {
            on: ["release"],
            key: "Escape",
            run($) {
                $.gotoAndStop(5);
            },
        },
    ],
    1390: [
        {
            on: ["release"],
            run($) {
                $._parent?.chal?.($);
            },
        },
    ],
    1421: [
        {
            on: ["release"],
            key: "Escape",
            run($) {
                if (_root._currentframe == 2) {
                    $.gotoAndStop(5);
                } else {
                    $.gotoAndStop(1);
                    safe(_root.men?.men).pos = -1;
                    safe(_root.men?.men).fire = 30;
                }
            },
        },
    ],
    7084: [
        {
            on: ["release"],
            key: "Space",
            run($) {
                if ($.pos == 4) {
                } else if ($.pos == 1) {
                    $.achsh?.();
                } else if ($._parent?.ex?._currentframe == 2) {
                    _root.nooo();
                } else if ($.xp > 0) {
                    $.pos = undefined;
                } else if ($.xp == 0) {
                    $.pos = 3;
                } else if (_root.skiner == 0 || _root.locker?.[_root.skiner] && _root.skiner < 5 || _root.skiner == 5 && _root.locker?.[54] || _root.skiner == 6 && _root.locker?.[88]) {
                    _root.chala = undefined;
                    _root.darky(150);
                    if (gone($)) return;
                }
            },
        },
    ],
    7096: [
        {
            on: ["release"],
            run($) {
                $.pos = 2;
            },
        },
    ],
    7099: [
        {
            on: ["release"],
            run($) {
                $.pos = 1;
            },
        },
    ],
    7100: [
        {
            on: ["release"],
            run($) {
                $.pos = 5;
            },
        },
    ],
    7104: [
        {
            on: ["release"],
            run($) {
                _root.soundy("character_select_right.wav");
                $.gotoAndStop(3);
            },
        },
    ],
    7105: [
        {
            on: ["release"],
            run($) {
                _root.soundy("character_select_right.wav");
                $.gotoAndStop(1);
            },
        },
    ],
    7119: [
        {
            on: ["release"],
            run($) {
                if ($._parent?.pos == 3) {
                    $.skiner--;
                    _root.soundy("character_select_left.wav");
                }
            },
        },
    ],
    7120: [
        {
            on: ["release"],
            run($) {
                if ($._parent?.pos == 3) {
                    $.skiner++;
                    _root.soundy("character_select_right.wav");
                }
            },
        },
    ],
    7157: [
        {
            on: ["release"],
            run($) {
                $.rander?.();
            },
        },
    ],
    7164: [
        {
            on: ["release"],
            run($) {
                if ($.pos == 3) {
                    if (_root.skiner == 0 || _root.locker?.[_root.skiner] && _root.skiner < 5 || _root.skiner == 5 && _root.locker?.[54] || _root.skiner == 6 && _root.locker?.[88]) {
                        _root.chala = undefined;
                        _root.darky(150);
                        if (gone($)) return;
                    }
                }
            },
        },
    ],
    7167: [
        {
            on: ["release"],
            run($) {
                if ($.pos == 0) {
                    _root.creskip = true;
                    if (_root.so?.data?.wins > 0) {
                        _root.gotoAndStop(21);
                        if (gone($)) return;
                    } else {
                        _root.gotoAndStop(20);
                        if (gone($)) return;
                    }
                } else {
                    $.pos = 0;
                }
            },
        },
    ],
    7168: [
        {
            on: ["release"],
            run($) {
                $.pos = undefined;
            },
        },
    ],
    7174: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(22);
                if (gone($)) return;
            },
        },
    ],
    7180: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(23);
                if (gone($)) return;
            },
        },
    ],
    7186: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(24);
                if (gone($)) return;
            },
        },
    ],
    7191: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(9);
                if (gone($)) return;
            },
        },
    ],
    7195: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(10);
                if (gone($)) return;
            },
        },
    ],
    7199: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(11);
                if (gone($)) return;
            },
        },
    ],
    7203: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(12);
                if (gone($)) return;
            },
        },
    ],
    7207: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(13);
                if (gone($)) return;
            },
        },
    ],
    7211: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(14);
                if (gone($)) return;
            },
        },
    ],
    7215: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(15);
                if (gone($)) return;
            },
        },
    ],
    7219: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(16);
                if (gone($)) return;
            },
        },
    ],
    7223: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(17);
                if (gone($)) return;
            },
        },
    ],
    7227: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(18);
                if (gone($)) return;
            },
        },
    ],
    7231: [
        {
            on: ["release"],
            run($) {
                _root.gotoAndStop(19);
                if (gone($)) return;
            },
        },
    ],
    7252: [
        {
            on: ["release"],
            run($) {
                if (_root.linx) {
                    $._parent?.ex?.gotoAndStop?.(3);
                } else {
                    $._parent?.ex?.nextFrame?.();
                }
            },
        },
    ],
    7261: [
        {
            on: ["release"],
            run($) {
                $.nextFrame();
            },
        },
    ],
    7266: [
        {
            on: ["release"],
            run($) {
                $.achsh?.();
            },
        },
    ],
    7270: [
        {
            on: ["release"],
            run($) {
                $.pos = 7;
            },
        },
    ],
    7276: [
        {
            on: ["release"],
            key: "Enter",
            run($) {
                _root.nooo();
            },
        },
    ],
    7277: [
        {
            on: ["release"],
            run($) {
                $.gotoAndStop(1);
            },
        },
    ],
    7282: [
        {
            on: ["release"],
            run($) {
                $.go = true;
            },
        },
    ],
    7285: [
        {
            on: ["release"],
            run($) {
                $.trg = _root.men?.men;
                if ($.trg?.pos == 1) {
                    safe($.trg).ax--;
                    _root.soundy("character_select_left.wav");
                }
            },
        },
    ],
    7286: [
        {
            on: ["release"],
            run($) {
                $.trg = _root.men?.men;
                if ($.trg?.pos == 1) {
                    safe($.trg).ax++;
                    _root.soundy("character_select_right.wav");
                }
            },
        },
    ],
};
