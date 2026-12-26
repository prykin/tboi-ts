// Key, Mouse, SharedObject, fscommand and the MDM Zinc wrapper the Steam build runs in.
import {MovieClip} from "./movieclip";
import {load, remove, save} from "./storage";
import {closeWindow, form, setFullScreen, setMode} from "./window";

/** Keys as the scripts see them, this changes only between two frames of the movie. */
const down = new Set<number>();

/** The devices that hold a key right now. */
const holders = new Map<number, Set<string>>();

/** Presses and releases that the scripts have not seen yet, in the order in which they happened. */
let pending: {code: number; pressed: boolean}[] = [];

export const Key = {
    isDown: (code: any): boolean => down.has(Number(code)),
};

/** The one of two keys that was pressed last, undefined unless both are down. */
export function lastOfBoth(a: number, b: number): number | undefined {
    // a set keeps the order in which the keys were added
    const both = [...down].filter(code => code === a || code === b);
    return both.length > 1 ? both[1] : undefined;
}

export function setKey(code: number, pressed: boolean, device = "keyboard"): void {
    let h = holders.get(code);
    if (!h) holders.set(code, h = new Set());
    const before = h.size > 0;
    if (pressed) h.add(device); else h.delete(device);
    if (before !== h.size > 0) pending.push({code, pressed});
}

export const heldBy = (device: string, codes: number[]): boolean => codes.some(code => holders.get(code)?.has(device));

export function releaseKeys(): void {
    for (const [code, h] of holders) if (h.size) {
        h.clear();
        pending.push({code, pressed: false});
    }
}

/**
 * Hands the input over to the scripts, called before every frame of the movie. A key changes at most once per frame, so that a press
 * is seen even when the key was released before the frame began, and so is a short release between two presses.
 */
export function takeKeys(): void {
    const changed = new Set<number>();
    pending = pending.filter(({code, pressed}) => {
        if (changed.has(code)) return true;
        changed.add(code);
        if (pressed) down.add(code); else down.delete(code);
        return false;
    });
}

export const keysWaiting = (): boolean => pending.length > 0;

const mouseListeners: any[] = [];

export const Mouse = {
    addListener(l: any): void {
        if (l && !mouseListeners.includes(l)) mouseListeners.push(l);
    },
    removeListener(l?: any): boolean {
        const i = mouseListeners.indexOf(l);
        if (i >= 0) mouseListeners.splice(i, 1);
        return i >= 0;
    },
};

export function broadcastMouse(event: string): void {
    for (const l of mouseListeners.slice()) l[event]?.();
}

export class ContextMenu {
    hideBuiltInItems(): void {}
}

// ---------------------------------------------------------------- persistence

const UNDEFINED = "\u0000undefined", NAN = "\u0000NaN";

const encode = (v: any): string => JSON.stringify(v, (_, x) => x === undefined ? UNDEFINED : typeof x === "number" && x !== x ? NAN : x instanceof MovieClip ? UNDEFINED : x);
const decode = (s: string): any => {
    const walk = (v: any): any => {
        if (v === UNDEFINED) return undefined;
        if (v === NAN) return NaN;
        if (v && typeof v === "object") for (const k of Object.keys(v)) v[k] = walk(v[k]);
        return v;
    };
    return walk(JSON.parse(s));
};

class LocalSharedObject {
    data: any = {};
    private saved = "";
    private readonly key: string;

    constructor(key: string) {
        this.key = key;
        const s = load(key);
        if (!s) return;
        try {
            this.data = decode(s);
            this.saved = s;
        } catch (e) {
            // a damaged file counts as a missing one, the game then restores the progress from its serial.txt
            console.warn(`Damaged save ${key}:`, e);
        }
    }

    flush(): boolean {
        // holes of sparse arrays become explicit undefined, as in an .sol file they are simply absent
        const s = encode(this.data);
        if (s !== this.saved) save(this.key, this.saved = s);
        return true;
    }

    clear(): void {
        for (const k of Object.keys(this.data)) delete this.data[k];
        remove(this.key);
        this.saved = "";
    }
}

const objects = new Map<string, LocalSharedObject>();

export const SharedObject = {
    getLocal(name: string, path = ""): LocalSharedObject {
        const key = "so:" + path + name;
        let o = objects.get(key);
        if (!o) objects.set(key, o = new LocalSharedObject(key));
        return o;
    },
};

/** Flash writes shared objects when the player quits; browsers may not get the chance, so this also runs periodically. */
export function flushSharedObjects(): void {
    for (const o of objects.values()) o.flush();
}

// ---------------------------------------------------------------- host application

export function fscommand(_command: string, _args?: any): void {}

const file = (path: string) => "file:" + path.replace(/^.*[\\/]/, "");

export const mdm = {
    Application: {
        path: "",
        exit(): void {
            flushSharedObjects();
            closeWindow();
        },
        restore(): void {},
        onAppChangeFocus: undefined as ((e: {focus: string}) => void) | undefined,
    },
    FileSystem: {
        loadFile: (path: string): string => load(file(path)) ?? "",
        saveFile(path: string, text: any): void {
            const name = file(path);
            // the game writes "10" into this one every three seconds and never reads it; one that is still there from before goes away
            if (name === "file:myFile.txt") remove(name);
            else save(name, String(text));
        },
        deleteFile(path: string): void {
            remove(file(path));
        },
    },
    Forms: {
        thisForm: Object.assign(form, {
            x: 0, y: 0,
            hideCaption(_on: boolean): void {},
            showFullScreen: setFullScreen,
        }),
    },
    Process: {
        // Steam achievements were unlocked by a helper process, there is nothing to start here
        create(..._args: any[]): number {
            return 0;
        },
        setParams(_args: any): void {},
    },
    System: {
        DirectX: {
            enable: (width?: number, height?: number, _colors?: number): void => setMode(width, height),
            disable: (): void => setMode(),
        },
        getResolution: (): [number, number, number] => [screen.width, screen.height, 32],
        // on Windows this property does not exist and Zinc returns a function, which is how the game recognizes Windows
        macVerString: "[type Function]",
        winVerString: "Windows",
    },
};
