// Voice laboratory: a small vocoder in the style of WORLD (spectral envelope + pitch + noise share), fed either by
// flite / espeak-ng speech or by formant tables. Pitch, timing, formants, breath and growl are free.
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, P, rng, hash, clamp, fft, env as envPts } from './dsp.js';
import { readWav } from './wav.js';

const TAU = Math.PI * 2, N = 2048, H = N / 2, BIN = SR / N;
const TTS = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../.work/sfx/tts');

// ---------------------------------------------------------------- raw speech

/** flite or espeak speech. spec: { v: 'rms' | 'awb' | 'slt' | 'kal16' | 'espeak:de', text } or { v, ph: 'arpabet phones' }. */
export function tts({ v = 'rms', text = '', ph = '', speed = 1, args = [] }) {
  mkdirSync(TTS, { recursive: true });
  const id = hash(JSON.stringify([v, text, ph, speed, args])).toString(36), wav = join(TTS, id + '.wav'), js = join(TTS, id + '.json');
  if (!existsSync(wav) || !existsSync(js)) {
    let phones = []; const tmp = join(TTS, `${id}.${process.pid}.tmp`); // several blocks may render at once
    if (v.startsWith('espeak:')) execFileSync('espeak-ng', ['-v', v.slice(7), '-s', String(Math.round(150 * speed)), ...args, '-w', tmp, text]);
    else {
      const out = execFileSync('flite', ['-voice', v, '--setf', `duration_stretch=${(1 / speed).toFixed(3)}`, ...args, '-psdur', ...(ph ? ['-p', ph] : ['-t', text]), '-o', tmp], { encoding: 'utf8' });
      let a = 0; phones = out.trim().split(/\s+/).map((s) => { const [p, e] = s.split(':'), o = { p, a, b: +e }; a = +e; return o; });
    }
    writeFileSync(js, JSON.stringify(phones)); renameSync(tmp, wav);
  }
  const w = readWav(wav);
  return { x: w.channels[0], sr: w.rate, phones: JSON.parse(readFileSync(js, 'utf8')) };
}

const VOICELESS = new Set(['p', 't', 'k', 'f', 'th', 's', 'sh', 'hh', 'ch', 'pau', 'cl', 'h#']);
const HALF = new Set(['v', 'dh', 'z', 'zh', 'jh']);
const STOPS = new Set(['p', 't', 'k', 'b', 'd', 'g', 'ch', 'jh']);
export const isVowel = (p) => /^(aa|ae|ah|ao|aw|ax|axr|ay|eh|el|em|en|er|ey|ih|iy|ow|oy|uh|uw)$/.test(p);
const smooth = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- analysis

/** Frames of log envelope on the output grid, pitch and voicing. */
export function analyse({ x, sr, phones = [] }, { f0min = 70, f0max = 260, hop = 0.004, vth = 0.55 } = {}) {
  const n = x.length, F = Math.max(1, Math.floor(n / sr / hop)), f0 = new Float32Array(F), v = new Float32Array(F), cls = new Uint8Array(F), envs = [];
  const lmin = Math.floor(sr / f0max), lmax = Math.ceil(sr / f0min), W = lmax * 2;
  // low-passed copy for the pitch detector
  const y = new Float32Array(n); { let s = 0, s2 = 0; const c = Math.exp(-TAU * 900 / sr); for (let i = 0; i < n; i++) { s = x[i] + (s - x[i]) * c; s2 = s + (s2 - s) * c; y[i] = s2; } }
  let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(x[i]));
  for (let k = 0; k < F; k++) {
    const c = Math.round(k * hop * sr), a = c - (W >> 1) - (lmax >> 1); let best = 0, bl = 0; const rr = new Float32Array(lmax + 1);
    let e0 = 1e-9; for (let i = 0; i < W; i += 2) { const q = y[a + i] ?? 0; e0 += q * q; }
    for (let l = lmin; l <= lmax; l++) {
      let s = 0, e1 = 1e-9; for (let i = 0; i < W; i += 2) { const q = y[a + i + l] ?? 0; s += (y[a + i] ?? 0) * q; e1 += q * q; }
      rr[l] = s / Math.sqrt(e0 * e1); if (rr[l] > best) { best = rr[l]; bl = l; }
    }
    for (let l = lmin + 1; l < bl * 0.7; l++) if (rr[l] > best * 0.92 && rr[l] >= rr[l - 1] && rr[l] >= rr[l + 1]) { bl = l; break; }
    f0[k] = bl ? sr / bl : 0; v[k] = e0 / (W / 2) < (top * 0.004) ** 2 ? 0 : best;
  }
  let pi = 0;
  for (let k = 0; k < F; k++) {
    const t = k * hop;
    if (phones.length) {
      while (pi < phones.length - 1 && t >= phones[pi].b) pi++;
      const p = phones[pi].p; cls[k] = VOICELESS.has(p) ? 0 : HALF.has(p) ? 1 : 2;
    } else cls[k] = v[k] > vth ? 2 : v[k] > vth * 0.75 ? 1 : 0;
  }
  // median of the pitch over voiced frames
  const med = Float32Array.from(f0);
  for (let k = 0; k < F; k++) { const w = []; for (let j = -4; j <= 4; j++) if (k + j >= 0 && k + j < F && cls[k + j]) w.push(f0[k + j]); if (w.length) med[k] = w.sort((p, q) => p - q)[w.length >> 1]; }
  const M = 1024, HM = M / 2, bin = sr / M;
  for (let k = 0; k < F; k++) {
    const voiced = cls[k] > 0 && med[k] > 0, f = voiced ? Math.max(f0min, med[k]) : 420, half = Math.min(HM - 1, Math.round(1.5 * sr / f)), c = Math.round(k * hop * sr);
    const re = new Float64Array(M), im = new Float64Array(M); let we = 0, dc = 0, ws = 0;
    for (let i = -half; i <= half; i++) { const w = 0.5 + 0.5 * Math.cos(Math.PI * i / half); dc += w * (x[c + i] ?? 0); ws += w; }
    dc /= ws;
    for (let i = -half; i <= half; i++) { const w = 0.5 + 0.5 * Math.cos(Math.PI * i / half); re[i + half] = w * ((x[c + i] ?? 0) - dc); we += w * w; }
    fft(re, im);
    const pw = new Float64Array(HM + 1); for (let b = 0; b <= HM; b++) pw[b] = (re[b] * re[b] + im[b] * im[b]) / we + 1e-12;
    // fill below the first harmonic, then smooth over 2/3 f0
    const b0 = Math.round(f / bin); if (voiced) for (let b = 0; b < b0; b++) pw[b] = Math.max(pw[b], pw[b0]);
    const cum = new Float64Array(HM + 2); for (let b = 0; b <= HM; b++) cum[b + 1] = cum[b] + pw[b];
    const hw = Math.max(0.5, f / 3 / bin), L = new Float64Array(M), z = new Float64Array(M);
    for (let b = 0; b <= HM; b++) { const lo = clamp(Math.round(b - hw), 0, HM), hi = clamp(Math.round(b + hw), 0, HM); L[b] = Math.log((cum[hi + 1] - cum[lo]) / (hi - lo + 1)); if (b > 0 && b < HM) L[M - b] = L[b]; }
    fft(L, z);
    for (let q = 0; q < M; q++) { const tq = Math.min(q, M - q) / sr, u = Math.PI * f * tq, s = u < 1e-6 ? 1 : Math.sin(u) / u; L[q] = (L[q] / M) * s * (voiced ? 1.18 - 0.18 * Math.cos(2 * u) : 1); z[q] = 0; }
    fft(L, z);
    // to the output grid, with a plausible top octave where the source has none
    const o = new Float32Array(H + 1), cut = Math.min(sr * 0.46, 15000), bc = Math.floor(cut / bin); let edge = 0; for (let b = bc - 30; b <= bc; b++) edge += L[b] / 31;
    for (let b = 0; b <= H; b++) {
      const ff = b * BIN;
      if (ff < cut) { const q = ff / bin, i0 = Math.floor(q); o[b] = 0.5 * (L[i0] + (L[Math.min(HM, i0 + 1)] - L[i0]) * (q - i0)); }
      else o[b] = 0.5 * edge - (ff - cut) / 1000 * (cls[k] === 2 ? 0.28 : 0.1);
    }
    envs.push(o);
  }
  return { hop, F, dur: F * hop, f0: med, cls, env: envs, phones };
}

// ---------------------------------------------------------------- synthesis

const noiseShareV = (f) => 0.04 + 0.5 * smooth((f - 3200) / 6000), noiseShareH = (f) => 0.12 + 0.8 * smooth((f - 700) / 2200);

/**
 * Pulse by pulse synthesis. frame(tIn) must return { L: log envelope, vo: voicing 0..1, half: 0..1 }.
 * dur output seconds; map(tOut) -> tIn; f0(tOut) -> Hz; warp scales formants of voiced sounds, warpU of noise.
 * growl: 0..1 period doubling and roughness, breath: extra noise share, jitter/shimmer: random share.
 * shout: dB of effort (flatter spectrum, more 1 to 4 kHz), eqf(f) -> additional log gain.
 */
export function synth({ dur, frame, map = (t) => t, f0, warp = 1, warpU = null, growl = 0, growlDiv = 2, rough = 28, breath = 0, jitter = 0.008, shimmer = 0.04, shout = 0, eqf = null, amp = 1, whisper = 0, flat = 0 }, r) {
  const total = Math.round(dur * SR), out = new Float32Array(total + N), A = P(amp), G = P(growl), B = P(breath), W = P(warp), WH = P(whisper), SH = P(shout);
  const lre = new Float64Array(N), lim = new Float64Array(N), nre = new Float64Array(N), nim = new Float64Array(N);
  const sv = new Float32Array(H + 1), sh = new Float32Array(H + 1), se = new Float32Array(H + 1), eqs = new Float32Array(H + 1);
  for (let b = 0; b <= H; b++) { const f = b * BIN; sv[b] = noiseShareV(f); sh[b] = noiseShareH(f); se[b] = (smooth((f - 500) / 1400) - 0.8 * smooth((f - 4200) / 5000)) * Math.LN10 / 20; eqs[b] = eqf ? eqf(f) : 0; }
  let t = 0, k = 0, gauss = 0; const rp = r.range(0, 9);
  while (t < dur) {
    const i = Math.round(t * SR), fr = frame(clamp(map(t), 0, 1e9)), un = fr.vo < 0.5;
    const g = G(i), f = un ? 260 : Math.max(20, f0(t) * (1 + jitter * r.bi() + g * 0.05 * r.bi())), T = SR / f, w = un ? (warpU ?? W(i)) : W(i);
    // log envelope with warping, effort, eq
    for (let b = 0; b <= H; b++) {
      const q = Math.min(H, b / w), i0 = Math.floor(q), a = fr.L[i0], c = fr.L[Math.min(H, i0 + 1)];
      let L = a + (c - a) * (q - i0); if (flat) L *= 1 - flat;
      L += eqs[b] + (un ? 0 : SH(i) * se[b]);
      lre[b] = L; lim[b] = 0; if (b > 0 && b < H) { lre[N - b] = L; lim[N - b] = 0; }
    }
    fft(lre, lim);
    lre[0] /= N; lre[H] /= N; lim.fill(0); for (let q = 1; q < H; q++) { lre[q] *= 2 / N; lre[N - q] = 0; }
    fft(lre, lim); // now the complex log spectrum of the minimum phase response
    nre.fill(0); nim.fill(0); const nl = Math.min(N / 2, Math.round(T)), nlv = Math.max(8, nl);
    for (let q = 0; q < nlv; q++) { gauss = (r() + r() + r() - 1.5) * 2; nre[q] = gauss * (un ? 1 : 1.5 * Math.exp(-q / nlv * 1.4)); }
    fft(nre, nim);
    const odd = k % growlDiv !== 0, am = A(i) * (1 + shimmer * r.bi()) * (1 + g * (odd ? -0.62 : 0.3)) * (1 - g * 0.35 * (0.5 + 0.5 * Math.sin(TAU * (rough * t + rp))) ), sT = Math.sqrt(T), wh = WH(i);
    const fracT = (t * SR) - i, br = B(i);
    for (let b = 0; b <= H; b++) {
      const m = Math.exp(Math.min(20, lre[b])) * am, ph = lim[b] - TAU * b * fracT / N, hr = m * Math.cos(ph), hi = m * Math.sin(ph);
      let a = un ? 1 : fr.half > 0 ? sv[b] + (sh[b] - sv[b]) * fr.half : sv[b];
      a = Math.min(1, a + (1 - a) * br * (0.25 + 0.75 * smooth((b * BIN - 300) / 2500)) + g * 0.12); if (wh) a = a + (1 - a) * wh;
      const pe = un ? 0 : Math.sqrt(Math.max(0, 1 - a * a)) * sT, er = pe + a * nre[b], ei = a * nim[b];
      const yr = hr * er - hi * ei, yi = hr * ei + hi * er;
      lre[b] = yr; lim[b] = -yi; if (b > 0 && b < H) { lre[N - b] = yr; lim[N - b] = yi; }
    }
    lre[0] = 0; lim[0] = 0; lim[H] = 0;
    fft(lre, lim);
    for (let q = 0; q < N; q++) { const s = i + q; if (s < out.length) out[s] += lre[q] / N * (q > N - 200 ? (N - q) / 200 : 1); }
    t += (T * (1 + (odd ? g * 0.1 : -g * 0.1))) / SR; k++;
  }
  return out;
}

/** Frame reader for analysed speech, linear interpolation in time. */
export function reader(A) {
  const L = new Float32Array(H + 1);
  return (t) => {
    const q = clamp(t / A.hop, 0, A.F - 1.001), i = Math.floor(q), u = q - i, a = A.env[i], b = A.env[i + 1] ?? a, c = A.cls[i], d = A.cls[i + 1] ?? c;
    for (let k = 0; k <= H; k++) L[k] = a[k] + (b[k] - a[k]) * u;
    const cc = u < 0.5 ? c : d;
    return { L, vo: cc > 0 ? 1 : 0, half: cc === 1 ? 1 : 0 };
  };
}

/**
 * Say something. spec: tts spec plus
 *  vowels: [[startHz, endHz, stretch], ...] one entry per vowel (missing ones repeat the last), or pitch(u, t) -> Hz
 *  cons: stretch of other sounds, gap: stretch of pauses inside
 */
export function say(spec, r) {
  const raw = tts(spec), A = analyse(raw, { f0min: spec.f0min ?? 70, f0max: spec.f0max ?? 260, vth: spec.vth ?? 0.55 }), ph = raw.phones;
  const seg = []; let vi = 0; const tg = [];
  const list = ph.length ? ph : [{ p: 'aa', a: 0, b: A.dur }];
  let first = 0, last = list.length - 1; while (first < last && list[first].p === 'pau') first++; while (last > first && list[last].p === 'pau') last--;
  let to = 0; seg.push([0, Math.max(0, list[first].a - 0.004)]);
  for (let k = first; k <= last; k++) {
    const q = list[k], d = q.b - q.a; let s = q.p === 'pau' ? spec.gap ?? 0.5 : STOPS.has(q.p) ? Math.min(1.1, spec.cons ?? 1) : spec.cons ?? 1;
    if (isVowel(q.p)) { const V = spec.vowels?.[Math.min(vi, spec.vowels.length - 1)]; if (V) { s = V[2] ?? 1; tg.push([to + d * s * 0.12, V[0]], [to + d * s * 0.5, V[3] ?? (V[0] + V[1]) / 2], [to + d * s, V[1]]); } vi++; }
    to += d * s; seg.push([to, q.b]);
  }
  const dur = to, tail = 0.05;
  const map = (t) => { let k = 1; while (k < seg.length - 1 && t > seg[k][0]) k++; const [t0, a] = seg[k - 1], [t1, b] = seg[k]; return t >= t1 ? b + (t - t1) : a + (b - a) * (t - t0) / Math.max(1e-6, t1 - t0); };
  let f0 = spec.pitch ? (t) => spec.pitch(t / dur, t) : null;
  if (!f0) {
    const pts = envPts(Math.ceil((dur + tail) * 500), tg.map(([t, f]) => [t * 500 / SR, f])); const vib = spec.vib ?? [0, 5];
    f0 = (t) => pts[Math.min(pts.length - 1, Math.floor(t * 500))] * (1 + vib[0] * Math.sin(TAU * vib[1] * t) * smooth((t / dur - 0.4) * 2.5));
  }
  // growl grows while a vowel is held, so that words start clean
  const held = (t) => { for (let k = 0; k + 2 < tg.length; k += 3) { const a = tg[k][0], b = tg[k + 2][0]; if (t >= a && t < b + 0.02) return smooth((t - a) / Math.max(0.06, (b - a) * 0.5)); } return 0; };
  const growl = spec.growlHeld && typeof spec.growl === 'number' ? (t) => spec.growl * (0.25 + 0.75 * held(t)) : spec.growl;
  const x = synth({ ...spec, growl, dur: dur + tail, map, frame: reader(A), f0: (t) => f0(t) * (spec.tr ?? 1) }, r);
  return { x, dur, phones: list.slice(first, last + 1).map((q, k) => ({ p: q.p, t: seg[k][0] })), map, f0 };
}

// ---------------------------------------------------------------- formant tables

/** Formants of an adult man: F1 F2 F3, plus nasal share. */
export const VOWEL = {
  i: [280, 2250, 2950], I: [390, 1950, 2550], e: [450, 2000, 2550], E: [570, 1780, 2450], ae: [700, 1650, 2400], a: [760, 1300, 2500], A: [740, 1080, 2440],
  O: [580, 860, 2400], o: [440, 780, 2350], U: [430, 1020, 2240], u: [310, 780, 2250], V: [640, 1190, 2400], '@': [500, 1480, 2480], er: [480, 1300, 1700], y: [270, 1780, 2250], oe: [420, 1500, 2250],
  m: [240, 1050, 2200, 1], n: [250, 1450, 2450, 1], N: [260, 1900, 2300, 1], l: [340, 1050, 2700], r: [350, 1100, 1480], w: [300, 640, 2200], j: [270, 2200, 3000],
};

function formantEnv(F1, F2, F3, nas, { tilt = 0, scale = 1, bw = 1, sing = 0 } = {}) {
  const L = new Float32Array(H + 1), fs = [F1, F2, F3, 3500, 4500, 5600, 6900], bs = [70, 95, 130, 210, 280, 420, 600];
  for (let b = 0; b <= H; b++) {
    const f = Math.max(10, b * BIN) / scale, fp = Math.min(f, 5300); let s = 0; // the sum of poles is held above 5.3 kHz
    for (let k = 0; k < fs.length; k++) { const u = fp / fs[k], d = bs[k] * bw * (nas && k < 3 ? 2 : 1) / fs[k]; s -= 0.5 * Math.log((1 - u * u) ** 2 + (u * d) ** 2 + 1e-9); }
    if (f > 5300) s -= 1.6 * Math.log(f / 5300);
    if (nas) { const u = f / 950, a = (1 - u * u) ** 2 + (u * 0.5) ** 2, z = f / 270; s += nas * (0.5 * Math.log(a / ((1 + u * u) ** 2) + 1e-3) - 0.35 * Math.log((1 - z * z) ** 2 * 0.05 + 1)); }
    // glottal slope and radiation: about -6 dB/oct, softer voices fall faster
    s -= (0.5 + tilt * 0.5) * Math.log(1 + (f / 400) ** 2);
    if (sing) s += sing * Math.exp(-(((f - 2900) / 500) ** 2));
    L[b] = s - 3.2;
  }
  return L;
}

/**
 * Formant voice. path: [[t, vowel, level?], ...] (vowel names of VOWEL or [F1, F2, F3, nasal]); f0: [[t, Hz], ...];
 * amp: [[t, g], ...]; noise: [[t, share]] (1 = whispered / h); rest as in synth().
 */
export function vocal({ dur, path, f0, amp, noise = [[0, 0]], size = 1, tilt = 0, bw = 1, sing = 0, vib = [0, 5.5], tr = 1, ...rest }, r) {
  const F = path.map(([t, v]) => [t, Array.isArray(v) ? v : VOWEL[v]]), RATE = 500, n = Math.ceil(dur * RATE) + 2;
  const curve = (pts) => envPts(n, pts.map(([t, v, c]) => (c === undefined ? [t * RATE / SR, v] : [t * RATE / SR, v, c])));
  const c1 = curve(F.map(([t, v]) => [t, v[0]])), c2 = curve(F.map(([t, v]) => [t, v[1]])), c3 = curve(F.map(([t, v]) => [t, v[2]])), cn = curve(F.map(([t, v]) => [t, v[3] ?? 0]));
  const pf = curve(f0.map(([t, q, ...c]) => [t, q * tr, ...c])), pa = curve(amp), pn = curve(noise), at = (a, t) => { const q = clamp(t * RATE, 0, n - 1.001), i = Math.floor(q); return a[i] + (a[i + 1] - a[i]) * (q - i); };
  const cache = new Map();
  const frame = (t) => { const key = Math.round(t * 250); let L = cache.get(key); if (!L) { L = formantEnv(at(c1, t), at(c2, t), at(c3, t), at(cn, t), { tilt, scale: 1 / size, bw, sing }); cache.set(key, L); } return { L, vo: 1, half: 0 }; };
  return synth({ ...rest, dur, frame, f0: (t) => at(pf, t) * (1 + vib[0] * Math.sin(TAU * vib[1] * t)), amp: (t) => at(pa, t), whisper: (t) => at(pn, t) }, r).slice(0, Math.round(dur * SR) + 1600);
}

export { envPts, smooth, rng };
