// What was left behind in a room, on the map: with `qualityOfLife` everything has a symbol of its own, and up to three of them stand side by side.
// The original shows one of them, the same for all hearts, for machines and beggars, and for cards and trinkets.
import {drawing} from "./drawings";
import {_root, createNode, scripts} from "./flash/display";
import type {Node} from "./flash/display";
import type {Room} from "./game/types";
import {settings} from "./settings";

/** The symbols of the game, the others are in drawings/. */
const OF_THE_GAME = {
    heart: 6552, coin: 6553, key: 6554, bomb: 6555, chest: 6556, "golden-chest": 6557, card: 6558, pill: 6559, "slot-machine": 6560, item: 6561,
};
/** What is worth more comes first: only the first ones are shown. */
const SYMBOLS = [
    "item", "blood-machine", "devil-beggar", "beggar", "shell-game", "fortune-machine", "slot-machine", "pill", "card", "trinket", "golden-chest",
    "red-chest", "chest", "eternal-heart", "soul-heart", "heart", "bomb", "key", "coin",
] as const;
type Symbol = typeof SYMBOLS[number];

/** They all have the same frame, what is not here is a slot machine. */
const MACHINES: Record<number, Symbol> = {1: "blood-machine", 2: "beggar", 10: "shell-game", 31: "devil-beggar", 41: "fortune-machine"};
/** The first kinds of what can be held in the pocket: pills, then cards, and the trinkets among them. */
const CARDS = 7, TRINKETS = 29, MORE_CARDS = 69;

/** The game writes down one number for each thing that stays in a room: its frame, a hundredth of the item, and its kind behind all that. */
function symbolOf(code: number): Symbol | undefined {
    // the number of an item can be larger than 100, so a pedestal has several of them; the game reads it in the same way
    const frame = Math.round(code - 0.499), kind = Math.round(code * 1e7) - (frame === 7 ? 7e7 : Math.round(code * 1e5) * 100);
    switch (frame) {
        case 1: return kind === 4 ? "eternal-heart" : kind === 3 ? "soul-heart" : "heart";
        case 2: return "coin";
        case 3: return "key";
        case 4: return "bomb";
        case 5: return kind === 2 ? "red-chest" : "chest";
        case 6: return "golden-chest";
        case 7: return kind < CARDS ? "pill" : kind >= TRINKETS && kind < MORE_CARDS ? "trinket" : "card";
        case 8: return MACHINES[kind] ?? "slot-machine";
        case 10: case 11: case 12: case 13: case 14: return "item";
    }
    return undefined;
}

/** In pixels of the game: the middle of a room on the map, how wide and high it is inside of its frame, and the space between symbols. */
const MIDDLE = [-0.45, -0.3], INSIDE = 21, HIGH = 10.5, SPACE = 0.4;
/** So many of them fit. */
const MOST = 3;
/** Where the symbols are among the parts of the tile: in front of everything that the game has there. */
const DEPTH = 10;

/** Puts the symbols into the tile that is drawn next. */
function arrange(tile: Room["minimapTile"], left: number[][] | undefined): void {
    const parent = tile.__, known = new Set(left?.map(([code]) => symbolOf(code)));
    for (const n of [...parent.children]) if (n.depth >= DEPTH && n.depth < DEPTH + MOST) parent.remove(n);
    const nodes = SYMBOLS.filter(s => known.has(s)).slice(0, MOST).map(s => createNode((OF_THE_GAME as Record<string, number>)[s] ?? drawing(s))!);
    const free = (INSIDE - SPACE * (nodes.length - 1)) / nodes.length;
    nodes.forEach((node: Node, i) => {
        const [x0, y0, x1, y1] = node.bounds().map(x => x / 20), scale = Math.min(nodes.length > 1 ? free / (x1 - x0) : 1, HIGH / (y1 - y0), 1);
        const x = MIDDLE[0] + (i - (nodes.length - 1) / 2) * (free + SPACE);
        parent.add(node, DEPTH + i, "");
        node.m = [scale, 0, 0, scale, (x - (x0 + x1) / 2 * scale) * 20, (MIDDLE[1] - (y0 + y1) / 2 * scale) * 20];
    });
}

export function mapShowsWhatIsLeft(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {showPickupIcon, drawMinimap} = $;
            $.showPickupIcon = function () {
                if (!settings.qualityOfLife) return showPickupIcon.call($);
                $.minimapTile.pickupIcon.gotoAndStop("empty");
                arrange($.minimapTile, _root.roomPickups?.[$.index]);
            };
            $.drawMinimap = function () {
                // the tile of the last room is still there, and in some rooms the game does not ask for the symbols
                if (settings.qualityOfLife) arrange($.minimapTile, undefined);
                drawMinimap.call($);
            };
            // the script of the room has drawn the map already, with the symbols of the game: they would be seen for one frame at every door
            if (settings.qualityOfLife) $.drawMinimap();
        },
    });
}
