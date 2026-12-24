// The releases of the game that the port can play.
import {existsSync} from "node:fs";
import type {Version} from "../src/versions.ts";

export type {Version};

/** From the oldest to the newest one. */
export const VERSIONS: Version[] = ["original", "wotl", "eternal"];

export const root = new URL("..", import.meta.url).pathname;

/** The one that the names in tools/names and the numbers of the clips come from. Its SWF is the one on Steam, the others are optional. */
export const MAIN: Version = "eternal";

/** Where the files of a release are. */
export const paths = (v: Version) => ({
    xml: `${root}extracted/${v}/tboi.xml`,
    images: `${root}extracted/${v}/media/`,
    actions: `${root}extracted/${v}/actions.json`,
    pure: `${root}extracted/${v}/pure.json`,
    library: `${root}public/assets/${v}/library.json`,
    code: `${root}src/game/${v}/`,
});

/** The releases that `npm run extract` has found. */
export const extracted = (): Version[] => VERSIONS.filter(v => existsSync(paths(v).xml));
