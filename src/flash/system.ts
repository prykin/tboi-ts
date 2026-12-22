// Key, Mouse, SharedObject, fscommand and the MDM Zinc wrapper the Steam build runs in.
import {MovieClip} from "./movieclip";
import {load, remove, save} from "./storage";
import {form, setFullScreen, setMode} from "./window";

const down = new Set<number>();

export const Key = {
    isDown: (code: any): boolean => down.has(Number(code)),
};

export function setKey(code: number, pressed: boolean): void {
    if (pressed) down.add(code); else down.delete(code);
}

export function releaseKeys(): void {
    down.clear();
}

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
        },
        restore(): void {},
        onAppChangeFocus: undefined as ((e: {focus: string}) => void) | undefined,
    },
    FileSystem: {
        loadFile: (path: string): string => load(file(path)) ?? "",
        saveFile(path: string, text: any): void {
            save(file(path), String(text));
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
