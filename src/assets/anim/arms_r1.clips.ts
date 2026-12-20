// Right arm (heavy): twig, bat, chainsaw, sword, pan. Attack clips in phase units: t 1 = contact.
import type { Clip, Key } from '../../render/anim.ts';
import { BASES, type Channel, type PartialPose } from '../../render/pose.ts';
type P = PartialPose;

/** contact at t 1, still pushing through the hit box at the end of the active frames, follow-through early in the recovery */
export const sw = (c: P, f: P, base: keyof typeof BASES = 'stand', k = 0.3, tf = 2.4): Key[] => {
  const b = BASES[base], m: P = {};
  for (const ch of new Set([...Object.keys(c), ...Object.keys(f)]) as Set<Channel>) m[ch] = (c[ch] ?? b[ch]) + ((f[ch] ?? b[ch]) - (c[ch] ?? b[ch])) * k;
  return [{ t: 1, p: c, e: 'in' }, { t: 2, p: m, e: 'lin' }, { t: tf, p: f, e: 'out' }];
};

export const lback: P = { lx: -0.28, ly: 0.95, lz: -0.5, lp: 150 };          // left arm thrown back as counterweight

// ================= twig: bare hands, frantic =================
const twigSt: Clip = { id: 'r.twig.st', face: [[0, 'effort'], [1, 'angry'], [2.2, 'dizzy']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { twist: -88, lean: -16, crouch: 0.3, bx: 0.08, mx: -0.06, hx: -0.1, hnod: -6, rx: -0.6, ry: 1.4, rz: 0.4, rp: 150, lx: 0.6, ly: 1.25, lz: -0.2, lp: 20 } },       // fist far behind, aims with the other
  ...sw({ ...lback, twist: 64, lean: 22, crouch: 0.2, x: 0.12, bx: -0.05, mx: 0.07, hx: 0.1, hnod: -6, rx: 1.14, ry: 1.08, rz: 0.1, rp: 0, rw: -8 }, { ...lback, twist: 100, lean: 28, spin: 26, crouch: 0.2, hx: 0.14, hnod: 14, rx: 0.5, ry: 0.86, rz: -0.55, rp: -30, rw: -90, lx: -0.45, ly: 1.15 }, 'stand'),         // almost turns himself round
  { t: 2.5, p: { twist: 10, lean: -4, spin: -6, hx: -0.06, roll: 4, rx: 0.3, ry: 0.9, rz: 0.4, rp: 40, lx: 0.4, ly: 1.2 } },
  { t: 3, p: {} } ] };
const twigCr: Clip = { id: 'r.twig.cr', base: 'crouch', face: [[0, 'effort'], [1, 'angry']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { twist: -66, lean: 28, bsq: 0.28, msq: 0.16, hy: -0.04, hnod: 20, rx: 0.1, ry: 0.16, rz: 0.5, rp: -40, lx: 0.45, ly: 0.5 } },      // fist on the floor
  ...sw({ crouch: 0, y: 0.14, twist: 44, lean: -6, bsq: -0.24, msq: -0.16, by: -0.1, hy: 0.08, hnod: -30, rx: 0.52, ry: 2.05, rz: 0.08, rp: 90, lx: -0.1, ly: 0.8, lz: -0.5, lp: -70 }, { crouch: 0, y: 0.24, twist: 76, lean: -12, spin: 30, bsq: -0.1, by: -0.04, hnod: -36, rx: 0.34, ry: 2.1, rz: 0, rp: 100, lx: -0.2, ly: 0.9, lz: -0.5, lp: -70 }, 'crouch'),
  { t: 2.6, p: { bsq: 0.22, msq: 0.12, lean: 18, hnod: 12, rx: 0.3, ry: 0.9, rp: 60, lx: 0.5, ly: 0.8 }, e: 'in' },
  { t: 3, p: {} } ] };
const up2: P = { crouch: 0, lean: -22, twist: -72, bx: 0.08, bsq: -0.12, msq: -0.1, hx: -0.06, hnod: -16, lx: -0.15, ly: 1.98, lz: -0.3, lp: 110, rx: -0.2, ry: 1.98, rz: 0.4, rp: 115 };
const twigFw: Clip = { id: 'r.twig.fw', face: [[0, 'effort'], [0.6, 'angry']], keys: [
  { t: 0, p: {} },
  { t: 0.28, p: { crouch: 0.6, lean: 16, bsq: 0.12, lx: 0.35, ly: 0.75, lp: 0, rx: 0.3, ry: 0.7, rp: 10 } },
  { t: 0.62, p: up2, e: 'out' },                                                   // both branches straight up: the readable overhead
  { t: 0.9, p: { ...up2, lean: -27, lx: -0.25, rx: -0.3, hx: -0.1, roll: 2 } },
  ...sw({ x: 0.1, lean: 36, twist: -40, crouch: 0.4, bsq: 0.1, bx: -0.06, mx: 0.05, hx: 0.1, hnod: 20, lx: 1.02, ly: 1.02, lz: -0.14, lp: -30, rx: 1.04, ry: 0.96, rz: 0.14, rp: -30 }, { lean: 46, twist: -38, crouch: 0.55, hx: 0.12, hnod: 30, lx: 0.86, ly: 0.42, lz: -0.2, lp: -65, rx: 0.9, ry: 0.38, rz: 0.2, rp: -65 }, 'stand'),
  { t: 2.55, p: { lean: 18, crouch: 0.3, lx: 0.5, ly: 0.8, lp: 10, rx: 0.3, ry: 0.7, rp: 20 } },
  { t: 3, p: {} } ] };
const twigAir: Clip = { id: 'r.twig.air', base: 'air', face: 'angry', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { twist: -70, lean: -16, crouch: 0.55, rx: -0.15, ry: 1.95, rz: 0.3, rp: 115, lx: 0.1, ly: 1.85, lz: -0.2, lp: 100, hnod: -8 } },
  ...sw({ twist: 44, lean: 36, flip: 14, crouch: 0, by: -0.06, bsq: -0.1, hnod: 10, rx: 0.86, ry: 0.36, rz: 0.1, rp: -50, lx: -0.3, ly: 1.4, lz: -0.4, lp: 140 }, { twist: 70, lean: 46, flip: 24, crouch: 0.1, hnod: 16, rx: 0.6, ry: 0.1, rz: 0, rp: -80, lx: -0.35, ly: 1.5, lz: -0.4, lp: 150 }, 'air'),
  { t: 3, p: {} } ] };
const slA = (ry: number): P => ({ lean: 22, twist: 38, crouch: 0.2, x: 0.05, mx: 0.04, hx: 0.06, rx: 1.1, ry, rz: 0.08, rp: 10, lx: 0.15, ly: 1.0, lz: -0.35, lp: 120 });
const slB = (ly: number): P => ({ lean: 17, twist: -78, crouch: 0.25, mx: -0.02, hx: 0.01, lx: 1.06, ly, lz: -0.05, lp: 0, rx: 0.08, ry: 1.2, rz: 0.4, rp: 120 });
const twigSp: Clip = { id: 'r.twig.sp', face: [[0, 'effort'], [1, 'angry']], keys: [
  { t: 0, p: {} },
  { f: 6, p: { twist: -55, lean: -8, crouch: 0.35, rx: -0.2, ry: 1.1, rp: 120, lx: 0.2, ly: 1.2 } },
  { f: 10, p: slA(1.3), e: 'in' }, { f: 12, p: slB(1.0), e: 'lin' }, { f: 14, p: slA(0.95), e: 'lin' }, { f: 16, p: slB(1.38), e: 'lin' },
  { f: 18, p: slA(1.42), e: 'lin' }, { f: 20, p: slB(0.9), e: 'lin' }, { f: 22, p: slA(1.02), e: 'lin' }, { f: 24, p: slB(1.3), e: 'lin' },
  { f: 26, p: slA(1.32), e: 'lin' }, { f: 28, p: slB(1.05), e: 'lin' },
  { f: 30, p: { twist: -90, lean: -14, crouch: 0.3, bx: 0.08, hx: -0.1, rx: -0.5, ry: 1.45, rz: 0.4, rp: 150, lx: 0.6, ly: 1.2, lp: 20 }, e: 'out' },     // the last one is wound up properly
  { f: 33, p: { ...lback, twist: 68, lean: 26, crouch: 0.2, x: 0.12, hx: 0.1, mx: 0.06, rx: 1.15, ry: 1.08, rz: 0.1, rp: 0, hnod: -6 }, e: 'in' },
  { f: 38, p: { ...lback, twist: 100, lean: 28, spin: 20, hx: 0.12, rx: 0.5, ry: 0.9, rz: -0.5, rp: -30, rw: -90 }, e: 'out' },
  { t: 3, p: {} } ] };

// ================= bat: baseball =================
const stance: P = { twist: -84, lean: -9, crouch: 0.35, bx: 0.05, mx: -0.05, hx: -0.08, hturn: 40, hnod: 4, rx: -0.38, ry: 1.36, rz: 0.38, rp: 70, rw: 150, lx: -0.32, ly: 1.26, lz: 0.22, lp: 80 };
const load: P = { ...stance, twist: -100, lean: -13, crouch: 0.45, bx: 0.12, rx: -0.5, ry: 1.3, rp: 45, rw: 172, lx: -0.42, ly: 1.2 };       // hips go first
const drive: P = { twist: 56, lean: 19, crouch: 0.28, x: 0.1, bx: -0.03, mx: 0.06, hx: 0.08, hturn: 0, hnod: 6, rx: 0.86, ry: 1.15, rz: 0.1, rp: 0, rw: 0, lx: 0.7, ly: 1.1, lz: 0.02, lp: 0 };
const wrap: P = { twist: 112, lean: 12, crouch: 0.1, spin: 16, bsq: -0.05, hx: 0.04, hturn: -10, rx: 0.08, ry: 1.46, rz: -0.5, rp: 25, rw: -165, lx: 0.0, ly: 1.4, lz: -0.45, lp: 60 };
const batSt: Clip = { id: 'r.bat.st', face: [[0, 'effort'], [2, 'neutral']], keys: [
  { t: 0, p: {} },
  { t: 0.5, p: stance },
  { t: 0.86, p: load },
  ...sw(drive, wrap, 'stand'),
  { t: 2.55, p: { twist: 50, lean: 2, hx: -0.04, rx: 0.2, ry: 1.3, rz: -0.2, rp: 70, rw: -90, lx: 0.2, ly: 1.2, lz: -0.3 } },
  { t: 3, p: {} } ] };
const batCr: Clip = { id: 'r.bat.cr', base: 'crouch', face: [[0, 'effort'], [2, 'smug']], keys: [
  { t: 0, p: {} },
  { t: 0.62, p: { twist: -84, lean: 22, crouch: 0.9, hnod: 26, hturn: 30, rx: -0.42, ry: 1.5, rz: 0.3, rp: 135, lx: -0.36, ly: 1.42, lz: 0.2, lp: 90, bx: 0.04 } },      // backswing, eyes on the ball
  { t: 1, p: { twist: 24, lean: 14, crouch: 0.6, hnod: 20, hturn: 30, mx: 0.04, rx: 0.56, ry: 0.68, rz: 0.14, rp: -18, lx: 0.44, ly: 0.74, lz: 0.05, lp: 0 }, e: 'in' },
  { t: 1.5, p: { twist: 70, lean: 0, crouch: 0.25, hnod: -4, rx: 0.72, ry: 1.5, rz: 0.0, rp: 62, lx: 0.56, ly: 1.42, lz: -0.1, lp: 40 }, e: 'lin' },
  { t: 2, p: { twist: 104, lean: -14, crouch: 0, bsq: -0.14, hnod: -30, hx: -0.04, rx: 0.2, ry: 1.95, rz: -0.25, rp: 140, lx: 0.1, ly: 1.85, lz: -0.3, lp: 100 }, e: 'out' },   // club over the shoulder
  { t: 2.5, p: { twist: 60, lean: -8, crouch: 0.1, hnod: -22, rx: 0.1, ry: 1.7, rz: -0.2, rp: 150, lx: 0.42, ly: 1.62, lz: -0.02, lp: 0, lw: 60 } },     // shades his eyes, watches it fly
  { t: 3, p: {} } ] };
const batFw: Clip = { id: 'r.bat.fw', face: [[0, 'smug'], [0.45, 'effort'], [1, 'angry'], [2.5, 'dizzy']], keys: [
  { t: 0, p: {} },
  { t: 0.26, p: { twist: 6, lean: -8, crouch: 0, bsq: -0.06, hnod: -16, rx: 0.86, ry: 1.78, rz: 0.2, rp: 42, lx: 0.1, ly: 0.92, lz: -0.4, lp: -40 }, e: 'out' },      // calls his shot
  { t: 0.36, p: { twist: 6, lean: -9, crouch: 0, bsq: -0.06, hnod: -18, rx: 0.9, ry: 1.82, rz: 0.2, rp: 44, lx: 0.1, ly: 0.92, lz: -0.4, lp: -40 } },
  { t: 0.6, p: { ...stance, crouch: 0.45, ry: 1.46, rp: 78 } },                    // held while charging
  { t: 0.72, p: { ...stance, crouch: 0.5, ry: 1.5, rp: 92, rw: 140, lean: -11 } },     // bat wiggle
  { t: 0.88, p: { ...load, crouch: 0.55, bx: 0.14 } },
  { t: 1, p: { ...drive, twist: 62, lean: 23, x: 0.15, rx: 0.92, hx: 0.1, mx: 0.08, crouch: 0.32 }, e: 'in' },
  { t: 2, p: { ...drive, spin: 34, twist: 84, lean: 18, x: 0.15, rx: 0.92, rw: -24, lx: 0.6, hx: 0.08 }, e: 'lin' },
  { t: 2.22, p: { spin: 200, twist: 96, lean: 6, crouch: 0.1, rx: 0.86, ry: 1.2, rz: 0.1, rp: 6, rw: -70, lx: -0.3, ly: 1.2, lz: -0.6, lp: 0, hx: -0.06, roll: -5 }, e: 'lin' },   // the bat carries him round
  { t: 2.5, p: { spin: 360, twist: 30, lean: 4, crouch: 0.2, rx: 0.5, ry: 0.9, rz: 0.4, rp: 10, rw: -30, lx: 0.2, ly: 1.1, lz: -0.5, hx: -0.04, roll: 5 }, e: 'out' },
  { t: 2.501, p: { spin: 0, twist: 30, lean: 4, crouch: 0.2, rx: 0.5, ry: 0.9, rz: 0.4, rp: 10, rw: -30, lx: 0.2, ly: 1.1, lz: -0.5, hx: -0.04, roll: 5 }, e: 'hold' },
  { t: 2.75, p: { lean: -5, roll: -4, hx: 0.06, htilt: 10, rx: 0.2, ry: 0.8, rp: 30, ly: 1.0 } },
  { t: 3, p: {} } ] };
const batAir: Clip = { id: 'r.bat.air', base: 'air', face: 'angry', keys: [
  { t: 0, p: {} },
  { t: 0.62, p: { twist: -72, lean: -20, crouch: 0.5, hnod: -8, rx: -0.3, ry: 1.92, rz: 0.3, rp: 150, lx: -0.14, ly: 1.86, lz: 0.12, lp: 100 } },
  ...sw({ twist: 30, lean: 36, flip: 12, crouch: 0, bsq: -0.1, by: -0.05, hnod: 14, rx: 0.8, ry: 0.58, rz: 0.1, rp: -35, lx: 0.62, ly: 0.64, lz: 0, lp: -30 }, { twist: 50, lean: 48, flip: 22, crouch: 0.2, hnod: 22, rx: 0.5, ry: 0.2, rz: 0, rp: -85, lx: 0.4, ly: 0.3, lz: -0.1, lp: -60 }, 'air'),
  { t: 3, p: {} } ] };
const batSp: Clip = { id: 'r.bat.sp', face: [[0, 'neutral'], [0.8, 'effort'], [2.3, 'smug']], keys: [
  { t: 0, p: {} },
  { t: 0.2, p: { crouch: 0.45, lean: 12, hnod: 16, lx: 0.42, ly: 0.72, lz: -0.1, lp: 0, rx: 0.0, ry: 1.0, rp: 80, msq: -0.05 } },                          // takes a snowball
  { t: 0.48, p: { crouch: 0, lean: -5, twist: -64, bsq: -0.06, hnod: -26, lx: 0.52, ly: 1.8, lz: -0.1, lp: 90, rx: -0.3, ry: 1.32, rz: 0.4, rp: 70, rw: 150 }, e: 'out' },   // tosses it up, watches it
  { t: 0.84, p: { ...load, hnod: -12, lx: 0.3, ly: 1.3, lz: -0.2 } },
  ...sw({ ...drive, lean: 16, ry: 1.2, rp: 8, x: 0.08 }, { ...wrap, lx: 0.2, ly: 1.0, lz: -0.4 }, 'stand'),
  { t: 2.5, p: { twist: 40, lean: -7, hnod: -14, rx: 0.1, ry: 1.0, rz: 0.5, rp: -60, lx: 0.44, ly: 1.62, lz: -0.02, lp: 0, lw: 60 } },                     // bat down, hand over the eyes
  { t: 3, p: {} } ] };

// ================= chainsaw: the machine is in charge =================
const sawOut: P = { twist: 34, lean: -6, crouch: 0.05, x: 0.12, bx: -0.12, mx: -0.05, hx: -0.15, hnod: -12, bsq: -0.06, rx: 0.94, ry: 1.14, rz: 0.1, rp: 4, lx: 0.66, ly: 1.2, lz: 0.08, lp: 0 };
const sawSt: Clip = { id: 'r.chainsaw.st', face: [[0, 'effort'], [1, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.5, p: { twist: -72, lean: 10, crouch: 0.4, hnod: 10, rx: -0.2, ry: 0.86, rz: 0.48, rp: 15, lx: -0.05, ly: 1.0, lz: 0.3, lp: 60 } },
  { t: 0.8, p: { twist: -76, lean: 8, crouch: 0.44, hnod: 8, y: 0.015, hy: 0.03, rx: -0.24, ry: 0.9, rz: 0.48, rp: 22, lx: -0.08, ly: 1.04, lz: 0.3, lp: 60 } },
  { f: 11, p: sawOut, e: 'in' },                                           // the saw leaves, he hangs on
  { f: 12, p: { ...sawOut, y: 0.02, hy: 0.04, ry: 1.2, roll: 2 }, e: 'lin' }, { f: 13, p: { ...sawOut, hy: -0.02, ry: 1.1, roll: -2, rx: 0.97 }, e: 'lin' },
  { f: 14, p: { ...sawOut, rx: 0.98, ry: 1.06, rp: -6, hx: -0.1, x: 0.14 }, e: 'lin' },
  { f: 15, p: { ...sawOut, y: 0.02, hy: 0.04, ry: 1.14, roll: 2, x: 0.14 }, e: 'lin' }, { f: 16, p: { ...sawOut, hy: -0.02, ry: 1.24, roll: -2, x: 0.15 }, e: 'lin' },
  { f: 17, p: { ...sawOut, rx: 1.0, ry: 1.22, rp: 10, hx: -0.06, x: 0.16 }, e: 'lin' },
  { f: 19, p: { ...sawOut, rx: 0.98, ry: 1.1, rp: 0, y: 0.02, hx: -0.02 }, e: 'lin' },
  { t: 2.2, p: { lean: 28, twist: 10, crouch: 0.4, hx: 0.1, hnod: 22, rx: 0.82, ry: 0.42, rz: 0.15, rp: -35, lx: 0.56, ly: 0.6, lz: 0.05, lp: -30 }, e: 'in' },      // dead weight pulls his arms down
  { t: 2.65, p: { lean: -6, crouch: 0.2, rx: 0.36, ry: 0.8, rp: 40, lx: 0.3, ly: 0.9 } },
  { t: 3, p: {} } ] };
const cord: P = { lean: 25, twist: -22, hnod: 24, rx: 0.62, ry: 0.36, rz: 0.2, rp: 8, lx: 0.56, ly: 0.48, lz: 0.1, lp: 0 };
const sawCr: Clip = { id: 'r.chainsaw.cr', base: 'crouch', face: [[0, 'effort'], [0.5, 'angry'], [1, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.3, p: cord },
  { t: 0.52, p: { ...cord, lean: 6, twist: -58, hnod: 8, lx: -0.1, ly: 1.05, lz: -0.2, lp: 100 }, e: 'in' },        // first pull: nothing
  { t: 0.76, p: { ...cord, lean: 28 } },
  { f: 11, p: { lean: -8, twist: -82, crouch: 0.6, hx: -0.08, hnod: -8, lx: -0.48, ly: 1.5, lz: -0.3, lp: 120, rx: 0.66, ry: 0.72, rz: 0.15, rp: 48 }, e: 'in' },   // second pull: it rears up
  { f: 12, p: { lean: -10, twist: -82, crouch: 0.5, hx: -0.08, hnod: -8, y: 0.02, lx: -0.5, ly: 1.46, lz: -0.3, lp: 120, rx: 0.68, ry: 0.92, rz: 0.15, rp: 60 }, e: 'lin' },
  { f: 14, p: { lean: -16, twist: -70, crouch: 0.3, hx: -0.1, hy: 0.05, hnod: -16, y: 0.03, lx: -0.5, ly: 1.4, lz: -0.3, lp: 130, rx: 0.7, ry: 1.18, rz: 0.12, rp: 76 }, e: 'lin' },
  { t: 2, p: { lean: -22, twist: -50, crouch: 0.2, hx: -0.12, hnod: -20, lx: -0.3, ly: 1.2, lz: -0.4, lp: 100, rx: 0.5, ry: 1.46, rz: 0.12, rp: 100 }, e: 'out' },
  { t: 2.6, p: { ...cord, lean: 22, lx: 0.3, ly: 0.6 }, e: 'in' },
  { t: 3, p: {} } ] };
const sawUp: P = { twist: -62, lean: -22, crouch: 0.2, bx: 0.08, bsq: 0.08, hx: -0.1, hnod: -10, rx: -0.26, ry: 2.0, rz: 0.25, rp: 116, lx: -0.2, ly: 1.9, lz: 0.15, lp: 100 };
const sawFw: Clip = { id: 'r.chainsaw.fw', face: [[0, 'effort'], [0.7, 'shock'], [1, 'angry']], keys: [
  { t: 0, p: {} },
  { t: 0.3, p: { twist: -40, lean: 6, crouch: 0.4, bsq: 0.1, rx: 0.3, ry: 1.4, rz: 0.25, rp: 60, lx: 0.26, ly: 1.3, lz: 0.12, lp: 60 } },      // heaves it up
  { t: 0.66, p: sawUp, e: 'out' },
  { t: 0.9, p: { ...sawUp, lean: -29, rp: 128, rx: -0.36, roll: 3, hx: -0.14, bx: 0.11 } },                                                 // it is pulling him over backwards
  ...sw({ twist: 12, lean: 31, crouch: 0.3, x: 0.1, bx: -0.05, hx: 0.1, hnod: 12, rx: 0.86, ry: 1.22, rz: 0.1, rp: -20, lx: 0.6, ly: 1.24, lz: 0.05, lp: -10 }, { twist: 16, lean: 47, crouch: 0.6, hx: 0.14, hnod: 30, rx: 0.92, ry: 0.3, rz: 0.1, rp: -32, lx: 0.7, ly: 0.4, lz: 0.05, lp: -30 }, 'stand'),           // saw in the floor
  { t: 2.3, p: { twist: 10, lean: 30, crouch: 0.5, bx: -0.08, hx: 0.04, rx: 0.9, ry: 0.32, rz: 0.1, rp: -30, lx: 0.7, ly: 0.42, lz: 0.05, lp: -30 } },                // tugs
  { t: 2.5, p: { twist: 16, lean: 44, crouch: 0.6, hx: 0.12, rx: 0.92, ry: 0.3, rz: 0.1, rp: -32, lx: 0.7, ly: 0.4, lz: 0.05, lp: -30 } },
  { t: 2.75, p: { lean: -10, crouch: 0.1, bx: -0.06, hx: -0.08, rx: 0.4, ry: 1.0, rp: 50, lx: 0.3, ly: 1.0 }, e: 'in' },                                              // pops free
  { t: 3, p: {} } ] };
const sawAir: Clip = { id: 'r.chainsaw.air', base: 'air', face: 'shock', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: -12, crouch: 0.5, rx: 0.1, ry: 1.82, rz: 0.2, rp: 92, lx: 0.04, ly: 1.72, lz: 0.1, lp: 90 } },
  { f: 9, p: { flip: 20, lean: 30, crouch: 0, bsq: -0.1, hx: -0.12, hnod: -10, rx: 0.76, ry: 0.5, rz: 0.1, rp: -50, lx: 0.5, ly: 0.62, lz: 0.05, lp: -40 }, e: 'in' },
  { f: 11, p: { flip: 24, lean: 33, crouch: 0, bsq: -0.1, hx: -0.14, hy: 0.04, hnod: -10, roll: 3, rx: 0.74, ry: 0.46, rz: 0.1, rp: -56, lx: 0.5, ly: 0.58, lz: 0.05, lp: -40 }, e: 'lin' },
  { f: 13, p: { flip: 28, lean: 35, crouch: 0, bsq: -0.12, hx: -0.14, hnod: -10, roll: -3, rx: 0.7, ry: 0.34, rz: 0.1, rp: -66, lx: 0.48, ly: 0.46, lz: 0.05, lp: -50 }, e: 'lin' },
  { t: 2, p: { flip: 30, lean: 38, crouch: 0.1, hx: -0.08, rx: 0.66, ry: 0.3, rz: 0.1, rp: -72, lx: 0.44, ly: 0.42, lz: 0.05, lp: -50 }, e: 'out' },
  { t: 3, p: {} } ] };
const drag = (ry: number, rp: number, roll: number): P => ({ twist: 30, lean: -17, crouch: 0, x: 0.1, bx: -0.17, bsq: -0.08, mx: -0.05, hx: -0.18, hnod: -18, roll, rx: 1.0, ry, rz: 0.1, rp, lx: 0.74, ly: ry + 0.05, lz: 0.05, lp: 0 });
const sawSp: Clip = { id: 'r.chainsaw.sp', face: [[0, 'effort'], [1, 'shock'], [2.2, 'dizzy']], keys: [
  { t: 0, p: {} },
  { t: 0.55, p: { twist: -62, lean: 14, crouch: 0.55, hnod: 12, rx: 0.2, ry: 0.7, rz: 0.4, rp: 10, lx: 0.16, ly: 0.86, lz: 0.2, lp: 40 } },
  { f: 13, p: drag(1.0, 0, 0), e: 'in' }, { f: 16, p: drag(1.12, 8, 3), e: 'lin' }, { f: 19, p: drag(0.92, -6, -3), e: 'lin' }, { f: 22, p: drag(1.08, 6, 3), e: 'lin' },
  { f: 25, p: drag(1.14, 10, -3), e: 'lin' }, { f: 28, p: drag(0.9, -8, 3), e: 'lin' }, { f: 31, p: drag(1.02, 0, -3), e: 'lin' },
  { f: 36, p: { twist: 10, lean: 22, crouch: 0.6, hx: 0.06, hnod: 14, rx: 0.74, ry: 0.5, rz: 0.1, rp: -32, lx: 0.5, ly: 0.6, lz: 0.05, lp: -20 } },      // the saw dips
  { f: 40, p: { twist: 40, lean: -20, crouch: 0, y: 0.05, bsq: -0.12, hx: -0.1, hnod: -26, rx: 0.78, ry: 1.36, rz: 0.1, rp: 48, lx: 0.56, ly: 1.4, lz: 0.05, lp: 40 }, e: 'in' },   // and rips upward
  { f: 46, p: { twist: 50, lean: -26, crouch: 0, hx: -0.12, hnod: -30, rx: 0.4, ry: 1.9, rz: 0.1, rp: 100, lx: 0.3, ly: 1.8, lz: 0.05, lp: 90 }, e: 'out' },
  { t: 2.6, p: { lean: 20, crouch: 0.5, hnod: 18, rx: 0.6, ry: 0.4, rp: -20, lx: 0.4, ly: 0.6 } },
  { t: 3, p: {} } ] };

// ================= sword: stillness, then one line =================
const iai: P = { twist: -72, lean: 5, crouch: 0.32, hnod: 13, hturn: 12, rx: -0.1, ry: 0.84, rz: 0.36, rp: 172, lx: 0.12, ly: 0.84, lz: 0.12, lp: 170 };
const cutEnd: P = { twist: 62, lean: 12, crouch: 0.36, hnod: 6, hturn: 0, rx: 0.78, ry: 1.3, rz: -0.38, rp: 18, rw: -72, lx: -0.2, ly: 0.84, lz: -0.3, lp: 178 };
const swordSt: Clip = { id: 'r.sword.st', face: 'neutral', keys: [
  { t: 0, p: {} },
  { t: 0.4, p: iai, e: 'out' },
  { t: 0.92, p: { ...iai, crouch: 0.36 } },
  ...sw({ twist: 44, lean: 11, crouch: 0.36, x: 0.08, bx: -0.04, mx: 0.03, hnod: 5, hturn: 0, rx: 1.02, ry: 1.15, rz: 0.04, rp: 0, rw: -4, lx: -0.2, ly: 0.84, lz: -0.3, lp: 178 }, cutEnd, 'stand'),
  { t: 2.65, p: cutEnd },                                           // zanshin: does not move
  { t: 3, p: {} } ] };
const swordCr: Clip = { id: 'r.sword.cr', base: 'crouch', face: 'neutral', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { twist: -62, lean: 22, hnod: 14, rx: 0.2, ry: 0.28, rz: 0.4, rp: -28, lx: 0.2, ly: 0.4, lz: 0.1, lp: 160 } },
  ...sw({ twist: 30, lean: 2, crouch: 0.4, hnod: -12, rx: 0.6, ry: 1.3, rz: 0.1, rp: 58, lx: -0.1, ly: 0.7, lz: -0.3, lp: 170 }, { twist: 62, lean: -8, crouch: 0, y: 0.08, bsq: -0.12, hnod: -24, rx: 0.34, ry: 1.98, rz: 0.0, rp: 96, lx: -0.16, ly: 0.8, lz: -0.3, lp: 175 }, 'crouch'),
  { t: 2.6, p: { twist: 62, lean: -8, crouch: 0.05, bsq: -0.08, hnod: -22, rx: 0.34, ry: 1.98, rz: 0.0, rp: 96, lx: -0.16, ly: 0.8, lz: -0.3, lp: 175 } },
  { t: 3, p: {} } ] };
const thrust: P = { twist: 82, lean: 27, crouch: 0.46, x: 0.15, bx: -0.1, mx: 0.05, hx: 0.1, hnod: -8, hturn: -10, rx: 1.12, ry: 1.1, rz: 0, rp: 0, lx: -0.42, ly: 1.22, lz: -0.4, lp: 172 };
const swordFw: Clip = { id: 'r.sword.fw', face: 'neutral', keys: [
  { t: 0, p: {} },
  { t: 0.55, p: { twist: -82, lean: -6, crouch: 0.42, bx: 0.05, hx: -0.05, rx: -0.3, ry: 1.16, rz: 0.36, rp: 0, lx: 0.62, ly: 1.16, lz: -0.1, lp: 0 }, e: 'out' },    // blade level at the cheek, sights along it
  { t: 0.9, p: { twist: -86, lean: -8, crouch: 0.46, bx: 0.08, hx: -0.06, rx: -0.34, ry: 1.16, rz: 0.36, rp: 0, lx: 0.64, ly: 1.16, lz: -0.1, lp: 0 } },
  { t: 1, p: thrust, e: 'in' },
  { t: 2.5, p: { ...thrust, rx: 1.14, lean: 28 } },
  { t: 3, p: {} } ] };
const swordAir: Clip = { id: 'r.sword.air', base: 'air', face: 'neutral', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { twist: -72, lean: -10, crouch: 0.45, rx: -0.2, ry: 1.82, rz: 0.3, rp: 132, lx: 0.3, ly: 1.0, lz: -0.2, lp: 160 } },
  ...sw({ twist: 40, lean: 26, crouch: 0.1, hnod: 10, rx: 0.72, ry: 0.72, rz: 0.1, rp: -40, lx: -0.2, ly: 1.3, lz: -0.4, lp: 170 }, { twist: 80, lean: 30, crouch: 0.2, hnod: 14, rx: 0.4, ry: 0.32, rz: -0.3, rp: -72, lx: -0.25, ly: 1.36, lz: -0.4, lp: 170 }, 'air'),
  { t: 3, p: {} } ] };
const after: P = { twist: 60, lean: 14, crouch: 0.5, hnod: 12, hturn: 0, rx: 0.96, ry: 1.32, rz: 0.1, rp: 22, rw: -10, lx: -0.2, ly: 0.8, lz: -0.3, lp: 178 };
const sheathed: P = { ...iai, crouch: 0.25, lean: 2, hnod: 16 };
const swordSp: Clip = { id: 'r.sword.sp', face: [[0, 'neutral'], [2.75, 'smug']], keys: [
  { t: 0, p: {} },
  { t: 0.3, p: { ...iai, crouch: 0.7, lean: 16, bx: 0.06 }, e: 'out' },
  { t: 0.6, p: { ...iai, crouch: 0.75, lean: 18, bx: 0.08 } },
  { t: 0.8, p: { ...iai, crouch: 0.6, lean: 42, hx: 0.06, hnod: -20, rx: -0.4, ry: 0.7, lx: 0.3 }, e: 'in' },         // the dash itself: flat, blade trailing
  { t: 1, p: after, e: 'in' },                                           // already past him, the cut is done
  { t: 1.9, p: after },
  { t: 2.3, p: { twist: -10, lean: 8, crouch: 0.35, hnod: 14, rx: 0.5, ry: 1.2, rz: 0.36, rp: 120, lx: 0.1, ly: 0.84, lz: 0.12, lp: 170 }, e: 'io' },      // slow sheathing
  { t: 2.75, p: { ...sheathed, rx: 0.06, rp: 168 }, e: 'lin' },
  { t: 2.82, p: sheathed, e: 'in' },                                     // click
  { t: 3, p: sheathed } ] };

// ================= pan =================
const panUp: P = { twist: -62, lean: -15, crouch: 0.1, bsq: -0.06, hx: -0.05, hnod: -6, rx: -0.22, ry: 2.02, rz: 0.3, rp: 122, lx: 0.56, ly: 1.2, lz: -0.2, lp: 15 };
const panSt: Clip = { id: 'r.pan.st', face: [[0, 'effort'], [1, 'angry'], [2, 'grin']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: panUp, e: 'out' },                                        // pan high, the other hand takes aim
  { t: 0.88, p: { ...panUp, lean: -18, ry: 2.06, rp: 130 } },
  ...sw({ ...lback, twist: 30, lean: 27, crouch: 0.42, bsq: 0.1, x: 0.08, hx: 0.08, hnod: 14, rx: 0.76, ry: 1.5, rz: 0.1, rp: -8 }, { ...lback, twist: 34, lean: 34, crouch: 0.5, hx: 0.1, hnod: 18, rx: 0.8, ry: 1.02, rz: 0.1, rp: -30 }, 'stand'),
  { t: 2.2, p: { ...lback, twist: 32, lean: 30, crouch: 0.45, hx: 0.06, hy: 0.03, rx: 0.8, ry: 1.14, rz: 0.1, rp: -18 } },          // the pan rings and shakes him
  { t: 2.4, p: { ...lback, twist: 32, lean: 31, crouch: 0.45, hx: 0.08, hy: -0.02, rx: 0.8, ry: 1.0, rz: 0.1, rp: -32 } },
  { t: 2.6, p: { twist: 10, lean: 20, crouch: 0.3, hy: 0.02, rx: 0.6, ry: 1.08, rz: 0.2, rp: 0, lx: 0.2, ly: 1.0 } },
  { t: 3, p: {} } ] };
const panCr: Clip = { id: 'r.pan.cr', base: 'crouch', face: [[0, 'neutral'], [1, 'effort'], [2, 'smug']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: 25, twist: -20, bsq: 0.16, hnod: 20, rx: 0.6, ry: 0.32, rz: 0.2, rp: -4, lx: 0.3, ly: 0.5, lz: -0.3 } },
  ...sw({ lean: 5, twist: -8, crouch: 0.5, hnod: -8, rx: 0.66, ry: 1.02, rz: 0.15, rp: 42, lx: 0.1, ly: 0.7, lz: -0.4 }, { lean: -11, twist: 4, crouch: 0.1, bsq: -0.1, hnod: -30, rx: 0.5, ry: 1.74, rz: 0.12, rp: 78, lx: 0.0, ly: 0.9, lz: -0.45 }, 'crouch'),      // watches it fly
  { t: 2.6, p: { lean: -4, twist: -10, crouch: 0.3, hnod: -22, rx: 0.62, ry: 1.1, rz: 0.15, rp: 0, lx: 0.1, ly: 0.9, lz: -0.4 } },                        // holds the pan out to catch it
  { t: 3, p: {} } ] };
const panFw: Clip = { id: 'r.pan.fw', face: [[0, 'effort'], [1, 'angry']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { ...panUp, lean: -19, rx: -0.26, ry: 2.06, rp: 126, lx: -0.2, ly: 1.96, lz: 0.15, lp: 100, bsq: -0.1 }, e: 'out' },     // both hands
  { f: 18, p: { twist: 20, lean: 29, crouch: 0.42, x: 0.06, hx: 0.08, hnod: 12, bsq: 0.1, rx: 0.76, ry: 1.36, rz: 0.1, rp: -14, lx: 0.6, ly: 1.26, lz: 0.05, lp: -10 }, e: 'in' },
  { f: 22, p: { twist: -30, lean: -8, crouch: 0.1, bsq: -0.08, hx: -0.04, hy: 0.04, rx: 0.16, ry: 1.98, rz: 0.2, rp: 102, lx: 0.12, ly: 1.88, lz: 0.12, lp: 95 }, e: 'out' },   // bounces back up off the head
  { f: 26, p: { twist: 24, lean: 39, crouch: 0.62, x: 0.1, hx: 0.1, hnod: 20, bsq: 0.14, rx: 0.8, ry: 0.96, rz: 0.1, rp: -25, lx: 0.66, ly: 0.9, lz: 0.05, lp: -20 }, e: 'in' },
  { f: 31, p: { twist: 24, lean: 43, crouch: 0.66, hx: 0.12, hnod: 24, rx: 0.8, ry: 0.6, rz: 0.1, rp: -36, lx: 0.66, ly: 0.56, lz: 0.05, lp: -30 }, e: 'out' },
  { t: 3, p: {} } ] };
const panAir: Clip = { id: 'r.pan.air', base: 'air', face: 'grin', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: -10, crouch: 0.55, rx: 0.0, ry: 1.9, rz: 0.2, rp: 100, lx: 0.02, ly: 1.8, lz: 0.1, lp: 95 } },
  ...sw({ flip: 24, lean: 30, crouch: 0.2, hnod: 10, rx: 0.7, ry: 0.42, rz: 0.1, rp: -45, lx: 0.56, ly: 0.52, lz: 0.02, lp: -40 }, { flip: 34, lean: 40, crouch: 0.3, hnod: 14, rx: 0.6, ry: 0.2, rz: 0.1, rp: -70, lx: 0.5, ly: 0.3, lz: 0.02, lp: -60 }, 'air'),
  { t: 3, p: {} } ] };
const serve: P = { crouch: 0.62, lean: 17, twist: -12, hnod: -6, hturn: 8, rx: 0.5, ry: 0.96, rz: 0.2, rp: 64, lx: 0.46, ly: 0.9, lz: 0.12, lp: 60 };
const panSp: Clip = { id: 'r.pan.sp', face: [[0, 'effort'], [2.1, 'smug']], keys: [      // counter stance; the move has no phases, so exact frames (50 in all)
  { t: 0, p: {} },
  { f: 6, p: serve, e: 'out' },
  { f: 13, p: { ...serve, roll: 6, x: 0.04, by: 0.03, hz: 0.04, rp: 70 } },                // weight from side to side, like waiting for a serve
  { f: 20, p: { ...serve, roll: -6, x: -0.04, by: 0.03, hz: -0.04, rp: 58 } },
  { f: 27, p: { ...serve, roll: 6, x: 0.04, by: 0.03, hz: 0.04, rp: 70 } },
  { f: 34, p: { ...serve, roll: -6, x: -0.04, by: 0.03, hz: -0.04, rp: 58 } },
  { f: 41, p: serve },
  { f: 50, p: {} } ] };
const panX1: Clip = { id: 'r.pan.x1', blend: 1, face: [[0, 'angry'], [2, 'smug']], keys: [
  { t: 0, p: { ...serve, twist: -60 } },
  { t: 0.6, p: { twist: -88, lean: -4, crouch: 0.5, bx: 0.08, rx: -0.42, ry: 1.0, rz: 0.5, rp: 20, rw: 165, lx: 0.5, ly: 1.2, lz: -0.3, lp: 20 }, e: 'out' },
  ...sw({ ...lback, twist: 72, lean: 21, crouch: 0.3, x: 0.12, hx: 0.08, mx: 0.06, rx: 0.92, ry: 1.32, rz: 0, rp: 28, rw: 0 }, { ...lback, twist: 112, lean: 10, crouch: 0.1, spin: 14, rx: 0.1, ry: 1.62, rz: -0.5, rp: 40, rw: -150 }, 'stand'),      // forehand ends over the shoulder
  { t: 2.6, p: { twist: 40, lean: 0, rx: 0.3, ry: 1.3, rz: -0.1, rp: 80, rw: -40, lx: 0.3, ly: 1.1 } },
  { t: 3, p: {} } ] };

export default [
  twigSt, twigCr, twigFw, twigAir, twigSp, batSt, batCr, batFw, batAir, batSp,
  sawSt, sawCr, sawFw, sawAir, sawSp, swordSt, swordCr, swordFw, swordAir, swordSp,
  panSt, panCr, panFw, panAir, panSp, panX1,
] satisfies Clip[];
