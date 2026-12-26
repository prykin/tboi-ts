// Files that arrive piece by piece: what is there can be used at once, and after an interruption only the rest is asked for.

/** Milliseconds until the next attempt, twice as many each time. */
const PAUSE = 500, LONGEST_PAUSE = 15000;
/** A line that says nothing for so long is taken for a dead one, milliseconds. Not every browser notices that on its own. */
const SILENCE = 12000;

/** Somebody waits for these, all others make room for them. */
const urgent = new Set<Download>();
/** The ones that are loaded ahead. Those that are only played along make room for them, as long as they have enough. */
const ahead = new Set<Download>();
let waiting: (() => void)[] = [];

/** Lets everybody look again whether it is their turn. */
function lookAgain(): void {
    const all = waiting;
    waiting = [];
    for (const go of all) go();
}

/** The server does not have the file, another attempt would not help. */
class Missing extends Error {}

export class Download {
    /** Bytes that are there. */
    have = 0;
    private bytes: Uint8Array<ArrayBuffer> | undefined;
    /** Once it is complete. The browser keeps blobs outside of the page, large ones on the disk. */
    private blob: Blob | undefined;
    private needed = 0;
    private running: AbortController | undefined;
    private readers: {to: number; done: () => void; fail: (e: unknown) => void}[] = [];

    /** A part of a file, or all of it. */
    constructor(readonly url: string, readonly start: number, readonly size: number) {}

    get complete(): boolean {
        return this.have === this.size;
    }

    /** Everything before `to` is about to be used, so it comes first. */
    need(to: number): void {
        this.needed = Math.max(this.needed, Math.min(to, this.size));
        if (this.needed <= this.have) return;
        urgent.add(this);
        lookAgain();
        void this.run();
    }

    /** Loads all of it when there is time. */
    async load(): Promise<void> {
        if (this.complete) return;
        ahead.add(this);
        try {
            await this.until(this.size);
        } finally {
            ahead.delete(this);
            lookAgain();
        }
    }

    /** Nobody uses it any more. What is there stays, the rest can be asked for later. */
    rest(): void {
        this.needed = 0;
        urgent.delete(this);
        if (!ahead.has(this) && !this.readers.length) {
            this.running?.abort();
            this.running = undefined;
        }
        lookAgain();
    }

    async read(from: number, to: number): Promise<ArrayBuffer> {
        await this.until(to);
        return this.blob ? this.blob.slice(from, to).arrayBuffer() : this.bytes!.slice(from, to).buffer;
    }

    /** Resolved when everything before `to` is there. */
    until(to: number): Promise<void> {
        if (this.have >= to) return Promise.resolve();
        return new Promise((done, fail) => {
            this.readers.push({to, done, fail});
            void this.run();
        });
    }

    private async run(): Promise<void> {
        if (this.running || this.complete) return;
        const {signal} = this.running = new AbortController();
        for (let failures = 0; !this.complete && !signal.aborted;) {
            const before = this.have;
            try {
                await this.receive(signal);
            } catch (e) {
                if (signal.aborted) return;
                if (e instanceof Missing) {
                    urgent.delete(this);
                    this.running = undefined;
                    for (const r of this.readers.splice(0)) r.fail(e);
                    return lookAgain();
                }
            }
            if (this.complete || signal.aborted) break;
            failures = this.have > before ? 1 : failures + 1;
            // the others need not wait for a line that is down
            urgent.delete(this);
            lookAgain();
            await new Promise(done => setTimeout(done, Math.min(LONGEST_PAUSE, PAUSE * 2 ** (failures - 1))));
            if (!signal.aborted && this.needed > this.have) urgent.add(this);
        }
    }

    private async receive(signal: AbortSignal): Promise<void> {
        const from = this.start + this.have, attempt = new AbortController(), stop = () => attempt.abort();
        signal.addEventListener("abort", stop);
        const answered = async <T>(x: Promise<T>): Promise<T> => {
            const silence = setTimeout(stop, SILENCE);
            try {
                return await x;
            } finally {
                clearTimeout(silence);
            }
        };
        const r = await answered(fetch(this.url, {
            signal: attempt.signal, headers: from ? {Range: `bytes=${from}-${this.start + this.size - 1}`} : {},
        }));
        // the dev server answers with the page itself if there is no such file
        const missing = r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429;
        if (missing || r.headers.get("content-type")?.includes("html")) throw new Missing(`${this.url}: HTTP ${r.status}`);
        if (!r.ok) throw new Error(`${this.url}: HTTP ${r.status}`);
        const reader = r.body!.getReader();
        // not every server knows parts of files, then it begins from the start
        for (let skip = r.status === 206 ? 0 : from; ;) {
            while (!signal.aborted && !this.itsTurn()) await new Promise<void>(go => waiting.push(go));
            const {done, value} = await answered(reader.read());
            if (done || signal.aborted) return;
            const part = value.subarray(skip, skip + this.size - this.have);
            skip = Math.max(0, skip - value.length);
            if (part.length) this.take(part);
            // to the end, otherwise the browser does not keep the file for the next time; a server that knows no parts of files sends more than
            // was asked for
            if (this.complete) return (await reader.read()).done ? undefined : void reader.cancel().catch(() => {});
        }
    }

    private itsTurn(): boolean {
        return urgent.has(this) || !urgent.size && (ahead.has(this) || !ahead.size);
    }

    private take(part: Uint8Array): void {
        (this.bytes ??= new Uint8Array(this.size)).set(part, this.have);
        this.have += part.length;
        if (this.complete) {
            this.blob = new Blob([this.bytes]);
            this.bytes = this.running = undefined;
        }
        if (this.have >= this.needed && urgent.delete(this)) lookAgain();
        const ready = this.readers.filter(r => r.to <= this.have);
        this.readers = this.readers.filter(r => r.to > this.have);
        for (const r of ready) r.done();
    }
}
