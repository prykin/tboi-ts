// The window of the Steam build on the page: its size, display modes and full screen.

/** Height of the title bar, which is a part of the window size the game asks for. */
const CAPTION = 20;

/** The game sets the size of this window for the three sizes in its options. */
export const form = {width: 800, height: 600 + CAPTION};

/** Display mode the game switches the monitor to in full screen. */
let mode: [number, number] | undefined;

/** What the game asked for, what the browser does, and whether the browser went back to a window without being asked. */
let wanted = false, active = false, left = false;

/**
 * Size of the window or, in full screen, of the display mode. The movie runs with `allowscale=false`: the stage stays centred in its real
 * size and the game itself picks the scale of `_root` for each of these sizes. The page shows this area as large as it can.
 */
export function windowSize(): [number, number] {
    return wanted && mode ? mode : [form.width, form.height - CAPTION];
}

export function setMode(width?: number, height?: number): void {
    mode = width && height ? [width, height] : undefined;
}

export function setFullScreen(on: boolean): void {
    wanted = on;
    left = false;
    sync();
}

/** Browsers enter full screen only after a click or a key press, so after a start in full screen this waits for the next input. */
function sync(): void {
    if (left || wanted === !!document.fullscreenElement) return;
    if (!wanted) document.exitFullscreen().catch(() => {});
    else if (navigator.userActivation?.isActive !== false) document.documentElement.requestFullscreen?.({navigationUI: "hide"})?.catch(() => {});
}

let closed: (() => void) | undefined;

/** `f` is called when the game has closed its window. */
export function onClose(f: () => void): void {
    closed = f;
}

/** Browsers close a tab only if a link or a script has opened it. In other ones the page stays and has to say that the game is over. */
export function closeWindow(): void {
    setFullScreen(false);
    closed?.();
    window.close();
}

/** The game goes back to its window when it hears that it lost the focus; it ignores that for the first seconds, so this may be true for long. */
export function leftFullScreen(): boolean {
    return left;
}

/** Milliseconds without a movement after which the cursor disappears in full screen. */
const REST = 2000;

/** Until the mouse moves. */
export const hideCursor = (): void => document.documentElement.classList.add("rest");

function watchCursor(): void {
    const page = document.documentElement, filled = matchMedia("(display-mode: fullscreen)");
    let timer = 0, x = -1, y = -1;
    const wake = () => {
        page.classList.remove("rest");
        clearTimeout(timer);
        if (document.fullscreenElement || filled.matches) timer = window.setTimeout(() => page.classList.add("rest"), REST);
    };
    // browsers report a movement also when only the page under the cursor has changed
    window.addEventListener("pointermove", e => {
        if (e.clientX === x && e.clientY === y) return;
        [x, y] = [e.clientX, e.clientY];
        wake();
    });
    window.addEventListener("pointerdown", wake);
    document.addEventListener("fullscreenchange", wake);
    filled.addEventListener("change", wake);
}

export function watchFullScreen(): void {
    watchCursor();
    // Escape pauses the game. Where the browser allows it, Escape has to be held to leave full screen.
    const keyboard: {lock?(keys: string[]): Promise<void>; unlock?(): void} | undefined = (navigator as any).keyboard;
    document.addEventListener("fullscreenchange", () => {
        const now = !!document.fullscreenElement;
        left = active && !now && wanted;
        active = now;
        if (now) keyboard?.lock?.(["Escape"]).catch(() => {});
        else keyboard?.unlock?.();
        if (now) sync();
    });
    window.addEventListener("pointerup", sync);
    window.addEventListener("keydown", sync);
}
