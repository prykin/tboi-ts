// Plays the real build in one browser engine: start by a click, keyboard, sound, saves, full screen and a tour with the bot.
import {existsSync, readFileSync, writeFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import * as engines from "playwright";
import {serve} from "./serve.mjs";

const name = process.argv[2], mute = name.endsWith("-mute");
serve();
let failed = 0;
const check = (what, ok, detail = "") => {
    if (!ok) failed++;
    console.log(`${name.padEnd(12)} ${ok ? "ok  " : "FAIL"} ${what}${detail === "" ? "" : ": " + (typeof detail === "string" ? detail : JSON.stringify(detail))}`);
};

const browser = await engines[name.replace("-mute", "")].launch({headless: false});
const context = await browser.newContext({viewport: null});
const page = await context.newPage();
const problems = [];
/** From the wish to open another page until it is there. WebKit breaks off the sounds that are just being read then. */
let leaving = false;
page.on("framenavigated", () => leaving = false);
// Chromium complains about reading the canvas for screenshots, Firefox about downloads that a reload interrupts and about its own way to unzip,
// whatever is unzipped and how. That the drawings are right is checked in loading().
page.on("console", m => ["error", "warning"].includes(m.type()) && !/ReadPixels|Navigated away|execution of microtasks/.test(m.text())
    && !(leaving && /^Can not (play|load) sound/.test(m.text()))
    // a page that was opened by its address has no click that would allow the sound
    && !(/AudioContext was (prevented|not allowed)/.test(m.text()) && page.url().includes("nowait")) && problems.push(`${m.text().slice(0, 300)} ${m.location().url}`));
page.on("pageerror", e => problems.push(String(e.stack ?? e).slice(0, 300)));
const go = url => {
    leaving = true;
    return url ? page.goto(`http://localhost:4173/${url}`) : page.reload();
};
/** The game runs, and all of its drawings are there: the bot does not wait for them. */
const ready = () => page.waitForFunction(() => window.flash?.display._root?.saveFile && flash.geometry.every(f => f.data), undefined, {timeout: 60000});
const until = (f, arg, timeout = 20000) => page.waitForFunction(f, arg, {timeout}).then(() => true, () => false);

/** Holds F until the game has seen it, the software rendering here takes long for a frame. */
async function pressF() {
    const full = await page.evaluate(() => !!flash.display._root.saveFile.data.full);
    await page.keyboard.down("KeyF");
    await until(old => !!flash.display._root.saveFile.data.full !== old, full);
    await page.keyboard.up("KeyF");
    await page.waitForTimeout(400);
}

/** Skips frames without drawing them. */
const skip = n => page.evaluate(n => {
    for (let i = 0; i < n; i++) flash.step();
}, n);

/** Opens the page and clicks on the logo of a version. */
async function open(version = "Eternal Edition") {
    await go("?");
    await page.locator(".release", {has: page.getByAltText(version, {exact: true})}).click({timeout: 60000});
    await ready();
}

/** The page before the game: what is on it, the switches and what it remembers. */
async function choice() {
    await go("?");
    await page.waitForSelector(".release");
    await until(() => [...document.querySelectorAll(".release img")].every(i => i.complete));
    const look = () => page.evaluate(() => ({
        logos: [...document.querySelectorAll(".release img")].filter(i => i.naturalWidth > 0).map(i => i.alt),
        on: [...document.querySelectorAll(".switch")].map(s => s.getAttribute("aria-checked")).join(),
        fits: [...document.querySelectorAll(".release, .switch")].every(e => {
            const r = e.getBoundingClientRect();
            return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
        }),
        link: document.querySelector(".ribbon").href,
        large: [...document.querySelectorAll(".release")].filter(b => getComputedStyle(b).transform !== "none").map(b => b.firstChild.alt),
    }));
    // the mouse may stand on a logo from the start
    await page.mouse.move(2, 2);
    await page.waitForTimeout(300);
    const first = await look();
    await page.screenshot({path: `/out/${name}-start.png`});
    check("the start shows three versions and three switches", first.logos.length === 3 && first.on === "false,false,false" && first.fits && !first.large.length
        && first.link === "https://github.com/prykin/tboi-ts", first);
    await page.hover(".release:nth-child(2)");
    await page.waitForTimeout(300);
    const hovered = (await look()).large;
    // the first key only shows the choice, it stands on the version that was played last, below it are the switches
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    const shown = (await look()).large;
    check("only the logo under the mouse or the one chosen with the keyboard is large", hovered.join() === "Wrath of the Lamb" && shown.join() === "Eternal Edition",
        {hovered, shown});
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    const all = (await look()).on;
    await page.keyboard.press("Enter");
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await ready();
    const game = await page.evaluate(() => ({title: document.title, state: flash.audio.state, saves: Object.keys(localStorage).join()}));
    await go("?");
    await page.waitForSelector(".release");
    await page.keyboard.press("ArrowDown");
    const again = (await look()).on, focus = await page.evaluate(() => document.activeElement?.querySelector("img")?.alt);
    check("the start works with the keyboard and remembers the choice", all === "true,true,true" && again === "true,true,false"
        && game.title === "The Binding of Isaac" && focus === "The Binding of Isaac", {all, again, focus, ...game});
    await page.evaluate(() => localStorage.clear());
}

/** Blown walls of secret rooms, the stains at half a heart, the first shop and the seed: as in the original without the setting, `eased` is from bot.comforts(). */
const isEased = ({ways, stains, floors: [a, b, c, d], shops, doors, lifts: [held, free]}) =>
    // the shop of the first floor, also of a double one, needs no key and takes none, the one of the third floor does
    shops.join(" | ") === "out 0,in 0,out 0,in 0,out 0,in 0 | in 0,in 1,in 0,in 1,out 0,in 0" &&
    // and its door has no keyhole (9) while a fight keeps it closed (4), it opens (1) like any other; all doors of shops have a cent above
    doors.join() === "9 9 9,9 9 1,9 9 9,9 9 1,9 9 9,9 9 1,4 4 1 cent,4 4 1 cent,4 4 1 cent,4 4 1 cent,9 9 9 cent,9 9 1 cent" &&
    // Isaac walks while he holds something up, for as long as the original lets him do that, but he does not shoot
    held.way === 0 && free.way > 20 && free.frames === held.frames && free.frames > 15 && !held.shots && !free.shots &&
    ways.join(" ") === "10,17,10 10,17,17" && stains.join(" ") === "yes,yes,yes yes,no,yes" && a !== b && c === d && c !== a;

/** What bot.flies() finds: with the setting nobody goes after an Eternal Fly that circles, all the others do what they did. */
const areFliesLeftAlone = ({circling: [without, eased], others, freed}, id) => id === "original" ? without === undefined :
    /tear.* 96,much,true fly fly 96$/.test(without) && eased === "nobody 96,4.01,true monster monster 96" &&
    others.every(names => ["bird", "blue", "bomb", "demon", "meat", "spider", "tear"].every(name => names.includes(name))) &&
    // without its owner it is a target again and looks like an attack fly, in the Eternal Edition only with the setting
    freed.every((x, i) => new RegExp(`^18,20,false,${id === "wotl" || i ? "red" : "white"},118 .*demon.* true$`).test(x));

/** The bird takes whom it likes: about once in ten times it does not come to the other monster before the time is over, then it gets another try. */
async function watchFlies() {
    let flies;
    for (let i = 0; i < 3; i++) {
        flies = await page.evaluate(() => bot.flies());
        const [without, eased] = flies.others;
        if (flies.circling[1]?.split(" ")[0] !== "nobody" || without.includes("bird") && eased.includes("bird")) break;
    }
    return flies;
}

/** The panel with the numbers of Isaac: without the setting, with it on a page that is as narrow as the game, and on one twice as wide as high. */
const panelShown = () => page.evaluate(() => {
    const texts = [], {settings} = flash, before = settings.qualityOfLife, panel = document.querySelector("#stats"), high = innerHeight;
    const width = Object.getOwnPropertyDescriptor(window, "innerWidth");
    for (const [on, wide] of [[false, high * 2], [true, high * 4 / 3], [true, high * 2]]) {
        settings.qualityOfLife = on;
        window.innerWidth = wide;
        flash.render();
        bot.step(10);
        texts.push(panel.hidden ? "" : panel.innerText.trim().split(/\s+/).join(" "));
    }
    const {top, bottom} = panel.getBoundingClientRect(), game = document.querySelector("#stage").getBoundingClientRect();
    const icons = panel.querySelectorAll("svg path").length, {left} = panel.querySelector("svg").getBoundingClientRect();
    const {right} = panel.querySelector("span").getBoundingClientRect();
    settings.qualityOfLife = before;
    Object.defineProperty(window, "innerWidth", width);
    flash.render();
    bot.step(10);
    return {texts, icons, left, right, game: game.left, middle: (top + bottom - game.top - game.bottom) / 2};
});
const isBeside = ({texts: [without, narrow, text], icons, left, right, game, middle}, id) => !without && !narrow && left > 5 && right < game && Math.abs(middle) < 2 &&
    // in the middle of the field, which goes on for some pixels in the picture of the game
    Math.abs(left + right - game) < 15 &&
    icons === (id === "original" ? 6 : 7) && /^\d\.\d\d \d+\.\d\d \d+\.\d\d \d+\.\d\d -?\d+( [\d.]+%){1,2}$/.test(text);

/** The damage with the Magic Mushroom: the change stands beside the old number, that one runs to the new one, then the change fades. */
const areChangesRight = ({found, lost, both, floors: {changed, comes, dark}}) => {
    const runs = (list, sign, colour) => {
        const [first, , middle, there, fades, last] = list.map(x => x.split(" ")), by = (last[0] - first[0]).toFixed(2);
        return +by * sign > 0 && first.join(" ") === `${first[0]} ${sign > 0 ? "+" : ""}${by} ${colour} 1.0` && list[1] === list[0] && last.length === 1 &&
            (middle[0] - first[0]) * sign > 0 && (last[0] - middle[0]) * sign > 0 && there[0] === last[0] && there[3] === "1.0" && fades[3] === "0.5";
    };
    const [, first, , , , sum] = both.map(x => x.split(" ")), one = found[0].split(" ")[1];
    return runs(found, 1, "more") && runs(lost, -1, "less") && first[1] === one && +sum[1] > +one && !changed.length && comes.length === 2 && !dark;
};

/** The numbers of Isaac beside the game, in a room where the bot already plays. */
async function numbersBeside(title, id) {
    const numbers = await page.evaluate(() => bot.numbers()), panel = await panelShown();
    check(`${title}: the numbers beside the game are true`, !numbers.wrong.length && numbers.seen.length > 10, numbers);
    check(`${title}: they stand left of the game`, isBeside(panel, id), panel);
    const changes = await page.evaluate(() => bot.changes());
    check(`${title}: what is added or taken stands beside them, and they come with the picture`, areChangesRight(changes), changes);
}

/** What bot.pockets() finds: with the setting everything lies around Isaac, without it Ctrl places bombs in the older versions and nothing else. */
const arePocketsRight = (id, on, p) => {
    const full = id === "original" ? "-,-,12" : "30,41,12", older = id !== "eternal";
    if (!on) return p.short === full && p.long === full && !p.lying && (older ? p.bombs < 9 && p.devil === "6" : p.bombs === 9 && p.devil === "undefined");
    return p.short === full && p.long === "-,-,-" && p.lying === (id === "original" ? "12" : "12,30,41") && (id === "original" || p.apart > 70) &&
        p.far > 70 && p.far < 170 && p.back === "-,-,12" && p.tick === (id === "original" ? "-,-,-" : "53,-,-") && p.bombs === 9 && p.devil === "undefined";
};

/** The same in real time: with the real key, while Isaac walks to the right, and with the trigger of a gamepad. Seconds until the card is gone. */
async function holdInRealTime() {
    await page.evaluate(() => {
        window.pad = {connected: true, mapping: "standard", index: 0, axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, () => ({value: 0, pressed: false}))};
        Object.defineProperty(navigator, "getGamepads", {value: () => [pad], configurable: true});
        flash.control.paused = false;
    });
    const found = [];
    for (const device of ["key", "trigger"]) {
        await until(() => flash.display._root.room?.roomFrame > 40 && flash.display._root.room.player.sprite._currentframe < 3);
        const from = await page.evaluate(() => {
            const {_root} = flash.display;
            _root.heldPillOrCard = 12;
            _root.bombs = 9;
            window.since = performance.now();
            return _root.room.player.positionX = 200;
        });
        if (device === "key") {
            await page.keyboard.down("Control");
            await page.keyboard.down("KeyD");
        } else await page.evaluate(() => pad.buttons[7].value = 1);
        await page.waitForTimeout(400);
        const way = await page.evaluate(x => Math.round(flash.display._root.room.player.positionX - x), from);
        if (device === "key") await page.keyboard.up("KeyD");
        const gone = await until(() => flash.display._root.heldPillOrCard === undefined, undefined, 6000);
        const seconds = await page.evaluate(() => (performance.now() - since) / 1000);
        if (device === "key") await page.keyboard.up("Control");
        else await page.evaluate(() => pad.buttons[7].value = 0);
        await page.waitForTimeout(600);
        found.push({device, way, gone: !!gone, seconds, bombs: await page.evaluate(() => flash.display._root.bombs)});
    }
    return found;
}

/** The menus with real keys, and the arrows of the characters with the gamepad too: the first release has them only as buttons that wait for a key. */
async function menuKeys(title) {
    for (let i = 0; i < 12 && !await page.evaluate(() => flash.display._root.mainMenu); i++) {
        await page.keyboard.press("Space", {delay: 250});
        await page.waitForTimeout(600);
    }
    await page.evaluate(() => {
        const root = flash.display._root;
        window.pad = {connected: true, mapping: "standard", index: 0, axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, () => ({value: 0, pressed: false}))};
        Object.defineProperty(navigator, "getGamepads", {value: () => [pad], configurable: true});
        /** The page of the menu with the character, or the page of the pause, and what is red. */
        window.shown = () => {
            const found = [], page = root.mainMenu?.menuPages;
            const look = n => {
                if (n.look?.cx[4] > 5) found.push(n.id);
                n.children?.forEach(look);
            };
            look(flash.display.rootNode);
            const where = root._currentframe === 2 ? `pause ${root.pauseMenu._currentframe}` : `page ${page?.page} ${page?.__.children.find(c => c.id === 7160).object.chosenCharacter}`;
            return `${where}: ${found.sort()}`;
        };
        root.mainMenu.menuPages.page = -1;
    });
    await page.waitForTimeout(1500);
    const wrong = [], expect = async (what, ...wanted) => {
        for (const w of wanted) if (!await until(w => shown() === w, w, 6000)) wrong.push(`${what}: ${await page.evaluate(() => shown())} instead of ${w}`);
    };
    const press = async (key, ...wanted) => {
        await page.keyboard.press(key, {delay: 90});
        await expect(key, ...wanted);
    };
    // the first key only shows the choice, the arrow keys still go from page to page
    await press("KeyS", "page -1 0: 7084");
    await press("KeyD", "page -1 0: 7252");
    await press("KeyA", "page -1 0: 7084");
    await press("ArrowLeft", "page 0 0: ");
    await page.waitForTimeout(1200);
    await press("ArrowRight", "page -1 0: ");
    await page.waitForTimeout(1200);
    await press("KeyW", "page -1 0: 7084");
    await press("Space", "page 3 0: 7164");
    const [left, right] = title === "The Binding of Isaac" ? [7120, 7119] : [7119, 7120];
    await press("ArrowRight", `page 3 1: ${right},7164`, "page 3 1: 7164");
    await press("KeyD", `page 3 2: ${right},7164`, "page 3 2: 7164");
    for (const [button, arrow, character] of [[15, right, 3], [14, left, 2]]) {
        await page.evaluate(i => pad.buttons[i].value = 1, button);
        await page.waitForTimeout(90);
        await page.evaluate(i => pad.buttons[i].value = 0, button);
        await expect(`gamepad ${button}`, `page 3 ${character}: ${arrow},7164`, `page 3 ${character}: 7164`);
    }
    await press("ArrowLeft", "page 3 1: 7164");
    await press("ArrowLeft", "page 3 0: 7164");
    await press("Space");
    await until(() => flash.display._root._currentframe === 2 && flash.display._root.room?.roomFrame > 40);
    // Enter alone would open the options, with a choice it presses that one
    await press("KeyP", "pause 2: ");
    await press("ArrowDown", "pause 2: 850");
    await press("ArrowUp", "pause 2: 1056");
    await press("KeyS", "pause 2: 853");
    await press("KeyS", "pause 2: 850");
    await press("Enter", "pause 1: ");
    check(`${title}: the menus work with keys, the characters with the gamepad too`, !wrong.length, wrong);
}

/** Without the setting the last half of a red heart stays, the first release dies without a red one, and there is no eternal heart in it. */
const PAID = {
    original: {machine: "1.5/1 1/1 0.5/1 0/1 0/0.5 dead", womb: "1.5/1 0.5/1 0/0.5 dead", beggar: "", razor: "1.5/1 0.5/1 0/0.5 dead"},
    later: {
        machine: "1.5/1e 1/1e 0.5/1e 0/1e 0/0.5e 0/0e dead", womb: "1.5/1e 0.5/1e 0/0.5e dead", beggar: "1.5/1e 1/1e 0.5/1e 0/1e 0/0.5e 0/0e dead",
        razor: "1.5/1e 0.5/1e 0/0.5e dead",
    },
};

/** The console for tests, see src/console.ts. */
async function consoleObeys(title, id) {
    const old = id === "original", x = await page.evaluate(() => bot.typed()), {later, unknown, ...rest} = x;
    check(`${title}: the console does what is typed`, JSON.stringify(rest) === JSON.stringify({
        numbers: "40,3,5,5,6,3", items: "12,33", taken: "33", stats: "2,10,50,40", walks: "true", monsters: "10 10 10", killed: "", god: "true",
        floor: old ? "1 false" : "5 true", other: "4 false", bosses: old ? "25 " : "42 ", curse: String(!old),
    }) && later.startsWith("!") === old && unknown.startsWith("!"), x);
}

/** What Isaac pays with, his lives, what the map shows, the bar of the active item, the trail of the meat and the panels on both sides of the game. */
async function comfortsBeside(title, id) {
    const old = id === "original", paid = await page.evaluate(() => bot.payments(true)), before = await page.evaluate(() => bot.payments(false));
    check(`${title}: Isaac pays with the red hearts first, then with soul hearts, and dies without any`,
        Object.entries(old ? PAID.original : PAID.later).every(([k, x]) => paid[k] === x) && paid.hits === "0/0.5 dead" && paid.empty === "3,2" &&
        paid.free === (old ? "1/1" : "1/1e") && !/ 0\/[^0]/.test(before.machine), {paid, before});
    const lives = await page.evaluate(() => bot.lives(true)), without = await page.evaluate(() => bot.lives(false));
    check(`${title}: Dead Cat has nine lives, 1up! one more`, lives.cat === "x9" && lives.up === "x1" && lives.both === "x10" && lives.back === 9 &&
        lives.after === "x8,x7,x6,x5,x4,x3,x2,x1," && without.back === 8, {lives, without});
    const {several, broken, steady, ...one} = await page.evaluate(() => bot.leftBehind());
    check(`${title}: the map shows what was left behind`, Object.entries(one).every(([k, x]) => k === x) && Object.keys(one).length === (old ? 14 : 19) &&
        several === "blood-machine,beggar,soul-heart" && broken === "" && /^1 of \d\d$/.test(steady), {one, several, broken, steady});
    const parts = await page.evaluate(() => bot.charges(true)), six = await page.evaluate(() => bot.charges(false));
    check(`${title}: the bar has a part for each room, and each fight fills one`, Object.keys(parts).length === 5 &&
        Object.entries(parts).every(([n, x]) => x === Array.from({length: +n + 1}, (_, i) => `${i}/${n}`).join(" ")) && six[3] === "0/6 2/6 4/6 6/6", {parts, six});
    const trails = [await page.evaluate(() => bot.trail(true)), await page.evaluate(() => bot.trail(false))];
    check(`${title}: meat that walks leaves a trail`, trails[0] < 9 && trails[1] > 12, trails);
    const rings = await page.evaluate(() => bot.rings(true)), {milk, brimstone, knife} = rings, none = await page.evaluate(() => bot.rings(false));
    check(`${title}: the ring beside Isaac is full when the shot is`, milk[0] === 7 && milk[1] < 7 && brimstone[0] === true && brimstone[1] === old &&
        knife[0] === 20 && knife[1] < 20 && Object.values(none).every(x => x === "none"), {rings, none});
    const beside = await page.evaluate(() => bot.besideTheGame());
    check(`${title}: numbers and items stand beside the game, in full screen on a dark ground`, Object.entries(beside).every(([where, x]) =>
        x.stats[0] >= 0 && x.stats[1] <= x.fields && x.items[0] >= x.page - x.fields && x.items[1] <= x.page &&
        x.ground.every(c => c === (where === "full" ? "rgba(0, 0, 0, 0.6)" : "rgba(0, 0, 0, 0)"))), beside);
    const deals = await page.evaluate(() => bot.deals(true)), own = await page.evaluate(() => bot.deals(false));
    check(`${title}: the devil asks for what Isaac has`, JSON.stringify(deals) === JSON.stringify(DEALS) &&
        Object.entries(own).every(([deal, x]) => x.startsWith(`${deal.at(-1)} red: `)) && own["3,2,2"] === "2 red: 1+2", {deals, own});
    const credits = await page.evaluate(async () => {
        const frames = [await bot.skipCredits(false), await bot.skipCredits(true)];
        await bot.start(5);
        return frames;
    });
    check(`${title}: Space skips the credits after Mom only with the setting`, credits.join() === "20,5", credits);
}

/** Places for red hearts, soul hearts and the price of the game: the price that is asked for, and what is left. */
const DEALS = {
    "3,2,2": "2 red: 1+2", "2,6,2": "2 red: 0+6", "1,6,2": "1 red 2 soul: 0+4", "1,2,2": "1 red 2 soul: dies", "1,1,2": "1 red 2 soul: dies",
    "1,0,2": "1 red 2 soul: dies", "1,6,1": "1 red: 0+6", "0,6,1": "3 soul: 0+3", "0,6,2": "3 soul: 0+3", "0,3,1": "3 soul: dies", "0,2,1": "3 soul: refused",
};

/** Its drawing goes back and forth with every frame in the first release, with the setting it does not. */
async function fistula(title, id) {
    const changes = await page.evaluate(() => bot.trembles());
    check(`${title}: Fistula trembles in the first release only, not with the setting`, changes.join() === (id === "original" ? "10,10,10,0,0,0" : "0,0,0,0,0,0"), changes);
}

/** The older versions have their own saves and other rooms, monsters and items. */
async function versions() {
    for (const [id, title] of [["original", "The Binding of Isaac"], ["wotl", "Wrath of the Lamb"]]) {
        await open(title);
        const report = await page.evaluate(async () => {
            window.bot = await import("/bot.js");
            await bot.start(5);
            window.jerk = bot.walk().jerk;
            const rooms = await bot.tour([2, 6], {frames: 60, items: 3, shot: () => flash.render()});
            flash.display._root.saveFile.data.deads = 77;
            return rooms;
        });
        await shot(id);
        const eased = await page.evaluate(async () => {
            bot.takeOver();
            flash.useSeed("ABCD 2345");
            return bot.comforts();
        });
        check(`${title}: the comforts work and only with the setting`, isEased(eased), eased);
        const flies = await watchFlies();
        check(`${title}: nobody hunts an Eternal Fly that circles around its owner`, areFliesLeftAlone(flies, id), flies);
        await fistula(title, id);
        await numbersBeside(title, id);
        await comfortsBeside(title, id);
        await consoleObeys(title, id);
        const errors = await page.evaluate(() => bot.errors.slice(0, 3)), jerk = await page.evaluate(() => window.jerk);
        await page.waitForTimeout(1500);
        check(`${title}: Isaac walks smoothly`, jerk > 0 && jerk < 4, jerk);
        const saves = await page.evaluate(() => Object.keys(localStorage).filter(k => k.includes(":so:")));
        check(`${title} plays`, report.every(x => !x.failed && x.rooms > 5) && !errors.length, report.map(x => `chapter ${x.chapter}: ${x.rooms} rooms`).join(", ") + errors);
        check(`${title} has its own saves`, saves.includes(`tboi-${id}:so:/so`) && !saves.includes("tboi:so:/so"), saves);
    }
    // the menus are changed when a version starts
    for (const id of ["original", "wotl", "eternal"]) for (const on of [false, true]) {
        await go(`?version=${id}&nowait&paused${on ? "&qualityOfLife" : ""}`);
        // paused, so the movie has not begun; the drawings are there before `flash` is
        await page.waitForFunction(() => window.flash);
        await page.evaluate(() => localStorage.clear());
        const {sound, note, bombs, coins} = await page.evaluate(async () => {
            window.bot = await import("/bot.js");
            return bot.menuComforts();
        }), seen = [sound, ...note, bombs, coins].join("; ");
        const wanted = on ? "true 1,2; LOCKED 199; The Sad Onion 1;   199; 5,5,4; 33"
            : `false 2,1;   199; The Sad Onion 1; The Sad Onion 1; ${id === "eternal" ? "5,5,4" : "5,4,3"}; `;
        check(`${id}: the menus, Shift and leaving ${on ? "with" : "without"} the comforts`, seen === wanted, seen);
        const pockets = await page.evaluate(() => bot.pockets());
        check(`${id}: Ctrl and the last door to the devil room ${on ? "with" : "without"} the comforts`, arePocketsRight(id, on, pockets), pockets);
        if (!on) continue;
        const held = await holdInRealTime();
        check(`${id}: Ctrl and the right trigger empty the pockets after two and a half seconds`,
            held.every(x => x.gone && x.seconds > 2.2 && x.seconds < 4 && x.bombs === 9) && held[0].way > 15 && Math.abs(held[1].way) < 5, held);
    }
    // a run goes on after the page was opened again, until Isaac dies
    for (const title of ["The Binding of Isaac", "Wrath of the Lamb", "Eternal Edition"]) for (const where of ["treasure", "item", "fight", "boss"]) {
        await open(title);
        if (where === "treasure") await menuKeys(title);
        const left = await page.evaluate(async where => {
            window.bot = await import("/bot.js");
            await bot.start(6);
            return bot.leave(where);
        }, where);
        await open(title);
        const {words, seen, saved} = await page.evaluate(async () => {
            window.bot = await import("/bot.js");
            return bot.goOn();
        });
        const same = seen === left;
        check(`${title}: a run goes on, ${where}`, same && words.join(" ") === "true,false false,true" && saved[0] === saved[1] + 1, {words, saved, same: same || [left, seen]});
    }
}
const shot = async file => writeFileSync(`/out/${name}-${file}.png`, Buffer.from((await page.evaluate(() => {
    flash.render();
    return document.querySelector("#stage").toDataURL("image/png");
})).split(",")[1], "base64"));

/** Exit Game leads back to the page with the choice, and from there into the next game. */
async function exit() {
    leaving = true;
    await page.evaluate(() => {
        flash.control.paused = false;
        flash.display.queueAction(flash.display.rootNode, () => flash.display._root.quitGame());
        flash.step();
    }).catch(() => {});
    const logos = await page.waitForSelector(".release", {timeout: 20000}).then(() => page.locator(".release").count(), () => 0);
    const address = new URL(page.url()).search;
    await open("Wrath of the Lamb");
    check("Exit Game leads back to the choice of the version", logos === 3 && !address && /Wrath/.test(await page.title()), {logos, address, title: await page.title()});
}

async function windowAndSaves() {
    const state = () => page.evaluate(() => ({
        element: !!document.fullscreenElement, full: !!flash.display._root.saveFile.data.full, scale: flash.display._root._xscale,
        page: [innerWidth, innerHeight], screen: [screen.width, screen.height],
    }));
    await pressF();
    const entered = await until(() => document.fullscreenElement && flash.display._root.saveFile.data.full);
    check("F enters full screen", entered, await state());
    await page.waitForTimeout(500);
    await shot("full");
    const cursor = () => page.evaluate(() => getComputedStyle(document.querySelector("#stage")).cursor);
    await page.mouse.move(310, 310);
    await page.mouse.move(330, 320);
    const moved = await cursor(), hidden = await until(() => getComputedStyle(document.querySelector("#stage")).cursor === "none");
    await page.mouse.move(350, 340);
    const back = await until(() => getComputedStyle(document.querySelector("#stage")).cursor !== "none", undefined, 1500);
    check("a resting cursor disappears in full screen", moved !== "none" && hidden && back, {moved, hidden, back});
    await pressF();
    check("F leaves it", await until(() => !document.fullscreenElement && !flash.display._root.saveFile.data.full), await state());
    await page.waitForTimeout(2500);
    check("but not in a window", await cursor() !== "none", await cursor());
    await pressF();
    await until(() => document.fullscreenElement);
    await page.waitForTimeout(300);
    await page.evaluate(() => document.exitFullscreen());
    await until(() => !document.fullscreenElement);
    await skip(110); // the game ignores a lost focus for its first 100 frames
    check("the game follows when the browser leaves it", await until(() => !flash.display._root.saveFile.data.full, undefined, 60000), await state());

    // the save remembers full screen when the tab is closed in it, the page starts in its window all the same
    await page.evaluate(() => flash.display._root.saveFile.data.full = true);
    await go();
    await until(() => window.flash || document.querySelector("#message")?.textContent === "Click to start", undefined, 60000);
    if (await page.evaluate(() => !window.flash)) await page.mouse.click(300, 300);
    await ready();
    await page.waitForTimeout(500);
    await page.mouse.click(300, 300);
    await page.waitForTimeout(500);
    const start = await state();
    check("the game starts in the window", !start.element && !start.full, start);

    // the options and Delete Save
    const menu = await page.evaluate(() => {
        const {display} = flash, root = display._root, run = f => display.queueAction(display.rootNode, f), steps = n => {
            for (let i = 0; i < n; i++) flash.step();
        };
        flash.control.paused = true;
        run($ => $.gotoAndStop(5));
        steps(30);
        run($ => $.mainMenu.menuPages.page = 5);
        steps(60);
        // the topmost button in the middle of another one: Controls lies below the area around the paper that closes the options
        const find = (n, id) => n.id === id ? n : (n.children ?? []).reduce((r, c) => r ?? find(c, id), undefined);
        const hits = (id, below, x = 1600, y = 400) => {
            const b = find(root.pauseMenu.__, id), inv = m => {
                const d = m[0] * m[3] - m[1] * m[2];
                return (u, v) => [(m[3] * (u - m[4]) - m[2] * (v - m[5])) / d, (m[0] * (v - m[5]) - m[1] * (u - m[4])) / d];
            };
            const o = find(root.pauseMenu.__, below).m;
            return b.hitArea(...inv(b.m)(o[0] * x + o[2] * y + o[4], o[1] * x + o[3] * y + o[5]));
        };
        const covered = hits(1308, 1305), itself = hits(1305, 1305);
        // Back of the control options covers itself but not the grey ON for the gamepad
        run(() => root.pauseMenu.gotoAndStop(8));
        steps(1);
        const back = [hits(1386, 1386, 700, 500), !hits(1386, 1309, 400, 200)].every(Boolean);
        run(() => root.pauseMenu.gotoAndStop(5));
        steps(1);
        const rows = ["bq0", "bq1", "bq2", "bq3", "r1", "r2", "r3", "r4", "r5", "r6", "largeSizeButton", "mediumSizeButton", "smallSizeButton"].map(n => root.pauseMenu[n].__.children);
        const grey = rows.every(r => r.some(b => b.hitArea) && !r.some(b => b.def?.r?.some(x => x.s & 8))) && !root.pauseMenu.r1.chosenMark;
        // the keys for the detail and the window size do nothing either
        const chosen = () => [root.saveFile.data.qqal, root.saveFile.data.wind, root._xscale].join(), old = chosen();
        for (const code of ["KeyI", "KeyH"]) for (const type of ["keydown", "keyup"]) {
            window.dispatchEvent(new KeyboardEvent(type, {code}));
            steps(2);
        }
        const fixed = chosen() === old;
        // Delete Save
        root.saveFile.data.cols[5] = root.saveFile.data.cols[6] = true;
        run($ => $.mainMenu.menuPages.frame = 1);
        steps(2);
        const before = root.itemsFound, secrets = () => find(root.mainMenu.__, 7266).enabled;
        root.foundSecrets.unshift(19);
        steps(1);
        const found = secrets();
        run($ => $.mainMenu.menuPages.page = 2);
        find(root.mainMenu.__, 7262).object.gotoAndStop(2);
        steps(2);
        find(root.mainMenu.__, 1382).dispatch("release");
        steps(3);
        return {covered, itself, back, grey, fixed, found, none: !secrets(), before, after: root.itemsFound, deleted: !root.saveFile.data.cols.some(Boolean)};
    });
    check("Controls can be clicked, detail, resolutions and window size are grey", menu.itself && !menu.covered && menu.back && menu.grey && menu.fixed, menu);
    check("View found secrets is grey without secrets", menu.found && menu.none, menu);
    check("Delete Save clears the statistics", menu.before === 2 && menu.after === 0 && menu.deleted, menu);
    // the character page with nobody but Isaac: the arrow keys work, Random starts a game with him
    const random = await page.evaluate(() => {
        const {display} = flash, run = f => display.queueAction(display.rootNode, f), real = flash.clock.now;
        let time = real();
        // the fade to the game goes by the clock
        const steps = n => {
            for (let i = 0; i < n; i++, time += 1000 / 30) flash.step();
        };
        flash.clock.now = () => time;
        run($ => $.mainMenu.menuPages.page = 3);
        steps(60);
        const root = display._root, {menuPages: men} = root.mainMenu, {characterPage: cha} = men, characters = cha.unlockedCharacters.length;
        // with two more characters it turns around once, also if Isaac is picked, and only then the fade begins
        root.unlocks[1] = root.unlocks[2] = true;
        steps(1);
        const pick = Math.random, passed = [], angle = cha.angle;
        Math.random = () => 0;
        run(() => cha.pickRandomCharacter());
        while (men.page === 3 && passed.length < 100) {
            steps(1);
            if (passed.at(-1) !== cha.chosenCharacter) passed.push(cha.chosenCharacter);
        }
        Math.random = pick;
        const turn = {passed: passed.join(""), angle: Math.round(cha.angle - angle), dark: root.darkness};
        // back to the page as it was
        root.isStartingGame = root.wasDark = cha.isFinished = root.unlocks[1] = root.unlocks[2] = false;
        root.darkness = 0;
        men.page = 3;
        steps(1);
        run(() => cha.pickRandomCharacter());
        steps(1);
        const chosen = cha.chosenCharacter;
        let n = 0;
        while (display._root._currentframe !== 2 && n++ < 3000) steps(1);
        flash.clock.now = real;
        return {turn, characters, chosen, frame: display._root._currentframe, isaac: display._root.character};
    });
    check("Random turns all characters around", random.turn.passed === "123450" && Math.abs(random.turn.angle - 360) < 5, random.turn);
    check("Random with one character starts a game", random.characters === 1 && random.chosen === 0 && random.frame === 2 && random.isaac === 0, random);
    await open();

    // progress; aloc() is what the game calls on a pause and on entering a room to prepare serial.txt
    await page.evaluate(() => {
        const d = flash.display._root.saveFile.data;
        d.wins = 3;
        d.deads = 12;
        d.lock[74] = true;
        flash.display.queueAction(flash.display.rootNode, $ => $.encodeTextSave());
    });
    const progress = () => page.evaluate(() => {
        const d = flash.display._root.saveFile.data;
        return {wins: d.wins, deads: d.deads, unlocked: d.lock.filter(Boolean).length, cookies: document.cookie};
    });
    // an earlier version of the port kept this file too, which the game only writes
    await page.evaluate(() => localStorage.setItem("tboi:file:myFile.txt", "10"));
    await skip(110); // it writes serial.txt every 100 frames
    const files = await page.evaluate(() => Object.keys(localStorage).filter(k => k.includes(":file:")).join());
    check("of the files beside the game only serial.txt is kept", files === "tboi:file:serial.txt", files);
    const before = await progress();
    await open();
    const after = await progress();
    check("progress survives a reload", after.wins === 3 && after.deads === 12 && before.unlocked === after.unlocked && !after.cookies, after);
    if (existsSync("/original/serial.txt")) {
        const serial = readFileSync("/original/serial.txt", "utf8");
        await go("assets/versions.json");
        await page.evaluate(s => {
            localStorage.clear();
            localStorage.setItem("tboi:file:serial.txt", s);
        }, serial);
        await open();
        const r = await progress(), f = serial.split(",");
        check("serial.txt of the Steam version is restored", r.wins === Number(f[4]) && r.deads === Number(f[10]) && r.unlocked > 0, r);
        await go("assets/versions.json");
        await page.evaluate(() => localStorage.clear());
        await open();
    }
}

/** In the first room, in real time. */
async function controls() {
    const player = () => page.evaluate(() => {
        const {room: a, bombs} = flash.display._root;
        return {x: Math.round(a.player.positionX * 10) / 10, tears: a.things.filter(b => b?.kind === 2 && b.velocityX > 0).length, bombs, paused: !a.isRunning};
    });
    await page.evaluate(() => {
        flash.control.paused = false;
        const buttons = Array.from({length: 17}, () => ({value: 0, pressed: false}));
        window.pad = {connected: true, mapping: "standard", index: 0, axes: [0, 0, 0, 0], buttons};
        Object.defineProperty(navigator, "getGamepads", {value: () => [window.pad]});
    });
    // a sound whose blob the browser can not read any more, that one has not been played yet
    const {chars, exports} = JSON.parse(String(gunzipSync(readFileSync("/app-assets/eternal/library.bin"))));
    const sound = await page.evaluate(async size => {
        const read = Blob.prototype.arrayBuffer, decode = AudioContext.prototype.decodeAudioData;
        let reads = 0, decoded = 0;
        Blob.prototype.arrayBuffer = function () {
            return this.size !== size || reads++ ? read.call(this) : Promise.reject(new DOMException("test", "NotReadableError"));
        };
        AudioContext.prototype.decodeAudioData = function (b, ...a) {
            const ours = b.byteLength === size;
            return decode.call(this, b, ...a).finally(() => decoded += ours);
        };
        flash.display._root.playSound("Choir_unlock.wav");
        for (let i = 0; i < 100 && !decoded; i++) await new Promise(r => setTimeout(r, 50));
        Blob.prototype.arrayBuffer = read;
        AudioContext.prototype.decodeAudioData = decode;
        return {reads, decoded};
    }, chars[exports["Choir_unlock.wav"]].size);
    check("a sound that can not be read is fetched again", sound.reads === 2 && sound.decoded === 1, sound);
    const start = await player();
    await page.keyboard.press("KeyD");
    check("the shortest key press moves Isaac", await until(x => flash.display._root.room.player.positionX > x + 1, start.x), {from: start.x, to: (await player()).x});
    await page.waitForTimeout(500);
    const before = await player();
    await page.evaluate(() => {
        pad.axes[0] = -1;
        pad.buttons[1].value = 1;
    });
    const shot = await until(() => flash.display._root.room.things.some(b => b?.kind === 2 && b.velocityX > 0));
    const moved = await until(x => flash.display._root.room.player.positionX < x - 20, before.x);
    await page.evaluate(() => {
        pad.axes[0] = pad.buttons[1].value = 0;
        pad.buttons[4].value = 1;
    });
    const bomb = await until(n => flash.display._root.bombs === n - 1, before.bombs);
    // two opposite arrow keys: the last one counts, and the first one again when the last one is released
    const shoots = async (x, y) => {
        await page.evaluate(() => window.tears = new Set(flash.display._root.room.things));
        return until(([x, y]) => flash.display._root.room.things.some(b => b?.kind === 2 && !tears.has(b) && b.velocityX * x + b.velocityY * y > 3), [x, y], 8000);
    };
    const arrows = [];
    await page.keyboard.down("ArrowLeft");
    arrows.push(await shoots(-1, 0));
    await page.keyboard.down("ArrowRight");
    arrows.push(await shoots(1, 0));
    await page.keyboard.up("ArrowRight");
    arrows.push(await shoots(-1, 0));
    await page.keyboard.up("ArrowLeft");
    await page.keyboard.down("ArrowDown");
    await page.keyboard.down("ArrowUp");
    arrows.push(await shoots(0, -1));
    await page.keyboard.up("ArrowUp");
    await page.keyboard.up("ArrowDown");
    check("two opposite arrow keys: the last one shoots", arrows.every(Boolean), arrows);
    await page.evaluate(() => {
        pad.buttons[4].value = 0;
        pad.buttons[9].value = 1;
    });
    const pause = await until(() => !flash.display._root.room.isRunning);
    await page.evaluate(() => pad.buttons[9].value = 0);
    await page.waitForTimeout(600);
    await page.evaluate(() => pad.buttons[9].value = 1);
    const back = await until(() => flash.display._root.room.isRunning);
    await page.evaluate(() => pad.buttons[9].value = 0);
    check("gamepad: move, shoot, bomb, pause and back", shot && moved && bomb && pause && back, {shot, moved, bomb, pause, back});
    const speedAt = async x => {
        const frame = await page.evaluate(x => {
            Object.assign(flash.display._root.room.player, {positionX: 150, positionY: 280});
            pad.axes[0] = x;
            return flash.stats.frames;
        }, x);
        await until(n => flash.stats.frames > n + 14, frame);
        return page.evaluate(() => Math.round(Math.abs(flash.display._root.room.player.velocityX) * 100) / 100);
    };
    const pace = {none: await speedAt(0.07), slight: await speedAt(0.14), half: await speedAt(0.5), almost: await speedAt(0.88), full: await speedAt(1)};
    await page.evaluate(() => pad.axes[0] = 0);
    check("the stick sets the speed", pace.none < 0.1 && pace.slight > 0.3 && pace.slight < 1 && pace.half > 2 && pace.half < pace.full * 0.7 && Math.abs(pace.full - pace.almost) < 0.3, pace);
    // the full speed is the one of the character with his items, the same as with the keys
    const keysAt = async () => {
        await page.keyboard.down("KeyD");
        const speed = await speedAt(0);
        await page.keyboard.up("KeyD");
        return speed;
    };
    const full = [];
    for (const [character, belt] of [[0, 0], [1, 0], [2, 1]]) {
        const old = await page.evaluate(([character, belt]) => {
            const {_root} = flash.display, old = [_root.character, _root.room.itemCounts[28]];
            [_root.character, _root.room.itemCounts[28]] = [character, belt];
            return old;
        }, [character, belt]);
        full.push({character, belt, keys: await keysAt(), stick: await speedAt(1)});
        await page.evaluate(old => {
            pad.axes[0] = 0;
            [flash.display._root.character, flash.display._root.room.itemCounts[28]] = old;
        }, old);
    }
    check("the stick reaches the full speed of the character", full.every(f => Math.abs(f.keys - f.stick) < 0.3) && full[1].stick < full[0].stick - 0.5 && full[2].stick > full[0].stick + 1, full);
    // the window about something new: the room stands still, Start closes it and does not pause. With `qualityOfLife` the room goes on, the window
    // is in the lower left corner and Start is the pause again
    const unlock = async (n, comfort) => {
        await page.evaluate(([n, comfort]) => {
            flash.settings.qualityOfLife = comfort;
            flash.display._root.unlocks[n] = true;
        }, [n, comfort]);
        const come = await until(() => flash.display._root.unlockWindow._currentframe > 12), look = () => page.evaluate(() => {
            const {room, unlockWindow, pauseMenu} = flash.display._root, {look} = unlockWindow.__;
            return {window: unlockWindow._currentframe, room: room.roomFrame, size: look?.m[0] ?? 1, running: !!room.isRunning, page: pauseMenu._currentframe};
        });
        const first = await look();
        await until(f => flash.display._root.unlockWindow._currentframe > f + 10, first.window);
        const later = await look();
        await page.evaluate(() => pad.buttons[9].value = 1);
        const gone = await until(() => flash.display._root.unlockWindow._currentframe > 80 || flash.display._root.unlockWindow._currentframe === 1, undefined, 700);
        await page.waitForTimeout(300);
        const pressed = await look();
        await page.evaluate(() => pad.buttons[9].value = 0);
        if (pressed.page > 1) {
            await page.waitForTimeout(600);
            await page.evaluate(() => pad.buttons[9].value = 1);
            await until(() => flash.display._root.room.isRunning);
            await page.evaluate(() => pad.buttons[9].value = 0);
        }
        await until(() => flash.display._root.unlockWindow._currentframe === 1);
        await page.evaluate(n => {
            const {unlocks, announcedUnlocks, foundSecrets} = flash.display._root;
            unlocks[n] = announcedUnlocks[n] = undefined;
            foundSecrets.shift();
        }, n);
        return {come, frames: later.room - first.room, size: later.size, gone, paused: pressed.page > 1};
    };
    const stops = await unlock(60, false), goes = await unlock(61, true);
    await page.evaluate(() => flash.settings.qualityOfLife = false);
    check("a new unlock stops the game, Start closes it", stops.come && stops.frames === 0 && stops.size === 1 && stops.gone && !stops.paused, stops);
    check("with the comforts it is in the corner, the game goes on and Start is the pause", goes.come && goes.frames > 9 && goes.size < 0.5 && !goes.gone && goes.paused, goes);
    // the screen in front of a boss: a button that was down before does not skip it, a new press does
    await page.evaluate(() => {
        pad.buttons[3].value = 1;
        flash.display.queueAction(flash.display.rootNode, $ => $.gotoAndStop(3));
    });
    const stays = await until(() => flash.display._root._currentframe === 3 && flash.display._root.cutscene._currentframe > 15);
    await page.evaluate(() => pad.buttons[0].value = 1);
    const skipped = await until(() => flash.display._root._currentframe === 2, undefined, 3000);
    await page.evaluate(() => pad.buttons[0].value = pad.buttons[3].value = 0);
    check("a new press of a button skips a film", stays && skipped, {stays, skipped});
    await page.waitForTimeout(1200);
    const speed = await page.evaluate(() => ({pictures: Math.round(flash.stats.fps), logic: Math.round(flash.stats.ticks), shown: document.querySelector("#fps").textContent}));
    check("the logic keeps its pace, the corner shows the rate", speed.logic > 0 && speed.logic <= 32 && /^\d+ fps, logic \d+$/.test(speed.shown), speed);
    await menus();
    await page.evaluate(() => flash.control.paused = true);
}

/** From the pause to the main menu and back into a new game with nothing but the gamepad. */
async function menus() {
    const names = {A: 0, B: 1, Y: 3, start: 9, up: 12, down: 13, left: 14, right: 15};
    const frames = n => page.evaluate(() => flash.stats.frames).then(at => until(to => flash.stats.frames >= to, at + n));
    // the button that has the colour of the choice, by its id or by the clip around it, and where the game is
    const state = () => page.evaluate(() => {
        const {display} = flash, root = display._root, found = [];
        const look = n => {
            if (n.look) found.push(/^b\d$/.test(n.parent.name) ? n.parent.name : n.id);
            for (const c of n.children ?? []) look(c);
        };
        look(display.rootNode);
        return `${root._currentframe}/${root._currentframe === 5 && root.pauseMenu._currentframe === 1 ? `p${root.mainMenu.menuPages.page ?? -1}` : root.pauseMenu?._currentframe} ${found}`;
    });
    const steps = [];
    /** Presses the buttons one after the other; `expected` is the state after each of them. */
    const press = async expected => {
        for (const [button, wanted] of expected) {
            await page.evaluate(i => pad.buttons[i].value = 1, names[button]);
            await frames(2);
            await page.evaluate(i => pad.buttons[i].value = 0, names[button]);
            await frames(3);
            let now = await state();
            for (let i = 0; i < 20 && now !== wanted; i++) {
                await page.waitForTimeout(100);
                now = await state();
            }
            if (now !== wanted) steps.push(`${button}: ${now} instead of ${wanted}`);
        }
        return !steps.length;
    };
    // the bot has stopped the clock of the game, the fade to a new game needs it
    await page.evaluate(() => {
        const {clock} = flash, bot = clock.now, from = performance.now();
        clock.now = () => bot() + performance.now() - from;
        window.stopClock = () => {
            const passed = performance.now() - from;
            clock.now = () => bot() + passed;
        };
    });
    await until(() => flash.display._root._currentframe === 2 && flash.display._root.room.roomFrame > 5);
    const pause = await press([["start", "2/2 850"], ["up", "2/2 1056"], ["A", "2/5 b0"], ["down", "2/5 b1"], ["right", "2/5 b2"], ["down", "2/5 1305"],
        ["A", "2/8 b3"], ["B", "2/5 1305"], ["B", "2/2 1056"], ["B", "2/1 "], ["start", "2/2 850"], ["left", "2/2 853"], ["A", "2/6 1379"], ["left", "2/6 1376"]]);
    check("gamepad: the pause and its options", pause, steps);
    steps.length = 0;
    const menu = await press([["A", "5/p-1 7084"], ["right", "5/p-1 7252"], ["A", "5/p-1 7277"], ["B", "5/p-1 7252"], ["left", "5/p-1 7084"], ["down", "5/p-1 7270"],
        ["left", "5/p-1 7099"], ["A", "5/p1 7168"], ["B", "5/p-1 7099"]]);
    // with some secrets the way to them is open
    const secrets = () => page.evaluate(() => {
        const {foundSecrets, mainMenu, secretViewer} = flash.display._root;
        const i = mainMenu.menuPages.secretIndex;
        return `${i} ${foundSecrets[i] === secretViewer.sprite?._currentframe}`;
    }), seen = [];
    // the first one is Magdalene, the original shows the last unlock of the session in place of her
    const unlocked = await page.evaluate(() => {
        flash.display._root.foundSecrets.push(19, 1, 27);
        return flash.display._root.shownUnlock;
    });
    const opens = await press([["A", "5/p1 7266"], ["A", "5/p1 7282"]]);
    seen.push(await secrets());
    for (const way of ["right", "right", "right", "left"]) {
        await press([[way, "5/p1 7282"]]);
        seen.push(await secrets());
    }
    await press([["B", "5/p1 7266"], ["A", "5/p1 7282"], ["A", "5/p1 7266"], ["B", "5/p-1 7099"]]);
    await page.evaluate(() => flash.display._root.foundSecrets.length = 0);
    check("gamepad: the found secrets", opens && !steps.length && seen.join() === "0 true,1 true,2 true,0 true,2 true" && unlocked > 1, {steps, seen, unlocked});
    // on a larger screen the game has another scale in full screen, the buttons have to stay in reach and the choice at its place
    const resolution = await page.evaluate(() => {
        const {_root} = flash.display, old = _root.resolution;
        // 1280×800, the game has chosen another one for the screen here
        _root.resolution = 4;
        return old;
    });
    const scale = () => page.evaluate(() => flash.display._root._xscale), scales = [await scale()];
    const full = await press([["right", "5/p-1 7270"], ["down", "5/p-1 7100"], ["A", "5/5 b0"], ["A", "5/5 b0"]]);
    await until(() => flash.display._root._xscale > 130, undefined, 3000);
    scales.push(await scale());
    const back = await press([["down", "5/5 b1"], ["up", "5/5 b0"], ["up", "5/5 1308"], ["down", "5/5 b0"], ["down", "5/5 b1"], ["down", "5/5 1305"], ["A", "5/8 b3"],
        ["B", "5/5 1305"], ["B", "5/p-1 7100"], ["up", "5/p-1 7270"], ["up", "5/p-1 7084"], ["down", "5/p-1 7270"], ["right", "5/p-1 7096"], ["down", "5/p-1 7100"],
        ["A", "5/5 b0"], ["A", "5/5 b0"]]);
    await until(() => flash.display._root._xscale < 130, undefined, 3000);
    scales.push(await scale());
    const window = await press([["B", "5/p-1 7100"], ["left", "5/p-1 7099"]]);
    await page.evaluate(old => flash.display._root.resolution = old, resolution);
    check("gamepad: the menu in full screen", full && back && window && scales[1] > 130 && scales[0] === scales[2], {steps, scales});
    // the way to another page, calculated for displays of several rates
    const ways = await page.evaluate(async () => {
        const {advance, control, display} = flash, {tween, _root} = display, clip = _root.mainMenu.menuPages, node = clip.__, found = [];
        const picture = () => new Promise(requestAnimationFrame);
        control.paused = true;
        await picture();
        let now = performance.now();
        for (const hz of [60, 144, 240]) for (const [from, to] of [[-1, 3], [3, -1], [-1, 1], [1, 2], [2, 0], [0, -1]]) {
            const at = [], show = () => {
                now += 1000 / hz;
                tween.k = advance(now);
                control.shown(now);
                tween.on = true;
                const m = node.shownMatrix();
                [tween.on, tween.k] = [false, 1];
                at.push([m[4] / 20, m[5] / 20]);
            };
            clip.page = from;
            for (let i = 0; i < hz * 2; i++) show();
            at.splice(0, at.length - 1);
            clip.page = to;
            for (let i = 0; i < hz; i++) show();
            const steps = at.slice(1).map((p, i) => Math.hypot(p[0] - at[i][0], p[1] - at[i][1])), way = Math.hypot(at[hz][0] - at[0][0], at[hz][1] - at[0][1]);
            found.push({
                hz, to, way: Math.round(way),
                // of the whole way: the longest step of a picture and the largest difference to the next one, for 60 pictures per second
                step: Math.max(...steps) / way * hz / 60,
                change: Math.max(...steps.slice(1).map((s, i) => Math.abs(s - steps[i]))) / way * (hz / 60) ** 2,
                rest: Math.hypot(at[hz][0] - clip._x, at[hz][1] - clip._y),
            });
        }
        clip.page = -1;
        // the loop forgets the times that were made up
        await picture();
        await picture();
        control.paused = false;
        return found;
    });
    check("the pages of the menu glide at the rate of the display", ways.every(w => w.way > 300 && w.step < 0.08 && w.change < 0.04 && w.rest < 3),
        ways.map(w => `${w.hz} Hz to ${w.to}: ${w.way} px, step ${w.step.toFixed(3)}, change ${w.change.toFixed(3)}, rest ${w.rest.toFixed(1)}`));
    const characters = await press([["up", "5/p-1 7084"], ["A", "5/p3 7164"], ["up", "5/p3 b5"], ["down", "5/p3 7164"], ["down", "5/p3 7157"], ["up", "5/p3 7164"]]);
    const turned = await page.evaluate(() => flash.display._root.mainMenu.menuPages.characterPage.chosenCharacter);
    await press([["right", "5/p3 7164"]]);
    const turns = await page.evaluate(n => flash.display._root.mainMenu.menuPages.characterPage.chosenCharacter === n + 1, turned);
    await press([["left", "5/p3 7164"]]);
    // the mouse takes over and the gamepad again
    await page.mouse.move(300, 200);
    await page.mouse.move(320, 210);
    await frames(2);
    const mouse = await state();
    // the word Back, the stage is as high as the page
    const [x, y] = await page.evaluate(() => {
        const all = n => n.id === 7168 ? [n.bounds(n.global())] : (n.children ?? []).flatMap(all);
        const b = all(flash.display.rootNode).find(b => b[0] > 0 && b[1] > 0 && b[2] < 16000 && b[3] < 12000), s = Math.min(innerWidth / 800, innerHeight / 600);
        return [innerWidth / 2 + ((b[0] + b[2]) / 40 - 400) * s, innerHeight / 2 + ((b[1] + b[3]) / 40 - 300) * s];
    });
    await page.mouse.move(x, y);
    await frames(2);
    const hover = await state();
    await press([["down", "5/p3 7164"]]);
    check("gamepad: the pages of the main menu", menu && characters && turns && mouse === "5/p3 " && hover === "5/p3 7168" && !steps.length, {steps, turns, mouse, hover});
    await page.screenshot({path: `/out/${name}-menu.png`});
    // nobody but Isaac is there in a new save, and on a slow machine the character may have turned further
    const last = await page.evaluate(() => {
        const {characterPage: cha} = flash.display._root.mainMenu.menuPages, last = cha.chosenCharacter;
        cha.chosenCharacter = 0;
        return last;
    });
    await frames(3);
    await page.evaluate(() => pad.buttons[0].value = 1);
    const starts = await until(() => flash.display._root._currentframe === 2 && flash.display._root.room?.roomFrame > 5, undefined, 20000);
    const shoots = await page.evaluate(() => {
        const shot = flash.display._root.room?.things.some(b => b?.kind === 2);
        pad.buttons[0].value = 0;
        stopClock();
        return shot;
    });
    check("gamepad: a new game, the button that has started it does not shoot", starts && !shoots, {starts, shoots, last, state: await state()});
}

/** Long walks of the bot, a few minutes. */
async function walks() {
    const shaken = await page.evaluate(async () => {
        bot.seed(5);
        const runs = [];
        for (const hz of [60, 120, 144]) {
            await bot.level(2 + runs.length * 2);
            runs.push(await bot.shake(1200, hz));
        }
        return {pictures: 3600, positions: runs.reduce((n, r) => n + r.checked, 0), wrong: runs.map(r => r.wrong).filter(w => Object.keys(w).length), pace: runs.map(r => r.framesPerSecond)};
    });
    check("nothing jumps while the keys are hammered", shaken.positions > 20000 && !shaken.wrong.length && shaken.pace.every(p => Math.abs(p - 30) < 0.5), shaken);
    const enemies = await page.evaluate(() => bot.parade());
    check("all enemies stay whole: alive, hurt and dying", enemies.checked > 300000 && !enemies.missing.length && !Object.keys(enemies.wrong).length, enemies);
    // before the check that gives Isaac all items, with these he walks faster
    const doors = await page.evaluate(async () => {
        bot.seed(3);
        await bot.level(1);
        return bot.doors(8);
    });
    check("Isaac walks through doors", doors.passed > 3 && !doors.missing && doors.jump < 0.2 && !doors.over && !doors.lost, doors);
    const eased = await page.evaluate(() => {
        flash.useSeed("ABCD 2345");
        return bot.comforts();
    });
    check("the comforts work and only with the setting", isEased(eased), eased);
    const flies = await watchFlies();
    check("nobody hunts an Eternal Fly that circles around its owner", areFliesLeftAlone(flies, "eternal"), flies);
    await fistula("Eternal Edition", "eternal");
    await numbersBeside("Eternal Edition", "eternal");
    await comfortsBeside("Eternal Edition", "eternal");
    await consoleObeys("Eternal Edition", "eternal");
    const line = () => page.evaluate(() => ({
        open: !document.querySelector("#console").hidden, text: document.querySelector("#console input").value, coins: flash.display._root.coins,
    }));
    await page.keyboard.press("Backquote");
    await page.keyboard.type("coi");
    await page.keyboard.press("Tab");
    const completed = await line();
    await page.keyboard.type(" 42");
    await page.keyboard.press("Enter");
    await page.evaluate(() => bot.step(5));
    const typed = await line();
    await page.keyboard.press("Backquote");
    const closed = await line();
    check("the console opens with ~, completes with Tab and closes again", completed.open && completed.text === "coins" && typed.coins === 42 && !typed.text &&
        !closed.open, {completed, typed, closed});
    await page.evaluate(() => flash.control.paused = true);
    const things = await page.evaluate(() => bot.things());
    check("so do bombs, troll bombs, chests, fires and items", things.checked > 100000 && things.shown > 80 && !Object.keys(things.wrong).length, things);
    const drawn = await page.evaluate(async () => {
        bot.seed(4);
        await bot.level(6);
        return bot.redraw(150, 10);
    });
    check("drawing only what has changed gives the same picture", drawn.wrong < 200 && drawn.drawn < 0.7, drawn);
    // the first room has no monsters: elsewhere Isaac may die or leave the room before the picture is compared
    const faded = await page.evaluate(async () => {
        bot.seed(5);
        await bot.level(1);
        return bot.fade();
    });
    check("the screen fades softly", faded.before > 10 && faded.darkest < 1 && Math.abs(faded.after - faded.before) < 5 && faded.step < 8, faded);
    const report = await page.evaluate(() => {
        bot.seed(11);
        return bot.tour([1, 4, 8], {frames: 60, items: 3, shot: () => flash.render()});
    });
    await shot("last");
    check("tour with the bot", report.every(x => !x.failed) && !(await page.evaluate(() => bot.errors.length)), report.map(x => `chapter ${x.chapter}: ${x.rooms} rooms, slowest frame ${x.worst} ms`).join("; "));
}

/** The page is closed in the middle of a fight: it begins again, with all that Isaac has now, and what lay on the floor lies there. */
async function fights(titles = ["The Binding of Isaac", "Wrath of the Lamb", "Eternal Edition"]) {
    const cases = [["fight"], ["boss"], ["challenge", 1], ["challenge", 2], ["challenge", 3], ["challenge", 3, true]];
    for (const title of titles) for (const [where, wave, isBetween] of cases) {
        await open(title);
        const left = await page.evaluate(async args => {
            window.bot = await import("/bot.js");
            await bot.start(6);
            return bot.leaveFight(...args);
        }, [where, wave, isBetween]);
        await open(title);
        const {again, beaten, waves, left: rest} = await page.evaluate(async () => {
            window.bot = await import("/bot.js");
            return bot.fightAgain();
        });
        const there = [...again.lying];
        const lies = (isBetween || left.lying.some(([kind]) => Math.floor(kind) === 2)) && left.lying.length === there.length && left.lying.every(([kind, x, y]) => {
            // the monsters and other things push it a little as soon as the room is there
            const i = there.findIndex(([k, x2, y2]) => kind === k && Math.hypot(x - x2, y - y2) < 25);
            return i >= 0 && there.splice(i, 1);
        });
        // the challenge has its monsters a moment later, from the wave on that was not beaten
        const begins = beaten > 0 && (wave ? !again.enemies && waves === "1,2,3".slice(wave * 2 - 2) : left.enemies === again.enemies);
        const name = [where, wave, isBetween ? "not there yet" : ""].filter(Boolean).join(" ");
        check(`${title}: a run goes on in the middle, ${name}`, left.has === again.has && lies && begins && !rest, {left, again, beaten, waves, rest});
    }
}

/** Each wave of a challenge charges the active item once, in the original only the last one does. */
async function waves(titles = ["The Binding of Isaac", "Wrath of the Lamb", "Eternal Edition"]) {
    for (const title of titles) {
        await open(title);
        // the first release has no challenge with bosses, that one has two waves
        const bosses = title !== "The Binding of Isaac", charges = await page.evaluate(async bosses => {
            window.bot = await import("/bot.js");
            await bot.start(6);
            const charges = [];
            for (const type of bosses ? [false, true] : [false]) for (const on of [false, true]) charges.push(await bot.waves(on, type));
            return charges;
        }, bosses);
        check(`${title}: each wave charges the active item`, charges.join(" ") === `0,0,0,1 0,1,1,1${bosses ? " 0,0,1 0,1,1" : ""}`, charges);
    }
}

/** An Eternal Fly comes back with the poop it circles around as long as that is whole, through a door and with CONTINUE. The first release has none. */
async function flies() {
    for (const [title, seed] of [["Wrath of the Lamb", "FLYS 2222"], ["Eternal Edition", "FLYS 2223"]]) for (const where of ["poop", "broken poop"]) {
        await open(title);
        const left = await page.evaluate(async ([seed, where]) => {
            window.bot = await import("/bot.js");
            flash.useSeed(seed);
            await bot.start(6);
            return bot.leave(where);
        }, [seed, where]);
        await open(title);
        const {seen, flies} = await page.evaluate(async () => {
            window.bot = await import("/bot.js");
            return bot.goOn();
        });
        const same = seen === left, right = flies.length === 2 && flies.every(f => f.tiles.length && f.whole === f.flies && f.whole > 0 === (where === "poop"));
        check(`${title}: the flies of a ${where}`, same && right, {continued: flies[0], door: flies[1], same: same || [left, seen]});
    }
}

/** Drawings and sounds arrive while the game runs, in the order of src/loading.ts, and an interruption costs only the rest. */
async function loading() {
    const page = await context.newPage(), asked = [], bad = [];
    page.on("console", m => /^Can not/.test(m.text()) && bad.push(m.text().slice(0, 200)));
    page.on("request", r => /(sounds|meshes)\//.test(r.url()) && asked.push(r.url().split("/").pop().replace(/-\w{8}\.bin(\?\w+)?|\.mp3/, "") + (r.headers().range ? " " + r.headers().range : "")));
    // the line breaks after the first million bytes of the effects, and this server knows no parts of the films
    await page.addInitScript(() => {
        const fetch = window.fetch, start = AudioBufferSourceNode.prototype.start, decode = BaseAudioContext.prototype.decodeAudioData;
        let broken = false;
        window.fetch = async (url, options = {}) => {
            if (/film_/.test(url)) return fetch(url, {...options, headers: {}});
            const r = await fetch(url, options);
            if (!/effects-(?!new)/.test(url) || broken) return r;
            broken = true;
            const all = new Uint8Array(await r.arrayBuffer());
            let n = 0;
            const body = new ReadableStream({pull: c => n < 1e6 ? c.enqueue(all.slice(n, n += 1e5)) : c.error(new TypeError("test"))}, {highWaterMark: 0});
            return new Response(body, {status: r.status, headers: r.headers});
        };
        window.decoded = [];
        BaseAudioContext.prototype.decodeAudioData = function (b, ...a) {
            decoded.push(new Uint8Array(b.slice(0)));
            // the browser never comes to an end with one of them, nobody may wait for that
            if (decoded.length === 9) return new Promise(() => {});
            return decode.call(this, b, ...a);
        };
        window.starts = [];
        AudioBufferSourceNode.prototype.start = function (...a) {
            starts.push({a, buffer: this.buffer});
            return start.apply(this, a);
        };
    });
    await page.goto("http://localhost:4173/?version=eternal&nowait");
    await page.waitForFunction(() => window.flash?.display._root?.playSound, undefined, {timeout: 60000});
    const known = ["start", "start-new", "film_logos", "film_intro", "menu", "menu-new", "m1-2", "rooms", "rooms-new", "m1-0", "m21-0", "rest",
        "rest-new", "effects", "effects bytes=1000000-5082976", "effects-new", "isaactitleloop", "m1-1", "m21-1", "m13-0", "m13-1", "m-b0"];
    for (let i = 0; i < 300 && !asked.includes("m-b0"); i++) await page.waitForTimeout(100);
    const order = asked.filter((x, i) => asked.indexOf(x) === i && !/^film_intro bytes/.test(x)).slice(0, known.length);
    check("drawings and sounds are loaded in their order, the rest after an interruption", order.join() === known.join() && !bad.length, {order, bad});

    const {chars} = JSON.parse(String(gunzipSync(readFileSync("/app-assets/eternal/library.bin"))));
    const effects = Object.values(chars).filter(s => s.pack?.startsWith("effects") && s.samples / s.rate < 1);
    const sounds = await page.evaluate(async effects => {
        const packs = {};
        for (const {pack} of effects) packs[pack] ??= new Uint8Array(await (await fetch("assets/sounds/" + pack)).arrayBuffer());
        const same = (x, s) => x.length === s.size && x.every((b, i) => b === packs[s.pack][s.at + i]);
        // they are decoded beside the downloads, a slow browser needs longer for that than the line for the music
        const missing = () => effects.filter(s => !decoded.some(x => same(x, s))).map(s => s.file), before = missing().length, from = performance.now();
        while (missing().length && performance.now() - from < 60000) await new Promise(r => setTimeout(r, 500));
        return {wrong: missing(), before, seconds: Math.round((performance.now() - from) / 100) / 10};
    }, effects);
    check("all short sounds are what they should be", !sounds.wrong.length, {of: effects.length, ...sounds});

    // the names have the first signs of the checksum of what is in the files
    await page.waitForFunction(() => flash.geometry.every(f => f.data), undefined, {timeout: 60000});
    const zipped = await page.evaluate(() => Promise.all(flash.geometry.map(async ({data, def}) => {
        const sum = [...new Uint8Array(await crypto.subtle.digest("SHA-1", data))].map(b => b.toString(16).padStart(2, "0")).join("");
        return data.length === def.bytes && def.file.includes(`-${sum.slice(0, 8)}.`) ? "" : def.file;
    })));
    // the last ones are those of the port, their name has no checksum
    check("all drawings are what they should be", zipped.length === 9 && zipped.pop() === "assets/qol-assets.bin" && !zipped.some(Boolean), zipped);

    if (!mute) {
        // a track in parts, put together as they were started, is the same as the whole file
        await page.mouse.click(300, 300);
        await page.waitForFunction(() => flash.audio.state === "running", undefined, {timeout: 20000});
        const track = await page.evaluate(async () => {
            const wait = ms => new Promise(done => setTimeout(done, ms)), rate = 44100;
            const load = async file => (await new OfflineAudioContext(1, 1, rate).decodeAudioData(await (await fetch(`assets/sounds/${file}`)).arrayBuffer())).getChannelData(0);
            const whole = await load("m19-1.mp3");
            await wait(500);
            starts.length = 0;
            flash.display._root.playSound("m19-1.mp3");
            await wait(4000);
            // the film goes on in the meantime: only what follows each other without a gap, from the beginning
            const later = 4 * 1152; // where the later parts of the film begin in their buffers
            const first = starts.find(({a}) => a.length === 3 && Math.abs(a[1] - 3000 / rate) < 0.05 && Math.round(a[1] * rate) !== later), parts = [first];
            for (const x of starts) if (Math.abs(x.a[0] - parts.at(-1).a[0] - parts.at(-1).a[2]) < 1e-6) parts.push(x);
            const length = parts.reduce((n, x) => n + Math.round(x.a[2] * rate), 0), offline = new OfflineAudioContext(1, length + rate, rate);
            for (const {a, buffer} of parts) {
                const source = offline.createBufferSource();
                source.buffer = buffer;
                source.connect(offline.destination);
                source.start(Math.round((a[0] - first.a[0]) * rate) / rate, a[1], a[2]);
            }
            const heard = (await offline.startRendering()).getChannelData(0), from = Math.round(first.a[1] * rate);
            let differs = 0;
            for (let i = 0; i < length; i++) differs = Math.max(differs, Math.abs(heard[i] - whole[from + i]));
            return {parts: parts.length, from, differs: +differs.toFixed(5)};
        });
        check("music in parts is the same as the whole file", track.parts > 3 && track.differs < 0.001, track);
    }
    await page.close();
    await forget();
}

/** The movie stands still until the drawings of a frame are there: nobody sees a hole, and the first room is not built without them. */
async function drawings() {
    const page = await context.newPage(), bad = [];
    // Firefox complains about the downloads that the second page interrupts
    page.on("console", m => m.type() === "error" && !/Navigated away/.test(m.text()) && bad.push(m.text().slice(0, 200)));
    page.on("pageerror", e => bad.push(String(e).slice(0, 200)));
    // a run on another floor, to go on with
    await page.goto("http://localhost:4173/?version=eternal&nowait&paused&qualityOfLife");
    await page.waitForFunction(() => window.flash, undefined, {timeout: 60000});
    await page.evaluate(async () => {
        const bot = await import("/bot.js");
        await bot.start(1);
        await bot.level(5);
        bot.step(60);
        await bot.press(27, 3, 10);
    });
    // each group arrives when the test says so
    await page.addInitScript(() => {
        const fetch = window.fetch, open = {};
        window.arrives = {};
        for (const g of ["menu", "rooms", "rest"]) open[g] = new Promise(done => arrives[g] = done);
        window.fetch = async (url, options) => {
            await open[/meshes\/([a-z]+)/.exec(url)?.[1]];
            return fetch(url, options);
        };
    });
    await page.goto("http://localhost:4173/?version=eternal&nowait&qualityOfLife");
    await page.waitForFunction(() => window.flash?.display._root?._currentframe > 5, undefined, {timeout: 60000});
    const until = (f, arg) => page.waitForFunction(f, arg, {timeout: 20000}).then(() => true, () => false);
    const look = () => page.evaluate(() => ({at: flash.display._root._currentframe, frames: flash.stats.frames, says: document.querySelector("#message").textContent}));
    const waits = async () => {
        await until(() => /^Loading \d+%$/.test(document.querySelector("#message").textContent));
        const a = await look();
        await page.waitForTimeout(700);
        return [a, await look()];
    };
    const goesOn = async group => {
        const {frames} = await look();
        await page.evaluate(g => arrives[g](), group);
        return until(n => flash.stats.frames > n + 5 && !document.querySelector("#message").textContent, frames);
    };
    const space = async () => {
        await page.keyboard.press("Space", {delay: 250});
        await page.waitForTimeout(400);
    };
    for (let i = 0; i < 12 && (await look()).at !== 5; i++) await space();
    const menu = await waits(), afterMenu = await goesOn("menu");
    check("the movie waits for the drawings of the menu", menu.every(x => x.at === 5 && /^Loading/.test(x.says)) && menu[0].frames === menu[1].frames && afterMenu, menu);
    for (let i = 0; i < 12 && !await page.evaluate(() => flash.display._root.isStartingGame); i++) await space();
    await page.evaluate(() => {
        window.music = ["isaactitleloop.mp3"];
        setInterval(() => {
            for (const x of flash.display._root.playingSounds) if (/^(m[-\d]|isaact)/.test(x?.soundName) && !music.includes(x.soundName)) music.push(x.soundName);
        }, 20);
    });
    await until(() => flash.display._root.darkness > 140);
    // longer than the music of the way into the game
    await until(() => !flash.display._root.music);
    await page.waitForTimeout(1000);
    const dark = await waits(), darkness = await page.evaluate(() => flash.display._root.darkness), afterDark = await goesOn("rooms");
    const inRoom = await until(() => flash.display._root._currentframe === 2 && flash.display._root.room?.roomFrame > 5);
    check("the first room waits in the dark", dark.every(x => x.at === 5 && /^Loading/.test(x.says)) && darkness < 160 && afterDark && inRoom, {dark, darkness});
    await until(() => music.length > 2);
    const music = (await page.evaluate(() => music)).join();
    check("then comes the music of the floor, not the one of the menu again", music === "isaactitleloop.mp3,m1-2.mp3,m3-0.mp3", music);
    await page.evaluate(() => flash.display.queueAction(flash.display.rootNode, $ => $.gotoAndStop("cuts")));
    const between = await waits(), afterBetween = await goesOn("rest");
    check("the way to the next floor waits too", between[0].at === 3 && between[0].frames === between[1].frames && afterBetween, between);
    check("nothing was drawn without its geometry", !bad.length, bad);
    await page.close();
    await forget();
}

/**
 * The music in the pause, in real time: how much of its lowest, low and high frequencies gets through the filters, in dB, before the pause, in it,
 * in its options and after it, with the setting and without it. An effect does not go through it.
 */
async function muffled(titles = ["The Binding of Isaac", "Wrath of the Lamb", "Eternal Edition"]) {
    for (const title of titles) {
        const page = await context.newPage(), until = (f, arg, timeout = 20000) => page.waitForFunction(f, arg, {timeout}).then(() => true, () => false);
        page.on("pageerror", e => problems.push(String(e.stack ?? e).slice(0, 300)));
        await page.addInitScript(() => {
            const {connect} = AudioNode.prototype;
            window.tracks = 0;
            AudioNode.prototype.connect = function (to, ...a) {
                const isFilter = to instanceof BiquadFilterNode;
                if (this instanceof BiquadFilterNode && !isFilter) {
                    window.ears = [0, 1].map(() => new AnalyserNode(this.context, {fftSize: 4096, smoothingTimeConstant: 0}));
                    connect.call(this, ears[1]);
                    // nothing is counted without a way to the speakers in some browsers
                    for (const e of ears) connect.call(connect.call(e, new GainNode(this.context, {gain: 0})), this.context.destination);
                } else if (isFilter && !(this instanceof BiquadFilterNode)) {
                    tracks++;
                    connect.call(this, ears[0]);
                }
                return connect.call(this, to, ...a);
            };
        });
        await page.goto("http://localhost:4173/?");
        await page.locator(".release", {has: page.getByAltText(title, {exact: true})}).click({timeout: 60000});
        await until(() => window.flash?.display._root?.saveFile && flash.geometry.every(f => f.data), undefined, 60000);
        await page.evaluate(async () => {
            window.bot = await import("/bot.js");
            await bot.start(7);
            flash.control.paused = false;
            // the energy of four bands before the filters and behind them at one moment
            const read = e => {
                const data = new Float32Array(2048);
                e.getFloatFrequencyData(data);
                return data;
            };
            const moment = async () => {
                for (const hz = flash.audio.sampleRate / 4096;;) {
                    await new Promise(go => setTimeout(go, 20));
                    const [a, b, again] = [ears[0], ears[1], ears[0]].map(read), sums = [[0, 0], [0, 0], [0, 0], [0, 0]];
                    // the sound went on between the two, they are not of the same moment
                    if (a.some((x, j) => x !== again[j])) continue;
                    [a, b].forEach((data, n) => data.forEach((x, j) => {
                        const band = [[20, 50], [120, 250], [1000, 2000], [3000, 10000]].findIndex(([a, b]) => j * hz > a && j * hz < b);
                        if (band >= 0 && x > -200) sums[band][n] += 10 ** (x / 10);
                    }));
                    return sums;
                }
            };
            const loudness = ([a, b]) => a ? Math.round(100 * Math.log10(b / a)) / 10 : "silence";
            // over a while
            window.listen = async () => {
                const sums = [[0, 0], [0, 0], [0, 0], [0, 0]];
                for (let i = 0; i < 25; i++) (await moment()).forEach((x, band) => x.forEach((e, n) => sums[band][n] += e));
                return sums.map(loudness);
            };
            // seconds from the time the menu has opened or closed until the high frequencies are as loud as that, and how loud the last two bands are then
            window.reach = async (n, isThere) => {
                while (flash.display._root.pauseMenu._currentframe !== n) await new Promise(go => setTimeout(go, 5));
                const from = flash.audio.currentTime;
                for (;;) {
                    const [, , mid, db] = (await moment()).map(loudness), time = flash.audio.currentTime - from;
                    if (time > 5 || typeof db === "number" && isThere(db)) return [Math.round(time * 100) / 100, mid, db];
                }
            };
        });
        const heard = {};
        for (const on of [true, false]) {
            await page.evaluate(on => flash.settings.qualityOfLife = on, on);
            await until(() => /^m/.test(flash.display._root.music?.soundName) && flash.display._root.room?.roomFrame > 40);
            const listen = async (name, page_) => {
                await until(n => flash.display._root.pauseMenu._currentframe === n, page_, 4000);
                await page.waitForTimeout(1800);
                heard[`${name} ${on}`] = await page.evaluate(() => listen());
            };
            const go = to => page.evaluate(to => flash.display.queueAction(flash.display.rootNode, () => flash.display._root.pauseMenu.gotoAndStop(to)), to);
            await listen("before", 1);
            const dulls = on && page.evaluate(() => reach(2, db => db < -20));
            await page.keyboard.press("KeyP", {delay: 200});
            if (on) heard.dulls = await dulls;
            await listen("pause", 2);
            if (on) {
                await go(5);
                await listen("options", 5);
                // out and in again, sooner than the filter is open
                await go(1);
                await page.waitForTimeout(200);
                await go(2);
                await listen("again", 2);
                heard.effect = await page.evaluate(async () => {
                    const before = tracks;
                    flash.display._root.playSound("Choir_unlock.wav");
                    await new Promise(go => setTimeout(go, 300));
                    return tracks - before;
                });
            }
            const clears = on && page.evaluate(() => reach(1, db => db > -3));
            await page.keyboard.press("KeyP", {delay: 200});
            if (on) heard.clears = await clears;
            await listen("after", 1);
        }
        const isWhole = x => x.every(x => x === 0), isDull = ([bass, low, , high]) => bass < -8 && bass > -13 && low < 0 && low > -4 && high < -35;
        const {effect, dulls, clears, ...bands} = heard;
        // all of them fade at the same time, not the highest ones first
        const [, , mid, high] = heard["pause true"], isTogether = Math.abs(dulls[1] / mid - dulls[2] / high) < 0.15;
        check(`${title}: the pause muffles the music, with the setting only`, !effect && dulls[0] > 0.3 && dulls[0] < 1 && clears[0] > 0.8 && clears[0] < 2 && isTogether && Object.entries(bands).every(([when, x]) =>
            (/^(pause|options|again) true$/.test(when) ? isDull : isWhole)(x)), heard);
        await page.close();
        await forget();
    }
}

/** Without the saves of the tests before. The game writes them once more when its page is left, so that has to happen first. */
async function forget() {
    await go("?");
    await page.waitForSelector(".release");
    await page.evaluate(() => localStorage.clear());
}

try {
    console.log(`${name.padEnd(12)} ${browser.version()}`);
    await choice();
    await loading();
    await drawings();
    if (!process.env.QUICK && !mute) {
        await versions();
        await flies();
        await fights();
        await waves();
        await muffled();
    }
    await forget();
    await open();
    check("starts", await page.evaluate(() => !document.querySelector("#message").textContent));
    if (mute) check("starts without a sound device", true, await page.evaluate(() => flash.audio.state));
    else check("sound runs", await until(() => flash.audio.state === "running" && flash.audio.currentTime > 0), await page.evaluate(() => flash.audio.state));
    await page.waitForTimeout(2500);
    const speed = await page.evaluate(() => ({fps: Math.round(flash.stats.fps), script: +flash.stats.script.toFixed(2), render: +flash.stats.render.toFixed(1)}));
    check("plays the intro", speed.fps > 0, speed);

    // real key presses up to the menu
    for (let i = 0; i < 12 && !await page.evaluate(() => flash.display._root.mainMenu); i++) {
        await page.keyboard.press("Space", {delay: 250});
        await page.waitForTimeout(600);
    }
    check("Space leads to the menu", await until(() => flash.display._root.mainMenu), await page.evaluate(() => flash.display._root._currentframe));

    if (!mute) await windowAndSaves();

    // the bot
    await page.evaluate(async () => {
        window.bot = await import("/bot.js");
        await bot.start(7);
    });
    await shot("room");
    await controls();
    if (!process.env.QUICK) await walks();
    check("no errors in the console", !problems.length, problems.slice(0, 5));
    await exit();
} catch (e) {
    check("test", false, String(e.stack ?? e).slice(0, 600));
    await page.screenshot({path: `/out/${name}-failed.png`}).catch(() => {});
    console.log(name, await page.evaluate(() => document.querySelector("#message")?.textContent ?? "").catch(() => ""), problems.slice(0, 5));
}
await browser.close();
process.exit(failed ? 1 : 0);
