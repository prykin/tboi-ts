/** The bit rate of an MP3 file in kbit/s, from its first frame. Only layer 3 is known. */
const RATES = {
    1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
    2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};

export function bitrate(data: Uint8Array): number {
    for (let i = 0; i + 3 < data.length; i++) if (data[i] === 0xFF && (data[i + 1] & 0xE6) === 0xE2) return RATES[(data[i + 1] & 0x18) === 0x18 ? 1 : 2][data[i + 2] >> 4];
    throw new Error("This is not an MP3");
}
