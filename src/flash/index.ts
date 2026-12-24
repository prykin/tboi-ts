// Globals of the ActionScript 2 player that the converted code imports.
import {BitmapData} from "./bitmap";
import {ColorTransform, Matrix, Point, Rectangle, Transform} from "./geom";

export {both, either, eq, getTimer, gone, int, keys, num, random, safe} from "./avm1";
export {_root} from "./display";
export {Sound} from "./sound";
export {ContextMenu, fscommand, Key, mdm, Mouse, SharedObject} from "./system";

export const flash = {
    display: {BitmapData},
    geom: {ColorTransform, Matrix, Point, Rectangle, Transform},
};

export function removeMovieClip(clip: any): void {
    clip?.removeMovieClip?.();
}
