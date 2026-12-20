// Body parts with a warranty problem: chainsaw, laser, gatling, rockets, tesla coil, presents, elves, pans, bells.
import { SR, sec, mix, mul, gain, env, decay, sweep, glide, wander, osc, fm, white, pink, lp, hp, bp, hp4, eq, svf, sat, reverb, loopify, limit, dcBlock, mapStereo, tremolo, concat, comb } from '../lib/dsp.js';
import { masterHit, transient, thump, knock, grains, crunch, powder, whoosh, lumps, room, boom, fire, shards, zap, chime, wood, tick, engine, panRing, boing } from '../lib/kit.js';
import { unit, debris, softLevel as soft, level, plate, sleigh, noiseSweep, stack, subDrop, steam, coin, bellTone, balance } from '../lib/kit2.js';
import { shout, row } from '../lib/throat.js';

export const kind = 'sfx';
const pick = (a, v) => a[v % a.length];
const wide = (x, o) => mapStereo(reverb(x, { stereo: true, ...o }), (c) => limit(dcBlock(c, 28), -1.5));
const HS = ['hs', 7000, -5];

// ---- chainsaw

function sawStart(r) {
  // one pull that fails, one that does not
  const pull = (d, g) => { const n = sec(d), f = env(n, [[0, 30], [d * 0.5, 150, 0.8], [d, 40]]); const z = mul(mul(bp(white(n, r), 2300, 1.2), osc(n, f, 'pulse', 0, 0.25).map((q) => (q > 0 ? 1 : 0.06))), env(n, [[0, 0], [d * 0.3, 1], [d, 0]])); return gain(unit(z), g); };
  const cough = mul(engine(0.3, r, { freq: env(sec(0.3), [[0, 26], [0.3, 11]]), rough: 0.7, chain: 0 }), env(sec(0.3), [[0, 0.9], [0.3, 0]]));
  const D = 0.95, n = sec(D), f = env(n, [[0, 16], [0.12, 34], [0.34, 128, 0.7], [0.55, 112], [D, 52, 0.7]]);
  const run = mul(engine(D, r, { freq: f, rough: 0.2, chain: 0.55, bright: 1.1 }), env(n, [[0, 0.3], [0.12, 0.8], [0.3, 1], [D - 0.12, 0.7], [D, 0]]));
  return level(balance(eq(mix([pull(0.2, 0.5), 1], [cough, 0.6, 0.12], [pull(0.22, 0.55), 1, 0.42], [run, 1, 0.56]), [HS]), { mid: 1, hi: -5 }), -16.5);
}
const sawIdle = (r) => loopify(balance(eq(engine(1.9, r, { freq: (t) => 37.5 + 1.2 * Math.sin(2 * Math.PI * t * 2 / 1.6), rough: 0.35, chain: 0.2, bright: 1 }), [['hp', 70], ['hs', 5500, -6]]), { mid: 3, hi: -7 }), 0.3, false); // 60 whole turns in 1.6 s
function sawRev(r, v) {
  const D = pick([0.85, 0.75], v), n = sec(D), top = pick([138, 150], v);
  const f = env(n, [[0, 42], [0.16, top, 0.6], [D * 0.6, top * 0.94], [D, 50, 0.8]]);
  const x = mul(engine(D, r, { freq: f, rough: 0.12, chain: 0.8, bright: 1.15 }), env(n, [[0, 0.4], [0.1, 1], [D * 0.65, 0.95], [D, 0, 1.3]]));
  return level(balance(eq(x, [['peak', 3200, -3, 1], HS]), { mid: 2, hi: -3 }), -16.5);
}

// ---- energy weapons

function laserCharge(r) {
  const D = 1.0, n = sec(D), f = glide(n, 130, 1500, 1.5), am = env(n, [[0, 0], [0.04, 0.4], [D - 0.015, 1, 1.5], [D, 0]]);
  const tone = fm(n, f, f.map((q) => q * 1.502), env(n, [[0, 2.5], [D, 0.8]])), tr = tremolo(new Float32Array(n).fill(1), (t) => 9 + 38 * t * t, 0.7);
  const sp = mul(grains(D, r, { rate0: 60, rate1: 900, tauRate: 0.3, fLo: 2200, fHi: 8000, pow: 2.5, noisy: 0.1, tauLo: 0.001, tauHi: 0.005 }), am);
  return soft(mix([mul(mul(tone, tr), am), 0.6], [mul(stack(D, [65, 98], { mod: env(n, [[0, 1], [D, 1.5]]), cut: f.map((q) => 200 + q), q: 2 }), am), 0.5], [unit(sp), 0.22], [noiseSweep(D, r, 500, 6000, { q: 3, curve: 1.5, shape: [[0, 0], [D - 0.01, 1, 2], [D, 0]] }), 0.22]), -17.5, [HS], 2);
}

function laserBeam(r, v) {
  const D = 0.95, n = sec(D), b = pick([1, 0.89], v), drop = env(n, [[0, 3.4], [0.05, 1, 0.5], [D - 0.25, 1], [D, 0.55]]);
  const core = mix([stack(D, [110 * b, 164.8 * b, 220 * b], { mod: drop, cut: env(n, [[0, 7500], [0.12, 3200], [D, 900]]), q: 1.6, det: 0.011 }), 1], [mul(osc(n, drop.map((q) => q * 880 * b), 'saw'), osc(n, 47, 'sine').map((q) => 0.6 + 0.4 * q)), 0.25]);
  const hot = mul(bp(white(n, r), 2600, 0.9), osc(n, drop.map((q) => q * 110 * b), 'pulse', 0, 0.4).map((q) => (q > 0 ? 1 : 0.35)));
  const x = mul(mix([sat(core, 2.5), 0.9], [unit(hot), 0.35], [osc(n, drop.map((q) => 55 * b * Math.min(q, 1.5))), 0.5]), env(n, [[0, 0], [0.003, 1], [D - 0.22, 0.85], [D, 0, 1.2]]));
  return masterHit(mix([x, 1], [transient(r, { ms: 3 }), 0.6], [thump(0.25, { f0: 240, f1: 60, ta: 0.06 }), 0.6]), { rms150: -15, drive: 1.3, exc: 0.2, comp: 3, lpHz: 9500 });
}

function teslaCharge(r) {
  const D = 1.05, n = sec(D), am = env(n, [[0, 0], [0.05, 0.4], [D - 0.015, 1, 1.4], [D, 0]]);
  const hum = sat(osc(n, env(n, [[0, 50], [D, 112, 1.5]]), 'saw'), 3), whine = osc(n, glide(n, 700, 3300, 1.3), 'sine');
  const z = zap(D, r, { hum: 75, f: 2600, tau: 9, crack: 0.5 });
  const pops = dust(D, r, (t) => 8 + 60 * t * t);
  return soft(balance(mix([mul(svf(hum, env(n, [[0, 300], [D, 2400, 1.5]]), 1.5, 'lp'), am), 0.5], [mul(whine, am), 0.12], [mul(unit(z), am), 0.55], [pops, 0.5]), { mid: 3, hi: 0 }), -17.5, [HS], 2.5);
}
/** small single discharges that come faster and faster */
function dust(d, r, rate) { const parts = []; let t = 0.05; while (t < d - 0.03) { parts.push([unit(zap(0.03, r, { hum: 300, f: r.range(1800, 4200), tau: 0.006 })), r.range(0.3, 1), t]); t += -Math.log(1 - r() * 0.95) / rate(t); } return mix(...parts); }

function teslaZap(r, v) {
  const D = 0.55, p = pick([[92, 2600], [120, 3200], [75, 2200]], v), parts = [[transient(r, { ms: 3, hpHz: 1200 }), 1], [thump(0.2, { f0: 260, f1: 60, tp: 0.02, ta: 0.045, drive: 3 }), 0.8], [mul(hp(white(sec(0.09), r), 900), decay(sec(0.09), 0.013)), 0.7], [unit(zap(D, r, { hum: p[0], f: p[1], tau: 0.13, crack: 1.4 })), 1]];
  for (let k = 0, t = r.range(0.05, 0.09); k < 4; k++, t += r.range(0.04, 0.1)) parts.push([unit(zap(0.07, r, { hum: p[0] * 2, f: p[1] * r.range(0.8, 1.4), tau: 0.015 })), 0.6 - 0.12 * k, t]);
  return masterHit(room(balance(mix(...parts), { mid: 0, hi: -4 }), { delay: 0.045, g: 0.18, verb: 0.1 }), { rms150: -15.5, drive: 1.5, exc: 0.3, comp: 3, lpHz: 10000 });
}

/** Snowballs per minute: 900. Barrels whirr, every shot lands in the gut. */
function gatling(r) {
  const D = 1.15, n = sec(D), parts = [], f = env(n, [[0, 120], [0.18, 330, 0.7], [0.85, 330], [D, 150]]);
  parts.push([mul(mix([svf(osc(n, f, 'saw'), f.map((q) => q * 4), 2, 'lp'), 0.7], [mul(bp(white(n, r), 1900, 2), osc(n, f.map((q) => q / 6), 'pulse', 0, 0.3).map((q) => (q > 0 ? 1 : 0.2))), 0.5]), env(n, [[0, 0], [0.1, 1], [0.9, 0.8], [D, 0]])), 0.3]);
  for (let k = 0; k < 11; k++) {
    const t = 0.11 + k * 0.07 + r.range(-0.003, 0.003), s = r.range(0.94, 1.07);
    parts.push([mix([transient(r, { ms: 2.5, hpHz: 1500 }), 0.9], [thump(0.07, { f0: 230 * s, f1: 85 * s, tp: 0.01, ta: 0.018, drive: 3 }), 1], [mul(hp4(white(sec(0.05), r), 900), decay(sec(0.05), 0.009)), 0.6], [tick(0.02, r, { f: 3400, tau: 0.003 }), 0.4, 0.035]), r.range(0.85, 1), t]);
  }
  return level(room(balance(eq(mix(...parts), [HS]), { mid: 0, hi: -5 }), { delay: 0.05, g: 0.15, verb: 0.08 }), -15.5);
}

// ---- heat and rockets

function fireBreath(r) {
  const D = 1.25, n = sec(D), am = env(n, [[0, 0], [0.04, 1], [0.8, 0.85], [D, 0, 1.3]]);
  const a = unit(fire(D, r, { body: 1100, hiss: 0.9, crackle: 0.7, flutter: 24 })), rush = svf(pink(n, r), env(n, [[0, 300], [0.1, 1900, 0.6], [0.8, 1500], [D, 400]]), 1.3, 'bp');
  const growl = mul(lp(sat(osc(n, wander(n, 12, r).map((q) => 58 * (1 + 0.12 * q)), 'saw'), 3), 420), lumps(n, r, 30, 0.8));
  return masterHit(balance(mix([thump(0.25, { f0: 170, f1: 55, ta: 0.07, drive: 2.5 }), 0.7], [mul(a, am), 1], [mul(unit(rush), am), 0.6], [mul(unit(growl), am), 0.35]), { mid: 1, hi: -5 }), { rms150: -16, drive: 1.6, exc: 0.2, comp: 2.5, lpHz: 9500 });
}

function rocketIgnite(r) {
  const D = 0.8, n = sec(D);
  const fuse = mul(mix([hp(white(n, r), 4200), 0.5], [grains(D, r, { rate0: 500, rate1: 500, tauRate: 9, fLo: 2500, fHi: 9000, pow: 2 }), 1]), env(n, [[0, 0.5], [0.22, 0.9], [0.26, 0]]));
  const wh = mul(unit(fire(0.55, r, { body: 1500, hiss: 1, crackle: 0.3, flutter: 30 })), env(sec(0.55), [[0, 0], [0.02, 1], [0.55, 0, 1.4]]));
  return level(balance(mix([unit(fuse), 0.35], [thump(0.35, { f0: 190, f1: 48, tp: 0.04, ta: 0.09, drive: 3, sub: 0.4 }), 1, 0.23], [wh, 0.9, 0.23], [noiseSweep(0.5, r, 600, 3800, { q: 1.4, shape: [[0, 0], [0.05, 1], [0.5, 0]] }), 0.5, 0.25]), { mid: 1, hi: -4 }), -16);
}

function rocketFly(r) {
  const D = 1.3, n = sec(D), p = env(n, [[0, 0.9], [0.5, 1.06], [D, 0.8, 1.2]]).map((q, i) => q * (1 + 0.012 * Math.sin(i / SR * 70)));
  const jet = svf(mix([white(n, r), 0.6], [pink(n, r), 1.2]), p.map((q) => 1300 * q), 0.9, 'bp'), wh = mix([osc(n, p.map((q) => 1870 * q)), 1], [osc(n, p.map((q) => 2815 * q)), 0.3]);
  const am = env(n, [[0, 0], [0.08, 0.8], [0.5, 1], [D, 0, 1.4]]);
  return soft(mul(mix([mul(unit(jet), lumps(n, r, 45, 0.8).map((q) => 0.5 + 0.5 * q)), 1], [mul(wh, lumps(n, r, 80, 1).map((q) => 0.4 + 0.6 * q)), 0.2], [unit(lp(pink(n, r), 180)), 0.4]), am), -18, [['hs', 6500, -5]], 2);
}

/** Whistling firework: climbs, wavers, is gone. */
function fireworkLaunch(r, v) {
  const D = pick([1.0, 0.9], v), n = sec(D), f = env(n, [[0, 900], [D * 0.75, pick([3100, 3500], v), 0.8], [D, pick([2500, 2900], v)]]).map((q, i) => q * (1 + 0.014 * Math.sin(i / SR * 2 * Math.PI * 23)));
  const w = mix([osc(n, f), 1], [osc(n, f.map((q) => q * 2.01)), 0.18], [svf(white(n, r), f, 14, 'bp'), 1.1]);
  const hiss = mul(svf(white(n, r), f.map((q) => q * 0.7), 0.8, 'bp'), env(n, [[0, 1], [0.2, 0.5], [D, 0]]));
  return soft(mix([thump(0.14, { f0: 210, f1: 70, ta: 0.03, drive: 2.5 }), 1], [mul(unit(w), env(n, [[0, 0], [0.05, 0.6], [D * 0.5, 1], [D, 0, 1.3]])), 0.5], [unit(hiss), 0.45]), -18, [['peak', 3200, -4, 0.9], ['hs', 8000, -5]], 2);
}

function fireworkBurst(r, v) {
  const D = 1.8, n = sec(D);
  const b = mix([transient(r, { ms: 5, hpHz: 1000 }), 1], [boom(1.0, r, { f0: 4200, f1: 110, tf: 0.07, ta: 0.14, sub: 55 }), 1], [thump(0.5, { f0: 170, f1: 45, ta: 0.12, drive: 3 }), 0.8]);
  const cr = mul(grains(D, r, { rate0: 20, rate1: v ? 380 : 620, tauRate: 0.2, fLo: 1800, fHi: 8500, pow: 2, noisy: 0.6, delay: 0.1, tauLo: 0.0006, tauHi: 0.003 }), env(n, [[0, 0], [0.1, 0], [0.35, 1], [0.9, 0.7], [D, 0, 1.2]]));
  const gl = mul(unit(shards(D, r, { count: 70, fLo: 2400, fHi: 8000, tauRate: 0.5, ping: 0.05, delay: 0.12 })), env(n, [[0, 0], [0.2, 1], [D, 0]]));
  const m = masterHit(mix([balance(eq(b, [HS]), { mid: 0, hi: -7 }), 1], [unit(cr), 0.3], [gl, 0.1]), { rms150: -13.5, drive: 1.6, exc: 0.3, comp: 3, ceil: -2.5 });
  return wide(m, { size: 0.7, wet: 0.2, damp: 0.5, tail: 0.5, hpHz: 250 });
}

function explosion(r, v) {
  const D = 1.5, p = pick([[4200, 75, 42], [3400, 60, 37]], v);
  const x = mix([transient(r, { ms: 5, hpHz: 900 }), 1], [boom(D, r, { f0: p[0], f1: p[1], tf: 0.13, ta: 0.3, sub: p[2], drive: 4.5 }), 1.1], [boom(0.8, r, { f0: 2200, f1: 90, ta: 0.16 }), 0.5, 0.09], [unit(crunch(0.7, r, { size: 2, density: 1.8, tau: 0.16, pack: 1 })), 0.6], [debris(D, r, { rate: 300, fLo: 600, fHi: 5500, delay: 0.14, tau: 0.5 }), 0.2], [plate(0.9, r, { fLo: 140, fHi: 3500, count: 26, tau: 0.3, hiTau: 0.25 }), 0.25]);
  return masterHit(room(balance(eq(x, [HS]), { mid: -2, hi: -10 }), { delay: 0.08, g: 0.2, verb: 0.16, size: 0.5, tail: 0.3 }), { rms150: -12.5, drive: 1.9, exc: 0.4, comp: 3 });
}

// ---- presents, elves, scarf

/** paper: short filtered crackles in a moving band */
const paper = (d, r, { f = 3200, rate = 900, shape } = {}) => { const n = sec(d); return unit(mul(mix([mul(bp(white(n, r), f, 0.6), lumps(n, r, 220, 2.2)), 1], [grains(d, r, { rate0: rate, rate1: rate, tauRate: 9, fLo: 1500, fHi: 8000, pow: 2.5 }), 0.8]), env(n, shape ?? [[0, 0], [d * 0.2, 1], [d, 0, 1.3]]))); };

function giftThrow(r, v) {
  const D = 0.36, w = whoosh(D, r, { fEdge: 420, fPeak: pick([1700, 2000], v), at: 0.42, width: 0.28, air: 0.2, colour: 0.6, flutter: 40 });
  return soft(mix([unit(w), 1], [paper(0.2, r, { f: 2800 }), 0.28], [sleigh(0.25, r, { count: 4, tau: 0.04, second: 0 }), 0.14, 0.05], [tick(0.04, r, { f: 600, tau: 0.01 }), 0.5]), -20.5, [HS]);
}

/** Rip, rip, ta-daa. */
function giftOpen(r) {
  const x = [[paper(0.16, r, { f: 2400, rate: 1500 }), 0.8], [paper(0.22, r, { f: 3300, rate: 1900 }), 0.9, 0.17], [thump(0.1, { f0: 260, f1: 150, ta: 0.02, drive: 1.5 }), 0.6, 0.38]];
  [[659.3, 0.4], [830.6, 0.46], [987.8, 0.52], [1318.5, 0.58]].forEach(([f, t], k) => x.push([chime(0.6, r, [[f, 1, 0.2], [f * 2, 0.35, 0.1], [f * 3.9, 0.15, 0.04]]), 0.45 + 0.05 * k, t]));
  x.push([sleigh(0.4, r, { count: 8, tau: 0.08 }), 0.2, 0.58], [mul(stack(0.5, [329.6, 493.9, 659.3], { cut: 2200 }), env(sec(0.5), [[0, 0], [0.02, 1], [0.5, 0, 1.4]])), 0.35, 0.56]);
  return soft(mix(...x), -18, [HS]);
}

/** Spring cannon, then a small voice that disagrees with the trajectory. */
function elfLaunch(r, v) {
  const b = boing(0.35, r, { f: 190, rate: 16, depth: 0.5, rise: 0.8, bright: 1.2 });
  const e = shout(r, { size: 0.58, d: 0.85, v: [[0, 'j'], [0.15, 'i'], [0.8, 'i'], [1, 'u']], f: [[0, 520], [0.35, pick([1250, 1120], v)], [1, 620, 1.3]], vib: [0.05, 12], jitter: 0.012, shout: 4, a: [[0, 0], [0.08, 1], [0.6, 0.7], [1, 0, 1.2]] });
  const w = whoosh(0.5, r, { fEdge: 500, fPeak: 2500, at: 0.25, width: 0.3, dop: 0.5, colour: 0.5 });
  return level(mix([thump(0.14, { f0: 260, f1: 95, ta: 0.03, drive: 2.5 }), 0.9], [unit(tick(0.03, r, { f: 1400, tau: 0.006 })), 0.5], [unit(b), 0.4], [unit(w), 0.35, 0.02], [unit(hp(e, 300)), 0.55, 0.06]), -17);
}

/** Pointed shoes with bells, far too many steps. */
function elfRun(r) {
  const parts = []; let t = 0.01;
  for (let k = 0; k < 13; k++) { const g = r.range(0.7, 1) * (1 - 0.35 * Math.max(0, k - 8) / 5); parts.push([mix([unit(crunch(0.06, r, { size: 0.5, density: 1.1, creak: 1.5, tau: 0.011 })), 0.9], [thump(0.04, { f0: k % 2 ? 420 : 350, f1: 240, ta: 0.008, drive: 1.5 }), 0.5]), g, t], [sleigh(0.12, r, { f: k % 2 ? 6200 : 5600, count: 2, tau: 0.03, second: 0 }), 0.16 * g, t + 0.006]); t += 0.066 + r.range(-0.005, 0.005); }
  return soft(mix(...parts), -20.5, [HS]);
}

/** Wool rotor: heavy cloth beats the air, faster and faster, then lets go. */
function scarfCopter(r) {
  const D = 1.15, n = sec(D), rate = env(n, [[0, 7], [0.5, 17, 0.9], [0.9, 17], [D, 9]]), o = new Float32Array(n); let p = 0;
  for (let i = 0; i < n; i++) { p += rate[i] / SR; const u = p % 1; o[i] = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, u * 1.7))), 2.2); }
  const f = env(n, [[0, 300], [0.5, 760], [D, 380]]), cloth = mul(svf(pink(n, r), o.map((q, i) => f[i] * (0.6 + 1.5 * q)), 1.4, 'bp'), o), flap = mul(mul(bp(white(n, r), 2100, 0.8), lumps(n, r, 120, 2)), o.map((q) => q * q * q));
  const low = mul(osc(n, rate.map((q) => 48 + q * 2)), o);
  return soft(mul(mix([unit(cloth), 1], [unit(flap), 0.35], [low, 0.35]), env(n, [[0, 0], [0.1, 0.8], [0.6, 1], [D, 0]])), -18.5, [HS], 2);
}

// ---- pan, cane, bell

const panStance = (r, v) => soft(mix([unit(panRing(0.7, r, { f: pick([620, 560], v), ring: 0.55, wobDepth: 0.02 })), 0.75], [tick(0.02, r, { f: 3200, tau: 0.003 }), 0.4], [unit(whoosh(0.16, r, { fEdge: 900, fPeak: 3000, at: 0.5 })), 0.3]), -20, [HS]);
function panCounter(r, v) {
  const f = pick([395, 350], v);
  const x = mix([transient(r, { ms: 3, tickHz: 2400 }), 0.9], [unit(panRing(1.4, r, { f, ring: 1.25, wob: 6, wobDepth: 0.05, bright: 1.2 })), 1], [thump(0.25, { f0: 190, f1: 70, ta: 0.06, drive: 3 }), 0.8], [knock(0.1, r, { f: 520, tau: 0.02 }), 0.5], [unit(shards(0.6, r, { count: 18, tauRate: 0.06 })), 0.12]);
  return masterHit(room(eq(x, [HS]), { verb: 0.12, tail: 0.2 }), { rms150: -14, drive: 1.5, exc: 0.4, comp: 3 });
}
function caneHook(r, v) {
  const D = 0.5, z = mul(osc(sec(0.22), glide(sec(0.22), 300, 1150, 0.7), 'tri'), env(sec(0.22), [[0, 0], [0.03, 1], [0.22, 0, 1.2]]));
  void D;
  return soft(mix([unit(whoosh(0.2, r, { fEdge: 900, fPeak: 3300, at: 0.5, width: 0.25 })), 0.8], [coin(0.25, pick([2100, 2350], v), { tau: 0.05 }), 0.5, 0.11], [unit(wood(0.07, r, { f: 900, tau: 0.012 })), 0.5, 0.11], [z, 0.45, 0.15], [unit(rope(0.22, r)), 0.3, 0.15]), -18.5, [HS]);
}
/** rope or rubber being pulled tight */
const rope = (d, r) => { const n = sec(d), f = glide(n, 60, 210); return mul(bp(mul(osc(n, f, 'saw'), lumps(n, r, 90, 1)), 1300, 2), env(n, [[0, 0], [0.02, 1], [d, 0]])); };

function bell(r, v) {
  const f = pick([329.6, 293.7], v);
  const m = masterHit(mix([bellTone(2.0, r, f, { tau: 0.95, strike: 0.8, bright: 1.1 }), 1], [bellTone(1.0, r, f * 2.005, { tau: 0.3, strike: 0 }), 0.2], [thump(0.12, { f0: 180, f1: 90, ta: 0.03 }), 0.4]), { rms150: -16, drive: 1.1, exc: 0.1, comp: 2, ceil: -2.5, lpHz: 10000 });
  return wide(m, { size: 0.65, wet: 0.16, damp: 0.5, tail: 0.5, hpHz: 250 });
}

void [row, powder, subDrop, steam, concat, comb, gain];

export const sounds = {
  saw_start: { n: 1, gain: 0.9, pitch: 0.03, make: (r, v) => dcBlock(sawStart(r, v), 30) },
  saw_idle: { n: 1, gain: 0.85, pitch: 0.03, loop: true, peak: -12, make: sawIdle },
  saw_rev: { n: 2, gain: 0.9, pitch: 0.05, make: (r, v) => dcBlock(sawRev(r, v), 30) },
  laser_charge: { n: 1, gain: 0.9, pitch: 0.02, make: laserCharge },
  laser_beam: { n: 2, gain: 0.9, pitch: 0.03, make: laserBeam },
  gatling: { n: 1, gain: 0.95, pitch: 0.04, make: gatling },
  fire_breath: { n: 1, gain: 0.95, pitch: 0.04, make: fireBreath },
  rocket_ignite: { n: 1, gain: 0.9, pitch: 0.04, make: rocketIgnite },
  rocket_fly: { n: 1, gain: 0.85, pitch: 0.05, make: rocketFly },
  tesla_charge: { n: 1, gain: 0.9, pitch: 0.03, make: teslaCharge },
  tesla_zap: { n: 3, gain: 0.9, pitch: 0.06, make: teslaZap },
  firework_launch: { n: 2, gain: 0.8, pitch: 0.05, make: fireworkLaunch },
  firework_burst: { n: 2, gain: 0.95, pitch: 0.05, make: fireworkBurst },
  explosion: { n: 2, gain: 1, pitch: 0.06, make: explosion },
  gift_throw: { n: 2, gain: 0.85, pitch: 0.06, make: giftThrow },
  gift_open: { n: 1, gain: 0.85, pitch: 0.02, make: giftOpen },
  elf_launch: { n: 2, gain: 0.9, pitch: 0.06, make: elfLaunch },
  elf_run: { n: 1, gain: 0.8, pitch: 0.05, make: elfRun },
  scarf_copter: { n: 1, gain: 0.9, pitch: 0.04, make: scarfCopter },
  pan_stance: { n: 2, gain: 0.8, pitch: 0.04, make: panStance },
  pan_counter: { n: 2, gain: 0.95, pitch: 0.03, make: panCounter },
  cane_hook: { n: 2, gain: 0.85, pitch: 0.05, make: caneHook },
  bell: { n: 2, gain: 0.9, pitch: 0.01, make: bell },
};
