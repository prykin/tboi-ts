// What this version does differently from the original game on purpose. `src/game` stays as it was generated, its scripts are wrapped here.
import {random} from "./flash/avm1";
import {_root, HIT, scripts} from "./flash/display";
import type {ButtonNode, ClipNode, Node} from "./flash/display";
import {IDENTITY_CX, invert, mul} from "./flash/geom";
import type {Cx, Mat} from "./flash/geom";
import {assets, IDENTITY} from "./flash/library";
import type {PlaceCmd, SpriteDef} from "./flash/library";
import {STRIDE} from "./flash/pack";
import {heldBy, lastOfBoth, SharedObject} from "./flash/system";
import {addComforts, bombOnlyOnE} from "./comforts";
import {chargeByRooms} from "./charge";
import {dropPockets} from "./drop";
import {addHealth} from "./health";
import {walk} from "./gamepad";
import type {Page, Room, Root} from "./game/types";
import {waitInTheDark} from "./loading";
import {mapShowsWhatIsLeft} from "./minimap";
import {addMenuComforts, isMute} from "./pages";
import {pricesByHearts} from "./prices";
import {forgetRun, resumeRuns} from "./resume";
import {addRing} from "./ring";
import {seedRuns} from "./seed";
import {runsHaveOwnStats} from "./stats";
import {settings} from "./settings";
import {shopHasOwnDoor} from "./shop";
import {unlocksDoNotStop} from "./unlock";
import type {Release} from "./versions";

/** Changes the opacity of vertices, the callback gets their place in twips. */
function editAlpha(id: number, alpha: (x: number, y: number, a: number) => number): void {
    const mesh = assets.meshes[id];
    mesh.edit = ({vertices, positions}) => {
        for (let i = 0, a = STRIDE - 1; a < vertices.length; i += 4, a += STRIDE)
            vertices[a] = alpha(positions[i] * mesh.s, positions[i + 1] * mesh.s, vertices[a]);
    };
}

/** The colour of what can not be changed, as light as the choices that are not taken. */
const GREY: Cx = [1, 1, 1, 0.5, 0, 0, 0, 0];

/**
 * Detail, Fullscreen Resolutions and Window Size mean nothing in a browser: the picture is always smooth and as large as the page. These rows
 * of the options are grey, show no choice and can not be clicked.
 */
function greyOptions(): void {
    const {chars} = assets.library, sprite = (id: number) => chars[id] as SpriteDef;
    const named = (frame: SpriteDef["f"][0], name: RegExp) => frame.filter((c): c is PlaceCmd => "n" in c && name.test(c.n ?? ""));
    // the four levels of detail and the three sizes, the frame for the chosen one looks like the other one
    for (const id of [1323, 1329, 1335, 1341, 1360, 1362, 1367]) {
        const {f} = sprite(id);
        f[0] = f[1].filter(c => c.k !== "-");
        f[1] = [];
    }
    for (const id of [1322, 1328, 1334, 1340, 1347, 1359, 1361, 1366]) {
        const b = chars[id];
        if (b.t === "button") b.r = b.r.filter(r => !(r.s & HIT));
    }
    // the resolutions: without the line under the chosen one, as light as the levels of detail
    const [resolution] = sprite(1355).f, [line] = named(resolution, /^as$/);
    resolution.splice(resolution.indexOf(line), 1);
    for (const c of named(sprite(1422).f[4], /^r\d$/)) c.x = GREY;
    // the names of the rows are in one drawing with those of the other options: two at the top, then Fullscreen and Window Size
    const hidesMute = settings.qualityOfLife;
    editAlpha(1306, (x, y, a) => hidesMute && isMute(x, y) ? 0 : y < 2400 || y > 3880 && y < 4450 ? a >> 1 : a);

    // the keys I and H changed the detail and the size
    const root = scripts.clips.get(0)!;
    scripts.clips.set(0, {
        ...root,
        1($: Root) {
            root[1]($);
            const {setQuality, onEnterFrame} = $;
            $.setQuality = (level?: string) => level && setQuality(level);
            $.onEnterFrame = function () {
                // H works only after a frame in which it was not pressed
                $.sizeKeyReleased = false;
                onEnterFrame!.call($);
            };
        },
    });
}

/** The original says "Game Pad?: use JoyToKey (Google it!)" in its control options. Gamepads work here, so it is a grey ON like the others. */
function gamepadOn(): void {
    editAlpha(1385, (x, y, a) => x > 4100 && y > 3900 && y < 4650 && a === 255 || x > 4400 && x < 7120 && y > 4570 && y < 5090 ? 0 : a);
    const {f} = assets.library.chars[1422] as SpriteDef;
    // 1309 is the ON of Lefty Flip and Azerty
    f[7].push({d: 24, c: 1309, m: [1.0709686, 0.023239136, 0, 1.0709686, 4140, 3950], x: GREY, r: 7});
    // the page after it has the challenges, the first release has none
    f[8]?.unshift({k: "-", d: 24});

    // Back takes the clicks around the paper as it does in the options, but here its area lay across the paper, also over the ON.
    // Turned over it fits: the hole for the paper is in the place of the paper, and 1346, a rectangle, covers the word itself.
    const back = assets.library.chars[1386], [placed] = f[7].filter((c): c is PlaceCmd => "c" in c && c.c === 1386);
    if (back.t !== "button") return;
    back.r = back.r.filter(r => !(r.s & HIT));
    back.r.push({s: HIT, c: 1307, d: 1, m: mul(invert(placed.m as Mat)!, [0.7114, 0.2553, 0.2553, -0.7114, 584, 5417])});
    back.r.push({s: HIT, c: 1346, d: 1, m: [1.3355, 0, 0, 1.7776, 255, -256]});
}

/** The buttons of the main menu lie below the options, the control options and the challenges and took the clicks on the paper: START and Stats. */
function closePaper(): void {
    const {chars} = assets.library, {f} = chars[1422] as SpriteDef, id = 100000, d = 2;
    // a button without a script that shows nothing, 1346 is a rectangle
    chars[id] = {t: "button", r: [{s: HIT, c: 1346, d: 1, m: [12, 0, 0, 20, 0, -5000]}]};
    f[4].push({d, c: id, m: IDENTITY, r: 4});
    f[5].unshift({k: "-", d});
    f[7].push({d, c: id, m: IDENTITY, r: 7});
}

/** "View found secrets" does nothing as long as there are none, so it is grey until the first one. */
function greySecrets(): void {
    const menu = scripts.clips.get(7272)!;
    scripts.clips.set(7272, {
        ...menu,
        1($: Page) {
            menu[1]($);
            const frame = $.onEnterFrame, button = $.__.children.find((n: Node) => n.id === 7266) as ButtonNode;
            $.onEnterFrame = function () {
                frame!.call($);
                button.enabled = _root.foundSecrets?.length > 0;
                button.cx = button.enabled ? IDENTITY_CX : GREY;
            };
        },
    });
}

/**
 * The window about something new and "View found secrets" share the clip with the pictures. Its first frame, which is Magdalene, goes on to
 * what was unlocked last. That is meant for the window, but the viewer showed it in place of her as well.
 */
function showMagdalene(): void {
    const pictures = scripts.clips.get(1299)!;
    scripts.clips.set(1299, {
        ...pictures,
        1($: Page) {
            if ($._parent === _root.secretViewer) $.stop();
            else pictures[1]($);
        },
    });
}

/**
 * Random turns the characters around once and then stops at the one it has picked. The original starts the fade at the same time and turns
 * only as far as needed, not at all for the character that is already in front. With nobody but Isaac unlocked it did nothing, and since it
 * counted as done, the arrow keys did not work any more. Now it starts a game with him.
 */
function spinRandom(): void {
    const page = scripts.clips.get(7160)!;
    scripts.clips.set(7160, {
        ...page,
        1($: Page) {
            page[1]($);
            const {pickRandomCharacter, onEnterFrame} = $;
            let spin: {at: number; to: number; left: number; frame: number} | undefined;
            const start = (character: number) => {
                spin = undefined;
                $.isFinished = false;
                $.unlockedCharacters = [character, character];
                pickRandomCharacter();
            };
            $.pickRandomCharacter = function () {
                if ($.isFinished) return;
                if (!($.unlockedCharacters?.length > 1)) return start(0);
                const n = $.characterCount, at = ($.chosenCharacter % n + n) % n, to = $.unlockedCharacters[random($.unlockedCharacters.length)];
                spin = {at, to, left: n + (to - at + n) % n, frame: 0};
                // the arrow keys have to wait
                $.isFinished = true;
                $._parent.page = 3;
            };
            $.onEnterFrame = function () {
                if (spin && $._parent.page !== 3) {
                    // Back, or the game was started with the character that is in front right now
                    spin = undefined;
                    $.isFinished = false;
                }
                if (spin) {
                    // one character further every other frame, the game makes a smooth turn of it
                    if (spin.left && spin.frame++ % 2 === 0) {
                        spin.at = (spin.at + 1) % $.characterCount;
                        spin.left--;
                    }
                    $.chosenCharacter = spin.at;
                    if (!spin.left && Math.abs($.turnSpeed) < 3) start(spin.to);
                }
                onEnterFrame!.call($);
            };
        },
    });
}

/**
 * Two opposite keys for shooting cancelled each other out and Isaac stopped. Now the one pressed last counts, as it does in the game for a
 * horizontal and a vertical one. Walking stays as it was.
 */
function lastShot(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            const {readDirectionKeys} = $;
            let x: number | undefined, y: number | undefined;
            $.readDirectionKeys = function (shoot: boolean) {
                readDirectionKeys(shoot);
                if (!shoot) return;
                // the options can swap the hands and switch to a French keyboard
                const {left, frog} = _root.saveFile?.data ?? {}, [l, r, u, d] = !left ? [37, 39, 38, 40] : frog ? [81, 68, 90, 83] : [65, 68, 87, 83];
                const beforeX = x, beforeY = y;
                x = lastOfBoth(l, r);
                y = lastOfBoth(u, d);
                if (x) $.vectorX = x === r ? 1 : -1;
                if (y) $.vectorY = y === d ? 1 : -1;
                // the game takes the direction that has begun later if there are two
                if (x && x !== beforeX) $.idleShootXFrame = $.roomFrame;
                if (y && y !== beforeY) $.idleShootYFrame = $.roomFrame;
            };
        },
    });
}

/** The speed below which the game shows Isaac standing, and the one from which on his legs move as fast as they can. */
const STANDS = 2, STRIDES = 3;

/**
 * The further the stick of a gamepad is moved, the faster Isaac walks. Keys and the cross of the gamepad mean full speed as before. With the
 * stick he can be so slow that the game would show him standing, then his legs move slowly too.
 */
function walkByStick(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            const {readDirectionKeys, startPonyCharge, getVectorLength, updatePlayer} = $;
            let byStick = false, legs = 0;
            const held = new Set<ClipNode>();
            $.readDirectionKeys = function (shoot: boolean) {
                readDirectionKeys(shoot);
                if (shoot) return;
                byStick = walk.speed < 1 && ($.vectorX !== 0 || $.vectorY !== 0)
                    && !heldBy("keyboard", _root.saveFile?.data?.left ? [37, 38, 39, 40] : [65, 68, 81, 83, 87, 90]);
                if (!byStick) return;
                $.vectorX *= walk.speed;
                $.vectorY *= walk.speed;
            };
            $.getVectorLength = function (x: number, y: number) {
                const length = getVectorLength(x, y);
                return byStick && length < STANDS && x === $.player?.velocityX && y === $.player.velocityY ? STANDS : length;
            };
            $.updatePlayer = function () {
                // it draws `this` into the picture of the old room when Isaac goes through a door
                updatePlayer.call($);
                legs = byStick ? legs % 1 + Math.min(1, getVectorLength($.player.velocityX, $.player.velocityY) / STRIDES) : 1;
                for (const n of held) n.playing = true;
                held.clear();
                if (legs >= 1) return;
                for (const n of ($.player?.sprite?.body?.sprite?.__ as ClipNode | undefined)?.children ?? []) if ((n as ClipNode).playing) {
                    (n as ClipNode).playing = false;
                    held.add(n as ClipNode);
                }
            };
            // a charge on the pony goes with the direction only
            $.startPonyCharge = function (shoot?: boolean) {
                const {vectorX, vectorY} = $;
                if (!shoot) {
                    $.vectorX = Math.sign(vectorX);
                    $.vectorY = Math.sign(vectorY);
                }
                startPonyCharge(shoot);
                $.vectorX = vectorX;
                $.vectorY = vectorY;
            };
        },
    });
}

/**
 * Escape opens the pause, and pressed again it now goes back to the game. The original asked whether to leave the game instead; that question
 * still comes with a click on Exit Game.
 */
function escapeResumes(): void {
    scripts.buttons.set(853, scripts.buttons.get(853)!.flatMap(b => [{...b, key: undefined}, {
        on: [],
        key: "Escape",
        run() {
            _root.room.isRunning = true;
            // the key is still down, it must not open the pause again
            _root.room.pauseKeyReleased = false;
        },
    }]));
}

/** Called before the first frame of the movie. */
export function applyChanges({bombOnShift}: Release): void {
    // The game remembers full screen, also when the tab was closed in it. A page should not take the whole screen with the first click.
    const {data} = SharedObject.getLocal("so", "/");
    if (data.full) data.full = false;
    // the game picks the resolution that suits the screen and the medium window, the only one its picture fits exactly
    delete data.res;
    delete data.wind;
    greyOptions();
    gamepadOn();
    closePaper();
    greySecrets();
    showMagdalene();
    spinRandom();
    lastShot();
    walkByStick();
    escapeResumes();
    unlocksDoNotStop();
    addComforts();
    addHealth();
    pricesByHearts();
    mapShowsWhatIsLeft();
    chargeByRooms();
    addRing();
    shopHasOwnDoor();
    if (bombOnShift) bombOnlyOnE();
    dropPockets();
    addMenuComforts();
    waitInTheDark();
    seedRuns();
    runsHaveOwnStats();
    resumeRuns();

    // The menu counts deaths, items, secrets and endings once, in its second frame. Delete Save cleared the progress, but Stats and
    // Collection kept showing the old one until the menu was opened again.
    scripts.buttons.set(1382, scripts.buttons.get(1382)!.map(b => ({
        ...b,
        run($) {
            b.run($);
            forgetRun();
            const menu = _root.mainMenu?.menuPages;
            if (menu) menu.frame = 1;
        },
    })));
}
