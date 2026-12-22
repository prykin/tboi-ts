// Layout of dynamic text fields.
import type {EditDef, FontDef} from "./library";
import {assets} from "./library";

const GUTTER = 40; // Flash keeps 2 pixels around the text
const EM = 20480;

export interface Glyph { key: string; x: number; y: number; s: number }

export class TextLayout {
    text = "";
    glyphs: Glyph[] = [];
    private readonly def: EditDef;

    constructor(def: EditDef) {
        this.def = def;
    }

    set(text: string): void {
        if (text === this.text) return;
        this.text = text;
        const d = this.def, font = assets.library.chars[d.font] as FontDef, scale = d.h / EM;
        const plain = d.html ? text.replace(/<br\s*\/?>|<\/p>(?=.)/gi, "\n").replace(/<[^>]*>/g, "") : text;
        const advance = (ch: string) => {
            const i = font.index!.get(ch.charCodeAt(0));
            return i === undefined ? 0 : font.adv[i] * scale;
        };
        const measure = (s: string) => {
            let w = 0;
            for (const ch of s) w += advance(ch);
            return w;
        };
        const width = d.b[2] - d.b[0] - 2 * GUTTER - d.left - d.right;
        const lines: string[] = [];
        for (const p of plain.split(/\r\n|\r|\n/)) {
            if (!d.wrap) {
                lines.push(p);
                continue;
            }
            let line = "";
            for (const word of p.split(/(?<= )/)) {
                if (line && measure((line + word).trimEnd()) > width) {
                    lines.push(line);
                    line = word;
                } else line += word;
            }
            lines.push(line);
        }
        this.glyphs = [];
        const height = (font.ascent + font.descent) * scale + d.leading;
        lines.forEach((l, i) => {
            const free = width - measure(l.trimEnd());
            let x = d.b[0] + GUTTER + d.left + (d.align === 1 ? free : d.align === 2 ? free / 2 : 0);
            const y = d.b[1] + GUTTER + font.ascent * scale + i * height;
            for (const ch of l) {
                const g = font.index!.get(ch.charCodeAt(0));
                if (g !== undefined) this.glyphs.push({key: `f${d.font}_${g}`, x, y, s: scale});
                x += advance(ch);
            }
        });
    }
}
