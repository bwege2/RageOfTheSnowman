// 16 bit PCM WAV reader and writer.
import { readFileSync, writeFileSync } from 'node:fs';

/** channels: array of Float32Array (1 or 2) */
export function writeWav(path, channels, rate = 44100) {
  const ch = channels.length, n = channels[0].length;
  const data = Buffer.alloc(44 + n * ch * 2);
  data.write('RIFF', 0); data.writeUInt32LE(36 + n * ch * 2, 4); data.write('WAVE', 8);
  data.write('fmt ', 12); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(ch, 22);
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * ch * 2, 28); data.writeUInt16LE(ch * 2, 32);
  data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(n * ch * 2, 40);
  let o = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, channels[c][i]));
      data.writeInt16LE(Math.round(v * 32767), o); o += 2;
    }
  }
  writeFileSync(path, data);
  return data.length;
}

export function readWav(path) {
  const b = readFileSync(path);
  if (b.toString('ascii', 0, 4) !== 'RIFF') throw new Error('not a wav: ' + path);
  let p = 12, rate = 44100, ch = 1, bits = 16, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString('ascii', p, p + 4), size = b.readUInt32LE(p + 4);
    if (id === 'fmt ') { ch = b.readUInt16LE(p + 10); rate = b.readUInt32LE(p + 12); bits = b.readUInt16LE(p + 22); }
    if (id === 'data') { data = b.subarray(p + 8, Math.min(b.length, p + 8 + size)); break; }
    p += 8 + size + (size & 1);
  }
  if (!data || bits !== 16) throw new Error('unsupported wav: ' + path);
  const n = Math.floor(data.length / (2 * ch));
  const channels = [];
  for (let c = 0; c < ch; c++) channels.push(new Float32Array(n));
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) channels[c][i] = data.readInt16LE((i * ch + c) * 2) / 32768;
  return { rate, channels, bytes: b.length };
}
