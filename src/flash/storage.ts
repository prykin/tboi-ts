// Permanent storage: localStorage of the browser. Cookies are not used.
const PREFIX = "tboi:";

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
        return localStorage.getItem(PREFIX + key) ?? undefined;
    } catch (e) {
        failed(e);
        return undefined;
    }
}

export function save(key: string, text: string): void {
    try {
        localStorage.setItem(PREFIX + key, text);
        memory.delete(key);
    } catch (e) {
        failed(e);
        memory.set(key, text);
    }
}

export function remove(key: string): void {
    memory.delete(key);
    try {
        localStorage.removeItem(PREFIX + key);
    } catch (e) {
        failed(e);
    }
}
