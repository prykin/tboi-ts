// Shows in the running game what `fixBugs` and `questionableFixes` of src/settings.ts change: every repair of tools/names/bugs.ts that can be seen
// is tried without a setting, with the one that is not its own, which must not change anything, and with its own. In the console of the dev server,
// opened with ?version=eternal&nowait&paused, or with wotl or original for the mistakes of those: (await import("/tools/repairs.ts")).repairs()
// It turns the game upside down: reload the page before anything else is tried.
import {settings} from "../src/settings";
import type {Version} from "../src/versions";
import {errors, start} from "./bot";
import {found} from "./repairs/found";
import {known} from "./repairs/known";
import {older} from "./repairs/older";

/** The version that is running, the address has to name it. */
const version = new URLSearchParams(location.search).get("version") as Version;
const checks = [...known, ...found, ...older].filter(c => (c.in ?? ["eternal"]).includes(version));

interface Result { ok: boolean; name: string; setting: string; original: unknown; other: unknown; repaired: unknown }

/**
 * Every check with the values without a setting, with the wrong and with the right one; `ok` tells whether all are what the dictionary says.
 * `only` is a pattern for the names, `part` takes every n-th check of them.
 */
export async function repairs(only = "", notes?: (list: Result[]) => void, [part, of] = [0, 1]): Promise<Result[]> {
    const list: Result[] = [], before = {...settings};
    const set = (fixBugs: boolean, questionableFixes: boolean) => Object.assign(settings, {fixBugs, questionableFixes});
    try {
        for (const c of checks.filter(c => new RegExp(only).test(c.name)).filter((_, i) => i % of === part)) {
            set(false, false);
            await start(1);
            const values: unknown[] = [], isVisible = c.setting === "fixBugs";
            for (const [mine, other] of [[false, false], [false, true], [true, false]]) {
                // so that the page can answer in between
                await new Promise(go => setTimeout(go));
                set(isVisible ? mine : other, isVisible ? other : mine);
                try {
                    values.push(await c.measure());
                } catch (e) {
                    values.push(String((e as Error).stack).slice(0, 300));
                }
            }
            let ok = false;
            try {
                ok = c.original(values[0]) && c.original(values[1]) && c.repaired(values[2]) && String(values[0]) !== String(values[2]);
            } catch { /* a value of another type */ }
            list.push({ok, name: c.name, setting: c.setting, original: values[0], other: values[1], repaired: values[2]});
            notes?.(list);
        }
    } finally {
        Object.assign(settings, before);
    }
    if (errors.length) list.push({ok: false, name: "errors", setting: "", original: errors.length, other: undefined, repaired: errors[0]});
    return list;
}
