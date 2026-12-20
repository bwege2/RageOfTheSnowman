// More building blocks: dense metal (cymbals, gongs), sleigh bells, risers, sub drops, coins, steam.
import {
  SR, sec, P, db, clamp, peak, gain, mul, mix, env, decay, sweep, glide, wander, osc, fm, white, pink, brown, dust, modal,
  lp, hp, bp, lp4, hp4, hiShelf, eq, svf, comb, sat, reverse, fadeIn, fadeOut, normalize,
  compress, limit, dcBlock,
} from './dsp.js';
import { lumps, grains } from './kit.js';

const TAU = Math.PI * 2;

/** RMS in dBFS of the loudest `win` seconds (for swells, where the first 150 ms say nothing). */
export function maxRms(x, win = 0.15) {
  const w = Math.round(win * SR); let s = 0, m = 0;
  for (let i = 0; i < x.length; i++) { s += x[i] * x[i]; if (i >= w) s -= x[i - w] * x[i - w]; if (s > m) m = s; }
  return 10 * Math.log10(m / w + 1e-12);
}
/** Bring the loudest 150 ms to a target RMS, peak below the ceiling. */
export function level(x, target, ceil = -1.5) {
  let y = x;
  for (let k = 0; k < 8; k++) { const d = target - maxRms(y); if (Math.abs(d) < 0.2) break; y = limit(gain(y, db(d)), ceil, 40); }
  return y;
}
const both = (x) => (x instanceof Float32Array ? [x] : [x.l, x.r]);
/** Loudness as the ear hears it: K-weighted (BS.1770) RMS of the loudest 150 ms, mono or { l, r }. */
export function loudK(x, win = 0.15) {
  const ch = both(x).map((c) => hp(hiShelf(c, 1500, 4), 38, 0.5)), w = Math.round(win * SR); let s = 0, m = 0;
  for (let i = 0; i < ch[0].length; i++) { for (const c of ch) { const a = c[i] ?? 0, b = i >= w ? c[i - w] ?? 0 : 0; s += (a * a - b * b) / ch.length; } if (s > m) m = s; }
  return 10 * Math.log10(m / w + 1e-12);
}
/** Bring a finished sound to a K-weighted target, peak below the ceiling. */
export function levelK(x, target, ceil = -1.5) {
  let g = 1, y = x;
  for (let k = 0; k < 7; k++) {
    const d = target - loudK(y); if (Math.abs(d) < 0.25 && k) break; g *= db(d);
    const f = (c) => limit(gain(c, g), ceil, 50); y = x instanceof Float32Array ? f(x) : { l: f(x.l), r: f(x.r) };
  }
  return y;
}
/** Level for soft sounds: DC out, EQ, hardly any compression. */
export const softLevel = (x, rmsDb, steps = [], comp = 1.6) => level(compress(dcBlock(unit(steps.length ? eq(x, steps) : x), 40), { thresh: -20, ratio: comp, att: 0.004, rel: 0.09 }), rmsDb);

/**
 * Tonal balance for impacts: three bands (below 170 Hz, up to 2 kHz, above) are compressed separately and put at
 * fixed levels relative to each other (dB RMS of the loudest 200 ms), so that a hit is also a hit on laptop speakers.
 */
export function balance(x, { mid = -3, hi = -11, x1 = 170, x2 = 2000 } = {}) {
  const lo = lp4(x, x1), h = hp4(x, x2), m = hp4(lp4(x, x2), x1);
  const b = (y) => { const c = compress(unit(y), { thresh: -22, ratio: 3.5, att: 0.003, rel: 0.09 }); return gain(c, db(-20 - maxRms(c, 0.2))); };
  return unit(mix(b(lo), [b(m), db(mid)], [b(h), db(hi)]));
}

/** Bring the peak to 1. */
export const unit = (x) => gain(x, 1 / (peak(x) || 1));

/**
 * Dense inharmonic partials: cymbal, gong, sheet metal. High partials die faster. tilt > 0 = darker.
 * bloom: seconds the high partials need to build up (gong).
 */
export function plate(dur, r, { fLo = 300, fHi = 12000, count = 90, tau = 0.6, hiTau = 0.25, tilt = 0.4, bloom = 0, jitter = 1 } = {}) {
  const n = sec(dur), o = new Float32Array(n), lr = Math.log(fHi / fLo);
  for (let k = 0; k < count; k++) {
    const u = (k + jitter * r()) / count, f = fLo * Math.exp(lr * u);
    const tk = tau * Math.pow(hiTau, u) * r.range(0.6, 1.4), a = Math.pow(f / fLo, -tilt) * r.range(0.3, 1);
    const w = TAU * f / SR, e = Math.exp(-1 / (tk * SR)), bl = bloom * (0.3 + u) * SR;
    let ph = r() * TAU, g = a;
    for (let i = 0; i < n; i++) {
      o[i] += g * Math.sin(ph) * (bl > 0 ? 1 - Math.exp(-i / bl) : 1);
      ph += w; g *= e; if (g < 1e-5) break;
    }
  }
  return unit(o);
}

/** One shake of sleigh bells: a handful of small brass shells struck within a few milliseconds. */
export function sleigh(dur, r, { f = 5200, count = 9, spread = 0.02, tau = 0.09, second = 0.35 } = {}) {
  const n = sec(dur), o = new Float32Array(n);
  const hit = (t0, g) => {
    for (let k = 0; k < count; k++) {
      const i0 = Math.round((t0 + r() * spread) * SR), fb = f * r.range(0.62, 1.5), a = g * r.range(0.4, 1);
      for (const [ra, am, tm] of [[1, 1, 1], [1.483, 0.6, 0.7], [1.94, 0.45, 0.6], [2.61, 0.25, 0.4]]) {
        const ff = fb * ra; if (ff > 17000) continue;
        const w = TAU * ff / SR, e = Math.exp(-1 / (tau * tm * r.range(0.7, 1.3) * SR)); let ph = r() * TAU, v = a * am;
        for (let i = i0; i < n; i++) { o[i] += v * Math.sin(ph); ph += w; v *= e; if (v < 1e-5) break; }
      }
    }
  };
  hit(0, 1); if (second > 0) hit(spread + r.range(0.018, 0.03), second);
  return unit(o);
}

/** Noise riser or faller through a moving band-pass. */
export function noiseSweep(dur, r, f0, f1, { q = 2, curve = 1, shape = null, colour = 0.4 } = {}) {
  const n = sec(dur), src = mix([white(n, r), 1 - colour], [pink(n, r), colour * 3]);
  const y = svf(src, glide(n, f0, f1, curve), q, 'bp');
  return unit(shape ? mul(y, env(n, shape)) : y);
}

/** Detuned saw stack with moving filter, for synth risers, stabs and power-downs. freqs: array of Hz; mod: pitch factor curve. */
export function stack(dur, freqs, { mod = 1, cut = 2000, q = 1, det = 0.006, shape = 'saw', ph = 0.1 } = {}) {
  const n = sec(dur), M = P(mod), m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = M(i);
  const o = new Float32Array(n);
  freqs.forEach((f, k) => {
    for (const d of [-det, 0, det]) {
      const x = osc(n, m.map((v) => v * f * (1 + d)), shape, (ph * (k + 1) * 3.7 + d * 70 + 1) % 1);
      for (let i = 0; i < n; i++) o[i] += x[i];
    }
  });
  return unit(svf(unit(o), cut, q, 'lp'));
}

/** Sub drop: long sine falling from f0 to f1. */
export function subDrop(dur, f0, f1, { tp = 0.3, ta = 0.5, att = 0.004, drive = 1.5 } = {}) {
  const n = sec(dur);
  return sat(mul(osc(n, sweep(n, f0, f1, tp)), decay(n, ta, att)), drive);
}

/** Steam or spray: hiss with moving brightness. */
export function steam(dur, r, { f0 = 7000, f1 = 3000, shape } = {}) {
  const n = sec(dur);
  let x = svf(white(n, r), glide(n, f0, f1), 0.7, 'bp');
  x = mix(x, [mul(bp(white(n, r), 900, 1), lumps(n, r, 40, 1)), 0.4]);
  return unit(mul(x, env(n, shape ?? [[0, 0], [0.01, 1], [dur, 0, 1.6]])));
}

/** Falling bits of snow or ice: sparse grains that thin out. */
export function debris(dur, r, { rate = 120, fLo = 900, fHi = 6000, delay = 0.04, tau = 0 } = {}) {
  const n = sec(dur);
  return unit(mul(grains(dur, r, { rate0: rate, rate1: rate * 0.15, tauRate: dur * 0.4, fLo, fHi, skew: 1.2, pow: 1.6, noisy: 0.4, tauLo: 0.0006, tauHi: 0.003, delay }), decay(n, tau || dur * 0.5)));
}

/** Coin or small bell: two inharmonic partial groups. */
export function coin(dur, f, { tau = 0.18, bright = 1 } = {}) {
  const n = sec(dur);
  return unit(modal(n, [[1, 1, 1], [2.76, 0.5 * bright, 0.5], [5.4, 0.28 * bright, 0.28], [1.006, 0.5, 0.9], [8.9, 0.1 * bright, 0.12]].filter(([ra]) => f * ra < 17000)
    .map(([ra, a, t], k) => ({ f: f * ra, a, tau: tau * t, ph: k }))));
}

/** Real bell (church, boxing ring): hum, prime, tierce, quint, nominal ... with beating. */
export function bellTone(dur, r, f, { tau = 1, bright = 1, strike = 0.5 } = {}) {
  const n = sec(dur), m = [];
  for (const [ra, a, t] of [[0.5, 0.5, 1.6], [1, 0.8, 1], [1.183, 0.7, 0.8], [1.506, 0.4, 0.6], [2, 1, 0.55], [2.514, 0.45 * bright, 0.35], [2.662, 0.4 * bright, 0.3], [3.011, 0.5 * bright, 0.28], [4.166, 0.35 * bright, 0.18], [5.433, 0.25 * bright, 0.13], [6.796, 0.16 * bright, 0.1], [8.215, 0.1 * bright, 0.08]]) {
    if (f * ra > 17000) continue;
    m.push({ f: f * ra, a: a * 0.6, tau: tau * t, ph: r() * TAU }, { f: f * ra * (1 + r.range(0.0006, 0.0022)), a: a * 0.4, tau: tau * t * 0.93, ph: r() * TAU });
  }
  const c = mul(bp(white(sec(0.03), r), Math.min(9000, f * 6), 0.8), decay(sec(0.03), 0.003));
  return unit(mix([unit(modal(n, m)), 1], [unit(c), strike * 0.5]));
}

void [db, clamp, lp, hp, lp4, hp4, eq, brown, dust, fm, comb, wander, reverse, fadeIn, fadeOut, normalize];
