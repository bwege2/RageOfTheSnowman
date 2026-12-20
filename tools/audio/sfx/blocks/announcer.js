// The announcer: flite voice "rms", re-sung by the vocoder with smaller brain and bigger chest, then through a
// broken stadium PA. One entry per vowel: [start Hz, end Hz, stretch, middle Hz].
import { SR, sec, mix, mul, gain, env, decay, sweep, white, pink, osc, lp, hp, bp, eq, sat, reverb, compress, limit, mapStereo, dcBlock, peak, fadeIn, hardclip, lp4, hp4 } from '../lib/dsp.js';
import { thump, transient, boom, wood, panRing, lumps, crunch, fire, shards } from '../lib/kit.js';
import { unit, level, subDrop, steam, levelK, bellTone } from '../lib/kit2.js';
import { say } from '../lib/voice.js';
import { clear, follow } from '../lib/throat.js';

export const kind = 'ann';

export const LINES = {
  round_1: ['Round one!', [[125, 142, 1.3], [185, 92, 3, 192]]],
  round_2: ['Round two!', [[125, 142, 1.3], [188, 98, 2.8, 196]]],
  round_final: ['Final round!', [[150, 168, 1.6], [140, 135, 1], [182, 86, 2.6, 188]]],
  fight: ['Fight!', [[165, 92, 3.4, 205]], { growl: 0.42 }],
  ready: ['Ready?', [[128, 138, 1.8], [158, 222, 2, 172]]],
  ko: ['K. O.!', [[165, 178, 2.1, 182], [188, 74, 4, 184]], { growl: 0.4, hits: [0, 2] }],
  double_ko: ['Double K. O.!', [[150, 162, 1.6], [140, 146, 1], [176, 184, 1.8], [192, 74, 3.6, 188]], { growl: 0.38, hits: [5, 7] }],
  perfect: ['Perfect!', [[145, 188, 2.8, 162], [176, 98, 2.6, 182]]],
  time_up: ['Time up!', [[150, 168, 1.7], [192, 98, 2.8, 188]]],
  you_win: ['You win!', [[138, 156, 1.4], [196, 92, 3.8, 192]]],
  you_lose: ['You have melted.', [[122, 118, 1.5], [116, 110, 1.4], [122, 84, 2.8, 100], [80, 60, 2.6]], { growl: 0.06, shout: 0, sad: true, cons: 1.15 }],
  draw: ['Draw!', [[160, 88, 3.2, 178]]],
  punish: ['Punish!', [[188, 182, 1.8, 194], [166, 106, 2.1]]],
  counter: ['Counter!', [[168, 188, 1.9, 188], [166, 96, 2.6]]],
  rage: ['Rage!', [[140, 78, 4, 200]], { growl: 0.6, cons: 1.5, warp: 0.88, fire: true }],
  meltdown: ['Melt down!', [[165, 184, 2], [176, 76, 3.2, 188]], { growl: 0.4 }],
  boss: ['Boss fight!', [[148, 166, 2], [186, 86, 3.2, 200]], { growl: 0.4, warp: 0.9 }],
  challenger: ['A new challenger appears!', [[125, 130, 1.1], [140, 152, 1.4], [188, 176, 1.8, 194], [150, 146, 1], [150, 142, 1.3], [134, 140, 1], [192, 84, 2.9, 194]]],
  new_record: ['New record!', [[140, 156, 1.5], [192, 180, 2, 198], [160, 92, 2.5]]],
  combo_good: ['Cool!', [[145, 92, 3.2, 186]], { growl: 0.2 }],
  combo_great: ['Ice cold!', [[165, 182, 1.8], [186, 88, 2.9, 194]]],
  combo_insane: ['Absolute zero!', [[165, 176, 1.8, 182], [140, 140, 1], [188, 172, 2, 194], [150, 168, 1.8], [184, 76, 3.4, 186]], { growl: 0.45 }],
  title: ['Rage of the Snowman!', [[152, 178, 2.7, 190], [136, 130, 1.2], [128, 136, 1], [188, 172, 2.3, 196], [168, 72, 3.4, 174]], { growl: 0.42, cons: 1.12 }],
  shop: ['Everything must go!', [[165, 172, 1.5], [150, 146, 1.2], [140, 146, 1.2], [194, 182, 1.9, 200], [178, 80, 3.4, 184]]],
  player_1: ['Player one wins!', [[148, 156, 1.4], [140, 146, 1.1], [192, 166, 2.3, 198], [168, 84, 3, 174]]],
  player_2: ['Player two wins!', [[148, 156, 1.4], [140, 146, 1.1], [194, 168, 2.5, 202], [168, 84, 3, 174]]],
  bonk: ['Bonk!', [[205, 92, 2.6, 222]], { growl: 0.2, pan: true }],
  toasty: ['Frosty!', [[330, 345, 2, 350], [392, 330, 2.8, 415]], { growl: 0, shout: 2, falsetto: true }],
};

/** Splits at `f`, drives both halves separately and adds them again: the chest may growl, the words stay clean. */
function drive2(x, f, lo, hi) {
  const a = lp4(x, f), b = hp4(x, f), pk = peak(x) || 1;
  return mix([gain(sat(gain(a, 1 / pk), lo), pk), 1], [gain(sat(gain(b, 1 / pk), hi), pk), 1]);
}

/**
 * One line: first take carries the words, everything else only makes him bigger.
 * k: strength of the layers, only used by measurements.
 */
export function line(r, [text, vowels, o = {}], k = {}) {
  const K = { dbl: 1, oct: 1, gr: 1, dirt: 1, comp: 1, warp: 0, ...k };
  const base = { v: 'rms', text, vowels, cons: o.cons ?? 1.1, shout: o.shout ?? 6, jitter: 0.008, shimmer: 0.04, vib: [0.014, 5.6], gap: 0.4, growlHeld: true };
  const gr = (o.growl ?? 0.3) * 0.7 * K.gr, w = K.warp || (o.warp ?? (o.falsetto ? 1.06 : 0.92));
  const a = say({ ...base, warp: w, warpU: 1, growl: gr }, r), parts = [[unit(a.x), 1]];
  if (o.falsetto) parts.push([lp4(unit(say({ ...base, warp: 1.12, warpU: 1.02, tr: 1.012, breath: 0.3 }, r).x), 3200), 0.3 * K.dbl, 0.014]);
  else {
    // the same man twice more, late and slightly out of tune, and a monster an octave below;
    // all without their consonants, those belong to the first take alone
    parts.push([lp4(unit(say({ ...base, warp: w * 1.05, warpU: 1, tr: 1.012, growl: gr * 0.5 }, r).x), 2400), 0.15 * K.dbl, 0.009]);
    parts.push([lp4(unit(say({ ...base, warp: w * 0.9, warpU: 0.94, tr: 0.988, growl: gr }, r).x), 2400), 0.16 * K.dbl, 0.016]);
    parts.push([lp(unit(say({ ...base, warp: w * 0.85, warpU: 0.9, tr: 0.5, growl: o.sad ? 0.1 : 0.55, rough: 22 }, r).x), 900), (o.sad ? 0.2 : 0.32) * K.oct, 0.004]);
  }
  let x = eq(unit(mix(...parts)), [['hp', o.falsetto ? 220 : 75], ['peak', 430, -2, 0.9], ['peak', 2600, 3, 0.7], ['hs', 5200, 4]]);
  x = compress(unit(x), { thresh: -24, ratio: 1 + 2 * K.comp, att: 0.009, rel: 0.13, makeup: 6 });
  x = drive2(unit(x), 1300, o.sad ? 1 : 1 + 1.4 * K.dirt, o.sad ? 0.7 : 0.8 + 0.35 * K.dirt);
  // gravel: a hard clipped copy of the middle only
  x = mix([unit(x), 1], [unit(bp(sat(unit(lp(hp(x, 350), 2200)), 10), 900, 0.6)), (o.sad ? 0.03 : o.falsetto ? 0.05 : 0.1) * K.dirt]);
  // fixed balance of chest, vowels and consonants (no compressor per band: that would flatten the words)
  x = clear(unit(x), o.falsetto ? { lo: -6, hi: -5 } : { lo: o.sad ? -3 : -1.5, hi: o.sad ? -13 : -7.5, x1: 210, x2: 2300 });
  return { x: limit(unit(x), -2, 50), a };
}

/** Broken stadium: two late walls and a short hall that step back while he speaks and bloom when he is done. */
export function arena(x, { wet = 0.12, slap = 0.13, extra = [] } = {}) {
  const far = lp(hp(x, 350), 2700), dry = extra.length ? mix([x, 1], ...extra) : x;
  const rv = reverb(hp(x, 220), { stereo: true, size: 0.62, scale: 1.15, damp: 0.5, wet, dry: 0, tail: 0.85, pre: 0.045, lpHz: 5200 });
  const e = follow(x, 0.12), duck = (i) => 1 / (1 + 3.5 * (e[i] ?? 0));
  const side = (t1, t2, v) => { const m = mix([far, slap, t1], [far, slap * 0.45, t2], [v, 1]); for (let i = 0; i < m.length; i++) m[i] *= duck(i); return mix([dry, 1], [m, 1]); };
  const l = side(0.093, 0.211, rv.l), q = side(0.118, 0.187, rv.r), n = Math.max(l.length, q.length), pd = (c) => { const o = new Float32Array(n); o.set(c); return o; };
  return { l: pd(l), r: pd(q) };
}

// K-weighted loudness of the lines; the big moments are louder
const LOUD = { ko: -12.5, double_ko: -12.5, title: -13, rage: -13, you_lose: -16, combo_good: -15, shop: -14.5 };

const make = (key) => (r) => {
  const L = LINES[key], o = L[2] ?? {}, { x, a } = line(r, L), extra = [];
  if (o.hits) for (const h of o.hits) {
    const t = Math.max(0, a.phones[h].t + (h ? 0 : 0.0));
    extra.push([mix([thump(0.9, { f0: 135, f1: 36, tp: 0.05, ta: 0.24, drive: 3.5, sub: 0.6 }), 1], [boom(0.9, r, { f0: 2600, f1: 80, ta: 0.2, sub: 42 }), 0.5]), h === o.hits[0] ? 0.34 : 0.55, t]);
  }
  if (o.pan) extra.push([unit(panRing(0.9, r, { f: 440 })), 0.35, a.phones[1].t + 0.02], [unit(wood(0.1, r, { f: 300, tau: 0.03 })), 0.5, a.phones[1].t + 0.02]);
  if (o.fire) extra.push([mul(unit(fire(a.dur, r, { body: 700, crackle: 1 })), env(sec(a.dur), [[0, 0], [0.15, 1], [a.dur, 0]])), 0.16]);
  if (o.sad) extra.push([mul(unit(bp(osc(sec(0.5), sweep(sec(0.5), 900, 1700, 0.05)), 1500, 1)), decay(sec(0.5), 0.02)), 0.06, a.dur + 0.12]); // one last drop
  return levelK(mapStereo(arena(x, { extra, wet: o.sad ? 0.17 : 0.12, slap: o.sad ? 0.1 : 0.13 }), (c) => dcBlock(c, 30)), LOUD[key] ?? -14, -1.6);
};

void [SR, pink, white, peak, fadeIn, hardclip, lp4, transient, lumps, crunch, shards, level, subDrop, steam, bellTone];

export const sounds = Object.fromEntries(Object.keys(LINES).map((k) => [k, { n: 1, gain: 1, make: make(k) }]));
