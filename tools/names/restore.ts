// Puts the names of the original back into the syntax tree of the generated code, for tools/verify.ts. It decides on its own whose name it is
// instead of asking the emitter: if they disagree, the comparison with the bytecode fails.
import {BUILTINS} from "../avm1/emit.ts";
import type {Owner, Receiver} from "./index.ts";
import {enums, functions, isFixed, ownerOf, properties, rename, SOUND_LIST, SOUNDS} from "./index.ts";

type N = any;

const owners = ["root", "game", "other", "sound"] as const;
/** New name -> old name. */
const inverse: Record<Owner, Map<string, string>> = {root: new Map(), game: new Map(), other: new Map(), sound: new Map()};
const renamed: Record<Owner, Set<string>> = {root: new Set(), game: new Set(), other: new Set(), sound: new Set()};
for (const owner of owners) {
    const old = new Set([...Object.keys(properties.all), ...Object.keys(properties[owner]), ...owner === "sound" ? Object.keys(properties.other) : [],
        ...Object.keys(functions).filter(k => k.startsWith(owner + ".") || owner === "other" && /^\d/.test(k)).map(k => k.slice(k.indexOf(".") + 1))]);
    for (const n of old) {
        const to = rename(owner, n);
        if (to === n) continue;
        if (inverse[owner].has(to)) throw new Error(`${owner}: ${n} and ${inverse[owner].get(to)} are both ${to}`);
        inverse[owner].set(to, n);
        renamed[owner].add(n);
    }
}

/** Original names that were met, by owner. */
export const met: Record<Owner, Set<string>> = {root: new Set(), game: new Set(), other: new Set(), sound: new Set()};

function restored(owner: Receiver, name: string): string {
    if (owner === "fixed" || isFixed(name)) return name;
    const old = inverse[owner].get(name);
    if (old === undefined && renamed[owner].has(name)) throw new Error(`${owner}.${name} has kept its old name`);
    met[owner].add(old ?? name);
    return old ?? name;
}

/** How many repairs of the mistakes of the original were taken out. */
export let repairs = 0;

/** The settings that choose a repair. */
const SWITCHES = ["fixBugs", "questionableFixes"];
const isSwitch = (n: N): boolean => n?.type === "MemberExpression" && n.object.name === "settings" && SWITCHES.includes(n.property.name);

/**
 * Takes the repairs of the mistakes of the original (`fix` in bugs.ts) out of the code: what is left is what runs without `settings.fixBugs`, and
 * this has to be the bytecode. Only `settings.fixBugs ? repaired : original` and `if (settings.fixBugs) {repaired} else {original}` are known,
 * with one of the `SWITCHES`, anything else with `settings` is a mistake.
 */
export function withoutRepairs(n: N): N {
    if (!n || typeof n !== "object") return n;
    if (Array.isArray(n)) return n.flatMap(x => {
        if (x?.type !== "IfStatement" || !isSwitch(x.test)) return [withoutRepairs(x)];
        repairs++;
        return x.alternate ? withoutRepairs(x.alternate.body) : [];
    });
    if (n.type === "ConditionalExpression" && isSwitch(n.test)) {
        repairs++;
        return withoutRepairs(n.alternate);
    }
    if (n.type === "Identifier" && n.name === "settings") throw new Error("`settings` is not used as `withoutRepairs` knows it");
    for (const k in n) if (k !== "type" && k !== "start" && k !== "end") n[k] = withoutRepairs(n[k]);
    return n;
}

export function restore(tree: N, timeline: number): void {
    const self = ownerOf(timeline);

    /** Whose properties the object `o` has; its own names are the original ones already. */
    const receiver = (o: N): Receiver => {
        switch (o.type) {
            case "ChainExpression": return receiver(o.expression);
            case "ThisExpression": return self;
            case "Identifier": return o.name === "$" ? self : o.name === "_root" ? "root" : o.name === "arguments" || BUILTINS.has(o.name) ? "fixed" : "other";
            case "CallExpression": return o.callee.type === "Identifier" && o.callee.name === "safe" ? receiver(o.arguments[0]) : "other";
            case "MemberExpression": {
                if (o.computed) return isSoundList(o.object) ? "sound" : "other";
                const r = receiver(o.object), n = o.property.name;
                if (r === "fixed" || n === "data") return "fixed";
                return r !== "root" ? "other" : n === "a" ? "game" : SOUNDS.has(rename("root", n)) ? "sound" : "other";
            }
        }
        return "other";
    };

    const isSoundList = (o: N): boolean => {
        if (o.type === "ChainExpression") return isSoundList(o.expression);
        if (o.type === "CallExpression") return o.callee.name === "safe" && isSoundList(o.arguments[0]);
        return o.type === "MemberExpression" && !o.computed && receiver(o.object) === "root" && rename("root", o.property.name) === SOUND_LIST;
    };

    /** `thirdScope` holds the variable `third` once it is declared, before that the clip does. */
    const isScope = (n: N) => n.type === "Identifier" && n.name.endsWith("Scope") && n.name !== "Scope";
    const scope = (n: N) => {
        n.name = restored(self, n.name.slice(0, -5)) + "Scope";
    };

    const visit = (n: N): void => {
        if (!n || typeof n !== "object") return;
        if (Array.isArray(n)) return n.forEach(visit);
        if (n.type === "MemberExpression" && !n.computed) {
            const {object, property} = n;
            if (object.type === "Identifier" && Object.prototype.hasOwnProperty.call(enums, object.name)) {
                const value = enums[object.name].members[property.name];
                if (value === undefined) throw new Error(`${object.name}.${property.name} does not exist`);
                delete n.object;
                delete n.property;
                Object.assign(n, {type: "Literal", value, raw: String(value)});
                return;
            }
            if (isScope(object) && object.name === property.name + "Scope") {
                scope(object);
                property.name = restored(self, property.name);
                return;
            }
            visit(object);
            property.name = restored(receiver(object), property.name);
            return;
        }
        if (n.type === "AssignmentExpression" && isScope(n.left) && n.right.type === "ObjectExpression") {
            scope(n.left);
            for (const p of n.right.properties) {
                p.key.name = restored(self, p.key.name);
                visit(p.value);
            }
            return;
        }
        if (n.type === "VariableDeclarator" && isScope(n.id)) return scope(n.id);
        if (n.type === "ObjectExpression") {
            for (const p of n.properties) {
                if (p.key.type === "Identifier") p.key.name = restored("other", p.key.name);
                visit(p.value);
            }
            return;
        }
        for (const k in n) if (k !== "start" && k !== "end" && k !== "id") visit(n[k]);
    };
    visit(tree);
}

/** Gives the parameters of a function the names from the bytecode again: functions inside of it look them up by name. */
export function restoreParameters(node: N, names: string[]): void {
    node.params.forEach((p: N, i: number) => {
        const from = p.name, to = names[i];
        if (from === to) return;
        const visit = (n: N): void => {
            if (!n || typeof n !== "object") return;
            if (Array.isArray(n)) return n.forEach(visit);
            if (n.type === "FunctionExpression" && n.params.some((x: N) => x.name === from)) return;
            if (n.type === "Identifier" && n.name === from) n.name = to;
            for (const k in n) if (k !== "start" && k !== "end" && !(k === "property" && !n.computed) && !(k === "key" && !n.computed)) visit(n[k]);
        };
        visit(node.body);
        p.name = to;
    });
}
