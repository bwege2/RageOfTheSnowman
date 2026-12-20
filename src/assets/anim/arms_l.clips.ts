// Left arm (quick): l.<arm>.st / .cr / .air. Short startups: one exaggerated anticipation, then the hit.
import type { Clip, Key } from '../../render/anim.ts';
import type { PartialPose } from '../../render/pose.ts';
type P = PartialPose;
type Face = NonNullable<Clip['face']>;

// the heavy arm stays cocked and out of the way
const RS: P = { rx: -0.1, ry: 1.02, rz: 0.52, rp: 98 }, RC: P = { rx: -0.06, ry: 0.66, rz: 0.54, rp: 94 }, RA: P = { rx: -0.14, ry: 1.2, rz: 0.56, rp: 124 };

interface Cfg {
  /** hand x at contact, standing */
  r: number;
  /** stand: anticipation, contact, end of active, recovery keys */
  ant: P; hit: P; thru?: P; rec?: Key[];
  /** t of the anticipation key; 0 = the clip starts in it (4 frame jabs) */
  antT?: number;
  low?: { ant?: P; hit?: P; thru?: P; rec?: Key[] };
  air?: { ant?: P; hit?: P; thru?: P };
  face?: Face;
}
function three(arm: string, c: Cfg): Clip[] {
  const aT = c.antT ?? 0, face = c.face ?? [[0, 'effort']] as Face;
  const head = (ant: P): Key[] => (aT ? [{ t: 0, p: {} }, { t: aT, p: ant }] : [{ t: 0, p: ant }]);
  const st: P = { ...RS, twist: -72, lean: 11, crouch: 0.2, x: 0.05, mx: 0.03, hx: 0.04, lx: c.r, ly: 1.17, lz: -0.08, lp: 0, lw: 0, ...c.hit };
  const lo: P = { ...RC, twist: -68, lean: 24, hnod: 8, x: 0.04, lx: c.r * 0.93, ly: 0.4, lz: -0.08, lp: -10, lw: 0, ...c.low?.hit };
  const ai: P = { ...RA, twist: -66, lean: 26, crouch: 0.15, by: -0.04, hnod: 12, lx: c.r * 0.76, ly: 0.72, lz: -0.1, lp: -44, lw: 0, ...c.air?.hit };
  const la: P = { ...RC, lean: 10, lx: 0.16, ly: 0.7, lz: -0.3, lp: 30, ...c.low?.ant };
  const aa: P = { ...RA, lean: -6, crouch: 0.5, lx: 0.14, ly: 1.5, lz: -0.3, lp: 70, ...c.air?.ant };
  return [
    { id: `l.${arm}.st`, face, keys: [...head({ ...RS, ...c.ant }), { t: 1, p: st, e: 'in' }, { t: 2, p: { ...st, ...c.thru }, e: 'lin' },
      ...(c.rec ?? [{ t: 2.5, p: { ...RS, lean: 3, lx: 0.34, ly: 1.16, lp: 40 } }]), { t: 3, p: {} }] },
    { id: `l.${arm}.cr`, base: 'crouch', face, keys: [...head(la), { t: 1, p: lo, e: 'in' }, { t: 2, p: { ...lo, ...c.low?.thru }, e: 'lin' },
      ...(c.low?.rec ?? [{ t: 2.5, p: { ...RC, lean: 12, lx: 0.36, ly: 0.66, lp: 30 } }]), { t: 3, p: {} }] },
    { id: `l.${arm}.air`, base: 'air', face, keys: [...head(aa), { t: 1, p: ai, e: 'in' }, { t: 2, p: { ...ai, lean: 30, ...c.air?.thru } }, { t: 3, p: {} }] },
  ];
}

// twig: frantic jab, the whole stack hops into it and straight back
const twig = three('twig', { r: 0.96,
  ant: { twist: -4, lean: -8, crouch: 0.35, hx: -0.05, lx: 0.1, ly: 1.2, lz: -0.34, lp: 0 },
  hit: { lean: 15, hx: 0.08, hnod: -6, bx: -0.04, crouch: 0.15, ly: 1.18 }, thru: { lx: 0.9, lean: 12 },
  rec: [{ t: 2.4, p: { ...RS, lean: -5, hx: -0.04, crouch: 0.2, lx: 0.2, ly: 1.24, lz: -0.3, lp: 20 }, e: 'in' }],
  low: { ant: { lean: 6, lx: 0.1, ly: 0.9, lp: -30 }, hit: { hnod: 14, hx: 0.06 }, thru: { lx: 0.84 } },
  air: { ant: { lx: 0.1, ly: 1.6, lp: 20 }, hit: { hx: 0.04 } } });

// bat: bunt. Both hands on the wood, shoved forward, eyes on the ball
const bunt: P = { twist: -44, crouch: 0.34, lean: 15, hnod: 10, lp: 16, ly: 1.2, lz: 0.0, rx: 0.4, ry: 1.12, rz: 0.26, rp: 16 };
const bat = three('bat', { r: 0.78, antT: 0.5,
  ant: { twist: -30, crouch: 0.4, lean: 2, hnod: 10, lx: 0.3, ly: 1.26, lz: -0.05, lp: 40, rx: 0.02, ry: 1.2, rz: 0.3, rp: 40 },
  hit: bunt, thru: { lx: 0.84, rx: 0.46, lean: 17 },
  rec: [{ t: 2.5, p: { twist: -34, crouch: 0.3, lean: 6, lx: 0.44, ly: 1.24, lz: -0.05, lp: 34, rx: 0.1, ry: 1.16, rz: 0.3, rp: 36 } }],
  low: { ant: { lx: 0.3, ly: 0.74, lz: -0.05, lp: 10, rx: 0.02, ry: 0.7, rz: 0.3, rp: 10 }, hit: { twist: -44, lx: 0.72, ly: 0.36, lz: 0, lp: -6, rx: 0.34, ry: 0.4, rz: 0.26, rp: -6, hnod: 16 }, thru: { lx: 0.78, rx: 0.4 } },
  air: { ant: { lx: 0.2, ly: 1.5, lz: -0.05, lp: 60 }, hit: { lp: -36 } } });

// sword: nothing moves but the wrist
const sword = three('sword', { r: 0.8, antT: 0.5, face: 'neutral',
  ant: { twist: -40, lean: 6, lx: 0.44, ly: 1.3, lz: -0.2, lp: 62 },
  hit: { twist: -52, lean: 8, crouch: 0.14, x: 0.02, mx: 0, hx: 0, ly: 1.2, lp: -4 }, thru: { ly: 1.12, lp: -22 },
  rec: [{ t: 2.6, p: { ...RS, twist: -50, lean: 8, lx: 0.78, ly: 1.1, lz: -0.08, lp: -24 } }],
  low: { ant: { lx: 0.4, ly: 0.8, lp: 40 }, hit: { lean: 17, twist: -50, hnod: 4, ly: 0.46, lp: -18 }, thru: { ly: 0.38, lp: -26 } },
  air: { ant: { lx: 0.3, ly: 1.5, lp: 80 }, hit: { lean: 16, lp: -50 } } });

// pan: a small bonk from above, and it bounces
const pan = three('pan', { r: 0.76, antT: 0.55, face: [[0, 'effort'], [1, 'grin']],
  ant: { twist: -56, lean: -7, crouch: 0.1, lx: 0.22, ly: 1.74, lz: -0.2, lp: 112 },
  hit: { lean: 16, crouch: 0.3, hnod: 8, ly: 1.32, lp: -6 }, thru: { ly: 1.24, lp: -14 },
  rec: [{ t: 2.3, p: { ...RS, twist: -66, lean: 9, lx: 0.66, ly: 1.5, lz: -0.1, lp: 34 }, e: 'out' }, { t: 2.65, p: { ...RS, lean: 6, lx: 0.5, ly: 1.2, lp: 20 } }],
  low: { ant: { lx: 0.3, ly: 1.2, lp: 100, lean: 6 }, hit: { ly: 0.42, lp: -14 }, thru: { ly: 0.34, lp: -20 }, rec: [{ t: 2.3, p: { ...RC, lean: 20, lx: 0.64, ly: 0.62, lp: 20 }, e: 'out' }] },
  air: { ant: { lx: 0.1, ly: 1.8, lp: 110 }, hit: { ly: 0.66, lp: -30 } } });

// fish: a slap across, from the far side towards the camera, nose in the air
const fish = three('fish', { r: 0.84, antT: 0.45, face: 'smug',
  ant: { twist: -20, lean: -2, hnod: -10, lx: 0.16, ly: 1.34, lz: -0.62, lp: 30, lw: -110 },
  hit: { lean: 8, hnod: -10, htilt: 8, x: 0.02, ly: 1.22, lz: -0.06, lp: 2, lw: -12 }, thru: { lx: 0.74, lz: 0.16, lw: 40 },
  rec: [{ t: 2.4, p: { ...RS, twist: -84, lean: 4, hnod: -12, lx: 0.4, ly: 1.2, lz: 0.4, lp: 10, lw: 100 }, e: 'out' }],
  low: { ant: { lx: 0.16, ly: 0.7, lz: -0.62, lp: 0, lw: -110 }, hit: { lw: -12, lp: -8 }, thru: { lx: 0.68, lz: 0.16, lw: 40 } },
  air: { ant: { lx: 0.1, ly: 1.4, lz: -0.6, lp: 0, lw: -110 }, hit: { lw: -10 }, thru: { lw: 20 } } });

// cane: straight poke with a twist of the wrist; low: hooks the ankle and pulls
const cane = three('cane', { r: 0.9, antT: 0.5,
  ant: { twist: -14, lean: -4, crouch: 0.3, lx: 0.06, ly: 1.16, lz: -0.34, lp: 0, lr: -120 },
  hit: { lr: 60 }, thru: { lx: 0.96, lr: 90 },
  low: { ant: { lx: 0.3, ly: 0.8, lp: -30 }, hit: { lx: 0.96, ly: 0.36, lp: -4 }, thru: { lx: 0.7, lean: 14 }, rec: [{ t: 2.4, p: { ...RC, lean: 4, lx: 0.3, ly: 0.5, lp: 0 }, e: 'out' }] },
  air: { hit: { lp: -50 } } });

// tree: far too heavy for one hand; he leans away from it
const tree = three('tree', { r: 0.74, antT: 0.6, face: [[0, 'effort'], [2, 'pain']],
  ant: { twist: -20, lean: 12, crouch: 0.45, bsq: 0.1, lx: 0.0, ly: 1.1, lz: -0.3, lp: 6, rx: -0.2, ry: 1.02, rz: 0.3, rp: 100 },
  hit: { twist: -60, lean: -12, crouch: 0.3, bsq: 0.1, bx: 0.1, mx: 0, hx: -0.08, ly: 1.14, lp: 0, rx: 0.3, ry: 1.08, rz: 0.2, rp: 100 }, thru: { lx: 0.8 },
  rec: [{ t: 2.4, p: { ...RS, twist: -50, lean: 20, crouch: 0.4, hx: 0.08, lx: 0.7, ly: 0.7, lz: -0.1, lp: -24 } }, { t: 2.75, p: { ...RS, lean: 8, lx: 0.4, ly: 1.0, lp: 30 } }],
  low: { ant: { lx: 0.0, ly: 0.6, lp: 0, lean: 26 }, hit: { lean: 2, bx: 0.08, hx: -0.06, lx: 0.7, ly: 0.36, lp: -4 }, thru: { lx: 0.76 } },
  air: { ant: { lx: 0.0, ly: 1.5, lp: 30 }, hit: { lean: 10, hx: -0.08, lp: -40 } } });

// glove: a boxer's jab, chin tucked; the spring wobbles afterwards
const glove = three('glove', { r: 1.08, antT: 0.55,
  ant: { twist: -10, lean: -2, crouch: 0.4, hnod: 12, hy: -0.03, lx: 0.14, ly: 1.16, lz: -0.34, lp: 0 },
  hit: { twist: -84, lean: 14, crouch: 0.3, hnod: 14, hy: -0.03, hx: 0.02, ly: 1.14 }, thru: { lx: 1.02, lean: 8, x: 0.0 },
  rec: [{ t: 2.3, p: { ...RS, lean: -4, crouch: 0.3, lx: 0.7, ly: 1.24, lz: -0.1, lp: 14 }, e: 'out' }, { t: 2.55, p: { ...RS, lean: 2, lx: 0.46, ly: 1.08, lp: -10 } }, { t: 2.8, p: { ...RS, lx: 0.5, ly: 1.18, lp: 70 } }],
  low: { ant: { lx: 0.14, ly: 0.6, lp: -10 }, thru: { lx: 0.96 } },
  air: { hit: { lx: 0.9, ly: 0.62 } } });

// chicken: held out by the legs with two fingers; he does not look
const chicken = three('chicken', { r: 0.82, face: 'sad',
  ant: { twist: -40, hturn: 50, hnod: -8, lx: 0.4, ly: 1.5, lz: -0.2, lp: -50 },
  hit: { twist: -60, lean: 4, crouch: 0.12, x: 0.0, mx: 0, hx: -0.03, hturn: 66, hnod: -10, ly: 1.32, lp: -16 }, thru: { ly: 1.24, lp: -34 },
  rec: [{ t: 2.5, p: { ...RS, hturn: 50, lx: 0.6, ly: 1.2, lz: -0.2, lp: -80 } }],
  low: { ant: { hturn: 50, lx: 0.4, ly: 0.9, lp: -60 }, hit: { lean: 16, hturn: 66, ly: 0.52, lp: -30 }, thru: { ly: 0.46, lp: -44 } },
  air: { ant: { hturn: 50, lx: 0.4, ly: 1.2, lp: -60 }, hit: { lean: 12, hturn: 60, lp: -70 } } });

// chainsaw: two hits at f 7 and 9; the little saw still shakes the whole snowman
function trim(id: string, base: 'stand' | 'crouch' | 'air', R: P, ant: P, a: P, dy: number): Clip {
  const j = (p: P, n: number): P => ({ ...R, ...p, y: n * 0.012, hy: (base === 'stand' ? 0 : 0) + n * 0.03, roll: n * 2 });
  return { id, base, face: [[0, 'effort'], [1, 'shock']], keys: [
    { t: 0, p: {} }, { f: 3, p: j(ant, 1) }, { f: 5, p: j(ant, -1), e: 'lin' },
    { f: 7, p: j(a, 0), e: 'in' }, { f: 8, p: j({ ...a, ly: a.ly! + dy, lp: a.lp! + 10 }, 1), e: 'lin' },
    { f: 9, p: j({ ...a, lx: a.lx! + 0.05, ly: a.ly! - dy, lp: a.lp! - 10 }, -1), e: 'lin' }, { f: 10, p: j({ ...a, lx: a.lx! + 0.05 }, 1), e: 'lin' },
    { t: 2.5, p: { ...R, lean: a.lean! * 0.5, lx: 0.4, ly: a.ly! - 0.1, lz: -0.2, lp: -20 } }, { t: 3, p: {} } ] };
}
const chainsaw = [
  trim('l.chainsaw.st', 'stand', RS, { twist: -30, lean: 4, crouch: 0.3, lx: 0.3, ly: 1.1, lz: -0.2, lp: 20 }, { twist: -70, lean: 2, crouch: 0.15, x: 0.06, bx: -0.06, hx: -0.08, lx: 0.86, ly: 1.17, lz: -0.08, lp: 2 }, 0.07),
  trim('l.chainsaw.cr', 'crouch', RC, { lean: 10, lx: 0.3, ly: 0.6, lz: -0.2, lp: 0 }, { twist: -66, lean: 16, x: 0.05, hx: -0.06, lx: 0.82, ly: 0.38, lz: -0.08, lp: -8 }, 0.05),
  trim('l.chainsaw.air', 'air', RA, { lean: -4, crouch: 0.5, lx: 0.2, ly: 1.4, lz: -0.2, lp: 30 }, { twist: -66, lean: 22, crouch: 0.15, hx: -0.08, lx: 0.66, ly: 0.74, lz: -0.1, lp: -44 }, 0.06),
];

export default [...twig, ...bat, ...chainsaw, ...sword, ...pan, ...fish, ...cane, ...tree, ...glove, ...chicken] satisfies Clip[];
