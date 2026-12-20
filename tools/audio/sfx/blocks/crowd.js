// The colleagues: a small, rowdy audience. Every person is a voice of its own with a place in the room.
import { SR, sec, mix, mul, gain, env, decay, glide, compress, concat, peak, osc, white, hp, bp, lp, eq, svf, reverb, limit, dcBlock, mapStereo } from '../lib/dsp.js';
import { lumps, clap } from '../lib/kit.js';
import { unit, maxRms, coin } from '../lib/kit2.js';
import { shout, row, accent, gib, snort, burp, clear } from '../lib/throat.js';
import { vocal } from '../lib/voice.js';

export const kind = 'sfx';

/** Places mono sounds in stereo (level and arrival time), then puts the room around them. */
function hall(items, { wet = 0.16, size = 0.45, tail = 0.5, loop = 0, rms = -16, dull = 7000 } = {}) {
  let n = loop ? sec(loop) : 0; for (const [x, , t = 0] of items) if (!loop) n = Math.max(n, x.length + sec(t) + 40);
  const l = new Float32Array(n), q = new Float32Array(n);
  for (const [x, g, t = 0, p = 0] of items) {
    const a = (p + 1) * Math.PI / 4, gl = g * Math.cos(a), gr = g * Math.sin(a), s = sec(t), dl = p > 0 ? Math.round(p * 20) : 0, dr = p < 0 ? Math.round(-p * 20) : 0;
    for (let i = 0; i < x.length; i++) { const u = s + i + dl, w = s + i + dr; if (loop) { l[u % n] += x[i] * gl; q[w % n] += x[i] * gr; } else { if (u < n) l[u] += x[i] * gl; if (w < n) q[w] += x[i] * gr; } }
  }
  // room: for loops the reverb runs over two rounds and the second one is kept, so the tail wraps around
  const mono = new Float32Array(n); for (let i = 0; i < n; i++) mono[i] = (l[i] + q[i]) / 2;
  const src = loop ? mix([mono, 1], [mono, 1, loop]) : mono, rv = reverb(hp(src, 180), { stereo: true, size, wet, dry: 0, scale: 1.1, damp: 0.5, tail: loop ? 0 : tail, lpHz: 4800 });
  const off = loop ? n : 0, m = loop ? n : rv.l.length, out = { l: new Float32Array(m), r: new Float32Array(m) };
  for (let i = 0; i < m; i++) { out.l[i] = (l[i] ?? 0) + rv.l[i + off]; out.r[i] = (q[i] ?? 0) + rv.r[i + off]; }
  const tone = (c) => eq(c, [['hp', 110], ['peak', 320, -3, 1], ['peak', 2400, 2, 0.8], ['hs', dull, -5]]);
  // filters and compressor of the loop run over two rounds as well
  if (loop) { const k = 1 / Math.max(peak(out.l), peak(out.r)); return mapStereo(out, (c) => compress(tone(gain(concat(c, c), k)), { thresh: -30, ratio: 2.6, att: 0.01, rel: 0.2 }).slice(n, 2 * n)); }
  const y = mapStereo(out, tone);
  const mm = new Float32Array(m); for (let i = 0; i < m; i++) mm[i] = (y.l[i] + y.r[i]) / 2;
  const g = Math.pow(10, (rms - maxRms(mm, 0.3)) / 20);
  return mapStereo(y, (c) => limit(gain(dcBlock(c, 40), g), -1.8, 60));
}
/** a person: size of the head and usual pitch belong together */
const someone = (r) => { const w = r() < 0.4; return { size: w ? r.range(0.78, 0.9) : r.range(0.94, 1.18), f: w ? r.range(200, 290) : r.range(105, 165), pan: r.range(-0.9, 0.9), g: r.range(0.45, 1) }; };
const ALIVE = { jitter: 0.018, shimmer: 0.09, breath: 0.15 };
const whistle = (r, d = 0.7) => { const n = sec(d), f = env(n, [[0, 1500], [d * 0.25, 2500, 0.7], [d * 0.5, 1900], [d * 0.8, 2900], [d, 2300]]); return unit(mul(mix([osc(n, f), 1], [svf(white(n, r), f, 12, 'bp'), 0.9]), env(n, [[0, 0], [0.03, 1], [d * 0.85, 0.8], [d, 0]]))); };

function cheer(r, v) {
  const it = [];
  for (let k = 0; k < 17; k++) {
    const p = someone(r), d = r.range(0.9, 1.7), hi = r.range(1.7, 2.5), kind = r.pick(['yeah', 'yeah', 'woo', 'hey']);
    const V = kind === 'yeah' ? [[0, 'j'], [0.12, 'ae'], [0.6, 'ae'], [1, 'a']] : kind === 'woo' ? [[0, 'w'], [0.15, 'u'], [1, 'u']] : [[0, 'E'], [0.3, 'e'], [1, 'i']];
    it.push([unit(shout(r, { ...ALIVE, size: p.size, shout: 7, growl: r() < 0.3 ? 0.35 : 0.08, d, h: kind === 'hey' ? 0.15 : 0.04, v: V, f: [[0, p.f * 1.2], [0.2, p.f * hi], [0.65, p.f * hi * r.range(0.85, 1.05)], [1, p.f * 1.1]], vib: [0.02, r.range(4, 8)], a: [[0, 0], [0.08, 0.9], [0.6, 0.9], [1, 0, 1.2]] })), p.g * 0.5, r.range(0, 0.28) + (k > 13 ? 0.5 : 0), p.pan]);
  }
  for (let k = 0; k < 44; k++) it.push([clap(r, { f: r.range(900, 1900), tau: r.range(0.008, 0.016) }), r.range(0.2, 0.6), 0.2 + Math.pow(r(), 0.8) * 1.7, r.range(-1, 1)]);
  it.push([whistle(r, v ? 0.6 : 0.8), 0.2, v ? 0.5 : 0.32, -0.6], [whistle(r, 0.5), 0.15, 1.15, 0.7]);
  return hall(it, { rms: -19 });
}

function gasp(r) {
  const it = [];
  for (let k = 0; k < 15; k++) {
    const p = someone(r), d = r.range(0.3, 0.46), t = r.range(0, 0.07);
    it.push([unit(vocal({ dur: d, path: [[0, 'O'], [d * 0.5, 'a'], [d, '@']], f0: [[0, p.f], [d, p.f * 1.5]], amp: [[0, 0], [d * 0.75, 1, 1.6], [d, 0]], noise: [[0, 1], [d, 1]], size: p.size * 0.95 }, r)), p.g * 0.7, t, p.pan]);
    if (k % 3 === 0) it.push([unit(shout(r, { ...ALIVE, size: p.size, d: r.range(0.22, 0.4), h: 0.2, v: [[0, 'o'], [1, 'u']], f: [[0, p.f * 1.5], [0.3, p.f * 1.9], [1, p.f * 1.2]] })), p.g * 0.5, t + d + r.range(0, 0.08), p.pan]);
  }
  return hall(it, { rms: -21 });
}

function boo(r) {
  const it = [];
  for (let k = 0; k < 16; k++) {
    const p = someone(r), d = r.range(1.1, 1.8), f = p.f * r.range(1.05, 1.35);
    it.push([unit(shout(r, { ...ALIVE, size: p.size * 1.04, shout: 6, growl: r() < 0.4 ? 0.35 : 0.1, d, h: 0.01, v: [[0, 'm'], [0.04, 'u'], [0.5, 'u'], [1, 'U']], f: [[0, f * 0.95], [0.25, f * 1.08], [1, f * 0.72]], a: [[0, 0], [0.1, 0.9], [0.6, 1], [1, 0]] })), p.g * 0.55, r.range(0, 0.3), p.pan]);
  }
  it.push([unit(mul(bp(white(sec(0.5), r), 900, 1), mul(osc(sec(0.5), glide(sec(0.5), 70, 45), 'pulse', 0, 0.4).map((q) => (q > 0 ? 1 : 0.05)), env(sec(0.5), [[0, 0], [0.03, 1], [0.5, 0]])))), 0.3, 0.9, 0.45]); // somebody blows a raspberry
  return hall(it, { rms: -18 });
}

function laugh(r) {
  const it = [];
  for (let k = 0; k < 12; k++) {
    const p = someone(r), n = r.int(5, 10), rate = r.range(0.085, 0.15), V = r.pick(['a', 'a', 'E', 'O', 'ae', 'i']), f = p.f * r.range(1.3, 1.9);
    it.push([unit(row(r, Array.from({ length: n }, (_, j) => ['h', V, f * (1.1 - 0.045 * j) * r.range(0.96, 1.04), f * (1 - 0.045 * j), rate, rate * 0.35, 1 - 0.06 * j]), { voice: { ...ALIVE, size: p.size, shout: 4, growl: r() < 0.25 ? 0.3 : 0 } })), p.g * 0.5, r.range(0, 0.35), p.pan]);
  }
  it.push([snort(r, 0.22), 0.28, 1.05, -0.5], [unit(row(r, [['h', 'a', 150, 120, 0.2, 0]], { voice: { ...ALIVE, size: 1.1 } })), 0.45, 1.75, 0.6]); // the one who gets it last
  return hall(it, { rms: -19 });
}

/** Ten seconds of office party: rhubarb, rhubarb, glasses, one burp. */
function murmur(r) {
  const L = 9, it = [], TXT = ['Rabarba rabarba wunzel brumm, rabarba.', 'Gnatz bolum trafel, ha? Brusel wann.', 'Molle dunk, molle dunk, schwabbel.', 'Hm hm. Tarwel nuck i dabel so.', 'Rabarba zuppel mank, ja ja rabarba.'];
  for (let k = 0; k < 17; k++) {
    const p = someone(r), f = p.f, w = r.range(5, 8), q = r.range(0, 6), far = r.range(0.25, 0.8);
    const x = k % 3 === 2
      ? gib(r, r.pick(['rms', 'awb', 'kal16']), r.pick(['b r ah m ao l g uh t ah n ih l ow w er b ah l', 'm ah t ao n ih g r ah b uw l ah d eh n', 'd ah k ao l m ih n t ah r ae b ow g ah n']), [[f, f * 1.1, 1.1], [f * 1.25, f, 1], [f * 0.95, f * 0.9, 1.1]], { warp: 1 / p.size, breath: 0.15 })
      : accent(r, 'de', r.pick(TXT), { speed: r.range(0.95, 1.2), warp: 1 / p.size, breath: 0.12, pitch: (u, t) => f * (1 + 0.16 * Math.sin(t * w + q) + 0.08 * Math.sin(t * 2.3 * w)) });
    it.push([lp(unit(clear(x, { lo: -4 })), 1800 + 5200 * far), 0.24 * p.g * (0.4 + far), r.range(0, L), p.pan]);
  }
  for (const [t, p] of [[1.3, -0.5], [5.9, 0.7]]) it.push([unit(row(r, Array.from({ length: 6 }, (_, j) => ['h', 'a', 210 - 12 * j, 190 - 12 * j, 0.11, 0.05, 1 - 0.08 * j]), { voice: { ...ALIVE, size: 1 } })), 0.17, t, p]);
  it.push([unit(shout(r, { ...ALIVE, size: 1.1, d: 0.7, h: 0.1, v: [[0, 'E'], [0.3, 'e'], [1, 'i']], f: [[0, 170], [0.3, 290], [1, 180]] })), 0.15, 3.6, 0.35], [burp(r, 0.35, { f: 55 }), 0.1, 7.4, -0.7], [whistle(r, 0.5), 0.035, 4.6, 0.8]);
  for (let k = 0; k < 7; k++) it.push([coin(0.3, r.range(2300, 3600), { tau: 0.06, bright: 0.5 }), r.range(0.03, 0.07), r.range(0, L), r.range(-0.9, 0.9)]);
  // breath of the room, crossfaded with itself
  const n = sec(L), bed = mul(bp(white(n + sec(0.5), r), 480, 0.5), lumps(n + sec(0.5), r, 5, 0.5).map((q) => 0.5 + 0.5 * q)), b2 = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = Math.min(1, i / sec(0.5)); b2[i] = bed[i] * Math.sqrt(u) + (i < sec(0.5) ? bed[n + i] * Math.sqrt(1 - u) : 0); }
  it.push([unit(b2), 0.07, 0, 0]);
  return hall(it, { loop: L, wet: 0.2, size: 0.5, dull: 5500 });
}
void decay;

export const sounds = {
  crowd_cheer: { n: 2, gain: 0.9, pitch: 0.04, make: cheer },
  crowd_gasp: { n: 1, gain: 0.85, pitch: 0.05, make: gasp },
  crowd_boo: { n: 1, gain: 0.85, pitch: 0.04, make: boo },
  crowd_laugh: { n: 1, gain: 0.85, pitch: 0.04, make: laugh },
  crowd_loop: { n: 1, gain: 0.8, pitch: 0, loop: true, peak: -12, make: murmur },
};
