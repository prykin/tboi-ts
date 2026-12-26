// Converts the ActionScript 2 bytecode of each version of the game (extracted/<version>/actions.json) into TypeScript under src/game/<version>/.
// The names, the types and the enumerations are the same for all of them.
import {mkdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {disassemble} from "./avm1/disasm.ts";
import {decompile} from "./avm1/decompile.ts";
import type {Expr, Stmt} from "./avm1/ast.ts";
import {eachStmtExpr} from "./avm1/ast.ts";
import type {Env} from "./avm1/emit.ts";
import {comment, Emitter, leavesDirectly} from "./avm1/emit.ts";
import {boundNames, enums, GAME, problems, setVersion} from "./names/index.ts";
import {clipsAbout} from "./names/clips.ts";
import type {Method} from "./names/annotate.ts";
import {annotate, attached, BUTTONS, interfaces, leftOver, listOfBugs} from "./names/annotate.ts";
import type {Version} from "./versions.ts";
import {extracted, paths, root, VERSIONS} from "./versions.ts";

const outRoot = process.argv[2] ?? root + "src/game/";
/** The functions of all versions, for the interfaces. */
const methods: Method[] = [];
/** Clips that the timelines or scripts create under a name, and variables that text fields show. */
const bound = new Set<string>();

type Frames = Map<number, Stmt[][]>;
type FnExpr = Extract<Expr, {k: "fn"}>;
interface Info { functions: Map<string, FnExpr>; stable: Set<string>; leaving: Set<string> }

function everyExpr(l: Stmt[], f: (e: Expr) => void): void {
    eachStmtExpr(l, e => {
        f(e);
        if (e.k === "fn") everyExpr(e.f.body, f);
    });
}

// Functions without observable effects apart from drawing random numbers: evaluation order does not matter for them
const PURE_METHODS = new Set(["indexOf", "slice", "split", "toLowerCase", "getPixel", "join"]);

const header = (e: Env, types: string) => {
    const l = [...e.imports].sort(), v = [...e.enums].sort();
    return `import type {${types}} from "../../flash/scripts";\n${l.length ? `import {${l.join(", ")}} from "../../flash";\n` : ""}${v.length ? `import {${v.join(", ")}} from "../values";\n` : ""}\n`;
};
const generated = "// Converted from ActionScript 2 bytecode by tools/convert.ts.\n";

/** Writes src/game/<version>. */
function convert(version: Version): void {
    const actions = JSON.parse(readFileSync(paths(version).actions, "utf8")), library = JSON.parse(String(gunzipSync(readFileSync(paths(version).library))));
    const outDir = `${outRoot}${version}/`;
    setVersion(version);
    const names = new Map<number, string>(Object.entries<number>(library.exports).map(([n, id]) => [id, n]));
    for (const id of names.keys()) attached.add(id);

    const timelines = new Map<number, Frames>();
    for (const [id, frames] of Object.entries<Record<string, string[]>>(actions.frames)) {
        const m: Frames = new Map();
        for (const [f, codes] of Object.entries(frames)) m.set(Number(f), codes.map(c => decompile(disassemble(Buffer.from(c, "hex")))));
        timelines.set(Number(id), m);
    }

    // ---------------------------------------------------------------- functions of every timeline

    const infos = new Map<number, Info>();
    const memberWrites = new Set<string>();
    for (const [id, frames] of timelines) {
        const functions = new Map<string, FnExpr>();
        const writes = new Map<string, number>();
        for (const scripts of frames.values()) for (const l of scripts) everyExpr(l, e => {
            const t = e.k === "assign" || e.k === "update" ? e.target : undefined;
            if (t?.k === "var") {
                writes.set(t.name, (writes.get(t.name) ?? 0) + 1);
                if (e.k === "assign" && e.e.k === "fn" && e.e.f.name) functions.set(t.name, e.e);
            }
            if (t?.k === "member" && t.p.k === "const") memberWrites.add(String(t.p.v));
        });
        infos.set(id, {functions, stable: new Set([...functions.keys()].filter(n => writes.get(n) === 1)), leaving: new Set()});
    }
    for (const i of infos.values()) for (const n of [...i.stable]) if (memberWrites.has(n)) i.stable.delete(n);

    // Which functions may move an ancestor's playhead, transitively
    const rootInfo = infos.get(0)!;
    for (let changed = true; changed;) {
        changed = false;
        for (const [id, info] of infos) for (const [n, fn] of info.functions) {
            if (info.leaving.has(n)) continue;
            let leaves = false;
            everyExpr(fn.f.body, e => {
                if (id === 0) {
                    // root functions move the root timeline directly
                    if (e.k === "call" && (["gotoAndStop", "gotoAndPlay", "nextFrame", "prevFrame", "play"].includes(e.name) || rootInfo.leaving.has(e.name))) leaves = true;
                    if (leavesDirectly(e, {leaving: {own: new Set(), root: rootInfo.leaving}})) leaves = true;
                } else if (leavesDirectly(e, {leaving: {own: info.leaving, root: rootInfo.leaving}})) leaves = true;
            });
            if (leaves) {
                info.leaving.add(n);
                changed = true;
            }
        }
    }

    const pure = new Map<number, Set<string>>();
    for (const [id, info] of infos) {
        const set = new Set(info.stable);
        for (let changed = true; changed;) {
            changed = false;
            for (const n of [...set]) {
                const f = info.functions.get(n)!.f;
                const local = new Set(f.params.map(p => p.name));
                let ok = true;
                eachStmtExpr(f.body, e => {
                    if ((e.k === "assign" || e.k === "update") && e.target.k !== "reg" && !(e.target.k === "var" && local.has(e.target.name))) ok = false;
                    if (e.k === "call" && !set.has(e.name) || e.k === "fn") ok = false;
                    if (e.k === "method" && !(e.o.k === "var" && (e.o.name === "Math" || e.o.name === "Key")) && !(e.p.k === "const" && PURE_METHODS.has(String(e.p.v)))) ok = false;
                });
                const forin = (l: Stmt[]): boolean => l.some(s => s.k === "forin" && s.v.k !== "reg" || [(s as any).a, (s as any).b, (s as any).body, ...((s as any).cases ?? []).map((c: any) => c.body)].some(b => Array.isArray(b) && forin(b)));
                if (!ok || forin(f.body)) {
                    set.delete(n);
                    changed = true;
                }
            }
        }
        pure.set(id, set);
    }
    writeFileSync(paths(version).pure, JSON.stringify(Object.fromEntries([...pure].filter(([, s]) => s.size).map(([id, s]) => [id, [...s]]))));

    // ---------------------------------------------------------------- output

    const warnings: string[] = [];

    function env(id: number): Env {
        const i = infos.get(id);
        return {
            timeline: id, enums: new Set(),
            ownFunctions: i?.stable ?? new Set(), rootFunctions: rootInfo.stable, leaving: {own: i?.leaving ?? new Set(), root: rootInfo.leaving},
            isRoot: id === 0, pure: pure.get(id) ?? new Set(), rootPure: pure.get(0)!, imports: new Set(), warnings,
        };
    }

    function frameMethods(id: number, e: Env, indent: number): string {
        const pad = "    ".repeat(indent);
        const parts: string[] = [];
        for (const [f, scripts] of [...timelines.get(id)!].sort((a, b) => a[0] - b[0])) {
            const em = new Emitter(e);
            em.baseDepth = indent + 1;
            const bodies = scripts.map(s => em.script(s, indent + 1)).filter(Boolean);
            if (bodies.length) parts.push(`${pad}${f}($) {\n${bodies.join("\n")}\n${pad}},`);
        }
        return parts.join("\n");
    }

    const write = (file: string, text: string, timelineOf: (keys: string[]) => number) => writeFileSync(`${outDir}${file}.ts`, annotate(version, file, text, timelineOf, methods));

    mkdirSync(outDir, {recursive: true});
    writeFileSync(`${outDir}index.ts`, `${generated}${["buttons", "clips", "game", "root"].map(f => `export {${f}} from "./${f}";\n`).join("")}`);

    for (const [id, file, title] of [[0, "root", "Main timeline."], [GAME, "game", `Sprite ${GAME}: one room of the game, all gameplay logic.`]] as const) {
        const e = env(id);
        const body = frameMethods(id, e, 1);
        write(file, `// ${title}\n${generated}${header(e, "FrameScripts")}export const ${file}: FrameScripts = {\n${body}\n};\n`, () => id);
    }

    {
        const shared = env(-1);
        const parts: string[] = [];
        for (const id of [...timelines.keys()].filter(i => i !== 0 && i !== GAME).sort((a, b) => a - b)) {
            const e = env(id);
            e.imports = shared.imports;
            e.enums = shared.enums;
            const body = frameMethods(id, e, 2);
            if (body) parts.push(`    ${comment(clipsAbout[id], 1)}${names.has(id) ? `// "${names.get(id)}"\n    ` : ""}${id}: {\n${body}\n    },`);
        }
        write("clips", `// Frame scripts of all other movie clips, by character id.\n${generated}${header(shared, "FrameScripts")}export const clips: Record<number, FrameScripts> = {\n${parts.join("\n")}\n};\n`, keys => Number(keys[0]));
    }

    {
        const EVENTS: Record<string, string> = {
            IdleToOverUp: "rollOver", OverUpToIddle: "rollOut", OverUpToOverDown: "press", OverDownToOverUp: "release", OutDownToIdle: "releaseOutside",
            OverDownToOutDown: "dragOut", OutDownToOverDown: "dragOver", IdleToOverDown: "dragOver", OverDownToIdle: "dragOut",
        };
        const KEYS: Record<number, string> = {1: "Left", 2: "Right", 3: "Home", 4: "End", 5: "Insert", 6: "Delete", 8: "Backspace", 13: "Enter", 14: "Up", 15: "Down", 16: "PageUp", 17: "PageDown", 18: "Tab", 19: "Escape", 32: "Space"};
        const e = env(-1);
        const parts: string[] = [];
        for (const [id, list] of Object.entries<any[]>(actions.buttons)) {
            const items = list.map(b => {
                const em = new Emitter(e);
                em.baseDepth = 4;
                const on = b.cond.on.map((x: string) => EVENTS[x] ?? (() => {
                    throw new Error("Unknown button event " + x);
                })());
                const key = b.cond.key ? KEYS[b.cond.key] ?? String.fromCharCode(b.cond.key) : undefined;
                return `        {\n            on: ${JSON.stringify(on)},\n${key ? `            key: ${JSON.stringify(key)},\n` : ""}            run($) {\n${em.script(decompile(disassemble(Buffer.from(b.code, "hex"))), 4)}\n            },\n        },`;
            });
            parts.push(`    ${id}: [\n${items.join("\n")}\n    ],`);
        }
        write("buttons", `// Button handlers by character id; \`$\` is the clip that contains the button.\n${generated}${header(e, "ButtonScript")}export const buttons: Record<number, ButtonScript[]> = {\n${parts.join("\n")}\n};\n`, () => BUTTONS);
    }

    // clips that the timelines or scripts create under a name, and variables that text fields show
    for (const c of [library.root, ...Object.values<any>(library.chars)]) {
        if (c.variable) bound.add(c.variable);
        if (c.t === "sprite") for (const f of c.f) for (const p of f) if (p.n) bound.add(p.n);
    }
    for (const frames of timelines.values()) for (const scripts of frames.values()) for (const l of scripts) everyExpr(l, e => {
        for (const a of e.k === "method" || e.k === "call" ? e.args : []) if (a.k === "const" && typeof a.v === "string") bound.add(a.v);
    });
    console.log(`${version}: ${timelines.size} timelines, ${Object.keys(actions.buttons).length} buttons -> ${outDir}`);
    console.log("functions that leave the current frame:", [...rootInfo.leaving].map(n => "_root." + n).join(", "), "|", [...infos.get(GAME)!.leaving].join(", "));
    console.log("pure functions:", [...pure.get(GAME)!].join(", "));
    console.log("overwritten functions:", [...infos].flatMap(([id, i]) => [...i.functions.keys()].filter(n => !i.stable.has(n)).map(n => id + "." + n)).join(", "));
    if (warnings.length) console.log("Warnings:\n" + warnings.map(w => "  " + w).join("\n"));
}

// the interfaces belong to all versions
if (extracted().length < VERSIONS.length) throw new Error("The SWF files of all versions are needed for this, see README.md");
rmSync(outRoot, {recursive: true, force: true});
for (const v of VERSIONS) convert(v);

const list = Object.entries(enums).map(([name, {about, members}]) =>
    `${comment(about, 0)}export enum ${name} {\n${Object.entries(members).map(([n, v]) => `    ${n} = ${v},`).join("\n")}\n}\n`);
writeFileSync(`${outRoot}types.ts`, interfaces(methods, Object.keys(enums)));
if (!process.argv[2]) writeFileSync(root + "ORIGINAL-BUGS.md", listOfBugs());
writeFileSync(`${outRoot}values.ts`, `// Numbers with a meaning, from tools/names/values.ts.\n${generated}${list.length ? "\n" + list.join("\n") : "export {};\n"}`);

const {root: r, game: g, other: o} = boundNames(bound);
writeFileSync(`${outRoot}names.ts`, `// Clips and text variables that have another name in the scripts than in the movie, by the clip they are in.\n${generated}
export const names: Record<"root" | "game" | "other", Record<string, string>> = ${JSON.stringify({root: r, game: g, other: o}, undefined, 4).replace(/"(\w+)":/g, "$1:")};\n`);
const wrong = [...problems(), ...leftOver()];
if (wrong.length) {
    console.log("Problems of the dictionary:\n" + wrong.map(w => "  " + w).join("\n"));
    process.exitCode = 1;
}
