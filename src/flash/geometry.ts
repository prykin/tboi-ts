// The files with the geometry of the drawings, see tools/extract.ts. A game starts with the first of them, the others arrive while it runs.
import {Download} from "./download";

/** `size` is what has to be loaded, `bytes` what is in there. */
export interface GeometryDef { file: string; group: string; size: number; bytes: number }

/** The files that something on the screen, or the next frame of the movie, is waiting for. */
const wanted = new Set<GeometryFile>();
/** Why one of them will never come. */
let failure: unknown;

export class GeometryFile {
    /** The packed meshes as soon as they are there. */
    data: Uint8Array | undefined;
    private readonly download: Download;
    private loading: Promise<void> | undefined;

    constructor(readonly def: GeometryDef, url: string) {
        this.download = new Download(url, 0, def.size);
    }

    /** Loads it when there is time. */
    load(): Promise<void> {
        return this.loading ??= this.receive().catch(e => {
            // another one may ask again
            this.loading = undefined;
            throw e;
        });
    }

    /** Nothing goes on without it, so it comes before everything that is only loaded ahead. */
    need(): void {
        if (this.data || wanted.has(this)) return;
        wanted.add(this);
        this.download.need(this.def.size);
        this.load().then(() => wanted.delete(this), e => {
            failure = e;
            console.error("Can not load the drawings:", e);
        });
    }

    /** How many bytes of it are there. */
    get have(): number {
        return this.data ? this.def.size : this.download.have;
    }

    private async receive(): Promise<void> {
        if (this.data) return;
        await this.download.load();
        this.data = await unzip(await this.download.read(0, this.def.size));
    }
}

export const unzip = async (zip: ArrayBuffer): Promise<Uint8Array> =>
    new Uint8Array(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());

/** How much of what is being waited for is there, 0 to 1, and why the rest will not come; undefined if nothing is missing. */
export function missingGeometry(): {progress: number; failure: unknown} | undefined {
    if (!wanted.size) return undefined;
    let have = 0, size = 0;
    for (const f of wanted) [have, size] = [have + f.have, size + f.def.size];
    return {progress: have / size, failure};
}
