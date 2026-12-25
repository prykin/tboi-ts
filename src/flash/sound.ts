// Sound objects, StartSound tags and streaming timeline audio on top of WebAudio.
import type {ClipNode} from "./display";
import type {SoundDef} from "./library";
import {assets, base, findExport} from "./library";
import {toNumber} from "./avm1";

let ctx: AudioContext | undefined;
let master: GainNode;

/**
 * Decoded audio is large, all of it would take 450 MB. Everything that was played lately is kept up to this size, and the sounds of the
 * fights, which are up to a second long, are decoded in advance and stay for good. The others start some milliseconds later the first time.
 */
const SHORT_SECONDS = 1, KEEP_BYTES = 32e6;
/** Music that starts late because of the decoding is where it would be without that, effects are heard from their beginning. */
const LATE_SECONDS = 6;
/** The browser keeps blobs outside of the page, large ones on the disk. */
const files = new Map<string, Promise<Blob>>();
const decoded = new Map<string, AudioBuffer>();
const pending = new Map<string, Promise<AudioBuffer>>();

/** Resolved once the audio hardware runs. That may be never, for example without an output device. */
let running: Promise<void>;
/** Difference between the clock of the sounds and the one of WebAudio, undefined until that one runs. */
let shift: number | undefined;

/** Starts the sound. A browser may refuse, WebKit does if the device is busy. The game goes on without it, the next key tries again. */
export const wakeAudio = (audio: AudioContext): Promise<void> => audio.resume().catch(e => console.info("The sound does not start yet:", e));

export function createAudio(): AudioContext {
    const c = ctx = new AudioContext({latencyHint: "interactive", sampleRate: 44100});
    master = c.createGain();
    master.connect(c.destination);
    running = new Promise(done => {
        const check = () => {
            if (c.state !== "running" || shift !== undefined) return;
            shift = now() - c.currentTime;
            done();
        };
        c.addEventListener("statechange", check);
        check();
    });
    return c;
}

/** Time for the positions of sounds. The game waits for the end of music and effects, so it has to go on in silence too. */
function now(): number {
    return shift === undefined ? performance.now() / 1000 : ctx!.currentTime + shift;
}

function load(file: string): Promise<Blob> {
    let p = files.get(file);
    if (!p) files.set(file, p = fetch(`${base}sounds/${file}`).then(r => {
        if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
        return r.blob();
    }));
    return p;
}

/** The bytes of a file. If it did not arrive or the browser can not read its blob any more, it is fetched once again. */
async function read(file: string): Promise<ArrayBuffer> {
    const p = load(file);
    try {
        return await (await p).arrayBuffer();
    } catch {
        if (files.get(file) === p) files.delete(file);
        return (await load(file)).arrayBuffer();
    }
}

function decode(file: string): Promise<AudioBuffer> {
    const ready = decoded.get(file);
    if (ready) {
        // most recently used last
        decoded.delete(file);
        decoded.set(file, ready);
        return Promise.resolve(ready);
    }
    let p = pending.get(file);
    if (!p) pending.set(file, p = read(file).then(b => ctx!.decodeAudioData(b)).then(b => {
        decoded.set(file, b);
        let size = 0;
        for (const [k, x] of [...decoded].reverse()) if (x.duration > SHORT_SECONDS) {
            size += x.length * x.numberOfChannels * 4;
            // the current one may be larger than that
            if (size > KEEP_BYTES && x !== b) decoded.delete(k);
        }
        return b;
    }).finally(() => pending.delete(file)));
    return p;
}

/** Fetches everything and decodes the short sounds, a few files at a time. */
export async function preloadSounds(): Promise<void> {
    const list = Object.values(assets.library.chars).filter((c): c is SoundDef => c.t === "sound").sort((a, b) => a.samples - b.samples);
    let next = 0;
    const worker = async () => {
        while (next < list.length) {
            const s = list[next++];
            try {
                await (s.samples / s.rate < SHORT_SECONDS ? decode(s.file) : load(s.file));
            } catch (e) {
                console.error("Can not load sound", s.file, e);
            }
        }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
}

/** One playing sound. It exists before the file is decoded, so that the position is right from the start. */
class Voice {
    readonly gain = ctx!.createGain();
    ended = false;
    private source: AudioBufferSourceNode | undefined;
    private readonly startedAt = now();
    private readonly offset: number;
    private readonly length: number;
    private readonly loops: number;

    /** `skip` and `length` cut the encoder delay and padding; `late` keeps the timeline position when decoding took long. */
    constructor(file: string, skip: number, length: number, offset: number, loops: number, late: boolean, out: AudioNode = master) {
        this.offset = offset;
        this.length = length;
        this.loops = loops;
        this.gain.connect(out);
        const silent = shift === undefined;
        decode(file).then(buffer => running.then(() => {
            if (this.ended) return;
            const from = Math.min(skip, buffer.duration), total = Number.isFinite(length) ? length : buffer.duration - from;
            const at = offset + (late || silent ? now() - this.startedAt : 0), rest = total * loops - at;
            if (rest <= 0) return this.stop();
            const s = this.source = ctx!.createBufferSource();
            s.buffer = buffer;
            s.connect(this.gain);
            s.onended = () => this.stop();
            if (loops > 1) {
                s.loop = true;
                s.loopStart = from;
                s.loopEnd = Math.min(buffer.duration, from + total);
                s.start(0, from + at % total);
                if (loops < 1e4) s.stop(ctx!.currentTime + rest);
            } else s.start(0, from + at, rest);
        })).catch(e => {
            console.error("Can not play sound", file, e);
            this.ended = true;
        });
    }

    /** Seconds from the beginning of the sound. */
    get position(): number {
        if (this.ended) return this.length;
        const t = this.offset + now() - this.startedAt;
        return this.loops > 1 ? t % this.length : Math.min(this.length, t);
    }

    get finished(): boolean {
        return this.ended || this.loops === 1 && this.position === this.length;
    }

    stop(): void {
        if (this.source && !this.ended) {
            this.source.onended = null;
            try {
                this.source.stop();
            } catch { /* not started */ }
        }
        this.ended = true;
        this.gain.disconnect();
    }
}

function voice(s: SoundDef, offset: number, loops: number, out?: AudioNode): Voice {
    const length = s.samples / s.rate;
    return new Voice(s.file, s.seek / s.rate, length, offset, loops, length > LATE_SECONDS, out);
}

// ---------------------------------------------------------------- ActionScript

export class Sound {
    private def: SoundDef | undefined;
    private volume = 100;
    private voices: Voice[] = [];

    constructor(_target?: any) {}

    attachSound(name: any): void {
        const d = assets.library.chars[findExport(name)!];
        this.def = d?.t === "sound" ? d : undefined;
        if (!this.def) console.debug("attachSound: no sound", name);
        // the looped part of the music follows its intro without a gap
        const next = String(name).replace(/-0\.mp3$/, "-1.mp3");
        const n = next !== name ? assets.library.chars[findExport(next)!] : undefined;
        if (ctx && n?.t === "sound") decode(n.file).catch(() => {});
    }

    loadSound(name: any, _streaming?: any): void {
        this.attachSound(name);
    }

    start(offset?: any, loops?: any): void {
        if (!ctx || !this.def) return;
        const v = voice(this.def, Math.max(0, toNumber(offset) || 0), Math.max(1, toNumber(loops) || 1));
        v.gain.gain.value = this.volume / 100;
        this.voices = this.voices.filter(x => !x.finished);
        this.voices.push(v);
    }

    stop(): void {
        for (const v of this.voices) v.stop();
        this.voices = [];
    }

    setVolume(v: any): void {
        this.volume = toNumber(v) | 0;
        for (const x of this.voices) x.gain.gain.value = this.volume / 100;
    }

    getVolume(): number {
        return this.volume;
    }

    get duration(): number | undefined {
        return this.def && Math.floor(this.def.samples / this.def.rate * 1000);
    }

    get position(): number | undefined {
        const v = this.voices[this.voices.length - 1];
        return this.def && (v ? Math.floor(v.position * 1000) : 0);
    }
}

// ---------------------------------------------------------------- timeline

const timeline = new Map<number, Set<Voice>>();

export function startTimelineSound(c: {s: number; e?: number[][]; stop?: number}): void {
    if (!ctx) return;
    const def = assets.library.chars[c.s];
    if (def?.t !== "sound") return;
    let playing = timeline.get(c.s);
    if (!playing) timeline.set(c.s, playing = new Set());
    for (const v of playing) {
        if (c.stop) v.stop();
        if (v.finished) playing.delete(v);
    }
    if (c.stop) return;
    if (!c.e?.length) {
        playing.add(voice(def, 0, 1));
        return;
    }
    // envelope points: position at 44.1 kHz, left and right level
    const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2), input = ctx.createGain(), start = ctx.currentTime;
    input.channelCount = 2;
    input.channelCountMode = "explicit";
    input.connect(split);
    for (const side of [0, 1]) {
        const g = ctx.createGain();
        split.connect(g, side);
        g.connect(merge, 0, side);
        c.e.forEach(([at, ...level], i) => {
            const t = start + at / 44100, v = level[side] / 32768;
            if (i === 0 || c.e![i - 1][0] === at) g.gain.setValueAtTime(v, t);
            else g.gain.linearRampToValueAtTime(v, t);
        });
    }
    merge.connect(master);
    playing.add(voice(def, 0, 1, input));
}

const streams = new Map<ClipNode, Voice>();

/** Streaming audio is locked to the frames of its clip. */
export function playStream(clip: ClipNode, s: {file: string; start: number}, frame: number): void {
    if (!ctx || !clip.playing || frame < s.start || streams.has(clip)) return;
    streams.set(clip, new Voice(s.file, 0, Infinity, (frame - s.start) / assets.library.stage.fps, 1, true));
}

export function stopStream(clip: ClipNode): void {
    streams.get(clip)?.stop();
    streams.delete(clip);
}
