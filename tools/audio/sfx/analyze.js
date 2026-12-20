// Prints measurements of the WAV masters. usage: node analyze.js [regex] [--files]
import { readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readWav } from './lib/wav.js';
import { spectrum } from './lib/dsp.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const WAV = join(ROOT, '.work/sfx/wav');
const args = process.argv.slice(2), perFile = args.includes('--files');
const re = new RegExp(args.find((a) => !a.startsWith('--')) ?? '.');
const dB = (v) => 20 * Math.log10(Math.max(v, 1e-9));

export function measure(ch, rate) {
  const n = ch[0].length, x = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (const c of ch) s += c[i]; x[i] = s / ch.length; }
  let pk = 0, sq = 0; for (const c of ch) for (let i = 0; i < n; i++) { const a = Math.abs(c[i]); if (a > pk) pk = a; }
  for (let i = 0; i < n; i++) sq += x[i] * x[i];
  const w = Math.round(0.15 * rate); let s150 = 0; for (let i = 0; i < Math.min(w, n); i++) s150 += x[i] * x[i];
  let att = 0; while (att < n && Math.abs(x[att]) < pk * 0.5) att++;
  let head = 0; while (head < n && Math.abs(x[head]) < pk * 0.03) head++;
  // spectral centroid and share of energy in bands
  const N = 2048; let num = 0, den = 0, lo = 0, pain = 0, tot = 0;
  for (let s = 0; s < Math.max(1, n - N / 2); s += N / 2) {
    const m = spectrum(x, s, N);
    for (let k = 1; k < N / 2; k++) { const f = k * rate / N, p = m[k] * m[k]; num += f * p; den += p; tot += p; if (f < 200) lo += p; if (f >= 2000 && f < 5000) pain += p; }
  }
  return { dur: n / rate, peak: dB(pk), rms150: dB(Math.sqrt(s150 / w)), rms: dB(Math.sqrt(sq / n)), cen: num / (den || 1), att: att / rate * 1000, head: head / rate * 1000, lo: lo / (tot || 1), pain: pain / (tot || 1), ch: ch.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const groups = new Map();
  for (const d of ['sfx', 'voice', 'ann']) {
    let files = []; try { files = readdirSync(join(WAV, d)).sort(); } catch { /* not rendered yet */ }
    for (const f of files) {
      if (!re.test(`${d}/${f}`)) continue;
      const w = readWav(join(WAV, d, f)), m = measure(w.channels, w.rate);
      const key = `${d}/${f.replace(/(_\d+)?\.wav$/, '')}`;
      if (perFile) groups.set(`${d}/${f}`, [m]); else (groups.get(key) ?? groups.set(key, []).get(key)).push(m);
    }
  }
  const rng2 = (a, f, dg = 0) => { const lo = Math.min(...a.map(f)), hi = Math.max(...a.map(f)); return lo.toFixed(dg) === hi.toFixed(dg) ? lo.toFixed(dg) : `${lo.toFixed(dg)}..${hi.toFixed(dg)}`; };
  console.log('name | n | ms | peak | rms150 | rms | centroid | att ms | head ms | <200Hz % | 2-5k %');
  let total = 0;
  for (const [k, a] of groups) {
    total += a.reduce((s, m) => s + m.dur, 0);
    console.log([k, a.length + (a[0].ch > 1 ? 'st' : ''), rng2(a, (m) => m.dur * 1000), rng2(a, (m) => m.peak, 1), rng2(a, (m) => m.rms150), rng2(a, (m) => m.rms), rng2(a, (m) => m.cen), rng2(a, (m) => m.att, 1), rng2(a, (m) => m.head, 1), rng2(a, (m) => m.lo * 100), rng2(a, (m) => m.pain * 100)].join(' | '));
  }
  console.log(`total ${total.toFixed(1)} s`);
}
