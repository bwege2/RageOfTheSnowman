// Swings (air only, no impact) and everything made of snow.
import { sec, mix, mul, gain, env, decay, sweep, glide, wander, osc, white, pink, lp, hp, bp, eq, svf, reverb, sat, modal, peak, concat, silence } from '../lib/dsp.js';
import { masterHit, transient, thump, knock, grains, crunch, powder, whoosh, lumps, room } from '../lib/kit.js';
import { unit, debris, softLevel, level, balance } from '../lib/kit2.js';

export const kind = 'sfx';
const pick = (a, v) => a[v % a.length];
const soft = softLevel;

// ---- swings

function whooshLight(r, v) {
  const p = pick([[0.15, 800, 3100, 0.42], [0.135, 1000, 3800, 0.4], [0.165, 650, 2600, 0.45], [0.145, 900, 3400, 0.36]], v);
  const x = whoosh(p[0], r, { fEdge: p[1], fPeak: p[2], at: p[3], width: 0.27, q: 1.3, air: 0.35, dop: 0.4, colour: 0.35 });
  return soft(x, -23, [['peak', 3300, -2, 1], ['hs', 7000, -6], ['lp', 13000]]);
}

function whooshHeavy(r, v) {
  const p = pick([[0.3, 320, 1700, 0.5], [0.33, 260, 1450, 0.52], [0.28, 380, 2050, 0.46]], v);
  const a = whoosh(p[0], r, { fEdge: p[1], fPeak: p[2], at: p[3], width: 0.27, q: 1.5, air: 0.4, low: 0.18, dop: 0.45, colour: 0.6, flutter: 70 });
  // a second, thinner edge a few milliseconds later: arm and weapon
  const b = whoosh(p[0] * 0.8, r, { fEdge: p[1] * 2, fPeak: p[2] * 2.4, at: p[3], width: 0.22, q: 1.6, air: 0.2, dop: 0.5, colour: 0.4 });
  return soft(mix([unit(a), 1], [unit(b), 0.33, p[0] * 0.16]), -20.5, [['hs', 9000, -3]]);
}

function whooshBlade(r, v) {
  const p = pick([[0.22, 5200, 2350], [0.2, 6200, 2800], [0.24, 4500, 2050]], v), D = p[0], n = sec(D);
  const a = whoosh(D, r, { fEdge: 1600, fPeak: p[1], at: 0.42, width: 0.2, q: 2.2, air: 0.5, dop: 0.35, colour: 0.15 });
  // singing edge: high partials that follow the swing
  const bell = env(n, [[0, 0], [D * 0.42, 1, 2], [D, 0, 0.6]]), bend = env(n, [[0, 1.05], [D * 0.42, 1], [D, 0.93]]);
  let s = modal(n, [[1, 1], [1.72, 0.8], [2.41, 0.6], [3.57, 0.35]].map(([ra, g], k) => ({ f: p[2] * ra, a: g, tau: 9, ph: k * 2 })), bend);
  s = mul(mul(s, bell), lumps(n, r, 90, 1).map((q) => 0.4 + 0.6 * q));
  return soft(mix([unit(a), 1], [unit(s), 0.16]), -22, [['hp', 700]]);
}

function whooshHuge(r, v) {
  const D = pick([0.55, 0.62], v), n = sec(D);
  const a = whoosh(D, r, { fEdge: 130, fPeak: pick([820, 680], v), at: 0.5, width: 0.28, q: 1.5, air: 0.35, low: 0.16, dop: 0.5, colour: 0.75, flutter: 26 });
  const b = whoosh(D * 0.9, r, { fEdge: 500, fPeak: 2400, at: 0.52, width: 0.2, q: 1.1, air: 0.4, dop: 0.5, colour: 0.4, flutter: 60 });
  const rum = mul(osc(n, glide(n, 95, 52), 'sine'), env(n, [[0, 0], [D * 0.5, 1, 1.5], [D, 0, 1]]));
  return soft(mix([unit(a), 1], [unit(b), 0.35, D * 0.05], [rum, 0.16]), -19, [['hp', 60], ['hs', 8000, -3]]);
}

// ---- snow

/** Plays with every hit: dry, squeaky, no low end, gone after 0.15 s. */
function snowChunk(r, v) {
  const p = pick([
    { size: 0.8, creak: 1.1, dens: 1.1, tau: 0.032, sq: 1150 },
    { size: 1.0, creak: 1.4, dens: 0.8, tau: 0.04, sq: 930 },
    { size: 0.65, creak: 0.8, dens: 1.5, tau: 0.028, sq: 1380 },
    { size: 1.15, creak: 1.2, dens: 1.2, tau: 0.045, sq: 820 },
    { size: 0.75, creak: 1.6, dens: 0.9, tau: 0.034, sq: 1260 },
  ], v), D = 0.19, n = sec(D);
  const a = crunch(D, r, { size: p.size, density: p.dens, creak: p.creak, tau: p.tau, pack: 0.35 });
  // the squeak of compressed snow: a fast stick-slip train whose pitch climbs while it is squeezed
  const m = sec(0.055), f = glide(m, p.sq * 0.8, p.sq * 1.2).map((q, i) => q * (1 + 0.05 * Math.sin(i * 0.045)));
  let s = mul(osc(m, f, 'saw'), lumps(m, r, 130, 1.1));
  s = mul(mix([bp(s, p.sq * 1.9, 3), 1], [bp(s, p.sq * 3.1, 4), 0.6]), env(m, [[0, 0], [0.006, 1], [0.055, 0, 1.6]]));
  const bits = debris(D, r, { rate: 260, fLo: 1400, fHi: 6500, delay: 0.035 });
  const x = mix([unit(a), 1], [unit(s), 0.3, 0.006], [bits, 0.16]);
  void n;
  return masterHit(eq(x, [['hp', 330], ['peak', 1500, 3, 0.8], ['peak', 3600, -2, 1], ['hs', 5200, -11], ['lp', 11000]]), { rms150: -20.5, drive: 1.2, exc: 0, comp: 3, hpHz: 120 });
}

function snowPickup(r, v) {
  const a = crunch(0.15, r, { size: 1.1, density: 1.2, creak: 0.5, att: 0.07, pack: 0.2 });
  const b = crunch(0.1, r, { size: 0.8, density: 0.9, creak: 1.8, att: 0.04, pack: 0.6 });
  const c = crunch(0.09, r, { size: 0.65, density: 0.8, creak: 2, att: 0.03, pack: 0.6 });
  const d = v ? 0.15 : 0.17;
  return soft(mix([unit(a), 0.8], [unit(b), 0.9, d], [unit(c), 1, d + (v ? 0.11 : 0.13)]), -23, [['hs', 5200, -9]]);
}

function snowballThrow(r, v) {
  const D = pick([0.24, 0.21, 0.26], v);
  const w = whoosh(D, r, { fEdge: 600, fPeak: pick([2600, 3100, 2300], v), at: 0.35, width: 0.26, q: 1.4, air: 0.3, dop: 0.5 });
  const fl = powder(0.09, r, { f: 3000, tau: 0.02 });
  const pop = mul(osc(sec(0.07), glide(sec(0.07), 260, 520)), env(sec(0.07), [[0, 0], [0.008, 1], [0.07, 0, 1.5]]));
  return soft(mix([unit(w), 1], [unit(fl), 0.3, 0.03], [pop, 0.22, 0.02]), -21.5);
}

/** A snowball is packed bigger and bigger: squeezes that get faster, lower and louder. */
function snowballCharge(r) {
  const parts = []; let t = 0, gap = 0.19, g = 0.5, size = 0.6;
  for (let k = 0; k < 8; k++) {
    parts.push([unit(crunch(0.16, r, { size, density: 1.1, creak: 1.6, att: 0.06, pack: 0.5 })), g, t]);
    t += gap; gap *= 0.86; g = Math.min(1, g * 1.1); size *= 1.13;
  }
  const n = sec(t + 0.1), hum = mul(mix([osc(n, glide(n, 90, 210), 'tri'), 1], [osc(n, glide(n, 180.6, 423), 'sine'), 0.5]), env(n, [[0, 0], [t, 1, 2], [t + 0.1, 0]]));
  const air = mul(svf(pink(n, r), glide(n, 600, 3200), 3, 'bp'), env(n, [[0, 0], [t, 1, 2], [t + 0.1, 0]]));
  return soft(mix(...parts, [hum, 0.28], [unit(air), 0.3]), -20, [['hs', 6000, -6]]);
}

function snowballHit(r, v) {
  const p = pick([[190, 90, 1, 3000], [225, 110, 0.8, 3600], [165, 75, 1.2, 2600]], v), D = 0.3;
  const x = mix([transient(r, { ms: 2.5, tick: 0.2, hpHz: 1500 }), 0.8], [thump(0.14, { f0: p[0], f1: p[1], tp: 0.018, ta: 0.032, drive: 2.5 }), 0.8],
    [crunch(0.2, r, { size: p[2], density: 1.6, creak: 0.5, tau: 0.035 }), 1], [unit(powder(D, r, { f: p[3], tau: 0.055 })), 0.45, 0.006], [debris(D, r, { rate: 220, delay: 0.05 }), 0.14]);
  return masterHit(balance(eq(x, [['hs', 7000, -5]]), { mid: -2, hi: -8 }), { rms150: -17, drive: 1.4, exc: 0.3, comp: 2.5 });
}

/** Huge rolling snowball comes closer: rumble in turns, crunching once per half turn. */
function snowballBigRoll(r) {
  const D = 1.7, n = sec(D), rot = env(n, [[0, 2.6], [D, 5.2]]), ph = new Float32Array(n); let p = 0;
  for (let i = 0; i < n; i++) { p += rot[i] / 44100; ph[i] = p; }
  const turn = ph.map((q) => 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(Math.PI * 2 * q), 2));
  const swell = env(n, [[0, 0.1], [D * 0.75, 1, 1.4], [D, 0, 1.2]]);
  const low = mul(mul(lp(sat(mul(pink(n, r), 3), 1.5), 190), turn), swell);
  const bed = mul(mul(mul(bp(white(n, r), 1300, 0.6), lumps(n, r, 110, 2)), turn.map((q) => q * q)), swell);
  const gr = mul(mul(grains(D, r, { rate0: 900, rate1: 900, tauRate: 9, fLo: 500, fHi: 5000, pow: 2 }), turn.map((q) => q * q)), swell);
  const cr = []; let t = 0.12, k = 0;
  while (t < D - 0.25) { cr.push([unit(crunch(0.2, r, { size: 1.6, density: 1.3, creak: 1.1, tau: 0.06, pack: 1 })), 0.35 * (0.3 + t / D), t]); t += 0.2 - k * 0.011; k++; }
  return level(masterHit(mix([unit(low), 1], [unit(bed), 0.5], [unit(gr), 0.35], ...cr), { rms150: -25, drive: 1.3, exc: 0.5, comp: 2.5 }), -18);
}

void [knock, sweep, wander, reverb, hp, gain, peak, concat, silence, room, decay];

export const sounds = {
  whoosh_light: { n: 4, gain: 0.8, pitch: 0.1, make: whooshLight },
  whoosh_heavy: { n: 3, gain: 0.9, pitch: 0.08, make: whooshHeavy },
  whoosh_blade: { n: 3, gain: 0.8, pitch: 0.08, make: whooshBlade },
  whoosh_huge: { n: 2, gain: 1, pitch: 0.06, make: whooshHuge },
  snow_chunk: { n: 5, gain: 0.7, pitch: 0.12, make: snowChunk },
  snow_pickup: { n: 2, gain: 0.9, pitch: 0.07, make: snowPickup },
  snowball_throw: { n: 3, gain: 0.85, pitch: 0.08, make: snowballThrow },
  snowball_charge: { n: 1, gain: 0.9, pitch: 0.03, make: snowballCharge },
  snowball_hit: { n: 3, gain: 0.9, pitch: 0.08, make: snowballHit },
  snowball_big_roll: { n: 1, gain: 0.95, pitch: 0.04, make: snowballBigRoll },
};
