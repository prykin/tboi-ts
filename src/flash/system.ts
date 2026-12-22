// Key, Mouse, SharedObject, fscommand and the MDM Zinc wrapper the Steam build runs in.
import {MovieClip} from "./movieclip";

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

const PREFIX = "tboi:";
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
        const s = localStorage.getItem(key);
        if (s) {
            this.saved = s;
            this.data = decode(s);
        }
    }

    flush(): boolean {
        // holes of sparse arrays become explicit undefined, as in an .sol file they are simply absent
        const s = encode(this.data);
        if (s !== this.saved) localStorage.setItem(this.key, this.saved = s);
        return true;
    }

    clear(): void {
        for (const k of Object.keys(this.data)) delete this.data[k];
        localStorage.removeItem(this.key);
        this.saved = "";
    }
}

const objects = new Map<string, LocalSharedObject>();

export const SharedObject = {
    getLocal(name: string, path = ""): LocalSharedObject {
        const key = PREFIX + "so:" + path + name;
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

export function toggleFullScreen(on: boolean): void {
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

export function fscommand(command: string, _args?: any): void {
    if (command === "fullscreen") toggleFullScreen(String(_args) === "true");
}

const baseName = (p: string) => p.replace(/^.*[\\/]/, "");

export const mdm = {
    Application: {
        path: "",
        exit(): void {
            flushSharedObjects();
        },
        restore(): void {},
        onAppChangeFocus: undefined as any,
    },
    FileSystem: {
        loadFile: (p: string): string => localStorage.getItem(PREFIX + "file:" + baseName(p)) ?? "",
        saveFile(p: string, text: any): void {
            localStorage.setItem(PREFIX + "file:" + baseName(p), String(text));
        },
        deleteFile(p: string): void {
            localStorage.removeItem(PREFIX + "file:" + baseName(p));
        },
    },
    Forms: {
        thisForm: {
            x: 0, y: 0, width: 800, height: 620,
            hideCaption(_on: boolean): void {},
            showFullScreen(on: boolean): void {
                toggleFullScreen(on);
            },
        },
    },
    Process: {
        // Steam achievements were unlocked by a helper process, there is nothing to start here
        create(..._args: any[]): number {
            return 0;
        },
        setParams(_args: any): void {},
    },
    System: {
        DirectX: {enable(..._args: any[]): void {}, disable(): void {}},
        getResolution: (): [number, number] => [screen.width, screen.height],
        macVerString: undefined as string | undefined,
        winVerString: "Windows",
    },
};
