// Is everything there and clean? Every name of src/audio/names.ts (music has its own tool), every file, total size;
// then each MP3 is decoded: true peak, DC, clicks at the ends, loop points and loop seams. usage: node check.js
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'), OUT = join(ROOT, 'public/audio');
const LIMIT_MB = 5, DIRS = ['sfx', 'voice', 'ann'];
const { SFX, VOICE_SETS, VOICE_LINES, ANNOUNCER } = await import(join(ROOT, 'src/audio/names.ts'));
const man = JSON.parse(readFileSync(join(OUT, 'sfx.json'), 'utf8')), bad = [], jobs = [];
const want = (name, e) => {
  if (!e?.files?.length) return bad.push(`${name}: not in the manifest`);
  for (const f of e.files) if (existsSync(join(OUT, f))) jobs.push([e, f]); else bad.push(`${name}: file ${f} is missing`);
};
for (const n of SFX) want(n, man.sfx[n]);
const speech = Object.keys(man.voices).length + Object.keys(man.announcer).length > 0; // without speech (see encode.js) nothing is missing
if (speech) for (const s of VOICE_SETS) for (const l of VOICE_LINES) want(`voice ${s}/${l}`, man.voices[s]?.[l]);
if (speech) for (const l of Object.keys(ANNOUNCER)) want(`announcer ${l}`, man.announcer[l]);
for (const n of Object.keys(man.sfx)) if (!SFX.includes(n)) bad.push(`${n}: in the manifest, but the game does not know it`);
const used = new Set(jobs.map(([, f]) => f));
let bytes = statSync(join(OUT, 'sfx.json')).size;
for (const d of DIRS) for (const f of readdirSync(join(OUT, d))) { bytes += statSync(join(OUT, d, f)).size; if (!used.has(`${d}/${f}`)) bad.push(`${d}/${f}: nobody uses it`); }
if (bytes > LIMIT_MB * 1e6) bad.push(`${(bytes / 1e6).toFixed(2)} MB, the limit is ${LIMIT_MB} MB`);

/** MP3 -> channels of samples, with the decoder the browsers use. */
const decode = (f) => new Promise((res) => {
  const p = spawn('nice', ['-n', '10', 'ffmpeg', '-v', 'error', '-i', join(OUT, f), '-c:a', 'pcm_f32le', '-f', 'wav', 'pipe:1'], { stdio: ['ignore', 'pipe', 'ignore'] }), c = [];
  p.stdout.on('data', (d) => c.push(d));
  p.on('close', (code) => {
    const b = Buffer.concat(c), at = b.indexOf('data') + 8; if (code || at < 44) return res(null);
    const ch = b.readUInt16LE(22), rate = b.readUInt32LE(24), n = Math.floor((b.length - at) / 4 / ch);
    res({ rate, ch: Array.from({ length: ch }, (_, k) => Float32Array.from({ length: n }, (_, i) => b.readFloatLE(at + 4 * (i * ch + k)))) });
  });
});
const K = 24, H = [0.25, 0.5, 0.75].map((q) => Array.from({ length: 2 * K }, (_, i) => { const t = i - K + 1 - q; return Math.sin(Math.PI * t) / (Math.PI * t) * (0.5 + 0.5 * Math.cos(Math.PI * t / K)); }));
/** Peak between the samples as well (4x oversampling around the loud ones). */
const truePeak = (x) => {
  let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); let m = pk;
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > pk * 0.7) for (const h of H) { let s = 0; for (let k = 0; k < 2 * K; k++) s += (x[i + k - K + 1] ?? 0) * h[k]; m = Math.max(m, Math.abs(s)); }
  return m;
};
const dB = (v) => 20 * Math.log10(v + 1e-9), max = { tp: [-99, ''], dc: [0, ''], start: [0, ''], end: [0, ''] }, seams = [];
const note = (k, v, f) => { if (v > max[k][0]) max[k] = [v, f]; };
let i = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (i < jobs.length) {
    const [e, f] = jobs[i++], w = await decode(f); if (!w) { bad.push(`${f}: does not decode`); continue; }
    for (const x of w.ch) {
      const n = x.length, dc = Math.abs(x.reduce((s, v) => s + v, 0) / n), tp = dB(truePeak(x)), start = e.loop ? 0 : Math.abs(x[0]), end = e.loop ? 0 : Math.max(...x.subarray(n - 3).map(Math.abs));
      note('tp', tp, f); note('dc', dc, f); note('start', start, f); note('end', end, f);
      if (tp > -1) bad.push(`${f}: true peak ${tp.toFixed(2)} dBFS`); if (dc > 0.004) bad.push(`${f}: DC ${dc.toFixed(4)}`); // a step at the start is a click unless the attack of the sound itself follows within 5 ms and is four times as high
      if (start > 0.02 && start > 0.25 * x.subarray(0, Math.round(0.005 * w.rate)).reduce((m, v) => Math.max(m, Math.abs(v)), 0)) bad.push(`${f}: starts with a step of ${start.toFixed(3)}`); if (end > 0.01) bad.push(`${f}: ends with a step of ${end.toFixed(3)}`);
      if (e.loop) {
        const a = Math.round(e.loopStart * w.rate), b = Math.round(e.loopEnd * w.rate), m = Math.round(0.02 * w.rate);
        if (!(a >= 0 && b > a && b <= n)) { bad.push(`${f}: loop ${e.loopStart}..${e.loopEnd} s is outside the file (${(n / w.rate).toFixed(2)} s)`); continue; }
        // 20 ms on both sides of the seam must be the same sound (MP3 noise alone makes up to -15 dB), and no jump at the seam itself
        let d = 0, p = 0; for (let k = -m; k < m; k++) { d += (x[b + k] - x[a + k]) ** 2; p += x[a + k] ** 2; }
        let h = 0; for (let k = a - m; k < a + m; k++) h += (x[k] - x[k - 1]) ** 2;
        const q = 10 * Math.log10(d / p + 1e-9), jump = Math.abs(x[a] - x[b - 1]) / Math.sqrt(h / (2 * m)); seams.push(`${f.slice(4, -4)} ${q.toFixed(0)} dB, jump ${jump.toFixed(1)}`);
        if (q > -12) bad.push(`${f}: the seam differs by ${q.toFixed(1)} dB`); if (jump > 4) bad.push(`${f}: click at the seam, ${jump.toFixed(1)} times the usual step`);
      }
    }
  }
}));
console.log(`names: ${SFX.length} sfx, ${VOICE_SETS.length} x ${VOICE_LINES.length} voices, ${Object.keys(ANNOUNCER).length} announcer; ${jobs.length} files, ${(bytes / 1e6).toFixed(2)} MB of ${LIMIT_MB}`);
console.log(`worst true peak ${max.tp[0].toFixed(2)} dBFS (${max.tp[1]}), DC ${max.dc[0].toFixed(4)} (${max.dc[1]}), first sample ${max.start[0].toFixed(3)} (${max.start[1]}), last samples ${max.end[0].toFixed(4)} (${max.end[1]})`);
console.log(`loop seams (difference against the signal, jump against the usual step): ${seams.join('; ')}`);
console.log(bad.length ? `${bad.length} PROBLEMS\n  ${bad.slice(0, 25).join('\n  ')}${bad.length > 25 ? '\n  ...' : ''}` : 'all good'); process.exitCode = bad.length ? 1 : 0;
