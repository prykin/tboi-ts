// A console for tests, opened with ~ as in Repentance. It is only there while the game is developed: main.ts does not put it into the build for
// players. The game stands still behind it, unless `pause off` was typed. What it can do is in commands.ts.
import {control} from "./flash/player";
import {addCheats, commands, isSettled, run} from "./commands";
import {statsShown} from "./stats";

/** So many frames the movie goes on after a command, so that it can be seen what has come: stats.ts looks at the numbers with every fifth one. */
const AFTER = 7;
/** Lines that stay, and how many suggestions are shown. */
const LINES = 200, SUGGESTIONS = 12;
/** What was typed before, for this tab only. */
const HISTORY = "tboi:console";

const STYLE = `
    #console { position: fixed; inset: 0 0 auto; z-index: 10; max-height: 60vh; display: flex; flex-direction: column;
        box-sizing: border-box; padding: 8px 12px;
        background: rgb(0 0 0 / 0.8); color: #ddd; font: 13px/1.45 ui-monospace, monospace; font-variant-ligatures: none; }
    #console[hidden] { display: none; }
    #console pre { margin: 0; overflow-y: auto; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; }
    #console .typed { color: #8fb7ff; }
    #console .wrong { color: #ff8a8a; }
    #console label { display: flex; gap: 0.6em; padding-top: 4px; }
    #console input { flex: 1; border: 0; outline: 0; padding: 0; background: none; color: #fff; font: inherit; }
    #console .hints { min-height: 1.45em; color: #888; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #console .hints b { color: #fff; font-weight: normal; }`;

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] =>
    Object.assign(document.createElement(tag), {className, textContent: text});

const panel = make("div"), log = make("pre"), hints = make("div", "hints"), input = make("input");

let isOpen = false, waits = true;
/** The movie stood still before the console was opened, for the bot. */
let wasPaused = false;
/** Frames that the movie still goes on. */
let left = 0;

function write(text: string, className = ""): void {
    log.append(make("div", className, text));
    while (log.childElementCount > LINES) log.firstChild!.remove();
    log.scrollTop = log.scrollHeight;
}

function goOn(frames: number): void {
    left = frames;
    control.paused = false;
}

/** The numbers beside the game run to the new ones although it stands still. */
function showStats(now: number): void {
    if (!isOpen) return;
    if (control.paused) statsShown(now);
    requestAnimationFrame(showStats);
}

function open(on: boolean): void {
    if (on === isOpen) return;
    isOpen = on;
    panel.hidden = !on;
    if (on) {
        wasPaused = control.paused;
        // the keys that are down would stay down, the game does not hear when they are let go
        window.dispatchEvent(new Event("blur"));
        if (waits) control.paused = true;
        input.focus();
        suggest();
        requestAnimationFrame(showStats);
    } else {
        control.paused = wasPaused;
        input.blur();
    }
}

// ------------------------------------------------------------------ suggestions

/** Everything that the line can become, and the one that Tab would take. */
let offers: string[] = [], chosen = -1, typed = "";

/** What can stand behind a command. The room may not be there yet, then there are no names. */
export function namesFor(command: string): string[] {
    try {
        return [...new Set(commands[command]?.complete?.() ?? [])];
    } catch {
        return [];
    }
}

function suggest(): void {
    typed = input.value;
    chosen = -1;
    const [, name, space, rest] = /^\s*(\S*)(\s*)(.*)$/.exec(typed)!, known = [...Object.keys(commands), "help", "step", "pause", "cls"];
    const fits = (x: string, y: string) => x.toLowerCase().includes(y.toLowerCase());
    if (!space) offers = known.filter(c => fits(c, name)).sort((a, b) => Number(b.startsWith(name)) - Number(a.startsWith(name)));
    else {
        const list = name === "help" ? Object.keys(commands) : namesFor(name), first = (x: string) => x.toLowerCase().startsWith(rest.toLowerCase());
        // the whole name before those that only begin with it
        offers = list.filter(x => fits(x, rest)).sort((a, b) => Number(first(b)) - Number(first(a)) || (rest ? a.length - b.length : 0))
            .map(x => `${name} ${x}`);
    }
    if (!typed.trim()) offers = [];
    showHints();
}

function showHints(): void {
    const [name] = typed.trim().split(/\s+/), command = commands[name], from = Math.max(0, Math.min(chosen - 3, offers.length - SUGGESTIONS));
    const seen = offers.slice(from, from + SUGGESTIONS)
        .flatMap((x, i) => [make(from + i === chosen ? "b" : "span", "", x.includes(" ") ? x.slice(x.indexOf(" ") + 1) : x), "   "]);
    const usage = !offers.length && command ? `${name} ${command.args} — ${command.about}` : "";
    hints.replaceChildren(...seen, offers.length > from + SUGGESTIONS ? "…" : "", usage);
}

function complete(by: number): void {
    if (!offers.length) return;
    chosen = (chosen + by + offers.length + (chosen < 0 && by < 0 ? 1 : 0)) % offers.length;
    input.value = offers[chosen];
    showHints();
}

// ------------------------------------------------------------------ what is typed

const history: string[] = JSON.parse(sessionStorage.getItem(HISTORY) ?? "[]");
let place = history.length;

function recall(by: number): void {
    place = Math.max(0, Math.min(history.length, place + by));
    input.value = history[place] ?? "";
    suggest();
}

/** What the console does itself. */
const OWN = [
    ["pause [on|off]", "whether the game stands still behind the console"], ["step [frames]", "lets it go on for so long"],
    ["cls", "empties the console"],
];

function help(name: string): string {
    if (name && !commands[name]) return `There is no command "${name}".`;
    const list = name ? [[name, commands[name]] as const] : Object.entries(commands);
    const lines = [...list.map(([n, {args, about}]) => [`${n} ${args}`, about]), ...name ? [] : OWN];
    const wide = Math.min(44, Math.max(...lines.map(([l]) => l.length)));
    const text = lines.map(([l, about]) => `${l.padEnd(wide)}  ${about}`).join("\n");
    return text + (name ? "" : "\nTab completes, the arrows go through what was typed before.");
}

/** Runs a line and answers in the log. The tests type the same way. */
export function enter(line: string): void {
    write(`> ${line}`, "typed");
    if (history.at(-1) !== line) history.push(line);
    sessionStorage.setItem(HISTORY, JSON.stringify(history.slice(-100)));
    place = history.length;
    const [name, ...rest] = line.trim().split(/\s+/), text = rest.join(" ");
    switch (name) {
        case "help": return write(help(text));
        case "cls": return log.replaceChildren();
        case "pause":
            waits = text ? text !== "off" : !waits;
            control.paused = isOpen && waits;
            return write(`The game ${waits ? "stands still" : "goes on"} behind the console.`);
        case "step":
            goOn(Math.max(1, Number(text) || 1));
            return write(`${left} frame${left > 1 ? "s" : ""}`);
    }
    // the answer comes with the next frame
    if (!wasPaused || isOpen) goOn(AFTER);
    run(line, (answer, isWrong) => write(answer, isWrong ? "wrong" : ""));
}

/** Called after each frame of the movie. */
export function consoleTicked(): void {
    if (!isOpen || !waits || left > 0 && --left > 0) return;
    if (isSettled()) control.paused = true;
}

/** The key left of the 1: ~ and `, on other keyboards ё or §. */
const isKey = (e: KeyboardEvent): boolean => e.code === "Backquote" || /^[`~ёЁ§±]$/.test(e.key);

export function startConsole(): void {
    addCheats();
    panel.id = "console";
    panel.hidden = true;
    const row = make("label");
    Object.assign(input, {spellcheck: false, autocomplete: "off"});
    row.append(">", input);
    panel.append(log, row, hints);
    document.head.append(make("style", "", STYLE));
    document.body.append(panel);
    write("help shows all commands");
    window.addEventListener("keydown", e => {
        if (!isKey(e) || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) open(!isOpen);
    }, true);
    input.addEventListener("input", suggest);
    input.addEventListener("keydown", e => {
        const act = {
            Enter: () => {
                const line = input.value.trim();
                input.value = "";
                if (line) enter(line);
                suggest();
            },
            Tab: () => complete(e.shiftKey ? -1 : 1), ArrowUp: () => recall(-1), ArrowDown: () => recall(1), Escape: () => open(false),
        }[e.key];
        if (!act) return;
        e.preventDefault();
        act();
    });
    // nothing of what is typed or clicked here reaches the game
    for (const type of ["keydown", "keyup", "keypress", "pointerdown", "pointerup", "contextmenu"])
        panel.addEventListener(type, e => e.stopPropagation());
    panel.addEventListener("click", () => getSelection()?.isCollapsed !== false && input.focus());
}
