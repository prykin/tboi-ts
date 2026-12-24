// Prints the decompiled AST as TypeScript, keeping AVM1 semantics explicit:
//   a <= b            -> !(a > b)          (differs from JS when a side is undefined / NaN)
//   a == b            -> eq(a, b)          when both sides are dynamic (NaN == NaN, clip == clip)
//   a.b.c             -> a?.b?.c           reads on undefined are undefined
//   a.b = c           -> safe(a).b = c     writes to undefined are ignored
//   foo()             -> $.foo?.()         calls of undefined are ignored
//   for (k in o)      -> for (k of keys(o)) newest key first
//   f(a(), b())       -> const arg1 = b(); f(a(), arg1)   arguments are evaluated from last to first
// The names come from the dictionary in tools/names.
import type {FunctionNames, Receiver} from "../names/index.ts";
import {enumOf, enumOfArgument, functionNames, memberOf, ownerOf, rename, SOUND_LIST, SOUNDS} from "../names/index.ts";
import type {Expr, Func, Stmt} from "./ast.ts";
import {eachExpr, eachStmtExpr, isPure, sameExpr} from "./ast.ts";

export interface Env {
    /** Id of the clip that owns the scripts, 0 for the main timeline. */
    timeline: number;
    /** Enumerations used by the module. */
    enums: Set<string>;
    /** Functions defined once on this timeline and never overwritten. */
    ownFunctions: Set<string>;
    rootFunctions: Set<string>;
    /** Functions that may move an ancestor timeline and so remove this clip. */
    leaving: {own: Set<string>; root: Set<string>};
    isRoot: boolean;
    /** Functions without side effects, see convert.ts. */
    pure: Set<string>;
    rootPure: Set<string>;
    /** Runtime names used by the module. */
    imports: Set<string>;
    warnings: string[];
}

export const BUILTINS = new Set(["Math", "Key", "Mouse", "SharedObject", "Sound", "Array", "Object", "flash", "mdm", "ContextMenu"]);
const JS_GLOBALS = new Set(["Math", "Array", "Object"]);
export const CLIP_METHODS = new Set(["gotoAndStop", "gotoAndPlay", "stop", "play", "nextFrame", "prevFrame", "attachMovie", "createEmptyMovieClip", "swapDepths",
    "attachBitmap", "hitTest", "getBytesLoaded", "getBytesTotal", "clear"]);
export const GOTO = new Set(["gotoAndStop", "gotoAndPlay", "nextFrame", "prevFrame", "play"]);
const GLOBAL_FUNCTIONS = new Set(["fscommand", "removeMovieClip"]);
const DISPLAY_PROPS = new Map(["_x", "_y", "_xscale", "_yscale", "_currentframe", "_totalframes", "_alpha", "_visible", "_width", "_height", "_rotation", "_target",
    "_framesloaded", "_name", "_droptarget", "_url", "_highquality", "_focusrect", "_soundbuftime", "_quality", "_xmouse", "_ymouse", "_parent", "_root"].map(p => [p, p]));
const RESERVED = new Set(["break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do", "else", "enum", "export", "extends", "false", "finally", "for",
    "function", "if", "import", "in", "instanceof", "new", "null", "return", "super", "switch", "this", "throw", "true", "try", "typeof", "var", "void", "while", "with", "yield", "let",
    "static", "await", "$", "_root", "eq", "safe", "keys", "either", "both", "random", "int", "getTimer", "gone", "num", ...BUILTINS, ...GLOBAL_FUNCTIONS]);

const P = {assign: 2, or: 4, and: 5, eq: 9, rel: 10, add: 12, mul: 13, unary: 15, postfix: 16, call: 18, atom: 20};
const isIdent = (s: string) => /^[A-Za-z_$][\w$]*$/.test(s);
export const propName = (s: string) => DISPLAY_PROPS.get(s.toLowerCase()) ?? s;

type Out = [text: string, prec: number];

class Scope {
    readonly names: Set<string>;
    readonly regs = new Map<number, string>();
    readonly parent: Scope | undefined;
    /** Names whose `var` does not dominate all uses: looked up through a variable that switches from the clip to a local object. */
    readonly late = new Map<string, string>();
    private readonly dictionary: FunctionNames | undefined;
    /** New names of parameters and variables. */
    private readonly renamed = new Map<string, string>();

    constructor(f: Func, parent: Scope | undefined, dictionary: FunctionNames | undefined, property: (name: string) => string) {
        this.parent = parent;
        this.dictionary = dictionary;
        this.names = new Set();
        const used = new Set<string>();
        f.params.forEach((p, i) => {
            const n = Scope.legal(dictionary?.params?.[i] ?? p.name, used);
            used.add(n);
            if (p.reg) this.regs.set(p.reg, n);
            else this.names.add(p.name);
            this.renamed.set(p.name, n);
            if (dictionary?.values?.[p.name]) this.values.set(n, dictionary.values[p.name]);
        });
        this.used = used;
        // these are read from the clip as long as the variable is not there, so they have the name of the property
        for (const n of lateVars(f.body)) if (!this.names.has(n)) this.late.set(n, Scope.legal(property(n) + "Scope", used));
    }

    readonly used: Set<string>;
    /** Enumerations of parameters and variables, by their new names. */
    readonly values = new Map<string, string>();

    /** New name of a parameter or variable. */
    local(name: string): string {
        let r = this.renamed.get(name);
        if (!r) {
            r = Scope.legal(this.dictionary?.locals?.[name] ?? name, this.used);
            this.used.add(r);
            this.renamed.set(name, r);
            if (this.dictionary?.values?.[name]) this.values.set(r, this.dictionary.values[name]);
        }
        return r;
    }

    static legal(n: string, used: Set<string>): string {
        if (RESERVED.has(n)) n += "_";
        while (used.has(n)) n += "_";
        return n;
    }

    reg(n: number): string {
        let r = this.regs.get(n);
        if (!r) this.regs.set(n, r = this.local("loc" + n));
        return r;
    }
}

export class Emitter {
    private readonly env: Env;
    private scope: Scope | undefined;
    private readonly out: string[] = [];
    private declared = new Map<Stmt, string>();
    private where = "";

    constructor(env: Env) {
        this.env = env;
    }

    /** Prints statements as the body of a frame or button script. */
    script(l: Stmt[], indent: number): string {
        this.out.length = 0;
        this.where = "frame script";
        this.stmts(l, indent);
        return this.out.join("\n");
    }

    private use(n: string): string {
        this.env.imports.add(n);
        return n;
    }

    // ------------------------------------------------------------ statements

    private line(indent: number, s: string): void {
        this.out.push("    ".repeat(indent) + s);
    }

    private stmts(l: Stmt[], d: number): void {
        const block = l.filter(s => s.k === "var").map(s => (s as Extract<Stmt, {k: "var"}>).name).filter(n => !this.scope?.names.has(n) && !this.scope?.late.has(n));
        this.block(l, d);
        for (const n of block) this.scope!.names.delete(n);
    }

    private block(l: Stmt[], d: number): void {
        for (let i = 0; i < l.length; i++) {
            const s = l[i], next = l[i + 1];
            // x = a; while (x < b) { ...; x++; }  ->  for (x = a; x < b; x++)
            if (s.k === "expr" && s.e.k === "assign" && next?.k === "while" && next.c && !next.update) {
                const last = next.body[next.body.length - 1];
                const t = s.e.target;
                if (last?.k === "expr" && (last.e.k === "update" || last.e.k === "assign") && sameExpr(last.e.target, t) && this.mentions(next.c, t) && !hasContinue(next.body)) {
                    this.line(d, `for (${this.declared.get(s) ?? ""}${this.expr(s.e, 0)}; ${this.cond(next.c)}; ${this.statement(last.e)}) {`);
                    this.stmts(next.body.slice(0, -1), d + 1);
                    this.line(d, "}");
                    i++;
                    continue;
                }
            }
            this.stmt(this.reorder(s, d), d);
            if (s.k === "break" || s.k === "continue" || s.k === "return") break; // the compiler leaves dead jumps behind
        }
    }

    // ------------------------------------------------------------ evaluation order

    private temps = 0;

    private hasEffects(e: Expr): boolean {
        let r = false;
        eachExpr(e, x => {
            if (x.k === "assign" || x.k === "update" || x.k === "call" && !this.env.pure.has(x.name)) r = true;
            if (x.k === "method" && !(x.o.k === "var" && (x.o.name === "Math" || x.o.name === "Key")) && !(x.o.k === "special" && x.o.name === "_root" && x.p.k === "const" && this.env.rootPure.has(String(x.p.v)))) r = true;
        });
        return r;
    }

    /** The value does not depend on anything a call could change. */
    private isStable(e: Expr): boolean {
        let r = true;
        eachExpr(e, x => {
            if (x.k === "var" && !(BUILTINS.has(x.name) || this.isVar(x.name)) || x.k === "member" || x.k === "call" || x.k === "method" || x.k === "fn") r = false;
        });
        return r && !this.hasEffects(e);
    }

    /**
     * AVM1 pushes arguments from the last to the first and evaluates the called object after them.
     * Where this is observable the arguments are moved to constants in front of the statement.
     */
    private ordered(e: Expr, pre: Stmt[]): Expr {
        const sub = (x: Expr) => this.ordered(x, pre);
        switch (e.k) {
            case "call": case "op": case "new": return {...e, args: this.orderedArgs(e.args, undefined, pre)};
            case "array": return {...e, items: this.orderedArgs(e.items, undefined, pre)};
            case "method": return {...e, args: this.orderedArgs(e.args, e.o, pre), o: sub(e.o)};
            case "member": return {...e, o: sub(e.o), p: sub(e.p)};
            case "not": case "inc": return {...e, e: sub(e.e)};
            case "bin": return {...e, a: sub(e.a), b: sub(e.b)};
            case "logic": return {...e, a: sub(e.a)}; // the right side is conditional
            case "assign": return {...e, e: sub(e.e)};
            default: return e;
        }
    }

    private orderedArgs(args: Expr[], object: Expr | undefined, pre: Stmt[]): Expr[] {
        const effects = args.map(a => this.hasEffects(a)), stable = args.map(a => this.isStable(a));
        const objectMatters = object !== undefined && !this.isStable(object);
        const out = args.slice();
        for (let j = args.length - 1; j >= 0; j--) {
            out[j] = this.ordered(args[j], pre);
            let hoist = objectMatters && effects[j];
            for (let i = 0; i < j; i++) if (effects[i] && !stable[j] || effects[j] && !stable[i]) hoist = true;
            if (!hoist) continue;
            const name = "arg" + ++this.temps;
            pre.push({k: "temp", name, e: out[j]});
            out[j] = {k: "temp", name};
        }
        return out;
    }

    private reorder(s: Stmt, d: number): Stmt {
        const pre: Stmt[] = [];
        let r = s;
        if ((s.k === "expr" || s.k === "var") && !(s.e.k === "assign" && s.e.e.k === "fn")) r = {...s, e: this.ordered(s.e, pre)};
        else if (s.k === "return" && s.e) r = {...s, e: this.ordered(s.e, pre)};
        else if (s.k === "if") r = {...s, c: this.ordered(s.c, pre)};
        if (!pre.length) return s;
        if (this.declared.has(s)) this.declared.set(r, this.declared.get(s)!);
        for (const p of pre) this.stmt(p, d);
        return r;
    }

    private mentions(e: Expr, t: Expr): boolean {
        let r = false;
        eachExpr(e, x => {
            if (sameExpr(x, t)) r = true;
        });
        return r;
    }

    private stmt(s: Stmt, d: number): void {
        switch (s.k) {
            case "temp":
                this.line(d, `const ${s.name} = ${this.expr(s.e, P.assign)};`);
                break;
            case "var": {
                const late = this.scope!.late.get(s.name);
                if (late) {
                    this.line(d, `${late} = {${this.own(s.name)}: ${this.expr(s.e, P.assign)}};`);
                    break;
                }
                const e = this.expr(s.e, P.assign), known = this.scope!.names.has(s.name);
                this.scope!.names.add(s.name);
                this.line(d, `${known ? "" : "let "}${this.scope!.local(s.name)} = ${e};`);
                break;
            }
            case "expr": {
                const e = s.e;
                if (isPure(e) && e.k !== "fn") return; // left over by the compiler, no effect
                const l = (this.declared.get(s) ?? "") + this.statement(e) + ";";
                // the inferred type would be too narrow for later assignments
                this.line(d, l.replace(/^(let \w+) = (?=undefined;|\[)/, "$1: any = "));
                if (this.leaves(e)) this.line(d, `if (${this.use("gone")}($)) return;`);
                break;
            }
            case "if": {
                this.checkLeave(s.c);
                if (!s.a.length && !s.b?.length && isPure(s.c)) return;
                let head = "if";
                let x: Extract<Stmt, {k: "if"}> = s;
                for (; ;) {
                    this.line(d, `${head} (${this.cond(x.c)}) {`);
                    this.stmts(x.a, d + 1);
                    if (!x.b?.length) break;
                    if (x.b.length === 1 && x.b[0].k === "if" && this.inOrder(x.b[0].c)) {
                        x = x.b[0];
                        this.checkLeave(x.c);
                        head = "} else if";
                        continue;
                    }
                    this.line(d, "} else {");
                    this.stmts(x.b, d + 1);
                    break;
                }
                this.line(d, "}");
                break;
            }
            case "while":
                if (s.c) this.checkLeave(s.c);
                if (s.c && !this.inOrder(s.c)) this.env.warnings.push(`${this.where}: evaluation order in a loop condition: ${this.cond(s.c)}`);
                if (s.update) this.line(d, `for (; ${s.c ? this.cond(s.c) : ""}; ${s.update.map(u => this.statement((u as any).e)).join(", ")}) {`);
                else this.line(d, `while (${s.c ? this.cond(s.c) : "true"}) {`);
                this.stmts(s.body, d + 1);
                this.line(d, "}");
                break;
            case "forin":
                this.line(d, `for (${this.declared.get(s) ?? ""}${this.expr(s.v, 0)} of ${this.use("keys")}(${this.expr(s.o, 0)})) {`);
                this.stmts(s.body, d + 1);
                this.line(d, "}");
                break;
            case "switch":
                this.line(d, `switch (${this.expr(s.e, 0)}) {`);
                for (const c of s.cases) {
                    for (const t of c.tests) this.line(d + 1, `case ${this.expr(this.named(t, s.e), 0)}:`);
                    if (c.isDefault) this.line(d + 1, "default:");
                    this.stmts(c.body, d + 2);
                }
                this.line(d, "}");
                break;
            case "break": this.line(d, "break;"); break;
            case "continue": this.line(d, "continue;"); break;
            case "return": this.line(d, s.e ? `return ${this.expr(s.e, 0)};` : "return;"); break;
        }
    }

    // ------------------------------------------------------------ clip removal

    private leaves(e: Expr): boolean {
        if (this.env.isRoot) return false;
        let r = false;
        eachExpr(e, x => {
            if (leavesDirectly(x, this.env)) r = true;
        });
        return r;
    }

    private inOrder(e: Expr): boolean {
        const pre: Stmt[] = [], n = this.temps;
        this.ordered(e, pre);
        this.temps = n;
        return !pre.length;
    }

    private checkLeave(e: Expr): void {
        if (this.leaves(e)) this.env.warnings.push(`${this.where}: a condition may remove the clip: ${this.expr(e, 0)}`);
    }

    // ------------------------------------------------------------ functions

    private func(f: Func, name: string, d: number): string {
        const outerScope = this.scope, outerOut = this.out.slice(), outerWhere = this.where, outerTemps = this.temps;
        this.temps = 0;
        const dictionary = functionNames(this.env.timeline, name);
        const scope = this.scope = new Scope(f, outerScope, dictionary, n => this.own(n));
        if (name) this.where = name;
        const params = f.params.map(p => p.reg ? scope.regs.get(p.reg)! : scope.local(p.name));
        const paramRegs = new Set(f.params.map(p => p.reg));
        // registers that are not parameters are local variables
        const regs = new Set<number>();
        eachStmtExpr(f.body, e => {
            if (e.k === "reg" && !paramRegs.has(e.n)) regs.add(e.n);
        });
        const top: string[] = [];
        for (const n of [...regs].sort((a, b) => a - b)) {
            const at = declarationPoint(f.body, n);
            if (at) this.declared.set(at, "let ");
            else top.push(scope.reg(n));
        }
        this.out.length = 0;
        if (top.length) this.line(d + 1, `let ${top.join(", ")};`);
        for (const l of scope.late.values()) this.line(d + 1, `let ${l}: any = $;`);
        this.stmts(f.body, d + 1);
        const body = this.out.join("\n");
        this.out.length = 0;
        this.out.push(...outerOut);
        this.scope = outerScope;
        this.where = outerWhere;
        this.temps = outerTemps;
        const id = name && isIdent(name) && !RESERVED.has(name) ? " " + this.own(name) : " ";
        return `function${id}(${params.join(", ")}) {${body ? "\n" + body + "\n" + "    ".repeat(d) : ""}}`;
    }

    // ------------------------------------------------------------ expressions

    private expr(e: Expr, min: number): string {
        const [s, p] = this.print(e);
        return p < min ? `(${s})` : s;
    }

    /** Expression in a boolean context. */
    private cond(e: Expr, min = 0): string {
        const [s, p] = this.printCond(e);
        return p < min ? `(${s})` : s;
    }

    private printCond(e: Expr): Out {
        if (e.k === "not" && e.e.k === "not") return this.printCond(e.e.e);
        if (e.k === "logic" || e.k === "bin" && (e.op === "and" || e.op === "or")) {
            const and = e.op === "&&" || e.op === "and";
            // the old operators evaluate the right side in any case, that matters only if it does something
            if (e.k === "bin" && !isPure(e.b)) return [`${this.use(and ? "both" : "either")}(${this.cond(e.a, P.assign)}, ${this.cond(e.b, P.assign)})`, P.call];
            const p = and ? P.and : P.or;
            return [`${this.cond(e.a, p)} ${and ? "&&" : "||"} ${this.cond(e.b, p + 1)}`, p];
        }
        return this.print(e);
    }

    private isBoolean(e: Expr): boolean {
        return e.k === "not" || e.k === "bin" && ["==", "===", "<", ">"].includes(e.op) || e.k === "const" && typeof e.v === "boolean"
            || (e.k === "logic" || e.k === "bin" && (e.op === "and" || e.op === "or")) && this.isBoolean(e.a) && this.isBoolean(e.b);
    }

    private isVar(name: string): boolean {
        for (let s = this.scope; s; s = s.parent) if (s.names.has(name)) return true;
        return false;
    }

    /** True when the value can not be undefined, so that no guard is needed. */
    private definite(e: Expr): boolean {
        if (e.k === "special") return e.name !== "_parent";
        if (e.k === "var") return BUILTINS.has(e.name) && !this.isVar(e.name);
        if (e.k === "member") {
            let b: Expr = e;
            while (b.k === "member") b = b.o;
            return b.k === "var" && (b.name === "flash" || b.name === "mdm");
        }
        return e.k === "new" || e.k === "array" || e.k === "object" || e.k === "fn";
    }

    private neverNaN(e: Expr): boolean {
        if (e.k === "const" || e.k === "not" || e.k === "op") return true;
        if (e.k === "bin") return this.isBoolean(e);
        const name = e.k === "var" ? e.name : e.k === "member" && e.p.k === "const" ? e.p.v : "";
        return name === "_currentframe" || name === "_totalframes";
    }

    // ------------------------------------------------------------ names

    /** New name of a property of the clip that owns the scripts. */
    private own(name: string): string {
        return rename(ownerOf(this.env.timeline), propName(name));
    }

    /** Whose properties `o` has, see tools/names. */
    private receiver(o: Expr): Receiver {
        if (o.k === "special") return o.name === "_root" ? "root" : o.name === "this" ? ownerOf(this.env.timeline) : o.name === "arguments" ? "fixed" : "other";
        if (o.k === "var") {
            if (this.isVar(o.name) || this.scope?.late.has(o.name)) return "other";
            if (BUILTINS.has(o.name)) return "fixed";
            return this.env.isRoot ? this.held(o.name) : "other";
        }
        if (o.k === "member" && this.isSoundList(o.o)) return "sound";
        if (o.k !== "member" || o.p.k !== "const") return "other";
        const r = this.receiver(o.o);
        if (r === "fixed" || o.p.v === "data") return "fixed";
        return r === "root" ? this.held(String(o.p.v)) : "other";
    }

    /** What is in a variable of the main timeline. */
    private held(name: string): Receiver {
        return name === "a" ? "game" : SOUNDS.has(rename("root", name)) ? "sound" : "other";
    }

    private isSoundList(o: Expr): boolean {
        if (o.k === "var") return this.env.isRoot && !this.isVar(o.name) && rename("root", o.name) === SOUND_LIST;
        return o.k === "member" && o.p.k === "const" && this.receiver(o.o) === "root" && rename("root", String(o.p.v)) === SOUND_LIST;
    }

    /** The numbers in a list whose elements belong to an enumeration. */
    private elements(list: Expr, values: Expr[]): Expr[] {
        const type = list.k === "member" && list.p.k === "const" ? enumOf(this.receiver(list.o), `${list.p.v}[n]`) : undefined;
        return type ? values.map(x => this.named(x, type)) : values;
    }

    /** Enumeration that the value of `e` belongs to. */
    private enumeration(e: Expr): string | undefined {
        if (e.k === "member" && e.p.k === "const" && typeof e.p.v === "string") return enumOf(this.receiver(e.o), e.p.v);
        if (e.k === "reg" || e.k === "var" && this.isVar(e.name)) {
            const n = this.expr(e, 0);
            for (let s = this.scope; s; s = s.parent) if (s.values.has(n)) return s.values.get(n);
            return undefined;
        }
        return e.k === "var" ? enumOf(ownerOf(this.env.timeline), e.name) : undefined;
    }

    /** A number that is used together with `other`, as a member of its enumeration. */
    private named(e: Expr, other: Expr | string | undefined): Expr {
        if (e.k !== "const" || typeof e.v !== "number") return e;
        const type = typeof other === "string" || !other ? other : this.enumeration(other), name = type && memberOf(type, e.v);
        if (!name) return e;
        this.env.enums.add(type);
        return {k: "temp", name: `${type}.${name}`};
    }

    private access(o: Expr, p: Expr, optional: boolean): string {
        const obj = this.expr(o, P.call);
        const q = optional ? "?." : "";
        if (p.k === "const" && typeof p.v === "string") {
            const n = rename(this.receiver(o), propName(p.v));
            return isIdent(n) ? `${obj}${optional ? "?." : "."}${n}` : `${obj}${q}[${JSON.stringify(n)}]`;
        }
        return `${obj}${q}[${this.index(o, p)}]`;
    }

    /** The number in `ups[54]` is an item if the indices of `ups` are items. */
    private index(o: Expr, p: Expr): string {
        const list = o.k === "member" && o.p.k === "const" ? `${o.p.v}[]` : o.k === "var" && !this.isVar(o.name) ? `${o.name}[]` : "";
        const owner = o.k === "member" ? this.receiver(o.o) : ownerOf(this.env.timeline);
        return this.expr(list ? this.named(p, enumOf(owner, list)) : p, 0);
    }

    private target(t: Expr): string {
        if (t.k !== "member") return this.expr(t, P.call);
        if (this.definite(t.o)) return this.access(t.o, t.p, false);
        const fake = `${this.use("safe")}(${this.expr(t.o, 0)})`;
        if (t.p.k === "const" && typeof t.p.v === "string") {
            const n = rename(this.receiver(t.o), propName(t.p.v));
            return isIdent(n) ? `${fake}.${n}` : `${fake}[${JSON.stringify(n)}]`;
        }
        return `${fake}[${this.index(t.o, t.p)}]`;
    }

    private statement(e: Expr): string {
        if (e.k === "assign") return this.assign(e);
        if (e.k === "update") return this.target(e.target) + (e.d > 0 ? "++" : "--");
        return this.expr(e, 0);
    }

    private assign(e: Extract<Expr, {k: "assign"}>): string {
        const t = this.target(e.target), v = e.e;
        if (v.k === "fn") {
            const target = e.target.k === "member" && e.target.p.k === "const" ? String(e.target.p.v) : e.target.k === "var" ? e.target.name : "", name = v.f.name || target;
            return `${comment(functionNames(this.env.timeline, name)?.about, this.depth())}${t} = ${this.func(v.f, name, this.depth())}`;
        }
        if (v.k === "bin" && ["+", "-", "*", "/", "%"].includes(v.op) && sameExpr(v.a, e.target) && isPure(e.target))
            return `${t} ${v.op}= ${this.expr(v.b, P.assign)}`;
        if (v.k === "array") return `${t} = ${this.expr({...v, items: this.elements(e.target, v.items)}, P.assign)}`;
        return `${t} = ${this.expr(this.named(v, e.target), P.assign)}`;
    }

    private depth(): number {
        let n = 0;
        for (let s = this.scope; s; s = s.parent) n++;
        return this.baseDepth + n;
    }

    baseDepth = 2;

    private args(a: Expr[], owner: Receiver = "fixed", name = ""): string {
        return a.map((x, i) => this.expr(this.named(x, enumOfArgument(owner, name, i)), P.assign)).join(", ");
    }

    private print(e: Expr): Out {
        switch (e.k) {
            case "const": {
                if (typeof e.v === "string") return [JSON.stringify(e.v), P.atom];
                if (typeof e.v === "number" && (e.v < 0 || Object.is(e.v, -0))) return ["-" + -e.v, P.unary];
                return [String(e.v), P.atom];
            }
            case "temp": return [e.name, P.atom];
            case "special":
                if (e.name === "_root") return [this.use("_root"), P.atom];
                if (e.name === "_parent") return ["$._parent", P.call];
                if (e.name === "this") return [this.scope ? "this" : "$", P.atom];
                return ["arguments", P.atom];
            case "reg": return [this.scope!.reg(e.n), P.atom];
            case "var":
                for (let s = this.scope; s; s = s.parent) if (s.names.has(e.name)) return [s.local(e.name), P.atom];
                if (this.scope?.late.has(e.name)) return [`${this.scope.late.get(e.name)}.${this.own(e.name)}`, P.call];
                if (BUILTINS.has(e.name)) return [JS_GLOBALS.has(e.name) ? e.name : this.use(e.name), P.atom];
                return [`$.${this.own(e.name)}`, P.call];
            case "member": return [this.access(e.o, e.p, !this.definite(e.o)), P.call];
            case "store": throw new Error("Unconsumed register store");
            case "enum": throw new Error("Unconsumed enumeration");
            case "op": return [`${this.use(e.name)}(${this.args(e.args)})`, P.call];
            case "call": {
                const a = this.args(e.args, ownerOf(this.env.timeline), e.name);
                if (GLOBAL_FUNCTIONS.has(e.name)) return [`${this.use(e.name)}(${a})`, P.call];
                const known = this.env.ownFunctions.has(e.name) || CLIP_METHODS.has(e.name);
                return [`$.${this.own(e.name)}${known ? "" : "?."}(${a})`, P.call];
            }
            case "method": {
                const adds = e.p.k === "const" && (e.p.v === "push" || e.p.v === "unshift");
                const a = this.args(adds ? this.elements(e.o, e.args) : e.args, this.receiver(e.o), e.p.k === "const" ? String(e.p.v) : "");
                if (e.p.k !== "const" || typeof e.p.v !== "string") return [`${this.access(e.o, e.p, !this.definite(e.o))}?.(${a})`, P.call];
                const n = e.p.v;
                const builtin = e.o.k === "var" && BUILTINS.has(e.o.name) || this.definite(e.o) && e.o.k === "member";
                const known = builtin || e.o.k === "special" && e.o.name === "_root" && (this.env.rootFunctions.has(n) || CLIP_METHODS.has(n));
                return [`${this.access(e.o, e.p, !this.definite(e.o))}${known ? "" : "?."}(${a})`, P.call];
            }
            case "new": return [`new ${this.expr(e.e, P.call)}(${this.args(e.args)})`, P.call];
            case "array": return [`[${this.args(e.items)}]`, P.atom];
            case "object": return [`{${e.props.map(([k, v]) => `${isIdent(k) ? rename("other", propName(k)) : JSON.stringify(k)}: ${this.expr(v, P.assign)}`).join(", ")}}`, P.atom];
            case "fn": return [this.func(e.f, e.f.name, this.depth()), P.assign];
            case "assign": return [this.assign(e), P.assign];
            case "update": return e.prefix
                ? [(e.d > 0 ? "++" : "--") + this.target(e.target), P.unary]
                : [this.target(e.target) + (e.d > 0 ? "++" : "--"), P.postfix];
            case "inc": return [`${this.use("num")}(${this.expr(e.e, 0)}) ${e.d > 0 ? "+" : "-"} 1`, P.add];
            case "logic": {
                const p = e.op === "&&" ? P.and : P.or;
                return [`${this.expr(e.a, p)} ${e.op} ${this.expr(e.b, p + 1)}`, p];
            }
            case "not": {
                const x = e.e;
                if (x.k === "bin" && x.op === "==") return this.needsEq(x) ? [`!${this.eq(x)}`, P.unary] : [this.binary("!=", x, P.eq), P.eq];
                if (x.k === "bin" && x.op === "===") return [this.binary("!==", x, P.eq), P.eq];
                return ["!" + this.cond(x, P.unary), P.unary];
            }
            case "bin":
                switch (e.op) {
                    case "+": return [this.binary("+", e, P.add), P.add];
                    case "-":
                        if (e.a.k === "const" && e.a.v === 0 && Object.is(e.a.v, 0)) {
                            const s = this.expr(e.b, P.unary);
                            return [s.startsWith("-") ? `-(${s})` : "-" + s, P.unary];
                        }
                        return [this.binary("-", e, P.add), P.add];
                    case "*": case "/": case "%": return [this.binary(e.op, e, P.mul), P.mul];
                    case "<": case ">": return [this.binary(e.op, e, P.rel), P.rel];
                    case "===": return [this.binary("===", e, P.eq), P.eq];
                    case "==": return this.needsEq(e) ? [this.eq(e), P.call] : [this.binary("==", e, P.eq), P.eq];
                    default:
                        return this.isBoolean(e.a) && this.isBoolean(e.b) ? this.printCond(e) : [`!!(${this.cond(e)})`, P.unary];
                }
        }
    }

    private needsEq(e: Extract<Expr, {k: "bin"}>): boolean {
        return !this.neverNaN(e.a) && !this.neverNaN(e.b);
    }

    private eq(e: Extract<Expr, {k: "bin"}>): string {
        return `${this.use("eq")}(${this.expr(this.named(e.a, e.b), P.assign)}, ${this.expr(this.named(e.b, e.a), P.assign)})`;
    }

    private binary(op: string, e: Extract<Expr, {k: "bin"}>, p: number): string {
        // `!x == 2`: slips of the original author, the types do not overlap
        if (p === P.eq && e.a.k === "not" && e.b.k === "const" && typeof e.b.v === "number") return `(${this.expr(e.a, 0)} as any) ${op} ${this.expr(e.b, p + 1)}`;
        const [a, b] = p === P.eq ? [this.named(e.a, e.b), this.named(e.b, e.a)] : [e.a, e.b];
        return `${this.expr(a, p)} ${op} ${this.expr(b, p + 1)}`;
    }
}

/** A comment in front of something printed at this depth. */
export function comment(text: string | undefined, depth: number): string {
    if (!text) return "";
    const pad = "    ".repeat(depth), lines = [""];
    for (const word of text.split(/\s+/)) {
        const last = lines[lines.length - 1];
        if (last && pad.length + 3 + last.length + word.length > 136) lines.push(word);
        else lines[lines.length - 1] = last ? last + " " + word : word;
    }
    return (lines.length === 1 ? [`/** ${lines[0]} */`] : ["/**", ...lines.map(l => " * " + l), " */"]).join("\n" + pad) + "\n" + pad;
}

/** `_root.gotoAndStop()`, `_parent.nextFrame()` and calls of functions that do this. */
export function leavesDirectly(x: Expr, env: Pick<Env, "leaving">): boolean {
    if (x.k === "call") return env.leaving.own.has(x.name);
    if (x.k !== "method" || x.p.k !== "const") return false;
    const n = String(x.p.v);
    let o = x.o;
    const isParent = (e: Expr): boolean => e.k === "special" && e.name === "_parent" || e.k === "var" && e.name === "_parent"
        || e.k === "member" && e.p.k === "const" && e.p.v === "_parent" && (isParent(e.o) || e.o.k === "special");
    if (o.k === "special" && o.name === "_root") return GOTO.has(n) || env.leaving.root.has(n);
    return isParent(o) && GOTO.has(n);
}

function hasContinue(l: Stmt[]): boolean {
    return l.some(s => s.k === "continue" || s.k === "if" && (hasContinue(s.a) || !!s.b && hasContinue(s.b)) || s.k === "switch" && s.cases.some(c => hasContinue(c.body)));
}

function usesReg(l: Stmt[], n: number): boolean {
    let r = false;
    eachStmtExpr(l, e => {
        if (e.k === "reg" && e.n === n) r = true;
    });
    return r;
}

/** Finds the assignment that can carry the `let` of register n: the first use, dominating all others. */
function declarationPoint(l: Stmt[], n: number): Stmt | undefined {
    const users = l.filter(s => usesReg([s], n));
    if (!users.length) return undefined;
    const s = users[0];
    if (s.k === "expr" && s.e.k === "assign" && s.e.target.k === "reg" && s.e.target.n === n && !usesReg([{k: "expr", e: s.e.e}], n)) return s;
    if (users.length > 1) return undefined;
    const only = (blocks: Stmt[][], heads: (Expr | null | undefined)[]): Stmt | undefined => {
        if (heads.some(h => h && usesReg([{k: "expr", e: h}], n))) return undefined;
        const b = blocks.filter(x => usesReg(x, n));
        return b.length === 1 ? declarationPoint(b[0], n) : undefined;
    };
    switch (s.k) {
        case "if": return only([s.a, s.b ?? []], [s.c]);
        case "while": return s.update && usesReg(s.update, n) ? undefined : only([s.body], [s.c]);
        case "forin":
            if (s.v.k === "reg" && s.v.n === n) return usesReg([{k: "expr", e: s.o}], n) ? undefined : s;
            return only([s.body], [s.v, s.o]);
        case "switch": return only(s.cases.map(c => c.body), [s.e, ...s.cases.flatMap(c => c.tests)]);
    }
    return undefined;
}

/** Function-level names declared by a `var` inside a block and used after the end of that block. */
function lateVars(l: Stmt[]): Set<string> {
    const late = new Set<string>(), ended = new Set<string>();
    const refs = (e: Expr | null | undefined) => {
        if (e) eachExpr(e, x => {
            if (x.k === "var" && ended.has(x.name)) late.add(x.name);
        });
    };
    const walk = (b: Stmt[]) => {
        const own: string[] = [];
        for (const s of b) {
            switch (s.k) {
                case "expr": case "temp": refs(s.e); break;
                case "var": refs(s.e); own.push(s.name); break;
                case "return": refs(s.e); break;
                case "if": refs(s.c); walk(s.a); if (s.b) walk(s.b); break;
                case "while": refs(s.c); walk(s.body); if (s.update) walk(s.update); break;
                case "forin": refs(s.o); refs(s.v); walk(s.body); break;
                case "switch": refs(s.e); s.cases.forEach(c => { c.tests.forEach(refs); walk(c.body); }); break;
            }
        }
        own.forEach(n => ended.add(n));
    };
    walk(l);
    return late;
}
