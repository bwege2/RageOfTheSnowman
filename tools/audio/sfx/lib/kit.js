// Building blocks for the sound effects: impact layers, snow, air, metal, wood, rubber, fire, engines.
import {
  SR, sec, P, db, toDb, clamp, peak, gain, mul, mix, env, decay, sweep, glide, wander, osc, white, pink, brown, dust, modal,
  biquad, lp, hp, bp, lp4, hp4, eq, svf, dcBlock, comb, reverb, sat, exciter, compress, limit, normalize, fadeIn, fadeOut,
} from './dsp.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- levels

/** RMS in dBFS of the first `win` seconds (shorter sounds count as padded with silence). */
export function rmsWin(x, win = 0.15) {
  const n = Math.round(win * SR); let s = 0;
  for (let i = 0; i < Math.min(n, x.length); i++) s += x[i] * x[i];
  return toDb(Math.sqrt(s / n));
}

/** Bring the first 150 ms to a target RMS while the peak stays below the ceiling (limits harder if needed). */
export function setRms150(x, target, ceil = -1.5) {
  let y = x;
  for (let k = 0; k < 8; k++) {
    const d = target - rmsWin(y);
    if (Math.abs(d) < 0.25) break;
    y = limit(gain(y, db(d)), ceil, 30);
  }
  return y;
}

/**
 * Master chain for impacts: DC out, low harmonics for small speakers, hard compression that lets the first
 * milliseconds through, saturation, limiter, target loudness.
 */
export function masterHit(x, { rms150 = -16, ceil = -1.5, drive = 1.6, exc = 0.5, comp = 5, hpHz = 30, lpHz = 0 } = {}) {
  let y = dcBlock(x, hpHz);
  y = gain(y, 1 / (peak(y) || 1));
  if (exc > 0) y = exciter(y, { amount: exc });
  if (comp > 1) y = compress(y, { thresh: -20, ratio: comp, att: 0.002, rel: 0.07, makeup: 6 });
  y = gain(y, 1 / (peak(y) || 1));
  if (drive > 0) y = sat(y, drive);
  if (lpHz) y = lp(y, lpHz);
  return setRms150(y, rms150, ceil);
}

// ---------------------------------------------------------------- impact layers

/** Bright transient: 1 to 5 ms of shaped noise plus an optional pitched tick. */
export function transient(r, { ms = 3, hpHz = 2200, lpHz = 9000, tick = 0.5, tickHz = 2600 } = {}) {
  const n = sec(ms * 4 / 1000), tau = ms / 1000 / 3;
  let x = white(n, r);
  x = lp(hp(x, hpHz), lpHz);
  x = mul(x, decay(n, tau));
  if (tick > 0) {
    const t = modal(n, [{ f: tickHz, tau: tau * 0.7, a: tick, ph: Math.PI / 2 }]);
    x = mix(x, t);
  }
  return x;
}

/** Body: sine with falling pitch and exponential decay, saturated so that it carries harmonics. */
export function thump(dur, { f0 = 160, f1 = 60, tp = 0.03, ta = 0.06, drive = 2.5, ph = 0.1, sub = 0 } = {}) {
  const n = sec(dur), f = sweep(n, f0, f1, tp);
  let x = mul(osc(n, f, 'sine', ph), decay(n, ta, 0.0004));
  if (sub > 0) x = mix(x, mul(osc(n, sweep(n, f0 * 0.5, f1 * 0.5, tp * 1.5), 'sine', ph), decay(n, ta * 1.3, 0.002)).map((v) => v * sub));
  return drive > 0 ? sat(x, drive) : x;
}

/** Mid punch: a short burst of band noise (the "tok" between click and thump). */
export function knock(dur, r, { f = 320, q = 1.6, tau = 0.02 } = {}) {
  const n = sec(dur);
  return mul(bp(white(n, r), f, q), decay(n, tau, 0.0005));
}

/**
 * Cloud of tiny resonant clicks. rate0 grains per second at the start, falling to rate1 with tauRate.
 * Each grain is a damped, slightly noisy sine between fLo and fHi.
 */
export function grains(dur, r, { rate0 = 2000, rate1 = 100, tauRate = 0.05, fLo = 700, fHi = 7000, skew = 1.3, tauLo = 0.0004, tauHi = 0.0022, pow = 2.5, noisy = 0.6, delay = 0 } = {}) {
  const n = sec(dur), o = new Float32Array(n), lr = Math.log(fHi / fLo);
  let i = Math.round(delay * SR);
  while (i < n) {
    const t = i / SR, rate = rate1 + (rate0 - rate1) * Math.exp(-t / tauRate);
    const a = Math.pow(r(), pow), f = fLo * Math.exp(lr * Math.pow(r(), skew));
    // lower grains ring a little longer
    const tau = (tauLo + (tauHi - tauLo) * r()) * (1 + 1200 / f) * 0.6, k = Math.exp(-1 / (tau * SR));
    const len = Math.min(n - i, Math.round(tau * 7 * SR)), w = TAU * f / SR; let e = a, ph = r() * TAU;
    for (let j = 0; j < len; j++) { o[i + j] += e * Math.sin(ph) * (1 - noisy + noisy * (r() * 2 - 1) * 1.6); ph += w; e *= k; }
    i += Math.max(1, Math.round(-Math.log(1 - r() * 0.999) * SR / Math.max(1, rate)));
  }
  return o;
}

/** Lumpy envelope: rectified slow noise raised to a power. Makes noise gritty instead of hissy. */
export function lumps(n, r, rate = 150, power = 2) {
  const x = lp(white(n, r), rate), o = new Float32Array(n); let m = 0;
  for (let i = 0; i < n; i++) { o[i] = Math.pow(Math.abs(x[i]), power); if (o[i] > m) m = o[i]; }
  for (let i = 0; i < n; i++) o[i] /= m || 1;
  return o;
}

/**
 * Packed snow crunch, the signature material. Layers: grain cloud (ice bonds breaking), gritty band noise,
 * stick-slip creak (compressed snow squeaks) and a soft low "pack" thud.
 * size: 0.5 small flake .. 2 big chunk (lower and longer). att: 0 = struck, > 0 = squeezed (seconds).
 */
export function crunch(dur, r, { size = 1, density = 1, bright = 1, creak = 0.5, att = 0, pack = 0.6, tau = 0 } = {}) {
  const n = sec(dur), T = tau || dur * 0.3;
  const shape = att > 0 ? env(n, [[0, 0.15], [att, 1, 0.6], [dur, 0, 2.2]]) : decay(n, T, 0.0006);
  const g = grains(dur, r, {
    rate0: 2600 * density, rate1: 180 * density, tauRate: att > 0 ? dur : T * 0.9,
    fLo: 650 / size, fHi: 7500 * bright / Math.sqrt(size), skew: 1.5, pow: 2.6, noisy: 0.65,
  });
  const gm = att > 0 ? mul(g, shape) : g;
  // gritty bed
  let bed = white(n, r);
  bed = mix([bp(bed, 1500 / size, 0.7), 1], [bp(bed, 5200 * bright / size, 0.9), 0.5 * bright]);
  bed = mul(mul(bed, lumps(n, r, 170 / size, 2.4)), shape);
  // stick-slip creak
  const fs = wander(n, 22, r).map((v) => (120 + 70 * v) / size);
  let ck = mul(osc(n, fs, 'saw'), lumps(n, r, 40, 1.5));
  const cf = r.range(820, 1100) / size;
  ck = mix([svf(ck, wander(n, 9, r).map((v) => cf * (1 + 0.25 * v)), 7, 'bp'), 1], [bp(ck, cf * 1.52, 9), 0.6]);
  ck = mul(ck, att > 0 ? shape : decay(n, T * 0.7, 0.004));
  // low pack
  const pk = mul(lp(white(n, r), 380 / size), decay(n, 0.02 * size, 0.001));
  let y = mix([gm, 0.55], [bed, 0.95], [ck, 0.5 * creak], [pk, 1.4 * pack]);
  y = eq(y, [['hp', 220 / size, 0.7], ['peak', 3300, -4, 0.9], ['hs', 9000, -3], ['peak', 1100 / size, 2, 1]]);
  return y;
}

/** Soft powder: airy burst without hard grains (spray, puff). */
export function powder(dur, r, { f = 3500, tau = 0, att = 0.003 } = {}) {
  const n = sec(dur);
  let x = mix([bp(white(n, r), f, 0.6), 1], [hp(pink(n, r), 1800), 0.6]);
  x = mul(mul(x, lumps(n, r, 400, 1.2).map((v) => 0.5 + 0.5 * v)), decay(n, tau || dur * 0.3, att));
  return eq(x, [['hp', 500], ['peak', 3400, -3, 1], ['hs', 10000, -4]]);
}

/** Early reflection plus tiny room, for the tail of heavy hits. */
export function room(x, { delay = 0.055, g = 0.22, lpHz = 2400, verb = 0.1, size = 0.3, scale = 0.45, tail = 0.22, damp = 0.6 } = {}) {
  const slap = lp(x, lpHz);
  let y = mix(x, [slap, g, delay], [hp(slap, 300), -g * 0.5, delay * 1.63]);
  if (verb > 0) y = reverb(y, { size, scale, wet: verb, damp, tail, lpHz: 5000, hpHz: 200 });
  return y;
}

// ---------------------------------------------------------------- air

/**
 * Whoosh: noise through a band-pass whose centre rises to fPeak and falls again, a little lower after the pass
 * (doppler). at = position of the loudest point (0..1), width = width of the bell.
 */
export function whoosh(dur, r, { fEdge = 800, fPeak = 3500, q = 1.2, at = 0.4, width = 0.3, dop = 0.3, air = 0.4, low = 0, flutter = 0, colour = 0.5 } = {}) {
  const n = sec(dur), fc = new Float32Array(n), am = new Float32Array(n), lr = Math.log(fPeak / fEdge);
  for (let i = 0; i < n; i++) {
    const u = i / n, b = Math.exp(-Math.pow((u - at) / width, 2));
    const after = u > at ? 1 - dop * (u - at) / (1 - at) : 1;
    fc[i] = fEdge * Math.exp(lr * b) * after;
    am[i] = Math.pow(b, 1.3) * Math.min(1, i / (0.004 * SR)) * Math.min(1, (n - i) / (0.01 * SR));
  }
  const src = mix([white(n, r), 1 - colour], [pink(n, r), colour * 3]);
  let y = svf(src, fc, q, 'bp');
  if (air > 0) y = mix(y, [svf(src, fc.map((v) => Math.min(16000, v * 2.3)), q * 0.8, 'bp'), air]);
  if (low > 0) y = mix(y, [svf(brown(n, r), fc.map((v) => v * 0.22), 0.9, 'bp'), low * 6]);
  y = mul(y, am);
  if (flutter > 0) { const fl = lumps(n, r, flutter, 1); y = mul(y, fl.map((v) => 0.55 + 0.45 * v)); }
  return y;
}

// ---------------------------------------------------------------- struck things

/** Cast-iron pan: inharmonic partials in beating pairs plus a decaying pitch wobble. BONNNG. */
export function panRing(dur, r, { f = 420, wob = 7, wobDepth = 0.035, ring = 1, bright = 1 } = {}) {
  const n = sec(dur);
  const ratios = [1, 2.31, 3.89, 5.95, 8.2, 10.9], amps = [1, 0.55, 0.32, 0.2, 0.1, 0.05], taus = [0.5, 0.33, 0.2, 0.12, 0.07, 0.04];
  const modes = [];
  ratios.forEach((ra, k) => {
    const beat = wob * (1 + 0.15 * k) * r.range(0.9, 1.1);
    modes.push({ f: f * ra - beat / 2, tau: taus[k] * ring, a: amps[k] * (k > 1 ? bright : 1) * 0.6, ph: r() * TAU });
    modes.push({ f: f * ra + beat / 2, tau: taus[k] * ring * 0.9, a: amps[k] * (k > 1 ? bright : 1) * 0.45, ph: r() * TAU });
  });
  const pitch = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; pitch[i] = 1 + 0.05 * Math.exp(-t / 0.012) + wobDepth * Math.exp(-t / (0.35 * ring)) * Math.sin(TAU * wob * t); }
  return modal(n, modes, pitch);
}

/** Dry wood: a few short bar modes and a crack. */
export function wood(dur, r, { f = 420, tau = 0.03, crack = 0.6, dull = 0 } = {}) {
  const n = sec(dur);
  const m = [1, 2.76, 5.4, 8.93].map((ra, k) => ({ f: f * ra * r.range(0.98, 1.02), tau: tau / (1 + k * 0.9), a: [1, 0.6, 0.35, 0.18][k] * (dull && k > 1 ? 0.3 : 1), ph: Math.PI / 2 * (k === 0 ? 0.3 : 1) }));
  const cr = mul(bp(white(n, r), dull ? 1500 : 2600, 0.8), decay(n, 0.004));
  return mix(modal(n, m), [cr, crack]);
}

/** Clean partials with slow beating: ice chime, bell, glass. partials: [[freq, amp, tau], ...] */
export function chime(dur, r, partials, { beat = 1.5, attack = 0 } = {}) {
  const n = sec(dur), m = [];
  for (const [f, a = 1, tau = 0.3] of partials) {
    m.push({ f, a: a * 0.6, tau, ph: r() * TAU });
    m.push({ f: f + beat * r.range(0.6, 1.4), a: a * 0.4, tau: tau * 0.92, ph: r() * TAU });
  }
  const y = modal(n, m);
  return attack > 0 ? fadeIn(y, attack) : y;
}

/** Glass or ice shards: many short high pings. */
export function shards(dur, r, { count = 40, fLo = 1800, fHi = 9000, tauRate = 0.12, ping = 0.03, delay = 0 } = {}) {
  const n = sec(dur), m = [], o = new Float32Array(n);
  void m;
  for (let k = 0; k < count; k++) {
    const t0 = delay + -Math.log(1 - r() * 0.98) * tauRate, i0 = Math.round(t0 * SR);
    if (i0 >= n - 8) continue;
    const f = fLo * Math.pow(fHi / fLo, r()), tau = ping * r.range(0.4, 1.6) * (2500 / f + 0.4), a = Math.pow(r(), 1.5) * Math.exp(-t0 / (tauRate * 2.5));
    const kk = Math.exp(-1 / (tau * SR)), w = TAU * f / SR, w2 = w * r.range(1.4, 1.62); let e = a, ph = 0, ph2 = 0;
    const len = Math.min(n - i0, Math.round(tau * 7 * SR));
    for (let j = 0; j < len; j++) { o[i0 + j] += e * (Math.sin(ph) + 0.4 * Math.sin(ph2)); ph += w; ph2 += w2; e *= kk; }
  }
  return o;
}

/** Cartoon spring: buzzing tone whose pitch and resonance wobble and die away. */
export function boing(dur, r, { f = 120, rate = 11, depth = 0.5, rise = 0.25, tauV = 0, bright = 1 } = {}) {
  const n = sec(dur), fr = new Float32Array(n), fc = new Float32Array(n), tv = tauV || dur * 0.45;
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, e = Math.exp(-t / tv);
    ph += rate * (1 + 0.5 * t / dur) / SR;
    const v = e * Math.sin(TAU * ph);
    fr[i] = f * (1 + depth * v) * (1 + rise * t / dur);
    fc[i] = 620 * bright * Math.pow(2, 1.6 * v + 0.6 * e);
  }
  const src = mix([osc(n, fr, 'saw'), 0.7], [osc(n, fr.map((v) => v * 2.01), 'pulse', 0, 0.3), 0.35]);
  let y = mix([svf(src, fc, 5, 'bp'), 1], [svf(src, fc.map((v) => v * 2.6), 6, 'bp'), 0.35], [lp(src, 300), 0.5]);
  y = mul(y, decay(n, dur * 0.32, 0.002));
  // metallic coil shimmer
  const coil = comb(mul(white(sec(0.012), r), decay(sec(0.012), 0.003)), 1 / (f * 6.13), 0.93, 0.25, dur - 0.012);
  return mix(y, [mul(coil.subarray(0, n), decay(n, dur * 0.25)), 0.25]);
}

/** Squeaky rubber toy being hit: pressed reed that overblows, runs out of air and sucks it back in. */
export function rubberSqueak(dur, r, { f = 900, inhale = 0.3, pain = 1, wobble = 0.05 } = {}) {
  const d1 = dur * (1 - inhale), n1 = sec(d1);
  const f1 = env(n1, [[0, f * 0.55], [0.03, f * 1.15, 0.5], [d1 * 0.45, f * (1 + 0.1 * pain)], [d1, f * 0.62, 1.6]]);
  const wb = wander(n1, 45, r);
  for (let i = 0; i < n1; i++) f1[i] *= 1 + wobble * wb[i] + 0.03 * pain * Math.sin(TAU * 31 * i / SR);
  let a = osc(n1, f1, 'pulse', 0, 0.18);
  // period doubling when squeezed hard
  const subE = env(n1, [[0, 0.7 * pain], [d1 * 0.25, 0.15], [d1 * 0.7, 0.1], [d1, 0.6 * pain]]);
  a = mul(a, osc(n1, f1.map((v) => v * 0.5), 'sine').map((v, i) => 1 - subE[i] * (0.5 + 0.5 * v)));
  a = mix([bp(a, 1350, 4), 1], [bp(a, 2750, 5), 0.8], [bp(a, 4100, 5), 0.3], [a, 0.12]);
  a = mul(a, env(n1, [[0, 0], [0.004, 1], [d1 * 0.6, 0.85], [d1, 0, 1.5]]));
  if (inhale <= 0) return a;
  const d2 = dur * inhale, n2 = sec(d2);
  const f2 = env(n2, [[0, f * 0.7], [d2 * 0.7, f * 1.25], [d2, f * 1.1]]);
  let b = osc(n2, f2, 'pulse', 0, 0.3);
  b = mix([bp(b, 1700, 5), 1], [bp(b, 3200, 5), 0.5], [bp(white(n2, r), 2500, 1), 0.25]);
  b = mul(b, env(n2, [[0, 0], [d2 * 0.25, 0.4], [d2 * 0.8, 0.3], [d2, 0]]));
  return mix(a, [b, 1, d1 + 0.012]);
}

// ---------------------------------------------------------------- energy

/** Electric arc: mains buzz that gates band noise, random flicker and sparks. */
export function zap(dur, r, { hum = 100, f = 2400, tau = 0, crack = 1, buzz = 0.6 } = {}) {
  const n = sec(dur), T = tau || dur * 0.35;
  const gate = osc(n, wander(n, 60, r).map((v) => hum * (1 + 0.12 * v)), 'pulse', 0, 0.35).map((v) => (v > 0 ? 1 : 0.08));
  const flick = lumps(n, r, 55, 1.2).map((v) => 0.35 + 0.65 * v);
  let arc = svf(white(n, r), wander(n, 35, r).map((v) => f * (1 + 0.5 * v)), 1.6, 'bp');
  arc = mul(mul(arc, gate), flick);
  const bz = lp(sat(osc(n, hum, 'saw'), 4), 1400);
  const sp = hp(dust(n, (t) => 900 * crack * Math.exp(-t / T), r, { pow: 1.5 }), 1500);
  let y = mix([arc, 1], [mul(bz, flick), buzz * 0.5], [lp(sp, 9000), 1.6]);
  y = mul(y, decay(n, T, 0.0005));
  return eq(y, [['peak', 3500, -3, 1], ['hs', 9500, -3]]);
}

/** Fire: rumbling low noise with flutter, hiss and crackles. */
export function fire(dur, r, { body = 600, hiss = 0.4, crackle = 0.6, flutter = 16 } = {}) {
  const n = sec(dur);
  const fl = lumps(n, r, flutter, 1).map((v) => 0.45 + 0.55 * v);
  let lo = svf(mix(brown(n, r), [pink(n, r), 0.5]), wander(n, 6, r).map((v) => body * (1 + 0.5 * v)), 0.7, 'lp');
  lo = mul(lo, fl);
  const hi = mul(bp(white(n, r), 3200, 0.5), lumps(n, r, 60, 2).map((v) => 0.2 + 0.8 * v));
  const cr = bp(dust(n, 45 * crackle, r, { pow: 1.2 }), 2200, 0.7);
  return mix([lo, 5], [hi, hiss * 0.5], [cr, crackle * 2.5]);
}

/** Explosion body: noise through a low-pass that closes, plus sub thump. */
export function boom(dur, r, { f0 = 3500, f1 = 70, tf = 0.12, ta = 0.35, sub = 45, drive = 4, subTa = 0 } = {}) {
  const n = sec(dur);
  let x = mix([brown(n, r), 6], [pink(n, r), 1.2]);
  x = svf(x, sweep(n, f0, f1, tf), 0.8, 'lp');
  x = mul(mul(x, lumps(n, r, 30, 0.7).map((v) => 0.6 + 0.4 * v)), decay(n, ta, 0.001));
  const s = thump(dur, { f0: sub * 2.6, f1: sub * 0.75, tp: 0.09, ta: subTa || ta * 0.9, drive: 2 });
  return sat(mix([gain(x, 1 / (peak(x) || 1)), 1], [s, 0.9]), drive);
}

/**
 * Small two-stroke engine. freq = firing rate in Hz (parameter), rough = share of weak cycles, chain = toothy
 * rattle on top (chainsaw).
 */
export function engine(dur, r, { freq = 40, rough = 0.25, chain = 0.3, load = 0, bright = 1 } = {}) {
  const n = sec(dur), F = P(freq), L = P(load), o = new Float32Array(n), nz = new Float32Array(n);
  let ph = 1, a = 1, q = 3;
  for (let i = 0; i < n; i++) {
    const f = F(i) * (1 - 0.25 * L(i));
    ph += f / SR;
    if (ph >= 1) { ph -= 1; a = r() < rough ? r.range(0.25, 0.6) : r.range(0.85, 1); q = r.range(2.6, 3.4); }
    const e = Math.exp(-ph * 5.5);
    o[i] = a * e * Math.sin(TAU * ph * q);
    nz[i] = (r() * 2 - 1) * a * Math.exp(-ph * 3);
  }
  let y = mix([bp(o, 320, 2), 1.2], [bp(o, 900, 2.5), 0.9], [bp(o, 1900 * bright, 2.5), 0.5], [lp(o, 220), 1.4], [bp(nz, 2600 * bright, 0.8), 0.35]);
  if (chain > 0) {
    // chain teeth: buzz that follows the engine speed, ragged
    const cf = new Float32Array(n); for (let i = 0; i < n; i++) cf[i] = F(i) * 9.3 * (1 - 0.3 * L(i));
    let c = mul(osc(n, cf, 'saw'), lumps(n, r, 300, 1).map((v) => 0.4 + 0.6 * v));
    c = mix([bp(c, 2300 * bright, 1.2), 1], [bp(nz, 4800, 1.5), 0.5]);
    y = mix(y, [c, chain * 0.7]);
  }
  return sat(gain(y, 1 / (peak(y) || 1)), 2.2);
}

/** One hand clap. */
export function clap(r, { f = 1400, tau = 0.012 } = {}) {
  const n = sec(0.09), o = new Float32Array(n), x = bp(white(n, r), f * r.range(0.8, 1.25), 1.1);
  const offs = [0, r.range(0.004, 0.009), r.range(0.011, 0.018)];
  for (let i = 0; i < n; i++) {
    const t = i / SR; let e = 0;
    for (let k = 0; k < offs.length; k++) if (t >= offs[k]) e += (k === offs.length - 1 ? 1 : 0.6) * Math.exp(-(t - offs[k]) / (k === offs.length - 1 ? tau : 0.003));
    o[i] = x[i] * e;
  }
  return o;
}

/** Simple tonal blip with harmonics, for bells, coins and counters. */
export function ping(dur, f, { tau = 0.08, harm = [1, 0.4, 0.2], inharm = 0, ph = 0 } = {}) {
  const n = sec(dur);
  return modal(n, harm.map((a, k) => ({ f: f * (k + 1) * (1 + inharm * k * k), a, tau: tau / (1 + k * 0.5), ph })));
}

/** Short filtered noise tick (paper, cloth, plastic). */
export function tick(dur, r, { f = 2000, q = 1, tau = 0.006, type = 'bp' } = {}) {
  const n = sec(dur);
  return mul(biquad(white(n, r), type, f, q), decay(n, tau, 0.0003));
}

export { hp4, lp4, glide, clamp, normalize, fadeOut };
