// Drive moves, supers, K.O., warnings. Big, but every sound has its own silhouette.
import { SR, sec, mix, mul, gain, env, decay, sweep, glide, wander, osc, white, pink, lp, hp, bp, eq, svf, sat, modal, reverse, reverb, echo, concat, silence, limit, peak, varispeed, tremolo, hardclip, mapStereo, dcBlock } from '../lib/dsp.js';
import { masterHit, transient, thump, knock, grains, crunch, powder, whoosh, lumps, room, boom, fire, shards, zap, chime, wood, tick, ping } from '../lib/kit.js';
import { unit, debris, softLevel as soft, level, plate, sleigh, noiseSweep, stack, subDrop, steam, coin, bellTone, balance } from '../lib/kit2.js';

export const kind = 'sfx';
const pick = (a, v) => a[v % a.length];
const N = { E2: 82.41, Bb2: 116.54, B2: 123.47, E3: 164.81, B3: 246.94, E4: 329.63, Gs4: 415.3, B4: 493.88, E5: 659.26, Gs5: 830.61, B5: 987.77, E6: 1318.5 };
/** mono hit -> stereo with a wide tail, levels handled per channel */
const wide = (x, o) => mapStereo(reverb(x, { stereo: true, ...o }), (c) => limit(dcBlock(c, 28), -1.5));

/** Ink and ice are pulled together: riser that stops dead. */
function impactCharge(r) {
  const D = 0.62, n = sec(D), up = env(n, [[0, 1], [D, 2.2, 1.8]]), am = env(n, [[0, 0], [0.02, 0.35], [D - 0.012, 1, 1.6], [D, 0]]);
  const s = stack(D, [58, 87.3, 116.6], { mod: up, cut: glide(n, 260, 4200, 1.5), q: 2.2, det: 0.009 });
  const gr = mul(s, tremolo(new Float32Array(n).fill(1), (t) => 14 + 46 * t, 0.65));
  const cy = reverse(plate(D, r, { fLo: 700, fHi: 11000, count: 70, tau: 0.22, hiTau: 0.5, tilt: 0.35 }));
  const ice = mul(grains(D, r, { rate0: 120, rate1: 1800, tauRate: 0.4, fLo: 900, fHi: 5600, pow: 2.2, noisy: 0.4 }), am);
  const air = noiseSweep(D, r, 380, 5200, { q: 1.8, curve: 1.4, shape: [[0, 0], [D - 0.01, 1, 2], [D, 0]] });
  return soft(mix([thump(0.12, { f0: 150, f1: 60, ta: 0.04 }), 0.6], [mul(unit(gr), am), 0.8], [fadeCut(cy), 0.35], [unit(ice), 0.35], [air, 0.45]), -15.5, [['peak', 3200, -3, 1], ['hs', 8000, -4]], 2.5);
}
const fadeCut = (x) => mul(x, env(x.length, [[0, 1], [x.length / SR - 0.01, 1], [x.length / SR, 0]]));

function bigHit(r, { f0 = 150, f1 = 38, D = 1.1, metal = 0.5, gl = 0.4, size = 1.8, ta = 0.15, boomG = 0.8, clangF = 240, chord = 0 } = {}) {
  const x = [
    [transient(r, { ms: 5, hpHz: 1300, tickHz: 1800 }), 1.1], [mul(hp(white(sec(0.05), r), 1200), decay(sec(0.05), 0.007)), 0.8],
    [thump(D, { f0, f1, tp: 0.04, ta, drive: 4.5, sub: 0.7 }), 1.15], [knock(0.2, r, { f: 230, tau: 0.04, q: 1.1 }), 0.9], [boom(D, r, { f0: 4200, f1: 90, tf: 0.1, ta: ta * 1.2, sub: 44 }), boomG],
    [plate(D, r, { fLo: clangF, fHi: 7500, count: 34, tau: 0.28, hiTau: 0.25, tilt: 0.45 }), metal, 0.003], [unit(crunch(0.45, r, { size, density: 1.8, creak: 0.8, tau: 0.1, pack: 1.2 })), 0.9],
    [unit(shards(D, r, { count: 46, fLo: 1500, fHi: 7000, tauRate: 0.12, ping: 0.03, delay: 0.012 })), gl * 0.5], [unit(powder(0.6, r, { f: 2500, tau: 0.16, att: 0.015 })), 0.3, 0.01], [debris(D, r, { rate: 170, delay: 0.12 }), 0.1],
  ];
  if (chord) { const n = sec(0.7); x.push([mul(sat(stack(0.7, [N.E2, N.B2, N.E3], { cut: sweep(n, 5200, 700, 0.14), q: 1 }), 3), decay(n, 0.2, 0.003)), chord]); }
  return mix(...x);
}

function impactHit(r, v) {
  const x = bigHit(r, { f0: pick([155, 140], v), f1: pick([40, 36], v), metal: 0.5, clangF: pick([240, 205], v), gl: 0.45 });
  return masterHit(room(balance(eq(x, [['hs', 7000, -5]])), { delay: 0.06, g: 0.24, verb: 0.16, tail: 0.3, size: 0.4 }), { rms150: -12, drive: 1.8, exc: 0.5, comp: 3 });
}

/** Afterburner start: thud, jet, whine. */
function rush(r, v) {
  const D = 0.5, n = sec(D), f = env(n, [[0, 420], [0.07, 3400, 0.6], [D, 620, 0.8]]);
  const jet = mul(svf(mix([white(n, r), 0.7], [pink(n, r), 1]), f, 1.4, 'bp'), env(n, [[0, 0], [0.045, 1, 0.7], [D, 0, 1.5]]));
  const s = mul(stack(D, [110, 165, 220], { mod: env(n, [[0, 0.8], [0.09, 2, 0.7], [D, 1.2]]), cut: f.map((q) => q * 1.1), q: 1.6 }), env(n, [[0, 0], [0.04, 1], [D, 0, 1.8]]));
  return masterHit(mix([thump(0.16, { f0: pick([180, 200], v), f1: 60, ta: 0.04, drive: 2.5 }), 0.75], [unit(jet), 0.9], [s, 0.4], [unit(zap(0.2, r, { hum: 140, f: 2600, tau: 0.05 })), 0.2], [unit(crunch(0.2, r, { size: 1.1, density: 1.4, tau: 0.04 })), 0.35]), { rms150: -17.5, drive: 1.3, exc: 0.4, comp: 3, lpHz: 9000 });
}

/** Special move with a price: blade-like shing that climbs a fifth. */
function ex(r, v) {
  const D = 0.6, n = sec(D), b = pick([1, 1.122], v);
  const sh = modal(n, [[1180, 1, 0.16], [1772, 0.8, 0.14], [2655, 0.6, 0.1], [3960, 0.4, 0.07], [5310, 0.25, 0.05]].map(([f, a, t], k) => ({ f: f * b, a, tau: t, ph: k })), env(n, [[0, 0.75], [0.06, 1, 0.6], [D, 1]]));
  const s = mul(stack(D, [N.E4 * b, N.B4 * b, N.E5 * b], { mod: env(n, [[0, 0.667], [0.07, 1, 0.5], [D, 1]]), cut: sweep(n, 6500, 900, 0.1), q: 1.4 }), decay(n, 0.12, 0.004));
  const w = whoosh(0.3, r, { fEdge: 900, fPeak: 4200, at: 0.28, width: 0.25, air: 0.2, dop: 0.2 });
  return masterHit(mix([unit(sh), 0.75], [s, 0.6], [unit(w), 0.45], [unit(zap(0.22, r, { hum: 120, f: 3000, tau: 0.05 })), 0.22], [thump(0.12, { f0: 230, f1: 95, ta: 0.03, drive: 2 }), 0.6], [sleigh(0.3, r, { f: 4600, count: 6, tau: 0.06, second: 0 }), 0.12, 0.05]), { rms150: -17.5, drive: 1.2, exc: 0.2, comp: 2.5, lpHz: 11000 });
}

/** Time stops: glassy crack, gong blooms, cold choir, sub falls away. */
function superFlash(r) {
  const D = 1.75, n = sec(D);
  const gong = plate(D, r, { fLo: 98, fHi: 5200, count: 70, tau: 1.1, hiTau: 0.22, tilt: 0.55, bloom: 0.05 });
  const choir = mul(svf(stack(D, [N.E3, N.B3, N.E4, N.Gs4], { mod: wander(n, 5, r).map((q) => 1 + 0.004 * q), cut: 2600, det: 0.005 }), 900, 1.2, 'bp'), env(n, [[0, 0], [0.16, 1, 0.8], [0.7, 0.7], [D, 0, 1.3]]));
  const ice = chime(D, r, [[N.E6, 1, 0.5], [N.E6 * 1.498, 0.7, 0.35], [N.E6 * 2.52, 0.4, 0.22], [N.E6 * 3.36, 0.22, 0.14]], { beat: 4 });
  const suck = mul(noiseSweep(0.9, r, 5200, 420, { q: 1.6 }), env(sec(0.9), [[0, 1], [0.9, 0, 0.6]]));
  const x = mix([transient(r, { ms: 5, tickHz: 2600 }), 0.9], [unit(shards(0.8, r, { count: 50, fLo: 2000, fHi: 9000, tauRate: 0.08, ping: 0.04 })), 0.35], [thump(0.4, { f0: 140, f1: 45, ta: 0.11, drive: 3, sub: 0.5 }), 1], [gong, 0.75], [unit(choir), 0.5], [unit(ice), 0.3], [subDrop(1.1, 88, 31, { tp: 0.35, ta: 0.4, att: 0.02 }), 0.65], [suck, 0.3, 0.01]);
  const m = masterHit(eq(x, [['peak', 3200, -3, 1], ['hs', 9000, -3]]), { rms150: -15, drive: 1.6, exc: 0.5, comp: 4, ceil: -3 });
  return wide(m, { size: 0.7, wet: 0.22, damp: 0.4, tail: 0.5, hpHz: 250 });
}

function superHit(r) {
  const x = bigHit(r, { f0: 165, f1: 34, D: 1.35, ta: 0.2, metal: 0.45, clangF: 165, size: 2.1, boomG: 1, chord: 0.75, gl: 0.5 });
  const y = mix(x, [bigHit(r, { f0: 120, f1: 45, D: 0.6, ta: 0.08, metal: 0.2, gl: 0.2 }), 0.4, 0.085]);
  return masterHit(room(balance(eq(y, [['hs', 7000, -5]]), { mid: -2 }), { delay: 0.075, g: 0.28, verb: 0.2, tail: 0.4, size: 0.55 }), { rms150: -11.5, drive: 1.9, exc: 0.5, comp: 3 });
}

/** Four icicles and one shake of the sleigh: the bar is full. */
function superReady(r) {
  const D = 1.1, parts = [];
  [N.E5, N.Gs5, N.B5, N.E6].forEach((f, k) => parts.push([chime(0.8, r, [[f, 1, 0.28], [f * 2.01, 0.45, 0.16], [f * 3.4, 0.2, 0.07], [f * 5.1, 0.08, 0.03]], { beat: 2 }), 0.7 + 0.1 * k, k * 0.062], [tick(0.02, r, { f: 3000, tau: 0.002 }), 0.12, k * 0.062]));
  parts.push([sleigh(0.5, r, { tau: 0.1 }), 0.28, 0.19], [mul(stack(0.6, [N.E4, N.B4], { cut: 1500 }), env(sec(0.6), [[0, 0], [0.19, 0.4], [0.24, 1], [0.6, 0, 1.4]])), 0.22]);
  void D;
  return soft(mix(...parts), -18.5, [['hs', 9000, -3]]);
}

/** All energy leaks out: whine falls, steam, frost creeps in. */
function burnout(r) {
  const D = 1.3, n = sec(D), m = env(n, [[0, 1], [0.05, 1.06], [D, 0.2, 0.75]]);
  const s = mul(stack(D, [220, 277.2, 329.6], { mod: m.map((q, i) => q * (1 + 0.02 * Math.sin(i / SR * 60))), cut: env(n, [[0, 3600], [D, 240, 0.6]]), q: 2.4, det: 0.01 }), env(n, [[0, 0], [0.008, 1], [0.9, 0.5], [D, 0]]));
  const st = steam(1.0, r, { f0: 6200, f1: 1800, shape: [[0, 0], [0.02, 1], [0.35, 0.45], [1, 0, 1.4]] });
  const fz = mul(grains(D, r, { rate0: 300, rate1: 90, tauRate: 0.6, fLo: 1400, fHi: 6500, pow: 1.8, noisy: 0.3 }), env(n, [[0, 0.1], [0.4, 1], [D, 0]]));
  return masterHit(mix([thump(0.25, { f0: 210, f1: 46, tp: 0.05, ta: 0.07, drive: 3 }), 0.9], [s, 0.75], [st, 0.42], [unit(fz), 0.2]), { rms150: -16, drive: 1.6, exc: 0.5, comp: 4, lpHz: 10000 });
}

function burnoutEnd(r) {
  const D = 0.6, n = sec(D), m = env(n, [[0, 0.35], [0.22, 1, 0.8], [D, 1]]);
  const s = mul(stack(D, [220, 329.6], { mod: m, cut: env(n, [[0, 300], [0.22, 3800], [D, 700, 0.6]]), q: 2 }), env(n, [[0, 0], [0.2, 1, 1.4], [D, 0, 0.8]]));
  return soft(mix([s, 0.7], [chime(0.4, r, [[N.B5, 1, 0.16], [N.E6, 0.8, 0.14], [N.E6 * 2.7, 0.2, 0.05]]), 0.4, 0.21], [unit(crunch(0.12, r, { size: 0.8, creak: 1.2, tau: 0.03 })), 0.35, 0.2], [noiseSweep(0.24, r, 500, 4200, { q: 1.5, shape: [[0, 0], [0.22, 1, 2], [0.24, 0]] }), 0.25]), -18.5);
}

/** Roar through a frozen throat, furnace door opens, tritone brass. */
function rageOn(r) {
  const D = 1.35, n = sec(D), f = env(n, [[0, 62], [0.22, 104, 0.7], [0.8, 92], [D, 54, 1.4]]).map((q, i) => q * (1 + 0.05 * Math.sin(i / SR * 2 * Math.PI * 27)));
  let th = mix([osc(n, f, 'saw'), 1], [osc(n, f.map((q) => q * 1.498), 'saw'), 0.35], [mul(white(n, r), osc(n, f, 'pulse', 0, 0.3).map((q) => (q > 0 ? 0.7 : 0.15))), 0.8]);
  const o1 = env(n, [[0, 300], [0.2, 760], [0.8, 640], [D, 350]]), o2 = env(n, [[0, 900], [0.2, 1250], [0.8, 1080], [D, 800]]);
  th = mix([svf(th, o1, 5, 'bp'), 1], [svf(th, o2, 6, 'bp'), 0.7], [bp(th, 2650, 5), 0.35], [lp(th, 240), 0.5]);
  th = mul(sat(unit(th), 5), env(n, [[0, 0], [0.05, 0.8], [0.22, 1], [0.85, 0.7], [D, 0, 1.2]]));
  const br = mul(sat(stack(1.1, [N.E2, N.Bb2, N.E3], { cut: env(sec(1.1), [[0, 500], [0.07, 3600], [1.1, 400, 0.6]]), q: 1.2, det: 0.007 }), 3), env(sec(1.1), [[0, 0], [0.02, 1], [1.1, 0, 1.3]]));
  const fi = mul(unit(fire(D, r, { body: 800, crackle: 1 })), env(n, [[0, 0], [0.03, 1], [0.3, 0.6], [D, 0]]));
  const x = mix([transient(r, { ms: 4 }), 0.7], [thump(0.6, { f0: 140, f1: 40, tp: 0.05, ta: 0.15, drive: 4, sub: 0.5 }), 1], [unit(th), 0.8], [br, 0.55], [fi, 0.5]);
  return masterHit(room(balance(eq(x, [['hs', 7000, -5]]), { mid: 1, hi: -9 }), { verb: 0.15, tail: 0.2, size: 0.5 }), { rms150: -13.5, drive: 1.7, exc: 0.4, comp: 3 });
}

/** Lub-dub, and the body cracks a little more each time. */
function lowHealth(r) {
  const beat = (f, g) => mix([thump(0.22, { f0: f * 1.7, f1: f, tp: 0.02, ta: 0.05, drive: 3, sub: 0.3 }), g], [mul(bp(white(sec(0.06), r), 260, 2), decay(sec(0.06), 0.014)), g * 0.8]);
  const cr = grains(0.5, r, { rate0: 60, rate1: 30, tauRate: 0.2, fLo: 1500, fHi: 6500, pow: 1.4, noisy: 0.3, tauLo: 0.0008, tauHi: 0.004 });
  return masterHit(mix([beat(62, 1), 1], [beat(54, 0.8), 1, 0.19], [unit(cr), 0.2, 0.24], [unit(crunch(0.1, r, { size: 0.6, creak: 2, density: 0.5, tau: 0.02, pack: 0 })), 0.22, 0.3]), { rms150: -18.5, drive: 1.6, exc: 0.8, comp: 3 });
}

/** The last hit: everything at once, then three slow echoes walk away. */
function ko(r) {
  const h = bigHit(r, { f0: 175, f1: 33, D: 1.5, ta: 0.22, metal: 0.55, clangF: 190, size: 2.2, gl: 0.6, boomG: 1.1, chord: 0.5 });
  const slow = lp(varispeed(h, 0.6), 1500);
  const x = mix([h, 1], [gain(unit(slow), peak(h)), 0.45, 0.24], [lp(gain(unit(slow), peak(h)), 800), 0.28, 0.52], [lp(gain(unit(slow), peak(h)), 480), 0.18, 0.82]);
  const y = mul(x, env(x.length, [[0, 1], [1.3, 1], [2.1, 0, 1.2]])).slice(0, sec(2.1));
  return masterHit(room(balance(eq(y, [['hs', 7000, -5]]), { mid: -2 }), { delay: 0.08, g: 0.2, verb: 0.2, size: 0.6, tail: 0.3 }), { rms150: -11, drive: 2, exc: 0.5, comp: 3 });
}

/** The snowman bursts: cinematic explosion with a long rumble. */
function koBoom(r) {
  const D = 2.7, n = sec(D);
  const b = boom(D, r, { f0: 5200, f1: 65, tf: 0.16, ta: 0.5, sub: 38, drive: 5, subTa: 0.6 });
  const b2 = boom(1.6, r, { f0: 2600, f1: 80, tf: 0.12, ta: 0.3, sub: 46 });
  const rum = mul(lp(mul(pink(n, r), lumps(n, r, 18, 0.8).map((q) => 0.3 + 0.7 * q)), 150), env(n, [[0, 0], [0.2, 1], [D, 0, 1.2]]));
  const x = mix([transient(r, { ms: 6, hpHz: 900, lpHz: 8000 }), 1.1], [b, 1.1], [b2, 0.5, 0.11], [subDrop(1.8, 84, 23, { tp: 0.4, ta: 0.65 }), 0.8], [plate(1.6, r, { fLo: 90, fHi: 3200, count: 40, tau: 0.7, hiTau: 0.2, tilt: 0.6 }), 0.35], [unit(crunch(0.8, r, { size: 2.4, density: 2, tau: 0.22, pack: 1 })), 0.7], [debris(D, r, { rate: 320, fLo: 600, fHi: 5200, delay: 0.16, tau: 0.8 }), 0.22], [unit(rum), 0.45]);
  const m = masterHit(balance(eq(x, [['hs', 7000, -5]]), { mid: -3, hi: -12 }), { rms150: -11.5, drive: 1.9, exc: 0.5, comp: 3, ceil: -2.5 });
  return wide(mul(m, env(m.length, [[0, 1], [1.9, 1], [D, 0, 1.2]])), { size: 0.75, wet: 0.2, damp: 0.6, tail: 0.6, hpHz: 120 });
}

function slowmo(r, dir) {
  const D = dir > 0 ? 0.85 : 0.55, n = sec(D), m = dir > 0 ? env(n, [[0, 1], [D, 0.13, 0.7]]) : env(n, [[0, 0.2], [D - 0.03, 1.15, 1.7], [D, 1.15]]);
  const s = stack(D, [146.8, 220, 293.7], { mod: m, cut: m.map((q) => 250 + 2600 * q * q), q: 1.5, det: 0.008 });
  const w = svf(mix([white(n, r), 0.5], [pink(n, r), 1.2]), m.map((q) => 160 + 3600 * q), 1.8, 'bp');
  const e = dir > 0 ? env(n, [[0, 0], [0.02, 1], [0.5, 0.75], [D, 0]]) : env(n, [[0, 0], [D - 0.04, 1, 1.8], [D, 0]]);
  const wow = osc(n, m.map((q) => 22 * q), 'sine').map((q) => 0.75 + 0.25 * q);
  const x = mix([mul(mul(s, e), wow), 0.7], [mul(unit(w), e), 0.6], [mul(osc(n, m.map((q) => 105 * q + 22)), e), 0.5]);
  return soft(dir > 0 ? x : mix(x, [thump(0.1, { f0: 190, f1: 90, ta: 0.022, drive: 2 }), 0.7, D - 0.035]), -18.5, [['hs', 6000, -5]]);
}

/** Boxing bell, taiko, sleigh: get up and fight. */
function roundStart(r) {
  const b = (g) => bellTone(1.6, r, 610, { tau: 0.75, strike: 0.9 }).map((q) => q * g);
  const tk = mix([thump(0.8, { f0: 128, f1: 52, tp: 0.05, ta: 0.19, drive: 3, sub: 0.5 }), 1], [knock(0.12, r, { f: 310, tau: 0.02 }), 0.8], [transient(r, { ms: 3, hpHz: 1400 }), 0.5]);
  const x = mix([tk, 1], [b(1), 0.5], [b(0.8), 0.5, 0.17], [tk, 0.7, 0.17], [sleigh(0.6, r, { count: 14, tau: 0.12 }), 0.22], [sleigh(0.6, r, { count: 14, tau: 0.12 }), 0.2, 0.17], [unit(crunch(0.3, r, { size: 1.5, density: 1.4, tau: 0.07 })), 0.4]);
  const m = masterHit(eq(x, [['hs', 9000, -3]]), { rms150: -14.5, drive: 1.5, exc: 0.6, comp: 4, ceil: -2.5 });
  return wide(m, { size: 0.55, wet: 0.16, damp: 0.5, tail: 0.4, hpHz: 250 });
}

/** Tick, tock, ding. */
function timeWarning(r) {
  const tk = (f) => mix([wood(0.07, r, { f, tau: 0.014, crack: 0.8 }), 1], [unit(tick(0.02, r, { f: 3200, tau: 0.002 })), 0.5]);
  const d = (g) => coin(0.5, 1396, { tau: 0.16, bright: 0.8 }).map((q) => q * g);
  return soft(mix([tk(920), 0.8], [d(1), 0.45], [tk(690), 0.7, 0.16], [tk(920), 0.8, 0.32], [d(1), 0.5, 0.32]), -18.5, [['hs', 9000, -4]]);
}

void [wander, echo, concat, silence, hardclip, ping, level];

export const sounds = {
  impact_charge: { n: 1, gain: 0.95, pitch: 0.02, make: impactCharge },
  impact_hit: { n: 2, gain: 1, pitch: 0.04, make: impactHit },
  rush: { n: 2, gain: 0.9, pitch: 0.04, make: rush },
  ex: { n: 2, gain: 0.85, pitch: 0.02, make: ex },
  super_flash: { n: 1, gain: 1, pitch: 0, make: superFlash },
  super_hit: { n: 1, gain: 1, pitch: 0.03, make: superHit },
  super_ready: { n: 1, gain: 0.8, pitch: 0, make: superReady },
  burnout: { n: 1, gain: 0.9, pitch: 0.02, make: burnout },
  burnout_end: { n: 1, gain: 0.8, pitch: 0.02, make: burnoutEnd },
  rage_on: { n: 1, gain: 1, pitch: 0.03, make: rageOn },
  low_health: { n: 1, gain: 0.8, pitch: 0.02, make: lowHealth },
  ko: { n: 1, gain: 1, pitch: 0.02, make: ko },
  ko_boom: { n: 1, gain: 1, pitch: 0.03, make: koBoom },
  slowmo_in: { n: 1, gain: 0.9, pitch: 0.02, make: (r) => slowmo(r, 1) },
  slowmo_out: { n: 1, gain: 0.9, pitch: 0.02, make: (r) => slowmo(r, -1) },
  round_start: { n: 1, gain: 0.95, pitch: 0, make: roundStart },
  time_warning: { n: 1, gain: 0.85, pitch: 0, make: timeWarning },
};
