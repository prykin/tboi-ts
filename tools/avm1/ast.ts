// Intermediate representation between AVM1 bytecode and TypeScript.

export type Expr =
    | {k: "const"; v: string | number | boolean | null | undefined}
    | {k: "var"; name: string}                       // scope chain lookup by constant name
    | {k: "reg"; n: number}
    | {k: "store"; n: number; e: Expr}               // value left on the stack by StoreRegister
    | {k: "special"; name: "this" | "_root" | "_parent" | "arguments"}
    | {k: "member"; o: Expr; p: Expr}
    | {k: "call"; name: string; args: Expr[]}        // CallFunction
    | {k: "method"; o: Expr; p: Expr; args: Expr[]}  // CallMethod
    | {k: "new"; e: Expr; args: Expr[]}
    | {k: "op"; name: "random" | "int" | "getTimer"; args: Expr[]}
    | {k: "not"; e: Expr}
    | {k: "bin"; op: BinOp; a: Expr; b: Expr}
    | {k: "logic"; op: "&&" | "||"; a: Expr; b: Expr}
    | {k: "array"; items: Expr[]}
    | {k: "object"; props: [string, Expr][]}
    | {k: "assign"; target: Expr; e: Expr}
    | {k: "update"; target: Expr; d: 1 | -1; prefix: boolean}
    | {k: "inc"; e: Expr; d: 1 | -1}                 // Increment / Decrement of a plain value
    | {k: "fn"; f: Func}
    | {k: "enum"; e: Expr}                           // Enumerate2 marker
    | {k: "temp"; name: string};                     // argument evaluated ahead of the statement

/** "and"/"or" are the old non short-circuiting opcodes. */
export type BinOp = "+" | "-" | "*" | "/" | "%" | "==" | "===" | "<" | ">" | "and" | "or";

export interface Case { tests: Expr[]; isDefault: boolean; body: Stmt[] }

export type Stmt =
    | {k: "expr"; e: Expr}
    | {k: "temp"; name: string; e: Expr}
    | {k: "var"; name: string; e: Expr}              // `var` inside a function: local from this point on
    | {k: "if"; c: Expr; a: Stmt[]; b?: Stmt[]}
    | {k: "while"; c: Expr | null; body: Stmt[]; update?: Stmt[]}
    | {k: "forin"; v: Expr; o: Expr; body: Stmt[]}
    | {k: "switch"; e: Expr; cases: Case[]}
    | {k: "break"} | {k: "continue"}
    | {k: "return"; e?: Expr};

export interface Func {
    name: string;
    params: {name: string; reg: number}[];
    body: Stmt[];
}

export function sameExpr(a: Expr, b: Expr): boolean {
    if (a.k !== b.k) return false;
    switch (a.k) {
        case "const": return Object.is(a.v, (b as typeof a).v);
        case "var": case "special": return a.name === (b as typeof a).name;
        case "reg": return a.n === (b as typeof a).n;
        case "member": return sameExpr(a.o, (b as typeof a).o) && sameExpr(a.p, (b as typeof a).p);
        case "bin": return a.op === (b as typeof a).op && sameExpr(a.a, (b as typeof a).a) && sameExpr(a.b, (b as typeof a).b);
        default: return false;
    }
}

export function eachExpr(e: Expr, f: (e: Expr) => void): void {
    f(e);
    switch (e.k) {
        case "store": case "not": case "inc": case "enum": eachExpr(e.e, f); break;
        case "member": eachExpr(e.o, f); eachExpr(e.p, f); break;
        case "call": case "op": case "array": (e.k === "array" ? e.items : e.args).forEach(x => eachExpr(x, f)); break;
        case "method": eachExpr(e.o, f); eachExpr(e.p, f); e.args.forEach(x => eachExpr(x, f)); break;
        case "new": eachExpr(e.e, f); e.args.forEach(x => eachExpr(x, f)); break;
        case "bin": case "logic": eachExpr(e.a, f); eachExpr(e.b, f); break;
        case "object": e.props.forEach(x => eachExpr(x[1], f)); break;
        case "assign": eachExpr(e.target, f); eachExpr(e.e, f); break;
        case "update": eachExpr(e.target, f); break;
    }
}

/** Visits every expression of the statement list, not entering nested functions. */
export function eachStmtExpr(l: Stmt[], f: (e: Expr) => void): void {
    for (const s of l) switch (s.k) {
        case "expr": case "temp": case "var": eachExpr(s.e, f); break;
        case "if": eachExpr(s.c, f); eachStmtExpr(s.a, f); if (s.b) eachStmtExpr(s.b, f); break;
        case "while": if (s.c) eachExpr(s.c, f); eachStmtExpr(s.body, f); if (s.update) eachStmtExpr(s.update, f); break;
        case "forin": eachExpr(s.v, f); eachExpr(s.o, f); eachStmtExpr(s.body, f); break;
        case "switch": eachExpr(s.e, f); s.cases.forEach(c => { c.tests.forEach(t => eachExpr(t, f)); eachStmtExpr(c.body, f); }); break;
        case "return": if (s.e) eachExpr(s.e, f); break;
    }
}

export function isPure(e: Expr): boolean {
    let pure = true;
    eachExpr(e, x => {
        if (x.k === "call" || x.k === "method" || x.k === "new" || x.k === "assign" || x.k === "update" || x.k === "store" || x.k === "op" && x.name === "random") pure = false;
    });
    return pure;
}
