// Tries the repairs of the mistakes of the original in one version of the game, see tools/repairs.ts. Prints every check, or only the bad ones.
import {chromium} from "playwright";
import {serve} from "./serve.mjs";

const [version, part = "1/1", only = ""] = process.argv.slice(2), [n, of] = part.split("/").map(Number);
serve();
const browser = await chromium.launch(), page = await browser.newPage();
page.on("console", m => m.text().startsWith("CHECK ") && console.log(version.padEnd(9), m.text().slice(6)));
// the first errors of the scripts tell more than the check that has failed
let errors = 0;
page.on("console", m => m.type() === "error" && errors++ < 3 && console.log(version.padEnd(9), m.text().slice(0, 600)));
page.on("pageerror", e => console.log(version.padEnd(9), String(e.stack ?? e).slice(0, 300)));
await page.goto(`http://localhost:4173/?version=${version}&nowait&paused`);
await page.waitForFunction(() => window.flash, undefined, {timeout: 20000}).catch(async () => {
    console.log(version, "does not start:", await page.evaluate(() => document.querySelector("#message")?.textContent));
    process.exit(1);
});
const bad = await page.evaluate(async ([only, all, part]) => {
    const {repairs} = await import("/repairs.js");
    let shown = 0, began = performance.now();
    const show = ({ok, name, original, other, repaired}) => {
        if (all || !ok) console.log(`CHECK ${ok ? "ok  " : "FAIL"} ${name}: ${JSON.stringify([original, other, repaired])} ${Math.round((performance.now() - began) / 100) / 10} s`);
        began = performance.now();
    };
    const list = await repairs(only, list => show(list[list.length - 1]), part);
    shown = list.length;
    // what has gone wrong in between comes last
    if (list[shown - 1]?.name === "errors") show(list[shown - 1]);
    console.log(`CHECK ${list.filter(x => x.ok).length} of ${shown} repairs work`);
    return list.filter(x => !x.ok).length;
}, [only, !!process.env.ALL, [n - 1, of]]);
await browser.close();
process.exit(bad ? 1 : 0);
