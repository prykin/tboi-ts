// Sound objects, StartSound tags and streaming timeline audio on top of WebAudio.
import type {ClipNode} from "./display";
import type {Recording, SoundDef} from "./library";
import {assets, base, findExport} from "./library";
import {Download} from "./download";
import {toNumber} from "./avm1";

let ctx: AudioContext | undefined;
let master: GainNode;
/** All music goes through these filters, one after the other. As they stand they change nothing. */
let music: BiquadFilterNode[];

/** The sample rate of everything that is long, and of the output. */
const RATE = 44100;
/**
 * Decoded audio is large, all of it would take 450 MB. Music and films are decoded in parts while they play. Of the others those that were
 * played lately are kept up to this size, and the sounds of the fights, which are up to a second long, are decoded in advance and stay for good.
 */
const SHORT_SECONDS = 1, KEEP_BYTES = 16e6;
/** An effect that is not there after this time does not come any more. Music and films are then where they would be without the delay. */
const LATE_SECONDS = 0.5;
/**
 * Muffled music: from where on it is quieter, and by how many dB. The three for the high frequencies sound like a low-pass at 345 Hz. That one had to
 * come down from above and took one pitch after the other, like a phaser. These stay where they are, and everything fades at the same time.
 */
const SHELVES = [["lowshelf", 80, -12], ["highshelf", 590, -18.7], ["highshelf", 1804, -20.3], ["highshelf", 7288, -31.6]] as const;
/** Seconds of the way there and of the one back, and how many straight pieces each is made of. */
const DULLS = 1, CLEARS = 1.5, PIECES = 30;
const decoded = new Map<string, AudioBuffer>();
const pending = new Map<string, Promise<AudioBuffer>>();

/** Resolved once the audio hardware runs. That may be never, for example without an output device. */
let running: Promise<void>;
/** Difference between the clock of the sounds and the one of WebAudio, undefined until that one runs. */
let shift: number | undefined;

/** Starts the sound. A browser may refuse, WebKit does if the device is busy. The game goes on without it, the next key tries again. */
export const wakeAudio = (audio: AudioContext): Promise<void> => audio.resume().catch(e => console.info("The sound does not start yet:", e));

export function createAudio(): AudioContext {
    const c = ctx = new AudioContext({latencyHint: "interactive", sampleRate: RATE});
    master = c.createGain();
    master.connect(c.destination);
    music = SHELVES.map(([type, frequency]) => new BiquadFilterNode(c, {type, frequency, gain: 0}));
    music.forEach((filter, i) => filter.connect(music[i + 1] ?? master));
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

/** How dull the music is, from 0 to 1, on its way from one to the other since some time. */
let way = {from: 0, to: 0, since: 0};
function dullness(t: number): number {
    const {from, to, since} = way, x = Math.min(1, Math.max(0, (t - since) / (to ? DULLS : CLEARS)));
    // slow at both ends
    return from + (to - from) * x * x * (3 - 2 * x);
}

/** Takes the high and the lowest frequencies out of the music or gives them back, both softly. Effects and films stay as they are. */
export function muffleMusic(isMuffled: boolean): void {
    if (!ctx) return;
    const t = ctx.currentTime, piece = (isMuffled ? DULLS : CLEARS) / PIECES;
    // the browsers do not agree on what a parameter says while it is on its way, that is why this is not asked from them
    way = {from: dullness(t), to: Number(isMuffled), since: t};
    music.forEach(({gain}, n) => {
        const less = SHELVES[n][2];
        gain.cancelScheduledValues(t);
        gain.setValueAtTime(way.from * less, t);
        for (let i = 1; i < PIECES; i++) gain.linearRampToValueAtTime(dullness(t + i * piece) * less, t + i * piece);
        gain.linearRampToValueAtTime(way.to * less, t + PIECES * piece);
    });
}

/** Time for the positions of sounds. The game waits for the end of music and effects, so it has to go on in silence too. */
function now(): number {
    return shift === undefined ? performance.now() / 1000 : ctx!.currentTime + shift;
}

// ---------------------------------------------------------------- loading

const packs = new Map<string, Download>();
const alone = new Map<string, Download>();

const sounds = () => Object.values(assets.library.chars).filter((c): c is SoundDef => c.t === "sound");
const address = (file: string) => `${base}sounds/${file}`;

/** All sounds of a pack that this version has. */
function packOf(name: string): Download {
    let d = packs.get(name);
    if (!d) packs.set(name, d = new Download(address(name), 0, Math.max(...sounds().map(s => s.pack === name ? s.at! + s.size : 0))));
    return d;
}

function apart(s: Recording): Download {
    const d = new Download(address(s.pack ?? s.file), s.at ?? 0, s.size);
    alone.set(s.file, d);
    return d;
}

/** Where the bytes of a sound come from. If its pack has not come so far yet, they are asked for on their own. */
function sourceOf(s: Recording): {from: Download; at: number} {
    const from = alone.get(s.file), pack = s.pack && !from ? packOf(s.pack) : undefined;
    return pack && pack.have >= s.at! + s.size ? {from: pack, at: s.at!} : {from: from ?? apart(s), at: 0};
}

/** Some bytes of a sound. If the browser can not read its blob any more, they are fetched once again. */
async function read(s: Recording, first = 0, end = s.size): Promise<ArrayBuffer> {
    const {from, at} = sourceOf(s);
    from.need(at + end);
    try {
        return await from.read(at + first, at + end);
    } catch {
        const again = apart(s);
        again.need(end);
        return again.read(first, end);
    }
}

function decode(s: Recording): Promise<AudioBuffer> {
    const ready = decoded.get(s.file);
    if (ready) {
        // most recently used last
        decoded.delete(s.file);
        decoded.set(s.file, ready);
        return Promise.resolve(ready);
    }
    let p = pending.get(s.file);
    if (!p) pending.set(s.file, p = read(s).then(b => ctx!.decodeAudioData(b)).then(b => {
        decoded.set(s.file, b);
        let size = 0;
        for (const [k, x] of [...decoded].reverse()) if (x.duration > SHORT_SECONDS) {
            size += x.length * x.numberOfChannels * 4;
            // the current one may be larger than that
            if (size > KEEP_BYTES && x !== b) decoded.delete(k);
        }
        return b;
    }).finally(() => pending.delete(s.file)));
    return p;
}

/** So many effects are decoded at the same time. Nothing else waits for them: a browser may take its time or never come to an end with one. */
const DECODERS = 3;

/** Loads the effects: those that all versions have, then the newer ones. The short ones are decoded as soon as they are there. */
export async function loadEffects(): Promise<void> {
    const list = sounds().filter(s => s.pack).sort((a, b) => a.at! - b.at!);
    for (const name of [...new Set(list.map(s => s.pack!))].sort((a, b) => Number(/-new/.test(a)) - Number(/-new/.test(b)))) {
        const pack = packOf(name), short = list.filter(s => s.pack === name && s.samples / s.rate < SHORT_SECONDS), loading = pack.load();
        const decodeShort = async () => {
            for (let s; s = short.shift();) {
                await pack.until(s.at! + s.size);
                await decode(s).catch(e => console.error("Can not load sound", s.file, e));
            }
        };
        // without the pack there is nothing to decode, that is reported below
        for (let i = 0; i < DECODERS; i++) decodeShort().catch(() => {});
        await loading.catch(e => console.error("Can not load the effects", e));
    }
}

const downloadOf = (name: string): Download | undefined => {
    const s = assets.library.chars[findExport(name)!];
    return s?.t !== "sound" ? undefined : s.pack ? packOf(s.pack) : sourceOf(s).from;
};

/** Whether a sound of this version is still not there. */
export const isMissing = (name: string): boolean => downloadOf(name)?.complete === false;

/** Loads a sound ahead, with the pack that it is in. */
export const loadAhead = async (name: string): Promise<void> => downloadOf(name)?.load();

/** Loads the first seconds of a film, the others come while it plays. */
export async function loadFilm(file: string, seconds: number): Promise<void> {
    const s = Object.values(assets.library.chars).map(c => c.t === "sprite" ? c.stream : undefined).find(x => x?.file === file);
    if (!s) return;
    const end = Math.min(s.size, Math.ceil(seconds * RATE / FRAME) * s.frame!), {from} = sourceOf(s);
    from.need(end);
    await from.until(end);
}

// ---------------------------------------------------------------- playing

/** One playing sound. It exists before its file is there, so that the position is right from the start. */
abstract class Voice {
    readonly gain = ctx!.createGain();
    ended = false;
    protected startedAt = now();
    /** Its first part is not there yet, and it is one that begins late then. */
    protected waits = false;

    /** `offset` and `length` in seconds. */
    protected constructor(protected readonly offset: number, protected readonly length: number, protected readonly loops: number, out: AudioNode) {
        this.gain.connect(out);
    }

    /** Seconds from the beginning of the sound. */
    get position(): number {
        if (this.ended) return this.length;
        if (this.waits) return this.offset;
        const t = this.offset + now() - this.startedAt;
        return this.loops > 1 ? t % this.length : Math.min(this.length, t);
    }

    get finished(): boolean {
        return this.ended || this.loops === 1 && this.position === this.length;
    }

    stop(): void {
        if (this.ended) return;
        this.ended = true;
        this.silence();
        this.gain.disconnect();
    }

    protected abstract silence(): void;

    protected fail(file: string, e: unknown): void {
        console.error("Can not play sound", file, e);
        this.ended = true;
    }
}

function end(s: AudioBufferSourceNode): void {
    s.onended = null;
    s.stop();
}

/** An effect. `skip` and the length cut the encoder delay and padding. */
class Effect extends Voice {
    private source: AudioBufferSourceNode | undefined;

    constructor(s: SoundDef, offset: number, loops: number, out: AudioNode) {
        const length = s.samples / s.rate, skip = s.seek / s.rate, silent = shift === undefined;
        super(offset, length, loops, out);
        decode(s).then(buffer => running.then(() => {
            if (this.ended) return;
            const waited = now() - this.startedAt;
            if (!silent && loops === 1 && waited > LATE_SECONDS) return this.stop();
            const from = Math.min(skip, buffer.duration), at = offset + (silent ? waited : 0), rest = length * loops - at;
            if (rest <= 0) return this.stop();
            const s = this.source = ctx!.createBufferSource();
            s.buffer = buffer;
            s.connect(this.gain);
            s.onended = () => this.stop();
            if (loops > 1) {
                s.loop = true;
                s.loopStart = from;
                s.loopEnd = Math.min(buffer.duration, from + length);
                s.start(0, from + at % length);
                if (loops < 1e4) s.stop(ctx!.currentTime + rest);
            } else s.start(0, from + at, rest);
        })).catch(e => this.fail(s.file, e));
    }

    protected silence(): void {
        if (this.source) end(this.source);
    }
}

/** Samples in a frame of an MP3, and frames in a part: 1.3 seconds. */
const FRAME = 1152, PART = 50;
/** The decoder needs some frames before a part, their own sound is wrong. With them the parts are the same as the whole file. */
const BEFORE = 4;
/** Seconds that are decoded ahead, and those that are loaded before anything else. */
const DECODED_AHEAD = 4, LOADED_AHEAD = 15;

/** Music that is not there yet begins at its beginning when it comes. After this time its clock goes on in silence, milliseconds. */
const LATEST_BEGINNING = 5000;

/** Seconds from the wish to play a track until it is heard, always the same. That is enough to start one that is ready exactly at its beginning. */
const DELAY = 0.03, MARGIN = 0.01;

/** The first parts of the tracks that were played last or that follow the present one. */
const beginnings = new Map<string, Promise<AudioBuffer>>();
const KEEP_BEGINNINGS = 6;

/** Part `n` with the frames before it. */
async function part(s: Recording, n: number): Promise<AudioBuffer> {
    const first = Math.max(0, n * PART - BEFORE) * s.frame!, end = Math.min(s.size, (n + 1) * PART * s.frame!);
    return ctx!.decodeAudioData(await read(s, first, end));
}

function beginning(s: Recording): Promise<AudioBuffer> {
    let p = beginnings.get(s.file);
    beginnings.delete(s.file);
    if (!p) (p = part(s, 0)).catch(() => beginnings.delete(s.file));
    beginnings.set(s.file, p);
    for (const old of beginnings.keys()) if (beginnings.size > KEEP_BEGINNINGS) beginnings.delete(old);
    return p;
}

/**
 * Music and films. They begin as soon as their first part is there, the others are loaded and decoded in the meantime. The clock goes on if one
 * comes too late: the game waits for the end of its music by the time, and a film has to fit its pictures. Only music may begin later.
 */
class Track extends Voice {
    private readonly sources = new Set<AudioBufferSourceNode>();

    /** `skip` in samples. */
    constructor(private readonly s: Recording, skip: number, length: number, offset: number, out: AudioNode = master, isMusic = false) {
        super(offset, length, 1, out);
        // without a sound device there is nothing to wait for
        this.waits = isMusic && shift !== undefined;
        this.play(skip).catch(e => this.fail(s.file, e));
    }

    private async play(skip: number): Promise<void> {
        const s = this.s, c = ctx!, end = Math.min(s.size / s.frame! * FRAME, skip + Math.round(this.length * RATE));
        await running;
        if (this.waits) {
            const n = Math.floor((skip + this.offset * RATE) / FRAME / PART), {from, at} = sourceOf(s), wished = this.startedAt;
            from.need(at + Math.min(s.size, (n + 1) * PART * s.frame!));
            const first = n ? part(s, n) : beginning(s);
            await Promise.race([first, new Promise(go => setTimeout(go, LATEST_BEGINNING))]);
            this.waits = false;
            // a track that is ready begins exactly when it was asked for
            if (now() - wished > DELAY - MARGIN) this.startedAt = now();
        }
        // The time of the first sample of the file, in samples. All parts begin at whole ones, that is why they fit together without a click.
        const zero = Math.round((this.startedAt - shift! - this.offset + DELAY) * RATE) - skip;
        const here = () => Math.ceil((c.currentTime + MARGIN) * RATE) - zero;
        for (let done = Math.max(skip + Math.round(this.offset * RATE), here()); !this.ended;) {
            if (done >= end) return this.stop();
            const n = Math.floor(done / FRAME / PART), {from, at} = sourceOf(s);
            from.need(at + (Math.ceil((done + LOADED_AHEAD * RATE) / FRAME)) * s.frame!);
            const buffer = await (n ? part(s, n) : beginning(s));
            if (this.ended) return;
            const start = Math.max(done, here()), next = Math.min(end, (n + 1) * PART * FRAME);
            if (start < next) {
                const source = c.createBufferSource();
                source.buffer = buffer;
                source.connect(this.gain);
                this.sources.add(source);
                source.onended = () => {
                    this.sources.delete(source);
                    if (next !== end) return;
                    this.ended = true;
                    this.gain.disconnect();
                };
                source.start((zero + start) / RATE, (start - Math.max(0, n * PART - BEFORE) * FRAME) / RATE, (next - start) / RATE);
                if (next === end) return;
            }
            // a part that came too late is left out, and all others whose time is over too
            done = Math.max(next, here());
            for (let wait; !this.ended && (wait = (done - here()) / RATE - DECODED_AHEAD) > 0;) {
                await new Promise(go => setTimeout(go, Math.max(50, wait * 1000)));
            }
        }
    }

    /** At the end of its time the last moment is still to be heard. */
    stop(): void {
        if (!this.ended && this.sources.size && this.position === this.length) this.ended = true;
        else super.stop();
    }

    protected silence(): void {
        for (const s of this.sources) end(s);
        sourceOf(this.s).from.rest();
    }
}

function voice(s: SoundDef, offset: number, loops: number, out = master as AudioNode, isMusic = false): Voice {
    return s.frame ? new Track(s, s.seek, s.samples / s.rate, offset, isMusic ? music[0] : out, isMusic) : new Effect(s, offset, loops, out);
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
        if (ctx && n?.t === "sound") (n.frame ? beginning(n) : decode(n)).catch(() => {});
    }

    loadSound(name: any, _streaming?: any): void {
        this.attachSound(name);
    }

    start(offset?: any, loops?: any): void {
        if (!ctx || !this.def) return;
        const v = voice(this.def, Math.max(0, toNumber(offset) || 0), Math.max(1, toNumber(loops) || 1), master, true);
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
export function playStream(clip: ClipNode, s: Recording & {start: number}, frame: number): void {
    if (!ctx || !clip.playing || frame < s.start || streams.has(clip)) return;
    streams.set(clip, new Track(s, 0, s.size / s.frame! * FRAME / RATE, (frame - s.start) / assets.library.stage.fps));
}

export function stopStream(clip: ClipNode): void {
    streams.get(clip)?.stop();
    streams.delete(clip);
}
