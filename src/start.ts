// The page before the game: which release to play, which mistakes of the original to repair and whether to have more comfort than it had.
import "./start.css";
import {base} from "./flash/library";
import {keepSavesUnder, load, save} from "./flash/storage";
import {settings} from "./settings";
import type {Release} from "./versions";

const REPOSITORY = "https://github.com/prykin/tboi-ts";

const SWITCHES: [name: keyof typeof settings, title: string, about: string][] = [
    ["fixBugs", "Fix bugs", "of the original that are only seen or heard"],
    ["questionableFixes", "Fix the questionable ones too", "monsters, items and floors change, the game plays differently"],
    ["qualityOfLife", "Quality of life", "unlocks are shown in the corner and do not stop the game"],
];

/** What was chosen the last time. */
interface Last { version?: string; on?: string[] }

function lastChoice(): Last {
    try {
        return JSON.parse(load("choice") ?? "{}");
    } catch {
        return {};
    }
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
    const e = document.createElement(tag);
    e.className = className;
    e.append(...children);
    return e;
}

/** Up and down of the first gamepad that is used, and whether A is pressed. */
function readPads(): {way: number; ok: boolean} {
    for (const pad of navigator.getGamepads?.() ?? []) {
        if (!pad?.connected || pad.mapping !== "standard") continue;
        const y = pad.axes[1] ?? 0, way = pad.buttons[12]?.pressed || y < -0.5 ? -1 : pad.buttons[13]?.pressed || y > 0.5 ? 1 : 0;
        if (way || pad.buttons[0]?.pressed) return {way, ok: !!pad.buttons[0]?.pressed};
    }
    return {way: 0, ok: false};
}

/** Shows the page until a release is chosen. The settings are set then. */
export function choose(releases: Release[]): Promise<Release> {
    keepSavesUnder("tboi-start:");
    const last = lastChoice();
    return new Promise(done => {
        const page = element("main", "start");
        const all: HTMLButtonElement[] = [];

        for (const release of releases) {
            const logo = element("img", "");
            logo.src = `${base}${release.id}/logo.svg`;
            logo.alt = release.title;
            logo.draggable = false;
            const b = element("button", "release", logo);
            b.onclick = () => {
                const on = SWITCHES.map(([name]) => name).filter(name => settings[name]);
                save("choice", JSON.stringify({version: release.id, on} satisfies Last));
                window.removeEventListener("keydown", keys);
                cancelAnimationFrame(frame);
                page.remove();
                done(release);
            };
            all.push(b);
            page.append(b);
        }

        const switches = element("div", "switches");
        for (const [name, title, about] of SWITCHES) {
            const b = element("button", "switch", element("i", ""), element("b", "", title), element("span", "", about));
            const show = () => b.setAttribute("aria-checked", String(settings[name]));
            b.setAttribute("role", "switch");
            settings[name] = !!last.on?.includes(name);
            b.onclick = () => {
                settings[name] = !settings[name];
                show();
            };
            show();
            all.push(b);
            switches.append(b);
        }
        page.append(switches);

        const ribbon = element("a", "ribbon", "Fork me on GitHub");
        ribbon.href = REPOSITORY;
        ribbon.target = "_blank";
        ribbon.rel = "noopener";
        page.append(ribbon);

        // Nothing is chosen until the first key or button of the gamepad, which only shows where the choice is: at the version that was played
        // last. The mouse takes it away again, so there are never two large logos.
        let at = releases.findIndex(r => r.id === last.version);
        if (at < 0) at = releases.length - 1;
        const isShown = () => page.classList.contains("keys");
        const move = (way: number) => {
            if (isShown()) at = Math.min(all.length - 1, Math.max(0, at + way));
            page.classList.add("keys");
            all[at].focus();
        };
        page.addEventListener("focusin", e => {
            const now = all.indexOf(e.target as HTMLButtonElement);
            if (now >= 0) at = now;
        });
        page.addEventListener("mousemove", e => {
            if (!isShown() || !e.movementX && !e.movementY) return;
            page.classList.remove("keys");
            all[at].blur();
        });
        const keys = (e: KeyboardEvent) => {
            const way = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0, isOk = e.key === "Enter" || e.key === " ";
            if (e.key === "Tab") page.classList.add("keys");
            // a key that is still down from the game before does nothing
            if (way || isOk && (e.repeat || !isShown())) {
                e.preventDefault();
                if (!e.repeat || way) move(way);
            }
        };
        window.addEventListener("keydown", keys);

        let before = readPads(), frame = 0;
        const poll = () => {
            frame = requestAnimationFrame(poll);
            const now = readPads(), {way, ok} = before;
            before = now;
            if (now.way && now.way !== way) move(now.way);
            if (now.ok && !ok) isShown() ? all[at].click() : move(0);
        };
        frame = requestAnimationFrame(poll);

        document.body.append(page);
    });
}
