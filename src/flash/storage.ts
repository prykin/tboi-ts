// Permanent storage: localStorage of the browser. Cookies are not used.

/** What all names begin with. Each version of the game has its own saves, see src/versions.ts. */
let prefix = "tboi:";
export function keepSavesUnder(p: string): void {
    prefix = p;
}

/** Keeps the game running when the browser forbids storage or it is full; such progress is lost with the page. */
const memory = new Map<string, string>();
let warned = false;

function failed(e: unknown): void {
    if (!warned) console.warn("The browser does not store the progress of the game:", e);
    warned = true;
}

export function load(key: string): string | undefined {
    if (memory.has(key)) return memory.get(key);
    try {
        return localStorage.getItem(prefix + key) ?? undefined;
    } catch (e) {
        failed(e);
        return undefined;
    }
}

export function save(key: string, text: string): void {
    try {
        localStorage.setItem(prefix + key, text);
        memory.delete(key);
    } catch (e) {
        failed(e);
        memory.set(key, text);
    }
}

export function remove(key: string): void {
    memory.delete(key);
    try {
        localStorage.removeItem(prefix + key);
    } catch (e) {
        failed(e);
    }
}
