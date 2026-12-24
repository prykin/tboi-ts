// Streaming reader for the XML produced by `ffdec -swf2xml`.
// The file is pretty-printed with one element per line, so a line based parser is enough
// and keeps memory flat: only one top-level SWF tag is held at a time.
import {createReadStream} from "node:fs";

export interface Node {
    tag: string;
    /** `type` attribute, e.g. "DefineSpriteTag". */
    type: string;
    a: Record<string, string>;
    c: Node[];
    text: string;
}

const ENTITIES: Record<string, string> = {"&lt;": "<", "&gt;": ">", "&quot;": "\"", "&apos;": "'", "&amp;": "&"};

function unescape(s: string): string {
    if (s.indexOf("&") < 0) return s;
    return s.replace(/&(?:lt|gt|quot|apos|amp|#\d+|#x[0-9a-fA-F]+);/g, m =>
        ENTITIES[m] ?? String.fromCodePoint(m[2] === "x" ? parseInt(m.slice(3), 16) : parseInt(m.slice(2), 10)));
}

function parseAttrs(s: string, from: number, to: number): Record<string, string> {
    const a: Record<string, string> = {};
    let i = from;
    while (i < to) {
        while (i < to && s.charCodeAt(i) === 32) i++;
        const eq = s.indexOf("=\"", i);
        if (eq < 0 || eq >= to) break;
        const end = s.indexOf("\"", eq + 2);
        a[s.slice(i, eq)] = unescape(s.slice(eq + 2, end));
        i = end + 1;
    }
    return a;
}

/** The attributes that hold the number of a character. */
const NUMBERS = /^(bitmap|button|character|font|shape|sound|sprite|text)I[dD]$/;

/** Calls `onTag` for every direct child of <tags> (top-level SWF tags), in file order. `numbers` changes the numbers of the characters. */
export async function readSwfXml(path: string, onHeader: (n: Node) => void, onTag: (n: Node) => void, numbers: (id: number) => number): Promise<void> {
    const stack: Node[] = [];
    let inHeaderComment = false;

    const line = (l: string) => {
        let i = 0;
        while (i < l.length && l.charCodeAt(i) <= 32) i++;
        if (i >= l.length) return;
        if (l.startsWith("<?xml", i)) {
            inHeaderComment = l.indexOf("<!--") >= 0;
            return;
        }
        if (inHeaderComment) {
            const e = l.indexOf("-->");
            if (e < 0) return;
            inHeaderComment = false;
            i = e + 3;
        }
        if (l.charCodeAt(i) !== 60) throw new Error("Unexpected text line: " + l.slice(0, 200));
        if (l.charCodeAt(i + 1) === 47) { // closing tag
            const n = stack.pop()!;
            if (stack.length === 2) {
                if (stack[1].tag === "tags") onTag(n);
            } else if (stack.length > 2) {
                stack[stack.length - 1].c.push(n);
            }
            return;
        }
        // find the end of the opening tag, '>' inside attribute values is escaped by FFDec
        const gt = l.indexOf(">", i);
        const selfClosing = l.charCodeAt(gt - 1) === 47;
        const attrEnd = selfClosing ? gt - 1 : gt;
        let sp = l.indexOf(" ", i);
        if (sp < 0 || sp > attrEnd) sp = attrEnd;
        const tag = l.slice(i + 1, sp);
        const a = sp < attrEnd ? parseAttrs(l, sp, attrEnd) : {};
        for (const k in a) if (NUMBERS.test(k)) a[k] = String(numbers(Number(a[k])));
        const n: Node = {tag, type: a.type ?? "", a, c: [], text: ""};
        const closeInline = !selfClosing && l.indexOf("</", gt) >= 0;
        if (closeInline) n.text = unescape(l.slice(gt + 1, l.indexOf("</", gt)));
        if (selfClosing || closeInline) {
            if (stack.length === 2 && stack[1].tag === "tags") onTag(n);
            else if (stack.length === 1) onHeader(n);
            else if (stack.length) stack[stack.length - 1].c.push(n);
            return;
        }
        if (stack.length === 0) onHeader(n);
        stack.push(n);
    };

    let rest = "";
    for await (const chunk of createReadStream(path, {encoding: "utf8", highWaterMark: 1 << 22})) {
        const s = rest + chunk;
        let from = 0;
        for (; ;) {
            const nl = s.indexOf("\n", from);
            if (nl < 0) break;
            line(s.slice(from, nl));
            from = nl + 1;
        }
        rest = s.slice(from);
    }
    if (rest) line(rest);
}

export const child = (n: Node, tag: string): Node | undefined => n.c.find(x => x.tag === tag);
export const num = (n: Node, k: string, d = 0): number => n.a[k] === undefined ? d : Number(n.a[k]);
export const bool = (n: Node, k: string): boolean => n.a[k] === "true";
