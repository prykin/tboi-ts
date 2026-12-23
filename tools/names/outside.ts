// The files that were not generated use names of the game too, and nothing but the running game would tell that one of them is out of date.
import {readdirSync, readFileSync} from "node:fs";
import {GAME, ownerOf, rename} from "./index.ts";
import type {Owner} from "./index.ts";

const root = new URL("../..", import.meta.url).pathname;
const OWNERS: Record<string, Owner[]> = {_root: ["root"], "root()": ["root"], "game()": ["game"], $: [ownerOf(0), ownerOf(GAME), "other"]};

function files(): string[] {
    const list = (dir: string) => readdirSync(root + dir).filter(f => f.endsWith(".ts")).map(f => dir + f);
    return [...list("src/"), ...list("src/flash/"), "tools/bot.ts", "tools/latency.ts", "tools/browsers/test.mjs"];
}

/** Names of the original in the code around the generated one, as far as it is clear whose they are: `_root.lev`, `const {men} = _root`. */
export function oldNames(): string[] {
    const found: string[] = [];
    for (const file of files()) readFileSync(root + file, "utf8").split("\n").forEach((line, i) => {
        const uses: [string, string][] = [];
        for (const [, clip, name] of line.matchAll(/(?<![\w$])(_root|root\(\)|game\(\)|\$)[!?]*\.(\w+)/g)) uses.push([clip, name]);
        for (const [, names, clip] of line.matchAll(/\{([^{}]*)\} = (?:[\w.]+\.)?(_root|root\(\)|game\(\)|\$)[;,]/g))
            for (const name of names.split(",")) uses.push([clip, name.split(":")[0].trim()]);
        for (const [clip, name] of uses) {
            const now = OWNERS[clip].map(o => rename(o, name));
            if (now.every(n => n !== name)) found.push(`${file}:${i + 1}: ${clip}.${name} is called ${[...new Set(now)].join(" or ")}`);
        }
    });
    return found;
}
