// Feet, falls, wheels, springs and everything that rolls.
import { SR, sec, mix, mul, gain, env, decay, sweep, glide, wander, osc, white, pink, brown, lp, hp, bp, eq, svf, sat, modal, loopify, concat, comb, reverse, tremolo, resample } from '../lib/dsp.js';
import { masterHit, transient, thump, knock, grains, crunch, powder, whoosh, lumps, room, boing, engine, wood, rubberSqueak, tick, panRing } from '../lib/kit.js';
import { unit, debris, softLevel as soft, level, plate, balance } from '../lib/kit2.js';

export const kind = 'sfx';
const pick = (a, v) => a[v % a.length];
const DARK = ['hs', 5200, -9];

function jump(r, v) {
  const p = pick([[190, 430], [215, 480], [170, 400]], v), n = sec(0.17);
  const push = crunch(0.1, r, { size: 0.9, density: 1.2, creak: 1.2, tau: 0.022, pack: 0.9 });
  const w = whoosh(0.22, r, { fEdge: 450, fPeak: 2300, at: 0.5, width: 0.3, dop: -0.2, air: 0.2, colour: 0.6 });
  // a hint of cartoon: short rising "fwip"
  const f = mul(mix([osc(n, glide(n, p[0], p[1], 0.8), 'tri'), 1], [osc(n, glide(n, p[0] * 2, p[1] * 2, 0.8)), 0.3]), env(n, [[0, 0], [0.012, 1], [0.17, 0, 1.4]]));
  return soft(mix([unit(push), 0.8], [unit(w), 0.5, 0.015], [f, 0.4, 0.01]), -21.5, [DARK]);
}

function doubleJump(r, v) {
  const n = sec(0.2), up = pick([[330, 820], [370, 930]], v);
  const w = whoosh(0.22, r, { fEdge: 900, fPeak: 3400, at: 0.4, width: 0.26, dop: -0.25, air: 0.25, colour: 0.4 });
  const f = mul(mix([osc(n, glide(n, up[0], up[1], 0.7), 'tri'), 1], [osc(n, glide(n, up[0] * 1.5, up[1] * 1.5, 0.7)), 0.35]), env(n, [[0, 0], [0.01, 1], [0.2, 0, 1.3]]));
  const puff = powder(0.12, r, { f: 2200, tau: 0.03 });
  return soft(mix([unit(w), 0.6, 0.01], [f, 0.5], [unit(puff), 0.6]), -21.5, [DARK]);
}

function land(r, v) {
  const p = pick([[135, 68, 1.3], [150, 76, 1.1], [122, 60, 1.5]], v);
  const foot = (g, s) => mix([thump(0.13, { f0: p[0] * s, f1: p[1] * s, tp: 0.02, ta: 0.032, drive: 2 }), 0.9 * g], [unit(crunch(0.16, r, { size: p[2], density: 1.2, creak: 0.8, tau: 0.036, pack: 1 })), 0.75 * g]);
  const x = mix(foot(1, 1), [foot(0.7, 1.12), 1, r.range(0.014, 0.024)], [unit(powder(0.2, r, { f: 2400, tau: 0.05 })), 0.16, 0.01]);
  return masterHit(balance(eq(x, [DARK]), { mid: -4, hi: -11 }), { rms150: -21, drive: 1.2, exc: 0.3, comp: 2 });
}

function dash(r, v) {
  const D = pick([0.26, 0.24, 0.28], v);
  const w = whoosh(D, r, { fEdge: 380, fPeak: pick([1900, 2200, 1650], v), at: 0.3, width: 0.3, q: 1.2, air: 0.3, dop: 0.4, colour: 0.6 });
  const skid = crunch(D, r, { size: 1, density: 1.7, creak: 1.3, att: 0.05, pack: 0.3 });
  return soft(mix([unit(w), 0.9], [unit(skid), 0.75], [thump(0.07, { f0: 170, f1: 90, ta: 0.016, drive: 1.5 }), 0.5]), -21, [DARK]);
}

function backdash(r, v) {
  const D = pick([0.23, 0.21], v);
  const w = whoosh(D, r, { fEdge: 420, fPeak: pick([1500, 1700], v), at: 0.22, width: 0.28, q: 1.3, air: 0.15, dop: 0.7, colour: 0.6 });
  const s1 = crunch(0.09, r, { size: 0.9, density: 1.3, creak: 1.4, tau: 0.02, pack: 0.8 }), s2 = crunch(0.12, r, { size: 1.1, density: 1.2, creak: 1.1, tau: 0.028, pack: 1 });
  return soft(mix([unit(w), 0.8], [unit(s1), 0.6], [unit(s2), 0.7, D * 0.62]), -22, [DARK]);
}

/** Lands flat: whump, rebound, powder settles. */
function knockdown(r, v) {
  const p = pick([[120, 46, 1.6], [105, 41, 1.9], [135, 52, 1.4]], v);
  const a = mix([thump(0.3, { f0: p[0], f1: p[1], tp: 0.03, ta: 0.075, drive: 3, sub: 0.4 }), 1], [unit(crunch(0.35, r, { size: p[2], density: 1.5, creak: 1, tau: 0.075, pack: 1.2 })), 0.9], [knock(0.1, r, { f: 240, tau: 0.02 }), 0.6]);
  const b = mix([thump(0.16, { f0: p[0] * 1.2, f1: p[1] * 1.3, tp: 0.02, ta: 0.04, drive: 2 }), 0.45], [unit(crunch(0.18, r, { size: p[2] * 0.8, density: 1.2, creak: 1.3, tau: 0.04 })), 0.4]);
  const x = mix(a, [b, 1, 0.14], [unit(powder(0.5, r, { f: 2600, tau: 0.13, att: 0.02 })), 0.22, 0.02], [debris(0.6, r, { rate: 150, delay: 0.12 }), 0.09]);
  return masterHit(balance(eq(x, [['hs', 6000, -7]]), { mid: -4, hi: -11 }), { rms150: -15.5, drive: 1.5, exc: 0.5, comp: 3 });
}

/** Against a wall: smack, ice cracks, then bits slide down. */
function wallSplat(r, v) {
  const sm = mul(svf(white(sec(0.08), r), sweep(sec(0.08), 6500, 900, 0.012), 0.8, 'lp'), decay(sec(0.08), 0.016));
  const crack = plate(0.4, r, { fLo: pick([620, 520], v), fHi: 6500, count: 22, tau: 0.07, hiTau: 0.3, tilt: 0.5 });
  const slide = mul(svf(crunch(0.6, r, { size: 1.1, density: 1.4, creak: 1.5, att: 0.1, pack: 0.1 }), glide(sec(0.6), 3200, 900), 0.8, 'bp'), env(sec(0.6), [[0, 0], [0.08, 0.6], [0.6, 0, 1.2]]));
  const x = mix([transient(r, { ms: 4, hpHz: 1400 }), 1], [thump(0.35, { f0: 145, f1: 48, tp: 0.03, ta: 0.085, drive: 3.5, sub: 0.5 }), 1.1], [unit(sm), 0.9], [crack, 0.35, 0.004],
    [wood(0.2, r, { f: pick([210, 180], v), tau: 0.045, crack: 0.5 }), 0.5], [unit(crunch(0.3, r, { size: 1.5, density: 1.6, tau: 0.08, pack: 1 })), 0.8], [unit(slide), 0.3, 0.18], [debris(0.7, r, { rate: 160, delay: 0.16 }), 0.1]);
  return masterHit(room(balance(eq(x, [['hs', 7000, -6]])), { delay: 0.05, g: 0.2, verb: 0.1, tail: 0.15 }), { rms150: -13.5, drive: 1.6, exc: 0.5, comp: 3 });
}

function groundBounce(r, v) {
  const b = boing(0.42, r, { f: pick([92, 108], v), rate: 9, depth: 0.35, rise: 0.9, bright: 0.75 });
  const x = mix([transient(r, { ms: 3 }), 0.8], [thump(0.3, { f0: 150, f1: 52, tp: 0.028, ta: 0.08, drive: 3, sub: 0.4 }), 1.1], [unit(crunch(0.26, r, { size: 1.4, density: 1.3, tau: 0.06, pack: 1 })), 0.8], [unit(b), 0.42, 0.02], [debris(0.45, r, { rate: 140, delay: 0.1 }), 0.08]);
  return masterHit(balance(eq(x, [['hs', 7000, -6]])), { rms150: -15, drive: 1.5, exc: 0.4, comp: 3 });
}

/** Shakes the snow off: three quick rustles, the last one is a stamp. */
function getup(r, v) {
  const parts = [], d = pick([0.085, 0.1], v);
  for (let k = 0; k < 4; k++) parts.push([unit(mul(powder(0.1, r, { f: k % 2 ? 2600 : 1900, tau: 0.035, att: 0.02 }), 1)), 0.5 + 0.1 * (k % 2), k * d]);
  parts.push([unit(crunch(0.15, r, { size: 1.1, density: 1.2, creak: 1.3, tau: 0.034, pack: 1 })), 0.9, 4 * d], [thump(0.1, { f0: 140, f1: 75, ta: 0.025, drive: 1.5 }), 0.5, 4 * d], [debris(0.5, r, { rate: 120, delay: 0.05 }), 0.12]);
  return soft(mix(...parts), -23, [DARK]);
}

/** Toy car that takes itself very seriously: electric whine, gear rattle, spinning tyres. */
function wheelsRev(r, v) {
  const D = 0.75, n = sec(D), f = env(n, [[0, 120], [0.16, 420, 0.7], [0.24, 330], [0.52, pick([760, 690], v), 0.8], [D, 240, 1.4]]);
  const am = env(n, [[0, 0], [0.03, 0.8], [0.5, 1], [D, 0, 1.4]]);
  const w = mix([osc(n, f, 'saw'), 0.6], [osc(n, f.map((q) => q * 3.02), 'pulse', 0, 0.3), 0.25], [osc(n, f.map((q) => q * 6.97), 'saw'), 0.12]);
  const gear = mul(mul(bp(white(n, r), 2600, 1.2), osc(n, f.map((q) => q * 0.25), 'pulse', 0, 0.2).map((q) => (q > 0 ? 1 : 0.1))), am);
  const motor = engine(D, r, { freq: f.map((q) => q * 0.11 + 18), rough: 0.2, chain: 0.05, bright: 0.8 });
  const tyre = mul(svf(pink(n, r), f.map((q) => q * 4), 4, 'bp'), env(n, [[0, 0], [0.2, 0.4], [0.5, 1], [D, 0]]));
  return soft(mix([unit(mul(svf(w, f.map((q) => 900 + q * 3), 1.2, 'lp'), am)), 0.55], [unit(gear), 0.35], [mul(motor, am), 0.6], [unit(tyre), 0.35]), -19.5, [['hp', 90], ['peak', 3200, -3, 1], ['hs', 8000, -5]]);
}

function springBoing(r, v) {
  const b = boing(pick([0.62, 0.55, 0.7], v), r, { f: pick([135, 165, 112], v), rate: pick([12, 14, 10], v), depth: 0.5, rise: 0.5, bright: 1.1 });
  return masterHit(mix([unit(b), 1], [tick(0.03, r, { f: 2400, tau: 0.004 }), 0.4], [thump(0.08, { f0: 200, f1: 120, ta: 0.02, drive: 1.5 }), 0.4]), { rms150: -18, drive: 1.1, exc: 0.2, comp: 2.5 });
}

/** Office chair: worn bearing squeaks once per turn while it slows down, castors clatter. */
function chairSpin(r) {
  const D = 1.25, n = sec(D), parts = []; let t = 0.02, gap = 0.12, k = 0;
  while (t < D - 0.14) {
    const g = 1 - 0.5 * t / D, m = sec(0.1), f = r.range(1450, 1700) * (1 - 0.25 * t / D) * (k % 2 ? 0.82 : 1);
    const s = mul(osc(m, env(m, [[0, f * 0.86], [0.05, f * 1.1], [0.1, f * 0.95]]), 'pulse', 0, 0.2), env(m, [[0, 0], [0.02, 1], [0.1, 0, 1.2]]));
    parts.push([mix([bp(s, f * 1.0, 5), 1], [bp(s, f * 2, 6), 0.4]), 0.34 * g, t]);
    parts.push([mix([unit(tick(0.03, r, { f: 900, q: 1.5, tau: 0.007 })), 1], [unit(tick(0.02, r, { f: 2600, q: 1, tau: 0.003 })), 0.5]), 0.6 * g, t + 0.03], [unit(tick(0.03, r, { f: 700, q: 1.5, tau: 0.007 })), 0.4 * g, t + gap * 0.55]);
    t += gap; gap *= 1.13; k++;
  }
  const sw = mul(mul(svf(pink(n, r), 900, 1, 'bp'), env(n, [[0, 0], [0.1, 1], [D, 0, 0.8]])), tremolo(new Float32Array(n).fill(1), (q) => 8.3 * Math.exp(-q * 0.95), 0.8));
  return soft(mix(...parts, [unit(sw), 0.3]), -20, [['hs', 7000, -5]]);
}

// ---- loops

/** Rolling snowball: two uneven turns, rumble and crunch. */
function rollLoop(r) {
  const D = 1.44 + 0.3, n = sec(D), T = 1.44 / 4;
  const turn = new Float32Array(n); for (let i = 0; i < n; i++) turn[i] = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(Math.PI * 2 * i / SR / T), 2);
  const low = mul(sat(mul(lp(pink(n, r), 210), 5), 1.6), turn), bed = mul(mul(bp(white(n, r), 1250, 0.6), lumps(n, r, 110, 2)), turn);
  const gr = mul(grains(D, r, { rate0: 800, rate1: 800, tauRate: 9, fLo: 500, fHi: 4200, pow: 2 }), turn);
  return loopify(balance(eq(mix([unit(low), 0.9], [unit(bed), 0.6], [unit(gr), 0.4]), [['hp', 45], DARK]), { mid: 0, hi: -9 }), 0.3);
}

/** Vacuum cleaner with a sock in the hose. All tonal parts have whole periods in the loop. */
function vacuumLoop(r) {
  const L = 2, X = 0.3, n = sec(L + X), f0 = 117; const t = (k) => Math.sin(2 * Math.PI * k);
  const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = f0 * (1 + 0.012 * t(i / SR * 1.5) + 0.006 * t(i / SR * 4));
  let m = mix([osc(n, f, 'saw'), 0.8], [osc(n, f.map((q) => q * 6), 'saw'), 0.45], [osc(n, f.map((q) => q * 17), 'sine'), 0.18]);
  m = mix([bp(m, 480, 1), 1], [bp(m, 1450, 2), 0.8], [lp(m, 260), 0.8]);
  const air = mix([bp(white(n, r), 1100, 1.1), 1], [bp(white(n, r), 2900, 2), 0.5], [pink(n, r), 0.5]);
  const sock = new Float32Array(n); for (let i = 0; i < n; i++) sock[i] = 0.8 + 0.2 * Math.sign(t(i / SR * 11)) * (0.5 + 0.5 * t(i / SR * 0.5));
  const tone = (c) => eq(c, [['hp', 80], ['peak', 3000, -3, 1], ['hs', 7000, -6]]);
  return mix([loopify(tone(unit(m)), X, false), 0.8], [loopify(tone(mul(unit(air), lp(sock, 60))), X), 0.75]); // the motor repeats exactly, the air does not
}

/** Tank tracks: links clank over the sprocket, diesel below. */
function tracksLoop(r) {
  const L = 1.6, N = 16, n = sec(L), o = new Float32Array(n); const put = (x, g, at) => { const s = Math.round(at * SR); for (let i = 0; i < x.length; i++) o[(s + i) % n] += x[i] * g; };
  for (let k = 0; k < N; k++) {
    const at = k * L / N + r.range(0, 0.008), acc = k % 4 === 0 ? 1 : k % 2 ? 0.62 : 0.78;
    put(plate(0.16, r, { fLo: k % 2 ? 380 : 320, fHi: 5200, count: 16, tau: 0.045, hiTau: 0.3, tilt: 0.6 }), 0.5 * acc, at);
    put(thump(0.09, { f0: 170, f1: 80, ta: 0.02, drive: 2 }), 0.7 * acc, at);
    put(unit(crunch(0.1, r, { size: 1.2, density: 1.3, creak: 0.5, tau: 0.025 })), 0.35, at + 0.02);
    if (k % 8 === 5) { const m = sec(0.12); put(mul(bp(osc(m, glide(m, 1250, 1500), 'saw'), 1500, 6), env(m, [[0, 0], [0.03, 1], [0.12, 0]])), 0.35, at); }
  }
  const e = loopify(engine(L + 0.2, r, { freq: 32.5, rough: 0.15, chain: 0, bright: 0.6 }), 0.2, false); // 52 whole turns
  const y = eq(mix(o, [unit(e), 0.6]), [['hp', 55], ['hs', 6000, -6]]);
  return balance(concat(y, y), { mid: 1, hi: -7 }).slice(n, 2 * n); // second round: filters and compressors have settled, the loop stays seamless
}

void [hp, gain, wander, brown, concat, comb, reverse, resample, modal, rubberSqueak, panRing];

export const sounds = {
  jump: { n: 3, gain: 0.8, pitch: 0.07, make: jump },
  double_jump: { n: 2, gain: 0.85, pitch: 0.07, make: doubleJump },
  land: { n: 3, gain: 0.8, pitch: 0.09, make: land },
  dash: { n: 3, gain: 0.85, pitch: 0.08, make: dash },
  backdash: { n: 2, gain: 0.85, pitch: 0.08, make: backdash },
  knockdown: { n: 3, gain: 0.95, pitch: 0.06, make: knockdown },
  wall_splat: { n: 2, gain: 1, pitch: 0.05, make: wallSplat },
  ground_bounce: { n: 2, gain: 0.95, pitch: 0.06, make: groundBounce },
  getup: { n: 2, gain: 0.8, pitch: 0.08, make: getup },
  wheels_rev: { n: 2, gain: 0.85, pitch: 0.06, make: wheelsRev },
  spring_boing: { n: 3, gain: 0.85, pitch: 0.08, make: springBoing },
  chair_spin: { n: 1, gain: 0.85, pitch: 0.05, make: chairSpin },
  roll_loop: { n: 1, gain: 0.9, pitch: 0.04, loop: true, peak: -12, make: rollLoop },
  vacuum_loop: { n: 1, gain: 0.9, pitch: 0.02, loop: true, peak: -12, make: vacuumLoop },
  tracks_loop: { n: 1, gain: 0.95, pitch: 0.03, loop: true, peak: -12, make: tracksLoop },
};
