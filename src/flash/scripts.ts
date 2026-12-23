import type {MovieClip} from "./movieclip";

/** Timeline variables are dynamic in ActionScript 2, so every clip accepts any property. */
export type Clip = MovieClip & {[name: string]: any};

/** Frame number -> actions of this frame; `$` is the clip that owns the timeline, the scripts themselves tell what it holds. */
export type FrameScripts = {[frame: number]: ($: any) => void};

export interface ButtonScript {
    on: string[];
    key?: string;
    run($: any): void;
}
