/** Length of an MP3 in seconds (one decimal), counted from its frames: the player shows it before anything is loaded. */
export function mp3Seconds(b) {
  // Skip the ID3v2 tag; its size has 7 bits in each byte.
  let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0, s = 0;
  const RATE = [44100, 48000, 32000], V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  while (i + 4 <= b.length && b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0) {
    const v = (b[i + 1] >> 3) & 3, one = v === 3; // 3: MPEG 1, 2: MPEG 2, 0: MPEG 2.5
    const rate = RATE[(b[i + 2] >> 2) & 3] / (one ? 1 : v === 2 ? 2 : 4), kbit = (one ? V1 : V2)[b[i + 2] >> 4];
    if (!rate || !kbit) break;
    s += (one ? 1152 : 576) / rate;
    i += Math.floor(((one ? 144000 : 72000) * kbit) / rate) + ((b[i + 2] >> 1) & 1);
  }
  return Math.round(s * 10) / 10;
}
