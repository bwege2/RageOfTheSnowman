// State clips: everything that is not an attack. All run t 0..1 (loops by `len`).
import type { Clip } from '../../render/anim.ts';
import type { PartialPose } from '../../render/pose.ts';
type P = PartialPose;
type Face = NonNullable<Clip['face']>;

// ---------- idle ----------
const idle: Clip = { id: 'idle', loop: true, len: 54, keys: [      // boxer's bounce: the lower ball sets the beat, belly, hands and head follow late
  { t: 0, p: {} },
  { t: 0.14, p: { crouch: 0.26, bsq: 0.08, msq: 0.02, hy: 0.04, hnod: -4, lean: 10, lx: 0.5, ly: 1.17, ry: 1.03, mx: -0.01, twist: -36 } },
  { t: 0.32, p: { crouch: 0.38, bsq: 0.12, msq: 0.1, hy: -0.035, hnod: 9, lean: 13, bx: -0.035, mx: -0.05, hx: -0.02, lx: 0.45, ly: 0.98, rx: 0.08, ry: 0.86, lp: 50, rp: 62, twist: -41 } },
  { t: 0.55, p: { crouch: 0.04, bsq: -0.05, msq: -0.06, hy: -0.04, hnod: 7, lean: 6, mx: 0.01, lx: 0.49, ly: 1.05, ry: 0.93, lp: 56, rp: 70, twist: -34 } },
  { t: 0.74, p: { crouch: -0.08, bsq: -0.09, msq: -0.07, hy: 0.045, hnod: -5, lean: 2, bx: 0.035, mx: 0.05, hx: 0.045, lx: 0.56, ly: 1.24, rx: 0.16, ry: 1.08, lp: 72, rp: 84, twist: -27 } },
  { t: 1, p: {} } ] };
const low: P = { lean: 22, crouch: 0.4, twist: -24, hnod: 24, hx: 0.03, lx: 0.42, ly: 0.74, lz: -0.3, lp: -15, rx: 0.2, ry: 0.62, rz: 0.48, rp: -40, mx: -0.03 };
const idleLow: Clip = { id: 'idle.low', loop: true, len: 44, face: 'pain', keys: [
  { t: 0, p: low },
  { t: 0.22, p: { ...low, msq: -0.09, bsq: -0.03, lean: 17, hnod: 12, hy: 0.03, roll: 3, mx: -0.07, hx: -0.03, ly: 0.82, ry: 0.7 } },   // gasps in
  { t: 0.5, p: { ...low, msq: 0.1, bsq: 0.05, lean: 26, hnod: 30, hy: -0.03, crouch: 0.5, mx: 0.0, hx: 0.06, ly: 0.68, ry: 0.56 } },
  { t: 0.72, p: { ...low, msq: -0.08, lean: 18, hnod: 14, hy: 0.03, roll: -4, mx: -0.06, hz: 0.04, ly: 0.8, ry: 0.68 } },
  { t: 1, p: low } ] };
const idleWheels: Clip = { id: 'idle.wheels', loop: true, len: 50, keys: [
  { t: 0, p: { x: -0.07, lean: 12, mx: 0.03, hx: 0.06, crouch: 0.16, ly: 1.08 } },
  { t: 0.25, p: { x: 0, lean: 5, crouch: 0.05, twist: -28, ly: 1.17, ry: 1.03 } },
  { t: 0.5, p: { x: 0.07, lean: 1, mx: -0.03, hx: -0.06, crouch: 0.16, hnod: 7, ly: 1.1, twist: -38 } },
  { t: 0.75, p: { x: 0, lean: 8, crouch: 0.05, ly: 1.16, ry: 1.02 } },
  { t: 1, p: { x: -0.07, lean: 12, mx: 0.03, hx: 0.06, crouch: 0.16, ly: 1.08 } } ] };
const idleTracks: Clip = { id: 'idle.tracks', loop: true, len: 12, keys: [
  { t: 0, p: { crouch: 0.14, lean: 9 } },
  { t: 0.25, p: { crouch: 0.14, lean: 9, by: 0.012, my: 0.006, hy: -0.008 }, e: 'lin' },
  { t: 0.5, p: { crouch: 0.15, lean: 9.5, mx: 0.008, hy: 0.012, ly: 1.13, ry: 0.99 }, e: 'lin' },
  { t: 0.75, p: { crouch: 0.14, lean: 9, by: 0.01, hx: -0.01, ly: 1.11 }, e: 'lin' },
  { t: 1, p: { crouch: 0.14, lean: 9 }, e: 'lin' } ] };
const idleSpring: Clip = { id: 'idle.spring', loop: true, len: 30, keys: [
  { t: 0, p: { crouch: 0.5, bsq: 0.2, msq: 0.1, hy: 0.03, ly: 1.2, ry: 1.08, lean: 10 } },             // compressed, hands still up
  { t: 0.2, p: { y: 0.05, crouch: 0.0, bsq: -0.14, msq: -0.08, hy: -0.04, ly: 1.0, ry: 0.86, lean: 6 }, e: 'in' },
  { t: 0.5, p: { y: 0.16, crouch: 0.05, bsq: -0.04, hy: 0.02, by: 0.03, ly: 1.12, ry: 1.0, lean: 5 }, e: 'out' },   // top of the hop
  { t: 0.82, p: { y: 0.03, crouch: 0.0, bsq: -0.1, hy: 0.05, ly: 1.24, ry: 1.12, lean: 7 }, e: 'in' },
  { t: 1, p: { crouch: 0.5, bsq: 0.2, msq: 0.1, hy: 0.03, ly: 1.2, ry: 1.08, lean: 10 }, e: 'out' } ] };
const idleChair: Clip = { id: 'idle.chair', loop: true, len: 120, face: 'smug', keys: [
  { t: 0, p: { spin: -16, lean: -3, crouch: 0.2, hturn: 36, lx: 0.44, ly: 0.98, lp: 40, ry: 0.9 } },
  { t: 0.25, p: { spin: 0, lean: -5, crouch: 0.22, hturn: 22, htilt: 5, lx: 0.44, ly: 1.0, lp: 44, ry: 0.92 } },
  { t: 0.5, p: { spin: 16, lean: -3, crouch: 0.2, hturn: 4, lx: 0.44, ly: 0.98, lp: 40, ry: 0.9 } },
  { t: 0.75, p: { spin: 0, lean: -6, crouch: 0.24, hturn: 20, htilt: -4, lx: 0.44, ly: 1.0, lp: 44, ry: 0.92 } },
  { t: 1, p: { spin: -16, lean: -3, crouch: 0.2, hturn: 36, lx: 0.44, ly: 0.98, lp: 40, ry: 0.9 } } ] };
const idleRobovac: Clip = { id: 'idle.robovac', loop: true, len: 48, keys: [
  { t: 0, p: {} },
  { t: 0.12, p: { x: 0.05, spin: 7, lean: 3, hx: -0.04, ly: 1.16 }, e: 'hold' },
  { t: 0.2, p: { x: 0.05, spin: 7, lean: 8 }, e: 'out' },
  { t: 0.36, p: { x: -0.04, spin: -6, lean: 11, hx: 0.04, mx: 0.02, ry: 1.02 }, e: 'hold' },
  { t: 0.45, p: { x: -0.04, spin: -6, lean: 6 }, e: 'out' },
  { t: 0.6, p: { x: 0.02, spin: 9, lean: 4, hx: -0.03, htilt: 6 }, e: 'hold' },
  { t: 0.82, p: { x: 0.02, spin: 9, lean: 7, htilt: 6 } },
  { t: 0.9, p: { x: 0, spin: 0, lean: 9, hx: 0.03 }, e: 'hold' },
  { t: 1, p: {} } ] };

// ---------- walking (loops by distance) ----------
// side view: the waddle has to read as bounce and shear, the roll alone is invisible from here
const wfDown: P = { lean: 18, crouch: 0.32, bsq: 0.12, mx: -0.02, hx: 0.0, hy: 0.03, hnod: 10 };          // plants: everything piles up forward
const wfUp: P = { lean: 8, crouch: -0.04, by: 0.07, bsq: -0.07, mx: -0.07, hx: -0.14, hy: -0.03, hnod: -6 };   // hops: belly and head are left behind
const walkF: Clip = { id: 'walkF', loop: true, len: 34, keys: [
  { t: 0, p: { ...wfDown, lx: 0.5, ly: 1.04, ry: 0.92 } },
  { t: 0.25, p: { ...wfUp, roll: 10, mz: 0.03, hz: 0.07, htilt: -9, twist: -24, lx: 0.4, ly: 1.2, rx: 0.24, ry: 0.9 } },
  { t: 0.5, p: { ...wfDown, lx: 0.5, ly: 1.04, ry: 0.92 } },
  { t: 0.75, p: { ...wfUp, roll: -10, mz: -0.03, hz: -0.07, htilt: 9, twist: -44, lx: 0.6, ly: 1.02, rx: 0.0, ry: 1.08 } },
  { t: 1, p: { ...wfDown, lx: 0.5, ly: 1.04, ry: 0.92 } } ] };
const wbArms: P = { lx: 0.5, ly: 1.2, lp: 75, rx: 0.2, ry: 1.04, rp: 84 };
const wbDown: P = { ...wbArms, lean: -6, crouch: 0.3, bsq: 0.1, mx: 0.01, hx: 0.0, hy: 0.03, hnod: 4 };
const wbUp: P = { ...wbArms, lean: 4, crouch: 0.0, by: 0.06, bsq: -0.06, mx: 0.06, hx: 0.12, hy: -0.03, hnod: 14 };     // backs off, the head stays where the danger is
const walkB: Clip = { id: 'walkB', loop: true, len: 38, keys: [
  { t: 0, p: wbDown },
  { t: 0.25, p: { ...wbUp, roll: -7, hz: -0.05, htilt: 6, twist: -40, ly: 1.26 } },
  { t: 0.5, p: wbDown },
  { t: 0.75, p: { ...wbUp, roll: 7, hz: 0.05, htilt: -6, twist: -28, ry: 1.1 } },
  { t: 1, p: wbDown } ] };
const crouch: Clip = { id: 'crouch', base: 'crouch', loop: true, len: 70, keys: [
  { t: 0, p: {} },
  { t: 0.3, p: { msq: 0.05, bsq: 0.03, hy: -0.015, hnod: 4, ly: 0.69, ry: 0.57, lean: 15 } },
  { t: 0.65, p: { msq: -0.04, hy: 0.015, hnod: -2, ly: 0.75, ry: 0.63, lean: 12.5, mx: 0.01 } },
  { t: 1, p: {} } ] };

// ---------- guard and block ----------
const GH: P = { lean: -3, twist: -50, crouch: 0.2, hnod: 9, hx: -0.03, lx: 0.47, ly: 1.3, lz: -0.08, lp: 102, lw: 24, rx: 0.36, ry: 1.1, rz: 0.3, rp: 108, rw: -12 };
const GL: P = { lean: 8, twist: -48, hnod: 8, hx: -0.02, lx: 0.5, ly: 0.66, lz: -0.08, lp: 104, lw: 24, rx: 0.42, ry: 0.5, rz: 0.3, rp: 96, rw: -12 };
const blk = (id: string, base: 'stand' | 'crouch', g: P, s: number): Clip => ({ id: `${id}.${s}`, base, blend: 1, face: s >= 3 ? 'effort' : 'neutral', keys: [
  { t: 0, p: { ...g, x: -0.015 * s, lean: g.lean! - 3 - 3.5 * s, mx: -0.035 * s, hx: g.hx! - 0.02 * s, hnod: 12 + 5 * s, hsq: 0.03 * s, msq: -0.04 * s, bsq: 0.04 * s, bx: 0.02 * s,
    lx: g.lx! - 0.07 * s, ly: g.ly! + 0.02 * s, lp: g.lp! + 6 * s, rx: g.rx! - 0.06 * s, rp: g.rp! + 5 * s, twist: g.twist! - 3 * s } },
  { t: 0.28, p: { ...g, lean: g.lean! + 1.5 * s, mx: 0.012 * s, hx: g.hx! + 0.025 * s, hnod: 4, lx: g.lx! + 0.02 * s, bsq: -0.01 * s }, e: 'out' },   // rebound
  { t: 0.6, p: { ...g, lean: g.lean! - 0.6 * s, hx: g.hx! - 0.008 * s } },
  { t: 1, p: g } ] });

// ---------- hit reactions: t 0 is frozen by hit-stop ----------
const HX = [0, -0.09, -0.17, -0.38, -0.5], HY = [0, 0.0, 0.02, 0.09, 0.14];
const hitHigh = (s: number): Clip => ({ id: `hit.high.${s}`, blend: 1, face: [[0, s >= 3 ? 'shock' : 'pain'], [0.6, 'pain']], keys: [
  { t: 0, p: { x: -0.02 * s, lean: -9 - 6 * s, twist: -34 + 9 * s, crouch: 0, bx: 0.025 * s, mx: -0.035 * s, msq: -0.03 * s,
    hx: HX[s], hy: HY[s], hsq: 0.06 * s, hnod: -14 - 9 * s, htilt: 5 * s, hturn: 22 - 8 * s,
    lx: 0.62 + 0.03 * s, ly: 1.2 + 0.07 * s, lz: -0.3, lp: 35 - 8 * s, rx: 0.42 + 0.04 * s, ry: 1.08 + 0.08 * s, rz: 0.52, rp: 50 - 10 * s } },
  { t: 0.2, p: { lean: -12 - 5 * s, crouch: 0.1, mx: -0.02 * s, hx: HX[s] * -0.45, hy: -0.015 * s, hsq: -0.06 * s, hnod: 8 + 6 * s, htilt: -2 * s,       // the head snaps back past its place
    lx: 0.5, ly: 1.3 + 0.03 * s, lp: 80, rx: 0.3, ry: 1.2, rp: 95 }, e: s >= 3 ? 'in' : 'auto' },
  { t: 0.38, p: { lean: -6 - 2 * s, crouch: 0.2, hx: HX[s] * 0.12, hsq: 0.02 * s, hnod: -4, lx: 0.42, ly: 1.05, lp: 40, rx: 0.2, ry: 0.92, rp: 60 }, e: 'out' },
  { t: 0.7, p: { lean: 9 + s, crouch: 0.2, hnod: 8 + 2 * s, hx: 0.02, ly: 1.04, ry: 0.92 } },
  { t: 1, p: {} } ] });
const hitMid = (s: number): Clip => ({ id: `hit.mid.${s}`, blend: 1, face: [[0, s >= 3 ? 'shock' : 'pain'], [0.6, 'pain']], keys: [
  { t: 0, p: { x: -0.02 * s, lean: 16 + 7 * s, twist: -20, crouch: 0.15 + 0.05 * s, mx: -0.07 - 0.055 * s, my: -0.01 * s, msq: -0.07 * s, bx: 0.015 * s,       // folds around the dent
    hx: 0.06 + 0.035 * s, hy: s >= 3 ? 0.1 * (s - 2) : 0, hnod: 18 + 7 * s, hsq: -0.03 * s,
    lx: 0.66 + 0.03 * s, ly: 0.98, lz: -0.25, lp: 5, rx: 0.5 + 0.04 * s, ry: 0.86, rz: 0.48, rp: 12 } },
  { t: 0.22, p: { lean: 20 + 5 * s, crouch: 0.3, mx: -0.03 * s, msq: 0.03 * s, hx: 0.04, hy: -0.02 * s, hsq: 0.04 * s, hnod: 30, lx: 0.45, ly: 0.8, lp: -20, rx: 0.3, ry: 0.72, rp: -10 }, e: s >= 3 ? 'in' : 'auto' },
  { t: 0.6, p: { lean: 15 + 2 * s, crouch: 0.3, mx: -0.01 * s, hnod: 20, lx: 0.4, ly: 0.85, lp: 20, rx: 0.25, ry: 0.78, rp: 30 } },
  { t: 1, p: {} } ] });
const hitLow = (s: number): Clip => ({ id: `hit.low.${s}`, blend: 1, face: [[0, 'shock'], [0.5, 'pain']], keys: [
  { t: 0, p: { x: -0.02 * s, lean: 10 + 6 * s, crouch: 0, bx: -0.05 - 0.06 * s, bsq: -0.04 * s, by: 0.02 * s, mx: 0.01 * s, hx: 0.03 * s, hy: s >= 3 ? 0.06 * (s - 2) : 0, hnod: -12 - 3 * s,       // the ground is pulled away
    lx: 0.55, ly: 1.42 + 0.04 * s, lz: -0.4, lp: 120 + 8 * s, rx: 0.0, ry: 1.3 + 0.05 * s, rz: 0.65, rp: 140 + 6 * s, twist: -24 } },
  { t: 0.25, p: { lean: 16 + 5 * s, crouch: 0.25, bx: -0.02 * s, bsq: 0.04 * s, hx: 0.05, hnod: 14, lx: 0.62, ly: 1.0, lp: 30, rx: 0.3, ry: 0.85, rp: 40 }, e: 'in' },
  { t: 0.6, p: { lean: 3, crouch: 0.2, hnod: 4, hx: -0.02, ly: 1.16, ry: 1.02 } },
  { t: 1, p: {} } ] });
const hitCrouch = (s: number): Clip => ({ id: `hit.crouch.${s}`, base: 'crouch', blend: 1, face: [[0, s >= 3 ? 'shock' : 'pain'], [0.6, 'pain']], keys: [
  { t: 0, p: { x: -0.02 * s, lean: 6 - 7 * s, twist: -30 + 7 * s, msq: 0.06 * s, bsq: 0.05 * s, mx: -0.03 * s, hx: HX[s] * 0.8, hy: HY[s], hsq: 0.06 * s, hnod: -10 - 8 * s, htilt: 4 * s,
    lx: 0.6, ly: 0.8 + 0.07 * s, lz: -0.3, lp: 30, rx: 0.4, ry: 0.7 + 0.07 * s, rz: 0.55, rp: 40 } },
  { t: 0.22, p: { lean: 2 - 3 * s, msq: -0.03 * s, hx: HX[s] * -0.25, hy: -0.01 * s, hsq: -0.04 * s, hnod: 8 + 4 * s, lx: 0.5, ly: 0.85, lp: 70, rx: 0.2, ry: 0.72, rp: 80 }, e: s >= 3 ? 'in' : 'auto' },
  { t: 0.5, p: { lean: 18, hnod: 8, hx: 0.02, msq: 0.03 * s } },
  { t: 1, p: {} } ] });

const flung: P = { lx: 0.25, ly: 1.36, lz: -0.75, lp: 20, lw: -60, rx: 0.05, ry: 1.3, rz: 0.85, rp: 20, rw: 70 };
const hitSpin: Clip = { id: 'hit.spin', blend: 1, face: [[0, 'shock'], [0.5, 'dizzy']], keys: [
  { t: 0, p: { ...flung, spin: 0, lean: -14, crouch: 0, hx: -0.22, hy: 0.03, htilt: 22, hsq: 0.12, hturn: -30, mx: -0.06, roll: -6 } },
  { t: 0.15, p: { ...flung, spin: 80, lean: -8, crouch: 0, hx: -0.1, htilt: 14, hturn: -50, roll: -8, ly: 1.42, ry: 1.38 }, e: 'in' },
  { t: 0.5, p: { ...flung, spin: 330, lean: 2, crouch: 0.1, htilt: 10, hturn: -40, roll: 6, ly: 1.3, ry: 1.22 }, e: 'lin' },
  { t: 0.62, p: { spin: 360, lean: 6, crouch: 0.2, hturn: -10, htilt: -8, roll: 5, lx: 0.4, ly: 1.0, lz: -0.5, rx: 0.1, ry: 0.9, rz: 0.7 }, e: 'out' },
  { t: 0.621, p: { spin: 0, lean: 6, crouch: 0.2, hturn: -10, htilt: -8, roll: 5, lx: 0.4, ly: 1.0, lz: -0.5, rx: 0.1, ry: 0.9, rz: 0.7 }, e: 'hold' },
  { t: 0.82, p: { lean: 10, crouch: 0.25, hturn: 40, htilt: 8, roll: -4, hx: 0.04, ly: 1.0, ry: 0.88 } },       // head keeps turning a little
  { t: 1, p: {} } ] };
const zapA: P = { lean: -2, twist: -86, crouch: 0, bsq: -0.1, msq: -0.12, hsq: -0.1, hy: 0.06, hturn: 78, hnod: -12, lx: 0.72, ly: 1.42, lz: -0.1, lp: 60, lw: 0, rx: -0.72, ry: 1.38, rz: 0.15, rp: 120, rw: 0 };
const zapB: P = { ...zapA, x: 0.025, roll: 3, hy: 0.11, hx: 0.03, htilt: 9, lx: 0.76, ly: 1.5, lp: 80, rx: -0.68, ry: 1.3, rp: 140, msq: -0.04, by: 0.02 };
const zapC: P = { ...zapA, x: -0.025, roll: -3, hy: 0.02, hx: -0.03, htilt: -9, ly: 1.34, lp: 40, rx: -0.76, ry: 1.46, rp: 100, bsq: -0.16 };
const hitShock: Clip = { id: 'hit.shock', blend: 1, face: 'shock', keys: [
  { t: 0, p: zapA }, { t: 0.07, p: zapB, e: 'hold' }, { t: 0.14, p: zapC, e: 'hold' }, { t: 0.21, p: zapA, e: 'hold' }, { t: 0.28, p: zapB, e: 'hold' },
  { t: 0.35, p: zapC, e: 'hold' }, { t: 0.42, p: zapB, e: 'hold' }, { t: 0.49, p: zapA, e: 'hold' }, { t: 0.56, p: zapC, e: 'hold' }, { t: 0.63, p: zapB, e: 'hold' },
  { t: 0.7, p: zapA, e: 'hold' },
  { t: 0.86, p: { lean: 14, crouch: 0.35, hnod: 20, lx: 0.4, ly: 0.8, lp: 0, rx: 0.15, ry: 0.7, rp: 10 } },      // sags, smoking
  { t: 1, p: {} } ] };
const hitPop: Clip = { id: 'hit.pop', blend: 1, face: 'shock', keys: [
  { t: 0, p: { crouch: 0, lean: -8, bsq: -0.18, msq: -0.14, my: 0.05, hy: 0.16, hsq: -0.1, hnod: -22, lx: 0.4, ly: 1.62, lp: 130, rx: 0.0, ry: 1.55, rp: 150, by: 0.04 } },
  { t: 0.3, p: { crouch: 0.1, lean: -4, bsq: 0.06, msq: 0.05, hy: -0.03, hnod: 6, lx: 0.52, ly: 1.3, lp: 90, rx: 0.15, ry: 1.2, rp: 100 }, e: 'in' },
  { t: 0.6, p: { lean: 4, hnod: 2, ly: 1.08, ry: 0.94 } },
  { t: 1, p: {} } ] };

// ---------- in the air, on the floor ----------
const airhit: Clip = { id: 'airhit', base: 'air', blend: 2, face: 'pain', keys: [
  { t: 0, p: { flip: -28, lean: -16, crouch: 0, hx: -0.1, hnod: -25, bx: 0.14, by: -0.06, mx: 0.03, lx: 0.75, ly: 0.95, lz: -0.3, lp: -10, rx: 0.62, ry: 0.8, rz: 0.5, rp: -20 } },   // bent like a bow, limbs behind the flight
  { t: 0.5, p: { flip: -74, lean: 6, crouch: 0.3, hnod: 15, hx: 0.04, lx: 0.7, ly: 1.3, lz: -0.4, lp: 40, rx: 0.6, ry: 1.2, rz: 0.6, rp: 30 } },
  { t: 1, p: { flip: -112, lean: -12, crouch: 0, hnod: -20, hx: 0.08, bx: 0.1, lx: 0.8, ly: 1.35, lz: -0.35, lp: 20, rx: 0.75, ry: 1.2, rz: 0.55, rp: 10 } } ] };
const airhitSpin: Clip = { id: 'airhit.spin', base: 'air', blend: 2, face: 'dizzy', keys: [
  { t: 0, p: { flip: -20, crouch: 0.4, lean: 20, lx: 0.6, ly: 1.0, rx: 0.5, ry: 0.9 } },
  { t: 0.5, p: { flip: -250, crouch: 0.55, lean: 24, lx: 0.55, ly: 0.9, rx: 0.45, ry: 0.85 }, e: 'lin' },
  { t: 0.99, p: { flip: -468, crouch: 0.3, lean: 0, lx: 0.75, ly: 1.3, rx: 0.7, ry: 1.2 }, e: 'lin' },
  { t: 1, p: { flip: -108, crouch: 0.3, lean: 0, lx: 0.75, ly: 1.3, rx: 0.7, ry: 1.2 }, e: 'hold' } ] };
export const DOWN: P = { y: -0.55, flip: -88, lean: -5, twist: -40, crouch: 0, bsq: 0.08, msq: 0.1, hnod: -12, hturn: 40,
  lx: 0.5, ly: 1.2, lz: -0.3, lp: 30, lw: 0, rx: -0.22, ry: 1.84, rz: 0.35, rp: 95, rw: 10 };
const down: Clip = { id: 'down', blend: 3, face: 'dizzy', keys: [
  { t: 0, p: { ...DOWN, bsq: 0.22, msq: 0.22, hsq: 0.15, y: -0.6, lx: 0.7, ly: 1.3, rx: 0.3, ry: 1.7 } },        // splat
  { t: 0.25, p: { ...DOWN, bsq: -0.02, msq: 0.0, y: -0.5, lx: 0.62 }, e: 'out' },
  { t: 0.5, p: DOWN },
  { t: 1, p: { ...DOWN, lx: 0.4, ly: 1.16, lp: 10 } } ] };       // the raised arm slowly sinks
const getupUp: Clip = { id: 'getup.up', blend: 2, face: [[0, 'dizzy'], [0.5, 'effort'], [0.85, 'angry']], keys: [
  { t: 0, p: DOWN },
  { t: 0.25, p: { y: -0.3, flip: -50, lean: 20, crouch: 0.8, hnod: 20, lx: 0.5, ly: 0.7, rx: -0.2, ry: 0.5, rp: 150 }, e: 'io' },     // rolls onto the lower ball
  { t: 0.48, p: { flip: 0, lean: 16, crouch: 1, bsq: 0.25, msq: 0.15, hy: -0.04, hnod: 14, lx: 0.45, ly: 0.6, rx: 0.1, ry: 0.5 }, e: 'out' },
  { t: 0.66, p: { crouch: 0, lean: 2, bsq: -0.12, my: 0.16, msq: -0.1, hy: 0.42, hnod: -10, lx: 0.5, ly: 1.5, lp: 100, rx: 0.1, ry: 1.4, rp: 110 }, e: 'out' },   // the upper balls hop
  { t: 0.82, p: { crouch: 0.4, bsq: 0.14, msq: 0.12, hy: -0.05, hsq: 0.12, hnod: 8, ly: 1.0, ry: 0.86 }, e: 'in' },             // and land
  { t: 1, p: {} } ] };
const getupBack: Clip = { id: 'getup.back', blend: 2, face: [[0, 'dizzy'], [0.4, 'effort']], keys: [
  { t: 0, p: DOWN },
  { t: 0.3, p: { y: -0.2, flip: -180, crouch: 0.9, lean: 22, hnod: 25, lx: 0.5, ly: 0.7, rx: 0.3, ry: 0.6 }, e: 'in' },
  { t: 0.52, p: { y: -0.3, flip: -275, crouch: 0.9, lean: 22, hnod: 25, lx: 0.5, ly: 0.7, rx: 0.3, ry: 0.6 }, e: 'lin' },
  { t: 0.74, p: { y: 0, flip: -360, crouch: 0.8, lean: 18, bsq: 0.18, hnod: 10, lx: 0.5, ly: 0.75, rx: 0.2, ry: 0.65 }, e: 'out' },
  { t: 0.741, p: { y: 0, flip: 0, crouch: 0.8, lean: 18, bsq: 0.18, hnod: 10, lx: 0.5, ly: 0.75, rx: 0.2, ry: 0.65 }, e: 'hold' },
  { t: 0.88, p: { crouch: 0, bsq: -0.08, hy: 0.1, lean: 3, ly: 1.2, ry: 1.06 } },
  { t: 1, p: {} } ] };
const crumple: Clip = { id: 'crumple', blend: 2, face: [[0, 'shock'], [0.25, 'pain'], [0.8, 'ko']], keys: [
  { t: 0, p: { lean: 10, crouch: 0.05, mx: -0.08, msq: -0.08, hy: 0.08, hnod: -14, hsq: -0.1, lx: 0.34, ly: 0.74, lz: -0.2, lp: 10, rx: 0.3, ry: 0.68, rz: 0.3, rp: 20, twist: -20 } },     // 'hit in the carrots'
  { t: 0.3, p: { lean: 16, crouch: 0.3, roll: 3, mx: -0.05, hnod: 6, hx: 0.02, lx: 0.32, ly: 0.66, lz: -0.18, lp: 0, rx: 0.3, ry: 0.6, rz: 0.28, rp: 10, twist: -20 } },
  { t: 0.55, p: { lean: 26, crouch: 0.7, roll: -3, hnod: 26, hx: 0.05, lx: 0.3, ly: 0.5, lz: -0.18, lp: -10, rx: 0.28, ry: 0.45, rz: 0.28, rp: 0, twist: -20 } },
  { t: 0.8, p: { lean: 44, crouch: 1, roll: 2, hnod: 44, hx: 0.1, hy: -0.05, lx: 0.4, ly: 0.3, lz: -0.2, lp: -20, rx: 0.36, ry: 0.28, rz: 0.3, rp: -10, twist: -20 } },
  { t: 1, p: { lean: 62, crouch: 1, bsq: 0.1, msq: 0.1, hnod: 60, hx: 0.16, hy: -0.16, lx: 0.7, ly: 0.1, lz: -0.3, lp: 0, rx: 0.6, ry: 0.1, rz: 0.4, rp: 0, twist: -20 }, e: 'in' } ] };
// flat against an invisible wall: arms and legs like a star, the face towards the camera, then he slides down
const splat: P = { x: -0.08, lean: -4, twist: -86, crouch: 0, bsq: -0.28, msq: -0.3, hsq: -0.28, hturn: 82, hnod: -10, htilt: -14, hx: -0.04,
  lx: 0.66, ly: 1.62, lz: -0.1, lp: 44, lw: 0, rx: -0.72, ry: 1.5, rz: 0.16, rp: 138, rw: 0 };
const wallsplat: Clip = { id: 'wallsplat', blend: 1, face: [[0, 'shock'], [0.5, 'dizzy']], keys: [
  { t: 0, p: splat },
  { t: 0.12, p: { ...splat, bsq: -0.18, msq: -0.2, hsq: -0.16, ly: 1.76, ry: 1.64, htilt: -18 }, e: 'out' },
  { t: 0.5, p: { ...splat, bsq: -0.2, msq: -0.22, hsq: -0.2, ly: 1.6, ry: 1.46, hnod: -4, htilt: -8 } },                   // sticks
  { t: 1, p: { ...splat, crouch: 0.85, bsq: -0.08, msq: -0.1, hsq: -0.08, lean: -2, hnod: 12, htilt: 16, lx: 0.6, ly: 1.16, lp: 20, rx: -0.62, ry: 1.0, rp: 164 }, e: 'in' } ] };   // peels off and slides down, the arms follow late
const dz: P = { crouch: 0.25, twist: -30, lx: 0.36, ly: 0.82, lz: -0.34, lp: -30, rx: 0.12, ry: 0.74, rz: 0.52, rp: -50 };
const dizzy: Clip = { id: 'dizzy', loop: true, len: 76, face: 'dizzy', keys: [
  { t: 0, p: { ...dz, lean: 12, roll: 0, mx: 0.04, hx: 0.12, hz: 0, hnod: 14, htilt: 0, ly: 0.78 } },
  { t: 0.25, p: { ...dz, lean: 3, roll: 8, mx: 0, mz: 0.04, hx: 0, hz: 0.12, hnod: 0, htilt: 16, ry: 0.68 } },
  { t: 0.5, p: { ...dz, lean: -6, roll: 0, mx: -0.04, hx: -0.12, hz: 0, hnod: -12, htilt: 0, ly: 0.88 } },
  { t: 0.75, p: { ...dz, lean: 3, roll: -8, mx: 0, mz: -0.04, hx: 0, hz: -0.12, hnod: 0, htilt: -16, ry: 0.8 } },
  { t: 1, p: { ...dz, lean: 12, roll: 0, mx: 0.04, hx: 0.12, hz: 0, hnod: 14, htilt: 0, ly: 0.78 } } ] };

// ---------- movement ----------
const prejump: Clip = { id: 'prejump', blend: 1, keys: [
  { t: 0, p: { crouch: 0.4 } },
  { t: 1, p: { crouch: 1, bsq: 0.3, msq: 0.2, hy: -0.05, hsq: 0.08, lean: 14, lx: 0.3, ly: 0.72, lp: 10, rx: 0.0, ry: 0.62, rp: 20 }, e: 'out' } ] };
const up0: P = { crouch: 0, lean: 3, bsq: -0.22, msq: -0.12, by: -0.14, my: -0.03, hy: -0.02, hnod: -10, lx: 0.4, ly: 0.9, lp: -20, rx: 0.1, ry: 0.8, rp: -30 };
const apex: P = { crouch: 0.6, lean: 14, by: 0.12, bsq: 0.05, hy: 0.02, hnod: 10, lx: 0.5, ly: 1.34, lp: 80, rx: 0.05, ry: 1.3, rp: 115 };
const fall: P = { crouch: 0.05, lean: 6, by: -0.05, bsq: -0.12, msq: -0.06, hy: 0.06, hnod: 14, lx: 0.5, ly: 1.6, lz: -0.4, lp: 110, rx: 0.0, ry: 1.52, rz: 0.65, rp: 135 };
const airUp: Clip = { id: 'air.up', base: 'air', blend: 2, keys: [{ t: 0, p: up0 }, { t: 0.5, p: apex }, { t: 1, p: fall }] };
const airFwd: Clip = { id: 'air.fwd', base: 'air', blend: 2, face: [[0, 'effort'], [0.3, 'grin']], keys: [
  { t: 0, p: { ...up0, lean: 18, flip: 0 } },
  { t: 0.22, p: { ...apex, crouch: 0.8, lean: 26, flip: 25 }, e: 'in' },
  { t: 0.5, p: { ...apex, crouch: 0.9, lean: 28, flip: 190 }, e: 'lin' },
  { t: 0.76, p: { ...apex, crouch: 0.6, lean: 16, flip: 345 }, e: 'lin' },
  { t: 0.84, p: { ...fall, crouch: 0.2, flip: 360 }, e: 'out' },
  { t: 0.841, p: { ...fall, crouch: 0.2, flip: 0 }, e: 'hold' },
  { t: 1, p: { ...fall, lean: 12 } } ] };
const airBack: Clip = { id: 'air.back', base: 'air', blend: 2, keys: [
  { t: 0, p: { ...up0, lean: -10, flip: -6, lx: 0.6, rx: 0.4 } },
  { t: 0.5, p: { ...apex, lean: 4, flip: -16, hnod: 16 } },
  { t: 1, p: { ...fall, lean: 2, flip: -4, lx: 0.6, rx: 0.2 } } ] };
const landLight: Clip = { id: 'land.light', blend: 1, keys: [
  { t: 0, p: { crouch: 0.75, bsq: 0.22, msq: 0.12, hy: -0.04, hnod: 10, lean: 12, lx: 0.5, ly: 0.86, rx: 0.14, ry: 0.74 } },
  { t: 0.55, p: { crouch: 0.02, bsq: -0.05, hy: 0.03, ly: 1.18, ry: 1.03 }, e: 'out' },
  { t: 1, p: {} } ] };
const landHeavy: Clip = { id: 'land.heavy', blend: 1, face: 'effort', keys: [
  { t: 0, p: { crouch: 1, bsq: 0.38, msq: 0.26, hsq: 0.16, hy: -0.08, hnod: 22, lean: 20, lx: 0.55, ly: 0.5, lz: -0.4, lp: 10, rx: 0.2, ry: 0.42, rz: 0.7, rp: 20 } },
  { t: 0.3, p: { crouch: 0.8, bsq: 0.15, msq: 0.1, hy: 0.02, hnod: 10, lean: 16, lx: 0.5, ly: 0.6, rx: 0.15, ry: 0.5 }, e: 'out' },
  { t: 0.65, p: { crouch: 0, bsq: -0.08, msq: -0.05, hy: 0.06, hnod: -4, lean: 4, ly: 1.2, ry: 1.06 } },
  { t: 1, p: {} } ] };
const dashF: Clip = { id: 'dashF', blend: 2, face: 'angry', keys: [
  { t: 0, p: { lean: 4, bx: 0.14, bsq: -0.1, mx: 0.02, hx: -0.12, hnod: -8, crouch: 0.3, lx: 0.3, ly: 1.0, lp: 90, rx: -0.2, ry: 0.9, rp: 130 } },      // the lower ball shoots off first
  { t: 0.4, p: { lean: 30, bx: 0.05, mx: 0.02, hx: -0.04, hnod: -22, crouch: 0.4, lx: 0.2, ly: 0.9, lp: 120, rx: -0.45, ry: 0.86, rp: 165, twist: -50 } },
  { t: 0.78, p: { lean: -4, bx: 0.1, bsq: 0.1, mx: 0.03, hx: 0.1, hnod: 12, crouch: 0.3, lx: 0.66, ly: 1.16, rx: 0.3, ry: 1.0 }, e: 'out' },      // brakes, everything piles up in front
  { t: 1, p: {} } ] };
const dashB: Clip = { id: 'dashB', blend: 2, keys: [
  { t: 0, p: { lean: -14, bx: -0.14, bsq: -0.1, hx: 0.14, hnod: 14, crouch: 0.2, lx: 0.72, ly: 1.2, lp: 30, rx: 0.5, ry: 1.06, rp: 40 } },
  { t: 0.45, p: { y: 0.1, lean: -8, crouch: 0, bsq: -0.08, by: 0.05, hx: 0.05, hnod: 8, lx: 0.66, ly: 1.3, lp: 50, rx: 0.4, ry: 1.16, rp: 60 } },
  { t: 0.8, p: { lean: 14, crouch: 0.6, bsq: 0.16, hx: -0.06, hnod: 2, lx: 0.5, ly: 1.0, rx: 0.14, ry: 0.86 }, e: 'in' },
  { t: 1, p: {} } ] };
const rs: P = { lean: 40, crouch: 0.5, twist: -62, bx: 0.07, mx: -0.02, hx: 0.04, hnod: -30, lx: 0.6, ly: 0.72, lz: -0.2, lp: 15, rx: -0.6, ry: 0.72, rz: 0.4, rp: 178, rw: 0 };
const rush: Clip = { id: 'rush', loop: true, len: 14, blend: 3, face: 'angry', keys: [
  { t: 0, p: rs },
  { t: 0.5, p: { ...rs, lean: 43, by: 0.03, bsq: -0.05, hy: -0.02, ry: 0.8, rp: 170, ly: 0.68 } },
  { t: 1, p: rs } ] };

// ---------- parry ----------
const PY: P = { lean: 12, twist: 18, crouch: 0.22, bx: -0.05, mx: 0.04, hturn: -6, hnod: 6, lx: 0.74, ly: 1.34, lz: 0.02, lp: 92, lw: 0, rx: -0.3, ry: 0.96, rz: 0.45, rp: 165, rw: 0 };
const parry: Clip = { id: 'parry', blend: 1, face: 'effort', keys: [
  { t: 0, p: { lean: 2, twist: -44, crouch: 0.3, lx: 0.36, ly: 1.0, lp: 110, rx: 0.0, ry: 1.0, rp: 110 } },
  { t: 0.7, p: { ...PY, lx: 0.82, lean: 15 }, e: 'in' },
  { t: 1, p: PY, e: 'out' } ] };
const parryHit: Clip = { id: 'parry.hit', blend: 1, face: 'grin', keys: [
  { t: 0, p: { ...PY, x: 0.05, lean: 18, twist: 30, lx: 0.92, ly: 1.42, lp: 70, hx: 0.04, hnod: -6, bsq: 0.08, rx: -0.45 } },
  { t: 0.5, p: { ...PY, lean: 9, lx: 0.7 }, e: 'out' },
  { t: 1, p: PY } ] };
const parryEnd: Clip = { id: 'parry.end', blend: 2, keys: [{ t: 0, p: PY }, { t: 0.6, p: { lean: 4, crouch: 0.2, ly: 1.2 } }, { t: 1, p: {} }] };

// ---------- KO: 30 frames, then the last pose holds ----------
// The head is a child of the middle ball: its offsets are relative to where the belly lies.
const koEnd: P = { lean: 0, twist: -34, crouch: 0, bx: 0.06, bsq: 0.06, mx: -0.74, my: -0.7, msq: 0.12, hx: 0.46, hy: -0.55, hz: 0.78, hnod: -380, hturn: 70, htilt: 24, hsq: 0.05,
  lx: -0.8, ly: 1.05, lz: -0.25, lp: 80, lw: 0, rx: -0.45, ry: 0.08, rz: 0.95, rp: 5, rw: 30 };          // one arm sticks up like a flag, the head lies in front of the gap
const ko: Clip = { id: 'ko', blend: 1, face: [[0, 'shock'], [0.3, 'ko']], keys: [
  { t: 0, p: { lean: -22, crouch: 0, twist: -10, bx: 0.08, mx: -0.1, hx: -0.4, hy: 0.16, hsq: 0.2, hnod: -40, lx: 0.7, ly: 1.4, lp: 10, rx: 0.55, ry: 1.3, rp: 20 } },
  { t: 0.3, p: { lean: -6, crouch: 0, twist: -20, bx: 0.1, bsq: -0.06, mx: -0.42, my: -0.02, hx: -0.1, hy: 0.4, hz: 0.3, hnod: -150, lx: 0.1, ly: 1.5, lp: 60, rx: -0.1, ry: 1.4, rp: 80 }, e: 'out' },   // the stack shears apart, the head pops up
  { t: 0.6, p: { ...koEnd, mx: -0.7, my: -0.72, msq: 0.3, hx: 0.25, hy: -0.55, hz: 0.6, hsq: 0.25, hnod: -280, lx: -0.5, ly: 0.9, rx: -0.5, ry: 0.5, rp: 60 }, e: 'in' },     // belly and head hit the floor
  { t: 0.76, p: { ...koEnd, my: -0.58, msq: -0.04, hx: 0.38, hy: -0.44, hz: 0.7, hnod: -340, hsq: -0.05, ly: 1.2, rp: 20 }, e: 'out' },    // small bounce
  { t: 0.9, p: { ...koEnd, lx: -0.7, lp: 100 }, e: 'in' },
  { t: 1, p: koEnd } ] };

// ---------- specials ----------
const pat: P = { lean: 10, crouch: 0.25, twist: -40, hnod: 22, lx: 0.36, ly: 0.9, lz: -0.1, lp: 20, rx: 0.3, ry: 0.8, rz: 0.3, rp: 30 };
const recover: Clip = { id: 'special.recover', face: [[0, 'effort'], [0.75, 'grin']], keys: [     // pats fresh snow onto his belly
  { t: 0, p: { ...pat, lx: 0.55, ly: 0.5, rx: 0.5, ry: 0.4, crouch: 0.8, lean: 26 } },                   // scoops
  { t: 0.2, p: { ...pat, msq: -0.06 } },
  { t: 0.3, p: { ...pat, lx: 0.28, rx: 0.4, ry: 0.86, msq: 0.1 }, e: 'in' },
  { t: 0.42, p: { ...pat, lx: 0.42, rx: 0.24, ry: 0.74, msq: -0.05 } },
  { t: 0.54, p: { ...pat, lx: 0.26, ly: 1.0, rx: 0.4, msq: 0.1 }, e: 'in' },
  { t: 0.66, p: { ...pat, lx: 0.4, rx: 0.26, msq: -0.04 } },
  { t: 0.82, p: { crouch: 0, lean: -4, bsq: -0.06, msq: -0.1, hy: 0.05, hnod: -8, lx: 0.3, ly: 1.5, lz: -0.6, lp: 100, rx: 0.0, ry: 1.45, rz: 0.75, rp: 110 }, e: 'back' },   // ta-da
  { t: 1, p: {} } ] };
const eat: P = { lean: -4, twist: -20, crouch: 0.3, hnod: 6, hturn: 30, lx: 0.3, ly: 0.8, lz: -0.3, lp: 20, rx: 0.36, ry: 1.2, rz: 0.2, rp: 100, rw: -30 };
const lunch: Clip = { id: 'special.lunch', face: [[0, 'neutral'], [0.85, 'smug']], keys: [
  { t: 0, p: { ...eat, rx: 0.4, ry: 0.9, hnod: 20 } },                     // looks at the sandwich
  { t: 0.12, p: { ...eat, rx: 0.3, ry: 1.46, hnod: 12, hx: 0.03 }, e: 'io' },     // bite
  { t: 0.18, p: { ...eat, rx: 0.4, ry: 1.3, hnod: -2 } },
  { t: 0.24, p: { ...eat, rx: 0.42, ry: 1.2, hsq: 0.08, hnod: 2 } },          // chews
  { t: 0.3, p: { ...eat, rx: 0.42, ry: 1.2, hsq: -0.06, hnod: 4 } },
  { t: 0.36, p: { ...eat, rx: 0.42, ry: 1.2, hsq: 0.08, hnod: 2 } },
  { t: 0.42, p: { ...eat, rx: 0.42, ry: 1.2, hsq: -0.06, hnod: 4, hturn: 50 } },   // looks at the camera while chewing
  { t: 0.5, p: { ...eat, rx: 0.3, ry: 1.46, hnod: 12, hx: 0.03 }, e: 'io' },
  { t: 0.56, p: { ...eat, rx: 0.4, ry: 1.3, hnod: -2 } },
  { t: 0.62, p: { ...eat, hsq: 0.08 } }, { t: 0.68, p: { ...eat, hsq: -0.06 } }, { t: 0.74, p: { ...eat, hsq: 0.08 } }, { t: 0.8, p: { ...eat, hsq: -0.04 } },
  { t: 0.9, p: { ...eat, lean: -8, rx: 0.2, ry: 0.86, rz: 0.4, lx: 0.3, ly: 0.9, msq: 0.1, hnod: -6 } },     // pats his belly
  { t: 1, p: {} } ] };
const scream: P = { lean: -16, twist: -70, crouch: 0.1, bsq: -0.06, msq: -0.12, mx: 0.04, hx: -0.02, hy: 0.06, hnod: -34, hturn: 30, hsq: -0.12,
  lx: 0.3, ly: 0.75, lz: -0.75, lp: -40, lw: -30, rx: -0.3, ry: 0.72, rz: 0.8, rp: 220, rw: 30 };
const phase: Clip = { id: 'special.phase', face: [[0, 'effort'], [0.28, 'angry']], keys: [
  { t: 0, p: { lean: 26, crouch: 0.9, twist: -30, bsq: 0.15, msq: 0.15, hnod: 36, lx: 0.3, ly: 0.7, lz: -0.1, lp: 100, rx: 0.25, ry: 0.65, rz: 0.2, rp: 110 } },   // curls in
  { t: 0.24, p: { lean: 32, crouch: 1, twist: -30, bsq: 0.24, msq: 0.22, hnod: 46, hy: -0.04, lx: 0.26, ly: 0.66, lz: -0.05, lp: 110, rx: 0.22, ry: 0.6, rz: 0.15, rp: 120 } },
  { t: 0.32, p: scream, e: 'in' },
  { t: 0.4, p: { ...scream, x: 0.02, hx: 0.01, hy: 0.09, roll: 2, msq: -0.16 }, e: 'hold' },
  { t: 0.48, p: { ...scream, x: -0.02, hx: -0.05, hy: 0.05, roll: -2 }, e: 'hold' },
  { t: 0.56, p: { ...scream, x: 0.02, hy: 0.1, roll: 2, lean: -19 }, e: 'hold' },
  { t: 0.64, p: { ...scream, x: -0.02, hx: -0.05, roll: -2 }, e: 'hold' },
  { t: 0.72, p: { ...scream, x: 0.02, hy: 0.1, roll: 2, msq: -0.16 }, e: 'hold' },
  { t: 0.8, p: { ...scream, x: -0.01, lean: -20 }, e: 'hold' },
  { t: 1, p: {} } ] };

const S = [1, 2, 3, 4];
export default [
  idle, idleLow, idleWheels, idleTracks, idleSpring, idleChair, idleRobovac, walkF, walkB, crouch,
  { id: 'guard.high', keys: [{ t: 0, p: GH }] }, { id: 'guard.low', base: 'crouch', keys: [{ t: 0, p: GL }] },
  ...S.map((s) => blk('block.high', 'stand', GH, s)), ...S.map((s) => blk('block.low', 'crouch', GL, s)),
  ...S.map(hitHigh), ...S.map(hitMid), ...S.map(hitLow), ...S.map(hitCrouch),
  hitSpin, hitShock, hitPop, airhit, airhitSpin, down, getupUp, getupBack, crumple, wallsplat, dizzy,
  prejump, airUp, airFwd, airBack, landLight, landHeavy, dashF, dashB, rush, parry, parryHit, parryEnd, ko, recover, lunch, phase,
] satisfies Clip[];
