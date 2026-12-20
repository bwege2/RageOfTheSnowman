// The bosses: own stances (the big weapons must not hide their faces), idle and walk loops, intros, win poses, and
// every attack that has a joke of its own. Plain swings are borrowed from the normal weapons, see moveClip().
import type { Clip, Ease, Key } from '../../render/anim.ts';
import { BASES, type Channel, type PartialPose } from '../../render/pose.ts';
import type { Face } from '../contracts.ts';
import { lback, sw } from './arms_r1.clips.ts';
type P = PartialPose;
type Base = keyof typeof BASES;

// ================= stances =================
const ST: Record<string, Record<Base, P>> = {
  steve: { // slouched, keyboard over the shoulder like a baseball bat
    stand: { lean: -3, twist: -30, crouch: 0.15, hturn: 28, hnod: 5, lx: 0.5, ly: 1.04, lz: -0.2, lp: 44, rx: -0.1, ry: 1.12, rz: 0.5, rp: 128, rw: 8 },
    crouch: { lean: 8, twist: -28, hturn: 26, lx: 0.5, ly: 0.7, lp: 36, rx: -0.1, ry: 0.74, rz: 0.52, rp: 124, rw: 8 }, air: { hturn: 24, lp: 60, rx: -0.12, ry: 1.16, rp: 132 },
  },
  guenther: { // mug first, fork somewhere
    stand: { lean: 2, twist: -30, crouch: 0.1, hturn: 32, hnod: 0, lx: 0.5, ly: 1.08, lz: -0.14, lp: 86, rx: -0.08, ry: 1.0, rz: 0.56, rp: 120, rw: 12 },
    crouch: { lean: 10, twist: -28, hturn: 28, lx: 0.48, ly: 0.7, lp: 84, rx: -0.08, ry: 0.64, rz: 0.56, rp: 116, rw: 12 }, air: { hturn: 26, lp: 88, rx: -0.1, ry: 1.1, rp: 126 },
  },
  bunny: {
    stand: { lean: 9, twist: -32, crouch: 0.2, hturn: 26, hnod: -3, lx: 0.46, ly: 1.0, lz: -0.2, lp: 90, rx: -0.06, ry: 1.06, rz: 0.5, rp: 130, rw: 10 },
    crouch: { lean: 16, twist: -28, hturn: 24, lx: 0.46, ly: 0.66, lp: 88, rx: -0.08, ry: 0.66, rz: 0.52, rp: 126, rw: 10 }, air: { hturn: 22, lp: 90, rx: -0.1, ry: 1.16, rp: 134 },
  },
  santa: { // the sack of unread letters over the shoulder, where a sack belongs
    stand: { lean: -4, twist: -26, crouch: 0.05, hturn: 26, hnod: 4, lx: 0.48, ly: 1.06, lz: -0.2, lp: 74, rx: 0.1, ry: 1.28, rz: 0.46, rp: 156, rw: 14 },
    crouch: { lean: 6, twist: -24, hturn: 24, lx: 0.48, ly: 0.7, lp: 70, rx: 0.06, ry: 0.86, rz: 0.48, rp: 152, rw: 14 }, air: { hturn: 22, lp: 78, rx: 0.02, ry: 1.3, rp: 154 },
  },
  sun: { // floats, chest out
    stand: { y: 0.07, lean: -6, twist: -30, crouch: 0, hturn: 28, hnod: 2, lx: 0.46, ly: 1.1, lz: -0.24, lp: 70, rx: -0.32, ry: 1.04, rz: 0.52, rp: 112, rw: 10 },
    crouch: { lean: 4, twist: -28, hturn: 26, lx: 0.46, ly: 0.72, lp: 66, rx: -0.3, ry: 0.7, rz: 0.54, rp: 110, rw: 10 }, air: { hturn: 24, rx: -0.3, ry: 1.16, rp: 116 },
  },
  ruprecht: { // hunched, the wrench hangs low, the rod is ready
    stand: { lean: 13, twist: -30, crouch: 0.16, hturn: 28, hnod: -8, lx: 0.44, ly: 1.16, lz: -0.2, lp: 102, rx: 0.14, ry: 0.74, rz: 0.56, rp: -40, rw: 10 },
    crouch: { lean: 20, twist: -28, hturn: 26, hnod: -10, lx: 0.44, ly: 0.76, lp: 100, rx: 0.16, ry: 0.5, rz: 0.56, rp: -12, rw: 12 }, air: { hturn: 22, lp: 104, rx: 0.0, ry: 0.96, rp: 20 },
  },
};
const out: Clip[] = [];
for (const [b, s] of Object.entries(ST)) for (const base of ['stand', 'crouch', 'air'] as const) out.push({ id: `stance.${b}.${base}`, base, keys: [{ t: 0, p: s[base] }] });

// ================= helpers =================
const f = (n: number, p: P, e?: Ease): Key => ({ f: n, p, e });
const t = (n: number, p: P, e?: Ease): Key => ({ t: n, p, e });
/** adds to a pose instead of replacing it */
const plus = (s: P, d: P, base: Base = 'stand'): P => { const r: P = { ...s }; for (const [k, v] of Object.entries(d) as [Channel, number][]) r[k] = (s[k] ?? BASES[base][k]) + v; return r; };
const loop = (id: string, len: number, s: P, keys: [number, P][], face?: Clip['face'], base: Base = 'stand'): void => { out.push({ id, loop: true, len, base, face, keys: [...keys.map(([t, d]) => ({ t, p: plus(s, d, base) })), { t: 1, p: plus(s, keys[0][1], base) }] }); };
/** attack clip: starts and ends in the stance of the boss */
const atk = (id: string, face: [number, Face][] | Face, keys: Key[], base: Base = 'stand'): void => { const s = ST[id.split('.')[0]][base]; out.push({ id, base, face, keys: [{ t: 0, p: s }, ...keys.map((k) => ({ ...k, p: { ...s, ...k.p } })), { t: 3, p: s }] }); };
/** two hands over the head, then down on it */
const overhead = (id: string, o: { ry?: number; rp?: number; y?: number } = {}): void => {
  const { ry = 0.82, rp = -22, y = 0 } = o, up: P = { y: 0.06 + y, lean: -22, twist: -8, crouch: -0.06, bsq: -0.06, hnod: -12, lx: 0.02, ly: 1.96, lz: 0.02, lp: 122, rx: -0.06, ry: 2.02, rz: 0.22, rp: 126, rw: 0 }, dn: P = { y, lean: 40, twist: 8, crouch: 0.45, bsq: 0.1, x: 0.1, hx: 0.06, hnod: 12, lx: 0.82, ly: ry, lz: 0.02, lp: rp, rx: 0.92, ry, rz: 0.14, rp, rw: 0 };
  atk(id, [[0, 'effort'], [0.6, 'angry'], [2.2, 'smug']], [t(0.26, { lean: 14, crouch: 0.6, hnod: 10, lx: 0.4, ly: 0.8, rx: 0.2, ry: 0.8, rp: 60 }), t(0.62, up, 'out'), t(0.88, { ...up, lean: -28, ly: 1.98, rp: 138 }), ...sw(dn, { ...dn, lean: 48, crouch: 0.7, ly: ry - 0.3, ry: ry - 0.34, rp: rp - 24, lp: rp - 24 }), t(2.6, { lean: 14, crouch: 0.3, lx: 0.5, ly: 0.8, rx: 0.3, ry: 0.8, rp: 20 })]);
};

// ================= idle, crouch, walk =================
loop('idle.steve', 76, ST.steve.stand, [[0, {}], [0.18, { spin: 7, lean: -2, lp: 16, hnod: -2 }], [0.42, { crouch: 0.14, msq: 0.04, hnod: 6, ry: -0.04, lp: -12, rp: 5 }], [0.7, { spin: -7, lean: 3, lp: 14, htilt: 5 }]]);
loop('idle.guenther', 104, ST.guenther.stand, [[0, {}], [0.25, { roll: 5, lean: 5, mx: 0.04, hx: 0.06, htilt: 11, lp: -9, ly: -0.03 }], [0.5, { lean: -6, crouch: 0.12, hnod: -8, mx: -0.03 }], [0.75, { roll: -5, lean: 3, mx: -0.02, hx: -0.06, htilt: -13, lp: 9, ly: 0.04 }]]);
loop('idle.bunny', 38, ST.bunny.stand, [[0, {}], [0.25, { crouch: 0.26, bsq: 0.1, msq: 0.06, hnod: 7, ly: -0.05, ry: -0.05 }], [0.55, { y: 0.045, crouch: -0.16, bsq: -0.08, hy: 0.035, hnod: -6, ly: 0.04, ry: 0.04 }], [0.8, { crouch: 0.14, bsq: 0.06, hnod: 3 }]]);
loop('idle.santa', 92, ST.santa.stand, [[0, {}], [0.35, { msq: 0.06, my: 0.015, hy: 0.03, lean: -3, ly: 0.04, ry: 0.02 }], [0.7, { msq: -0.04, crouch: 0.1, hy: -0.025, hnod: 5, ly: -0.04, ry: -0.03 }]]);
loop('idle.sun', 96, ST.sun.stand, [[0, {}], [0.25, { y: 0.06, lean: -2, ly: 0.03 }], [0.5, { y: 0.1, spin: 6, hnod: -4, msq: -0.03 }], [0.78, { y: 0.03, spin: -5, ry: -0.04, msq: 0.03 }]]);
loop('idle.ruprecht', 108, ST.ruprecht.stand, [[0, {}], [0.3, { lean: 4, hnod: 7, crouch: 0.07, rp: -8, htilt: 5 }], [0.5, { lean: -3, lp: -22 }], [0.58, { lp: 8 }], [0.68, { lp: -18 }], [0.76, { lp: 4, htilt: -5 }]]);
for (const [b, s] of Object.entries(ST)) loop(`crouch.${b}`, b === 'bunny' ? 40 : 72, s.crouch, [[0, {}], [0.35, { msq: 0.05, hy: -0.015, hnod: 4, ly: -0.03, ry: -0.03 }], [0.68, { msq: -0.04, hy: 0.015, hnod: -2, ly: 0.03, ry: 0.03 }]], undefined, 'crouch');
const waddle = (b: string, dir: 1 | -1, o: { lean: number; roll: number; hop?: number; twist?: number; len?: number }): void => {
  const s = ST[b].stand, { lean, roll, hop = 0.03, twist = 8 } = o;
  loop(`walk${dir > 0 ? 'F' : 'B'}.${b}`, o.len ?? 34, s, [[0, { lean, crouch: 0.12, bsq: 0.06 }], [0.25, { lean, roll, htilt: -roll * 0.8, y: hop, twist, ly: 0.04, ry: -0.03, bsq: -0.04 }], [0.5, { lean, crouch: 0.12, bsq: 0.06 }], [0.75, { lean, roll: -roll, htilt: roll * 0.8, y: hop, twist: -twist, ly: -0.04, ry: 0.05, bsq: -0.04 }]]);
};
for (const d of [1, -1] as const) {
  waddle('guenther', d, { lean: d * 7, roll: 12 }); waddle('santa', d, { lean: d * 5, roll: 9, hop: 0.02 }); waddle('ruprecht', d, { lean: d * 5, roll: 4, hop: 0.012, twist: 12 });
  loop(`walk${d > 0 ? 'F' : 'B'}.steve`, 40, ST.steve.stand, [[0, { lean: d * 10, crouch: 0.1 }], [0.3, { lean: d * 14, spin: 9, hnod: 4 }], [0.6, { lean: d * 8, crouch: 0.08 }], [0.85, { lean: d * 12, spin: -9 }]]); // rolls, does not walk. Ever
  loop(`walk${d > 0 ? 'F' : 'B'}.sun`, 40, ST.sun.stand, [[0, { lean: d * 18, y: 0.04 }], [0.5, { lean: d * 21, y: 0.09, spin: d * 5 }]]);
  loop(`walk${d > 0 ? 'F' : 'B'}.bunny`, 30, ST.bunny.stand, [[0, { lean: d * 4, crouch: 0.3, bsq: 0.12, msq: 0.06 }], [0.35, { lean: d * 12, y: 0.17, crouch: -0.2, bsq: -0.12, hy: -0.03, ly: 0.06, ry: 0.06 }], [0.7, { lean: d * 8, y: 0.05, crouch: 0, hy: 0.04 }]]); // hops
}

// ================= jabs =================
/** stab: l.st, l.cr, l.air with the weapon pointing at the opponent */
const jab = (b: string, o: { p0?: number; p1?: number; ly?: number; lw?: number; x?: number; thru?: P } = {}): void => {
  const { p0 = 110, p1 = 4, ly = 1.16, lw = 6, x = 0.98, thru = {} } = o, s = ST[b];
  const c: P = { twist: -68, lean: 15, crouch: 0.16, x: 0.06, hx: 0.04, lx: x, ly, lz: -0.06, lp: p1, lw, rx: s.stand.rx! - 0.14, ry: s.stand.ry! + 0.06, rz: 0.5, rp: s.stand.rp };
  atk(`${b}.l.st`, [[0, 'effort'], [1, 'angry']], [t(0.5, plus(s.stand, { twist: 18, lean: -7, lx: -0.28, ly: 0.14, lp: p0 - s.stand.lp! })), ...sw(c, { ...c, lx: x - 0.16, ly: ly - 0.12, lp: p1 - 22, ...thru }), t(2.6, plus(s.stand, { twist: -8 }))]);
  const cc: P = { twist: -62, lean: 22, x: 0.06, lx: x * 0.96, ly: 0.42, lz: -0.06, lp: p1 - 6, lw, rx: s.crouch.rx! - 0.1, ry: s.crouch.ry, rz: 0.5, rp: s.crouch.rp };
  atk(`${b}.l.cr`, [[0, 'effort']], [t(0.5, plus(s.crouch, { twist: 14, lean: -5, lx: -0.24, ly: 0.02, lp: p0 - 20 - s.crouch.lp! }, 'crouch')), ...sw(cc, { ...cc, lx: x * 0.8, ly: 0.36 }, 'crouch'), t(2.6, s.crouch)], 'crouch');
  const ca: P = { twist: -58, lean: 34, flip: 8, crouch: 0.1, lx: x * 0.84, ly: 0.62, lz: -0.06, lp: p1 - 46, rx: -0.2, ry: 1.3, rz: 0.5, rp: s.air.rp };
  atk(`${b}.l.air`, 'effort', [t(0.5, plus(s.air, { lean: -10, lx: -0.2, ly: 0.36, lp: p0 - 60 }, 'air')), t(1, ca, 'in'), t(2, { ...ca, ly: 0.54, lean: 38 }, 'lin')], 'air');
};
overhead('steve.r.fw'); overhead('sun.r.fw', { y: 0.06, ry: 0.9, rp: -16 });
jab('steve', { p0: 150, p1: -4, x: 0.9 });                    // the mouse arrives late: flail
jab('guenther', { p0: 80, p1: 30, ly: 1.2, thru: { lp: 62 } }); // cheers: pushes the mug into the face and spills nothing
jab('bunny', { p0: 120, p1: 20, ly: 1.12 });
jab('santa', { p0: 100, p1: -6, ly: 1.14, thru: { lx: 0.96, lp: -6 } }); // stamps the chest
jab('sun', { p0: 70, p1: 8, ly: 1.14 });
jab('ruprecht', { p0: 160, p1: -2, ly: 1.2, x: 1.02, thru: { lx: 0.84, ly: 0.8, lp: -46 } });

// ================= Steve =================
{
  const tip: P = { lean: 58, crouch: 0.35, hnod: 46, hx: 0.12, x: -0.06, bx: -0.12, lx: 0.5, ly: 1.2, lz: -0.3, lp: 60, rx: 0.36, ry: 1.06, rz: 0.42, rp: 140 };
  atk('steve.sp', [[0, 'smug'], [0.6, 'grin']], [f(7, { lean: -20, crouch: 0.1, hnod: -22, lx: 0.2, ly: 1.5, lz: -0.3, lp: 90, rx: 0.0, ry: 1.46, rz: 0.36, rp: 130 }, 'out'),
    f(14, { ...tip, lean: 40 }), f(20, { ...tip, my: -0.05, hy: -0.06 }, 'in'), f(23, { ...tip, lean: 46, my: 0.05, hy: 0.05 }), f(26, { ...tip, my: -0.05, hy: -0.06 }, 'in'), f(29, { ...tip, lean: 46, my: 0.05, hy: 0.05 }), f(32, { ...tip, my: -0.05, hy: -0.07 }, 'in'), f(38, { ...tip, lean: 50 }), t(2.6, { lean: -6, hnod: -8, hy: 0.05, lx: 0.4, ly: 1.1 })]);
  const helic = (spin: number): P => ({ spin, lean: 14, twist: 0, crouch: 0.3, hturn: 0, hnod: 4, lx: 0.1, ly: 1.12, lz: -0.86, lp: 0, lw: -90, rx: 0.1, ry: 1.06, rz: 0.86, rp: 0, rw: 90 });
  atk('steve.spf', [[0, 'smug'], [0.7, 'angry'], [2.2, 'dizzy']], [f(8, { spin: -70, lean: -8, crouch: 0.5, lx: 0.3, ly: 1.0, rx: -0.3, ry: 1.0, rp: 160 }, 'out'), f(18, helic(360), 'in'), f(25, helic(720), 'lin'), f(32, helic(1080), 'lin'), f(40, helic(1440), 'lin'),
    { t: 2.3, p: helic(1660), e: 'out' }, { t: 2.301, p: { ...helic(-140) }, e: 'hold' }, t(2.7, { spin: 12, lean: -8, roll: 8, htilt: 14, lx: 0.4, ly: 0.9, rx: 0.0, ry: 0.9, rp: 100 })]);
  const burst: P = { y: 0.2, lean: -8, crouch: -0.2, bsq: -0.1, spin: 360, twist: 0, hnod: -22, lx: 0.1, ly: 1.95, lz: -0.6, lp: 110, rx: 0.1, ry: 1.95, rz: 0.6, rp: 80 };
  atk('steve.spd', [[0, 'effort'], [1, 'angry']], [f(6, { crouch: 1, lean: 24, bsq: 0.14, hnod: 24, lx: 0.3, ly: 0.7, rx: 0.2, ry: 0.7, rp: 60 }, 'out'), f(9, { ...burst, spin: 90 }, 'in'), f(17, burst, 'out'), { f: 17.01, p: { ...burst, spin: 0 }, e: 'hold' }, t(2.5, { crouch: 0.6, lean: 10, bsq: 0.12 }, 'in')]);
  // RAGE QUIT: takes it out on the keyboard, the opponent happens to be underneath
  const up: P = { lean: -18, crouch: 0.1, twist: -10, y: 0.06, hnod: -14, lx: 0.1, ly: 1.94, lz: -0.02, lp: 120, rx: 0.06, ry: 1.96, rz: 0.2, rp: 122 }, dn: P = { lean: 40, crouch: 0.5, twist: 6, x: 0.08, hnod: 12, lx: 0.82, ly: 0.82, lz: 0, lp: -20, rx: 0.86, ry: 0.84, rz: 0.16, rp: -24 };
  atk('steve.rage', 'angry', [f(5, up, 'out'), ...[10, 17, 24, 31, 38].flatMap((n) => [f(n, dn, 'in'), f(n + 4, up, 'out')]), f(45, { ...up, y: 0.42, lean: -30, crouch: -0.1 }, 'out'), f(50, { ...dn, lean: 56, crouch: 0.9, bsq: 0.2, ry: 0.5, ly: 0.5, rp: -40 }, 'in'), f(62, { ...dn, lean: 52, crouch: 0.9, ry: 0.5, ly: 0.5, rp: -40 }), t(2.8, { lean: -14, roll: 5, hnod: -20, lx: 0.4, ly: 0.8, rx: 0.1, ry: 0.8, rp: 60 })]);
  loop('intro.steve', 130, ST.steve.stand, [[0, { rx: 0.5, ry: -0.06, rp: -128, lx: 0.02, ly: 0.28, hnod: 14, lean: 8 }], ...[0.06, 0.12, 0.18, 0.24, 0.3].map((x, i): [number, P] => [x, { rx: 0.5, ry: -0.06, rp: -128, lx: 0.02 + (i % 2) * 0.1, ly: i % 2 ? 0.28 : 0.1, lp: -80, hnod: 14, lean: 8 }]), [0.4, { lean: -6, spin: 0, hnod: -6 }], [0.72, { lean: -10, spin: 720, hnod: -10 }], [0.721, { lean: -10, hnod: -10 }], [0.85, { lean: 6, lx: 0.14, ly: 0.2, lp: -44 }]], [[0, 'angry'], [0.35, 'smug'], [0.75, 'grin']]);
  loop('win.steve', 60, ST.steve.stand, [[0, {}], ...[0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((x, i): [number, P] => [x, i % 2 ? {} : { crouch: 0.95, bsq: 0.14, hnod: 10, ly: -0.2, ry: -0.2 }]), [0.8, { lean: -10, hnod: -14, ly: 0.5, lp: 50 }]], 'grin');
}

// ================= Günther =================
{
  const sip: P = { lean: -16, crouch: 0, hnod: -26, hx: -0.04, hturn: 34, twist: -24, lx: 0.42, ly: 1.52, lz: 0.06, lp: 150, rx: -0.1, ry: 0.96, rz: 0.56, rp: 120 };
  const blow = (k: number): P => ({ lean: 26, crouch: 0.25, x: 0.05, hx: 0.12, hnod: -4 + k * 3, hy: k * 0.015, msq: -0.04 * k, lx: -0.1, ly: 0.86, lz: -0.44, lp: 80, rx: -0.3, ry: 0.94, rz: 0.56, rp: 150 });
  atk('guenther.sp', [[0, 'smug'], [0.55, 'effort'], [2.3, 'dizzy']], [f(6, sip, 'out'), f(13, { ...sip, hnod: -32, msq: 0.08 }), f(16, { ...sip, lean: -22, hnod: -10, msq: 0.12, lx: 0.2, ly: 1.1, lp: 90 }), f(19, blow(0), 'in'), ...[24, 28, 32, 36, 40].map((n, i) => f(n, blow(i % 2 ? 1 : -1), 'lin')), t(2.5, { lean: 6, hx: 0.06, roll: 5, htilt: 12, crouch: 0.2 })]);
  atk('guenther.spf', [[0, 'dizzy'], [0.6, 'shock'], [1, 'angry'], [2.1, 'dizzy']], [f(5, { lean: -34, roll: 16, mx: -0.1, hx: -0.16, hz: 0.1, htilt: 20, lx: 0.3, ly: 1.3, lz: -0.5, lp: 100, rx: -0.3, ry: 1.2, rz: 0.8 }, 'out'), f(12, { lean: -30, roll: -16, mx: -0.1, hx: -0.16, hz: -0.1, htilt: -20, lx: 0.2, ly: 1.5, lz: -0.6, lp: 100, rx: 0.1, ry: 1.0, rz: 0.8 }),
    f(17, { lean: 20, roll: 6, crouch: 0, y: 0.08, hx: 0.1, lx: 0.4, ly: 1.7, rx: 0.2, ry: 1.7, rp: 100 }), f(21, { flip: 40, lean: 44, y: -0.06, crouch: 0.2, msq: 0.12, hx: 0.12, hnod: -14, lx: 0.96, ly: 1.1, lz: -0.4, lp: 20, rx: 0.9, ry: 1.0, rz: 0.4, rp: 20 }, 'in'), f(27, { flip: 52, lean: 50, y: -0.16, crouch: 0.4, msq: 0.18, hx: 0.14, hnod: -10, lx: 0.94, ly: 0.8, lz: -0.4, lp: 10, rx: 0.9, ry: 0.7, rz: 0.4, rp: 10 }, 'out'), t(2.5, { lean: 24, crouch: 0.9, roll: 8, htilt: 14, lx: 0.5, ly: 0.7, rx: 0.2, ry: 0.6, rp: 30 }, 'io')]);
  // Keg Stand: belly first, from above
  atk('guenther.r.fw', [[0, 'effort'], [0.6, 'grin'], [2.2, 'dizzy']], [t(0.3, { crouch: 1.05, lean: 20, bsq: 0.18, hnod: 18, lx: 0.3, ly: 0.6, rx: 0.1, ry: 0.6, rp: 90 }), t(0.66, { y: 0.8, lean: -20, crouch: -0.2, bsq: -0.12, msq: 0.1, hnod: -20, lx: 0.3, ly: 2.0, lz: -0.6, lp: 90, rx: 0.1, ry: 2.0, rz: 0.7, rp: 90 }, 'out'), t(0.84, { y: 0.74, flip: 34, lean: -6, msq: 0.14, lx: 0.5, ly: 1.8, lz: -0.6, rx: 0.3, ry: 1.8, rz: 0.7 }),
    t(1, { y: -0.16, flip: 74, lean: 6, msq: 0.26, crouch: 0.3, hx: 0.05, hnod: -30, lx: 0.5, ly: 1.5, lz: -0.7, lp: 60, rx: 0.4, ry: 1.5, rz: 0.7, rp: 60 }, 'in'), t(2, { y: -0.16, flip: 76, lean: 6, msq: 0.14, crouch: 0.3, hnod: -26, lx: 0.5, ly: 1.4, lz: -0.7, lp: 40, rx: 0.4, ry: 1.4, rz: 0.7, rp: 40 }, 'lin'), t(2.6, { flip: 22, y: -0.04, lean: 20, crouch: 0.8, roll: 6, lx: 0.4, ly: 0.7, rx: 0.2, ry: 0.6 }, 'io')]);
  atk('guenther.spd', [[0, 'smug'], [0.2, 'effort'], [2.2, 'grin']], [f(9, { ...sip, lean: -8 }, 'out'), ...[16, 24, 32, 40].map((n, i) => f(n, { ...sip, lean: -14 - i * 3, hnod: -26 - i * 3, msq: 0.04 + i * 0.04, hy: i % 2 ? 0.03 : -0.01 })), f(47, { lean: -10, hnod: 4, msq: 0.18, lx: 0.4, ly: 1.0, lp: 80 }), f(51, { lean: 22, hx: 0.12, hnod: -18, msq: -0.04, crouch: 0.2, lx: 0.5, ly: 0.96, lp: 70 }, 'in'), f(58, { lean: 18, hx: 0.1, hnod: -14, crouch: 0.2 }), f(66, { lean: -4, roll: 6, htilt: 12 }), f(78, ST.guenther.stand)]);
  atk('guenther.spb', [[0, 'effort'], [1, 'grin']], [f(11, { twist: 24, lean: -22, crouch: 0.3, lx: -0.4, ly: 1.5, lz: -0.2, lp: 160 }, 'out'), f(18, { twist: -72, lean: 20, x: 0.06, lx: 0.95, ly: 1.5, lz: -0.04, lp: 30 }, 'in'), t(2.3, { twist: -80, lean: 24, lx: 0.7, ly: 0.9, lp: -30, roll: 5 }, 'out')]);
  atk('guenther.rage', [[0, 'smug'], [0.8, 'angry'], [2.3, 'dizzy']], [f(5, { ...sip, hnod: -40, msq: 0.14, lean: -24 }, 'out'), f(10, { ...sip, hnod: -20, msq: 0.26, hsq: 0.1, lean: -28, crouch: 0.3 }), f(13, blow(0), 'in'), ...[18, 23, 28, 33, 38, 43].map((n, i) => f(n, { ...blow(i % 2 ? 1.4 : -1.4), x: 0.05 - i * 0.015, bx: 0.02 * (i % 2) }, 'lin')), f(49, { lean: -22, hnod: -14, msq: 0.3, hsq: 0.12, crouch: 0.4, lx: 0, ly: 1.0, rx: -0.3, ry: 1.0 }, 'out'), f(52, { ...blow(0), lean: 36, hx: 0.2 }, 'in'), f(62, { ...blow(1), lean: 30, x: -0.12 }, 'out'), t(2.6, { lean: -8, roll: -8, htilt: -16, crouch: 0.4, lx: 0.4, ly: 0.8, rx: 0.0, ry: 0.8 })]);
  const drink: [number, P][] = [[0, {}], [0.16, { lean: -10, lx: -0.1, ly: 0.36, lp: 40, hnod: -16 }], [0.36, { lean: -16, lx: -0.08, ly: 0.44, lp: 66, hnod: -30, msq: 0.06 }], [0.52, { lean: -14, lx: -0.08, ly: 0.43, lp: 70, hnod: -28, msq: 0.12 }], [0.62, { lean: 16, hx: 0.1, hnod: -10, msq: -0.04, crouch: 0.15 }], [0.78, { roll: 6, htilt: 14, lean: 2 }]];
  loop('intro.guenther', 150, ST.guenther.stand, drink, [[0, 'smug'], [0.55, 'grin'], [0.75, 'dizzy']]); loop('win.guenther', 110, ST.guenther.stand, drink, [[0, 'grin'], [0.6, 'dizzy']]);
}

// ================= Harald =================
{
  const wind: P = { twist: 26, lean: -14, crouch: 0.2, hnod: -8, lx: -0.2, ly: 1.4, lz: -0.2, lp: 140 }, toss: P = { twist: -66, lean: 18, x: 0.05, hnod: 4, lx: 0.9, ly: 1.45, lz: -0.06, lp: 34 };
  atk('bunny.sp', [[0, 'effort'], [0.9, 'grin']], [f(8, wind, 'out'), f(14, toss, 'in'), f(20, wind, 'io'), f(26, { ...toss, y: 0.05, lp: 24 }, 'in'), f(33, { ...toss, lx: 0.7, ly: 1.0, lp: -20 }, 'out')]);
  atk('bunny.spf', [[0, 'angry'], [1, 'grin'], [2.2, 'smug']], [f(6, { crouch: 0.9, lean: 24, bsq: 0.14, lx: 0.2, ly: 0.8, lp: 60 }), f(12, { y: 0.24, lean: 40, crouch: -0.1, hx: 0.06, lx: 0.5, ly: 1.2, lp: 30 }), f(17, { y: 0.1, lean: 36, twist: -78, hx: 0.06, hnod: -10, lx: 1.08, ly: 1.36, lz: 0, lp: 60 }, 'in'), f(22, { lean: 30, twist: -78, crouch: 0.3, lx: 1.06, ly: 1.34, lz: 0, lp: 60 }, 'lin'),
    f(30, { lean: -12, twist: -20, crouch: 0.1, hturn: 40, lx: 0.4, ly: 1.78, lz: -0.1, lp: 90 }, 'io'), f(35, { lean: -12, twist: -20, hturn: 40, htilt: 8, lx: 0.52, ly: 1.82, lz: -0.1, lp: 70 }), f(40, { lean: -12, twist: -20, hturn: 40, htilt: -8, lx: 0.3, ly: 1.8, lz: -0.1, lp: 110 }), f(50, ST.bunny.stand)]);
  // digs: head first into the floor, comes out somewhere else with the carrot up
  const pop: P = { y: 0.42, lean: -8, crouch: -0.2, bsq: -0.14, msq: -0.06, hnod: -26, twist: 20, lx: 0.2, ly: 1.8, lz: -0.5, lp: 100, rx: 0.4, ry: 2.06, rz: 0.1, rp: 88 };
  atk('bunny.spd', [[0, 'effort'], [0.9, 'grin'], [2.2, 'smug']], [f(4, { y: 0.3, crouch: 0.2, flip: 40, lean: 30, lx: 0.5, ly: 1.5, rx: 0.4, ry: 1.5 }, 'out'), f(8, { y: -0.3, flip: 170, crouch: 0.2, lean: 10, lx: 0.2, ly: 1.9, rx: 0.2, ry: 1.9, rp: 90 }, 'in'), f(13, { y: -2.6, flip: 180, lx: 0.2, ly: 1.9, rx: 0.2, ry: 1.9, rp: 90 }, 'lin'), { f: 14, p: { ...pop, y: -2.6 }, e: 'hold' }, f(34, { ...pop, y: -2.2 }, 'lin'), f(38, pop, 'in'), f(43, { ...pop, y: 0.5, spin: 180 }, 'out'), f(50, { crouch: 0.9, bsq: 0.18, lean: 16, spin: 360, lx: 0.4, ly: 0.8, rx: 0, ry: 0.8 }, 'in'), { f: 50.01, p: { crouch: 0.9, bsq: 0.18, lean: 16, lx: 0.4, ly: 0.8, rx: 0, ry: 0.8 }, e: 'hold' }]);
  atk('bunny.r.fw', [[0, 'effort'], [1, 'angry']], [t(0.28, { crouch: 1.05, lean: 20, bsq: 0.2, hnod: 14, rx: 0.0, ry: 0.6, lx: 0.4, ly: 0.6 }), t(0.62, { crouch: -0.2, bsq: -0.16, lean: -24, hnod: -10, twist: -30, rx: -0.2, ry: 1.96, rz: 0.2, rp: 140, lx: 0.1, ly: 1.7, lp: 110 }, 'out'), ...sw({ flip: 16, lean: 40, crouch: 0.4, twist: 20, hnod: 8, rx: 0.9, ry: 0.6, rz: 0.1, rp: -46, lx: 0.3, ly: 1.4, lz: -0.5, lp: 120 }, { flip: 8, lean: 34, crouch: 0.8, bsq: 0.14, rx: 0.8, ry: 0.4, rz: 0.1, rp: -54, lx: 0.4, ly: 0.9 }), t(2.6, { crouch: 0.6, lean: 16 })]);
  atk('bunny.rage', [[0, 'smug'], [0.6, 'grin'], [2.5, 'smug']], [f(5, { lean: -10, hnod: -10, lx: 0.4, ly: 1.5, lz: 0.05, lp: 90 }, 'out'), f(12, { lean: -20, y: 0.1, crouch: -0.2, hnod: -30, lx: 0.3, ly: 1.9, lz: -0.4, lp: 80, rx: 0.1, ry: 2.04, rz: 0.4, rp: 90 }, 'in'), ...[20, 28, 36, 44, 52, 60].map((n, i) => f(n, { lean: -14, y: i % 2 ? 0.1 : 0, crouch: i % 2 ? -0.1 : 0.25, hnod: -26, lx: 0.3, ly: 1.85, lz: -0.4, lp: i % 2 ? 60 : 110, rx: 0.1, ry: 2.0, rz: 0.4, rp: i % 2 ? 70 : 110 })), t(2.85, { lean: 2 })]);
  const joy: [number, P][] = [[0, { crouch: 0.4, bsq: 0.14 }], [0.16, { y: 0.4, crouch: -0.2, bsq: -0.14, ly: 0.7, ry: 0.7, rp: -40 }], [0.32, { crouch: 0.5, bsq: 0.18 }], [0.48, { y: 0.4, crouch: -0.2, bsq: -0.14, ly: 0.7, ry: 0.7, rp: -40, spin: 180 }], [0.64, { crouch: 0.5, bsq: 0.18, spin: 360 }], [0.641, { crouch: 0.5, bsq: 0.18 }], [0.82, { htilt: 12, ly: 0.3, lp: 20 }]];
  loop('win.bunny', 84, ST.bunny.stand, joy, 'grin'); loop('intro.bunny', 120, ST.bunny.stand, joy, [[0, 'neutral'], [0.4, 'angry'], [0.7, 'smug']]);
}

// ================= Santa =================
{
  const SW: P = { twist: 60, lean: 25, crouch: 0.24, x: 0.14, mx: 0.06, hx: 0.06, hnod: 6, rx: 1.02, ry: 1.12, rz: 0.06, rp: 4, lx: -0.2, ly: 1.0, lz: -0.5, lp: 120 };
  const back: P = { twist: -98, lean: -15, crouch: 0.4, bx: 0.1, hx: -0.08, hturn: 46, rx: -0.5, ry: 1.36, rz: 0.4, rp: 168, lx: 0.62, ly: 1.2, lz: -0.1, lp: 20 };
  atk('santa.r.st', [[0, 'effort'], [1, 'angry']], [t(0.5, back), t(0.88, { ...back, twist: -108, lean: -19, rx: -0.62, crouch: 0.5 }), ...sw(SW, { twist: 116, lean: 20, spin: 22, rx: 0.2, ry: 0.95, rz: -0.62, rp: -24, rw: -110, lx: -0.3, ly: 1.1, lz: -0.4 }, 'stand', 0.3, 2.45)]);
  const st0: P = { lean: -24, crouch: -0.05, y: 0.08, twist: 6, hnod: -12, lx: -0.06, ly: 2.02, lz: -0.1, lp: 130, rx: 0.06, ry: 1.2 }, st1: P = { lean: 46, twist: -64, crouch: 0.55, bsq: 0.1, hx: 0.08, hnod: 16, lx: 0.94, ly: 0.82, lz: -0.02, lp: -74, rx: -0.1, ry: 1.2 };
  atk('santa.r.fw', [[0, 'smug'], [0.6, 'effort'], [1, 'grin']], [t(0.28, { lean: 8, crouch: 0.5, lx: 0.4, ly: 0.7, lp: 40 }), t(0.62, st0, 'out'), t(0.88, { ...st0, lean: -29, lx: -0.14 }), ...sw(st1, { ...st1, lean: 52, ly: 0.5, crouch: 0.75, lp: -84 }), t(2.6, { lean: 10, crouch: 0.3, lx: 0.6, ly: 0.9, lp: 20 })]);
  atk('santa.sp', [[0, 'smug'], [0.9, 'angry']], [f(3, { lean: -6, lx: 0.4, ly: 1.5, lp: 60 }), f(6, { lean: 18, hnod: 16, lx: 0.48, ly: 0.98, lz: 0.1, lp: -80 }, 'in'), f(9, { lean: 14, hnod: 14, lx: 0.48, ly: 1.04, lz: 0.1, lp: -80 }), f(13, { twist: 14, lean: -14, lx: -0.14, ly: 1.36, lz: -0.2, lp: 130 }, 'out'), f(19, { twist: -74, lean: 20, x: 0.07, lx: 1.0, ly: 1.26, lz: -0.04, lp: 0 }, 'in'), f(27, { twist: -78, lean: 18, lx: 0.94, ly: 1.2, lz: -0.04, lp: -14 })]);
  const ram = (k: number): P => ({ lean: -26, twist: -20, crouch: 0.2, mx: 0.34 + k * 0.03, msq: 0.18 + k * 0.03, bx: 0.06, hx: -0.1, hnod: 12, roll: k * 5, lx: 0.1, ly: 1.2, lz: -0.8, lp: 60, rx: -0.2, ry: 1.3, rz: 0.8, rp: 150 });
  atk('santa.spf', [[0, 'effort'], [0.5, 'angry'], [2.3, 'smug']], [f(7, { lean: 22, crouch: 0.5, mx: -0.16, msq: -0.12, hnod: 14, lx: 0.2, ly: 0.9, rx: 0, ry: 1.1 }, 'out'), f(13, ram(0), 'in'), f(17, ram(1), 'lin'), f(20, ram(-1), 'lin'), f(24, { ...ram(1), mx: 0.4 }, 'lin'), f(28, ram(0), 'lin'), t(2.4, { lean: 14, mx: -0.04, crouch: 0.4, hx: 0.06, hnod: 10 }, 'out')]);
  const fall: P = { lean: 0, crouch: 0.1, twist: -20, hnod: 20, bsq: -0.1, lx: 0.1, ly: 1.95, lz: -0.4, lp: 90, rx: -0.1, ry: 1.95, rz: 0.5, rp: 90 };
  atk('santa.spd', [[0, 'effort'], [0.7, 'grin'], [2.2, 'smug']], [f(7, { crouch: 1.1, lean: 14, bsq: 0.2, lx: 0.3, ly: 0.6, rx: 0.1, ry: 0.8 }), f(10, { ...fall, crouch: -0.2 }, 'in'), f(40, fall), f(63, { ...fall, crouch: 0.3 }), f(65, { crouch: 1.15, bsq: 0.3, msq: 0.2, lean: 10, hy: -0.06, lx: 0.5, ly: 0.9, lz: -0.7, rx: 0.3, ry: 0.9, rz: 0.8, rp: 120 }, 'in'), f(72, { crouch: 0.9, bsq: 0.2, msq: 0.1, lean: 14, lx: 0.5, ly: 0.8, lz: -0.6, rx: 0.2, ry: 0.9, rz: 0.7, rp: 130 })]);
  atk('santa.spb', [[0, 'smug']], [f(9, { lean: 10, hnod: 14, lx: 0.4, ly: 0.9, lp: -60 }), f(17, { lean: -12, hnod: -14, twist: -50, lx: 0.5, ly: 1.84, lz: -0.1, lp: 70 }, 'in'), f(26, { lean: -10, hnod: -12, twist: -50, lx: 0.5, ly: 1.8, lz: -0.1, lp: 60 })]);
  // three swings, one HO each
  const orb = (s: number, y: number): P => ({ ...SW, spin: s, ry: y, twist: 50, crouch: 0.35, rx: 1.04, rp: 8 });
  atk('santa.rage', 'angry', [f(6, { ...back, twist: -110, crouch: 0.6 }, 'out'), f(11, orb(0, 1.15), 'in'), f(16, orb(150, 1.0), 'lin'), f(20, orb(300, 1.2), 'lin'), f(25, orb(360, 1.15), 'lin'), f(30, orb(510, 1.3), 'lin'), { f: 30.01, p: orb(150, 1.3), e: 'hold' }, f(35, orb(360, 1.5), 'out'), { f: 35.01, p: orb(0, 1.5), e: 'hold' }, f(40, { lean: -28, y: 0.3, crouch: -0.1, twist: -30, hnod: -14, rx: -0.2, ry: 2.06, rz: 0.2, rp: 130, lx: 0.1, ly: 1.94, lz: 0, lp: 110 }, 'out'), f(44, { lean: 48, crouch: 0.7, bsq: 0.16, twist: 20, x: 0.1, rx: 0.98, ry: 0.72, rz: 0.05, rp: -24, lx: 0.8, ly: 0.8, lz: -0.1, lp: -20 }, 'in'), f(56, { lean: 44, crouch: 0.7, twist: 20, x: 0.1, rx: 0.96, ry: 0.6, rz: 0.05, rp: -30, lx: 0.8, ly: 0.7, lz: -0.1, lp: -30 }), t(2.8, { lean: -12, msq: 0.08, hnod: -12 })]);
  const ho: [number, P][] = [[0, {}], ...[0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((x, i): [number, P] => [x, i % 2 ? { lean: -10, hnod: -10, msq: 0.02 } : { lean: -14, hnod: -20, msq: 0.14, my: 0.03, hy: 0.04, ly: -0.1 }]), [0.74, { lx: 0.1, ly: 0.36, lp: -10 }], [0.82, { lean: 16, hnod: 12, lx: 0.2, ly: -0.2, lp: -150 }]];
  loop('intro.santa', 130, ST.santa.stand, ho, [[0, 'smug'], [0.08, 'grin'], [0.7, 'angry']]); loop('win.santa', 130, ST.santa.stand, ho, [[0, 'grin'], [0.75, 'smug']]);
}

// ================= Sunny =================
{
  const push: P = { y: 0.12, twist: 20, lean: 18, x: 0.06, hx: 0.04, lx: 0.9, ly: 1.14, lz: -0.14, lp: 10, rx: 1.0, ry: 1.12, rz: 0.12, rp: 30 }, cup: P = { y: 0.1, twist: -84, lean: -10, crouch: 0.3, hturn: 44, lx: -0.1, ly: 0.96, lz: 0.2, lp: 120, rx: -0.4, ry: 0.94, rz: 0.3, rp: 130 };
  atk('sun.sp', [[0, 'effort'], [1, 'angry']], [f(8, cup, 'out'), f(13, { ...cup, twist: -90, crouch: 0.4 }), f(17, push, 'in'), f(26, { ...push, lean: 15 })]);
  const fly = (s: number): P => ({ y: 0.18, lean: 62, spin: s, crouch: 0, twist: 0, hnod: -34, hx: 0.06, lx: 0.5, ly: 1.5, lz: -0.8, lp: 20, lw: -60, rx: 0.5, ry: 1.4, rz: 0.8, rp: 20, rw: 60 });
  atk('sun.spf', [[0, 'effort'], [1, 'grin'], [2.3, 'smug']], [f(8, { y: 0.02, crouch: 0.8, lean: 10, spin: -60, bsq: 0.1, lx: 0.2, ly: 0.8, rx: -0.3, ry: 0.8 }, 'out'), f(18, fly(360), 'in'), f(25, fly(720), 'lin'), f(33, fly(1080), 'lin'), f(38, fly(1290), 'lin'), { t: 2.35, p: fly(1440), e: 'out' }, { t: 2.351, p: fly(0), e: 'hold' }, t(2.7, { y: 0.16, lean: -16, hnod: -8, lx: 0.4, ly: 1.4, lz: -0.6, rx: -0.2, ry: 1.3, rz: 0.7 })]);
  atk('sun.spd', [[0, 'effort'], [1, 'grin']], [f(8, { y: 0.2, lean: -18, crouch: -0.2, hnod: -24, twist: 0, lx: 0.2, ly: 1.96, lz: -0.4, lp: 90, rx: 0, ry: 1.96, rz: 0.4, rp: 100 }, 'out'), f(16, { y: 0.04, lean: 30, crouch: 0.5, hnod: 4, twist: 0, lx: 0.8, ly: 0.72, lz: -0.3, lp: -50, rx: 0.8, ry: 0.72, rz: 0.4, rp: -40 }, 'in'), f(30, { y: 0.06, lean: 26, crouch: 0.4, twist: 0, lx: 0.8, ly: 0.76, lz: -0.3, lp: -44, rx: 0.8, ry: 0.76, rz: 0.4, rp: -34 }), f(52, ST.sun.stand)]);
  atk('sun.spb', [[0, 'smug']], [f(9, { twist: 20, lean: -18, lx: -0.3, ly: 1.4, lz: -0.2, lp: 150 }, 'out'), f(16, { twist: -72, lean: 16, y: 0.1, lx: 0.96, ly: 1.44, lz: -0.04, lp: 20 }, 'in'), t(2.4, { twist: -74, lean: 14, lx: 0.8, ly: 1.0, lp: -20 })]);
  const roar = (k: number): P => ({ y: 0.14, lean: 22, x: 0.04, hx: 0.12, hnod: -2 + k, hy: k * 0.006, crouch: 0.1, twist: -10, lx: -0.16, ly: 1.16, lz: -0.66, lp: 120, rx: -0.3, ry: 1.1, rz: 0.7, rp: 140 });
  atk('sun.rage', 'angry', [f(10, { y: 0.3, lean: -30, hnod: -30, crouch: -0.2, msq: 0.14, hsq: 0.08, lx: 0.2, ly: 1.7, lz: -0.6, rx: 0, ry: 1.7, rz: 0.7, rp: 100 }, 'out'), f(16, roar(0), 'in'), ...[21, 26, 31, 36, 41, 46, 51, 56].map((n, i) => f(n, { ...roar(i % 2 ? 2 : -2), x: 0.04 - i * 0.012 }, 'lin')), t(2.8, { y: 0.1, lean: -14, hnod: -8 })]);
  atk('sun.b.cr', [[0, 'effort'], [1, 'grin']], [t(0.6, { crouch: 0.4, lean: -10, y: 0.12, spin: -80, lx: 0.2, ly: 1.1, rx: -0.3, ry: 1.2 }, 'out'), t(1, { crouch: 1.05, lean: 24, spin: 60, bsq: 0.34, bx: 0.14, lx: 0.9, ly: 0.36, lz: -0.2, lp: -6, rx: 0.8, ry: 0.4, rz: 0.4, rp: 0 }, 'in'), t(2, { crouch: 1.05, lean: 22, spin: 240, bsq: 0.4, bx: 0.1, lx: 0.9, ly: 0.36, lz: -0.2, lp: -6, rx: 0.8, ry: 0.4, rz: 0.4, rp: 0 }, 'lin'), t(2.5, { crouch: 0.9, lean: 10, spin: 360, bsq: 0.1 }, 'out'), { t: 2.501, p: { crouch: 0.9, lean: 10, bsq: 0.1 }, e: 'hold' }], 'crouch');
  const flexF: P = { twist: -86, hturn: 66, lean: -5, y: 0.1, lx: 0.56, ly: 1.66, lz: -0.05, lp: 150, rx: -0.56, ry: 1.66, rz: 0.1, rp: 30 }, flexS: P = { twist: -10, lean: 10, y: 0.06, crouch: 0.2, hturn: 46, lx: 0.5, ly: 1.2, lz: -0.2, lp: 100, rx: 0.36, ry: 1.0, rz: 0.4, rp: 110 };
  const flex: Key[] = [t(0, flexF), t(0.1, { ...flexF, ly: 1.72, ry: 1.72, msq: 0.05 }), t(0.2, flexF), t(0.3, { ...flexF, ly: 1.72, ry: 1.72, msq: 0.05 }), t(0.42, flexF), t(0.55, flexS, 'io'), t(0.66, { ...flexS, lean: 14, msq: 0.06, htilt: 8 }), t(0.78, flexS), t(0.88, { ...flexS, lean: 14, msq: 0.06, htilt: 8 }), t(1, flexF, 'io')];
  for (const id of ['intro.sun', 'win.sun']) out.push({ id, loop: true, len: 120, face: [[0, 'grin'], [0.5, 'smug']], keys: flex });
}

// ================= Ruprecht =================
{
  const hi: P = { lean: -25, twist: 12, crouch: -0.05, y: 0.06, hnod: -10, lx: -0.36, ly: 1.96, lz: -0.14, lp: 166, rx: 0.1, ry: 0.8 }, lo: P = { lean: 37, twist: -82, crouch: 0.35, x: 0.08, hx: 0.06, lx: 1.06, ly: 1.0, lz: -0.02, lp: -18, rx: -0.2, ry: 0.8 };
  atk('ruprecht.r.fw', [[0, 'effort'], [0.6, 'angry'], [2.2, 'smug']], [t(0.55, hi, 'out'), t(0.86, { ...hi, lean: -31, lx: -0.46, lp: 176 }), ...sw(lo, { ...lo, lean: 48, lx: 0.86, ly: 0.42, lp: -62 })]);
  atk('ruprecht.b.st', [[0, 'angry']], [t(0.55, { lean: 12, crouch: 0.4, bx: -0.12, hnod: 4, lx: 0.4, ly: 1.2, rx: -0.1, ry: 0.8 }), t(1, { lean: -26, crouch: -0.1, x: 0.06, bx: 0.36, by: 0.12, broll: -24, hx: -0.06, hnod: 18, lx: 0.1, ly: 1.4, lz: -0.6, lp: 120, rx: -0.2, ry: 1.0, rz: 0.7, rp: -20 }, 'in'), t(2, { lean: -24, x: 0.06, bx: 0.34, by: 0.1, broll: -20, hx: -0.06, hnod: 16, lx: 0.1, ly: 1.4, lz: -0.6, lp: 120, rx: -0.2, ry: 1.0, rz: 0.7, rp: -20 }, 'lin'), t(2.5, { lean: 10, bx: 0.04, crouch: 0.3 }, 'out')]);
  const reach: P = { twist: -80, lean: -8, crouch: 0.3, hturn: 40, rx: -0.46, ry: 1.46, rz: 0.36, rp: 150 }, hurl = (y: number, p: number): P => ({ twist: 58, lean: 22, x: 0.08, rx: 1.02, ry: y, rz: 0.08, rp: p, lx: -0.1, ly: 1.1, lz: -0.5, lp: 130 });
  atk('ruprecht.sp', [[0, 'smug'], [0.8, 'angry']], [f(8, { twist: 60, lean: -6, rx: -0.5, ry: 1.0, rz: 0.1, rp: 190, hturn: 10 }, 'out'), f(11, reach), f(15, hurl(1.3, 10), 'in'), f(19, { ...reach, crouch: 0.6, ry: 1.0 }, 'io'), f(23, hurl(0.74, -6), 'in'), f(30, { ...hurl(0.6, -30), twist: 80 }, 'out')]);
  atk('ruprecht.spf', [[0, 'smug'], [0.7, 'effort'], [1.2, 'grin']], [f(6, { twist: -60, lean: -10, rx: -0.2, ry: 1.9, rz: 0.4, rp: 60 }, 'out'), f(10, { twist: -70, lean: -14, rx: -0.3, ry: 1.96, rz: 0.3, rp: 200 }, 'lin'), f(15, { twist: -84, lean: -18, crouch: 0.3, rx: -0.5, ry: 1.7, rz: 0.36, rp: 320 }, 'lin'), { f: 15.01, p: { twist: -84, lean: -18, crouch: 0.3, rx: -0.5, ry: 1.7, rz: 0.36, rp: -40 }, e: 'hold' }, f(20, { ...lback, twist: 62, lean: 26, crouch: 0.3, x: 0.08, rx: 1.14, ry: 1.28, rz: 0.02, rp: 0 }, 'in'), f(25, { ...lback, twist: 64, lean: 26, crouch: 0.3, x: 0.08, rx: 1.14, ry: 1.26, rz: 0.02, rp: -4 }), f(34, { twist: -50, lean: -14, crouch: 0.4, rx: 0.1, ry: 1.1, rz: 0.4, rp: 40, lx: 0.5, ly: 1.0 }, 'io'), f(54, ST.ruprecht.stand)]);
  atk('ruprecht.spd', [[0, 'grin'], [1.2, 'smug']], [f(5, { lean: -4, crouch: 0.5, lx: 0.1, ly: 1.4, lz: -0.6, lp: 100, rx: 0.1, ry: 1.3, rz: 0.7, rp: 60 }, 'out'), f(9, { lean: 34, twist: -10, crouch: 0.4, x: 0.1, hx: 0.06, hnod: -14, lx: 0.96, ly: 1.12, lz: -0.28, lp: 60, rx: 0.94, ry: 1.04, rz: 0.34, rp: 50 }, 'in'), f(13, { lean: 36, twist: -10, crouch: 0.4, x: 0.1, hx: 0.06, hnod: -14, lx: 0.9, ly: 1.06, lz: -0.06, lp: 80, rx: 0.88, ry: 1.0, rz: 0.12, rp: 70 }, 'lin'), f(28, { lean: 18, crouch: 0.3, hnod: 16, lx: 0.5, ly: 0.9, rx: 0.4, ry: 0.8, rp: 20 }), f(46, ST.ruprecht.stand)]);
  const lob: P = { lean: -8, twist: 30, hnod: -14, rx: 0.5, ry: 1.9, rz: 0.2, rp: 70 }, dip: P = { lean: 14, twist: -50, crouch: 0.4, rx: -0.2, ry: 0.9, rz: 0.5, rp: 10 };
  atk('ruprecht.spb', [[0, 'smug'], [1, 'grin']], [f(11, dip, 'out'), f(17, lob, 'in'), f(20, dip, 'io'), f(23, lob, 'in'), f(26, dip, 'io'), f(29, lob, 'in'), f(36, { ...lob, lean: -4 })]);
  // EVERYTHING MUST GO: both hands, as fast as the coat gives
  const thR = (y: number): P => ({ twist: 48, lean: 22, x: 0.05, rx: 1.04, ry: y, rz: 0.1, rp: 0, lx: -0.2, ly: 1.1, lz: -0.3, lp: 130 }), thL = (y: number): P => ({ twist: -76, lean: 20, x: 0.05, lx: 1.04, ly: y, lz: -0.06, lp: 0, rx: -0.3, ry: 1.1, rz: 0.4, rp: 130 });
  atk('ruprecht.rage', [[0, 'smug'], [0.8, 'grin'], [2.75, 'smug']], [f(7, { lean: -16, crouch: 0.1, twist: 0, hnod: -10, lx: 0.1, ly: 1.2, lz: -0.9, lp: 90, rx: 0.1, ry: 1.2, rz: 0.95, rp: 60 }, 'out'), ...Array.from({ length: 13 }, (_, i) => f(12 + i * 5, (i % 2 ? thL : thR)(0.6 + ((i * 5) % 7) * 0.16), 'lin')), f(80, { lean: 6, twist: -10, hnod: 10, lx: 0.3, ly: 0.8, lz: -0.5, rx: 0.2, ry: 0.7, rz: 0.6 }, 'out'), f(90, { lean: -2, twist: -20, hnod: -6, htilt: 8, lx: 0.6, ly: 1.1, lz: -0.2, lp: 20 })]);
  loop('intro.ruprecht', 150, ST.ruprecht.stand, [[0, { lean: 16, hnod: 34 }], [0.3, { lean: 14, hnod: 30 }], [0.42, { lean: -8, hnod: -8, ly: 0.2 }], [0.52, { lean: 2, lx: 0.4, lp: -96, hnod: -4 }], [0.6, { lean: 2, lx: 0.44, lp: -86 }], [0.68, { lean: 2, lx: 0.4, lp: -100 }], [0.84, { lean: 2, ry: 0.36, rx: 0.2, rp: 120, rz: -0.2 }]], [[0, 'neutral'], [0.38, 'angry'], [0.8, 'smug']]);
  loop('win.ruprecht', 130, ST.ruprecht.stand, [[0, {}], [0.2, { lean: 26, hnod: 16, lx: -0.1, lz: 0.3, ly: -0.2 }], [0.36, { lean: 24, hnod: 14, lx: -0.1, lz: 0.3, ly: -0.2 }], [0.5, { lean: -6, hnod: 4, lx: 0.3, lp: -110, ly: -0.1 }], [0.6, { lean: -6, hnod: 2, lx: 0.36, lp: -96, ly: -0.06 }], [0.7, { lean: -6, hnod: 4, lx: 0.3, lp: -112, ly: -0.1 }]], [[0, 'smug'], [0.45, 'angry'], [0.8, 'smug']]); // a bow, then the bill
}
export default out;
