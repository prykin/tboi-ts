// Structured decompiler for the code Flash's ActionScript 2 compiler emits.
//
// The compiler produces a small set of regular control flow shapes, which are recognised by jump targets.
// Anything unexpected throws instead of guessing; the result is checked independently by verify.ts.
import type {Case, Expr, Func, Stmt} from "./ast.ts";
import {eachStmtExpr, isPure, sameExpr} from "./ast.ts";
import type {Fn, Ins} from "./disasm.ts";

const PROPS = ["_x", "_y", "_xscale", "_yscale", "_currentframe", "_totalframes", "_alpha", "_visible", "_width", "_height", "_rotation", "_target",
    "_framesloaded", "_name", "_droptarget", "_url", "_highquality", "_focusrect", "_soundbuftime", "_quality", "_xmouse", "_ymouse"];

const undef: Expr = {k: "const", v: undefined};
const str = (v: string): Expr => ({k: "const", v});
const self = (name: string, args: Expr[]): Expr => ({k: "call", name, args});

interface Ctx { brk?: number; cont?: number; outer?: Ctx }

class ForUpdate extends Error {
    readonly to: number;

    constructor(to: number) {
        super("for update at " + to);
        this.to = to;
    }
}

export function decompile(code: Ins[]): Stmt[] {
    return new Body(code, undefined).run();
}

function decompileFn(fn: Fn): Func {
    const b = new Body(fn.body, fn);
    return {name: fn.name, params: fn.params, body: b.run()};
}

class Body {
    readonly code: Ins[];
    readonly fn: Fn | undefined;
    private readonly index = new Map<number, number>();
    private readonly loops = new Map<number, number>();
    private readonly special = new Map<number, Expr>();
    private readonly end: number;

    constructor(code: Ins[], fn: Fn | undefined) {
        this.code = code;
        this.fn = fn;
        code.forEach((c, i) => this.index.set(c.at, i));
        this.end = code.length ? code[code.length - 1].next : 0;
        this.index.set(this.end, code.length);
        code.forEach((c, i) => {
            if (c.to === undefined || c.to > c.at || this.cleanupAt(this.at(c.to)) && c.op === "If") return;
            this.loops.set(c.to, Math.max(i, this.loops.get(c.to) ?? 0));
        });
        if (fn?.v2) {
            let r = 1;
            for (const [bit, name] of [[1, "this"], [4, "arguments"], [16, "super"], [64, "_root"], [128, "_parent"], [256, "_global"]] as const) {
                if (!(fn.flags & bit)) continue;
                if (name === "super" || name === "_global") throw new Error("Unsupported preload " + name);
                this.special.set(r++, {k: "special", name});
            }
        }
    }

    run(): Stmt[] {
        return this.block(0, this.code.length, {});
    }

    private at(offset: number): number {
        const i = this.index.get(offset);
        if (i === undefined) throw new Error("Jump into the middle of an instruction: " + offset);
        return i;
    }

    private offset(i: number): number {
        return i < this.code.length ? this.code[i].at : this.end;
    }

    /** `Push null; Equals2; Not; If self` pops the rest of a for-in enumeration. */
    private cleanupAt(i: number): boolean {
        const c = this.code;
        return c[i]?.op === "Push" && c[i].push!.length === 1 && c[i].push![0].k === "const" && (c[i].push![0] as any).v === null
            && c[i + 1]?.op === "Equals2" && c[i + 2]?.op === "Not" && c[i + 3]?.op === "If" && c[i + 3].to === c[i].at;
    }

    private reg(n: number): Expr {
        return this.special.get(n) ?? {k: "reg", n};
    }

    private block(from: number, to: number, ctx: Ctx): Stmt[] {
        const r = this.parse(from, to, ctx, false);
        if (r.stack.length) throw new Error(`Stack is not empty at the end of block ${this.offset(from)}..${this.offset(to)}: ${JSON.stringify(r.stack)}`);
        return r.out;
    }

    private expression(from: number, to: number): Expr {
        const r = this.parse(from, to, {}, false);
        if (r.out.length || r.stack.length !== 1) throw new Error(`Expected an expression at ${this.offset(from)}..${this.offset(to)}`);
        return r.stack[0];
    }

    /**
     * Decodes [from, to). With `untilIf` the walk stops at the first conditional jump that is not a part
     * of `&&` / `||` and leaves its condition on the stack.
     */
    private parse(from: number, to: number, ctx: Ctx, untilIf: boolean, activeLoop = -1): {out: Stmt[]; stack: Expr[]; i: number} {
        const {code} = this;
        const out: Stmt[] = [];
        const stack: Expr[] = [];
        let i = from;
        let skipPush = 0; // leading items of the current Push that were already consumed

        const pop = (): Expr => {
            const e = stack.pop();
            if (!e) throw new Error("Stack underflow at " + code[i]?.at);
            return e;
        };
        const popArgs = (): Expr[] => {
            const n = pop();
            if (n.k !== "const" || typeof n.v !== "number") throw new Error("Dynamic argument count");
            const a: Expr[] = [];
            for (let k = 0; k < n.v; k++) a.push(pop());
            return a;
        };
        const emit = (s: Stmt) => {
            if (stack.length) throw new Error(`Statement with ${stack.length} pending values at ${code[i]?.at}: ${JSON.stringify(s).slice(0, 300)}`);
            out.push(s);
        };
        /** Finishes a Set*: keeps it as a value when the register copy is read right away. */
        const assigned = (target: Expr, value: Expr) => {
            // x = x + 1 -> x++ (old value left on the stack makes it a postfix expression)
            if (value.k === "inc" && sameExpr(value.e, target)) {
                if (stack.length && sameExpr(stack[stack.length - 1], target)) {
                    stack[stack.length - 1] = {k: "update", target, d: value.d, prefix: false};
                    return;
                }
                emit({k: "expr", e: {k: "update", target, d: value.d, prefix: false}});
                return;
            }
            if (value.k === "store") {
                const next = code[i + 1];
                const first = next?.op === "Push" ? next.push![0] : undefined;
                if (first?.k === "reg" && first.n === value.n && !this.special.has(value.n)) {
                    const inner = value.e;
                    stack.push(inner.k === "inc" && sameExpr(inner.e, target)
                        ? {k: "update", target, d: inner.d, prefix: true}
                        : {k: "assign", target, e: value.n === 0 ? inner : {k: "assign", target: {k: "reg", n: value.n}, e: inner}});
                    skipPush = 1;
                    return;
                }
                if (value.n === 0) throw new Error("Register 0 is stored but not consumed at " + code[i].at);
                value = {k: "assign", target: {k: "reg", n: value.n}, e: value.e};
            }
            emit({k: "expr", e: {k: "assign", target, e: value}});
        };
        const bin = (op: any) => {
            const b = pop(), a = pop();
            stack.push({k: "bin", op, a, b});
        };

        while (i < to) {
            const c = code[i];
            const last = this.loops.get(c.at);
            if (last !== undefined && i !== activeLoop && last < to) {
                i = this.loop(i, last, ctx, stack, emit);
                continue;
            }
            if (this.cleanupAt(i)) { // only in front of `return`
                i += 4;
                continue;
            }
            switch (c.op) {
                case "Push":
                    for (const p of c.push!.slice(skipPush)) stack.push(p.k === "reg" ? this.reg(p.n) : p);
                    skipPush = 0;
                    break;
                case "Pop": {
                    const e = pop();
                    if (e.k === "store") emit({k: "expr", e: this.storeStmt(e)});
                    else if (stack.length && e.k !== "update") throw new Error("Pop with pending values at " + c.at);
                    else emit({k: "expr", e});
                    break;
                }
                case "PushDuplicate": {
                    const and = code[i + 1].op === "Not";
                    const j = and ? i + 2 : i + 1;
                    if (code[j].op !== "If" || code[j + 1].op !== "Pop") throw new Error("Unexpected PushDuplicate at " + c.at);
                    const t = this.at(code[j].to!);
                    stack.push({k: "logic", op: and ? "&&" : "||", a: pop(), b: this.expression(j + 2, t)});
                    i = t;
                    continue;
                }
                case "GetVariable": {
                    const n = pop();
                    if (n.k !== "const" || typeof n.v !== "string") throw new Error("Dynamic variable name at " + c.at);
                    stack.push(n.v === "this" ? {k: "special", name: "this"} : n.v === "_root" ? {k: "special", name: "_root"} : {k: "var", name: n.v});
                    break;
                }
                case "SetVariable": {
                    const v = pop(), n = pop();
                    if (n.k !== "const" || typeof n.v !== "string") throw new Error("Dynamic variable name at " + c.at);
                    assigned({k: "var", name: n.v}, v);
                    break;
                }
                case "DefineLocal": {
                    const v = pop(), n = pop();
                    if (n.k !== "const" || typeof n.v !== "string") throw new Error("Dynamic variable name at " + c.at);
                    if (!this.fn) assigned({k: "var", name: n.v}, v);
                    else if (v.k === "store") throw new Error("Chained local declaration at " + c.at);
                    else emit({k: "var", name: n.v, e: v});
                    break;
                }
                case "GetMember": {
                    const p = pop(), o = pop();
                    stack.push({k: "member", o, p});
                    break;
                }
                case "SetMember": {
                    const v = pop(), p = pop(), o = pop();
                    assigned({k: "member", o, p}, v);
                    break;
                }
                case "GetProperty": {
                    const n = pop(), o = pop();
                    if (n.k !== "const" || o.k !== "const" || o.v !== "") throw new Error("GetProperty with a target at " + c.at);
                    stack.push({k: "var", name: PROPS[Number(n.v)]});
                    break;
                }
                case "SetProperty": {
                    const v = pop(), n = pop(), o = pop();
                    if (n.k !== "const" || o.k !== "const" || o.v !== "") throw new Error("SetProperty with a target at " + c.at);
                    assigned({k: "var", name: PROPS[Number(n.v)]}, v);
                    break;
                }
                case "StoreRegister":
                    if (this.special.has(c.n!)) throw new Error("Preloaded register is overwritten at " + c.at);
                    stack.push({k: "store", n: c.n!, e: pop()});
                    if (stack[stack.length - 1].k === "store") {
                        // n = n + 1 on a register
                        const s = stack[stack.length - 1] as Extract<Expr, {k: "store"}>;
                        const t: Expr = {k: "reg", n: s.n};
                        if (s.e.k === "inc" && sameExpr(s.e.e, t) && code[i + 1]?.op === "Pop") {
                            stack.pop();
                            if (stack.length && sameExpr(stack[stack.length - 1], t)) stack[stack.length - 1] = {k: "update", target: t, d: s.e.d, prefix: false};
                            else emit({k: "expr", e: {k: "update", target: t, d: s.e.d, prefix: false}});
                            i += 2;
                            continue;
                        }
                    }
                    break;
                case "CallFunction": {
                    const n = pop(), args = popArgs();
                    if (n.k !== "const" || typeof n.v !== "string") throw new Error("Dynamic function name at " + c.at);
                    stack.push({k: "call", name: n.v, args});
                    break;
                }
                case "CallMethod": {
                    const p = pop(), o = pop(), args = popArgs();
                    stack.push({k: "method", o, p, args});
                    break;
                }
                case "NewObject": {
                    const n = pop(), args = popArgs();
                    if (n.k !== "const" || typeof n.v !== "string") throw new Error("Dynamic class name at " + c.at);
                    stack.push({k: "new", e: {k: "var", name: n.v}, args});
                    break;
                }
                case "NewMethod": {
                    const p = pop(), o = pop(), args = popArgs();
                    stack.push({k: "new", e: {k: "member", o, p}, args});
                    break;
                }
                case "InitArray":
                    stack.push({k: "array", items: popArgs()});
                    break;
                case "InitObject": {
                    const n = pop();
                    if (n.k !== "const" || typeof n.v !== "number") throw new Error("Dynamic object size");
                    const props: [string, Expr][] = [];
                    for (let k = 0; k < n.v; k++) {
                        const v = pop(), name = pop();
                        if (name.k !== "const") throw new Error("Dynamic property name");
                        props.push([String(name.v), v]);
                    }
                    stack.push({k: "object", props});
                    break;
                }
                case "RandomNumber": stack.push({k: "op", name: "random", args: [pop()]}); break;
                case "ToInteger": stack.push({k: "op", name: "int", args: [pop()]}); break;
                case "GetTime": stack.push({k: "op", name: "getTimer", args: []}); break;
                case "Increment": stack.push({k: "inc", e: pop(), d: 1}); break;
                case "Decrement": stack.push({k: "inc", e: pop(), d: -1}); break;
                case "Not": stack.push({k: "not", e: pop()}); break;
                case "Add2": bin("+"); break;
                case "Subtract": bin("-"); break;
                case "Multiply": bin("*"); break;
                case "Divide": bin("/"); break;
                case "Modulo": bin("%"); break;
                case "Equals2": bin("=="); break;
                case "StrictEquals": bin("==="); break;
                case "Less2": bin("<"); break;
                case "Greater": bin(">"); break;
                case "And": bin("and"); break;
                case "Or": bin("or"); break;
                case "Enumerate2": stack.push({k: "enum", e: pop()}); break;
                case "Stop": emit({k: "expr", e: self("stop", [])}); break;
                case "Play": emit({k: "expr", e: self("play", [])}); break;
                case "NextFrame": emit({k: "expr", e: self("nextFrame", [])}); break;
                case "PrevFrame": emit({k: "expr", e: self("prevFrame", [])}); break;
                case "GotoFrame":
                case "GoToLabel": {
                    const play = code[i + 1]?.op === "Play";
                    emit({k: "expr", e: self(play ? "gotoAndPlay" : "gotoAndStop", [c.op === "GotoFrame" ? {k: "const", v: c.n! + 1} : str(c.s!)])});
                    if (play) i++;
                    break;
                }
                case "GotoFrame2": {
                    if (c.n! & ~1) throw new Error("GotoFrame2 with a scene bias");
                    const e = pop();
                    emit({k: "expr", e: self(c.n! & 1 ? "gotoAndPlay" : "gotoAndStop", [e])});
                    break;
                }
                case "GetURL":
                    if (!c.s!.startsWith("FSCommand:")) throw new Error("GetURL " + c.s);
                    emit({k: "expr", e: self("fscommand", [str(c.s!.slice(10)), str(c.s2!)])});
                    break;
                case "RemoveSprite": {
                    const e = pop();
                    emit({k: "expr", e: self("removeMovieClip", [e])});
                    break;
                }
                case "DefineFunction":
                case "DefineFunction2": {
                    const f = decompileFn(c.fn!);
                    if (c.fn!.name) emit({k: "expr", e: {k: "assign", target: {k: "var", name: c.fn!.name}, e: {k: "fn", f}}});
                    else stack.push({k: "fn", f});
                    break;
                }
                case "Return": {
                    const e = pop();
                    emit({k: "return", e: e.k === "const" && e.v === undefined ? undefined : e});
                    break;
                }
                case "Jump": {
                    if (untilIf) return {out, stack, i};
                    const s = this.jump(c, ctx);
                    if (s) emit(s);
                    break;
                }
                case "If": {
                    if (untilIf) return {out, stack, i};
                    const cond = pop();
                    if (stack.length) throw new Error("Branch with pending values at " + c.at);
                    // if (local = value)
                    if (cond.k === "not" && cond.e.k === "store" && cond.e.n !== 0) cond.e = this.storeStmt(cond.e);
                    // a switch with a single case is compiled to a plain `if`
                    if (cond.k === "not" && cond.e.k === "bin" && cond.e.op === "===" && cond.e.a.k === "store" && cond.e.a.n === 0) cond.e.a = cond.e.a.e;
                    if (cond.k === "bin" && cond.op === "===" && cond.a.k === "store") {
                        i = this.switch(i, to, cond, ctx, out);
                        continue;
                    }
                    i = this.if(i, to, cond, ctx, out);
                    continue;
                }
                default:
                    throw new Error("Unhandled " + c.op);
            }
            i++;
        }
        if (i !== to) throw new Error("Block overrun");
        return {out, stack, i};
    }

    private storeStmt(e: Extract<Expr, {k: "store"}>): Expr {
        const target: Expr = {k: "reg", n: e.n};
        if (e.e.k === "inc" && sameExpr(e.e.e, target)) return {k: "update", target, d: e.e.d, prefix: false};
        return {k: "assign", target, e: e.e};
    }

    private jump(c: Ins, ctx: Ctx): Stmt | undefined {
        if (c.to === c.next) return undefined;
        if (c.to === ctx.brk) return {k: "break"};
        for (let x: Ctx | undefined = ctx; x; x = x.outer) if (x.cont !== undefined) {
            if (c.to === x.cont) return {k: "continue"};
            if (c.to! > c.at) throw new ForUpdate(c.to!);
            break;
        }
        throw new Error(`Unstructured jump ${c.at} -> ${c.to}`);
    }

    private if(i: number, to: number, cond: Expr, ctx: Ctx, out: Stmt[]): number {
        const c = this.code[i];
        const target = c.to!;
        if (target > this.offset(to)) {
            const s = this.jump(c, ctx);
            out.push({k: "if", c: cond, a: [s!]});
            return i + 1;
        }
        const neg: Expr = cond.k === "not" ? cond.e : {k: "not", e: cond};
        const t = this.at(target);
        const lastIns = this.code[t - 1];
        if (t - 1 > i && lastIns.op === "Jump" && lastIns.to! > lastIns.next && lastIns.to! <= this.offset(to) && lastIns.to !== ctx.brk && !this.isContinue(lastIns.to!, ctx)) {
            const u = this.at(lastIns.to!);
            const a = this.block(i + 1, t - 1, ctx), b = this.block(t, u, ctx);
            out.push({k: "if", c: neg, a, b});
            return u;
        }
        out.push({k: "if", c: neg, a: this.block(i + 1, t, ctx)});
        return t;
    }

    private isContinue(o: number, ctx: Ctx): boolean {
        for (let x: Ctx | undefined = ctx; x; x = x.outer) if (x.cont !== undefined) return x.cont === o;
        return false;
    }

    private loop(head: number, last: number, ctx: Ctx, stack: Expr[], emit: (s: Stmt) => void): number {
        const {code} = this;
        const back = code[last];
        if (back.op !== "Jump") throw new Error("do-while at " + back.at);
        const exit = back.next;

        if (stack[stack.length - 1]?.k === "enum") {
            const o = (stack.pop() as Extract<Expr, {k: "enum"}>).e;
            if (code[head].op !== "StoreRegister" || code[head].n !== 0 || code[head + 1].op !== "Push" || code[head + 2].op !== "Equals2" || code[head + 3].op !== "If")
                throw new Error("Unexpected for-in header at " + code[head].at);
            const end = code[head + 3].to!;
            const after = this.at(end);
            // `break` jumps to the code that drops the remaining keys, if there is any
            if (after !== last + 1 && !(this.cleanupAt(last + 1) && after === last + 5)) throw new Error("Unexpected for-in end at " + end);
            const body = this.block(head + 4, last, {brk: exit, cont: code[head].at, outer: ctx});
            const first = body.shift();
            if (first?.k !== "expr" || first.e.k !== "assign" || first.e.e.k !== "reg" || first.e.e.n !== 0) throw new Error("for-in without a variable at " + code[head].at);
            emit({k: "forin", v: first.e.target, o, body});
            return after;
        }

        const make = (update?: number): Stmt => {
            const inner: Ctx = {brk: exit, cont: update === undefined ? code[head].at : update, outer: ctx};
            const h = this.parse(head, last, inner, true, head);
            const bodyEnd = update === undefined ? last : this.at(update);
            let c: Expr | null = null;
            let start = head;
            if (code[h.i]?.op === "If" && code[h.i].to === exit && !h.out.length && h.stack.length === 1) {
                const e = h.stack[0];
                c = e.k === "not" ? e.e : {k: "not", e};
                start = h.i + 1;
            }
            const r = this.parse(start, bodyEnd, inner, false, head);
            if (r.stack.length) throw new Error("Stack is not empty in a loop");
            return {k: "while", c, body: r.out, update: update === undefined ? undefined : this.block(bodyEnd, last, {})};
        };
        let s: Stmt;
        try {
            s = make();
        } catch (e) {
            if (!(e instanceof ForUpdate) || e.to <= code[head].at || e.to >= back.at) throw e;
            s = make(e.to);
        }
        emit(s);
        return last + 1;
    }

    private switch(i: number, to: number, first: Extract<Expr, {k: "bin"}>, ctx: Ctx, out: Stmt[]): number {
        const {code} = this;
        const tests: {e: Expr; at: number}[] = [{e: first.b, at: code[i].to!}];
        let def: number;
        for (i++; ;) {
            if (code[i].op === "Jump") {
                def = code[i].to!;
                break;
            }
            const h = this.parse(i, to, ctx, true);
            const c = h.stack[0];
            if (code[h.i].op !== "If" || h.out.length || h.stack.length !== 1 || c.k !== "bin" || c.op !== "===" || c.a.k !== "reg" || c.a.n !== 0)
                throw new Error("Unexpected switch chain at " + code[i].at);
            tests.push({e: c.b, at: code[h.i].to!});
            i = h.i + 1;
        }
        const start = code[i].next;
        const labels = [...new Set([...tests.map(t => t.at), def])].sort((a, b) => a - b);
        const maxLabel = labels[labels.length - 1];
        let end = Infinity;
        for (let k = this.at(start); k < this.at(maxLabel); k++) {
            const t = code[k].to;
            if (t !== undefined && t > maxLabel && t <= this.offset(to) && t < end) end = t;
        }
        if (end === Infinity) end = maxLabel;
        const inner: Ctx = {brk: end, outer: ctx};
        const cases: Case[] = [];
        if (labels[0] !== start && start !== end) throw new Error("Code before the first case at " + start);
        labels.forEach((l, k) => {
            if (l >= end) return;
            const body = this.block(this.at(l), this.at(Math.min(labels[k + 1] ?? end, end)), inner);
            cases.push({tests: tests.filter(t => t.at === l).map(t => t.e), isDefault: def === l, body});
        });
        // Cases that lead straight to the end still have to be tested before a default branch
        const empty = tests.filter(t => t.at >= end).map(t => t.e);
        if (empty.length) cases.push({tests: empty, isDefault: false, body: []});
        out.push({k: "switch", e: (first.a as Extract<Expr, {k: "store"}>).e, cases});
        return this.at(end);
    }
}

export {eachStmtExpr, isPure, undef};
