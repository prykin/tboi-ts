// The releases of the game. Each has its own code in src/game/<id>, converted from its own SWF; the player and the changes of the port are the
// same for all of them.
import type {ButtonScript, FrameScripts} from "./flash/scripts";

export type Version = "original" | "wotl" | "eternal";

/** What src/game/<id>/index.ts exports. */
export interface Code { root: FrameScripts; game: FrameScripts; clips: Record<number, FrameScripts>; buttons: Record<number, ButtonScript[]> }

export interface Release {
    id: Version;
    title: string;
    /** What the names of its saves begin with. They know other items and endings in each release, so none reads those of another one. */
    saves: string;
    /**
     * The Eternal Edition moves everything and reads the keys only then, so a key moves Isaac one frame later. The older ones do it the other way
     * round, there is no delay to hide.
     */
    movesBeforeKeys: boolean;
    /** The older ones place a bomb with Shift too, and the hint on the floor of the first room says so. The Eternal Edition has only E left. */
    bombOnShift: boolean;
    code(): Promise<Code>;
}

export const releases: Release[] = [
    {
        id: "original", title: "The Binding of Isaac", saves: "tboi-original:", movesBeforeKeys: false, bombOnShift: true,
        code: () => import("./game/original"),
    },
    {
        id: "wotl", title: "Wrath of the Lamb", saves: "tboi-wotl:", movesBeforeKeys: false, bombOnShift: true,
        code: () => import("./game/wotl"),
    },
    {
        id: "eternal", title: "Eternal Edition", saves: "tboi:", movesBeforeKeys: true, bombOnShift: false,
        code: () => import("./game/eternal"),
    },
];
