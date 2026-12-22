// Differential check of the converter: runs the original bytecode and the generated TypeScript
// symbolically along the same randomly chosen paths and compares every call, write and return value.
import type {Fn, Ins} from "./disasm.ts";
import {BUILTINS, propName} from "./emit.ts";

type Id = string;

/** Values are interned strings: equal structure gives an equal id. Constants look like `=json`. */
class Terms {
    private readonly ids = new Map<string, Id>();
    readonly text: string[] = [];

    make(s: string): Id {
        let id = this.ids.get(s);
        if (!id) {
            id = "#" + this.ids.size;
            this.ids.set(s, id);
            this.text.push(s);
        }
        return id;
    }

    show(id: Id, depth = 4): string {
        if (id[0] !== "#") return id;
        const s = this.text[Number(id.slice(1))];
        return depth ? s.replace(/#\d+/g, x => this.show(x, depth - 1)) : "…";
    }
}

const constant = (v: unknown): Id => v === undefined ? "=undefined" : Object.is(v, -0) ? "=0" : typeof v === "number" && !Number.isFinite(v) ? "=" + v : "=" + JSON.stringify(v);
const isConst = (v: Id) => v[0] === "=";
const value = (v: Id): any => v === "=undefined" ? undefined : v === "=NaN" ? NaN : v === "=Infinity" ? Infinity : v === "=-Infinity" ? -Infinity : JSON.parse(v.slice(1));

class Halt extends Error {}
class Unknown extends Error {}

interface Shared { terms: Terms; decisions: Map<Id, boolean>; boolean: Set<Id>; pure: Set<string> }

/** Common machine state: a symbolic heap where every write or call invalidates other reads. */
class Machine {
    trace: string[] = [];
    steps = 0;
    private epoch: Id = "e";
    private known = new Map<string, Id>();
    readonly sh: Shared;
    readonly decide: (base: Id) => boolean;

    constructor(sh: Shared, decide: (base: Id) => boolean) {
        this.sh = sh;
        this.decide = decide;
    }

    step(): void {
        if (++this.steps > 12000) throw new Halt();
    }

    private log(s: string): void {
        this.trace.push(s);
        if (this.trace.length > 4000) throw new Halt();
    }

    private dirty(why: string): void {
        this.epoch = this.sh.terms.make(this.epoch + "|" + why);
        this.known.clear();
    }

    read(loc: string): Id {
        return this.known.get(loc) ?? this.sh.terms.make(`${loc}@${this.epoch}`);
    }

    write(loc: string, v: Id): void {
        this.log(`${loc} = ${v}`);
        this.dirty(loc + "=" + v);
        this.known.set(loc, v);
    }

    call(what: string, args: Id[]): Id {
        const s = `${what}(${args.join(", ")})`;
        if (this.sh.pure.has(what)) return this.sh.terms.make(`${s}@${this.epoch}`);
        this.log("call " + s);
        this.dirty(s);
        return this.sh.terms.make(`result ${s}@${this.epoch}`);
    }

    method(o: Id, p: Id, args: Id[]): Id {
        if (o === "Math" || o === "Key") return this.sh.terms.make(`${o}.${p}(${args.join(", ")})@${p === "=\"random\"" || o === "Key" ? this.epoch : ""}`);
        return this.call(`${o}.[${p}]`, args);
    }

    ret(v: Id): void {
        this.log("return " + v);
    }

    truth(v: Id): boolean {
        if (isConst(v)) return !!value(v);
        const t = this.sh.terms.text[Number(v.slice(1))];
        if (t?.startsWith("!")) return !this.truth(t.slice(1));
        return this.decide(v);
    }

    not(v: Id): Id {
        if (isConst(v)) return constant(!value(v));
        const t = this.sh.terms.text[Number(v.slice(1))];
        if (t?.startsWith("!") && this.sh.boolean.has(t.slice(1))) return t.slice(1);
        const r = this.sh.terms.make("!" + v);
        this.sh.boolean.add(r);
        return r;
    }

    bin(op: string, a: Id, b: Id): Id {
        if (isConst(a) && isConst(b)) {
            const x = value(a), y = value(b);
            switch (op) {
                case "+": return constant(x + y);
                case "-": return constant(x - y);
                case "*": return constant(x * y);
                case "/": return constant(x / y);
                case "%": return constant(x % y);
                case "==": return constant(x == y); // eslint-disable-line eqeqeq
                case "===": return constant(x === y);
                case "<": return constant(x < y);
                case ">": return constant(x > y);
            }
        }
        const nonNull = (v: Id) => v[0] === "#" && this.sh.terms.text[Number(v.slice(1))].startsWith("key ");
        if (op === "==" && (a === "=null" && nonNull(b) || b === "=null" && nonNull(a))) return "=false";
        const r = this.sh.terms.make(`(${a} ${op} ${b})`);
        if (["==", "===", "<", ">"].includes(op)) this.sh.boolean.add(r);
        return r;
    }

    inc(v: Id, d: number): Id {
        return isConst(v) ? constant(Number(value(v)) + d) : this.sh.terms.make(`inc ${v} ${d}`);
    }

    keys(o: Id): Id[] {
        const n = (o.length + Number(o.replace(/\D/g, "") || 0)) % 3;
        return Array.from({length: n}, (_, i) => this.sh.terms.make(`key ${o} ${i}`));
    }
}

const member = (o: Id, p: Id) => `${o}.[${p[0] === "=" && p[1] === "\"" ? constant(propName(value(p))) : p}]`;
const isGlobal = (n: string) => BUILTINS.has(n);

// ------------------------------------------------------------------ bytecode

const PROPS = ["_x", "_y", "_xscale", "_yscale", "_currentframe", "_totalframes", "_alpha", "_visible", "_width", "_height", "_rotation", "_target",
    "_framesloaded", "_name", "_droptarget", "_url", "_highquality", "_focusrect", "_soundbuftime", "_quality", "_xmouse", "_ymouse"];

function runBytecode(m: Machine, code: Ins[], fn: Fn | undefined, outer: Set<string>[], onIf: (i: Ins, v: Id) => boolean, cover: Set<Ins>): void {
    const at = new Map(code.map((c, i) => [c.at, i]));
    const end = code.length ? code[code.length - 1].next : 0;
    const regs: Id[] = [];
    const locals = new Map<string, Id>();
    if (fn) {
        fn.params.forEach((p, i) => p.reg ? regs[p.reg] = "param" + i : locals.set(p.name, "param" + i));
        if (fn.v2) {
            let r = 1;
            for (const [bit, n] of [[1, "this"], [4, "arguments"], [16, "super"], [64, "_root"], [128, "_parent"], [256, "_global"]] as const) if (fn.flags & bit) regs[r++] = n;
        }
    }
    const st: Id[] = [];
    const pop = () => {
        const v = st.pop();
        if (v === undefined) throw new Error("underflow");
        return v;
    };
    const args = () => {
        const n = value(pop());
        return Array.from({length: n}, () => pop());
    };
    const get = (n: string): Id => {
        if (locals.has(n)) return locals.get(n)!;
        if (outer.some(o => o.has(n))) return "outer " + n;
        if (n === "this" || n === "_root" || n === "_parent" || isGlobal(n)) return n;
        return m.read("$." + propName(n));
    };
    const set = (n: string, v: Id) => locals.has(n) ? void locals.set(n, v) : m.write("$." + propName(n), v);
    for (let i = 0; i < code.length;) {
        m.step();
        const c = code[i];
        cover.add(c);
        i++;
        switch (c.op) {
            case "Push": for (const p of c.push!) st.push(p.k === "reg" ? regs[p.n] ?? "=undefined" : constant(p.v)); break;
            case "Pop": pop(); break;
            case "PushDuplicate": st.push(st[st.length - 1]); break;
            case "StoreRegister": regs[c.n!] = st[st.length - 1]; break;
            case "GetVariable": st.push(get(value(pop()))); break;
            case "SetVariable": { const v = pop(); set(value(pop()), v); break; }
            case "DefineLocal": { const v = pop(), n = value(pop()); if (fn) locals.set(n, v); else set(n, v); break; }
            case "GetProperty": { const n = value(pop()); pop(); st.push(m.read("$." + PROPS[n])); break; }
            case "SetProperty": { const v = pop(), n = value(pop()); pop(); m.write("$." + PROPS[n], v); break; }
            case "GetMember": { const p = pop(), o = pop(); st.push(readMember(m, o, p)); break; }
            case "SetMember": { const v = pop(), p = pop(), o = pop(); m.write(member(o, p), v); break; }
            case "CallFunction": { const n = value(pop()), a = args(); st.push(m.call(n, a)); break; }
            case "CallMethod": { const p = pop(), o = pop(), a = args(); st.push(m.method(o, p, a)); break; }
            case "NewObject": { const n = value(pop()), a = args(); st.push(m.sh.terms.make(`new ${get(n)}(${a.join(", ")})`)); break; }
            case "NewMethod": { const p = pop(), o = pop(), a = args(); st.push(m.sh.terms.make(`new ${readMember(m, o, p)}(${a.join(", ")})`)); break; }
            case "InitArray": st.push(m.sh.terms.make(`[${args().join(", ")}]`)); break;
            case "InitObject": {
                const n = value(pop()), l: string[] = [];
                for (let k = 0; k < n; k++) { const v = pop(); l.push(value(pop()) + ": " + v); }
                st.push(m.sh.terms.make(`{${l.join(", ")}}`));
                break;
            }
            case "RandomNumber": st.push(m.sh.terms.make(`random ${pop()}`)); break;
            case "ToInteger": st.push(m.sh.terms.make(`int ${pop()}`)); break;
            case "GetTime": st.push("getTimer"); break;
            case "Increment": st.push(m.inc(pop(), 1)); break;
            case "Decrement": st.push(m.inc(pop(), -1)); break;
            case "Not": st.push(m.not(pop())); break;
            case "Add2": bin("+"); break;
            case "Subtract": bin("-"); break;
            case "Multiply": bin("*"); break;
            case "Divide": bin("/"); break;
            case "Modulo": bin("%"); break;
            case "Equals2": bin("=="); break;
            case "StrictEquals": bin("==="); break;
            case "Less2": bin("<"); break;
            case "Greater": bin(">"); break;
            case "And": { const b = pop(), a = pop(); st.push(bool(m, m.truth(a) ? b : a)); break; }
            case "Or": { const b = pop(), a = pop(); st.push(bool(m, m.truth(a) ? a : b)); break; }
            case "Enumerate2": { const o = pop(); st.push("=undefined", ...m.keys(o).reverse()); break; }
            case "Stop": m.call("stop", []); break;
            case "Play": m.call("play", []); break;
            case "NextFrame": m.call("nextFrame", []); break;
            case "PrevFrame": m.call("prevFrame", []); break;
            case "GotoFrame":
            case "GoToLabel": {
                const play = code[i]?.op === "Play";
                if (play) cover.add(code[i++]);
                m.call(play ? "gotoAndPlay" : "gotoAndStop", [constant(c.op === "GotoFrame" ? c.n! + 1 : c.s)]);
                break;
            }
            case "GotoFrame2": m.call(c.n! & 1 ? "gotoAndPlay" : "gotoAndStop", [pop()]); break;
            case "GetURL": m.call("fscommand", [constant(c.s!.slice(10)), constant(c.s2)]); break;
            case "RemoveSprite": m.call("removeMovieClip", [pop()]); break;
            case "DefineFunction":
            case "DefineFunction2": {
                const v = `fn/${c.fn!.params.length}`;
                if (c.fn!.name) set(c.fn!.name, v); else st.push(v);
                break;
            }
            case "Return": { m.ret(pop()); return; }
            case "Jump": if (c.to === end) i = code.length; else i = at.get(c.to!)!; break;
            case "If": if (onIf(c, pop())) i = c.to === end ? code.length : at.get(c.to!)!; break;
            default: throw new Error("verify: " + c.op);
        }
    }
    m.ret("=undefined");

    function bin(op: string): void {
        const b = pop(), a = pop();
        st.push(m.bin(op, a, b));
    }
}

function readMember(m: Machine, o: Id, p: Id): Id {
    if (o === "flash" || o.startsWith("flash.") || o === "mdm" || o.startsWith("mdm.")) return `${o}.${value(p)}`;
    if (o === "Math" && p === "=\"PI\"") return "Math.PI";
    return m.read(member(o, p));
}

const bool = (m: Machine, v: Id): Id => m.sh.boolean.has(v) ? v : m.not(m.not(v));

// ------------------------------------------------------------------ generated code (ESTree)

type N = any;

class Script {
    private readonly m: Machine;
    private readonly vars: Map<string, Id>[] = [];
    private readonly fn: N;
    private readonly outer: Set<string>[];
    /** Values of `xScope.x` once `var x` was executed, see "late" variables in emit.ts. */
    private readonly late = new Map<string, Id>();

    constructor(m: Machine, fn: N, isFn: boolean, outer: Set<string>[]) {
        this.m = m;
        this.fn = fn;
        this.outer = outer;
        const v = new Map<string, Id>();
        if (isFn) fn.params.forEach((p: N, i: number) => v.set(p.name, "param" + i));
        this.vars.push(v);
    }

    run(): void {
        if (this.block(this.fn.body.body) !== "return") this.m.ret("=undefined");
    }

    private block(l: N[]): string | undefined {
        this.vars.push(new Map());
        try {
            for (const s of l) {
                const r = this.stmt(s);
                if (r) return r;
            }
            return undefined;
        } finally {
            this.vars.pop();
        }
    }

    private scope(n: string): Map<string, Id> | undefined {
        for (let i = this.vars.length - 1; i >= 0; i--) if (this.vars[i].has(n)) return this.vars[i];
        return undefined;
    }

    private letDecl(d: N): void {
        for (const x of d.declarations) {
            const v = x.init ? this.expr(x.init) : "=undefined";
            this.vars[this.vars.length - 1].set(x.id.name, v);
        }
    }

    private stmt(s: N): string | undefined {
        this.m.step();
        switch (s.type) {
            case "BlockStatement": return this.block(s.body);
            case "VariableDeclaration": this.letDecl(s); return;
            case "ExpressionStatement": this.expr(s.expression); return;
            case "IfStatement":
                if (s.test.type === "CallExpression" && s.test.callee.name === "gone") return; // removal guard, not a part of the original
                if (this.m.truth(this.expr(s.test))) return this.stmt(s.consequent);
                return s.alternate ? this.stmt(s.alternate) : undefined;
            case "WhileStatement":
            case "ForStatement": {
                this.vars.push(new Map());
                try {
                    if (s.init) s.init.type === "VariableDeclaration" ? this.letDecl(s.init) : this.expr(s.init);
                    while (!s.test || this.m.truth(this.expr(s.test))) {
                        this.m.step();
                        const r = this.stmt(s.body);
                        if (r === "break") break;
                        if (r === "return") return r;
                        if (s.update) this.expr(s.update);
                    }
                } finally {
                    this.vars.pop();
                }
                return;
            }
            case "ForOfStatement": {
                if (s.right.callee.name !== "keys") throw new Error("for-of without keys()");
                for (const k of this.m.keys(this.expr(s.right.arguments[0]))) {
                    if (s.left.type === "VariableDeclaration") this.vars[this.vars.length - 1].set(s.left.declarations[0].id.name, k);
                    else this.assign(s.left, k);
                    const r = this.stmt(s.body);
                    if (r === "break") break;
                    if (r === "return") return r;
                }
                return;
            }
            case "SwitchStatement": {
                const v = this.expr(s.discriminant);
                let start = -1;
                for (let i = 0; i < s.cases.length && start < 0; i++)
                    if (s.cases[i].test && this.m.truth(this.m.bin("===", v, this.expr(s.cases[i].test)))) start = i;
                if (start < 0) start = s.cases.findIndex((c: N) => !c.test);
                if (start < 0) return;
                for (const c of s.cases.slice(start)) {
                    const r = this.block(c.consequent);
                    if (r === "break") return;
                    if (r) return r;
                }
                return;
            }
            case "BreakStatement": return "break";
            case "ContinueStatement": return "continue";
            case "ReturnStatement": this.m.ret(s.argument ? this.expr(s.argument) : "=undefined"); return "return";
            case "EmptyStatement": return;
        }
        throw new Error("verify: " + s.type);
    }

    private unwrap(e: N): N {
        while (e.type === "ChainExpression" || e.type === "ParenthesizedExpression") e = e.expression;
        if (e.type === "CallExpression" && e.callee.name === "safe") return this.unwrap(e.arguments[0]);
        return e;
    }

    private prop(e: N): Id {
        return e.computed ? this.expr(e.property) : constant(e.property.name);
    }

    private lateName(t: N): string | undefined {
        return t.type === "MemberExpression" && !t.computed && t.object.name === t.property.name + "Scope" ? t.property.name : undefined;
    }

    private assign(t: N, v: Id): void {
        t = this.unwrap(t);
        const late = this.lateName(t);
        if (late) {
            if (this.late.has(late)) this.late.set(late, v);
            else this.m.write("$." + late, v);
            return;
        }
        if (t.type === "Identifier") {
            const s = this.scope(t.name);
            if (!s) throw new Error("Assignment to undeclared " + t.name);
            s.set(t.name, v);
        } else if (t.object.name === "$" && !t.computed) this.m.write("$." + t.property.name, v);
        else throw new Error("assign");
    }

    /** Resolves a target once: object and property first, then the value, like SetMember does. */
    private ref(t: N): {get: () => Id; set: (v: Id) => void} {
        t = this.unwrap(t);
        if (t.type === "Identifier" || this.lateName(t) || t.object.name === "$" && !t.computed && this.unwrap(t.object).name === "$") return {get: () => this.expr(t), set: v => this.assign(t, v)};
        const o = this.expr(t.object), p = this.prop(t);
        return {get: () => readMember(this.m, o, p), set: v => this.m.write(member(o, p), v)};
    }

    expr(e: N): Id {
        const {m} = this;
        e = this.unwrap(e);
        switch (e.type) {
            case "Literal": return constant(e.value);
            case "ThisExpression": return "this";
            case "Identifier": {
                if (e.name === "undefined") return "=undefined";
                const s = this.scope(e.name);
                if (s) return s.get(e.name)!;
                if (this.outer.some(o => o.has(e.name))) return "outer " + e.name;
                if (e.name === "$") return "this";
                if (e.name === "_root" || isGlobal(e.name)) return e.name;
                throw new Error("Unknown identifier " + e.name);
            }
            case "MemberExpression":
                if (this.lateName(e)) return this.late.get(e.property.name) ?? m.read("$." + e.property.name);
                if (e.object.name === "$" && !e.computed) return e.property.name === "_parent" ? "_parent" : m.read("$." + e.property.name);
                return readMember(m, this.expr(e.object), this.prop(e));
            case "AssignmentExpression": {
                if (e.left.type === "Identifier" && e.left.name.endsWith("Scope")) {
                    this.late.set(e.right.properties[0].key.name, this.expr(e.right.properties[0].value));
                    return "=undefined";
                }
                if (e.operator === "=") {
                    const r = this.ref(e.left);
                    const v = this.expr(e.right);
                    r.set(v);
                    return v;
                }
                const r = this.ref(e.left);
                const old = r.get(), v = m.bin(e.operator.slice(0, -1), old, this.expr(e.right));
                r.set(v);
                return v;
            }
            case "UpdateExpression": {
                const r = this.ref(e.argument), old = r.get(), v = m.inc(old, e.operator === "++" ? 1 : -1);
                r.set(v);
                return e.prefix ? v : old;
            }
            case "UnaryExpression":
                if (e.operator === "!") return m.not(this.expr(e.argument));
                if (e.operator === "-") return m.bin("-", "=0", this.expr(e.argument));
                break;
            case "LogicalExpression": {
                const a = this.expr(e.left);
                return m.truth(a) === (e.operator === "&&") ? this.expr(e.right) : a;
            }
            case "BinaryExpression": {
                const a = this.expr(e.left), b = this.expr(e.right);
                if (e.operator === "!=" || e.operator === "!==") return m.not(m.bin(e.operator.replace("!", "="), a, b));
                return m.bin(e.operator, a, b);
            }
            case "ArrayExpression": return m.sh.terms.make(`[${e.elements.map((x: N) => this.expr(x)).join(", ")}]`);
            case "ObjectExpression": return m.sh.terms.make(`{${e.properties.map((p: N) => (p.key.name ?? p.key.value) + ": " + this.expr(p.value)).join(", ")}}`);
            case "FunctionExpression": return `fn/${e.params.length}`;
            case "NewExpression": {
                const c = this.expr(e.callee);
                return m.sh.terms.make(`new ${c}(${e.arguments.map((x: N) => this.expr(x)).join(", ")})`);
            }
            case "CallExpression": {
                const c = this.unwrap(e.callee);
                const args = () => e.arguments.map((x: N) => this.expr(x));
                if (c.type === "Identifier") {
                    const a = args();
                    if (c.name === "eq") return m.bin("==", a[0], a[1]);
                    if (c.name === "random") return m.sh.terms.make(`random ${a[0]}`);
                    if (c.name === "int") return m.sh.terms.make(`int ${a[0]}`);
                    if (c.name === "getTimer") return "getTimer";
                    if (c.name === "fscommand" || c.name === "removeMovieClip") return m.call(c.name, a);
                    throw new Error("Unknown function " + c.name);
                }
                if (c.object.name === "$" && !c.computed) return m.call(c.property.name, args());
                const o = this.expr(c.object), p = this.prop(c);
                return m.method(o, p, args());
            }
        }
        throw new Error("verify: " + e.type);
    }
}

// ------------------------------------------------------------------ driver

export interface Report { runs: number; instructions: number; covered: number; error?: string }

/** Compares one bytecode body with one function node of the generated module. */
export function compare(code: Ins[], fn: Fn | undefined, node: N, outerBytecode: Set<string>[], pure: Set<string>, maxRuns = 20000): Report {
    const cover = new Set<Ins>();
    const edges = new Set<string>();
    let seed = 12345;
    const rnd = () => (seed = seed * 1103515245 + 12345 & 0x7fffffff) / 0x7fffffff;
    let runs = 0, stale = 0;
    const branches = code.filter(c => c.op === "If").length;
    const limit = Math.min(maxRuns, 4 + branches * 60);
    while (runs < limit && stale < 80 + branches * 6 && (runs < 60 || edges.size < branches * 2)) {
        runs++;
        const before = edges.size;
        const sh: Shared = {terms: new Terms(), decisions: new Map(), boolean: new Set(), pure};
        const bias = [0.5, 0.03, 0.1, 0.9, 0.25, 0.01, 0.7][runs % 7];
        const a = new Machine(sh, id => {
            let d = sh.decisions.get(id);
            if (d === undefined) sh.decisions.set(id, d = rnd() < bias);
            return d;
        });
        let haltA = false, haltB = false;
        try {
            runBytecode(a, code, fn, outerBytecode, (i, v) => {
                // prefer the branch that was not visited yet
                let base = v, neg = false;
                for (; ;) {
                    const t = base[0] === "#" ? sh.terms.text[Number(base.slice(1))] : "";
                    if (!t.startsWith("!")) break;
                    base = t.slice(1);
                    neg = !neg;
                }
                if (!isConst(base) && !sh.decisions.has(base)) {
                    const t = edges.has(i.at + "t"), f = edges.has(i.at + "f");
                    if (t !== f && rnd() < 0.7) sh.decisions.set(base, t === neg);
                }
                const r = a.truth(v);
                edges.add(i.at + (r ? "t" : "f"));
                return r;
            }, cover);
        } catch (e) {
            if (!(e instanceof Halt)) throw e;
            haltA = true;
        }
        let error: string | undefined;
        const b = new Machine(sh, id => {
            const d = sh.decisions.get(id);
            if (d === undefined) {
                if (haltA) throw new Halt();
                throw new Unknown("decision on a value the bytecode never tested: " + sh.terms.show(id));
            }
            return d;
        });
        try {
            new Script(b, node, !!fn, outerBytecode).run();
        } catch (e) {
            if (e instanceof Halt) haltB = true;
            else error = String((e as Error).message);
        }
        const n = haltA || haltB ? Math.min(a.trace.length, b.trace.length) : Math.max(a.trace.length, b.trace.length);
        for (let i = 0; i < n; i++) if (a.trace[i] !== b.trace[i]) {
            const show = (s: string | undefined) => (s ?? "<end>").replace(/#\d+/g, x => sh.terms.show(x, 5)).slice(0, 700);
            return {runs, instructions: code.length, covered: cover.size, error: `step ${i}\n      bytecode: ${show(a.trace[i])}\n      script:   ${show(b.trace[i])}${error ? "\n      " + error : ""}`};
        }
        if (error) return {runs, instructions: code.length, covered: cover.size, error};
        stale = edges.size === before ? stale + 1 : 0;
    }
    return {runs, instructions: code.length, covered: cover.size};
}
