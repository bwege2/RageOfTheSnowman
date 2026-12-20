// Eleven loudmouths without a single real word. Grunts come from formant tables, gibberish from flite / espeak-ng
// with nonsense phones; pitch, timing and throat are rebuilt in lib/voice.js and lib/throat.js.
import { SR, sec, mix, mul, env, decay, glide, wander, osc, white, hp, bp, lp, eq, comb, reverb, ringmod, bitcrush, chorus, dust, stutter, concat, hardclip, varispeed, rng } from '../lib/dsp.js';
import { fire, thump, wood, grains } from '../lib/kit.js';
import { unit, level, levelK, sleigh, debris, plate, noiseSweep, steam } from '../lib/kit2.js';
import { finish, follow, shout, row, gib, accent, wobble, burp, sniff, snort, chain, frost, vocode, glug, hick } from '../lib/throat.js';

export const kind = 'voice';
const pick = (a, v) => a[v % a.length];
const REST = [[0, 0], [0.03, 1], [0.6, 0.8], [1, 0]]; // long dying shout
const HOLD = [[0, 0], [0.05, 0.9], [0.8, 1], [1, 0]]; // war cry

// SNOWMAN: small, grumpy, hoarse; every word costs him a crumb ----------------------------------------------------
const SM = { size: 0.8, growl: 0.42, rough: 31, jitter: 0.02, shimmer: 0.12, breath: 0.22, shout: 5 };
const smEnd = (x, r, rms = -17, g = 0.3) => finish(frost(x, r, g, 1.1), { rms, steps: [['peak', 900, 3, 0.8], ['peak', 2600, 3, 1], ['hs', 7000, -4]], drive: 1.6 });
const snowman = {
  effort_light: (r, v) => smEnd(shout(r, { ...SM, d: pick([0.2, 0.17], v), v: pick([[[0, 'I'], [0.4, 'V'], [1, '@']], [[0, 'oe'], [1, 'E']]], v), f: pick([[[0, 170], [0.3, 225], [1, 150]], [[0, 190], [0.3, 250], [1, 175]]], v) }), r),
  effort_heavy: (r, v) => smEnd(mix([unit(shout(r, { ...SM, growl: 0.45, d: 0.14, v: [[0, 'm'], [1, 'N']], f: [[0, 120], [1, 165]] })), 0.4], [unit(shout(r, { ...SM, growl: 0.5, shout: 8, d: pick([0.36, 0.33], v), v: pick([[[0, 'I'], [0.2, 'a'], [1, 'V']], [[0, 'u'], [0.2, 'O'], [1, 'A']]], v), f: [[0, 160], [0.25, pick([262, 240], v)], [1, 120]] })), 1, 0.11]), r, -16),
  hurt_light: (r, v) => smEnd(shout(r, { ...SM, d: pick([0.24, 0.21], v), h: 0.05, v: pick([[[0, 'a'], [0.6, 'u'], [1, 'm']], [[0, 'E'], [1, 'I']]], v), f: pick([[[0, 300], [0.3, 260], [1, 150]], [[0, 260], [0.4, 330], [1, 210]]], v) }), r),
  hurt_heavy: (r, v) => smEnd(shout(r, { ...SM, growl: 0.4, shout: 8, d: pick([0.44, 0.4], v), h: 0.04, v: pick([[[0, 'a'], [0.5, 'a'], [1, 'u']], [[0, 'o'], [0.35, 'a'], [1, 'E']]], v), f: pick([[[0, 340], [0.2, 370], [1, 130]], [[0, 230], [0.3, 400], [1, 160]]], v), vib: [0.05, 13] }), r, -16, 0.3),
  // "bwaaaoom", then he crumbles
  ko: (r) => smEnd(mix([unit(shout(r, { ...SM, shout: 7, d: 1.25, h: 0.02, hEnd: 0.6, v: [[0, 'u'], [0.08, 'a'], [0.5, 'O'], [0.8, 'u'], [1, 'm']], f: [[0, 330], [0.12, 400], [0.5, 220], [1, 75]], vib: [0.07, 9], a: REST })), 1], [debris(1.3, r, { rate: 260, delay: 0.3, tau: 1 }), 0.25]), r, -16, 0.35),
  // "heh heh heh hah haah ... hm?"
  laugh: (r) => smEnd(row(r, [['h', 'E', 250, 235, 0.13, 0.05], ['h', 'E', 262, 240, 0.12, 0.05], ['h', 'E', 244, 222, 0.12, 0.06], ['h', 'a', 226, 200, 0.13, 0.05], ['h', 'a', 205, 170, 0.2, 0.09], ['m', ['m', 'm'], 150, 225, 0.2, 0, 0.6]], { voice: SM }), r),
  taunt: (r, v) => smEnd(gib(r, 'rms', pick(['g r ah m b l ae g ih sh n ao g p ah t s', 'b r aa hh m ae k ah sh p l uw g er t'], v), pick([[[210, 190, 1.2], [180, 175, 0.9], [230, 215, 1.1], [200, 190, 1.1], [240, 130, 1.5]], [[240, 180, 1.8], [200, 230, 1.1], [190, 180, 0.8], [250, 280, 1.5], [240, 140, 1.4]]], v), { warp: 1.12, growl: 0.28, breath: 0.2, shout: 4 }), r),
  // rolls the r, then everything he has
  super: (r) => smEnd(mix([unit(shout(r, { ...SM, growl: 0.75, growlDiv: 3, rough: 26, d: 0.36, v: [[0, 'r'], [0.5, 'r'], [1, 'a']], f: [[0, 130], [1, 220]] })), 0.75], [unit(shout(r, { ...SM, growl: 0.5, shout: 10, d: 0.95, h: 0.02, v: [[0, 'r'], [0.12, 'a'], [0.6, 'ae'], [1, 'V']], f: [[0, 220], [0.2, 345], [0.7, 320], [1, 150]], vib: [0.03, 7] })), 1, 0.31]), r, -15, 0.35),
  talk: (r, v) => smEnd(gib(r, 'rms', pick(['m ah n ao b l ih t k ah r ao dh er m ah f', 'hh ah v l ow g ih n d ah b r uh k s'], v), pick([[[180, 190, 1], [220, 200, 1.2], [185, 180, 1], [170, 210, 1], [235, 205, 1.2], [180, 170, 1], [165, 135, 1.4]], [[230, 200, 1], [250, 220, 1.4], [190, 180, 1], [200, 200, 1], [190, 130, 1.5]]], v), { warp: 1.1, growl: 0.2, breath: 0.25 }), r, -18),
};

// TINY: elf on sugar, squeaks like a door --------------------------------------------------------------------------
const TN = { size: 0.56, tr: 1.1, jitter: 0.012, shimmer: 0.04, breath: 0.1, shout: 3 };
const tnEnd = (x) => finish(x, { rms: -18, steps: [['hp', 300], ['peak', 3200, 4, 0.8], ['hs', 9000, -4]], comp: 2.5 });
const tiny = {
  effort_light: (r, v) => tnEnd(shout(r, { ...TN, d: pick([0.15, 0.17], v), v: pick([[[0, 'j'], [0.3, 'a'], [1, 'a']], [[0, 'i'], [0.3, 'E'], [1, 'E']]], v), f: pick([[[0, 480], [0.4, 720], [1, 560]], [[0, 620], [0.5, 800], [1, 700]]], v) })),
  effort_heavy: (r, v) => tnEnd(shout(r, { ...TN, d: pick([0.34, 0.3], v), shout: 6, v: [[0, 'i'], [0.3, 'j'], [0.45, 'a'], [1, 'a']], f: [[0, 420], [0.5, pick([930, 860], v)], [1, 620]], growl: 0.12 })),
  hurt_light: (r, v) => tnEnd(shout(r, { ...TN, d: pick([0.2, 0.22], v), h: 0.02, v: pick([[[0, 'i'], [1, 'i']], [[0, 'a'], [0.5, 'u'], [1, 'u']]], v), f: pick([[[0, 900], [0.3, 1150], [1, 640]], [[0, 980], [0.4, 760], [1, 520]]], v) })),
  hurt_heavy: (r, v) => tnEnd(shout(r, { ...TN, d: pick([0.42, 0.46], v), h: 0.02, shout: 5, v: pick([[[0, 'i'], [0.5, 'a'], [1, 'i']], [[0, 'a'], [0.3, 'i'], [1, 'u']]], v), f: pick([[[0, 800], [0.25, 1300], [1, 560]], [[0, 1200], [0.3, 900], [0.6, 1180], [1, 480]]], v), vib: [0.08, 17] })),
  ko: (r) => tnEnd(shout(r, { ...TN, d: 1.2, h: 0.01, hEnd: 0.5, v: [[0, 'a'], [0.2, 'i'], [0.8, 'i'], [1, 'u']], f: [[0, 900], [0.1, 1350], [0.8, 420], [0.9, 380], [1, 560]], vib: [0.06, 11], a: REST })),
  laugh: (r) => tnEnd(row(r, [...[760, 840, 900, 960, 900, 840, 760].map((f, k) => ['h', 'i', f, f * 0.95, 0.075, k === 6 ? 0.07 : 0.03]), ['', 'i', 1080, 690, 0.24, 0]], { voice: TN })),
  // the playground melody that every child knows: nae-ni-nae-ni-puh-puh
  taunt: (r, v) => tnEnd(gib(r, 'slt', pick(['n ae n ih n ae n ih p uw p uw', 't ih l iy b ih l iy w ih g l ow'], v), pick([[[698, 698, 1.1], [587, 587, 1], [784, 784, 1.2], [698, 698, 1], [587, 587, 1.3], [587, 520, 1.7]], [[560, 600, 0.8], [700, 760, 1], [560, 600, 0.8], [720, 780, 1], [600, 560, 0.8], [840, 520, 1.5]]], v), { tr: 1.1, warp: 1.3, speed: 1.15 })),
  super: (r) => tnEnd(shout(r, { ...TN, d: 1.0, shout: 8, h: 0.03, v: [[0, 'j'], [0.15, 'i'], [0.45, 'i'], [0.55, 'a'], [1, 'a']], f: [[0, 420], [0.4, 1080], [0.55, 960], [0.85, 1120], [1, 700]], vib: [0.05, 8], growl: 0.15, a: HOLD })),
  talk: (r, v) => tnEnd(gib(r, 'slt', pick(['m iy p ih t iy b l ae b uh d uw', 'w iy z ah k ih t iy g aa b l ih ng'], v), pick([[[560, 640, 1], [600, 560, 0.8], [700, 660, 0.9], [620, 540, 1], [560, 600, 0.9], [760, 540, 1.3]], [[600, 660, 1], [560, 540, 0.8], [640, 600, 0.8], [700, 660, 0.9], [760, 640, 1], [520, 470, 1.1]]], v), { tr: 1.1, warp: 1.28, speed: 1.2 })),
};

// HUGE: a bear who has learned to stand ----------------------------------------------------------------------------
const HG = { size: 1.36, tr: 1.12, growl: 0.55, rough: 24, jitter: 0.025, shimmer: 0.14, breath: 0.22, shout: 6 };
const hgEnd = (x, r, rms = -16) => { // a second, lower throat and a lot of air
  const n = x.length, low = lp(varispeed(x, 0.72, n), 900), o = new Float32Array(n); o.set(low.subarray(0, Math.min(n, low.length)));
  const snarl = mul(bp(white(n, r), 750, 0.7), follow(x, 0.03));
  return finish(mix([unit(x), 1], [unit(o), 0.4], [unit(snarl), 0.3]), { rms, steps: [['peak', 190, 2, 0.9], ['peak', 1000, 6, 0.7], ['hs', 5500, -4]], drive: 3.4, comp: 4 });
};
const huge = {
  effort_light: (r, v) => hgEnd(shout(r, { ...HG, d: pick([0.28, 0.25], v), v: pick([[[0, 'U'], [0.4, 'V'], [1, '@']], [[0, 'o'], [1, 'A']]], v), f: [[0, 70], [0.3, pick([104, 94], v)], [1, 66]] }), r),
  effort_heavy: (r, v) => hgEnd(shout(r, { ...HG, growl: 0.65, shout: 9, d: pick([0.4, 0.44], v), v: pick([[[0, 'r'], [0.25, 'A'], [1, 'a']], [[0, 'u'], [0.25, 'O'], [1, 'V']]], v), f: [[0, 64], [0.3, pick([122, 112], v)], [1, 62]] }), r, -15),
  hurt_light: (r, v) => hgEnd(shout(r, { ...HG, d: pick([0.27, 0.3], v), h: 0.03, v: pick([[[0, 'A'], [1, 'u']], [[0, 'o'], [0.5, 'm'], [1, 'm']]], v), f: pick([[[0, 130], [1, 72]], [[0, 110], [0.3, 124], [1, 80]]], v) }), r),
  hurt_heavy: (r, v) => hgEnd(shout(r, { ...HG, growl: 0.6, shout: 9, d: pick([0.5, 0.46], v), h: 0.03, v: pick([[[0, 'a'], [0.4, 'A'], [1, 'u']], [[0, 'O'], [0.3, 'a'], [1, 'O']]], v), f: pick([[[0, 150], [0.2, 162], [1, 64]], [[0, 100], [0.3, 170], [1, 76]]], v), vib: [0.06, 9] }), r, -15),
  // falls like a tree: the thud comes at the end
  ko: (r) => { const x = hgEnd(shout(r, { ...HG, growl: 0.55, shout: 8, d: 1.45, h: 0.02, hEnd: 0.5, v: [[0, 'a'], [0.4, 'O'], [0.75, 'u'], [1, 'm']], f: [[0, 120], [0.12, 168], [0.5, 100], [1, 38]], vib: [0.06, 6], a: REST }), r, -15); return level(mix([x, 1], [thump(0.3, { f0: 110, f1: 44, ta: 0.07, drive: 3 }), 0.4, 1.33]), -15); },
  laugh: (r) => hgEnd(row(r, [['h', 'O', 92, 84, 0.19, 0.06], ['h', 'O', 100, 88, 0.19, 0.06], ['h', 'O', 92, 80, 0.2, 0.07], ['h', 'A', 84, 70, 0.22, 0.07], ['h', 'A', 74, 56, 0.34, 0]], { voice: HG }), r),
  taunt: (r, v) => hgEnd(gib(r, 'rms', pick(['g r uw m p ah w ao r g ah n', 'b ao r m ao hh uw g r aa'], v), pick([[[84, 78, 1.8], [76, 70, 1.1], [104, 92, 1.8], [74, 56, 1.7]], [[92, 82, 1.7], [84, 78, 1.4], [108, 98, 1.6], [90, 54, 2.4]]], v), { tr: 1.12, warp: 0.7, warpU: 0.8, growl: 0.5, rough: 22, shout: 5 }), r),
  super: (r) => hgEnd(mix([unit(shout(r, { ...HG, growl: 0.75, shout: 11, d: 1.35, h: 0.03, v: [[0, 'r'], [0.12, 'O'], [0.35, 'a'], [0.8, 'ae'], [1, 'O']], f: [[0, 58], [0.25, 138], [0.7, 124], [1, 60]], vib: [0.03, 5], a: [[0, 0], [0.1, 0.8], [0.3, 1], [0.75, 0.9], [1, 0]] })), 1], [mul(noiseSweep(1.3, r, 500, 900, { q: 0.8 }), env(sec(1.3), [[0, 0], [0.3, 1], [1.3, 0]])), 0.25]), r, -14),
  talk: (r, v) => hgEnd(gib(r, 'rms', pick(['m ao r g ah b uw n d ah', 'hh ah r ow m b aa l uw g'], v), pick([[[88, 80, 1.6], [74, 72, 1], [94, 86, 1.6], [70, 54, 1.4]], [[78, 80, 1.2], [96, 84, 1.8], [86, 78, 1.4], [80, 54, 1.6]]], v), { tr: 1.12, warp: 0.7, warpU: 0.82, growl: 0.4, rough: 21 }), r, -17),
};

// KAREN: through the nose, up at the end, ready to call somebody ---------------------------------------------------
const KN = { size: 0.84, jitter: 0.008, shimmer: 0.04, breath: 0.06, shout: 7, tilt: -0.4 };
const knEnd = (x, rms = -17) => finish(eq(unit(x), [['hp', 230], ['peak', 480, -7, 1.1], ['peak', 1080, 8, 1.8], ['peak', 2900, 6, 1.1], ['hs', 7500, -4]]), { rms, drive: 1.5, comp: 3.5 });
const karen = {
  effort_light: (r, v) => knEnd(shout(r, { ...KN, d: pick([0.19, 0.17], v), v: pick([[[0, 'ae'], [1, 'E']], [[0, 'i'], [0.3, 'E'], [1, 'ae']]], v), f: pick([[[0, 290], [0.4, 380], [1, 330]], [[0, 330], [1, 420]]], v) })),
  effort_heavy: (r, v) => knEnd(shout(r, { ...KN, shout: 10, d: pick([0.36, 0.33], v), v: pick([[[0, 'j'], [0.2, 'ae'], [1, 'ae']], [[0, 'n'], [0.25, 'ae'], [1, 'E']]], v), f: [[0, 300], [0.3, pick([520, 480], v)], [0.7, 500], [1, 360]], vib: [0.03, 8] })),
  hurt_light: (r, v) => knEnd(shout(r, { ...KN, d: pick([0.26, 0.28], v), h: 0.25, v: pick([[[0, 'a'], [0.4, 'a'], [1, 'ae']], [[0, 'E'], [1, 'u']]], v), f: pick([[[0, 360], [0.4, 560], [1, 470]], [[0, 430], [0.5, 600], [1, 380]]], v) })),
  hurt_heavy: (r, v) => knEnd(shout(r, { ...KN, shout: 10, d: pick([0.5, 0.46], v), h: 0.06, v: pick([[[0, 'ae'], [0.5, 'a'], [1, 'ae']], [[0, 'i'], [0.25, 'ae'], [1, 'a']]], v), f: pick([[[0, 420], [0.2, 720], [0.7, 640], [1, 400]], [[0, 560], [0.3, 800], [1, 430]]], v), vib: [0.05, 9] }), -16),
  ko: (r) => knEnd(shout(r, { ...KN, shout: 9, d: 1.35, h: 0.03, hEnd: 0.5, v: [[0, 'ae'], [0.35, 'ae'], [0.55, 'E'], [0.8, 'i'], [1, 'u']], f: [[0, 420], [0.1, 760], [0.45, 690], [0.75, 480], [0.9, 560], [1, 300]], vib: [0.05, 7], a: REST }), -16),
  // laughs, breathes in through the nose: snort
  laugh: (r) => knEnd(mix([row(r, [['h', 'ae', 520, 480, 0.14, 0.05], ['h', 'ae', 560, 500, 0.12, 0.04], ['h', 'ae', 600, 520, 0.12, 0.04], ['h', 'ae', 560, 480, 0.12, 0.05], ['h', 'E', 480, 420, 0.14, 0]], { voice: KN }), 1], [snort(r, 0.22), 0.7, 0.9])),
  // she wants somebody's superior
  taunt: (r, v) => knEnd(gib(r, 'slt', pick(['eh k s k y ae b ih m iy', 'm ae n ae zh ih r iy n ao'], v), pick([[[360, 420, 1.1], [430, 400, 0.9], [330, 320, 0.7], [420, 660, 1.8]], [[330, 360, 0.8], [480, 430, 1.3], [340, 330, 0.7], [360, 400, 0.8], [430, 680, 1.7]]], v), { warp: 1.04, shout: 5, speed: 1.12 })),
  super: (r) => knEnd(shout(r, { ...KN, shout: 12, d: 1.2, h: 0.02, v: [[0, 'r'], [0.12, 'i'], [0.5, 'ae'], [1, 'ae']], f: [[0, 340], [0.2, 740], [0.5, 880], [0.8, 840], [1, 480]], vib: [0.04, 7], growl: 0.12, a: HOLD }), -15),
  talk: (r, v) => knEnd(gib(r, 'slt', pick(['b ah d ay v ah n k s ah m ae g', 's ow r eh s iy t ih ng k iy'], v), pick([[[320, 340, 0.8], [460, 420, 1.1], [350, 340, 0.8], [330, 330, 0.7], [520, 620, 1.3]], [[400, 360, 1], [480, 440, 0.9], [420, 400, 0.8], [340, 330, 0.7], [440, 640, 1.3]]], v), { warp: 1.03, shout: 3, speed: 1.15 }), -18),
};
// ROBOT: office equipment with feelings ----------------------------------------------------------------------------
const RO = { size: 0.95, jitter: 0, shimmer: 0, breath: 0.02, tilt: -0.8 }, FLAT = [[0, 1], [0.9, 1], [1, 0]], MONO = { jitter: 0, shimmer: 0, warp: 0.95 };
const roEnd = (x, r, rms = -18, rm = 0.5) => {
  const n = x.length, u = unit(x), car = mix([osc(n, 110, 'saw'), 1], [osc(n, 165.2, 'saw'), 0.6], [osc(n, 220.5, 'square'), 0.4], [white(n, r), 0.25]),
    y = mix([ringmod(u, 62, 1), rm * 0.7], [u, 0.4], [vocode(u, car, 16), 0.8], [comb(u, 1 / 208, 0.72, 0.15, 0).slice(0, n), 0.3]); // a fixed chord speaks, his own pitch shines through
  return finish(bitcrush(unit(y), 7, 3), { rms, steps: [['hp', 160], ['peak', 1500, 4, 1], ['lp', 7600]], drive: 1.4 });
};
const beep = (f, d) => { const n = sec(d); return mul(osc(n, f, 'square'), env(n, [[0, 0], [0.004, 1], [d - 0.006, 1], [d, 0]])); };
const jump = (f) => f.flatMap(([u, q], k) => (k ? [[u - 0.01, f[k - 1][1]], [u, q]] : [[u, q]])); // pitch in steps, no glides
const robot = {
  effort_light: (r, v) => { const f = pick([130.8, 155.6], v); return roEnd(mix([unit(shout(r, { ...RO, d: 0.17, v: [[0, 'E'], [0.5, 'i'], [1, 'i']], f: [[0, f], [1, f]], a: FLAT })), 1], [beep(f * 5.04, 0.05), 0.18, 0.02]), r); },
  effort_heavy: (r, v) => roEnd(mix([unit(shout(r, { ...RO, d: 0.32, v: [[0, 'u'], [0.5, 'a'], [1, 'O']], f: jump([[0, 98], [0.33, 147], [0.66, pick([196, 220], v)], [1.02, 196]]), a: FLAT })), 1], [unit(mul(osc(sec(0.3), glide(sec(0.3), 300, 1900), 'saw'), decay(sec(0.3), 0.2))), 0.16]), r, -17),
  hurt_light: (r, v) => roEnd(stutter(shout(r, { ...RO, d: 0.2, v: [[0, 'E'], [1, 'a']], f: [[0, pick([196, 233], v)], [1, pick([147, 175], v)]], a: FLAT }), 0.04, 0.028, 3), r),
  hurt_heavy: (r, v) => { const a = unit(stutter(stutter(shout(r, { ...RO, d: 0.3, v: [[0, 'a'], [0.5, 'i'], [1, 'u']], f: [[0, 220], [0.5, 165], [1, 82]], a: FLAT }), 0.05, 0.022, 4), 0.19, 0.016, 3)); return roEnd(mix([a, 1], [unit(hp(dust(a.length, 260, r), 1500)), 0.22], [beep(pick([311, 277], v), 0.1), 0.2, 0.26]), r, -17, 0.8); },
  // error message, then the fan stops
  ko: (r) => {
    const s = concat(unit(gib(r, 'kal16', 'eh r er eh r er', [[165, 165, 1.2], [131, 131, 1.2], [165, 165, 1.2], [131, 131, 1.6]], MONO)), unit(shout(r, { ...RO, d: 0.7, v: [[0, 'o'], [1, 'u']], f: [[0, 131], [1, 131]], a: [[0, 1], [1, 0.8]] })));
    const a = varispeed(s, (t) => Math.max(0.16, 1 - Math.max(0, t - 0.5) * 0.85), sec(1.5));
    return roEnd(mix([mul(a, env(a.length, [[0, 1], [1.2, 1], [1.5, 0]])), 1], [beep(220, 0.2), 0.2, 1.32]), r, -17, 0.6);
  },
  laugh: (r) => roEnd(mix(...[0, 1, 2, 3, 4, 5].map((k) => { const f = k === 5 ? 98 : 147; return [unit(shout(r, { ...RO, d: 0.13, v: [[0, 'a'], [1, 'a']], f: [[0, f], [1, f]], h: 0.3, a: [[0, 1], [0.8, 1], [1, 0]] })), 1, k * 0.19]; }), [beep(1175, 0.08), 0.16, 1.18], [beep(1568, 0.1), 0.16, 1.27]), r),
  taunt: (r, v) => roEnd(mix([unit(gib(r, 'kal16', pick(['b iy p b uw p ih n f eh r iy er', 'w iy k m iy t y uw n ih t'], v), pick([[[196, 196, 1], [131, 131, 1.2], [165, 165, 0.9], [196, 196, 1.2], [165, 165, 1], [110, 110, 1.3]], [[147, 147, 1.1], [196, 196, 1.3], [110, 110, 1.2], [147, 147, 1.3]]], v), MONO)), 1, 0.12], [beep(pick([988, 784], v), 0.06), 0.18, 0], [beep(pick([1319, 1047], v), 0.06), 0.18, 0.065]), r),
  super: (r) => { const n = sec(1.2), w = osc(n, env(n, [[0, 220], [0.5, 740], [0.55, 420], [1.05, 980], [1.2, 980]]), 'saw'); return roEnd(mix([unit(shout(r, { ...RO, d: 1.2, shout: 8, v: [[0, 'u'], [0.4, 'a'], [0.5, 'i'], [1, 'a']], f: jump([[0, 98], [0.15, 131], [0.3, 165], [0.45, 196], [0.6, 220], [0.75, 262], [1.02, 262]]), a: [[0, 0.6], [0.4, 1], [0.95, 1], [1, 0]] })), 1], [mul(w, env(n, [[0, 0], [0.4, 0.8], [1.1, 1], [1.2, 0]])), 0.2]), r, -16, 0.6); },
  talk: (r, v) => roEnd(gib(r, 'kal16', pick(['p ah k ih t l ao s t eh r er', 'b ae t er iy l ow m ow d'], v), pick([[[131, 131, 1], [131, 131, 1], [165, 165, 1.2], [131, 131, 1], [98, 98, 1.2]], [[147, 147, 1], [147, 147, 1], [123, 123, 1.1], [165, 165, 1.2], [110, 110, 1.4]]], v), MONO), r, -19),
};

// STEVE: fifteen, cheap headset, the voice breaks at every emotion -------------------------------------------------
const SV = { size: 0.93, jitter: 0.012, shimmer: 0.05, breath: 0.12, shout: 4 };
const svEnd = (x, r, rms = -18) => { // the headset clips and hisses
  const y = hardclip(unit(eq(unit(x), [['hp', 330], ['hp', 280], ['peak', 1000, 6, 1.4], ['peak', 2400, 6, 1], ['lp', 3900], ['lp', 4600]])), 0.62);
  return finish(mix([y, 1], [mul(bp(white(y.length, r), 2600, 0.7), follow(x, 0.08)), 0.06]), { rms, comp: 3, bal: { hi: -6 } });
};
const breaks = (a, hi, b) => [[0, a], [0.34, a * 1.06], [0.36, hi], [0.6, hi * 1.04], [0.62, b], [1, b * 0.9]];
const steve = {
  effort_light: (r, v) => svEnd(shout(r, { ...SV, d: pick([0.2, 0.18], v), v: pick([[[0, 'n'], [0.3, 'ae'], [1, 'V']], [[0, 'I'], [1, 'E']]], v), f: pick([[[0, 165], [0.5, 190], [1, 170]], [[0, 180], [0.45, 190], [0.5, 330], [1, 320]]], v) }), r),
  effort_heavy: (r, v) => svEnd(shout(r, { ...SV, shout: 7, d: pick([0.38, 0.35], v), v: pick([[[0, 'j'], [0.2, 'ae'], [1, 'a']], [[0, 'r'], [0.2, 'a'], [1, 'ae']]], v), f: breaks(185, pick([430, 480], v), 200) }), r, -17),
  hurt_light: (r, v) => svEnd(shout(r, { ...SV, d: pick([0.25, 0.23], v), h: 0.04, v: pick([[[0, 'a'], [1, 'u']], [[0, 'o'], [0.5, 'a'], [1, 'u']]], v), f: pick([[[0, 240], [0.3, 250], [0.32, 420], [0.6, 400], [1, 190]], [[0, 190], [0.6, 180], [0.63, 340], [1, 300]]], v) }), r),
  hurt_heavy: (r, v) => svEnd(shout(r, { ...SV, shout: 8, d: pick([0.48, 0.5], v), h: 0.03, v: pick([[[0, 'a'], [0.6, 'ae'], [1, 'a']], [[0, 'n'], [0.2, 'o'], [1, 'u']]], v), f: pick([[[0, 260], [0.2, 280], [0.22, 560], [0.5, 520], [0.52, 260], [0.75, 250], [0.77, 480], [1, 400]], breaks(230, 520, 180)], v) }), r, -17),
  // unfair! - and the controller flies
  ko: (r) => svEnd(mix([unit(gib(r, 'kal16', 'n ow w ey', [[230, 240, 1.4], [250, 120, 3.2]], { warp: 1.12, shout: 4, pitch: (u) => (u < 0.3 ? 220 + 60 * u : u < 0.5 ? 470 : u < 0.62 ? 240 : u < 0.75 ? 430 : 210 - 260 * (u - 0.75)) })), 1], [unit(mix([wood(0.08, r, { f: 340 }), 1], [wood(0.06, r, { f: 520 }), 0.6, 0.05], [wood(0.05, r, { f: 460 }), 0.4, 0.13], [plate(0.2, r, { fLo: 500, fHi: 5000, count: 12, tau: 0.05 }), 0.3, 0.02])), 0.5, 0.78]), r, -17),
  laugh: (r) => svEnd(mix([row(r, [['h', 'E', 210, 200, 0.11, 0.04], ['h', 'E', 215, 205, 0.1, 0.04], ['h', 'E', 400, 380, 0.1, 0.04], ['h', 'E', 205, 190, 0.1, 0.24], ['h', 'E', 210, 190, 0.1, 0.04], ['h', 'a', 420, 200, 0.2, 0]], { voice: SV }), 1], [snort(r, 0.17), 0.6, 0.53]), r),
  taunt: (r, v) => svEnd(gib(r, 'kal16', pick(['g iy g iy r eh k t n uw b z ow r', 'l ow l z ih s k ih l ih sh uw'], v), pick([[[190, 190, 0.9], [200, 200, 0.9], [180, 210, 1.2], [360, 200, 1.4], [185, 130, 1.5]], [[200, 180, 1.2], [185, 185, 0.8], [190, 195, 0.9], [180, 180, 0.8], [380, 170, 1.8]]], v), { warp: 1.13, warpU: 1.05 }), r),
  super: (r) => svEnd(shout(r, { ...SV, shout: 9, d: 1.2, h: 0.02, v: [[0, 'l'], [0.12, 'i'], [0.45, 'i'], [0.55, 'r'], [0.65, 'O'], [1, 'ae']], f: [[0, 190], [0.2, 250], [0.3, 260], [0.31, 520], [0.5, 560], [0.52, 280], [0.75, 300], [0.77, 600], [0.9, 560], [1, 260]], a: HOLD }), r, -16),
  talk: (r, v) => svEnd(gib(r, 'kal16', pick(['s ow l ay k sh ah b ah m g r ih n d er', 'dh ae b w ah z l ae g f ow r sh uh r'], v), pick([[[185, 180, 1.1], [200, 170, 1.2], [170, 170, 0.9], [165, 170, 0.9], [350, 330, 0.9], [170, 140, 1.2]], [[190, 185, 1], [175, 170, 0.9], [380, 200, 1.6], [180, 175, 1], [170, 130, 1.3]]], v), { warp: 1.12, warpU: 1.04 }), r, -19),
};

// GUENTHER: third litre; everything is round, late and followed by a burp --------------------------------------------
const GT = { size: 1.06, tr: 1.16, growl: 0.12, rough: 18, jitter: 0.02, shimmer: 0.1, breath: 0.16, shout: 3, bw: 1.25 };
const gtEnd = (x, r, hic = 0) => { // he speaks out of a barrel, and it is half full; hic: time of a hiccup
  const u = unit(hic ? mix([unit(x), 1], [hick(r), 0.8, hic]) : x), n = u.length, D = n / SR, wine = [];
  for (let t = 0.05 + 0.1 * r(); t < D - 0.04; t += r.range(0.07, 0.2)) { const f = r.range(260, 520); wine.push([glug(r.range(0.035, 0.07), f, f * r.range(1.7, 2.6)), r.range(0.4, 1), t]); }
  const b = mix([chorus(u, { delay: 9, depth: 1.6, rate: 2.1, wet: 0.22 }), 1], [comb(u, 1 / 118, 0.55, 0.35, 0.06), 0.35], [comb(u, 1 / 193, 0.5, 0.4, 0.05), 0.25], ...(wine.length ? [[unit(mix(...wine)), 0.2]] : []));
  return finish(b, { steps: [['peak', 240, 4, 1.4], ['peak', 620, 6, 1.5], ['peak', 1500, -4, 0.9], ['peak', 2700, 3, 1], ['hs', 5000, -5]], drive: 1.5 });
};
const slur = (f, d, k) => (u, t) => f + d * Math.sin(t * 8.5 + k) - 24 * u; // speech melody of a man on a ship
const guenther = {
  effort_light: (r, v) => gtEnd(shout(r, { ...GT, d: pick([0.27, 0.3], v), h: 0.2, v: pick([[[0, 'o'], [0.5, 'O'], [1, 'm']], [[0, 'oe'], [1, 'u']]], v), f: [[0, 105], [0.4, pick([138, 128], v)], [1, 96]] }), r, v ? 0.19 : 0),
  effort_heavy: (r, v) => gtEnd(shout(r, { ...GT, growl: 0.35, shout: 6, d: 0.4, v: pick([[[0, 'u'], [0.3, 'a'], [1, 'O']], [[0, 'j'], [0.2, 'a'], [0.7, 'o'], [1, 'u']]], v), f: [[0, 110], [0.35, pick([182, 168], v)], [1, 100]], vib: [0.04, 6] }), r),
  hurt_light: (r, v) => gtEnd(shout(r, { ...GT, d: pick([0.3, 0.28], v), h: 0.04, v: pick([[[0, 'a'], [0.4, 'u'], [1, 'a']], [[0, 'o'], [0.5, 'i'], [1, 'i']]], v), f: [[0, 190], [0.4, 150], [1, 112]] }), r),
  hurt_heavy: (r, v) => gtEnd(v ? mix([unit(shout(r, { ...GT, shout: 6, d: 0.32, h: 0.03, v: [[0, 'a'], [1, 'O']], f: [[0, 240], [0.3, 220], [1, 120]] })), 1], [burp(r, 0.2, { f: 60 }), 0.55, 0.29]) : shout(r, { ...GT, shout: 6, d: 0.5, h: 0.03, v: [[0, 'a'], [0.4, 'u'], [0.7, 'E'], [1, 'a']], f: [[0, 210], [0.25, 250], [1, 105]], vib: [0.07, 7] }), r),
  ko: (r) => gtEnd(wobble(mix([unit(shout(r, { ...GT, d: 0.85, h: 0.03, hEnd: 0.4, v: [[0, 'o'], [0.2, 'a'], [0.6, 'O'], [1, 'u']], f: [[0, 150], [0.2, 205], [1, 70]], vib: [0.06, 5] })), 1], [burp(r, 0.62, { f: 44 }), 0.8, 0.86]), 0.06, 1.1), r),
  laugh: (r) => gtEnd(wobble(mix([row(r, [['h', 'o', 130, 118, 0.17, 0.05], ['h', 'o', 142, 124, 0.17, 0.05], ['h', 'a', 150, 130, 0.17, 0.06], ['h', 'a', 138, 112, 0.2, 0]], { voice: GT }), 1], [burp(r, 0.24, { f: 62 }), 0.7, 0.97]), 0.05), r),
  taunt: (r, v) => gtEnd(wobble(v ? accent(r, 'de', 'Nagl mi zwoa gschlampft, ha?', { speed: 1.15, warp: 0.95, tr: 1.16, growl: 0.12, shout: 3, pitch: (u, t) => 125 + 34 * Math.sin(t * 9) + (u > 0.8 ? 420 * (u - 0.8) : 0) })
    : mix([unit(accent(r, 'de', 'Obatz di gschwoll!', { speed: 1.1, warp: 0.95, tr: 1.16, growl: 0.12, shout: 3, pitch: slur(138, 30, 1) })), 1], [burp(r, 0.3, { f: 56 }), 0.7, 1.12]), 0.07, 1.6), r),
  // a yodel that takes off without him
  super: (r) => gtEnd(shout(r, { ...GT, growl: 0.03, jitter: 0.008, shimmer: 0.05, breath: 0.06, shout: 8, d: 1.3, h: 0.03, v: [[0, 'j'], [0.1, 'o'], [0.34, 'o'], [0.36, 'u'], [0.5, 'u'], [0.52, 'i'], [0.7, 'i'], [0.72, 'a'], [1, 'a']], f: [[0, 150], [0.1, 165], [0.34, 165], [0.36, 330], [0.5, 330], [0.52, 440], [0.7, 440], [0.72, 220], [0.85, 230], [1, 110]], vib: [0.03, 6], a: HOLD }), r),
  talk: (r, v) => gtEnd(wobble(accent(r, 'de', pick(['Wos bruzzelt im Schnoiz.', 'Dei Nagl gschpuslt.'], v), { speed: 1.12, shout: 2, warp: 0.95, tr: 1.16, growl: 0.1, breath: 0.12, pitch: slur(128, 26, v) }), 0.07, 1.4), r),
};

// BUNNY: seven espressos, hamster lungs ----------------------------------------------------------------------------
const BN = { size: 0.76, tr: 0.72, growl: 0.16, rough: 60, jitter: 0.015, shimmer: 0.06, breath: 0.25, shout: 3 };
const bnEnd = (x) => { // hollow chocolate in last year's foil: short shell resonance, crinkling that follows the voice
  const u = unit(x), n = u.length, foil = mul(grains(n / SR, rng('foil' + n), { rate0: 240, rate1: 240, tauRate: 9, fLo: 3600, fHi: 9500, pow: 3, noisy: 0.6 }).slice(0, n), follow(u, 0.06));
  return finish(mix([u, 1], [comb(u, 1 / 415, 0.68, 0.2, 0).slice(0, n), 0.5], [unit(foil), 0.3]), { steps: [['hp', 220], ['peak', 830, 6, 1.6], ['peak', 2300, -3, 1], ['hs', 6500, 2]], comp: 3, bal: { hi: -8 } });
};
const bunny = {
  effort_light: (r, v) => bnEnd(mix([sniff(r, 0.045), 0.25], [unit(shout(r, { ...BN, d: 0.13, v: pick([[[0, 'i'], [1, 'a']], [[0, 'a'], [1, 'i']]], v), f: [[0, 470], [0.5, pick([640, 590], v)], [1, 520]] })), 1, 0.045])),
  effort_heavy: (r, v) => bnEnd(row(r, [['', 'a', 420, 470, 0.075, 0.012], ['', 'i', 520, 560, 0.075, 0.012], ['', pick(['a', 'O'], v), 700, 500, 0.17, 0]], { voice: { ...BN, shout: 7 } })),
  hurt_light: (r, v) => bnEnd(shout(r, { ...BN, d: pick([0.2, 0.22], v), h: 0.02, v: pick([[[0, 'i'], [1, 'I']], [[0, 'E'], [1, 'i']]], v), f: [[0, 820], [0.3, pick([1020, 940], v)], [1, 560]], vib: [0.1, 24] })),
  hurt_heavy: (r, v) => bnEnd(shout(r, { ...BN, d: pick([0.42, 0.45], v), shout: 6, h: 0.02, v: [[0, 'a'], [0.4, 'i'], [1, 'a']], f: pick([[[0, 760], [0.3, 1150], [0.6, 850], [1, 500]], [[0, 1100], [0.5, 700], [0.7, 1000], [1, 560]]], v), vib: [0.12, 21] })),
  ko: (r) => bnEnd(mix([unit(shout(r, { ...BN, d: 0.95, h: 0.01, v: [[0, 'i'], [0.6, 'i'], [1, 'u']], f: [[0, 760], [0.12, 1250], [1, 330]], vib: [0.1, 16], a: REST })), 1], [sniff(r, 0.08), 0.22, 1.02], [sniff(r, 0.08), 0.25, 1.14], [unit(shout(r, { ...BN, d: 0.1, v: [[0, 'i'], [1, 'i']], f: [[0, 700], [1, 900]] })), 0.45, 1.24])),
  laugh: (r) => bnEnd(mix([row(r, Array.from({ length: 11 }, (_, k) => ['h', k % 2 ? 'i' : 'E', 600 + 34 * k - (k > 7 ? 110 * (k - 7) : 0), 560 + 30 * k, 0.052, 0.018]), { voice: BN }), 1], [sniff(r, 0.1), 0.35, 0.8], [sniff(r, 0.07), 0.3, 0.93])),
  taunt: (r, v) => bnEnd(mix([unit(gib(r, 'slt', pick(['b ih k ah b ih k ah b uw n iy z iy p iy', 'k ae r ah k ae r ah t s ih p z ih p'], v), [[460, 480, 0.8], [520, 500, 0.8], [480, 500, 0.8], [540, 520, 0.8], [620, 640, 0.9], [560, 620, 0.8], [700, 760, 1], [820, 640, 1.2]], { tr: 0.72, growl: 0.14, rough: 60, warp: 1.07, speed: 1.5, breath: 0.15 })), 1], [sniff(r, 0.06), 0.3, 1.0], [sniff(r, 0.06), 0.3, 1.09])),
  super: (r) => bnEnd(mix([row(r, Array.from({ length: 5 }, (_, k) => ['', k % 2 ? 'i' : 'a', 400 + 70 * k, 450 + 70 * k, 0.06, 0.008]), { voice: BN }), 0.9], [unit(shout(r, { ...BN, shout: 9, d: 0.75, h: 0.02, v: [[0, 'i'], [0.4, 'a'], [1, 'a']], f: [[0, 800], [0.4, 1100], [0.8, 1000], [1, 620]], vib: [0.09, 15] })), 1, 0.34])),
  talk: (r, v) => bnEnd(mix([unit(gib(r, 'slt', pick(['d ih d ah s iy dh ah eh g z ih t ah k ah', 'f ih b ih t iy s p r ih ng ah l ih ng'], v), [[520, 540, 0.8], [480, 500, 0.8], [640, 600, 0.9], [500, 520, 0.8], [600, 560, 0.9], [540, 520, 0.8], [620, 480, 1.1]], { tr: 0.72, growl: 0.14, rough: 60, warp: 1.07, speed: 1.5, breath: 0.2 })), 1], [sniff(r, 0.06), 0.3, 0.92])),
};

// SANTA: the jolliest threat of the year ---------------------------------------------------------------------------
const SA = { size: 1.28, tr: 0.84, growl: 0.14, rough: 20, jitter: 0.012, shimmer: 0.07, breath: 0.08, shout: 4 };
const saEnd = (x, r, rms = -16, w = 0.1) => level(reverb(finish(x, { rms: -14, steps: [['peak', 150, 2, 1], ['peak', 650, 3, 1], ['peak', 2600, 4, 1], ['hs', 6500, -3]], drive: 1.5, comp: 3.5 }), { size: 0.55, wet: w * 1.5, scale: 1, tail: 0.25, damp: 0.5, hpHz: 200 }), rms);
const HO = [480, 800, 2350], ho = (f1, f2, len, gap, lev = 1) => ['h', [HO, 'o'], f1, f2, len, gap, lev];
const santa = {
  effort_light: (r, v) => saEnd(row(r, [ho(pick([128, 142], v), pick([104, 112], v), 0.24, 0)], { voice: SA }), r),
  effort_heavy: (r, v) => saEnd(shout(r, { ...SA, growl: 0.4, shout: 8, d: pick([0.4, 0.38], v), v: pick([[[0, 'r'], [0.25, 'a'], [1, 'O']], [[0, 'o'], [0.3, 'a'], [1, 'a']]], v), f: [[0, 100], [0.35, pick([172, 158], v)], [1, 92]] }), r, -15),
  hurt_light: (r, v) => saEnd(shout(r, { ...SA, d: pick([0.28, 0.26], v), h: 0.04, v: pick([[[0, 'O'], [1, 'u']], [[0, 'a'], [1, 'm']]], v), f: [[0, pick([185, 170], v)], [1, 100]] }), r),
  // even the pain starts with a ho
  hurt_heavy: (r, v) => saEnd(v ? row(r, [ho(240, 200, 0.14, 0.03), ['', ['a', 'u'], 250, 110, 0.32, 0]], { voice: { ...SA, shout: 8, growl: 0.3 } }) : shout(r, { ...SA, growl: 0.35, shout: 8, d: 0.48, h: 0.03, v: [[0, 'a'], [0.5, 'O'], [1, 'u']], f: [[0, 210], [0.2, 245], [1, 90]], vib: [0.06, 8] }), r, -15),
  ko: (r) => saEnd(row(r, [ho(150, 140, 0.24, 0.06), ho(132, 118, 0.28, 0.09, 0.9), ['h', ['o', 'u'], 112, 46, 0.75, 0, 0.9]], { voice: { ...SA, growl: 0.25, vib: [0.03, 5] } }), r, -15, 0.2),
  laugh: (r) => saEnd(row(r, [ho(118, 104, 0.26, 0.08), ho(126, 108, 0.26, 0.08), ho(140, 118, 0.27, 0.09), ['h', ['o', 'O'], 108, 62, 0.46, 0]], { voice: { ...SA, growl: 0.28 } }), r, -15, 0.2),
  taunt: (r, v) => saEnd(mix([row(r, [ho(126, 108, 0.2, 0.05), ho(134, 112, 0.2, 0.05)], { voice: SA }), 0.9], [unit(gib(r, 'rms', pick(['n ao r t ih b ih ng', 'k ow l b ao r g uw'], v), pick([[[170, 150, 2], [112, 108, 1.2], [96, 70, 2]], [[130, 150, 1.8], [120, 112, 1.4], [108, 66, 2.6]]], v), { tr: 0.84, warp: 0.82, warpU: 0.92, growl: 0.2, shout: 4 })), 1, 0.5]), r, -16),
  super: (r) => saEnd(row(r, [ho(140, 130, 0.17, 0.03), ho(165, 150, 0.17, 0.03), ['h', ['o', 'a'], 180, 205, 0.4, 0], ['', ['a', 'O'], 208, 96, 0.5, 0]], { voice: { ...SA, growl: 0.55, shout: 10 } }), r, -14, 0.2),
  talk: (r, v) => saEnd(gib(r, 'rms', pick(['hh ae m y uw g ih m b ae g', 'm eh r iy l ih t ah l k r ah n ch'], v), pick([[[130, 120, 1.3], [140, 130, 1.3], [112, 110, 1], [150, 78, 2.2]], [[150, 140, 1.5], [125, 120, 1.1], [116, 116, 1], [108, 106, 1], [140, 76, 1.8]]], v), { tr: 0.84, warp: 0.82, warpU: 0.92, growl: 0.14 }), r, -18),
};

// SUN: a star with a temper; the voice only shapes the fire ----------------------------------------------------------
const SU = { size: 1.25, growl: 0.35, jitter: 0.02, shimmer: 0.1, breath: 0.25, shout: 7 };
const suEnd = (x, r, rms = -15) => {
  const n = x.length + sec(0.12), v = new Float32Array(n); v.set(unit(x)); const D = n / SR, e = follow(v, 0.05);
  const car = mix([unit(fire(D, r, { body: 1600, hiss: 1.2, crackle: 0.4, flutter: 30 })).slice(0, n), 1], [white(n, r), 0.5], [osc(n, wander(n, 7, r).map((q) => 55 * (1 + 0.02 * q)), 'saw'), 0.55], [osc(n, wander(n, 9, r).map((q) => 82.5 * (1 + 0.02 * q)), 'saw'), 0.35]);
  const fl = mul(unit(fire(D, r, { body: 520, crackle: 1.4, flutter: 14 })).slice(0, n), e.map((q) => 0.15 + 0.85 * q));
  return finish(mix([vocode(v, car), 1], [v, 0.28], [fl, 0.65]), { rms, steps: [['peak', 240, 2, 1], ['peak', 1500, 3, 0.8], ['hs', 7500, -4]], drive: 2.6, comp: 4 });
};
const sun = {
  effort_light: (r, v) => suEnd(shout(r, { ...SU, d: pick([0.27, 0.3], v), v: pick([[[0, 'u'], [0.4, 'a'], [1, 'O']], [[0, 'o'], [1, 'a']]], v), f: [[0, 95], [0.4, pick([140, 128], v)], [1, 90]] }), r, -16),
  effort_heavy: (r, v) => suEnd(shout(r, { ...SU, d: 0.4, v: pick([[[0, 'r'], [0.25, 'a'], [1, 'a']], [[0, 'u'], [0.3, 'a'], [1, 'E']]], v), f: [[0, 90], [0.35, pick([170, 155], v)], [1, 88]] }), r),
  hurt_light: (r, v) => suEnd(shout(r, { ...SU, d: pick([0.3, 0.27], v), h: 0.04, v: pick([[[0, 'a'], [1, 'E']], [[0, 'E'], [1, 'u']]], v), f: [[0, 190], [1, 115]] }), r, -16),
  hurt_heavy: (r, v) => suEnd(shout(r, { ...SU, d: pick([0.48, 0.5], v), h: 0.03, v: pick([[[0, 'a'], [0.5, 'ae'], [1, 'u']], [[0, 'i'], [0.3, 'a'], [1, 'a']]], v), f: [[0, 180], [0.25, 230], [1, 96]], vib: [0.06, 8] }), r),
  ko: (r) => level(mix([suEnd(shout(r, { ...SU, d: 1.3, h: 0.02, hEnd: 0.8, v: [[0, 'a'], [0.4, 'O'], [0.8, 'u'], [1, 'u']], f: [[0, 190], [0.15, 225], [1, 48]], vib: [0.05, 6], a: REST }), r), 1], [steam(0.5, r, { f0: 5200, f1: 1800, shape: [[0, 0], [0.12, 1], [0.5, 0]] }), 0.16, 1.05]), -15),
  laugh: (r) => suEnd(row(r, [['h', 'a', 132, 118, 0.2, 0.05], ['h', 'a', 145, 124, 0.2, 0.05], ['h', 'a', 155, 130, 0.21, 0.06], ['h', 'a', 130, 100, 0.22, 0.06], ['h', 'O', 108, 66, 0.4, 0]], { voice: SU }), r),
  taunt: (r, v) => suEnd(gib(r, 'rms', pick(['b ah r n z ah l ao r ah', 's ih z ah l m ao r t ah'], v), pick([[[120, 150, 1.8], [130, 120, 1.2], [170, 150, 1.8], [110, 72, 2]], [[150, 130, 1.5], [120, 118, 1.2], [160, 140, 1.9], [105, 72, 2]]], v), { warp: 0.85, warpU: 0.95, growl: 0.3, shout: 5 }), r),
  super: (r) => suEnd(shout(r, { ...SU, growl: 0.5, shout: 10, d: 1.3, h: 0.02, v: [[0, 'u'], [0.2, 'O'], [0.4, 'a'], [1, 'a']], f: [[0, 80], [0.3, 190], [0.75, 235], [1, 110]], a: [[0, 0], [0.15, 0.7], [0.5, 1], [0.85, 0.95], [1, 0]] }), r, -14),
  talk: (r, v) => suEnd(gib(r, 'rms', pick(['hh ao t ah s ow l aa r', 'f l ey r iy ah b ao r n'], v), pick([[[130, 124, 1.5], [112, 110, 1.1], [150, 135, 1.7], [112, 74, 2]], [[150, 138, 1.6], [128, 124, 1.2], [112, 110, 1], [118, 72, 2]]], v), { warp: 0.85, warpU: 0.95, growl: 0.25, shout: 4 }), r, -17),
};

// RUPRECHT: the colleague nobody mentions; cellar voice, somebody whispers along, chains -------------------------------
const RU = { size: 1.6, tr: 0.9, growl: 0.4, rough: 16, jitter: 0.02, shimmer: 0.1, breath: 0.16, shout: 5 };
const ruEnd = (x, r, rms = -16, ch = 0.16, at = 0) => {
  const y = finish(x, { rms: -14, steps: [['peak', 110, 3, 0.9], ['peak', 900, 3, 0.8], ['peak', 2300, 5, 0.9], ['hs', 6000, -2]], drive: 2.1, comp: 4 });
  const w = vocode(y, white(y.length, r), 24); // he whispers along with himself
  const z = ch ? mix([unit(y), 0.8], [hp(w, 500), 0.75], [chain(r, x.length / SR, { links: 3 + Math.round(x.length / SR * 7) }), ch * 1.2, at]) : y;
  return level(reverb(z, { size: 0.7, wet: 0.24, scale: 1.2, tail: x.length > 0.6 * SR ? 0.35 : 0.2, damp: 0.6, hpHz: 150 }), rms);
};
const ruSay = (r, ph, mel, o) => mix([unit(gib(r, 'rms', ph, mel, { tr: 0.9, warp: 0.68, warpU: 0.86, growl: 0.32, rough: 15, shout: 5, ...o })), 1], [unit(gib(r, 'rms', ph, mel, { warp: 0.9, warpU: 0.95, whisper: 1 })), 0.3, 0.03]);
const ruprecht = {
  effort_light: (r, v) => ruEnd(shout(r, { ...RU, d: pick([0.3, 0.27], v), v: pick([[[0, 'u'], [0.5, 'O'], [1, 'u']], [[0, 'U'], [1, 'A']]], v), f: [[0, 58], [0.4, pick([80, 72], v)], [1, 52]] }), r),
  effort_heavy: (r, v) => ruEnd(shout(r, { ...RU, growl: 0.6, shout: 9, d: pick([0.4, 0.42], v), v: pick([[[0, 'r'], [0.3, 'A'], [1, 'O']], [[0, 'o'], [0.3, 'a'], [1, 'u']]], v), f: [[0, 52], [0.35, pick([92, 84], v)], [1, 48]] }), r, -15, 0.2),
  hurt_light: (r, v) => ruEnd(shout(r, { ...RU, d: pick([0.3, 0.32], v), h: 0.04, v: pick([[[0, 'O'], [1, 'm']], [[0, 'A'], [1, 'u']]], v), f: [[0, 98], [1, 56]] }), r, -16, 0.22),
  hurt_heavy: (r, v) => ruEnd(shout(r, { ...RU, growl: 0.55, shout: 9, d: pick([0.5, 0.48], v), h: 0.03, v: pick([[[0, 'a'], [0.5, 'O'], [1, 'u']], [[0, 'o'], [0.3, 'a'], [1, 'O']]], v), f: [[0, 100], [0.25, 120], [1, 50]], vib: [0.05, 7] }), r, -15, 0.28),
  ko: (r) => ruEnd(shout(r, { ...RU, growl: 0.5, shout: 7, d: 1.4, h: 0.02, hEnd: 0.5, v: [[0, 'a'], [0.35, 'O'], [0.8, 'u'], [1, 'm']], f: [[0, 96], [0.12, 118], [1, 30]], vib: [0.04, 5], a: REST }), r, -15, 0.42, 0.75),
  laugh: (r) => ruEnd(row(r, [['h', 'U', 70, 60, 0.24, 0.1], ['h', 'U', 74, 62, 0.24, 0.1], ['h', 'O', 68, 54, 0.26, 0.11], ['h', 'O', 60, 40, 0.44, 0]], { voice: RU }), r, -15, 0.12, 0.3),
  taunt: (r, v) => ruEnd(ruSay(r, pick(['r uw t ah n b l ao t', 'k ao m ih n z ah s ae k'], v), pick([[[74, 68, 2.4], [60, 58, 1.2], [84, 44, 3]], [[78, 70, 2], [60, 58, 1.1], [58, 56, 1.1], [80, 42, 2.8]]], v)), r, -16, 0.14, 0.2),
  super: (r) => ruEnd(shout(r, { ...RU, growl: 0.65, shout: 11, d: 1.4, h: 0.02, v: [[0, 'r'], [0.15, 'O'], [0.4, 'a'], [0.85, 'A'], [1, 'u']], f: [[0, 44], [0.3, 98], [0.75, 88], [1, 40]], a: [[0, 0], [0.1, 0.8], [0.4, 1], [0.8, 0.9], [1, 0]] }), r, -14, 0.3, 0.05),
  talk: (r, v) => ruEnd(ruSay(r, pick(['d uw g r ao l ah ch t', 'b uh k n ao ch m ae l'], v), pick([[[72, 66, 2], [80, 70, 2], [58, 42, 1.8]], [[66, 62, 1.7], [82, 72, 2], [64, 42, 2.2]]], v), { growl: 0.26, shout: 3 }), r, -17, 0.1, 0.25),
};

/** What they carry rattles along in every line: cap bell, salt and the click of the headset. */
const PROPS = {
  tiny: (x, r) => { const D = x.length / SR, b = () => sleigh(0.3, r, { f: 6300, count: 2, tau: 0.07, second: 0.5, spread: 0.03 }); return mix([unit(x), 1], [b(), 0.13, 0.25 * D], ...(D > 0.6 ? [[b(), 0.1, 0.6 * D], [b(), 0.13, 0.9 * D]] : [])); },
  steve: (x, r) => {
    const D = x.length / SR, click = (d) => unit(mul(bp(white(sec(d), r), 1900, 0.8), env(sec(d), [[0, 0], [0.002, 1], [d - 0.004, 0.8], [d, 0]])));
    const salt = unit(mul(bp(dust(sec(0.15), 4200, r), 6800, 0.8), env(sec(0.15), [[0, 0], [0.03, 1], [0.06, 0.1], [0.09, 0.8], [0.15, 0]])));
    return mix([unit(x), 1], [click(0.022), 0.2], [salt, 0.2, Math.min(0.06, 0.2 * D)], ...(D > 0.6 ? [[salt, 0.16, 0.7 * D]] : []), [click(0.05), 0.2, D + 0.012]);
  },
};
const SETS = { snowman, tiny, huge, karen, robot, steve, guenther, bunny, santa, sun, ruprecht };
const ONE = new Set(['ko', 'laugh', 'super']); // one take is enough, the rest has two
// K-weighted loudness, the same for all characters
const LOUD = { effort_light: -19, effort_heavy: -17.5, hurt_light: -18, hurt_heavy: -17, ko: -16.5, laugh: -18, taunt: -18, super: -16, talk: -19 };
export const sounds = {};
for (const [set, lines] of Object.entries(SETS)) for (const [ln, make] of Object.entries(lines)) sounds[`${set}/${ln}`] = { n: ONE.has(ln) ? 1 : 2, gain: 1, pitch: ln === 'talk' || ln === 'taunt' ? 0.04 : 0.06, make: (r, v) => { const x = make(r, v); return levelK(PROPS[set] ? PROPS[set](x, r) : x, LOUD[ln]); } };
