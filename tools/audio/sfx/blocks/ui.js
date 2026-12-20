// Menu: short, dry, quiet. Ice clicks, coal clacks, tools; only the start button may be loud.
import { sec, mix, mul, env, decay, sweep, glide, osc, white, hp, bp, eq, sat, reverb, limit, dcBlock, mapStereo } from '../lib/dsp.js';
import { masterHit, transient, thump, knock, crunch, powder, lumps, chime, wood, tick, whoosh } from '../lib/kit.js';
import { unit, softLevel as soft, levelK, plate, sleigh, stack, coin, bellTone, balance, debris } from '../lib/kit2.js';

export const kind = 'sfx';
const pick = (a, v) => a[v % a.length];
/** quiet sounds are levelled by their peak: RMS says little about 30 ms */
const at = (x, peakDb, steps = []) => { const y = dcBlock(eq(unit(x), [['hp', 90], ...steps]), 40); return unit(y).map((q) => q * Math.pow(10, peakDb / 20)); };

/** two ice cubes touch */
const ice = (r, f = 2600, d = 0.06) => mix([unit(chime(d, r, [[f, 1, 0.009], [f * 1.63, 0.7, 0.006], [f * 2.41, 0.4, 0.004]], { beat: 40 })), 0.8], [tick(0.012, r, { f: 4200, tau: 0.0016 }), 0.6], [thump(0.03, { f0: 480, f1: 300, ta: 0.006, drive: 1 }), 0.35]);
/** two lumps of coal: dry, hollow, dusty */
const coal = (r, f = 620, g = 1) => mix([unit(wood(0.09, r, { f, tau: 0.012, crack: 1, dull: 1 })), 0.9 * g], [unit(tick(0.03, r, { f: 1900, q: 1.4, tau: 0.004 })), 0.5 * g], [unit(powder(0.07, r, { f: 2600, tau: 0.014 })), 0.12 * g, 0.004]);

const uiMove = (r, v) => at(ice(r, pick([2350, 2650, 2500], v), 0.05), -15, [['hs', 7000, -5]]);
const uiSelect = (r, v) => at(mix([ice(r, 2100), 0.9], [ice(r, 3150), 1, 0.045], [chime(0.2, r, [[pick([1318.5, 1480], v), 1, 0.05], [2637, 0.3, 0.025]]), 0.5, 0.045], [unit(crunch(0.06, r, { size: 0.6, tau: 0.012 })), 0.35]), -11, [['hs', 8000, -4]]);
const uiBack = (r) => at(mix([ice(r, 2400), 0.8], [ice(r, 1500, 0.07), 1, 0.05], [thump(0.07, { f0: 300, f1: 170, ta: 0.015, drive: 1 }), 0.4, 0.05]), -12.5, [['hs', 7000, -5]]);
const uiDeny = (r) => at(mix([coal(r, 260), 1], [coal(r, 215), 1, 0.11], [mul(osc(sec(0.2), 98, 'saw'), env(sec(0.2), [[0, 0], [0.01, 0.5], [0.09, 0.4], [0.1, 0], [0.115, 0.5], [0.2, 0]])), 0.28], [thump(0.12, { f0: 170, f1: 90, ta: 0.025 }), 0.6], [thump(0.12, { f0: 150, f1: 80, ta: 0.03 }), 0.6, 0.11]), -9, [['hs', 4000, -6]]);
/** coal on the counter, coin into the till */
const uiBuy = (r) => at(mix([coal(r, 560), 0.8], [coal(r, 690), 0.7, 0.07], [coin(0.4, 1975, { tau: 0.09 }), 0.55, 0.13], [coin(0.45, 2637, { tau: 0.13 }), 0.7, 0.2], [thump(0.08, { f0: 240, f1: 120, ta: 0.02 }), 0.6, 0.13]), -9, [['hs', 8000, -4]]);
/** ratchet, ratchet, clunk: bolted on */
function uiEquip(r, v) {
  const x = []; for (let k = 0; k < 4; k++) x.push([unit(tick(0.03, r, { f: 2300 + 130 * k, q: 2.5, tau: 0.004 })), 0.5, k * 0.032]);
  x.push([plate(0.2, r, { fLo: pick([520, 450], v), fHi: 5200, count: 14, tau: 0.045, hiTau: 0.4 }), 0.6, 0.16], [thump(0.12, { f0: 230, f1: 95, ta: 0.03, drive: 2.5 }), 1, 0.16], [unit(wood(0.08, r, { f: 330, tau: 0.016 })), 0.6, 0.16], [unit(crunch(0.1, r, { size: 0.9, creak: 1.5, tau: 0.02 })), 0.35, 0.175]);
  return at(mix(...x), -7, [['hs', 7000, -5]]);
}
const uiCoal = (r, v) => at(mix([coal(r, pick([600, 520, 700], v)), 1], [coal(r, pick([760, 640, 590], v), 0.6), 1, pick([0.035, 0.05, 0.028], v)]), -11, [['hs', 6500, -5]]);
const uiTick = (r, v) => at(mix([unit(tick(0.02, r, { f: pick([2900, 2500], v), q: 2, tau: 0.0022 })), 1], [chime(0.025, r, [[pick([2900, 2600], v), 1, 0.004]]), 0.4]), -17);

/** a talent: warm thump, then frost flowers grow upwards */
function uiPerk(r) {
  const x = [[thump(0.3, { f0: 150, f1: 70, tp: 0.04, ta: 0.07, drive: 2 }), 0.8], [mul(stack(0.7, [220, 329.6, 440], { cut: env(sec(0.7), [[0, 300], [0.1, 1900], [0.7, 300]]), q: 1.2 }), env(sec(0.7), [[0, 0], [0.03, 1], [0.7, 0, 1.5]])), 0.4]];
  [880, 1108.7, 1318.5, 1760, 2217].forEach((f, k) => x.push([chime(0.5, r, [[f, 1, 0.16], [f * 2.76, 0.25, 0.05]], { beat: 5 }), 0.4 - 0.03 * k, 0.05 + k * 0.045]));
  x.push([debris(0.6, r, { rate: 220, fLo: 2500, fHi: 8000, delay: 0.1 }), 0.1]);
  return soft(reverb(mix(...x), { wet: 0.12, size: 0.5, tail: 0.25, hpHz: 400 }), -20, [['hs', 8000, -4]]);
}

/** padlock, hinge, fanfare of four icicles, sleigh */
function uiUnlock(r) {
  const x = [[unit(tick(0.03, r, { f: 2600, q: 2, tau: 0.004 })), 0.6], [plate(0.18, r, { fLo: 700, fHi: 6000, count: 12, tau: 0.04 }), 0.5, 0.07], [thump(0.12, { f0: 210, f1: 90, ta: 0.03, drive: 2 }), 0.8, 0.07], [mul(bp(osc(sec(0.16), glide(sec(0.16), 300, 520), 'saw'), 1400, 4), env(sec(0.16), [[0, 0], [0.04, 1], [0.16, 0]])), 0.4, 0.15]];
  [523.3, 659.3, 784, 1046.5].forEach((f, k) => { const t = 0.3 + k * 0.085, d = k === 3 ? 0.9 : 0.3; x.push([mul(stack(d, [f, f * 1.5], { cut: sweep(sec(d), 4200, 900, 0.12), q: 1 }), decay(sec(d), k === 3 ? 0.28 : 0.09, 0.004)), 0.42, t], [chime(d, r, [[f * 2, 1, 0.22], [f * 4.02, 0.3, 0.09]], { beat: 4 }), 0.4, t]); });
  x.push([sleigh(0.6, r, { count: 12, tau: 0.12 }), 0.22, 0.56], [thump(0.35, { f0: 170, f1: 65, ta: 0.08, drive: 2.5 }), 0.7, 0.555]);
  return soft(reverb(mix(...x), { wet: 0.14, size: 0.55, tail: 0.35, hpHz: 300 }), -17.5, [['hs', 8000, -4]]);
}

/** The big red button: hammer, power chord, sleigh, snow falls off the roof. */
function uiStart(r) {
  const n = sec(1.5), ch = (f) => stack(1.5, [f, f * 1.4983, f * 2], { cut: sweep(n, 5200, 1500, 0.3), q: 0.9, det: 0.004 });
  const gtr = mul(eq(sat(mix([ch(82.41), 1], [ch(82.9), 0.7]), 7), [['hp', 110], ['peak', 420, -3, 1], ['peak', 2600, 4, 0.9], ['lp', 5200], ['lp', 6000]]), env(n, [[0, 0], [0.004, 1], [0.5, 0.7], [1.5, 0, 1.2]]));
  const x = mix([transient(r, { ms: 4, hpHz: 1400 }), 1], [thump(0.6, { f0: 160, f1: 46, tp: 0.04, ta: 0.15, drive: 4, sub: 0.6 }), 1.1], [knock(0.15, r, { f: 260, tau: 0.03 }), 0.8], [unit(hp(mul(white(sec(0.25), r), decay(sec(0.25), 0.05)), 900)), 0.45], [unit(gtr), 0.75, 0.004], [sleigh(0.7, r, { count: 16, tau: 0.14 }), 0.26], [sleigh(0.6, r, { count: 14, tau: 0.12 }), 0.2, 0.2], [sleigh(0.6, r, { count: 14, tau: 0.12 }), 0.22, 0.4], [bellTone(1.4, r, 659.3, { tau: 0.5 }), 0.18], [unit(crunch(0.4, r, { size: 1.6, density: 1.6, tau: 0.09 })), 0.5], [debris(1.2, r, { rate: 240, delay: 0.3 }), 0.1]);
  const m = masterHit(balance(eq(x, [['hs', 7500, -4]]), { mid: 0, hi: -7 }), { rms150: -13.5, drive: 1.6, exc: 0.3, comp: 3, ceil: -2.5 });
  return mapStereo(reverb(m, { stereo: true, size: 0.6, wet: 0.17, damp: 0.5, tail: 0.5, hpHz: 250 }), (c) => limit(dcBlock(c, 28), -1.5));
}

/** greasy catalogue page */
function uiPage(r, v) {
  const D = pick([0.2, 0.17], v), n = sec(D), x = mul(mix([mul(bp(white(n, r), pick([2300, 2700], v), 0.8), lumps(n, r, 260, 1.6)), 1]), env(n, [[0, 0], [D * 0.35, 0.7], [D * 0.55, 1], [D, 0, 1.4]]));
  return at(mix([unit(x), 0.8], [unit(whoosh(D, r, { fEdge: 700, fPeak: 2200, at: 0.4, width: 0.3 })), 0.4], [unit(tick(0.03, r, { f: 1300, tau: 0.006 })), 0.5, D * 0.6]), -11, [['hs', 7000, -5]]);
}


/** K-weighted loudness of the menu: small things small, but not lost under the music */
const LOUD = { ui_move: -27, ui_select: -23.5, ui_back: -25, ui_deny: -22, ui_buy: -21, ui_equip: -21, ui_coal: -24, ui_tick: -31, ui_perk: -20.5, ui_unlock: -19, ui_start: -13, ui_page: -25 };
const raw = {
  ui_move: { n: 3, gain: 0.85, pitch: 0.05, make: uiMove },
  ui_select: { n: 1, gain: 1, pitch: 0.02, make: uiSelect },
  ui_back: { n: 1, gain: 1, pitch: 0.02, make: uiBack },
  ui_deny: { n: 1, gain: 1, pitch: 0.02, make: uiDeny },
  ui_buy: { n: 1, gain: 1, pitch: 0.02, make: uiBuy },
  ui_equip: { n: 2, gain: 1, pitch: 0.04, make: uiEquip },
  ui_coal: { n: 3, gain: 1, pitch: 0.07, make: uiCoal },
  ui_tick: { n: 2, gain: 1, pitch: 0.04, make: uiTick },
  ui_perk: { n: 1, gain: 1, pitch: 0, make: uiPerk },
  ui_unlock: { n: 1, gain: 1, pitch: 0, make: uiUnlock },
  ui_start: { n: 1, gain: 1, pitch: 0, make: uiStart },
  ui_page: { n: 2, gain: 1, pitch: 0.07, make: uiPage },
};
export const sounds = Object.fromEntries(Object.entries(raw).map(([k, o]) => [k, { ...o, make: (r, v) => levelK(o.make(r, v), LOUD[k], -2) }]));
