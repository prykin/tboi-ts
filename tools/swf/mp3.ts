/** The frames of MP3 files. Only layer 3 is known. */
const RATES = {
    1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
    2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};

const isFrame = (data: Uint8Array, i: number) => data[i] === 0xFF && (data[i + 1] & 0xE6) === 0xE2;
const rate = (data: Uint8Array, i: number) => RATES[(data[i + 1] & 0x18) === 0x18 ? 1 : 2][data[i + 2] >> 4];

/** The bit rate in kbit/s, from the first frame. */
export function bitrate(data: Uint8Array): number {
    for (let i = 0; i + 3 < data.length; i++) if (isFrame(data, i)) return rate(data, i);
    throw new Error("This is not an MP3");
}

/** The bytes of each frame, if all of them have the same length and 44.1 kHz. Then a part of the file can be found by its time. */
export function frameLength(data: Uint8Array): number {
    const length = Math.floor(144000 * bitrate(data) / 44100);
    for (let i = 0; i < data.length; i += length) {
        // MPEG 1 with 44.1 kHz and without padding
        const isPlain = isFrame(data, i) && (data[i + 1] & 0x18) === 0x18 && (data[i + 2] & 0x0E) === 0;
        const isSame = isPlain && Math.floor(144000 * rate(data, i) / 44100) === length;
        if (!isSame) throw new Error(`The frame at byte ${i} is different from the first one`);
    }
    if (data.length % length) throw new Error("The last frame is not complete");
    return length;
}
