// Frame scripts of all other movie clips, by character id.
// Converted from ActionScript 2 bytecode by tools/convert.ts.
import type {FrameScripts} from "../flash/scripts";
import {Key, _root, eq, gone, random, safe} from "../flash";

export const clips: Record<number, FrameScripts> = {
    // "b499"
    486: {
        1($) {
            $.stop();
        },
    },
    // "bloodsplash-teleport"
    491: {
        19($) {
            $.done = true;
        },
    },
    // "b500"
    536: {
        1($) {
            $.stop();
        },
        18($) {
            $.done = true;
        },
    },
    // "b96"
    557: {
        1($) {
            $.stop();
        },
    },
    // "b94-"
    569: {
        1($) {
            $.stop();
        },
    },
    // "b80-"
    580: {
        1($) {
            $.stop();
        },
    },
    // "p0"
    584: {
        19($) {
            $.done = true;
        },
    },
    // "necksegment2"
    586: {
        1($) {
            $._visible = false;
        },
    },
    594: {
        4($) {
            $.stop();
        },
    },
    609: {
        4($) {
            $.stop();
        },
    },
    610: {
        1($) {
            $.stop();
        },
    },
    638: {
        1($) {
            $.stop();
        },
    },
    720: {
        1($) {
            $.stop();
        },
    },
    782: {
        1($) {
            $.stop();
        },
    },
    794: {
        8($) {
            $.stop();
        },
    },
    847: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    1071: {
        1($) {
            $.gotoAndStop(_root.skiner + 1);
        },
    },
    1179: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    1299: {
        1($) {
            $.gotoAndStop(_root.unlll);
        },
    },
    1300: {
        1($) {
            $.stop();
            $.gogo = true;
        },
        87($) {
            $.nogo = false;
        },
    },
    1422: {
        1($) {
            $.itit = function itit() {
                $.f2 = true;
                $.f3 = true;
                for ($.i = 0; $.i < 20; $.i++) {
                    $.trg = this["i" + $.i];
                    $.f1 = _root.cols?.[$.i];
                    if ($.f1 > 0) {
                        $.trg?.gotoAndStop?.($.f1);
                    } else if (_root.colit > 0 && $.f2) {
                        $.f2 = false;
                        $.trg?.gotoAndStop?.(_root.colit);
                    } else if (_root.it == 11 && $.f3) {
                        $.f3 = false;
                        if (!(_root.pilc < 7)) {
                            $.trg?.gotoAndStop?.(61);
                        } else {
                            $.trg?.gotoAndStop?.(43);
                        }
                    } else {
                        safe($.trg)._visible = false;
                    }
                }
            };
            $.stop();
        },
        2($) {
            $.itit();
        },
        3($) {
            $.itit();
            safe(_root.unl).gogo = true;
        },
        5($) {
            _root.qshow();
            $.itit();
            _root.showit();
        },
        6($) {
            $.itit();
        },
        8($) {
            _root.qshow();
            $.itit();
            _root.showit();
        },
        9($) {
            $.chal = function chal(trg) {
                _root.tex = $.men?.cha?.skiner;
                safe(_root.men?.men?.cha).skiner = _root.skiner = 0;
                _root.chala = trg?.e;
                _root.darky(150);
                if (gone($)) return;
            };
            _root.lox = [0, 76, 78, 77, 79, 81, 80, 82, 83, 84, 86];
            $.lox = 4;
            if (_root.locker?.[4]) {
                $.lox = 9;
            }
            if (_root.so?.data?.icer > 0) {
                $.lox = 11;
            }
            for ($.e = 0; $.e < 11; $.e++) {
                $.trg = $["c" + $.e];
                safe($.trg).e = $.e;
                if ($.lox < $.e) {
                    $.trg?.gotoAndStop?.(3);
                } else if (_root.locker?.[_root.lox?.[$.e]]) {
                    $.trg?.gotoAndStop?.(2);
                } else {
                    $.trg?.gotoAndStop?.(1);
                }
            }
            _root.chala = 0;
        },
    },
    1429: {
        9($) {
            $._parent?.prevFrame?.();
            if (gone($)) return;
        },
    },
    1430: {
        7($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    1440: {
        83($) {
            $.stop();
            $._visible = false;
        },
    },
    // "hud"
    1441: {
        1($) {
            $._visible = false;
        },
    },
    1454: {
        41($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    // "fireblock"
    1455: {
        1($) {
            $.stop();
            $.fire = true;
        },
    },
    1458: {
        1($) {
            $.stop();
        },
    },
    1467: {
        23($) {
            $.stop();
        },
    },
    1470: {
        19($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    // "breakblock"
    1471: {
        1($) {
            $.stop();
        },
    },
    // "bloodsplash"
    1488: {
        17($) {
            $.done = true;
        },
    },
    1493: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    // "bloo"
    1494: {
        141($) {
            $.done = true;
        },
    },
    // "b13"
    1517: {
        1($) {
            $.stop();
        },
    },
    1530: {
        1($) {
            $.stop();
        },
    },
    1545: {
        1($) {
            $.stop();
        },
    },
    1574: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    1593: {
        1($) {
            $.stop();
        },
    },
    1621: {
        1($) {
            $.stop();
        },
    },
    1636: {
        1($) {
            $.stop();
        },
    },
    1651: {
        1($) {
            $.stop();
        },
    },
    1665: {
        1($) {
            $.stop();
        },
    },
    1694: {
        26($) {
            $.stop();
        },
    },
    1699: {
        1($) {
            $.stop();
        },
    },
    1705: {
        1($) {
            $.stop();
        },
    },
    1708: {
        1($) {
            $.stop();
        },
    },
    1712: {
        1($) {
            $.stop();
        },
    },
    1715: {
        1($) {
            $.stop();
        },
    },
    1735: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    1738: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    1741: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    1743: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    1744: {
        1($) {
            $.gotoAndStop($._parent?._parent?._parent?.stomps + 1);
        },
    },
    // "b3"
    1788: {
        1($) {
            $.stop();
        },
        22($) {
            $.cacheAsBitmap = true;
        },
        33($) {
            $.cacheAsBitmap = true;
        },
        39($) {
            $.cacheAsBitmap = true;
        },
        40($) {
            $.cacheAsBitmap = false;
        },
        51($) {
            $.cacheAsBitmap = true;
        },
        52($) {
            $.cacheAsBitmap = false;
        },
        74($) {
            $.cacheAsBitmap = true;
        },
        75($) {
            $.cacheAsBitmap = false;
        },
        77($) {
            $.cacheAsBitmap = true;
        },
        94($) {
            $.cacheAsBitmap = true;
        },
        95($) {
            $.cacheAsBitmap = false;
        },
        97($) {
            $.cacheAsBitmap = true;
        },
        126($) {
            $.cacheAsBitmap = true;
        },
        127($) {
            $.cacheAsBitmap = false;
        },
        130($) {
            $.cacheAsBitmap = true;
        },
        132($) {
            $.cacheAsBitmap = true;
        },
        134($) {
            $.cacheAsBitmap = true;
        },
        135($) {
            $.cacheAsBitmap = false;
        },
        148($) {
            $.cacheAsBitmap = true;
        },
        149($) {
            $.cacheAsBitmap = false;
        },
    },
    // "b2"
    1838: {
        1($) {
            $.stop();
        },
        18($) {
            $.done = true;
        },
    },
    1841: {
        192($) {
            $.done = true;
        },
    },
    // "b9"
    1851: {
        1($) {
            $.stop();
        },
        18($) {
            $.done = true;
        },
    },
    // "gibs-red"
    1855: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    // "b8"
    1865: {
        1($) {
            $.stop();
        },
        18($) {
            $.done = true;
        },
    },
    1884: {
        15($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    // "b74"
    1906: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    1910: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    // "b7"
    1911: {
        1($) {
            $.stop();
        },
        18($) {
            $.done = true;
        },
    },
    // "b54"
    1922: {
        1($) {
            $.stop();
        },
    },
    1927: {
        1($) {
            $.stop();
        },
    },
    1946: {
        35($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    1952: {
        1($) {
            $.stop();
        },
    },
    1976: {
        35($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    1984: {
        1($) {
            $.stop();
        },
    },
    2002: {
        35($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    2011: {
        1($) {
            if ($._parent?._parent?._parent?._parent?.s != 4) {
                $._visible = false;
            }
        },
    },
    2021: {
        1($) {
            $.stop();
        },
    },
    2038: {
        26($) {
            _root.soundy("Fetus_Land_1.wav", 100);
        },
        35($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    2039: {
        59($) {
            safe($._parent?._parent).dones = true;
            $._parent?.gotoAndStop?.(3);
            if (gone($)) return;
        },
    },
    2065: {
        20($) {
            $.stop();
        },
    },
    2072: {
        22($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    2083: {
        20($) {
            $.stop();
        },
    },
    2088: {
        22($) {
            $._parent?.gotoAndStop?.(5);
            if (gone($)) return;
        },
    },
    2113: {
        20($) {
            $.stop();
        },
    },
    2125: {
        19($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    2157: {
        35($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    2168: {
        1($) {
            _root.a?.sloter?.($);
        },
    },
    2172: {
        1($) {
            _root.a?.sloter?.($);
        },
    },
    2175: {
        1($) {
            _root.a?.sloter?.($);
        },
    },
    2206: {
        1($) {
            _root.a?.sloter?.($);
        },
    },
    2207: {
        41($) {
            $.stop();
        },
    },
    2221: {
        37($) {
            $.stop();
        },
    },
    2225: {
        1($) {
            $.stop();
        },
    },
    2232: {
        1($) {
            $.stop();
        },
    },
    2236: {
        61($) {
            safe($._parent?._parent?._parent).done = true;
        },
    },
    2239: {
        1($) {
            $.stop();
        },
    },
    2246: {
        1($) {
            $.stop();
        },
    },
    2261: {
        1($) {
            $.stop();
        },
    },
    2302: {
        1($) {
            $.stop();
        },
    },
    2307: {
        1($) {
            $.stop();
        },
    },
    2312: {
        1($) {
            $.stop();
        },
    },
    2404: {
        1($) {
            $.stop();
        },
    },
    2442: {
        1($) {
            $.stop();
        },
    },
    2459: {
        1($) {
            $.stop();
            $.stop();
        },
    },
    2468: {
        1($) {
            $.stop();
        },
    },
    2593: {
        1($) {
            $.stop();
        },
    },
    2606: {
        1($) {
            $.stop();
        },
    },
    2615: {
        1($) {
            $.stop();
        },
    },
    2624: {
        1($) {
            $.stop();
        },
    },
    2633: {
        1($) {
            $.stop();
        },
    },
    2642: {
        1($) {
            $.stop();
        },
    },
    2651: {
        1($) {
            $.stop();
        },
    },
    2660: {
        1($) {
            $.stop();
        },
    },
    2670: {
        1($) {
            $.stop();
        },
        5($) {
            $.stop();
        },
    },
    2687: {
        1($) {
            $.stop();
        },
    },
    2696: {
        1($) {
            $.stop();
        },
    },
    2705: {
        1($) {
            $.stop();
        },
    },
    2714: {
        1($) {
            $.stop();
        },
    },
    2731: {
        1($) {
            $.stop();
        },
    },
    2741: {
        1($) {
            $.stop();
        },
    },
    2750: {
        1($) {
            $.stop();
        },
    },
    2759: {
        1($) {
            $.stop();
        },
    },
    2785: {
        1($) {
            $.stop();
        },
    },
    2794: {
        1($) {
            $.stop();
        },
    },
    2803: {
        1($) {
            $.stop();
        },
        5($) {
            $.stop();
        },
    },
    2812: {
        1($) {
            $.stop();
        },
    },
    2821: {
        1($) {
            $.stop();
        },
    },
    2830: {
        1($) {
            $.stop();
        },
    },
    2850: {
        1($) {
            $.stop();
        },
    },
    2859: {
        1($) {
            $.stop();
        },
    },
    2868: {
        1($) {
            $.stop();
        },
    },
    2881: {
        1($) {
            $.stop();
        },
    },
    2894: {
        1($) {
            $.stop();
        },
    },
    2903: {
        1($) {
            $.stop();
        },
    },
    2912: {
        1($) {
            $.stop();
        },
    },
    2951: {
        1($) {
            $.stop();
        },
    },
    2960: {
        1($) {
            $.stop();
        },
    },
    2969: {
        1($) {
            $.stop();
        },
    },
    2978: {
        1($) {
            $.stop();
        },
    },
    2987: {
        1($) {
            $.stop();
        },
    },
    2996: {
        1($) {
            $.stop();
        },
    },
    3005: {
        1($) {
            $.stop();
        },
    },
    3014: {
        1($) {
            $.stop();
        },
    },
    3023: {
        1($) {
            $.stop();
        },
        5($) {
            $.stop();
        },
    },
    3032: {
        1($) {
            $.stop();
        },
    },
    3041: {
        1($) {
            $.stop();
        },
    },
    3050: {
        1($) {
            $.stop();
        },
    },
    3059: {
        1($) {
            $.stop();
        },
    },
    3068: {
        1($) {
            $.stop();
        },
    },
    3069: {
        1($) {
            $.stop();
        },
    },
    3077: {
        1($) {
            _root.a?.gish?.($, 2);
        },
    },
    3087: {
        1($) {
            _root.a?.gish?.($, 2);
        },
    },
    3157: {
        1($) {
            $.stop();
        },
    },
    3163: {
        1($) {
            $.gotoAndStop(Math.min(8, _root.a?.sk));
        },
    },
    3164: {
        1($) {
            $.stop();
        },
        56($) {
            _root.a?.nextcha?.();
        },
    },
    3168: {
        1($) {
            $.stop();
        },
    },
    3355: {
        20($) {
            $.gotoAndPlay(1);
        },
        21($) {
            $.stop();
        },
    },
    3371: {
        49($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    3374: {
        17($) {
            $.stop();
        },
    },
    3406: {
        93($) {
            $._parent?.gotoAndStop?.(6);
            if (gone($)) return;
            safe($._parent?._parent).dones = true;
        },
    },
    // "b4"
    3407: {
        1($) {
            $.stop();
        },
    },
    3424: {
        9($) {
            $.now = true;
        },
    },
    3431: {
        16($) {
            $.now = true;
        },
    },
    3432: {
        16($) {
            $.now = true;
        },
    },
    3433: {
        16($) {
            $.now = true;
        },
    },
    3434: {
        5($) {
            $.now = true;
        },
        8($) {
            if (_root.a?.ball?.length < 15) {
                $.now = true;
            }
        },
    },
    3435: {
        18($) {
            $.now = true;
        },
    },
    // "b20"
    3462: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b17"
    3467: {
        1($) {
            $.stop();
        },
    },
    // "b11"
    3483: {
        1($) {
            $.stop();
        },
    },
    // "b90"
    3495: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    3503: {
        1($) {
            $.stop();
        },
    },
    // "b91"
    3505: {
        1($) {
            $.stop();
        },
    },
    // "b92"
    3510: {
        1($) {
            $.stop();
        },
    },
    // "b93"
    3520: {
        1($) {
            $.stop();
        },
    },
    3599: {
        1($) {
            $.stop();
        },
    },
    3613: {
        1($) {
            $.stop();
        },
    },
    3628: {
        1($) {
            $.stop();
        },
    },
    3640: {
        1($) {
            $.stop();
        },
    },
    // "b86"
    3645: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b94"
    3659: {
        1($) {
            $.stop();
        },
    },
    // "b85"
    3670: {
        1($) {
            $.stop();
        },
    },
    3672: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3675: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3680: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3683: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3687: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3691: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    // "b101"
    3694: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    3697: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3702: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3705: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3708: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3729: {
        1($) {
            $.stop();
            if (_root.altsat && !eq(_root.lev, _root.bossl)) {
                $.gotoAndStop(2);
            }
        },
    },
    3788: {
        1($) {
            if (_root.locker?.[45]) {
                $.gotoAndStop(2);
            } else {
                $.gotoAndStop(1);
            }
        },
    },
    3792: {
        9($) {
            $.stop();
        },
    },
    3796: {
        1($) {
            $._parent?.veins?.gotoAndPlay?.(1);
        },
    },
    3797: {
        7($) {
            $._parent?.veins?.gotoAndPlay?.(1);
        },
        14($) {
            $.stop();
        },
    },
    3835: {
        1($) {
            $.stop();
        },
    },
    // "b52"
    3853: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    3890: {
        15($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    3906: {
        1($) {
            _root.a?.horsch?.($);
        },
    },
    3940: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3945: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3948: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3951: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3954: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3957: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3963: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3967: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3968: {
        37($) {
            $.gotoAndStop($._currentframe - 2);
        },
    },
    3971: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    3972: {
        27($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    3993: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4022: {
        33($) {
            $._parent?.gotoAndStop?.(11);
            if (gone($)) return;
        },
    },
    4049: {
        27($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    4059: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4062: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4065: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4069: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4072: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4076: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4079: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4084: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    // "b43"
    4088: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    4096: {
        24($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    4103: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4106: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4110: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4111: {
        1($) {
            $.onEnterFrame = function onEnterFrame() {
                if (_root.slugeye < 1) {
                    $.gotoAndStop(10 - _root.slugeye);
                } else {
                    $.gotoAndStop(_root.slugeye);
                }
            };
            if (_root.slugeye < 1) {
                $.gotoAndStop(10 - _root.slugeye);
            } else {
                $.gotoAndStop(_root.slugeye);
            }
        },
    },
    4113: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4118: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4121: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4126: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4129: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4136: {
        33($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    // "b68"
    4140: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    4142: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4147: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4154: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4159: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4165: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    // "b67"
    4168: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b51"
    4180: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    4182: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4185: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4188: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4191: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4197: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4200: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4206: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4210: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    // "b69"
    4212: {
        1($) {
            $.stop();
        },
    },
    4215: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4220: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4225: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    // "b71"
    4227: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    4233: {
        1($) {
            $.stop();
        },
    },
    4235: {
        9($) {
            $.doit = true;
        },
    },
    4236: {
        8($) {
            $.doit = true;
        },
        10($) {
            $.doit = true;
        },
        13($) {
            $.doit = true;
        },
        15($) {
            $.doit = true;
        },
        17($) {
            $.doit = true;
        },
        19($) {
            $.doit = true;
        },
        21($) {
            $.doit = true;
        },
        23($) {
            $.doit = true;
        },
    },
    // "b60"
    4238: {
        1($) {
            $.stop();
        },
    },
    // "b59"
    4261: {
        1($) {
            $.stop();
        },
    },
    // "b56"
    4270: {
        1($) {
            $.stop();
        },
    },
    4289: {
        1($) {
            $.stop();
        },
    },
    // "b53"
    4294: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    4308: {
        1($) {
            $.stop();
        },
    },
    4312: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4316: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4320: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4324: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4329: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4333: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4336: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4341: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4352: {
        1($) {
            _root.a?.gish?.($, true);
        },
    },
    4357: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4361: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4363: {
        18($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    // "b58"
    4382: {
        1($) {
            $.stop();
        },
    },
    // "b57"
    4391: {
        1($) {
            $.stop();
        },
    },
    4395: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4399: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4403: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4407: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4411: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4415: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4419: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4423: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4427: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4431: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4435: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4439: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4443: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4447: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4451: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4452: {
        1($) {
            $.stop();
        },
    },
    4456: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4460: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4466: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    4467: {
        22($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    4468: {
        22($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    4469: {
        22($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    4483: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b44"
    4485: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b55"
    4535: {
        1($) {
            $.stop();
        },
    },
    // "b39"
    4604: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b40"
    4610: {
        1($) {
            $.stop();
        },
    },
    4614: {
        26($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    // "locktile"
    4615: {
        1($) {
            $.stop();
        },
    },
    // "b32"
    4623: {
        1($) {
            $.stop();
        },
    },
    // "necksegment"
    4629: {
        1($) {
            $._visible = false;
        },
    },
    4640: {
        1($) {
            $.stop();
        },
    },
    // "b35"
    4655: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    4690: {
        1($) {
            $.stop();
        },
    },
    4695: {
        1($) {
            $.stop();
        },
    },
    // "b41"
    4699: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b34"
    4710: {
        1($) {
            $.stop();
        },
    },
    4714: {
        1($) {
            $.stop();
        },
    },
    4728: {
        50($) {
            _root.soundy("death_reverse.wav");
        },
        74($) {
            safe($._parent).hp += 15;
            safe($._parent).outway = false;
        },
    },
    4738: {
        50($) {
            _root.soundy("death_reverse.wav");
        },
        74($) {
            safe($._parent).hp += 15;
            safe($._parent).outway = false;
        },
    },
    // "b24"
    4739: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b87"
    4764: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b25"
    4773: {
        1($) {
            $.stop();
        },
    },
    // "b31"
    4791: {
        1($) {
            $.stop();
        },
    },
    // "b26"
    4802: {
        1($) {
            $.stop();
        },
    },
    4806: {
        1($) {
            $._visible = false;
        },
    },
    4808: {
        9($) {
            $.open = true;
        },
        55($) {
            $.open = false;
        },
        62($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    4809: {
        9($) {
            $.open = true;
        },
        55($) {
            $.open = false;
        },
        62($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    // "b27"
    4810: {
        1($) {
            $.stop();
        },
    },
    4832: {
        6($) {
            $.stop();
        },
    },
    // "b23"
    4833: {
        1($) {
            $.stop();
        },
    },
    // "egg"
    4839: {
        1($) {
            $.stop();
            $.egg = true;
        },
    },
    // "b21"
    4847: {
        1($) {
            $.stop();
        },
    },
    4851: {
        1($) {
            $.stop();
        },
    },
    4857: {
        1($) {
            $.stop();
        },
    },
    // "b22"
    4859: {
        1($) {
            $.stop();
        },
    },
    // "b61"
    4872: {
        1($) {
            $.stop();
        },
    },
    // "b80"
    4904: {
        1($) {
            $.stop();
        },
    },
    4918: {
        1($) {
            $.stop();
        },
    },
    // "b16"
    4932: {
        1($) {
            $.stop();
        },
    },
    // "b29"
    4935: {
        1($) {
            $.stop();
        },
    },
    // "b14"
    4990: {
        1($) {
            $.stop();
        },
    },
    // "b12"
    5024: {
        1($) {
            $.stop();
        },
    },
    5043: {
        1($) {
            $.stop();
        },
    },
    // "b10"
    5051: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b18"
    5053: {
        1($) {
            $.stop();
        },
    },
    // "b46"
    5070: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b38"
    5080: {
        1($) {
            $.stop();
        },
    },
    5083: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5087: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5091: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5094: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5105: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5108: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5111: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5114: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5130: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5131: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5132: {
        17($) {
            $.stop();
        },
    },
    5140: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5151: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5154: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5159: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5164: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5169: {
        1($) {
            _root.a?.gish?.($, true);
        },
    },
    5177: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5180: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5183: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5186: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5189: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5194: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5199: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5203: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    5207: {
        1($) {
            _root.a?.gish?.($);
        },
    },
    // "b100"
    5209: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    5218: {
        1($) {
            $.stop();
        },
    },
    5228: {
        1($) {
            $.stop();
        },
    },
    5229: {
        7($) {
            if (_root.a?.altboss) {
                $.d?.gotoAndStop?.(5);
            }
        },
    },
    5231: {
        7($) {
            if (_root.a?.altboss) {
                $.d?.d?.gotoAndStop?.(5);
            }
        },
    },
    // "b19"
    5232: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    5242: {
        23($) {
            $.stop();
        },
    },
    // "breakblock4"
    5243: {
        1($) {
            $.stop();
        },
    },
    5252: {
        1($) {
            $.stop();
        },
    },
    5261: {
        1($) {
            $.stop();
        },
    },
    // "b50"
    5269: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    5274: {
        1($) {
            $.stop();
        },
    },
    // "b48"
    5280: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    5286: {
        1($) {
            $.stop();
        },
    },
    // "b47"
    5302: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    // "b49"
    5313: {
        1($) {
            $.stop();
            $.h?.stop?.();
        },
    },
    5418: {
        1($) {
            $.stop();
        },
    },
    5444: {
        1($) {
            $.stop();
        },
    },
    5467: {
        1($) {
            $.stop();
        },
    },
    5506: {
        1($) {
            _root.a?.horsch?.($);
        },
    },
    5507: {
        1($) {
            $.stop();
        },
    },
    5510: {
        1($) {
            $.stop();
        },
    },
    5514: {
        1($) {
            $.stop();
        },
    },
    5590: {
        1($) {
            $.stop();
        },
    },
    5591: {
        1($) {
            $.stop();
        },
    },
    5595: {
        1($) {
            _root.a?.horsch?.($);
        },
    },
    5639: {
        42($) {
            $.stop();
        },
    },
    5641: {
        42($) {
            $.stop();
        },
    },
    5642: {
        42($) {
            $.stop();
        },
    },
    5643: {
        42($) {
            $.stop();
        },
    },
    5646: {
        42($) {
            $.stop();
        },
    },
    5647: {
        42($) {
            $.stop();
        },
    },
    5650: {
        42($) {
            $.stop();
        },
    },
    5651: {
        42($) {
            $.stop();
        },
    },
    5683: {
        78($) {
            $.stop();
        },
    },
    5687: {
        78($) {
            $.stop();
        },
    },
    5691: {
        78($) {
            $.stop();
        },
    },
    5695: {
        78($) {
            $.stop();
        },
    },
    5699: {
        78($) {
            $.stop();
        },
    },
    5703: {
        78($) {
            $.stop();
        },
    },
    5707: {
        78($) {
            $.stop();
        },
    },
    5709: {
        78($) {
            $.stop();
        },
    },
    5816: {
        20($) {
            $.stop();
        },
    },
    5817: {
        20($) {
            $.stop();
        },
    },
    5818: {
        21($) {
            $.stop();
        },
    },
    5819: {
        20($) {
            $.stop();
        },
    },
    5820: {
        20($) {
            $.stop();
        },
    },
    5821: {
        20($) {
            $.stop();
        },
    },
    5822: {
        21($) {
            $.stop();
        },
    },
    5823: {
        20($) {
            $.stop();
        },
    },
    // "b1"
    5825: {
        1($) {
            $.stop();
        },
    },
    5832: {
        23($) {
            $.stop();
        },
    },
    5835: {
        19($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    // "breakblock2"
    5836: {
        1($) {
            $.stop();
        },
    },
    5843: {
        23($) {
            $.stop();
        },
    },
    // "breakblock3"
    5844: {
        1($) {
            $.stop();
        },
    },
    5845: {
        1($) {
            $.stop();
            $.fire = true;
        },
    },
    5852: {
        18($) {
            $.stop();
        },
    },
    5909: {
        1($) {
            if (_root.locker?.[105]) {
                $.gotoAndStop(16);
            } else if (_root.locker?.[90]) {
                $.gotoAndStop(14);
            } else if (_root.so?.data?.wins > 200) {
                $.gotoAndStop(15);
            } else if (_root.locker?.[75]) {
                $.gotoAndStop(13);
            } else if (_root.locker?.[53]) {
                $.gotoAndStop(7);
            } else if (_root.so?.data?.icer > 0) {
                $.gotoAndStop(Math.min(12, 7 + _root.so?.data?.icer));
            } else if (_root.locker?.[41]) {
                $.gotoAndStop(6);
            } else if (_root.locker?.[45]) {
                $.gotoAndStop(5);
            } else if (_root.locker?.[42]) {
                $.gotoAndStop(4);
            } else if (_root.locker?.[3]) {
                $.gotoAndStop(3);
            } else if (_root.locker?.[4]) {
                $.gotoAndStop(2);
            } else {
                $.gotoAndStop(1);
            }
        },
    },
    6023: {
        1($) {
            $.gotoAndStop(_root.skiner + 1);
        },
    },
    6047: {
        1766($) {
            _root.gotoAndStop("menu");
            if (gone($)) return;
        },
    },
    6082: {
        2940($) {
            _root.gotoAndStop("menu");
            if (gone($)) return;
        },
    },
    6174: {
        1($) {
            $.gotoAndStop(_root.bosss);
        },
    },
    6218: {
        1($) {
            $.gotoAndStop(_root.bosss);
        },
    },
    6251: {
        1($) {
            $.gotoAndStop((_root.lev + _root.lev * _root.lev + _root.lev * _root.lev * _root.lev) % $._totalframes + 1);
        },
    },
    6259: {
        1($) {
            $.gotoAndStop((_root.lev + _root.lev * _root.lev + _root.lev * _root.lev * _root.lev) % $._totalframes + 1);
        },
    },
    6281: {
        1($) {
            $.gotoAndStop((_root.lev + _root.lev * _root.lev + _root.lev * _root.lev * _root.lev) % $._totalframes + 1);
        },
    },
    6297: {
        1($) {
            $.gotoAndStop((_root.lev + _root.lev * _root.lev + _root.lev * _root.lev * _root.lev) % $._totalframes + 1);
        },
    },
    6299: {
        1($) {
            $.gotoAndStop((_root.lev + _root.lev * _root.lev + _root.lev * _root.lev * _root.lev) % $._totalframes + 1);
        },
    },
    6303: {
        1($) {
            $.gotoAndStop((_root.lev + _root.lev * _root.lev + _root.lev * _root.lev * _root.lev) % $._totalframes + 1);
        },
    },
    6314: {
        1($) {
            $.stop();
        },
    },
    6325: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    6336: {
        1($) {
            $.stop();
        },
    },
    6341: {
        1($) {
            $.stop();
        },
    },
    6365: {
        1($) {
            $.stop();
        },
    },
    6375: {
        1($) {
            $.stop();
        },
    },
    6400: {
        1($) {
            $.stop();
        },
    },
    6405: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    6417: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    6422: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    6427: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    6466: {
        1($) {
            $.stop();
        },
    },
    6471: {
        9($) {
            $.stop();
        },
    },
    6472: {
        14($) {
            _root.soundy("Door_Heavy_Close.mp", 100);
        },
        23($) {
            $.stop();
        },
    },
    6477: {
        8($) {
            $.stop();
        },
    },
    6480: {
        20($) {
            $.stop();
        },
    },
    6481: {
        1($) {
            safe($.k)._rotation = -$._parent?._rotation - 90;
        },
        27($) {
            $.stop();
        },
    },
    6482: {
        11($) {
            $.stop();
        },
    },
    6493: {
        19($) {
            $.stop();
        },
    },
    6494: {
        11($) {
            $.stop();
        },
    },
    6499: {
        42($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    6515: {
        22($) {
            $.stop();
        },
    },
    6533: {
        1($) {
            if (_root.altch == 2) {
                $.gotoAndStop(3);
            } else if (_root.altch) {
                $.gotoAndStop(2);
            } else {
                $.gotoAndStop(1);
            }
        },
    },
    6534: {
        7($) {
            _root.soundy("Door_Heavy_Open.mp", 100);
        },
        21($) {
            $.stop();
        },
    },
    6535: {
        5($) {
            _root.soundy("Door_Heavy_Close.mp", 100);
        },
        11($) {
            $.stop();
        },
    },
    6540: {
        1($) {
            safe($.k)._rotation = -$._parent?._rotation - 90;
        },
        27($) {
            $.stop();
        },
    },
    6541: {
        14($) {
            _root.soundy("Door_Heavy_Close.mp", 100);
        },
        23($) {
            $.stop();
        },
    },
    6542: {
        9($) {
            $.stop();
        },
    },
    6545: {
        9($) {
            $.stop();
        },
    },
    6546: {
        14($) {
            _root.soundy("Door_Heavy_Close.mp", 100);
        },
        23($) {
            $.stop();
        },
    },
    6549: {
        42($) {
            $._parent?.nextFrame?.();
            if (gone($)) return;
        },
    },
    6550: {
        1($) {
            $.stop();
        },
    },
    6589: {
        1($) {
            _root.a?.spawnb?.($, -9);
        },
    },
    6591: {
        1($) {
            for ($.e = 0; $.e < 100; $.e++) {
                if (eq($._name, "a" + $.e)) {
                    _root.a?.spawnb?.($, $.e / 100);
                    $.e = 101;
                }
            }
        },
    },
    6593: {
        1($) {
            _root.a?.spawnb?.($, 1);
        },
    },
    6595: {
        1($) {
            _root.a?.spawnb?.($, 1.5);
        },
    },
    6597: {
        1($) {
            _root.a?.spawnb?.($, -1);
        },
    },
    6599: {
        1($) {
            _root.a?.spawnb?.($, -3);
        },
    },
    6601: {
        1($) {
            _root.a?.spawnb?.($, -4);
        },
    },
    6603: {
        1($) {
            _root.a?.spawnb?.($, -5);
        },
    },
    6605: {
        1($) {
            for ($.e = 0; $.e < 50; $.e++) {
                if (eq($._name, "a" + $.e)) {
                    $.f1 = true;
                    _root.a?.spawnb?.($, -$.e * 0.01);
                }
            }
            if (!$.f1) {
                _root.a?.spawnb?.($, -0.01);
            }
        },
    },
    6609: {
        1($) {
            $.stop();
        },
    },
    6610: {
        1($) {
            _root.a?.spawnb?.($, -2);
        },
    },
    6611: {
        1($) {
            _root.a?.spawnb?.($, 1.4);
        },
    },
    6612: {
        1($) {
            _root.a?.spawnb?.($, -20);
        },
    },
    6613: {
        1($) {
            _root.a?.spawnb?.($, -68);
        },
    },
    6615: {
        1($) {
            _root.a?.spawnb?.($, -7);
        },
    },
    6616: {
        1($) {
            _root.a?.spawnb?.($, -71);
        },
    },
    6618: {
        1($) {
            _root.a?.spawnb?.($, -6);
        },
    },
    6619: {
        1($) {
            _root.a?.spawnb?.($, -52);
        },
    },
    6621: {
        1($) {
            _root.a?.spawnb?.($, -10);
        },
    },
    6625: {
        1($) {
            _root.a?.spawnb?.($, -13);
        },
    },
    6626: {
        1($) {
            _root.a?.spawnb?.($, -12);
        },
    },
    6628: {
        1($) {
            for ($.e = 0; $.e < 20; $.e++) {
                if (eq($._name, "a" + $.e)) {
                    $.f1 = true;
                    _root.a?.spawnb?.($, -$.e * 0.01);
                }
            }
            if (!$.f1) {
                _root.a?.spawnb?.($, 3);
            }
        },
    },
    6630: {
        1($) {
            _root.a?.spawnb?.($, 1.3);
        },
    },
    6631: {
        1($) {
            _root.a?.spawnb?.($, -14);
        },
    },
    6632: {
        1($) {
            _root.a?.spawnb?.($, -18);
        },
    },
    6633: {
        1($) {
            _root.a?.spawnb?.($, -17);
        },
    },
    6634: {
        1($) {
            _root.a?.spawnb?.($, -22);
        },
    },
    6635: {
        1($) {
            _root.a?.spawnb?.($, -16);
        },
    },
    6636: {
        1($) {
            _root.a?.spawnb?.($, -64);
        },
    },
    6637: {
        1($) {
            _root.a?.spawnb?.($, -78);
        },
    },
    6638: {
        1($) {
            _root.a?.spawnb?.($, -15);
        },
    },
    6639: {
        1($) {
            _root.a?.spawnb?.($, -25);
        },
    },
    6640: {
        1($) {
            _root.a?.spawnb?.($, -32);
        },
    },
    6641: {
        1($) {
            _root.a?.spawnb?.($, -63);
        },
    },
    6643: {
        1($) {
            for ($.e = 0; $.e < 20; $.e++) {
                if (eq($._name, "a" + $.e)) {
                    $.f1 = true;
                    _root.a?.spawnb?.($, -$.e * 0.01);
                }
            }
            if (!$.f1) {
                _root.a?.spawnb?.($, 1.93);
            }
        },
    },
    6644: {
        1($) {
            _root.a?.spawnb?.($, -26);
        },
    },
    6647: {
        1($) {
            _root.a?.spawnb?.($, -21);
        },
    },
    6648: {
        1($) {
            _root.a?.spawnb?.($, -23);
        },
    },
    6649: {
        1($) {
            _root.a?.spawnb?.($, -33);
        },
    },
    6650: {
        1($) {
            _root.a?.spawnb?.($, 4);
        },
    },
    6651: {
        1($) {
            _root.a?.spawnb?.($, -31);
        },
    },
    6652: {
        1($) {
            _root.a?.spawnb?.($, -30);
        },
    },
    6653: {
        1($) {
            _root.a?.spawnb?.($, -67);
        },
    },
    6654: {
        1($) {
            _root.a?.spawnb?.($, -46);
        },
    },
    6655: {
        1($) {
            _root.a?.spawnb?.($, -29);
        },
    },
    6656: {
        1($) {
            _root.a?.spawnb?.($, -35);
        },
    },
    6658: {
        1($) {
            _root.a?.spawnb?.($, -19);
        },
    },
    6659: {
        1($) {
            _root.a?.spawnb?.($, -48);
        },
    },
    6662: {
        1($) {
            _root.a?.spawnb?.($, -49);
        },
    },
    6664: {
        1($) {
            _root.a?.spawnb?.($, -11);
        },
    },
    6665: {
        1($) {
            _root.a?.spawnb?.($, -70);
        },
    },
    6666: {
        1($) {
            _root.a?.spawnb?.($, -44);
        },
    },
    6667: {
        1($) {
            _root.a?.spawnb?.($, -47);
        },
    },
    6668: {
        1($) {
            _root.a?.spawnb?.($, -50);
        },
    },
    6669: {
        1($) {
            _root.a?.spawnb?.($, -51);
        },
    },
    6670: {
        1($) {
            _root.a?.spawnb?.($, -62);
        },
    },
    6671: {
        1($) {
            _root.a?.spawnb?.($, -66);
        },
    },
    6672: {
        1($) {
            _root.a?.spawnb?.($, -40);
        },
    },
    6673: {
        1($) {
            _root.a?.spawnb?.($, -37);
        },
    },
    6674: {
        1($) {
            _root.a?.spawnb?.($, -38);
        },
    },
    6675: {
        1($) {
            _root.a?.spawnb?.($, -39);
        },
    },
    6676: {
        1($) {
            _root.a?.spawnb?.($, -60);
        },
    },
    6677: {
        1($) {
            _root.a?.spawnb?.($, -42);
        },
    },
    6678: {
        1($) {
            _root.a?.spawnb?.($, -58);
        },
    },
    6679: {
        1($) {
            _root.a?.spawnb?.($, -59);
        },
    },
    6682: {
        1($) {
            _root.a?.spawnb?.($, -41);
        },
    },
    6683: {
        1($) {
            _root.a?.spawnb?.($, -74);
        },
    },
    6685: {
        1($) {
            _root.a?.spawnb?.($, -34);
        },
    },
    6686: {
        1($) {
            _root.a?.spawnb?.($, -54);
        },
    },
    6687: {
        1($) {
            _root.a?.spawnb?.($, -57);
        },
    },
    6688: {
        1($) {
            _root.a?.spawnb?.($, -56);
        },
    },
    6689: {
        1($) {
            _root.a?.spawnb?.($, -55);
        },
    },
    6690: {
        1($) {
            _root.a?.spawnb?.($, -73);
        },
    },
    6691: {
        1($) {
            _root.a?.spawnb?.($, -72);
        },
    },
    6694: {
        1($) {
            _root.a?.spawnb?.($, -43);
        },
    },
    6696: {
        1($) {
            _root.a?.spawnb?.($, -27);
        },
    },
    6698: {
        1($) {
            _root.a?.spawnb?.($, -36);
        },
    },
    6699: {
        1($) {
            _root.a?.spawnb?.($, -53);
        },
    },
    6700: {
        1($) {
            _root.a?.spawnb?.($, -69);
        },
    },
    6701: {
        1($) {
            _root.a?.spawnb?.($, -75);
        },
    },
    6702: {
        1($) {
            _root.a?.spawnb?.($, -65);
        },
    },
    6711: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    6718: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    6727: {
        1($) {
            _root.a?.spawnb?.($, -90);
        },
    },
    6728: {
        1($) {
            _root.a?.spawnb?.($, -91);
        },
    },
    6729: {
        1($) {
            _root.a?.spawnb?.($, -88);
        },
    },
    6730: {
        1($) {
            _root.a?.spawnb?.($, -93);
        },
    },
    6731: {
        1($) {
            _root.a?.spawnb?.($, -92);
        },
    },
    6734: {
        1($) {
            _root.a?.spawnb?.($, -76);
        },
    },
    6736: {
        1($) {
            _root.a?.spawnb?.($, 1.94);
        },
    },
    6737: {
        1($) {
            _root.a?.spawnb?.($, -85);
        },
    },
    6738: {
        1($) {
            _root.a?.spawnb?.($, 1.41);
        },
    },
    6741: {
        1($) {
            _root.a?.spawnb?.($, -77);
        },
    },
    6743: {
        1($) {
            _root.a?.spawnb?.($, 1.495);
        },
    },
    6744: {
        1($) {
            _root.a?.spawnb?.($, -79);
        },
    },
    6745: {
        1($) {
            _root.a?.spawnb?.($, -80);
        },
    },
    6748: {
        1($) {
            _root.a?.spawnb?.($, -84);
        },
    },
    6749: {
        1($) {
            _root.a?.spawnb?.($, -83);
        },
    },
    6750: {
        1($) {
            _root.a?.spawnb?.($, -82);
        },
    },
    6751: {
        1($) {
            _root.a?.spawnb?.($, -81);
        },
    },
    6759: {
        1($) {
            _root.a?.spawnb?.($, 1.49);
        },
    },
    6762: {
        1($) {
            _root.a?.spawnb?.($, 1.4955);
        },
    },
    6764: {
        1($) {
            _root.a?.spawnb?.($, -10);
        },
    },
    6771: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6775: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6779: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6783: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6787: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6790: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6794: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6798: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6802: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6806: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6818: {
        34($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6822: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6826: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6831: {
        32($) {
            $._parent?.gotoAndStop?.(1);
            if (gone($)) return;
        },
    },
    6832: {
        1($) {
            $.stop();
        },
    },
    6834: {
        124($) {
            $.stop();
            $._visible = false;
        },
    },
    6840: {
        1($) {
            _root.tex = $.f1 = Math.round(_root.chaps / 2);
            $.gotoAndStop($.f1);
        },
    },
    6853: {
        1($) {
            $.gotoAndStop(_root.skiner + 1);
        },
    },
    7063: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    7064: {
        1($) {
            _root.soundy("levelbumper.mp3", 100);
        },
        2($) {
            if (_root.locker?.[4]) {
                $.f1?.gotoAndStop?.(2);
            } else {
                $.f1?.gotoAndStop?.(1);
            }
            $.f2?.gotoAndStop?.(_root.chaps);
            $.f1?.d?.gotoAndStop?.(_root.chaps);
        },
        224($) {
            _root.gotoAndStop("game");
            if (gone($)) return;
        },
    },
    7066: {
        1($) {
            $.gotoAndStop(random($._totalframes) + 1);
        },
    },
    7068: {
        1($) {
            $.gotoAndStop(_root.skiner + 1);
        },
    },
    7071: {
        20($) {
            _root.soundy("bossintro.mp3", 100);
        },
        158($) {
            _root.gotoAndStop("game");
            if (gone($)) return;
        },
    },
    7106: {
        1($) {
            $.stop();
            $._parent?.itz?.();
        },
        3($) {
            $._parent?.itz?.();
        },
    },
    7127: {
        1($) {
            if (_root.locker?.[38]) {
                $.gotoAndStop(2);
            } else {
                $.gotoAndStop(1);
            }
        },
    },
    7145: {
        1($) {
            $.stop();
        },
    },
    7160: {
        1($) {
            $.rander = function rander() {
                if (!$.done) {
                    $.done = true;
                    $.f2 = $.skiner;
                    if ($.rand?.length > 1) {
                        $.f1 = $.rand?.[random($.rand?.length)];
                        $.skiner = $.f1;
                        safe($._parent).pos = 3;
                        _root.chala = undefined;
                        _root.darky(150);
                        if (gone($)) return;
                        _root.tex = $.rand + " " + $.skiner;
                    }
                }
            };
            $.onEnterFrame = function onEnterFrame() {
                if (Key.isDown(82)) {
                    if ($.nor) {
                        $.rander();
                        if (gone($)) return;
                        $.nor = false;
                    }
                } else {
                    $.nor = true;
                }
                if (!_root.locker?.[41]) {
                    $.chars = 6;
                } else {
                    $.chars = 7;
                }
                if ($.chars == 6) {
                    while ($.skiner > 5) {
                        $.skiner -= 6;
                    }
                    while ($.skiner < 0) {
                        $.skiner += 6;
                    }
                } else {
                    while ($.skiner > 6) {
                        $.skiner -= 7;
                    }
                    while ($.skiner < 0) {
                        $.skiner += 7;
                    }
                }
                $.f2 = 360 / $.chars;
                _root.skiner = $.skiner;
                if ($.skiner == 5) {
                    if ($.chars == 6) {
                        _root.skiner = 6;
                    } else {
                        _root.skiner = 4;
                    }
                } else if ($.skiner == 4) {
                    _root.skiner = 5;
                }
                for ($.xenf = $.rp + $.rbew * 3 - $.skiner * $.f2; !($.xenf < 180); $.xenf -= 360) {
                }
                while (!($.xenf < 180)) {
                    $.xenf -= 360;
                }
                while ($.rp < 180) {
                    $.rp += 360;
                }
                $.rbew -= $.xenf * 0.1;
                $.rbew *= 0.8;
                $.rp += $.rbew;
                $.inc?.gotoAndStop?.($.skiner + 1);
                $.f1 = !!(_root.locker?.[$.skiner] && $.skiner != 4 || $.skiner == 4 && _root.locker?.[54]);
                if (_root.skiner == 6) {
                    $.inc?.gotoAndStop?.(7);
                    $.f1 = _root.locker?.[88];
                }
                if ($.f1) {
                    $.inc?.d?.gotoAndStop?.(1);
                } else {
                    $.inc?.d?.gotoAndStop?.(2);
                }
                $.rand = [0];
                for ($.e = 0; $.e < $.chars; $.e++) {
                    $.trg = this["i" + $.e];
                    if ($.e == 5) {
                        if ($.chars == 6) {
                            $.trg = $.i6;
                        } else {
                            $.trg = $.i4;
                        }
                    } else if ($.e == 4) {
                        $.trg = $.i5;
                    }
                    if ($.chars == 6) {
                        $.f1 = [0, 3, 2, 1, 4, 5];
                        $.o = -$.f1?.[$.e];
                    } else {
                        $.o = $.e;
                        $.f1 = [0, 3, 2, 1, 4, 5, 6];
                        $.o = -$.f1?.[$.e];
                    }
                    $.f1 = ($.rp + $.o * $.f2) / 180 * 3.141592653589793;
                    safe($.trg)._x = -Math.sin($.f1) * 100 + 100;
                    $.f1 = Math.cos($.f1) * 25 + 65;
                    safe($.trg)._y = $.f1;
                    safe($.trg)._alpha = safe($.trg)._xscale = safe($.trg)._yscale = $.f1;
                    safe($.trg)._alpha += 20;
                    $.trg?.swapDepths?.(Math.round($.trg?._y) * 10 + $.e);
                    if ($.chars == 6) {
                        $.f1 = [0, 3, 2, 1, 54, 88];
                    } else {
                        $.f1 = [0, 3, 2, 1, 54, 41, 88];
                    }
                    if (_root.locker?.[$.f1?.[$.e]]) {
                        $.trg?.gotoAndStop?.(1);
                        $.rand?.push?.(-$.o);
                    } else {
                        $.trg?.gotoAndStop?.(2);
                    }
                }
            };
            $.rp = 360;
            $.rbew = $.skiner = 0;
        },
    },
    7232: {
        1($) {
            $.stop();
        },
    },
    7262: {
        1($) {
            $.stop();
        },
    },
    7272: {
        1($) {
            $.myass = function myass(trg, f10) {
                f10 += "";
                f10 = f10?.split?.("");
                for ($.e = 0; $.e < 10; $.e++) {
                    $.trg2 = trg?.["n" + $.e];
                    $.f6 = f10?.[$.e] * 1 + 1;
                    if (!($.f6 > 0)) {
                        $.f6 = 11;
                    }
                    $.trg2?.gotoAndStop?.($.f6);
                }
            };
            $.xxs = function xxs() {
                if ($.xenf < 0) {
                    $.pos = 0;
                }
                if ($.xenf > 0) {
                    $.pos = 3;
                }
            };
            $.yys = function yys() {
                if ($.yenf < 0) {
                    $.pos = 1;
                }
                if ($.yenf > 0) {
                    $.pos = 2;
                }
            };
            $.achsh = function achsh() {
                $.achs = !$.achs;
            };
            $.itz = function itz() {
                for ($.e = 0; $.e < 200; $.e++) {
                    $.trg = $.col?.["i" + $.e];
                    if (_root.colss?.[$.e + 1]) {
                        if ($.e < 132) {
                            _root.itex++;
                        }
                        _root.itex2++;
                        $.trg?.gotoAndStop?.($.e + 1);
                    } else {
                        $.trg?.gotoAndStop?.(201);
                    }
                }
            };
            $.onEnterFrame = function onEnterFrame() {
                if (_root.showoff > 0 && _root.showoff < 200) {
                    $.itt?.gotoAndStop?.(_root.showoff);
                    $.ittz = _root.st1?.[_root.showoff];
                } else {
                    $.ittz = " ";
                    $.itt?.gotoAndStop?.(199);
                }
                $.xenf = $.yenf = 0;
                if (Key.isDown(39)) {
                    $.xenf++;
                }
                if (Key.isDown(37)) {
                    $.xenf--;
                }
                if (Key.isDown(38)) {
                    $.yenf--;
                }
                if (Key.isDown(40)) {
                    $.yenf++;
                }
                if (Key.isDown(79)) {
                    $.pos = 5;
                }
                if (Key.isDown(67)) {
                    $.pos = 7;
                }
                $.fire--;
                $.esc = Key.isDown(27);
                if ($.pos != 1 || _root.unl2?.go || _root.lockor?.length < 1) {
                    safe(_root.unl2).go = false;
                    $.achs = false;
                }
                _root.unl2?.d?.gotoAndStop?.(_root.lockor?.[$.ax]);
                if (!$.achs && _root.unl2?._currentframe != 1 && _root.unl2?._currentframe < 65) {
                    _root.unl2?.gotoAndPlay?.("goplay");
                }
                if ($.achs && _root.unl2?._currentframe == 1) {
                    _root.unl2?.gotoAndPlay?.(4);
                }
                if ($.achs) {
                    $.f1 = _root.lockor?.length;
                    while ($.ax > $.f1 - 1) {
                        $.ax -= $.f1;
                    }
                    while ($.ax < 0) {
                        $.ax += $.f1;
                    }
                } else if (_root.unl2?._currentframe == 1) {
                    $.ax = 0;
                }
                if ($.pos != 5 && $.pos != 7) {
                    _root.paus?.gotoAndStop?.(1);
                }
                if ($.fire < 0) {
                    $.f1 = $.pos;
                    switch ($.pos) {
                        case 7:
                            _root.paus?.gotoAndStop?.(9);
                            break;
                        case 5:
                            if (_root.paus?._currentframe != 8) {
                                _root.paus?.gotoAndStop?.(5);
                            }
                            break;
                        default:
                            $.yys();
                            $.xxs();
                            break;
                        case 4:
                            break;
                        case 0:
                            if ($.xenf > 0) {
                                $.pos = -1;
                            }
                            $.yys();
                            break;
                        case 3:
                            if ($.yenf < 0) {
                                $.pos = -1;
                            }
                            if (!$.cha?.done) {
                                safe($.cha).skiner += $.xenf;
                                if ($.xenf == 1) {
                                    _root.soundy("character_select_right.wav");
                                } else if ($.xenf == -1) {
                                    _root.soundy("character_select_left.wav");
                                }
                            }
                            if ($.xenf != 0) {
                                $.fire = 8;
                            }
                            break;
                        case 1:
                            if ($.achs) {
                                if ($.xenf < 0) {
                                    $.ax--;
                                    _root.soundy("character_select_left.wav");
                                    $.fire = 6;
                                } else if ($.xenf > 0) {
                                    $.ax++;
                                    _root.soundy("character_select_right.wav");
                                    $.fire = 6;
                                }
                            } else {
                                $.xxs();
                            }
                            if ($.yenf > 0) {
                                $.pos = -1;
                            }
                            break;
                        case 2:
                            if ($.yenf < 0) {
                                $.pos = -1;
                            }
                            $.xxs();
                    }
                    if ($.esc) {
                        if ($._parent?.ex?._currentframe != 1 && $.pos != 5) {
                            $._parent?.ex?.prevFrame?.();
                            $.fire = 30;
                        } else if ($.pos > -1) {
                            $.fire = 30;
                            $.pos = -1;
                        } else {
                            $._parent?.ex?.nextFrame?.();
                            $.fire = 30;
                        }
                    }
                    if (!eq($.f1, $.pos)) {
                        $.fire = 18;
                    }
                }
                if ($.xenf == 0 && $.yenf == 0 && !$.esc) {
                    $.fire = 0;
                }
                switch ($.pos) {
                    case 7:
                    case 5:
                    default:
                        $.xp = $.yp = 0;
                        break;
                    case 0:
                        $.xp = 400;
                        $.yp = 200;
                        break;
                    case 1:
                        $.xp = -545;
                        $.yp = 270;
                        break;
                    case 2:
                        $.xp = 50;
                        $.yp = -500;
                        break;
                    case 3:
                    case 4:
                        $.xp = -450;
                        $.yp = -230;
                }
                $.f1 = $.xp + $.xpp;
                $.f2 = $.yp + $.ypp - 10;
                $._x = $._x * 0.8 + $.f1 * 0.2;
                $._y = $._y * 0.8 + $.f2 * 0.2;
                $.fra++;
                if ($.fra == 2) {
                    _root.itex = 0;
                    _root.itex2 = 0;
                    $.itz();
                    if (!(_root.itex < 131)) {
                        safe(_root.locker)[53] = true;
                    }
                    $.f8 = $.f7 = 0;
                    for ($.e = 0; $.e < 99; $.e++) {
                        if (_root.locker?.[$.e + 1]) {
                            $.f7++;
                        }
                    }
                    for ($.e = 0; $.e < 120; $.e++) {
                        if (_root.locker?.[$.e + 1]) {
                            $.f8++;
                        }
                    }
                    if (!(_root.itex2 < 197) && !($.f7 < 97)) {
                        safe(_root.locker)[90] = true;
                    }
                    if (_root.locker?.[90] && _root.locker?.[99] && _root.locker?.[100] && _root.locker?.[101] && _root.locker?.[102] && _root.locker?.[103] && _root.locker?.[104] && _root.locker?.[106] && _root.locker?.[107] && _root.locker?.[108] && _root.locker?.[109] && _root.locker?.[110] && _root.locker?.[111] && _root.locker?.[112] && _root.locker?.[113]) {
                        safe(_root.locker)[105] = true;
                    }
                    $.f3 = _root.so?.data?.deads;
                    $.f4 = _root.so?.data?.wins;
                    $.f5 = Math.max(1, Math.min(11, $.f4 * 1 + 1));
                    if (_root.locker?.[4]) {
                        $.f5++;
                    }
                    if (_root.locker?.[63] || _root.locker?.[62] || _root.locker?.[61] || _root.locker?.[60] || _root.locker?.[59] || _root.locker?.[55]) {
                        $.stats?.edn?.en11?.gotoAndStop?.(1);
                    } else {
                        $.stats?.edn?.en11?.gotoAndStop?.(2);
                    }
                    if (_root.locker?.[75]) {
                        $.stats?.edn?.en13?.gotoAndStop?.(1);
                    } else {
                        $.stats?.edn?.en13?.gotoAndStop?.(2);
                    }
                    if (_root.so?.data?.icer > 0) {
                        $.stats?.edn?.en12?.gotoAndStop?.(1);
                    } else {
                        $.stats?.edn?.en12?.gotoAndStop?.(2);
                    }
                    $.stats?.edn?.gotoAndStop?.($.f5);
                    $.f5 = _root.itex2;
                    $.myass($.stats?.n1, $.f3);
                    $.myass($.stats?.n2, $.f4);
                    $.myass($.stats?.n3, $.f5);
                    $.myass($.stats?.n4, $.f8);
                }
            };
            $.xp = $.yp = 0;
            $.xpp = $._x;
            $.ypp = $._y;
            $.fra = 0;
            $.fire = 0;
            $.ax = 0;
            _root.showit();
        },
    },
    7280: {
        1($) {
            $.stop();
        },
    },
    7281: {
        1($) {
            $.stop();
        },
    },
    7287: {
        1($) {
            $.stop();
            $.gogo = true;
        },
        2($) {
            _root.soundy("Choir_unlock.wav", 100);
        },
        22($) {
            $.stop();
        },
    },
    7317: {
        373($) {
            _root.nextFrame();
            if (gone($)) return;
        },
    },
    7563: {
        4364($) {
            _root.gotoAndStop("menu");
            if (gone($)) return;
        },
    },
    7678: {
        1315($) {
            _root.gotoAndStop(20);
            if (gone($)) return;
        },
    },
    7706: {
        290($) {
            $.gogo = true;
        },
        442($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7712: {
        263($) {
            $.gogo = true;
        },
        491($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7717: {
        291($) {
            $.gogo = true;
        },
        558($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7720: {
        289($) {
            $.gogo = true;
        },
        448($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7727: {
        292($) {
            $.gogo = true;
        },
        579($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7738: {
        267($) {
            $.gogo = true;
        },
        419($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7741: {
        300($) {
            $.gogo = true;
        },
        455($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7745: {
        294($) {
            $.gogo = true;
        },
        452($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7749: {
        232($) {
            $.gogo = true;
        },
        382($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7758: {
        277($) {
            $.gogo = true;
        },
        427($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7777: {
        627($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7790: {
        415($) {
            _root.gotoAndStop(21);
            if (gone($)) return;
        },
    },
    7808: {
        1047($) {
            _root.gotoAndStop("menu");
            if (gone($)) return;
        },
    },
};
