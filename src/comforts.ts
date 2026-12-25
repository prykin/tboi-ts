// Comforts of the setting `qualityOfLife` in the rooms. They are no repairs: the original means it that way, in all its versions.
import {_root, scripts} from "./flash/display";
import type {Room, Thing} from "./game/types";
import {Character} from "./game/values";
import {settings} from "./settings";

/** The frame of a door that shows the hole in the wall of a secret room. */
const HOLE = 17;

/** The walls of the secret rooms that were blown open, for each floor; its list of rooms is made anew with it. */
const blown = new WeakMap<object, Set<string>>();

/** The ways that are open on this floor, for a run that is saved, and back again. */
export const openWays = (): string[] => [...blown.get(_root.roomLayouts) ?? []];
export function reopenWays(ways: string[]): void {
    if (_root.roomLayouts) blown.set(_root.roomLayouts, new Set(ways));
}

/**
 * A way into the secret or the super secret room that was blown open stays open. In the original it is a wall again as soon as Isaac comes back
 * to the room, only the way he has just taken is open. Ordinary doors close as before: only a fight closes them, and it begins anew with the room.
 */
function secretWaysStay(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            const {setUpRoom, onEnterFrame} = $;
            let walls: {door: Thing; way: string}[] = [];
            $.setUpRoom = function () {
                setUpRoom.call($);
                walls = [];
                const open = blown.get(_root.roomLayouts);
                for (const door of Object.values($.doors)) {
                    const tile = $.tileValues[door.doorCell];
                    // 2 is a wall that no bomb opens
                    if (!(door.isSecretDoor || door.isSuperSecretDoor) || !(tile > 1 && tile < 2)) continue;
                    const way = [_root.currentRoom, door.targetRoom].sort().join();
                    if (settings.qualityOfLife && open?.has(way)) {
                        // what the original does with the way Isaac has taken
                        door._visible = true;
                        door.gotoAndStop(HOLE);
                        $.tileValues[door.doorCell] = 0;
                    } else walls.push({door, way});
                }
            };
            $.onEnterFrame = function () {
                const floor = _root.roomLayouts;
                onEnterFrame!.call($);
                for (const {door, way} of walls) if (door.isBlownOpen) {
                    if (!blown.has(floor)) blown.set(floor, new Set());
                    blown.get(floor)!.add(way);
                }
            };
        },
    });
}

/**
 * With less than one red heart Isaac wets himself when he comes into a room, and Eve bleeds. The original does not ask for the other hearts,
 * here it only happens with the last half of a heart of any kind.
 */
function onlyLastHalfHeart(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1]($);
            const {updatePlayer, drawStain} = $;
            let isUpdating = false;
            $.updatePlayer = function () {
                isUpdating = true;
                try {
                    updatePlayer.call($);
                } finally {
                    isUpdating = false;
                }
            };
            $.drawStain = function (x: number, y: number, picture: number, stainScale: number) {
                const {player} = $;
                // every other stain of this script lies beside him
                if (settings.qualityOfLife && isUpdating && x === player.positionX && y === player.positionY) {
                    const red = _root.character === Character.BlueBaby ? 0 : Math.max(0, player.hp);
                    if (red + (_root.soulHearts || 0) + (_root.hasEternalHeart ? 0.5 : 0) > 0.5) return;
                }
                drawStain.call($, x, y, picture, stainScale);
            };
        },
    });
}

export function addComforts(): void {
    secretWaysStay();
    onlyLastHalfHeart();
}
