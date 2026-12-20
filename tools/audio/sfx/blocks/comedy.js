// Punchlines, office machines, eggs and the bosses' props. Here timing is everything.
import { SR, sec, mix, mul, gain, env, decay, sweep, glide, wander, osc, fm, white, pink, brown, lp, hp, bp, lp4, hp4, eq, svf, sat, comb, reverb, echo, loopify, limit, dcBlock, mapStereo, bitcrush, concat, silence, modal, fadeIn, fadeOut } from '../lib/dsp.js';
import { masterHit, transient, thump, knock, grains, crunch, powder, whoosh, lumps, room, boom, fire, shards, zap, chime, wood, tick, boing, ping } from '../lib/kit.js';
import { unit, debris, softLevel as soft, level, plate, sleigh, noiseSweep, stack, subDrop, steam, coin, bellTone, balance } from '../lib/kit2.js';
import { shout, row, burp as belch, snort, finish, chain } from '../lib/throat.js';

export const kind = 'sfx';
const pick = (a, v) => a[v % a.length];
const HS = ['hs', 7000, -5];

// ---- drummer and orchestra of the Christmas party

const snare = (r, f = 200) => mix([unit(mul(mix([hp(white(sec(0.22), r), 1400), 0.7], [bp(white(sec(0.22), r), 4200, 0.8), 0.6]), decay(sec(0.22), 0.055))), 0.6], [thump(0.16, { f0: f * 1.5, f1: f, tp: 0.012, ta: 0.045, drive: 2 }), 0.7], [transient(r, { ms: 2 }), 0.5]);
const kick = () => thump(0.28, { f0: 170, f1: 52, tp: 0.025, ta: 0.08, drive: 3 });
const crash = (d, r) => mix([plate(d, r, { fLo: 420, fHi: 13000, count: 150, tau: 0.5, hiTau: 0.5, tilt: 0.15 }), 1], [unit(mul(hp(white(sec(d), r), 5000), decay(sec(d), d * 0.18, 0.002))), 0.35]);
/** ba-dum ... tss */
const rimshot = (r) => level(room(balance(eq(mix([snare(r, 190), 0.8], [thump(0.2, { f0: 190, f1: 105, ta: 0.07, drive: 2 }), 0.5], [thump(0.3, { f0: 150, f1: 74, tp: 0.02, ta: 0.1, drive: 2.5 }), 1, 0.17], [snare(r, 150), 0.35, 0.17], [kick(), 1, 0.47], [crash(1.5, r), 0.62, 0.47], [snare(r, 200), 0.4, 0.47]), [['hs', 9000, -4]]), { mid: 1, hi: -3 }), { verb: 0.14, tail: 0.2, size: 0.4 }), -17);

/** Brass player with a plunger. f, amp and wah are curves; lips buzz, the mute opens and closes. */
function brass(n, f, amp, wah, r, { dirt = 1.5 } = {}) {
  const lip = mix([osc(n, f, 'saw'), 1], [osc(n, f.map((q) => q * 1.002), 'pulse', 0.2, 0.32), 0.4], [mul(white(n, r), osc(n, f, 'saw').map((q) => Math.max(0, q))), 0.12]);
  const open = amp.map((q, i) => f[i] * (2.5 + 9 * q * q) + 250);
  let y = svf(sat(unit(lip), dirt), open, 0.8, 'lp');
  y = mix([svf(y, wah, 3.2, 'bp'), 1.2], [svf(y, wah.map((q) => q * 2.7), 4, 'bp'), 0.5], [y, 0.28], [bp(y, 1250, 2.5), 0.3]);
  return mul(unit(y), amp);
}
/** wah, wah, wah, waaaaaah */
function sadTrombone(r) {
  const notes = [[293.7, 0.34], [277.2, 0.34], [261.6, 0.34], [246.9, 1.45]], parts = []; let t = 0;
  notes.forEach(([f, d], k) => {
    const n = sec(d), last = k === 3, fc = env(n, last ? [[0, f * 0.965], [0.05, f], [0.8, f], [d, f * 0.86, 1.6]] : [[0, f * 0.96], [0.045, f], [d - 0.07, f], [d, f * 0.975]]);
    for (let i = 0; i < n; i++) { const u = i / SR; fc[i] *= 1 + (last ? 0.026 * Math.min(1, u * 1.6) : 0.004) * Math.sin(2 * Math.PI * 5.4 * u); }
    const wah = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i / SR; wah[i] = last ? 520 + 560 * Math.max(0, Math.sin(Math.min(1, u / 0.16) * Math.PI / 2)) * (0.72 + 0.28 * Math.sin(2 * Math.PI * 5.4 * u)) * (1 - 0.45 * u / d) : 430 + 760 * Math.sin(Math.PI * Math.min(1, u / (d * 0.95))); }
    parts.push([brass(n, fc, env(n, last ? [[0, 0], [0.035, 0.9], [0.7, 0.8], [d, 0, 1.2]] : [[0, 0], [0.03, 0.9], [d * 0.6, 0.75], [d, 0, 0.8]]), wah, r), 1, t]); t += d + 0.015;
  });
  return level(reverb(eq(mix(...parts), [['hp', 130], ['peak', 620, 2, 1], ['peak', 2300, 2, 1], ['hs', 5500, -6]]), { size: 0.45, wet: 0.14, tail: 0.35, damp: 0.5 }), -16.5);
}

/** The needle leaves the party. A bar of music is read forwards, backwards and forwards again. */
function recordScratch(r, v) {
  const L = sec(1.2), beat = mix([stack(1.2, [220, 277.2, 329.6], { cut: 2600 }), 0.6], [kick(), 0.8], [snare(r), 0.8, 0.28], [kick(), 0.8, 0.56], [unit(hp(white(L, r), 3000)), 0.12], [osc(L, 110, 'saw'), 0.25]).slice(0, L);
  const D = pick([0.62, 0.48], v), n = sec(D), pos = new Float32Array(n), o = new Float32Array(n), hiss = hp(bp(white(n, r), 2600, 0.6), 700); let p = 0.12 * SR, pv = 0;
  const sp = env(n, pick([[[0, 1], [0.03, 1.2], [0.07, 5.2], [0.13, 0], [0.19, -5.6], [0.25, 0], [0.31, 4.4], [0.4, 1.2], [D, 0, 0.6]], [[0, 1], [0.05, -4.6], [0.1, -5], [0.14, 0], [0.2, 5.8], [0.27, 2.4], [D, 0, 0.5]]], v));
  for (let i = 0; i < n; i++) { p = Math.max(2, Math.min(L - 4, p + sp[i])); pos[i] = p; const k = Math.floor(p), u = p - k, s = beat[k] + (beat[k + 1] - beat[k]) * u, a = Math.min(1, Math.abs(sp[i]) * 0.5); o[i] = s * a + hiss[i] * Math.min(1, Math.abs(sp[i]) / 5) * 0.8; pv = s; }
  void pv; void pos;
  return level(sat(eq(o, [['hp', 190], ['peak', 1900, 5, 0.8], ['hs', 7500, -5]]), 1.6), -18);
}

/** Somebody brought one. */
function airhorn(r) {
  const blast = (d, bend = 0) => { const n = sec(d), m = env(n, [[0, 0.86], [0.018, 1, 0.6], [d * 0.7, 1], [d, 1 - bend]]); let x = mix(...[[466.2, 1], [554.4, 0.8], [369.9, 0.7], [932, 0.3]].map(([f, g]) => [osc(n, m.map((q, i) => q * f * (1 + 0.003 * Math.sin(i / SR * 41 + f))), 'saw'), g])); x = sat(unit(x), 4); return mul(mix([bp(x, 1150, 1), 1], [bp(x, 2300, 1.4), 0.9], [x, 0.25]), env(n, [[0, 0], [0.006, 1], [d - 0.03, 0.9], [d, 0]])); };
  const x = mix([blast(0.1), 1], [blast(0.1), 1, 0.15], [blast(0.1), 1, 0.3], [blast(0.85, 0.08), 1, 0.45]);
  return level(reverb(eq(x, [['hp', 240], ['peak', 3300, -3, 1], ['hs', 6500, -6]]), { size: 0.5, wet: 0.12, tail: 0.3 }), -16);
}

// ---- mouths

const burp = (r, v) => finish(mix([belch(r, pick([0.75, 0.42], v), { f: pick([47, 60], v) }), 1], [mul(bp(white(sec(0.3), r), 1100, 1), env(sec(0.3), [[0, 0], [0.05, 0.12], [0.3, 0]])), 1, pick([0.7, 0.4], v)]), { rms: -17, steps: [['peak', 600, 3, 0.9], HS], drive: 1.4 });
/** Bubble of air: the pitch climbs while it shrinks. */
const bubble = (d, f0, f1) => { const n = sec(d); return mul(osc(n, glide(n, f0, f1, 1.4)), env(n, [[0, 0], [0.004, 1], [d, 0, 1.6]])); };
const gulp = (r, v) => finish(mix([bubble(0.09, 210, 520), 1], [unit(tick(0.03, r, { f: 900, q: 3, tau: 0.006 })), 0.4], [bubble(0.13, pick([260, 230], v), pick([820, 690], v)), 1, 0.13], [unit(tick(0.03, r, { f: 1300, q: 3, tau: 0.006 })), 0.5, 0.13], [shout(r, { d: 0.2, h: 0.9, v: [[0, 'a'], [1, '@']], f: [[0, 130], [1, 100]], size: 1.1 }), 0.12, 0.3]), { rms: -18, steps: [HS], comp: 2 });
/** In the film the hero falls. Two lungs, one crack in the voice. */
function scream(r, v) {
  const x = v ? shout(r, { size: 0.9, d: 1.15, shout: 9, growl: 0.12, h: 0.02, v: [[0, 'i'], [0.25, 'i'], [0.4, 'a'], [1, 'a']], f: [[0, 420], [0.18, 820], [0.5, 760], [0.52, 1120], [0.62, 1080], [0.64, 700], [1, 330]], vib: [0.035, 8], a: [[0, 0], [0.03, 1], [0.7, 0.85], [1, 0, 1.2]] })
    : shout(r, { size: 1.02, d: 1.2, shout: 10, growl: 0.25, h: 0.02, v: [[0, 'w'], [0.07, 'a'], [0.7, 'ae'], [1, 'a']], f: [[0, 230], [0.1, 480], [0.5, 440], [0.53, 720], [0.64, 700], [0.66, 420], [1, 170]], vib: [0.03, 7], a: [[0, 0], [0.04, 1], [0.7, 0.9], [1, 0, 1.2]] });
  return level(reverb(finish(x, { rms: -14, steps: [['peak', 1200, 3, 0.8], ['peak', 3200, 2, 1], HS], drive: 1.8 }), { size: 0.5, wet: 0.12, tail: 0.4 }), -16);
}
/** Sawmill in, kettle out. */
function snore(r) {
  const d1 = 0.95, n = sec(d1), f = wander(n, 14, r).map((q, i) => (58 - 14 * i / n) * (1 + 0.22 * q)), flap = osc(n, f, 'pulse', 0, 0.28).map((q) => (q > 0 ? 1 : 0.06));
  const src = mul(mix([white(n, r), 0.8], [osc(n, f, 'saw'), 0.9]), lp(flap, 700));
  const i1 = mul(mix([bp(src, 420, 3), 1], [bp(src, 1150, 4), 0.9], [bp(src, 2300, 4), 0.45]), env(n, [[0, 0], [0.12, 0.5], [0.7, 1, 1.5], [d1, 0]]));
  const d2 = 0.8, m = sec(d2), w = env(m, [[0, 900], [0.25, 1500], [d2, 1150]]).map((q, i) => q * (1 + 0.02 * Math.sin(i / SR * 38)));
  const o2 = mul(mix([osc(m, w), 0.5], [unit(svf(white(m, r), w, 8, 'bp')), 0.5], [unit(bp(white(m, r), 700, 0.8)), 0.4]), env(m, [[0, 0], [0.1, 1], [0.5, 0.6], [d2, 0, 1.3]]));
  return finish(mix([unit(i1), 1], [o2, 0.4, d1 + 0.14], [unit(tick(0.04, r, { f: 420, q: 3, tau: 0.01 })), 0.5, d1 + 0.12]), { rms: -18, steps: [['hs', 5000, -5]], comp: 2 });
}
/** Carrot, gingerbread, frozen trout: teeth first, jaw second. */
function bite(r, v) {
  const c = (g, s) => mix([unit(grains(0.14, r, { rate0: 3000, rate1: 150, tauRate: 0.02, fLo: 500 / s, fHi: 5200 / s, pow: 1.8, noisy: 0.5, tauLo: 0.0006, tauHi: 0.003 })), 0.9 * g], [transient(r, { ms: 2, hpHz: 900, tick: 0.6, tickHz: 1500 / s }), 0.7 * g], [unit(wood(0.07, r, { f: 520 / s, tau: 0.01, crack: 1 })), 0.5 * g]);
  const p = pick([[1, 0.07], [1.25, 0.085], [0.85, 0.06]], v);
  return level(balance(eq(mix([c(1, p[0]), 1], [c(0.7, p[0] * 1.2), 1, p[1]], [c(0.4, p[0]), 1, p[1] * 2.1], [thump(0.07, { f0: 190, f1: 110, ta: 0.014, drive: 1.5 }), 0.5]), [HS]), { mid: 6, hi: 1 }), -17.5);
}

// ---- wet, sticky, crumbling

function melt(r) {
  const D = 1.5, n = sec(D), f = env(n, [[0, 620], [D, 95, 0.7]]).map((q, i) => q * (1 + 0.06 * Math.sin(i / SR * 2 * Math.PI * (7 - 3 * i / n))));
  const sag = mul(svf(osc(n, f, 'tri'), f.map((q) => q * 2.2), 2, 'lp'), env(n, [[0, 0], [0.04, 0.8], [D * 0.7, 0.5], [D, 0]])), slush = mul(mul(bp(mix(white(n, r), [brown(n, r), 4]), 900, 0.8), lumps(n, r, 13, 1.6)), env(n, [[0, 0.2], [0.3, 1], [D, 0]]));
  const x = [[sag, 0.6], [unit(slush), 0.6]]; let t = 0.1; for (let k = 0; k < 8; k++) { const q = r.range(420, 900); x.push([bubble(r.range(0.035, 0.07), q, q * r.range(1.8, 2.6)), r.range(0.25, 0.55), t]); t += r.range(0.06, 0.13) * (1 + k * 0.22); }
  return soft(mix(...x), -18.5, [['hs', 6000, -5]], 2);
}
/** Gritting lorry: the disc throws, the grains land. */
function saltSpray(r) {
  const D = 0.85, n = sec(D), am = env(n, [[0, 0], [0.04, 1], [0.5, 0.8], [D, 0, 1.4]]), disc = osc(n, env(n, [[0, 9], [0.3, 17], [D, 12]])).map((q) => 0.62 + 0.38 * q);
  const g = mul(mul(grains(D, r, { rate0: 2600, rate1: 2000, tauRate: 0.5, fLo: 2200, fHi: 8500, pow: 2, noisy: 0.35, tauLo: 0.0003, tauHi: 0.0012 }), am), disc), h = mul(mul(bp(white(n, r), 4300, 0.6), am), disc);
  return soft(mix([unit(g), 1], [unit(h), 0.4], [debris(D, r, { rate: 500, fLo: 1500, fHi: 6000, delay: 0.25 }), 0.3], [mul(bp(white(n, r), 620, 1), am), 0.5]), -20.5, [['peak', 3400, -2, 1], ['hs', 8000, -6]]);
}
/** Superglue: stick, slip, stick, higher and higher, then it gives in. */
function glueStretch(r, v) {
  const D = pick([1.0, 0.8], v), n = sec(D), f = env(n, [[0, 32], [D * 0.75, 150, 1.6], [D, 210]]).map((q, i) => q * (1 + 0.25 * Math.sin(i / SR * 11)));
  const res = glide(n, 380, pick([1500, 1800], v), 1.5), src = mul(osc(n, f, 'saw'), lumps(n, r, 60, 0.8).map((q) => 0.3 + 0.7 * q));
  const s = mul(mix([svf(src, res, 9, 'bp'), 1], [svf(src, res.map((q) => q * 2.1), 8, 'bp'), 0.5], [svf(white(n, r), res, 6, 'bp'), 0.25]), env(n, [[0, 0], [0.05, 0.5], [D - 0.02, 1, 1.3], [D, 0]]));
  return level(eq(mix([unit(s), 0.8], [bubble(0.07, 330, 900), 1, D - 0.01], [unit(tick(0.03, r, { f: 1300, tau: 0.005 })), 0.8, D - 0.01], [unit(mul(osc(sec(0.25), glide(sec(0.25), 420, 190), 'tri'), mul(decay(sec(0.25), 0.07), osc(sec(0.25), 24).map((q) => 0.6 + 0.4 * q)))), 0.4, D + 0.02]), [['hp', 160], HS]), -17.5);
}
function eggThrow(r, v) {
  const D = 0.3, n = sec(D), w = whoosh(D, r, { fEdge: 600, fPeak: pick([2100, 2500], v), at: 0.4, width: 0.28, air: 0.2, colour: 0.5 });
  const tum = osc(n, 21).map((q) => 0.6 + 0.4 * q), wp = mul(osc(n, glide(n, 420, 640), 'sine'), mul(env(n, [[0, 0], [0.05, 1], [D, 0]]), tum));
  return soft(mix([mul(unit(w).slice(0, n), tum), 1], [wp, 0.22]), -22, [HS]);
}
function eggSplat(r, v) {
  const n = sec(0.3), wet = mul(svf(mix(white(n, r), [pink(n, r), 2]), sweep(n, 4200, 500, 0.05), 1.6, 'bp'), mul(decay(n, 0.06), lumps(n, r, 70, 0.8).map((q) => 0.4 + 0.6 * q)));
  const x = [[transient(r, { ms: 1.5, hpHz: 2500, tickHz: 4300 }), 0.7], [unit(shards(0.08, r, { count: 9, fLo: 2600, fHi: 6500, tauRate: 0.012, ping: 0.004 })), 0.5], [unit(wet), 0.9, 0.006], [thump(0.1, { f0: pick([240, 210], v), f1: 105, ta: 0.022, drive: 2 }), 0.7]];
  for (let k = 0; k < 4; k++) x.push([bubble(0.04, r.range(350, 700), r.range(900, 1500)), 0.3, r.range(0.06, 0.26)]);
  return level(balance(eq(mix(...x), [HS]), { mid: 2, hi: -2 }), -17);
}

// ---- machines of the office

/** A handshake between two machines that hate each other. */
function modem(r) {
  const x = [], tone = (fs, d, t, g = 0.5) => { const n = sec(d); x.push([mul(mix(...fs.map((f) => [osc(n, f), 1 / fs.length])), env(n, [[0, 0], [0.003, 1], [d - 0.003, 1], [d, 0]])), g, t]); };
  [[697, 1209], [770, 1477], [852, 1336], [941, 1209], [697, 1477]].forEach((f, k) => tone(f, 0.05, 0.02 + k * 0.075, 0.7));
  tone([2100], 0.2, 0.44, 0.6); tone([2225], 0.1, 0.65, 0.6); tone([1200, 600], 0.07, 0.76, 0.8); tone([2400, 1800], 0.07, 0.84, 0.7);
  const n = sec(0.36), sym = new Float32Array(n); for (let i = 0, q = 1; i < n; i++) { if (i % 37 === 0) q = r() < 0.5 ? -1 : r.range(0.2, 1); sym[i] = q; }
  x.push([unit(mix([mul(osc(n, 1800), sym), 1], [bp(white(n, r), 2100, 0.9), 0.8], [mul(osc(n, 300, 'square'), env(n, [[0, 1], [0.12, 0]])), 0.3])), 0.7, 0.92], [unit(mul(bp(white(sec(0.5), r), 1750, 0.6), env(sec(0.5), [[0, 0], [0.02, 1], [0.42, 0.9], [0.5, 0]]))), 0.65, 1.28], [mul(fm(sec(0.3), 980, 75, 6), env(sec(0.3), [[0, 0], [0.02, 1], [0.3, 0]])), 0.4, 1.1]);
  return level(sat(eq(mix(...x), [['hp', 320], ['hp', 320], ['lp', 3400], ['lp', 3600], ['peak', 1900, 3, 1]]), 1.5), -20.5);
}
/** Reality drops a frame. */
function glitch(r, v) {
  const parts = [], D = pick([0.5, 0.38, 0.62], v); let t = 0;
  while (t < D) {
    const d = r.pick([0.016, 0.024, 0.032, 0.048, 0.064]), n = sec(d), k = r.int(0, 5), f = r.pick([110, 220, 440, 880, 1760, 2640]) * r.range(0.9, 1.1);
    const x = k === 0 ? osc(n, f, 'square') : k === 1 ? bitcrush(white(n, r), 2, r.int(4, 24)) : k === 2 ? osc(n, glide(n, f * 2, f / 2), 'saw') : k === 3 ? fm(n, f, f * 1.37, 7) : k === 4 ? new Float32Array(n) : mul(osc(n, f, 'saw'), osc(n, 90, 'square'));
    const p = gain(fadeOut(fadeIn(unit(x), 0.0008), 0.0012), r.range(0.5, 1)), rep = r.int(1, 3); for (let j = 0; j < rep && t < D; j++) { parts.push([p, 1, t]); t += d; }
  }
  return level(bitcrush(eq(mix(...parts), [['hp', 150], ['peak', 3200, -3, 1], ['hs', 6000, -7]]), 6, 2), -18);
}
/** Dot matrix, third carbon copy. */
function printer(r) {
  const x = []; let t = 0.02;
  for (let p = 0; p < 3; p++) {
    const d = p === 2 ? 0.2 : 0.34, n = sec(d), g = new Float32Array(n); let on = 1, c = 0; for (let i = 0; i < n; i++) { if (--c <= 0) { on = on ? (r() < 0.75 ? 0 : 1) : 1; c = sec(on ? r.range(0.02, 0.06) : r.range(0.006, 0.016)); } g[i] = on; }
    const f = 880 * (p % 2 ? 0.94 : 1), pins = mul(mix([bp(osc(n, f, 'pulse', 0, 0.2), 2400, 1.5), 1], [bp(osc(n, f, 'pulse', 0, 0.2), 1100, 2), 0.8], [bp(white(n, r), 3600, 1), 0.35]), lp(g, 400));
    x.push([unit(pins), 0.8, t], [mul(osc(n, p % 2 ? 190 : 205, 'saw'), env(n, [[0, 0.16], [d, 0.16]])), 0.7, t]); t += d + 0.03;
    const m = sec(0.1); x.push([unit(mul(bp(white(m, r), 1300, 2), osc(m, 95, 'pulse', 0, 0.3).map((q) => (q > 0 ? 1 : 0)))), 0.5, t], [unit(wood(0.05, r, { f: 480, tau: 0.01 })), 0.5, t + 0.09]); t += 0.14;
  }
  return soft(mix(...x), -19.5, [['hp', 140], ['peak', 3300, -3, 1], ['hs', 6500, -6]]);
}
/** ka-CHUNK: rejected, with lever and rubber */
const stamp = (r, v) => level(balance(eq(mix([unit(tick(0.03, r, { f: 1700, q: 1.5, tau: 0.005 })), 0.5], [plate(0.1, r, { fLo: 900, fHi: 5200, count: 8, tau: 0.02 }), 0.25], [thump(0.2, { f0: pick([165, 150], v), f1: 68, tp: 0.02, ta: 0.045, drive: 3 }), 1.1, 0.06], [unit(wood(0.14, r, { f: pick([210, 180], v), tau: 0.03, crack: 0.8 })), 0.9, 0.06], [unit(tick(0.05, r, { f: 700, q: 0.8, tau: 0.012 })), 0.6, 0.06], [unit(tick(0.03, r, { f: 2100, q: 2, tau: 0.004 })), 0.25, 0.17]), [HS]), { mid: 4, hi: -4 }), -16.5);
const shutter = (r, v) => soft(mix([unit(tick(0.02, r, { f: 3000, tau: 0.003 })), 0.9], [unit(wood(0.05, r, { f: 950, tau: 0.008 })), 0.5], [unit(tick(0.02, r, { f: 2300, tau: 0.004 })), 0.8, pick([0.052, 0.043], v)], [unit(wood(0.05, r, { f: 720, tau: 0.009 })), 0.5, pick([0.052, 0.043], v)], [mul(mul(bp(white(sec(0.16), r), 2100, 2), osc(sec(0.16), 210, 'pulse', 0, 0.3).map((q) => (q > 0 ? 1 : 0.1))), env(sec(0.16), [[0, 0], [0.02, 1], [0.13, 0.8], [0.16, 0]])), 0.5, 0.085]), -22, [HS]);
/** One new message from everybody. */
const phone = (r) => { const b = mul(osc(sec(0.22), 152, 'saw'), env(sec(0.22), [[0, 0], [0.01, 1], [0.2, 1], [0.22, 0]])); return soft(mix([chime(0.5, r, [[1174.7, 1, 0.16], [2349, 0.4, 0.08], [3524, 0.12, 0.04]]), 0.8], [chime(0.7, r, [[1760, 1, 0.22], [3520, 0.35, 0.1], [5280, 0.1, 0.05]]), 0.9, 0.11], [bp(sat(b, 2), 380, 1), 0.28, 0.02]), -20.5, [HS]); };
/** ka-CHING, and the drawer flies into the stomach */
function cash(r) {
  const slide = mul(mul(bp(white(sec(0.24), r), 1500, 0.8), osc(sec(0.24), glide(sec(0.24), 60, 130), 'pulse', 0, 0.4).map((q) => (q > 0 ? 1 : 0.3))), env(sec(0.24), [[0, 0], [0.05, 0.7], [0.22, 1], [0.24, 0]]));
  const x = [[unit(tick(0.03, r, { f: 1500, q: 1.2, tau: 0.006 })), 0.7], [unit(wood(0.08, r, { f: 380, tau: 0.014 })), 0.7], [plate(0.12, r, { fLo: 700, fHi: 5200, count: 10, tau: 0.025 }), 0.35, 0.065], [unit(wood(0.07, r, { f: 520, tau: 0.012 })), 0.6, 0.065], [coin(1.0, 2093, { tau: 0.26 }), 0.6, 0.13], [coin(1.0, 3136, { tau: 0.2 }), 0.4, 0.13], [unit(slide), 0.3, 0.17], [thump(0.16, { f0: 180, f1: 75, ta: 0.04, drive: 2.5 }), 0.9, 0.4], [unit(wood(0.1, r, { f: 260, tau: 0.02 })), 0.6, 0.4]];
  for (let k = 0; k < 7; k++) x.push([coin(0.14, r.range(2600, 4600), { tau: 0.03 }), r.range(0.1, 0.25), 0.4 + r.range(0, 0.16)]);
  return soft(mix(...x), -18.5, [['hs', 7500, -5]], 2.2);
}
const moneyUp = (r) => soft(mix(...[1568, 1760, 2093, 2349, 3136].map((f, k) => [coin(0.45, f, { tau: k === 4 ? 0.14 : 0.06 }), 0.5 + 0.1 * k, k * 0.055]), ...[0, 1, 2].map((k) => [unit(wood(0.06, r, { f: 700 + 90 * k, tau: 0.01 })), 0.3, k * 0.11])), -21.5, [HS]);
const moneyDown = (r) => soft(mix(...[1865, 1568, 1244.5, 932].map((f, k) => [coin(0.3, f, { tau: 0.05, bright: 0.7 }), 0.7 - 0.06 * k, k * 0.085]), [bubble(0.16, 520, 170), 0.5, 0.3], [unit(wood(0.09, r, { f: 280, tau: 0.02 })), 0.6, 0.36], [coin(0.12, 2500, { tau: 0.03 }), 0.2, 0.5], [coin(0.1, 2700, { tau: 0.02 }), 0.14, 0.58]), -19, [HS]);

// ---- props

/** Referee: pea, spit and authority */
function whistle(r, v) {
  const one = (d) => { const n = sec(d), tr = osc(n, env(n, [[0, 24], [0.08, 39], [d, 36]])), f = tr.map((q, i) => (2780 + 150 * q) * Math.min(1, 0.9 + i / SR * 2.2)); return mul(mix([osc(n, f), 1], [osc(n, f.map((q) => q * 1.31)), 0.3], [svf(white(n, r), f, 6, 'bp'), 1.2]), mul(tr.map((q) => 0.66 + 0.34 * q), env(n, [[0, 0], [0.015, 1], [d - 0.04, 0.9], [d, 0]]))); };
  return soft(v ? mix([unit(one(0.12)), 0.9], [unit(one(0.5)), 1, 0.17]) : unit(one(0.65)), -21.5, [['peak', 2900, -2, 1], ['hs', 7000, -6]]);
}
function sleighBells(r, v) {
  const x = pick([[0, 0.17, 0.34, 0.425, 0.51, 0.68], [0, 0.14, 0.28, 0.56]], v).map((t, k) => [sleigh(0.5, r, { count: 14, tau: 0.1, spread: 0.018 }), k % 2 ? 0.7 : 1, t]);
  return soft(mix(...x), -22.5, [['hs', 8000, -4]], 2);
}
/** Scrape, bump, bump, coat button, bump, soot. */
function chimneyDrop(r) {
  const D = 1.25, n = sec(D), sc = mul(mul(svf(mix(white(n, r), [pink(n, r), 2]), env(n, [[0, 900], [D, 2100]]), 1, 'bp'), lumps(n, r, 45, 1.5)), env(n, [[0, 0], [0.1, 0.6], [D - 0.05, 1, 1.3], [D, 0]]));
  const x = [[unit(sc), 0.5]]; let t = 0.16, gap = 0.27; while (t < D - 0.06) { x.push([mix([unit(wood(0.12, r, { f: r.range(170, 320), tau: 0.025, crack: 0.8 })), 0.8], [thump(0.12, { f0: 190, f1: 90, ta: 0.03, drive: 2 }), 0.7], [unit(crunch(0.1, r, { size: 1, creak: 0.2, tau: 0.02 })), 0.3]), r.range(0.45, 0.8), t]); t += gap; gap *= 0.8; }
  x.push([thump(0.5, { f0: 130, f1: 44, tp: 0.04, ta: 0.12, drive: 3.5, sub: 0.5 }), 1.2, D], [unit(powder(0.9, r, { f: 1500, tau: 0.22, att: 0.03 })), 0.5, D], [unit(crunch(0.3, r, { size: 1.8, density: 1.5, tau: 0.07 })), 0.6, D], [debris(0.9, r, { rate: 200, fLo: 700, fHi: 4500, delay: 0.1 }), 0.15, D], [unit(shout(r, { size: 1.15, d: 0.14, h: 0.5, v: [[0, 'O'], [1, 'V']], f: [[0, 140], [1, 105]], hEnd: 0.9 })), 0.25, D + 0.5], [unit(shout(r, { size: 1.15, d: 0.16, h: 0.5, v: [[0, 'O'], [1, 'V']], f: [[0, 130], [1, 95]], hEnd: 0.9 })), 0.22, D + 0.68]);
  return level(balance(eq(mix(...x), [['hs', 6000, -6]]), { mid: 0, hi: -7 }), -15.5);
}
const bunnyHop = (r, v) => { const n = sec(0.17), f = env(n, [[0, pick([300, 340], v)], [0.05, pick([720, 800], v), 0.7], [0.17, pick([520, 600], v)]]); return soft(mix([mul(mix([osc(n, f, 'tri'), 1], [osc(n, f.map((q) => q * 2)), 0.25]), env(n, [[0, 0], [0.006, 1], [0.17, 0, 1.4]])), 0.8], [thump(0.07, { f0: 210, f1: 120, ta: 0.016, drive: 1.5 }), 0.7], [unit(crunch(0.07, r, { size: 0.7, creak: 1.2, tau: 0.014 })), 0.5]), -20.5, [HS]); };
/** Carrot out of face */
const nosePop = (r, v) => { const n = sec(0.06), f = pick([420, 350], v); return level(mix([mul(osc(n, glide(n, f, f * 2.9, 0.6)), env(n, [[0, 0], [0.002, 1], [0.06, 0, 1.6]])), 1], [unit(tick(0.02, r, { f: 1500, tau: 0.003 })), 0.5], [unit(powder(0.1, r, { f: 2200, tau: 0.02 })), 0.14, 0.02], [thump(0.07, { f0: 260, f1: 140, ta: 0.014, drive: 1.5 }), 0.5]), -18.5); };
function whip(r, v) {
  const D = 0.2, w = whoosh(D, r, { fEdge: 420, fPeak: pick([3800, 4400], v), at: 0.88, width: 0.36, q: 1.5, air: 0.4, colour: 0.3, dop: 0 });
  const n = sec(0.09), c = mix([mul(hp(white(n, r), 1100), decay(n, 0.005)), 1], [mul(bp(white(n, r), 2600, 1), decay(n, 0.014)), 0.6], [transient(r, { ms: 1.5, hpHz: 1500 }), 1], [thump(0.05, { f0: 420, f1: 160, ta: 0.01, drive: 2 }), 0.7]);
  return level(echo(mix([unit(w), 0.4], [unit(c), 1.1, D - 0.02]), 0.085, 0.2, 0.16, 0.25, 2300), -18);
}

// ---- the sun and the air force

function sunFlare(r) {
  const D = 1.6, n = sec(D), f = env(n, [[0, 55], [0.5, 110, 1.2], [D, 46]]), am = env(n, [[0, 0], [0.03, 0.8], [0.5, 1], [D, 0, 1.2]]);
  const pl = mul(svf(sat(mix([osc(n, f, 'saw'), 1], [osc(n, f.map((q) => q * 1.502), 'saw'), 0.8], [osc(n, f.map((q) => q * 3.01), 'saw'), 0.4]), 3), env(n, [[0, 400], [0.45, 3400, 1.4], [D, 300]]), 2.2, 'lp'), am);
  const fi = mul(unit(fire(D, r, { body: 1300, hiss: 1.1, crackle: 1, flutter: 26 })), am);
  return masterHit(balance(eq(mix([thump(0.5, { f0: 160, f1: 42, ta: 0.13, drive: 3.5, sub: 0.5 }), 1], [unit(pl), 0.6], [fi, 1], [noiseSweep(D, r, 500, 4200, { q: 1.2, shape: [[0, 0], [0.4, 1, 1.4], [D, 0, 1.3]] }), 0.4]), [HS]), { mid: 1, hi: -5 }), { rms150: -15.5, drive: 1.6, exc: 0.2, comp: 2.5 });
}
/** Transformer station of the gods. Every partial has whole periods in four seconds. */
function sunHum(r) {
  const L = 4, X = 0.4, n = sec(L + X), x = new Float32Array(n);
  for (const [f, a, b] of [[55, 1, 0.25], [110.25, 0.8, 0.5], [165, 0.55, 0.75], [220.5, 0.5, 0.5], [275.25, 0.3, 1.25], [330.75, 0.34, 0.75], [440.5, 0.2, 1.5], [661, 0.13, 1], [882, 0.08, 2]]) for (let i = 0; i < n; i++) x[i] += a * Math.sin(2 * Math.PI * f * i / SR + f) * (0.7 + 0.3 * Math.sin(2 * Math.PI * b * i / SR + a * 9));
  const fi = unit(fire(L + X, r, { body: 700, hiss: 0.5, crackle: 0.35, flutter: 8 })).slice(0, n);
  // the hum repeats exactly (plain crossfade), only the fire needs the equal-power one
  const tone = (c) => eq(c, [['hp', 45], ['ls', 150, -6], ['peak', 420, 3, 0.8], ['hs', 6000, -5]]);
  return mix([loopify(tone(unit(sat(unit(x), 2.6))), X, false), 0.8], [loopify(tone(fi), X), 0.5]);
}
/** Santa's other sleigh: from left to right in two seconds, bells included. */
function jetFlyby(r) {
  const D = 2.7, n = sec(D), T = 1.05, dop = new Float32Array(n), am = new Float32Array(n), pan = new Float32Array(n), far = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR - T, d = Math.sqrt(0.06 + t * t * 2.2); dop[i] = 1 / (1 + 0.3 * (t * 1.48) / d); am[i] = Math.min(1, 0.26 / d) * Math.min(1, i / (0.25 * SR)) * Math.min(1, (n - i) / (0.7 * SR)); pan[i] = Math.max(-1, Math.min(1, t * 1.5)); far[i] = 700 + 7500 * Math.min(1, 0.22 / d); }
  const jet = svf(mix([svf(white(n, r), dop.map((q) => 1150 * q), 0.6, 'bp'), 1], [unit(lp(pink(n, r), 260)), 0.5]), far, 0.7, 'lp'), wh = mix([osc(n, dop.map((q) => 2450 * q)), 0.6], [osc(n, dop.map((q) => 3270 * q)), 0.35], [osc(n, dop.map((q) => 1225 * q), 'saw'), 0.15]);
  const rum = mul(lp(mul(pink(n, r), lumps(n, r, 22, 0.8)), 170), env(n, [[0, 0], [T, 0.4, 2], [T + 0.3, 1], [D, 0]]));
  const b = mix(...[0, 1, 2, 3, 4].map((k) => [sleigh(0.4, r, { count: 10, tau: 0.08 }), 0.7, 0.62 + k * 0.17])), bells = new Float32Array(n); bells.set(b.subarray(0, Math.min(n, b.length)));
  const x = mix([mul(unit(jet), am), 1], [mul(wh, am), 0.16], [unit(rum), 0.4], [mul(bells, am), 0.2]), y = level(sat(unit(x), 1.5), -15, -3), l = new Float32Array(n), q = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = (pan[i] + 1) * Math.PI / 4, w = 0.3; l[i] = (y[i] * (w + (1 - w) * Math.cos(a) * 1.3)) ; q[i] = y[Math.max(0, i - 14)] * (w + (1 - w) * Math.sin(a) * 1.3); }
  return mapStereo({ l, r: q }, (c) => limit(dcBlock(c, 30), -1.8));
}

void [knock, boom, zap, boing, ping, lp4, hp4, comb, concat, silence, modal, subDrop, steam, bellTone, row, snort, chain, sweep];

export const sounds = {
  rimshot: { n: 1, gain: 0.9, pitch: 0.02, make: rimshot },
  sad_trombone: { n: 1, gain: 0.9, pitch: 0.01, make: sadTrombone },
  record_scratch: { n: 2, gain: 0.9, pitch: 0.03, make: recordScratch },
  airhorn: { n: 1, gain: 0.85, pitch: 0.01, make: airhorn },
  burp: { n: 2, gain: 0.95, pitch: 0.08, make: burp },
  gulp: { n: 2, gain: 0.9, pitch: 0.08, make: gulp },
  melt: { n: 1, gain: 0.9, pitch: 0.05, make: melt },
  salt_spray: { n: 1, gain: 0.85, pitch: 0.06, make: saltSpray },
  modem: { n: 1, gain: 0.8, pitch: 0.01, make: modem },
  glitch: { n: 3, gain: 0.8, pitch: 0.08, make: glitch },
  whistle: { n: 2, gain: 0.8, pitch: 0.03, make: whistle },
  stamp: { n: 2, gain: 0.95, pitch: 0.06, make: stamp },
  camera_shutter: { n: 2, gain: 0.85, pitch: 0.05, make: shutter },
  phone_ding: { n: 1, gain: 0.8, pitch: 0, make: phone },
  sleigh_bells: { n: 2, gain: 0.8, pitch: 0.03, make: sleighBells },
  chimney_drop: { n: 1, gain: 0.95, pitch: 0.04, make: chimneyDrop },
  egg_throw: { n: 2, gain: 0.85, pitch: 0.08, make: eggThrow },
  egg_splat: { n: 2, gain: 0.9, pitch: 0.08, make: eggSplat },
  bunny_hop: { n: 2, gain: 0.8, pitch: 0.1, make: bunnyHop },
  nose_pop: { n: 2, gain: 0.9, pitch: 0.08, make: nosePop },
  sun_flare: { n: 1, gain: 1, pitch: 0.04, make: sunFlare },
  sun_hum: { n: 1, gain: 0.85, pitch: 0, loop: true, peak: -12, make: sunHum },
  jet_flyby: { n: 1, gain: 0.95, pitch: 0.03, make: jetFlyby },
  whip: { n: 2, gain: 0.9, pitch: 0.05, make: whip },
  cash_register: { n: 1, gain: 0.85, pitch: 0.01, make: cash },
  printer: { n: 1, gain: 0.85, pitch: 0.02, make: printer },
  scream: { n: 2, gain: 0.85, pitch: 0.05, make: scream },
  glue_stretch: { n: 2, gain: 0.85, pitch: 0.06, make: glueStretch },
  money_up: { n: 1, gain: 0.8, pitch: 0.02, make: moneyUp },
  money_down: { n: 1, gain: 0.8, pitch: 0.02, make: moneyDown },
  snore: { n: 1, gain: 0.85, pitch: 0.05, make: snore },
  bite: { n: 3, gain: 0.9, pitch: 0.08, make: bite },
};
