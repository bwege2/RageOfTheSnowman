// Turns finished music tracks into game music: finds a seamless loop, sets the loudness, writes MP3s and the manifest.
//   node tools/audio/music.mjs [slot ...]        sources: .work/musik/<slot>.(wav|flac|mp3|ogg|opus|m4a|aif|aiff)
// Optional .work/musik/plan.json for wishes, all fields optional, times in seconds of the source file:
//   { "boss": { "file": "my song.wav", "from": 0, "start": 12.5, "end": 96.2, "gain": 1, "bpm": 140 } }
// Result: public/audio/music/<slot>.mp3 and public/audio/music.json. Names and other metadata are removed from the files.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fft } from './sfx/lib/dsp.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = process.env.MUSIC_SRC ?? join(ROOT, '.work/musik'), PUB = process.env.MUSIC_OUT ?? join(ROOT, 'public/audio');
const SLOTS = ['title', 'shop', 'training', 'yard', 'market', 'factory', 'summit', 'boss', 'sun', 'ruprecht', 'victory', 'gameover', 'pylon'];
const STINGS = new Set(['victory', 'gameover']);
/** who steps in when a slot has no track of its own (first one that exists) */
const STAND_IN = {
  title: ['yard', 'market', 'boss'], shop: ['training', 'title', 'market'], training: ['shop', 'title', 'yard'],
  yard: ['market', 'factory', 'title'], market: ['yard', 'summit', 'title'], factory: ['summit', 'yard', 'boss'], summit: ['factory', 'market', 'boss'],
  boss: ['ruprecht', 'sun', 'factory', 'yard', 'title'], sun: ['boss', 'ruprecht', 'summit', 'title'], ruprecht: ['boss', 'sun', 'factory', 'title'], pylon: ['title', 'market', 'shop'],
};
const SR = 44100, TARGET = -16, KBIT = 160, MARGIN = 0.15;

const ff = (args, input) => { const r = spawnSync('nice', ['-n', '5', 'ffmpeg', '-hide_banner', '-nostdin', ...args], { input, maxBuffer: 1 << 30 }); if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr.toString().split('\n').slice(-4).join(' ')}`); return r; };
function decode(file) {
  const raw = ff(['-v', 'error', '-i', file, '-vn', '-map', '0:a:0', '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-']).stdout;
  const n = Math.floor(raw.length / 8), a = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + n * 8)), l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { l[i] = a[2 * i]; r[i] = a[2 * i + 1]; }
  return [l, r];
}
const cut = (s, a, b) => s.map((c) => c.slice(a, b));
/** removes silence at both ends */
function trim(s) {
  const n = s[0].length, w = Math.round(0.02 * SR), loud = (i) => { let e = 0; for (let k = i; k < Math.min(n, i + w); k++) e += s[0][k] ** 2 + s[1][k] ** 2; return e / (2 * w) > 10 ** (-58 / 10); };
  let a = 0, b = n; while (a < n && !loud(a)) a += w; while (b - w > a && !loud(b - w)) b -= w;
  return cut(s, Math.max(0, a - Math.round(0.005 * SR)), b);
}

// ---------------------------------------------------------------------------------------------- features
const WIN = 4096, HOP = 2048, BANDS = 36;
function features(x) {
  const n = Math.max(0, Math.floor((x.length - WIN) / HOP)), f = new Float32Array(n * BANDS), re = new Float64Array(WIN), im = new Float64Array(WIN), hann = new Float64Array(WIN);
  for (let i = 0; i < WIN; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WIN);
  const edge = Array.from({ length: BANDS + 1 }, (_, i) => Math.max(2 + i, Math.round((50 * (12000 / 50) ** (i / BANDS) * WIN) / SR)));
  for (let t = 0; t < n; t++) {
    for (let i = 0; i < WIN; i++) { re[i] = x[t * HOP + i] * hann[i]; im[i] = 0; }
    fft(re, im);
    for (let b = 0; b < BANDS; b++) { let e = 0; const k1 = Math.max(edge[b] + 1, edge[b + 1]); for (let k = edge[b]; k < k1; k++) e += re[k] ** 2 + im[k] ** 2; f[t * BANDS + b] = Math.log10(1e-4 + e / (k1 - edge[b])); }
  }
  return { f, n };
}
/** distance of two moments, averaged over all bands (about decades) */
const dist = (f, a, b) => { let d = 0; for (let k = 0, i = a * BANDS, j = b * BANDS; k < BANDS; k++) d += Math.abs(f[i + k] - f[j + k]); return d / BANDS; };

/** finds start and end of a loop: the second after the end has to sound like the second after the start */
function findLoop(x) {
  const { f, n } = features(x), sec = SR / HOP, before = Math.round(1.2 * sec), after = Math.round(3.2 * sec), minLen = Math.round(Math.max(18, (x.length / SR) * 0.38) * sec);
  // what "different" means in this piece: distance between random moments
  let typ = 0; for (let i = 0; i < 2000; i++) typ += dist(f, (i * 7919) % n, (i * 104729 + 31) % n); typ /= 2000;
  let best = null;
  for (let lag = minLen; lag < n - after; lag++) {
    const m = n - lag; let sum = 0; const d = new Float32Array(m);
    for (let t = 0; t < m; t++) d[t] = dist(f, t, t + lag);
    const w = before + after;
    for (let t = 0; t < Math.min(w, m); t++) sum += d[t];
    for (let t = w; t <= m; t++) { const q = sum / w / typ, score = q - 0.10 * (lag / n); if (!best || score < best.score) best = { score, q, a: t - w + before, b: t - w + before + lag }; if (t < m) sum += d[t] - d[t - w]; }
  }
  if (!best) return null;
  // exact to the sample
  const a = best.a * HOP, b0 = best.b * HOP, len = Math.round(0.5 * SR), pre = Math.min(a, Math.round(0.1 * SR)), R = Math.round(0.07 * SR);
  let top = { c: -2, o: 0 };
  const at = (o, step) => { let xy = 0, xx = 1e-9, yy = 1e-9; for (let i = 0; i < len; i += step) { const u = x[a - pre + i], v = x[b0 + o - pre + i] ?? 0; xy += u * v; xx += u * u; yy += v * v; } return xy / Math.sqrt(xx * yy); };
  for (let o = -R; o <= R; o += 2) { const c = at(o, 4); if (c > top.c) top = { c, o }; }
  for (let o = top.o - 3; o <= top.o + 3; o++) { const c = at(o, 1); if (c >= top.c) top = { c, o }; }
  return { a, b: b0 + top.o, q: best.q, corr: top.c };
}
function tempo(x) {
  const hop = 512, n = Math.floor(x.length / hop), e = new Float32Array(n); let last = 0;
  for (let t = 0; t < n; t++) { let s = 0; for (let i = 0; i < hop; i++) s += x[t * hop + i] ** 2; const l = Math.log10(1e-6 + s); e[t] = Math.max(0, l - last); last = l; }
  let best = [0, 0]; for (let bpm = 70; bpm < 190; bpm += 0.5) { const p = (60 / bpm) * (SR / hop); let s = 0, c = 0; for (const k of [1, 2, 4]) for (let t = 0; t + p * k + 1 < n; t += 1) { const q = t + p * k, i = Math.floor(q), v = e[i] + (e[i + 1] - e[i]) * (q - i); s += e[t] * v; c++; } s /= c; if (s > best[1]) best = [bpm, s]; }
  return best[0];
}

// ---------------------------------------------------------------------------------------------- output
const raw = (s) => { const b = new Float32Array(s[0].length * 2); for (let i = 0; i < s[0].length; i++) { b[2 * i] = s[0][i]; b[2 * i + 1] = s[1][i]; } return Buffer.from(b.buffer); };
const IN = ['-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-'];
function loudness(s) {
  const t = ff([...IN, '-af', 'ebur128=peak=true', '-f', 'null', '-'], raw(s)).stderr.toString(), sum = t.slice(t.lastIndexOf('Summary'));
  return { i: Number(sum.match(/I:\s+(-?[\d.]+) LUFS/)?.[1] ?? -23), tp: Number(sum.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1] ?? -3) };
}
function encode(s, gain, file) { ff([...IN, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.87:attack=3:release=60:level=false`, '-v', 'error', '-c:a', 'libmp3lame', '-b:a', `${KBIT}k`, '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', '-y', file], raw(s)); }
const fade = (s, at, len, dir) => { for (const c of s) for (let i = 0; i < len; i++) { const k = at + i; if (k >= 0 && k < c.length) c[k] *= dir > 0 ? i / len : 1 - i / len; } };

const plan = existsSync(join(SRC, 'plan.json')) ? JSON.parse(readFileSync(join(SRC, 'plan.json'), 'utf8')) : {};
const files = existsSync(SRC) ? readdirSync(SRC).filter((f) => /\.(wav|flac|mp3|ogg|opus|m4a|aiff?)$/i.test(f)) : [];
const source = (slot) => plan[slot]?.file ?? files.find((f) => f.replace(/\.[^.]+$/, '').toLowerCase() === slot);
const manFile = join(PUB, 'music.json'), man = {}, old = existsSync(manFile) ? JSON.parse(readFileSync(manFile, 'utf8')) : {};
const only = process.argv.slice(2).filter((a) => SLOTS.includes(a));
mkdirSync(join(PUB, 'music'), { recursive: true });

for (const slot of SLOTS) {
  const src = source(slot); if (!src) continue;
  const own = old[slot]?.file === `music/${slot}.mp3` && existsSync(join(PUB, 'music', `${slot}.mp3`));
  if (only.length && !only.includes(slot) && own) { man[slot] = old[slot]; continue; }
  const p = plan[slot] ?? {}, out = join(PUB, 'music', `${slot}.mp3`);
  let s = decode(join(SRC, src)); if (p.from) s = cut(s, Math.round(p.from * SR), s[0].length);
  const lead = p.start === undefined ? 0 : 1; if (!lead) s = trim(s);
  const dur = s[0].length / SR, off = p.from ?? 0; let note;
  if (STINGS.has(slot)) {
    const n = Math.min(s[0].length, Math.round((p.end ?? 14) * SR)); s = cut(s, 0, n); if (n / SR > 13.9) fade(s, n - SR * 2, SR * 2, -1);
    const l = loudness(s), g = TARGET + 1 - l.i; encode(s, g, out);
    man[slot] = { file: `music/${slot}.mp3`, bpm: p.bpm ?? 120, gain: p.gain ?? 1 }; note = `jingle ${(n / SR).toFixed(1)} s`;
    console.log(`${slot.padEnd(9)} ${src}: ${note}, ${l.i} LUFS -> ${TARGET + 1}`); continue;
  }
  const mono = new Float32Array(s[0].length); for (let i = 0; i < mono.length; i++) mono[i] = (s[0][i] + s[1][i]) / 2;
  let a, b, xf;
  const hit = p.end === undefined ? findLoop(mono) : null;
  if (p.end !== undefined) { a = Math.round(((p.start ?? 0) - off) * SR); b = Math.round((p.end - off) * SR); xf = 0.03; note = 'loop points by hand'; }
  else if (hit && hit.q < 0.42) { a = hit.a; b = hit.b; xf = hit.corr > 0.6 ? 0.03 : 0.12; note = `loop found, difference ${(100 * hit.q).toFixed(0)} %, waveform match ${hit.corr.toFixed(2)}`; }
  else { // nothing repeats: run the end into the beginning
    xf = Math.min(3, dur * 0.08); a = Math.round(xf * SR); b = s[0].length; note = `no repetition found (best ${hit ? (100 * hit.q).toFixed(0) : '-'} %), end fades into the beginning`;
  }
  const x = Math.max(16, Math.min(a, Math.round(xf * SR))), pow = xf > 0.05;
  if (a < x) a = x; b = Math.min(b, s[0].length);
  const tail = Math.round(MARGIN * SR), res = s.map((c) => {
    const o = new Float32Array(b + tail); o.set(c.subarray(0, b));
    for (let i = 0; i < x; i++) { const t = (i + 0.5) / x, u = pow ? Math.cos((t * Math.PI) / 2) : 1 - t, v = pow ? Math.sin((t * Math.PI) / 2) : t; o[b - x + i] = c[b - x + i] * u + c[a - x + i] * v; }
    for (let i = 0; i < tail; i++) o[b + i] = c[a + i] ?? 0;
    return o;
  });
  const l = loudness(cut(res, a, b)), g = TARGET - l.i; encode(res, g, out);
  const bpm = p.bpm ?? tempo(mono.subarray(a, Math.min(b, a + 60 * SR)));
  man[slot] = { file: `music/${slot}.mp3`, loopStart: +(a / SR).toFixed(5), loopEnd: +(b / SR).toFixed(5), bpm, gain: p.gain ?? 1 };
  console.log(`${slot.padEnd(9)} ${src}: ${dur.toFixed(1)} s, intro ${(a / SR).toFixed(2)} s, loop ${((b - a) / SR).toFixed(2)} s, ~${bpm} bpm, ${l.i} LUFS ${g >= 0 ? '+' : ''}${g.toFixed(1)} dB${l.tp + g > -1.2 ? ' (limited)' : ''}; ${note}`);
}
// slots without a track borrow one; only real files stay in the folder
const have = new Set(Object.keys(man));
for (const slot of SLOTS) if (!have.has(slot)) { const s = STINGS.has(slot) ? undefined : [...STAND_IN[slot], ...SLOTS.filter((k) => !STINGS.has(k))].find((k) => have.has(k)); if (s) { man[slot] = { ...man[s] }; console.log(`${slot.padEnd(9)} borrows ${s}`); } else console.log(`${slot.padEnd(9)} - silent`); }
for (const f of readdirSync(join(PUB, 'music'))) if (!Object.values(man).some((m) => m.file === `music/${f}`)) unlinkSync(join(PUB, 'music', f));
writeFileSync(manFile, `${JSON.stringify(Object.fromEntries(SLOTS.filter((k) => man[k]).map((k) => [k, man[k]])), null, 1)}\n`);
