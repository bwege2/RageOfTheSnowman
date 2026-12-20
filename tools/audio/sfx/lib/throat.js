// Shouts, syllable rows, burps, breath and chains: the raw material of all wordless voices.
import { SR, sec, mix, mul, env, decay, glide, osc, white, bp, lp, svf, sat, dust, varispeed, compress, eq, lp4, hp4, db, rms } from './dsp.js';
import { grains } from './kit.js';
import { unit, level, plate } from './kit2.js';
import { say, vocal } from './voice.js';

/** Envelope follower, normalised to 1. */
export function follow(x, rel = 0.02) {
  const o = new Float32Array(x.length), k = Math.exp(-1 / (rel * SR)); let e = 0, m = 1e-9;
  for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); e = a > e ? a : a + (e - a) * k; o[i] = e; if (e > m) m = e; }
  for (let i = 0; i < o.length; i++) o[i] /= m;
  return o;
}

/**
 * Keeps a voice audible on small speakers: the band below 230 Hz may not be louder than the middle plus `lo` dB,
 * everything above 2 kHz not softer than the middle plus `hi` dB.
 */
export function clear(x, { lo = -2, hi = -12, x1 = 230, x2 = 2000 } = {}) {
  const a = lp4(x, x1), c = hp4(x, x2), b = hp4(lp4(x, x2), x1), e = (y) => 20 * Math.log10(rms(y) + 1e-9), m = e(b);
  return mix([a, db(Math.min(0, m + lo - e(a)))], b, [c, db(Math.min(14, Math.max(0, m + hi - e(c))))]);
}

/** Voice chain: EQ, compression, dirt; the loudest 150 ms end up at `rms` dBFS. */
export function finish(x, { rms: target = -17, steps = [], drive = 0, comp = 3, bal = {} } = {}) {
  let y = clear(eq(unit(x), [['hp', 70], ...steps]), bal);
  if (comp > 1) y = compress(unit(y), { thresh: -22, ratio: comp, att: 0.004, rel: 0.08, makeup: 5 });
  if (drive) y = sat(unit(y), drive);
  return level(y, target);
}

/**
 * One shout from formants; all times relative to d. v: [[u, vowel]], f: [[u, Hz, curve?]], h: length of the
 * breathy onset, hEnd: breath at the end, a: level curve.
 */
export function shout(r, { d = 0.3, v = [[0, '@'], [0.25, 'a'], [1, 'V']], f = [[0, 130], [0.2, 190], [1, 100]], h = 0.12, hEnd = 0.3, a = null, ...o }) {
  return vocal({
    dur: d, path: v.map(([u, n]) => [u * d, n]), f0: f.map(([u, q, c]) => (c === undefined ? [u * d, q] : [u * d, q, c])),
    amp: (a ?? [[0, 0], [0.06, 0.9], [0.2, 1], [0.6, 0.75], [1, 0, 1.3]]).map(([u, q, c = 1]) => [u * d, q, c]),
    noise: [[0, 1], [h * d, 0.06], [0.6 * d, 0.08], [d, hEnd]], ...o,
  }, r);
}

/** Row of syllables. syl: [[onset, vowel(s), Hz start, Hz end, seconds, gap, level], ...]; onset: h m b g or ''. */
export function row(r, syl, { voice = {}, tailNoise = 0.45 } = {}) {
  const parts = []; let t = 0;
  for (const [on, vw, f1, f2, len, gap = 0.04, lev = 1] of syl) {
    const V = Array.isArray(vw) ? vw : [vw, vw];
    const path = on === 'm' ? [[0, 'm'], [len * 0.25, 'm'], [len * 0.4, V[0]], [len, V[1]]] : on === 'b' ? [[0, 'u'], [0.02, 'u'], [0.05, V[0]], [len, V[1]]] : on === 'g' ? [[0, 'I'], [0.03, 'I'], [0.06, V[0]], [len, V[1]]] : [[0, V[0]], [len, V[1]]];
    const x = vocal({
      dur: len, path, f0: [[0, f1 * 0.92], [len * 0.25, f1], [len, f2]], amp: [[0, 0], [on === 'b' || on === 'g' ? 0.006 : 0.02, 0.9], [len * 0.35, 1], [len * 0.8, 0.6], [len, 0]],
      noise: [[0, on === 'h' ? 1 : 0.1], [len * (on === 'h' ? 0.35 : 0.04), 0.1], [len * 0.7, 0.1], [len, tailNoise]], ...voice,
    }, r);
    parts.push([unit(x), lev, t]);
    if (on === 'b' || on === 'g') parts.push([unit(mul(bp(white(sec(0.012), r), on === 'b' ? 700 : 1900, 1), decay(sec(0.012), 0.003))), 0.3 * lev, t]);
    t += len + gap;
  }
  return mix(...parts);
}

/** Gibberish from phones (flite). mel: [[start Hz, end Hz, stretch, middle Hz], ...], one entry per vowel. */
export const gib = (r, v, ph, mel, o = {}) => say({ v, ph: `pau ${ph} pau`, vowels: mel, cons: 0.95, jitter: 0.012, f0min: v === 'slt' ? 110 : 65, f0max: v === 'slt' ? 320 : 240, ...o }, r).x;
/** Gibberish in the accent of an espeak-ng language. */
export const accent = (r, lang, text, o = {}) => say({ v: 'espeak:' + lang, text, f0min: 60, f0max: 260, ...o }, r).x;

/** The room turns: slow pitch wobble. */
export const wobble = (x, a = 0.05, f = 1.3) => varispeed(x, (t) => 1 + a * Math.sin(2 * Math.PI * f * t + 1));

/** Belch: the gullet flaps at 35 to 70 Hz while the mouth opens and closes. */
export function burp(r, d = 0.6, { f = 52, size = 1.15, wet = 1 } = {}) {
  const n = Math.max(3, Math.round(d * 12)), path = [[0, 'U']], f0 = [[0, f * 1.5]];
  for (let k = 1; k <= n; k++) { path.push([k * d / n, r.pick(k < n * 0.7 ? ['O', 'A', 'E', 'oe'] : ['U', 'u', '@'])]); f0.push([k * d / n, f * (1 + 0.45 * r.bi()) * (1.25 - 0.5 * k / n)]); }
  const x = vocal({ dur: d, path, f0, amp: [[0, 0], [0.02, 1], [d * 0.75, 0.8], [d, 0]], noise: [[0, 0.2], [d, 0.35]], size, jitter: 0.22, shimmer: 0.45, growl: 0.35, growlDiv: 3, rough: 14, breath: 0.2, bw: 0.8 }, r);
  const bl = mul(unit(dust(x.length, 40, r, { pow: 1 })), follow(x, 0.03));
  return unit(mix([unit(sat(unit(x), 2)), 1], [unit(bp(bl, 420, 5)), 0.35 * wet]));
}

/** Short sniff through a small nose. */
export function sniff(r, d = 0.07, g = 1) {
  const n = sec(d);
  return mul(unit(mix([svf(white(n, r), glide(n, 2400, 4600), 2, 'bp'), 1], [bp(white(n, r), 1300, 1.5), 0.5])), env(n, [[0, 0], [d * 0.6, g, 1.6], [d, 0]]));
}

/** Pig-like snort: the soft palate flutters at 70 Hz. */
export function snort(r, d = 0.2) {
  const n = sec(d), fl = osc(n, glide(n, 62, 95), 'pulse', 0, 0.35).map((q) => (q > 0 ? 1 : 0.12));
  const x = mix([bp(white(n, r), 780, 3), 1], [bp(white(n, r), 1900, 3), 0.8], [bp(white(n, r), 3200, 2), 0.4]);
  return unit(mul(mul(x, lp(fl, 900)), env(n, [[0, 0], [d * 0.2, 1], [d * 0.7, 0.9], [d, 0]])));
}

/** Air bubble that rises through a liquid. */
export const glug = (d, f0, f1) => { const n = sec(d); return mul(osc(n, glide(n, f0, f1, 1.4)), env(n, [[0, 0], [0.004, 1], [d, 0, 1.6]])); };

/** Hiccup: the breath is cut off in the middle of a squeak. */
export const hick = (r, f = 240) => unit(shout(r, { size: 1.02, shout: 5, breath: 0.1, d: 0.085, h: 0.02, hEnd: 0, v: [[0, 'I'], [1, 'E']], f: [[0, f], [0.6, f * 1.8], [1, f * 1.6]], a: [[0, 0], [0.08, 1], [0.9, 1], [1, 0]] }));

/** Iron chain: links clatter at random. */
export function chain(r, d = 0.5, { links = 7, f = 1500 } = {}) {
  const parts = []; let t = 0;
  for (let k = 0; k < links && t < d - 0.05; k++) { parts.push([plate(0.14, r, { fLo: f * r.range(0.8, 1.2), fHi: f * 5, count: 9, tau: 0.05, hiTau: 0.4, tilt: 0.3 }), r.range(0.4, 1), t]); t += r.range(0.025, 0.09); }
  return unit(mix(...parts));
}

/** Ice crackle that follows the voice. */
export function frost(x, r, g = 0.25, size = 1) {
  const c = mul(grains(x.length / SR, r, { rate0: 420, rate1: 420, tauRate: 9, fLo: 900 / size, fHi: 6500 / size, pow: 2, noisy: 0.5 }).slice(0, x.length), follow(x));
  return mix([unit(x), 1], [unit(c), g]);
}

/** Channel vocoder: the voice opens and closes bands of a carrier. */
export function vocode(v, c, bands = 22) {
  const n = v.length, o = new Float32Array(n);
  for (let b = 0; b < bands; b++) {
    const f = 110 * Math.pow(7600 / 110, b / (bands - 1)), q = 5.5, e = lp(bp(bp(v, f, q), f, q).map(Math.abs), 45), x = bp(bp(c, f, q), f, q);
    for (let i = 0; i < n; i++) o[i] += x[i] * Math.max(0, e[i]);
  }
  return unit(o);
}
