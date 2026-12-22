// AVM1 (ActionScript 1/2) bytecode disassembler.

export type Const = {k: "const"; v: string | number | boolean | null | undefined} | {k: "reg"; n: number};

export interface Fn {
    name: string;
    params: {name: string; reg: number}[];
    regs: number;
    /** DefineFunction2 preload/suppress flags, 0 for DefineFunction. */
    flags: number;
    v2: boolean;
    body: Ins[];
}

export interface Ins {
    /** Byte offset inside the enclosing action block. */
    at: number;
    next: number;
    op: string;
    /** Jump / If target offset. */
    to?: number;
    push?: Const[];
    n?: number;
    s?: string;
    s2?: string;
    fn?: Fn;
}

const OPS: Record<number, string> = {
    0x00: "End", 0x04: "NextFrame", 0x05: "PrevFrame", 0x06: "Play", 0x07: "Stop", 0x08: "ToggleQuality", 0x09: "StopSounds",
    0x0a: "Add", 0x0b: "Subtract", 0x0c: "Multiply", 0x0d: "Divide", 0x0e: "Equals", 0x0f: "Less", 0x10: "And", 0x11: "Or", 0x12: "Not",
    0x13: "StringEquals", 0x14: "StringLength", 0x15: "StringExtract", 0x17: "Pop", 0x18: "ToInteger", 0x1c: "GetVariable", 0x1d: "SetVariable",
    0x20: "SetTarget2", 0x21: "StringAdd", 0x22: "GetProperty", 0x23: "SetProperty", 0x24: "CloneSprite", 0x25: "RemoveSprite", 0x26: "Trace",
    0x27: "StartDrag", 0x28: "EndDrag", 0x29: "StringLess", 0x2a: "Throw", 0x2b: "CastOp", 0x2c: "ImplementsOp", 0x30: "RandomNumber",
    0x31: "MBStringLength", 0x32: "CharToAscii", 0x33: "AsciiToChar", 0x34: "GetTime", 0x35: "MBStringExtract", 0x36: "MBCharToAscii", 0x37: "MBAsciiToChar",
    0x3a: "Delete", 0x3b: "Delete2", 0x3c: "DefineLocal", 0x3d: "CallFunction", 0x3e: "Return", 0x3f: "Modulo", 0x40: "NewObject", 0x41: "DefineLocal2",
    0x42: "InitArray", 0x43: "InitObject", 0x44: "TypeOf", 0x45: "TargetPath", 0x46: "Enumerate", 0x47: "Add2", 0x48: "Less2", 0x49: "Equals2",
    0x4a: "ToNumber", 0x4b: "ToString", 0x4c: "PushDuplicate", 0x4d: "StackSwap", 0x4e: "GetMember", 0x4f: "SetMember", 0x50: "Increment", 0x51: "Decrement",
    0x52: "CallMethod", 0x53: "NewMethod", 0x54: "InstanceOf", 0x55: "Enumerate2", 0x60: "BitAnd", 0x61: "BitOr", 0x62: "BitXor", 0x63: "BitLShift",
    0x64: "BitRShift", 0x65: "BitURShift", 0x66: "StrictEquals", 0x67: "Greater", 0x68: "StringGreater", 0x69: "Extends",
    0x81: "GotoFrame", 0x83: "GetURL", 0x87: "StoreRegister", 0x88: "ConstantPool", 0x8a: "WaitForFrame", 0x8b: "SetTarget", 0x8c: "GoToLabel",
    0x8d: "WaitForFrame2", 0x8e: "DefineFunction2", 0x8f: "Try", 0x94: "With", 0x96: "Push", 0x99: "Jump", 0x9a: "GetURL2", 0x9b: "DefineFunction",
    0x9d: "If", 0x9e: "Call", 0x9f: "GotoFrame2",
};

export function disassemble(code: Buffer, pool: string[] = []): Ins[] {
    return block(code, 0, code.length, pool);
}

function block(b: Buffer, from: number, to: number, poolIn: string[]): Ins[] {
    let pool = poolIn;
    const out: Ins[] = [];
    let p = from;
    const str = () => {
        const e = b.indexOf(0, p);
        const s = b.toString("utf8", p, e);
        p = e + 1;
        return s;
    };
    while (p < to) {
        const at = p;
        const code = b[p++];
        const op = OPS[code];
        if (!op) throw new Error("Unknown opcode 0x" + code.toString(16));
        if (op === "End") break;
        let end = p;
        if (code >= 0x80) {
            end = p + 2 + b.readUInt16LE(p);
            p += 2;
        }
        const ins: Ins = {at, next: end, op};
        switch (op) {
            case "ConstantPool": {
                const n = b.readUInt16LE(p);
                p += 2;
                pool = [];
                for (let i = 0; i < n; i++) pool.push(str());
                p = end;
                continue;
            }
            case "Push": {
                const l: Const[] = ins.push = [];
                while (p < end) {
                    const t = b[p++];
                    if (t === 0) l.push({k: "const", v: str()});
                    else if (t === 1) {
                        l.push({k: "const", v: b.readFloatLE(p)});
                        p += 4;
                    } else if (t === 2) l.push({k: "const", v: null});
                    else if (t === 3) l.push({k: "const", v: undefined});
                    else if (t === 4) l.push({k: "reg", n: b[p++]});
                    else if (t === 5) l.push({k: "const", v: b[p++] !== 0});
                    else if (t === 6) {
                        const d = Buffer.alloc(8);
                        b.copy(d, 0, p + 4, p + 8);
                        b.copy(d, 4, p, p + 4);
                        l.push({k: "const", v: d.readDoubleLE(0)});
                        p += 8;
                    } else if (t === 7) {
                        l.push({k: "const", v: b.readInt32LE(p)});
                        p += 4;
                    } else if (t === 8) l.push({k: "const", v: pool[b[p++]]});
                    else if (t === 9) {
                        l.push({k: "const", v: pool[b.readUInt16LE(p)]});
                        p += 2;
                    } else throw new Error("Unknown push type " + t);
                }
                break;
            }
            case "StoreRegister":
                ins.n = b[p];
                break;
            case "Jump":
            case "If":
                ins.to = end + b.readInt16LE(p);
                break;
            case "GotoFrame":
                ins.n = b.readUInt16LE(p);
                break;
            case "GotoFrame2":
                ins.n = b[p];
                break;
            case "GetURL2":
                ins.n = b[p];
                break;
            case "GoToLabel":
            case "SetTarget":
                ins.s = str();
                break;
            case "GetURL":
                ins.s = str();
                ins.s2 = str();
                break;
            case "DefineFunction":
            case "DefineFunction2": {
                const v2 = op === "DefineFunction2";
                const fn: Fn = {name: str(), params: [], regs: 0, flags: 0, v2, body: []};
                const n = b.readUInt16LE(p);
                p += 2;
                if (v2) {
                    fn.regs = b[p++];
                    fn.flags = b.readUInt16LE(p);
                    p += 2;
                }
                for (let i = 0; i < n; i++) {
                    const reg = v2 ? b[p++] : 0;
                    fn.params.push({name: str(), reg});
                }
                const size = b.readUInt16LE(p);
                p += 2;
                fn.body = block(b, p, p + size, pool);
                ins.fn = fn;
                end = p + size;
                ins.next = end;
                break;
            }
            case "With":
            case "Try":
                throw new Error(op + " is not supported");
            default:
                if (code >= 0x80) throw new Error("Unhandled " + op);
        }
        p = end;
        out.push(ins);
    }
    return out;
}
