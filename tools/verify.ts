// Checks src/game/<version>/*.ts against the bytecode of that version, see tools/avm1/verify.ts. VERIFY_LEFT=1 lists the branches that were not
// taken, `npm run verify wotl` checks one version only.
import {spawn} from "node:child_process";
import {readFileSync} from "node:fs";
import {cpus} from "node:os";
import {stripTypeScriptTypes} from "node:module";
import {parse} from "acorn";
import type {Fn, Ins} from "./avm1/disasm.ts";
import {disassemble} from "./avm1/disasm.ts";
import {compare} from "./avm1/verify.ts";
import type {Owner} from "./names/index.ts";
import {GAME, problems} from "./names/index.ts";
import type {Version} from "./versions.ts";
import {extracted, paths, VERSIONS} from "./versions.ts";
import {oldNames} from "./names/outside.ts";
import {met, repairs, restore, restoreParameters, withoutRepairs} from "./names/restore.ts";

// The work is split between processes: `verify.ts` starts copies of itself, each for a part of one version.
const SHARDS = 9;
const shard = process.env.VERIFY_SHARD === undefined ? -1 : Number(process.env.VERIFY_SHARD);
if (shard < 0) {
    const asked = process.argv[2] as Version | undefined, versions = extracted().filter(v => !asked || v === asked);
    if (!versions.length) throw new Error("There is nothing to check, run `npm run extract` first");
    const jobs = versions.flatMap(v => Array.from({length: SHARDS}, (_, i) => ({v, i}))), texts = new Map<Version, string[]>(versions.map(v => [v, []]));
    await Promise.all(Array.from({length: cpus().length - 1}, async () => {
        for (let job = jobs.shift(); job; job = jobs.shift()) {
            const {v, i} = job;
            texts.get(v)!.push(await new Promise<string>(done => {
                let text = "";
                const p = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", import.meta.filename, v],
                    {env: {...process.env, VERIFY_SHARD: String(i)}, stdio: ["ignore", "pipe", "inherit"]});
                p.stdout.on("data", d => text += d);
                p.on("close", () => done(text));
            }));
        }
    }));
    let failed = false;
    const names: Record<Owner, Set<string>> = {root: new Set(), game: new Set(), other: new Set(), sound: new Set()};
    for (const [v, results] of texts) {
        const sum = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (const t of results) {
            const at = t.lastIndexOf("TOTAL ");
            if (at < 0) throw new Error("A verification process failed");
            for (const line of t.slice(0, at).split("\n")) {
                if (line.startsWith("NAMES ")) for (const [owner, list] of Object.entries<string[]>(JSON.parse(line.slice(6)))) list.forEach(n => names[owner as Owner].add(n));
                else if (line) console.log(`${v}: ${line}`);
            }
            t.slice(at + 6).trim().split(" ").forEach((n, i) => sum[i] += Number(n));
        }
        if (sum[0]) console.log(`${v}: ${sum[0]} bodies, ${sum[1]} paths, ${(sum[3] / sum[2] * 100).toFixed(2)}% of ${sum[2]} instructions and ${(sum[6] / sum[5] * 100).toFixed(2)}% of ${sum[5]} branch directions executed (${sum[7]} of them only in loose runs), ${sum[4]} mismatches; ${sum[8]} repairs of mistakes of the original left aside`);
        failed ||= !!sum[4];
    }
    // a name may be in one version only
    const wrong = [...asked || failed || versions.length < VERSIONS.length ? [] : problems(names).map(p => `FAIL dictionary: ${p}`), ...oldNames().map(o => `OLD NAME ${o}`)];
    for (const w of wrong) console.log(w);
    process.exit(failed || wrong.length ? 1 : 0);
}

const version = process.argv[2] as Version, dir = paths(version).code;
const actions = JSON.parse(readFileSync(paths(version).actions, "utf8"));

const pure = new Map<string, Set<string>>(Object.entries<string[]>(JSON.parse(readFileSync(paths(version).pure, "utf8"))).map(([id, l]) => [id, new Set(l)]));
let current = "";

function load(file: string): any {
    const ast: any = parse(stripTypeScriptTypes(readFileSync(dir + file, "utf8")), {ecmaVersion: "latest", sourceType: "module"});
    return withoutRepairs(ast.body.find((n: any) => n.type === "ExportNamedDeclaration").declaration.declarations[0].init);
}

const key = (p: any) => String(p.key.name ?? p.key.value);
const prop = (o: any, k: string) => o?.properties.find((p: any) => key(p) === k)?.value;
const files = {root: load("root.ts"), game: load("game.ts"), clips: load("clips.ts"), buttons: load("buttons.ts")};
// everything below compares the names of the original
try {
    restore(files.root, 0);
    restore(files.game, GAME);
    for (const p of files.clips.properties) restore(p.value, Number(key(p)));
    restore(files.buttons, -1);
} catch (e) {
    // a name that is not in the dictionary, each of the processes finds the same one
    if (shard === 0) console.log(`FAIL names: ${(e as Error).message}`);
    console.log(`TOTAL 0 0 0 0 ${shard === 0 ? 1 : 0} 0 0 0 0`);
    process.exit();
}

let turn = 0;
let bodies = 0, runs = 0, instructions = 0, covered = 0, failures = 0, edges = 0, edgesCovered = 0, loose = 0;

function report(name: string, code: Ins[], fn: Fn | undefined, node: any, outer: Set<string>[]): void {
    if (turn++ % SHARDS !== shard) return;
    const r = compare(code, fn, node, outer, pure.get(current) ?? new Set());
    bodies++;
    runs += r.runs;
    instructions += r.instructions;
    covered += r.covered;
    edges += r.edges;
    edgesCovered += r.edgesCovered;
    loose += r.loose;
    if (process.env.VERIFY_LEFT && r.loose) console.log(`LOOSE ${name}: ${r.loose} directions`);
    if (process.env.VERIFY_LEFT && r.left.length) console.log(`LEFT ${name} (${r.instructions - r.covered} instructions): ${r.left.join(", ")}`);
    if (r.error) {
        failures++;
        console.log(`FAIL ${name}: ${r.error}`);
    }
}

/** Function expressions of a node in source order, not entering nested functions. */
function functions(n: any, out: any[] = []): any[] {
    if (!n || typeof n !== "object") return out;
    if (Array.isArray(n)) {
        n.forEach(x => functions(x, out));
        return out;
    }
    if (n.type === "FunctionExpression") {
        out.push(n);
        return out;
    }
    for (const k in n) if (k !== "start" && k !== "end") functions(n[k], out);
    return out;
}

function check(name: string, code: Ins[], fn: Fn | undefined, node: any, outer: Set<string>[]): void {
    report(name, code, fn, node, outer);
    const own = new Set(fn?.params.filter(p => !p.reg).map(p => p.name));
    const nested = code.filter(c => c.fn).map(c => c.fn!);
    const nodes = functions(node.body);
    if (nested.length !== nodes.length) {
        failures++;
        console.log(`FAIL ${name}: ${nested.length} functions in bytecode, ${nodes.length} in the script`);
        return;
    }
    if (fn && nested.length) restoreParameters(node, fn.params.map(p => p.name));
    nested.forEach((f, i) => check(`${name}/${f.name || "<anonymous>"}`, f.body, f, nodes[i], [...outer, own]));
}

for (const [id, frames] of Object.entries<Record<string, string[]>>(actions.frames)) {
    current = id;
    const obj = id === "0" ? files.root : id === "6765" ? files.game : prop(files.clips, id);
    for (const [f, codes] of Object.entries(frames)) {
        const code = codes.length === 1 ? disassemble(Buffer.from(codes[0], "hex")) : undefined;
        const node = prop(obj, f) ?? {body: {type: "BlockStatement", body: []}, params: []};
        if (code) check(`${id}:${f}`, code, undefined, node, []);
        else { // several DoAction tags in one frame are concatenated
            const all: Ins[] = [];
            for (const c of codes) {
                const base = all.length ? all[all.length - 1].next : 0;
                for (const i of disassemble(Buffer.from(c, "hex"))) all.push({...i, at: i.at + base, next: i.next + base, to: i.to === undefined ? undefined : i.to + base});
            }
            check(`${id}:${f}`, all, undefined, node, []);
        }
    }
}
current = "";
for (const [id, list] of Object.entries<any[]>(actions.buttons)) list.forEach((b, i) =>
    check(`button ${id}/${i}`, disassemble(Buffer.from(b.code, "hex")), undefined, prop(prop(files.buttons, id).elements[i], "run"), []));

if (shard === 0) console.log(`NAMES ${JSON.stringify(met, (_, x) => x instanceof Set ? [...x] : x)}`);
console.log(`TOTAL ${bodies} ${runs} ${instructions} ${covered} ${failures} ${edges} ${edgesCovered} ${loose} ${shard === 0 ? repairs : 0}`);
