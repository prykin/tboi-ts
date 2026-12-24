// Puts the types of the dictionary into the generated code. Only annotations are added, so the code stays the same without its types.
import {stripTypeScriptTypes} from "node:module";
import {parse} from "acorn";
import type {Bug, Fix} from "./bugs.ts";
import {bugs} from "./bugs.ts";
import type {FunctionNames} from "./index.ts";
import {forVersion, functions, GAME, isFixed, newName, ownerOf} from "./index.ts";
import type {Version} from "../versions.ts";
import {VERSIONS} from "../versions.ts";
import {casts, classes, clipClass, exceptions, maybeUndefined, numberLists, numbersInstead} from "./types.ts";

const typed = new Map<string, FunctionNames>();
for (const [key, f] of Object.entries(functions)) {
    const [clip, name] = key.split("."), timeline = clip === "root" ? 0 : clip === "game" ? GAME : Number(clip);
    typed.set(`${timeline}.${f.name ?? newName(ownerOf(timeline), name)}`, f);
}

/** Stands for the scripts of the buttons, all of them are in the menus. */
export const BUTTONS = -1;
/** Clips that scripts attach by name. */
export const attached = new Set<number>();
const classOf = (timeline: number): string => timeline === 0 ? "Root" : timeline === GAME ? "Room" : timeline === BUTTONS ? "Page" :
    clipClass[timeline] ?? (attached.has(timeline) ? "Thing" : "Picture");

/**
 * `number <- boolean`: reading gives a number, but the game also puts a boolean there. `number -> any`: a parameter that takes a number and is
 * reused for something else inside of the function.
 */
const read = (type: string): string => type.split(" <- ")[0].replace(/.* -> /, "");
const all = (type: string): string => type.replace(" <- ", " | ").replace(/ -> .*/, "");

/** The types of parameters, those that can be left out have a question mark. */
function parameters({params: names, least, entry: f}: Method): string {
    const required = Math.min(least, names.length - (f?.optional ?? 0));
    return names.map((n, i) => `${n}${i >= required ? "?" : ""}: ${all(f?.types?.[i] ?? "any")}`).join(", ");
}

/** `params` are those of the version that has the most, `least` is how many of them every version has. */
export interface Method { timeline: number; name: string; params: string[]; least: number; returns: string; entry: FunctionNames | undefined }

/** Whether a value may be missing where the game calculates with it. */
function maybe(n: any): boolean {
    if (n.type === "ChainExpression") return maybe(n.expression);
    if (n.type === "AssignmentExpression") return n.operator === "=" && maybe(n.right);
    if (n.type === "CallExpression") return maybe(n.callee);
    return n.type === "MemberExpression" && !n.computed && maybeUndefined.includes(n.property.name);
}

/** The type of a name put together from text and numbers, `"n" + $.i`: `n${number}`. The classes tell what is behind such names. */
function family(n: any): string {
    if (n.type === "BinaryExpression" && n.operator === "+") return family(n.left) + family(n.right);
    return typeof n.value === "string" ? n.value : "${number}";
}

/** Whether a script touches anything of its clip that does not belong to the player. */
function hasVariables(n: any): boolean {
    if (!n || typeof n !== "object") return false;
    if (n.type === "ThisExpression") return true;
    if (n.type === "MemberExpression" && n.object.name === "$") return n.computed || !isFixed(n.property.name);
    return Object.values(n).some(hasVariables);
}

/** Adds the types to one generated file. `timelineOf` finds the clip a script belongs to by the keys around it. */
export function annotate(version: Version, file: string, text: string, timelineOf: (keys: string[]) => number, methods: Method[]): string {
    const tree: any = parse(stripTypeScriptTypes(text), {ecmaVersion: "latest", sourceType: "module"});
    const put: [number, string][] = [], names = new Set<string>();
    const add = (at: number, s: string) => {
        put.push([at, s]);
        for (const [n] of s.matchAll(/\b[A-Z]\w+/g)) names.add(n);
    };
    const visit = (n: any, keys: string[], timeline: number, fn: FunctionNames | undefined): void => {
        if (!n || typeof n !== "object") return;
        if (Array.isArray(n)) return n.forEach(x => visit(x, keys, timeline, fn));
        if (n.type === "Property" && !n.computed) {
            const key = String(n.key.name ?? n.key.value), f = n.value;
            if (n.method && f.params[0]?.name === "$") {
                const id = timelineOf([...keys, key]);
                add(f.params[0].end, `: ${hasVariables(f.body) ? classOf(id) : "MovieClip"}`);
                return visit(f.body, [], id, undefined);
            }
            return visit(f, [...keys, key], timeline, fn);
        }
        if (n.type === "AssignmentExpression" && n.right.type === "FunctionExpression" && n.left.type === "MemberExpression" && !n.left.computed && n.left.object.name === "$") {
            const name = n.left.property.name, f = n.right, entry = forVersion(typed.get(`${timeline}.${name}`)), params = f.params.map((p: any) => p.name);
            const known = methods.find(m => m.timeline === timeline && m.name === name);
            if (known) {
                known.least = Math.min(known.least, params.length);
                if (params.length > known.params.length) known.params = params;
                const returns = entry?.returns ?? "void";
                if (returns !== known.returns) known.returns = [...new Set([...returns.split(" | "), ...known.returns.split(" | ")])].join(" | ");
            } else if (!name.startsWith("on")) methods.push({timeline, name, params, least: params.length, returns: entry?.returns ?? "void", entry});
            f.params.forEach((p: any, i: number) => add(p.end, `: ${read(entry?.types?.[i] ?? "any")}`));
            const open = text.lastIndexOf(")", f.body.start);
            if (!name.startsWith("on")) add(open + 1, `: ${entry?.returns ?? "void"}`);
            return visit(f.body, [], timeline, entry);
        }
        if (n.type === "BinaryExpression") {
            const equal = n.operator === "==" || n.operator === "!=";
            for (const x of [n.left, n.right]) {
                if (!equal && maybe(x)) add(x.type === "AssignmentExpression" ? x.end + 1 : x.end, "!");
            }
            const other = numbersInstead[text.slice(n.left.start, n.left.end)];
            if (equal && other && n.right.type === "Literal" && typeof n.right.value === "number") {
                add(n.left.start, "(");
                add(n.left.end, ` as ${other})`);
            }
        }
        if (n.type === "AssignmentExpression" && n.left.type === "Identifier" && maybe(n.right)) add(n.right.end, "!");
        if (n.type === "MemberExpression" && n.computed && /^\w/.test(family(n.property))) add(n.property.end, ` as \`${family(n.property)}\``);
        if (n.type === "CallExpression" && n.callee.object?.name === "Math") for (const x of n.arguments) if (maybe(x)) add(x.end, "!");
        if (n.type === "AssignmentExpression" && n.left.type === "MemberExpression" && n.left.computed && typeof n.right.value === "boolean" &&
            numberLists.some(l => text.slice(n.left.object.start, n.left.object.end).includes(`.${l}`))) add(n.right.end, " as unknown as number");
        if (n.type === "VariableDeclarator" && fn?.localTypes?.[n.id.name]) add(n.id.end, `: ${fn.localTypes[n.id.name]}`);
        for (const k in n) if (k !== "type" && k !== "start" && k !== "end") visit(n[k], keys, timeline, fn);
    };
    visit(tree.body, [], -1, undefined);
    let out = text;
    for (const [at, s] of put.sort((a, b) => b[0] - a[0])) out = out.slice(0, at) + s + out.slice(at);
    for (const c of casts) if (out.includes(c[0])) {
        out = out.split(c[0]).join(c[1]);
        used.add(c);
    }
    const result: string[] = [], places: Place[] = [];
    let above = "", before = "", fn = "", end = "";
    /** The end of a statement that has got a repaired one beside it. */
    let closing: string | undefined;
    for (const line of out.split("\n")) {
        const begins = /^( *)\$\.(\w+) = function/.exec(line);
        if (begins) [, end, fn] = begins;
        else if (line === end + "};") fn = "";
        const fits = (at: string, context?: string) => !isComment(line) && line.includes(at) && (!context || `${above} ${before}`.includes(context));
        const pad = /^ */.exec(line)![0], bug = bugs.find(b => isIn(b, version) && fits(b.at, b.above)), e = exceptions.find(([at, , context]) => fits(at, context));
        const own = fixes.filter(([b, f]) => !isIn(b, version) || !isIn(f, version) ? false : f.at ? fits(f.at, f.above) : b === bug);
        if (!isComment(line)) [above, before] = [before, line.trim()];
        if (bug) {
            places.push({bug, version, file, fn, line: result.length + 1});
            result.push(...wrap(`BUG OF THE ORIGINAL: ${bug.cause} Effect: ${bug.effect}${bug.unfixed ? ` Not repaired: ${bug.unfixed}` : ""}`, pad));
        }
        let text = line;
        // a repair in another place than the mistake says where it belongs to
        for (const b of new Set(own.map(([b]) => b))) if (b !== bug) result.push(`${pad}// Repair of mistake ${bugs.indexOf(b) + 1} in ORIGINAL-BUGS.md.`);
        for (const [b, f] of own) {
            repaired.push([f, version]);
            if ("by" in f) text = choice(text, f.change, f.by, switchOf(b));
            else if ("before" in f) result.push(`${pad}if (${switchOf(b)}) {`, ...f.before.map(l => `${pad}    ${l}`), `${pad}}`);
            else {
                result.push(`${pad}if (${switchOf(b)}) {`, ...f.instead.map(l => `${pad}    ${l}`), `${pad}} else {`);
                closing = pad + (line.endsWith("{") ? "}" : line.trim());
            }
        }
        const shift = closing === undefined ? "" : "    ";
        if (bug?.found) result.push(`${shift}${pad}// @ts-expect-error`);
        if (e) result.push(`${shift}${pad}// @ts-expect-error ${e[1]}`);
        if (e) used.add(e);
        result.push(shift + text);
        if (line === closing) {
            result.push(`${pad}}`);
            closing = undefined;
        }
    }
    const isRepaired = result.some(l => /\bsettings\./.test(l));
    const own = [...names].filter(n => n in classes || ["Scratch", "Index", "Unset"].includes(n)).sort();
    const lines = [names.has("MovieClip") && `import type {MovieClip} from "../../flash/movieclip";`, own.length && `import type {${own.join(", ")}} from "../types";`,
        isRepaired && `import {settings} from "../../settings";`].filter(Boolean);
    for (const p of places) found.push({...p, line: p.line + lines.length});
    return result.join("\n").replace(/\n(?=\nexport const)/, `\n${lines.map(l => l + "\n").join("")}`);
}

const settingOf = (b: Bug): string => b.questionable ? "questionableFixes" : "fixBugs";
/** Decides in the generated code between a repair and the original. `withoutRepairs` in restore.ts takes the repairs out for the check. */
const switchOf = (b: Bug): string => `settings.${settingOf(b)}`;
const fixes: [Bug, Fix][] = bugs.flatMap(b => (b.fix ?? []).map(f => [b, f] as [Bug, Fix]));
/** Where a repair was put in. */
const repaired: [Fix, Version][] = [];
/** Whether a version has this mistake or needs this part of its repair. */
const isIn = (b: Bug | Fix, v: Version): boolean => !b.in || b.in.includes(v);
/** In how many places of a version it is. */
const timesIn = (b: Bug, v: Version): number => !isIn(b, v) ? 0 : typeof b.times === "object" ? b.times[v] ?? 1 : b.times ?? 1;

/** Puts a choice between the repaired and the original expression into a line. */
function choice(line: string, original: string, by: string, test: string): string {
    const at = line.indexOf(original), end = at + original.length;
    if (at < 0 || line.includes(original, at + 1)) throw new Error(`bugs.ts: "${original}" has to be once in "${line.trim()}"`);
    const isAlone = /(\(|, |\[| = )$/.test(line.slice(0, at)) && /^[),\];]/.test(line.slice(end));
    const text = `${test} ? ${by} : ${original}`;
    return line.slice(0, at) + (isAlone ? text : `(${text})`) + line.slice(end);
}

interface Place { bug: Bug; version: Version; file: string; fn: string; line: number }
const found: Place[] = [];
const isComment = (line: string): boolean => /^ *(\/\/|\*|\/\*)/.test(line);

/** Line comments of at most 140 characters. */
function wrap(text: string, pad: string): string[] {
    const lines = [""];
    for (const word of text.split(" ")) {
        const last = lines[lines.length - 1];
        if (last && pad.length + 4 + last.length + word.length > 140) lines.push(word);
        else lines[lines.length - 1] = last ? last + " " + word : word;
    }
    return lines.map(l => `${pad}// ${l}`);
}

const TITLES: Record<Version, string> = {original: "First release", wotl: "Wrath of the Lamb", eternal: "Eternal Edition"};

/** The text of ORIGINAL-BUGS.md. */
export function listOfBugs(): string {
    const inOnly = (versions: Version[]) => bugs.filter(b => VERSIONS.every(v => isIn(b, v) === versions.includes(v))).length;
    const repairedBy = (setting: string) => bugs.flatMap((b, i) => b.fix && settingOf(b) === setting ? [i + 1] : []);
    const parts = bugs.map((b, i) => {
        const places = found.filter(p => p.bug === b);
        return `### ${i + 1}. ${[...new Set(places.map(p => p.fn ? "`" + p.fn + "`" : `the script of a frame in ${p.file}.ts`))].join(", ")}\n
${[...VERSIONS].reverse().filter(v => isIn(b, v)).map(v => `${TITLES[v]}: ${places.filter(p => p.version === v)
        .map(p => `[${p.file}.ts:${p.line}](src/game/${v}/${p.file}.ts#L${p.line})`).join(", ")}`).join("  \n")}\n
- **Cause:** ${b.cause}
- **Effect:** ${b.effect}
- ${b.unfixed ? `**Not repaired:** ${b.unfixed}` : `**Repaired with \`${settingOf(b)}\`**${b.fixed ? `: ${b.fixed}` : "."}`}\n`;
    });
    return `# Mistakes of the original game\n
Generated by \`npm run convert\` from \`tools/names/bugs.ts\`, like the notes \`BUG OF THE ORIGINAL\` in \`src/game\`.\n
These ${bugs.length} mistakes were made in the ActionScript of the game, not by the conversion: they are in the bytecode of the SWF, and \`npm run verify\` proves
that the TypeScript does the same. Names in the causes are those of the original.\n
The port has the code of three releases of the game: ${inOnly(["original", "wotl", "eternal"])} of the mistakes are in all of them, ${inOnly(["wotl", "eternal"])} came with
*Wrath of the Lamb* and ${inOnly(["eternal"])} with the *Eternal Edition*. ${inOnly(["original", "wotl"]) + inOnly(["original"]) + inOnly(["wotl"])} were repaired by a later release or went with the code around them.\n
The port behaves like the original, so all of them are in effect. Two settings repair them, the page before the game has a switch for each:\n
- \`fixBugs\` repairs ${repairedBy("fixBugs").length} mistakes that only change what is seen or heard, or nothing that anybody would notice: ${repairedBy("fixBugs").join(", ")}.
- \`questionableFixes\` repairs ${repairedBy("questionableFixes").length} mistakes that change how the game plays: ${repairedBy("questionableFixes").join(", ")}.\n
The code has the repaired and the original variant side by side, and the check with the bytecode looks at the original one. The other ${bugs.filter(b => b.unfixed).length} have no
repair, for the reasons given there.\n
${parts.join("\n")}`;
}

const used = new Set<unknown>();
/** Entries of the dictionary that fit nowhere in the code. */
export const leftOver = (): string[] => [
    ...[...casts, ...exceptions].filter(e => !used.has(e)).map(e => `types.ts: "${e[0]}" is not in the code`),
    ...bugs.filter(b => !b.fix === !b.unfixed).map(b => `bugs.ts: "${b.at}" needs either a repair or a reason why it has none`),
    ...bugs.filter(b => b.questionable && !b.fix).map(b => `bugs.ts: "${b.at}" has no repair that could be questionable`),
    ...VERSIONS.flatMap(v => [
        ...fixes.map(([b, f]) => [b, f, repaired.filter(([g, w]) => g === f && w === v).length] as const).filter(([b, f, n]) => n !== (!isIn(f, v) ? 0 : f.at && isIn(b, v) ? 1 : timesIn(b, v)))
            .map(([b, f, n]) => `bugs.ts, ${v}: the repair of "${f.at ?? b.at}" is in ${n} places`),
        ...bugs.map(b => [b, found.filter(p => p.bug === b && p.version === v).length] as const).filter(([b, n]) => n !== timesIn(b, v))
            .map(([b, n]) => `bugs.ts, ${v}: "${b.at}" is in ${n} places`),
    ]),
];

/** The text of src/game/types.ts. */
export function interfaces(methods: Method[], enums: string[]): string {
    const parts: string[] = [];
    for (const [name, c] of Object.entries(classes)) {
        const lines: string[] = [];
        for (const m of c.members ?? []) lines.push(`    ${m};`);
        for (const [type, list] of Object.entries(c.variables)) for (const v of list.trim().split(/\s+/)) {
            if (type !== read(type)) lines.push(`    get ${v}(): ${read(type)};`, `    set ${v}(value: ${all(type)});`);
            else lines.push(`    ${v}: ${type};`);
        }
        const own = methods.filter(m => classOf(m.timeline) === name && !c.members?.some(x => x.includes(` ${m.name}(`))).sort((a, b) => a.name < b.name ? -1 : 1);
        for (const m of own) lines.push(`    ${m.name}(${parameters(m)}${m.entry?.extra ? `${m.params.length ? ", " : ""}...more: any[]` : ""}): ${m.returns};`);
        parts.push(`/** ${c.about} */\nexport interface ${name}${c.extends ? ` extends ${c.extends}` : ""} {\n${lines.join("\n")}\n}\n`);
    }
    const text = parts.join("\n"), used = enums.filter(e => new RegExp(`\\b${e}\\b`).test(text));
    return `// What the clips of the game hold, from tools/names/types.ts.
// Converted from ActionScript 2 bytecode by tools/convert.ts.
//
// Flash knows no types: a variable that nobody has set yet is undefined, whatever is written here, and so is every variable of a clip that is
// gone. The types tell what a variable holds once it is set, and \`undefined\` is part of them only where the game itself sets it.
import type {BitmapData} from "../flash/bitmap";
import type {ColorTransform, Matrix, Point} from "../flash/geom";
import type {MovieClip} from "../flash/movieclip";
import type {Sound} from "../flash/sound";
import type {ContextMenu} from "../flash/system";
import type {${used.join(", ")}} from "./values";

/** A variable that many functions use for something different each time. */
export type Scratch = any;
/** A variable that nothing sets, a leftover of the original. It is always undefined. */
export type Unset = any;
/** A number that can be text: \`for..in\` gives the numbers of a list as text, as in Flash. */
export type Index = any;

${text}
declare module "../flash/display" {
    // the player knows nothing about the game, this tells the compiler what \`_root\` is
    interface RootClip extends Root {}
}
`;
}
