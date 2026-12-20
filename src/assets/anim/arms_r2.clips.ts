// Right arm (heavy): fish, cane, tree, glove, chicken. Attack clips in phase units: t 1 = contact.
import type { Clip } from '../../render/anim.ts';
import type { PartialPose } from '../../render/pose.ts';
import { sw, lback } from './arms_r1.clips.ts';
type P = PartialPose;

const hip: P = { lx: 0.12, ly: 0.94, lz: -0.42, lp: -40 };            // left hand on the hip

// ================= fish: insulting slaps =================
const fishFar: P = { ...hip, twist: 34, lean: 2, crouch: 0.1, hnod: -10, rx: -0.05, ry: 1.36, rz: -0.42, rp: 60, rw: -130 };      // fish over the far shoulder
const backhand: P = { ...hip, twist: -56, lean: 10, crouch: 0.15, x: 0.06, hnod: -12, htilt: 8, rx: 0.86, ry: 1.3, rz: 0.16, rp: 8, rw: 22 };
const fishCam: P = { ...hip, twist: -80, lean: 2, crouch: 0.1, hnod: -12, rx: 0.2, ry: 1.42, rz: 0.72, rp: 40, rw: 110 };         // where the backhand ends, where the forehand starts
const forehand: P = { ...hip, twist: 42, lean: 15, crouch: 0.2, x: 0.08, hnod: -8, htilt: -8, rx: 0.92, ry: 1.25, rz: 0.04, rp: 4, rw: -16 };
const fishSt: Clip = { id: 'r.fish.st', face: 'smug', keys: [
  { t: 0, p: {} }, { t: 0.6, p: fishFar },
  ...sw(backhand, fishCam, 'stand', 0.25),
  { t: 3, p: {} } ] };
const fishSt2: Clip = { id: 'r.fish.st2', face: 'smug', keys: [
  { t: 0, p: fishCam }, { t: 0.6, p: { ...fishCam, twist: -88, rx: 0.05, lean: -3 } },
  ...sw(forehand, { ...fishFar, lean: 10 }, 'stand', 0.25),
  { t: 3, p: {} } ] };
const fishSt3: Clip = { id: 'r.fish.st3', face: [[0, 'effort'], [1, 'angry'], [2.4, 'smug']], keys: [
  { t: 0, p: fishFar },
  { t: 0.3, p: { ...fishFar, spin: -30, crouch: 0.45, lean: 8, rx: -0.3, ry: 1.2, rw: -160 } },                       // coils the wrong way first
  { t: 0.7, p: { spin: 210, twist: 0, lean: 6, crouch: 0.4, lx: -0.2, ly: 1.2, lz: -0.6, rx: 0.5, ry: 1.2, rz: 0.75, rp: 0, rw: 80, hnod: -6 }, e: 'in' },   // back to the enemy, fish trailing
  { t: 1, p: { spin: 360, twist: 46, lean: 18, crouch: 0.25, x: 0.1, hx: 0.06, lx: -0.3, ly: 1.1, lz: -0.6, rx: 1.02, ry: 1.22, rz: 0.04, rp: 6, rw: -6 }, e: 'lin' },
  { t: 1.001, p: { spin: 0, twist: 46, lean: 18, crouch: 0.25, x: 0.1, hx: 0.06, lx: -0.3, ly: 1.1, lz: -0.6, rx: 1.02, ry: 1.22, rz: 0.04, rp: 6, rw: -6 }, e: 'hold' },
  { t: 2, p: { spin: 30, twist: 70, lean: 16, crouch: 0.25, x: 0.1, hx: 0.06, lx: -0.3, ly: 1.1, lz: -0.6, rx: 0.9, ry: 1.3, rz: -0.2, rp: 10, rw: -50 }, e: 'lin' },
  { t: 2.4, p: { spin: 60, twist: 100, lean: 6, crouch: 0.1, roll: -4, lx: -0.2, ly: 1.1, lz: -0.6, rx: 0.1, ry: 1.5, rz: -0.5, rp: 40, rw: -150 }, e: 'out' },
  { t: 2.75, p: { ...hip, twist: -20, lean: -4, hnod: -16, rx: 0.3, ry: 0.9, rz: 0.5, rp: -70 } },                    // fish dangles, nose up
  { t: 3, p: {} } ] };
const fishCr: Clip = { id: 'r.fish.cr', base: 'crouch', face: [[0, 'effort'], [2, 'smug']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: 26, twist: -50, bsq: 0.2, hnod: 18, rx: 0.3, ry: 0.2, rz: 0.4, rp: -50, lx: 0.3, ly: 0.5 } },
  ...sw({ lean: 4, twist: 20, crouch: 0.5, hnod: -10, rx: 0.52, ry: 1.36, rz: 0.1, rp: 72, lx: 0.1, ly: 0.7, lz: -0.4 },
    { lean: -10, twist: 40, crouch: 0, y: 0.12, bsq: -0.14, hnod: -26, rx: 0.36, ry: 2.02, rz: 0.05, rp: 104, lx: 0.0, ly: 0.9, lz: -0.45 }, 'crouch', 0.4),
  { t: 2.7, p: { bsq: 0.16, lean: 16, rx: 0.3, ry: 0.8, rp: -40 }, e: 'in' },
  { t: 3, p: {} } ] };
const shameUp: P = { ...hip, twist: -50, lean: -9, crouch: 0, bsq: -0.08, msq: -0.05, hnod: -20, hturn: 30, rx: 0.16, ry: 1.84, rz: 0.4, rp: 104, rw: 20 };
const fishFw: Clip = { id: 'r.fish.fw', face: 'smug', keys: [
  { t: 0, p: {} },
  { t: 0.4, p: shameUp, e: 'out' },                                   // draws himself up, fish held high: this is a formal matter
  { t: 0.86, p: { ...shameUp, lean: -12, ry: 1.9, rp: 112 } },
  ...sw({ ...hip, twist: 34, lean: 10, crouch: 0.1, x: 0.08, hnod: -14, rx: 0.9, ry: 1.36, rz: 0.04, rp: -8, rw: -18 },
    { ...hip, twist: 60, lean: 8, crouch: 0.1, hnod: -16, rx: 0.5, ry: 1.0, rz: -0.42, rp: -30, rw: -110 }, 'stand', 0.3, 2.5),
  { t: 2.8, p: { ...hip, twist: -20, lean: -6, crouch: 0, hnod: -22, hturn: 64, rx: 0.3, ry: 0.86, rz: 0.5, rp: -70 } },       // turns his nose away
  { t: 3, p: {} } ] };
const fishAir: Clip = { id: 'r.fish.air', base: 'air', face: 'grin', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: -12, crouch: 0.5, rx: 0.0, ry: 1.9, rz: 0.3, rp: 110, lx: 0.2, ly: 1.7, lz: -0.5 } },
  { t: 1, p: { flip: 58, lean: 12, crouch: 0, bsq: 0.1, msq: 0.1, hnod: -30, rx: 0.5, ry: 0.5, rz: 0.2, rp: -80, lx: 0.3, ly: 1.5, lz: -0.75, lp: 60 }, e: 'in' },      // belly first
  { t: 2, p: { flip: 66, lean: 14, crouch: 0, bsq: 0.14, msq: 0.14, hnod: -34, rx: 0.5, ry: 0.42, rz: 0.2, rp: -86, lx: 0.3, ly: 1.55, lz: -0.75, lp: 60 } },
  { t: 3, p: {} } ] };
const hopCam: P = { ...hip, y: 0.09, crouch: 0, bsq: -0.08, twist: -70, htilt: -12, hnod: -10, roll: -4, rx: 0.26, ry: 1.46, rz: 0.66, rp: 60, rw: 100 };
const hopFar: P = { ...hip, y: 0.09, crouch: 0, bsq: -0.08, twist: 30, htilt: 12, hnod: -10, roll: 4, rx: 0.0, ry: 1.42, rz: -0.42, rp: 60, rw: -130 };
const fishSp: Clip = { id: 'r.fish.sp', face: [[0, 'neutral'], [0.4, 'grin'], [2.3, 'smug']], keys: [
  { t: 0, p: {} },
  { f: 5, p: { ...hip, lean: 22, crouch: 0.45, hnod: 22, rx: 0.4, ry: 0.8, rz: 0.4, rp: -30 } },                      // a little bow to open the dance
  { f: 9, p: hopCam },
  { f: 12, p: { ...forehand, roll: 5, htilt: 12, bsq: 0.08 }, e: 'in' }, { f: 15, p: hopFar },
  { f: 18, p: { ...backhand, roll: -5, htilt: -12, bsq: 0.08 }, e: 'in' }, { f: 21, p: hopCam },
  { f: 24, p: { ...forehand, ry: 1.1, roll: 5, htilt: 12, bsq: 0.08 }, e: 'in' },
  { f: 28, p: { twist: -92, lean: -15, crouch: 0.4, bx: 0.08, hx: -0.08, lx: 0.6, ly: 1.3, lz: -0.2, lp: 30, rx: -0.5, ry: 1.5, rz: 0.4, rp: 140 }, e: 'out' },
  { f: 33, p: { ...lback, twist: 62, lean: 23, crouch: 0.2, x: 0.1, hx: 0.08, rx: 1.02, ry: 1.25, rz: 0.04, rp: 0, rw: -6 }, e: 'in' },
  { f: 35, p: { ...lback, twist: 74, lean: 22, crouch: 0.2, x: 0.1, hx: 0.08, rx: 0.94, ry: 1.2, rz: -0.14, rp: -6, rw: -36 }, e: 'lin' },
  { t: 2.4, p: { ...hip, twist: 96, lean: 10, rx: 0.2, ry: 1.0, rz: -0.5, rp: -30, rw: -130 }, e: 'out' },
  { t: 2.75, p: { ...hip, lean: 18, crouch: 0.4, hnod: 20, rx: 0.4, ry: 0.8, rz: 0.4, rp: -30 } },                      // and a bow to close it
  { t: 3, p: {} } ] };

// ================= cane =================
const caneSt: Clip = { id: 'r.cane.st', face: [[0, 'effort'], [2, 'grin']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { twist: -84, lean: -6, crouch: 0.3, bx: 0.06, hx: -0.06, rx: -0.34, ry: 1.2, rz: 0.45, rp: 8, rw: 160, lx: 0.55, ly: 1.2, lp: 20 } },
  { t: 1, p: { ...lback, twist: 44, lean: 17, crouch: 0.25, x: 0.1, hx: 0.06, rx: 0.9, ry: 1.15, rz: 0.1, rp: 0, rw: 0 }, e: 'in' },
  { t: 2, p: { ...lback, twist: 52, lean: 19, crouch: 0.25, x: 0.1, hx: 0.06, rx: 0.92, ry: 1.14, rz: 0.02, rp: 0, rw: -12 }, e: 'lin' },         // the hook is round his neck now
  { t: 2.35, p: { twist: -30, lean: -13, crouch: 0.4, bx: 0.08, hx: -0.08, rx: 0.3, ry: 1.1, rz: 0.3, rp: 4, rw: 0, lx: 0.4, ly: 1.1, lz: 0.2, lp: 0 }, e: 'in' },   // and he hauls
  { t: 2.7, p: { twist: -40, lean: -5, crouch: 0.3, rx: 0.1, ry: 1.0, rz: 0.45, rp: 40 } },
  { t: 3, p: {} } ] };
const caneCr: Clip = { id: 'r.cane.cr', base: 'crouch', face: 'effort', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: 26, twist: -60, bsq: 0.18, hnod: 16, rx: 0.36, ry: 0.22, rz: 0.4, rp: -10, lx: 0.3, ly: 0.5 } },
  ...sw({ lean: 6, twist: 20, crouch: 0.6, hnod: -8, rx: 0.6, ry: 0.92, rz: 0.1, rp: 34, lx: 0.0, ly: 0.7, lz: -0.45 },
    { lean: -12, twist: 50, crouch: 0.05, bsq: -0.12, hnod: -26, rx: 0.36, ry: 1.94, rz: 0.0, rp: 92, lx: -0.1, ly: 0.9, lz: -0.45 }, 'crouch', 0.55),
  { t: 3, p: {} } ] };
const cue: P = { twist: -70, lean: 40, crouch: 0.55, hnod: -34, hturn: 10, bx: -0.04, lx: 0.72, ly: 1.02, lz: 0.05, lp: 0, ry: 1.04, rz: 0.2, rp: 0, rw: 0 };
const caneFw: Clip = { id: 'r.cane.fw', face: [[0, 'neutral'], [1, 'effort'], [2, 'smug']], keys: [
  { t: 0, p: {} },
  { t: 0.3, p: { ...cue, rx: -0.2 }, e: 'out' },                      // bends over the table, bridge hand out
  { t: 0.5, p: { ...cue, rx: 0.0 } }, { t: 0.66, p: { ...cue, rx: -0.3 } }, { t: 0.78, p: { ...cue, rx: -0.05 } },     // practice strokes
  { t: 0.92, p: { ...cue, rx: -0.42, lean: 38 } },
  { t: 1, p: { ...cue, rx: 0.74, lean: 44, x: 0.1, hx: 0.04, twist: -20 }, e: 'in' },
  { t: 2.4, p: { ...cue, rx: 0.78, lean: 45, x: 0.1, twist: -16 } },         // stays down like a pro
  { t: 2.75, p: { lean: -4, crouch: 0.1, hnod: -10, rx: 0.3, ry: 1.3, rz: 0.4, rp: 90, lx: 0.4, ly: 1.2 } },     // chalks up
  { t: 3, p: {} } ] };
const caneAir: Clip = { id: 'r.cane.air', base: 'air', face: 'angry', keys: [
  { t: 0, p: {} },
  { t: 0.62, p: { twist: -70, lean: -18, crouch: 0.5, rx: -0.26, ry: 1.9, rz: 0.3, rp: 140, lx: 0.4, ly: 1.3, lz: -0.3 } },
  ...sw({ twist: 34, lean: 34, flip: 10, crouch: 0, bsq: -0.1, hnod: 12, rx: 0.8, ry: 0.62, rz: 0.1, rp: -38, lx: -0.2, ly: 1.4, lz: -0.4, lp: 150 },
    { twist: 60, lean: 46, flip: 20, crouch: 0.2, hnod: 20, rx: 0.5, ry: 0.22, rz: 0, rp: -84, lx: -0.3, ly: 1.5, lz: -0.4, lp: 150 }, 'air'),
  { t: 3, p: {} } ] };
const reach: P = { ...lback, twist: 78, lean: 31, crouch: 0.35, x: 0.2, bx: -0.12, mx: 0.05, hx: 0.12, hnod: -8, rx: 1.16, ry: 1.2, rz: 0, rp: 0, lx: -0.45, ly: 1.2 };
const caneSp: Clip = { id: 'r.cane.sp', face: [[0, 'grin'], [1, 'effort']], keys: [
  { t: 0, p: {} },
  { t: 0.3, p: { twist: -40, lean: -4, rx: 0.3, ry: 1.5, rz: 0.4, rp: 90, rr: 0, lx: 0.5, ly: 1.2, lp: 20, hnod: -6 } },
  { t: 0.5, p: { twist: -50, lean: -6, rx: 0.2, ry: 1.6, rz: 0.4, rp: 270, rr: 180, lx: 0.56, ly: 1.2, lp: 20 }, e: 'lin' },            // twirls it once
  { t: 0.7, p: { twist: -70, lean: -9, rx: 0.0, ry: 1.5, rz: 0.4, rp: 450, rr: 360, lx: 0.6, ly: 1.2, lp: 20 }, e: 'lin' },
  { t: 0.701, p: { twist: -70, lean: -9, rx: 0.0, ry: 1.5, rz: 0.4, rp: 90, rr: 0, lx: 0.6, ly: 1.2, lp: 20 }, e: 'hold' },
  { t: 0.88, p: { twist: -90, lean: -12, crouch: 0.4, bx: 0.1, hx: -0.08, rx: -0.4, ry: 1.2, rz: 0.4, rp: 0, lx: 0.62, ly: 1.2, lp: 10 } },
  { t: 1, p: reach, e: 'in' },                                        // one line from the lower ball to the hook
  { t: 2, p: { ...reach, rx: 1.18, lean: 33 } },
  { t: 2.4, p: { twist: -20, lean: -12, crouch: 0.4, bx: 0.08, hx: -0.06, rx: 0.3, ry: 1.1, rz: 0.3, rp: 6, lx: 0.4, ly: 1.1, lz: 0.2 }, e: 'in' },
  { t: 3, p: {} } ] };

// ================= tree: the body is the counterweight =================
const two: P = { lz: 0.14, lp: 0 };
const heave: P = { ...two, twist: -86, lean: 14, crouch: 0.45, bsq: 0.12, bx: 0.1, hx: 0.04, hnod: 10, rx: -0.46, ry: 1.2, rz: 0.36, rp: 16, rw: 166, lx: -0.34, ly: 1.12 };
const timber: P = { ...two, twist: 48, lean: -17, crouch: 0.35, bsq: 0.12, bx: 0.15, mx: -0.03, hx: -0.12, hnod: 10, rx: 0.72, ry: 1.1, rz: 0.1, rp: 0, rw: 0, lx: 0.5, ly: 1.06 };
const treeSt: Clip = { id: 'r.tree.st', face: [[0, 'effort'], [2.3, 'pain']], keys: [
  { t: 0, p: {} },
  { t: 0.25, p: { ...two, lean: 22, crouch: 0.55, bsq: 0.1, hnod: 14, rx: 0.4, ry: 0.7, rz: 0.3, rp: 30, lx: 0.3, ly: 0.72 } },
  { t: 0.62, p: heave }, { t: 0.9, p: { ...heave, twist: -98, bx: 0.14, roll: -3, rx: -0.54 } },
  ...sw(timber, { ...two, twist: 70, lean: 30, crouch: 0.5, bsq: 0.1, hx: 0.12, hnod: 22, rx: 0.86, ry: 0.5, rz: -0.1, rp: -12, rw: -40, lx: 0.66, ly: 0.52 }, 'stand', 0.2, 2.5),   // then the tree takes him with it
  { t: 2.8, p: { ...two, lean: 14, crouch: 0.4, rx: 0.5, ry: 0.7, rz: 0.3, rp: 30, lx: 0.36, ly: 0.74 } },
  { t: 3, p: {} } ] };
const treeCr: Clip = { id: 'r.tree.cr', base: 'crouch', face: [[0, 'effort'], [2.2, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { ...two, lean: 28, bsq: 0.24, hnod: 16, rx: 0.42, ry: 0.3, rz: 0.3, rp: -6, lx: 0.3, ly: 0.36 } },
  { t: 1, p: { ...two, lean: -8, crouch: 0.6, bsq: 0.14, bx: 0.08, hnod: -6, rx: 0.5, ry: 1.16, rz: 0.15, rp: 66, lx: 0.38, ly: 0.96 }, e: 'in' },
  { t: 2, p: { ...two, lean: -16, crouch: 0.3, bsq: 0.1, bx: 0.1, hnod: -16, rx: 0.34, ry: 1.6, rz: 0.15, rp: 92, lx: 0.26, ly: 1.36 }, e: 'lin' },
  { t: 2.4, p: { ...two, lean: -30, crouch: 0.2, bx: 0.14, hx: -0.12, hnod: -24, roll: 4, rx: 0.1, ry: 1.72, rz: 0.15, rp: 118, lx: 0.04, ly: 1.5 } },       // top-heavy: it nearly takes him over backwards
  { t: 2.75, p: { ...two, lean: 16, bsq: 0.16, rx: 0.4, ry: 0.6, rz: 0.3, rp: 30, lx: 0.3, ly: 0.56 }, e: 'in' },
  { t: 3, p: {} } ] };
const cocked: P = { ...two, twist: -60, lean: -31, crouch: 0.3, bsq: 0.14, bx: 0.13, hx: -0.15, hnod: -10, rx: -0.5, ry: 1.72, rz: 0.25, rp: 152, lx: -0.42, ly: 1.6 };
const treeFw: Clip = { id: 'r.tree.fw', face: [[0, 'effort'], [1, 'angry'], [2, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.22, p: { ...two, lean: 4, crouch: 0.4, bsq: 0.1, rx: 0.3, ry: 1.5, rz: 0.25, rp: 88, lx: 0.26, ly: 1.2 } },          // stands the tree up
  { t: 0.6, p: cocked },
  { t: 0.9, p: { ...cocked, lean: -37, rp: 166, roll: 3, hx: -0.18, rx: -0.58 } },
  { t: 1, p: { ...two, twist: 10, lean: 24, crouch: 0.3, x: 0.1, bx: -0.04, hx: 0.08, hnod: 8, rx: 0.72, ry: 1.5, rz: 0.1, rp: 22, lx: 0.5, ly: 1.4 }, e: 'in' },
  { t: 2, p: { ...two, twist: 14, lean: 44, flip: 14, y: 0.16, crouch: 0.1, hx: 0.12, hnod: 24, rx: 0.86, ry: 0.56, rz: 0.1, rp: -14, lx: 0.66, ly: 0.6 }, e: 'lin' },     // the slam lifts HIM off the floor
  { t: 2.3, p: { ...two, twist: 14, lean: 40, flip: 24, y: 0.3, crouch: 0, hx: 0.1, hnod: 10, rx: 0.86, ry: 0.4, rz: 0.1, rp: -20, lx: 0.66, ly: 0.44 }, e: 'out' },
  { t: 2.7, p: { ...two, lean: 20, crouch: 0.7, bsq: 0.2, hnod: 14, rx: 0.6, ry: 0.5, rz: 0.2, rp: 0, lx: 0.44, ly: 0.52 }, e: 'in' },
  { t: 3, p: {} } ] };
const treeAir: Clip = { id: 'r.tree.air', base: 'air', face: 'shock', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { ...two, lean: -16, crouch: 0.5, rx: -0.1, ry: 1.86, rz: 0.2, rp: 120, lx: -0.12, ly: 1.7 } },
  { t: 1, p: { ...two, flip: 22, lean: 30, crouch: 0, hx: -0.1, hnod: -8, rx: 0.7, ry: 0.56, rz: 0.1, rp: -44, lx: 0.5, ly: 0.7 }, e: 'in' },
  { t: 2, p: { ...two, flip: 30, lean: 36, crouch: 0, hx: -0.12, hnod: -8, rx: 0.66, ry: 0.4, rz: 0.1, rp: -56, lx: 0.46, ly: 0.54 } },      // hangs on behind it
  { t: 3, p: {} } ] };
const ham = (spin: number, roll = 0): P => ({ ...timber, spin, roll, lean: -20, hx: -0.14 });
const treeSp: Clip = { id: 'r.tree.sp', face: [[0, 'effort'], [1, 'angry'], [2.2, 'dizzy']], keys: [
  { t: 0, p: {} },
  { f: 6, p: { ...two, lean: 22, crouch: 0.55, bsq: 0.1, rx: 0.4, ry: 0.7, rz: 0.3, rp: 30, lx: 0.3, ly: 0.72 } },
  { f: 14, p: heave },
  { f: 20, p: ham(0), e: 'in' }, { f: 25, p: ham(180, 3), e: 'lin' }, { f: 30, p: ham(360, -3), e: 'lin' }, { f: 35, p: ham(540, 3), e: 'lin' }, { f: 40, p: ham(720, -3), e: 'lin' },
  { f: 43, p: ham(800, 4), e: 'lin' },
  { t: 2.5, p: { ...ham(1080, -5), lean: -8, rx: 0.6, ry: 0.8, rp: -10, ly: 0.8 }, e: 'out' },          // one more turn he did not order
  { t: 2.501, p: { ...ham(0, -5), lean: -8, rx: 0.6, ry: 0.8, rp: -10, ly: 0.8 }, e: 'hold' },
  { t: 2.78, p: { ...two, lean: 8, roll: 6, hx: 0.08, htilt: -12, crouch: 0.3, rx: 0.5, ry: 0.6, rz: 0.3, rp: 20, lx: 0.3, ly: 0.7 } },
  { t: 3, p: {} } ] };

// ================= glove: spring punch, the recoil is his problem =================
const cock: P = { twist: -88, lean: -9, crouch: 0.45, bx: 0.06, hx: -0.06, rx: -0.42, ry: 1.12, rz: 0.4, rp: 0, lx: 0.62, ly: 1.14, lz: -0.1, lp: 10 };
const pow: P = { ...lback, twist: 64, lean: 19, crouch: 0.25, x: 0.1, bx: -0.05, mx: 0.05, hx: 0.08, rx: 1.12, ry: 1.12, rz: 0.02, rp: 0 };
const gloveSt: Clip = { id: 'r.glove.st', face: [[0, 'effort'], [1, 'angry'], [1.6, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.5, p: cock }, { t: 0.9, p: { ...cock, crouch: 0.55, rx: -0.5, bsq: 0.1 } },                     // compresses like the spring
  { t: 1, p: pow, e: 'in' },
  { t: 2, p: { ...pow, lean: -14, x: -0.1, bx: 0.1, mx: -0.06, hx: -0.14, hnod: -14, crouch: 0.05, twist: 40 }, e: 'out' },       // the glove stays, he goes backwards
  { t: 2.4, p: { twist: 0, lean: -22, x: -0.18, bx: 0.08, hx: -0.1, hnod: -10, roll: 4, crouch: 0.1, rx: 0.7, ry: 1.0, rz: 0.3, rp: -10, lx: 0.3, ly: 1.4, lz: -0.6, lp: 100 } },
  { t: 2.75, p: { lean: 12, x: -0.06, crouch: 0.4, rx: 0.3, ry: 0.9, rp: 40 } },
  { t: 3, p: {} } ] };
const gloveCr: Clip = { id: 'r.glove.cr', base: 'crouch', face: [[0, 'effort'], [1, 'grin']], keys: [
  { t: 0, p: {} },
  { t: 0.7, p: { lean: 20, bsq: 0.4, msq: 0.3, hsq: 0.15, hy: -0.06, hnod: 14, rx: 0.3, ry: 0.3, rz: 0.4, rp: 90, lx: 0.3, ly: 0.4 } },      // the lid closes
  { t: 1, p: { crouch: 0, y: 0.12, lean: -3, twist: 30, bsq: -0.32, msq: -0.22, hsq: -0.1, hy: 0.1, hnod: -24, rx: 0.42, ry: 2.12, rz: 0.1, rp: 90, lx: 0.1, ly: 0.9, lz: -0.6, lp: -60 }, e: 'in' },
  { t: 1.5, p: { crouch: 0, y: 0.22, lean: -6, roll: 7, twist: 30, bsq: -0.2, msq: -0.14, hy: 0.06, hz: 0.06, hnod: -24, rx: 0.4, ry: 2.2, rz: 0.2, rp: 96, lx: 0.1, ly: 1.0, lz: -0.6, lp: -60 } },   // boing
  { t: 2, p: { crouch: 0, y: 0.2, lean: -4, roll: -7, twist: 30, bsq: -0.24, msq: -0.16, hy: 0.08, hz: -0.06, hnod: -20, rx: 0.4, ry: 2.16, rz: 0.0, rp: 86, lx: 0.1, ly: 1.0, lz: -0.6, lp: -60 } },
  { t: 2.3, p: { crouch: 0.2, y: 0.08, roll: 5, bsq: -0.1, hz: 0.04, rx: 0.4, ry: 1.8, rz: 0.2, rp: 94, lx: 0.2, ly: 0.9 } },
  { t: 2.65, p: { bsq: 0.2, roll: -3, rx: 0.3, ry: 0.9, rp: 80 } },
  { t: 3, p: {} } ] };
const gloveFw: Clip = { id: 'r.glove.fw', face: [[0, 'effort'], [1, 'angry']], keys: [
  { t: 0, p: {} },
  { t: 0.35, p: { ...cock, lean: 4, rx: -0.5, ry: 0.8, rp: -100 } },                          // the arm goes all the way round the back
  { t: 0.7, p: { twist: -70, lean: -17, crouch: 0.2, bsq: -0.06, hx: -0.08, hnod: -12, rx: -0.36, ry: 1.96, rz: 0.3, rp: 118, lx: 0.66, ly: 1.1, lz: -0.1, lp: -10 } },
  ...sw({ ...lback, twist: 50, lean: 27, crouch: 0.4, x: 0.1, hx: 0.1, hnod: 12, rx: 1.0, ry: 1.56, rz: 0.04, rp: -48 },
    { ...lback, twist: 60, lean: 38, crouch: 0.55, hx: 0.12, hnod: 22, rx: 1.04, ry: 0.7, rz: 0.04, rp: -74 }, 'stand', 0.4, 2.35),
  { t: 3, p: {} } ] };
const gloveAir: Clip = { id: 'r.glove.air', base: 'air', face: 'angry', keys: [
  { t: 0, p: {} },
  { t: 0.62, p: { ...cock, crouch: 0.6, lean: -14, rx: -0.4, ry: 1.6, rp: -40, lx: 0.6, ly: 0.9, lp: -40 } },
  { t: 1, p: { ...lback, twist: 60, lean: 34, crouch: 0, bsq: -0.1, hnod: 10, rx: 1.0, ry: 0.42, rz: 0.04, rp: -40, lx: -0.4, ly: 1.5 }, e: 'in' },
  { t: 2, p: { ...lback, twist: 50, lean: 22, y: 0.06, crouch: 0, hnod: 4, hx: -0.06, rx: 1.02, ry: 0.4, rz: 0.04, rp: -40, lx: -0.4, ly: 1.5 }, e: 'out' },
  { t: 3, p: {} } ] };
const crank: P = { twist: -84, lean: -6, crouch: 0.4, lx: 0.64, ly: 1.16, lz: -0.1, lp: 10, rz: 0.45 };
const gloveSp: Clip = { id: 'r.glove.sp', face: [[0, 'effort'], [1, 'angry'], [1.5, 'shock'], [2.5, 'dizzy']], keys: [
  { t: 0, p: {} },
  { t: 0.2, p: { ...crank, rx: -0.3, ry: 1.5, rp: 90 } }, { t: 0.35, p: { ...crank, rx: -0.6, ry: 1.1, rp: 180 }, e: 'lin' },         // winds the arm up like a clockwork toy
  { t: 0.5, p: { ...crank, rx: -0.3, ry: 0.7, rp: 270 }, e: 'lin' }, { t: 0.65, p: { ...crank, rx: -0.05, ry: 1.1, rp: 360 }, e: 'lin' },
  { t: 0.651, p: { ...crank, rx: -0.05, ry: 1.1, rp: 0 }, e: 'hold' },
  { t: 0.9, p: { ...crank, twist: -100, lean: -24, crouch: 0.6, bsq: 0.14, bx: 0.12, hx: -0.12, rx: -0.6, ry: 1.12, rp: 0 } },
  { t: 1, p: { ...pow, twist: 84, lean: 35, x: 0.2, bx: -0.12, hx: 0.14, rx: 1.16, crouch: 0.35 }, e: 'in' },
  { t: 2, p: { ...pow, twist: 50, lean: -24, x: -0.16, y: 0.06, bx: 0.14, mx: -0.08, hx: -0.2, hnod: -20, crouch: 0, rx: 1.14 }, e: 'out' },          // recoil
  { t: 2.4, p: { twist: 10, lean: -30, x: -0.25, bx: 0.1, hx: -0.14, roll: 6, crouch: 0.1, rx: 0.6, ry: 0.9, rz: 0.3, rp: -20, lx: 0.2, ly: 1.5, lz: -0.6, lp: 100 } },
  { t: 2.72, p: { lean: 14, x: -0.1, roll: -4, crouch: 0.4, hx: 0.06, rx: 0.3, ry: 0.8, rp: 20 } },
  { t: 3, p: {} } ] };

// ================= chicken: held by the legs, at arm's length =================
const away: P = { hturn: 62, hnod: -12 };                            // cannot bear to look
const chickenSt: Clip = { id: 'r.chicken.st', face: 'sad', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { ...hip, twist: -60, lean: -6, rx: -0.05, ry: 1.66, rz: 0.4, rp: 124 } },
  ...sw({ ...hip, ...away, twist: 30, lean: 12, crouch: 0.2, x: 0.06, rx: 0.84, ry: 1.32, rz: 0.06, rp: -6 },
    { ...hip, ...away, twist: 40, lean: 10, crouch: 0.2, rx: 0.74, ry: 0.84, rz: 0.06, rp: -64 }, 'stand', 0.25),
  { t: 3, p: {} } ] };
const chickenCr: Clip = { id: 'r.chicken.cr', base: 'crouch', face: [[0, 'neutral'], [1, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: 24, hnod: 18, bsq: 0.14, rx: 0.4, ry: 0.3, rz: 0.3, rp: 60, lx: 0.4, ly: 0.5 } },
  { t: 1, p: { lean: 2, crouch: 0.5, y: 0.04, hnod: -10, hx: -0.04, rx: 0.46, ry: 1.5, rz: 0.1, rp: 84, lx: 0.3, ly: 0.6, lz: -0.5, lp: -40 }, e: 'in' },     // the chicken takes off, he is luggage
  { t: 2, p: { lean: -6, crouch: 0, y: 0.2, bsq: -0.16, by: -0.08, hnod: -20, hx: -0.06, rx: 0.4, ry: 2.08, rz: 0.1, rp: 92, lx: 0.3, ly: 0.7, lz: -0.6, lp: -60 }, e: 'out' },
  { t: 2.4, p: { lean: -4, crouch: 0, y: 0.14, bsq: -0.12, by: -0.06, roll: 4, hnod: -16, rx: 0.36, ry: 2.04, rz: 0.1, rp: 98, lx: 0.3, ly: 0.7, lz: -0.6, lp: -60 } },
  { t: 2.75, p: { bsq: 0.2, lean: 16, rx: 0.3, ry: 0.9, rp: 60 }, e: 'in' },
  { t: 3, p: {} } ] };
const flapUp: P = { twist: -88, lean: 0, crouch: 0.2, hturn: 70, lx: 0.3, ly: 1.42, lz: -0.3, lp: 60, rx: -0.3, ry: 1.42, rz: 0.4, rp: 110 };      // chest to the audience, elbows out
const flapDn: P = { ...flapUp, crouch: 0.4, lx: 0.3, ly: 1.0, rx: -0.3, ry: 1.0, lp: 0, rp: 170, hnod: 8 };
const wig = (roll: number): P => ({ ...flapDn, crouch: 0.85, bsq: 0.12, roll, hz: roll * 0.01, htilt: -roll * 2 });
const peck = (ry: number): P => ({ ...hip, twist: 36, lean: 14, crouch: 0.3, x: 0.06, hturn: 40, rx: 0.86, ry, rz: 0.06, rp: 0 });
const chickenFw: Clip = { id: 'r.chicken.fw', face: [[0, 'neutral'], [0.3, 'grin']], keys: [
  { t: 0, p: {} },
  { f: 4, p: flapUp }, { f: 7, p: flapDn }, { f: 10, p: flapUp }, { f: 13, p: wig(7) },
  { f: 17, p: peck(1.26), e: 'in' }, { f: 20, p: wig(-7) },
  { f: 23, p: peck(1.0), e: 'in' }, { f: 26, p: wig(7) },
  { f: 29, p: peck(1.4), e: 'in' }, { f: 31, p: peck(1.36), e: 'lin' },
  { f: 36, p: { twist: -80, lean: 4, crouch: 0.1, hturn: 70, lx: 0.2, ly: 1.5, lz: 0.0, lp: 90, rx: 0.1, ry: 1.5, rz: 0.2, rp: 90 }, e: 'in' },      // clap
  { t: 3, p: {} } ] };
const chickenAir: Clip = { id: 'r.chicken.air', base: 'air', face: 'sad', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { ...away, lean: -8, crouch: 0.5, rx: 0.2, ry: 1.8, rz: 0.3, rp: 100, lx: 0.3, ly: 1.2 } },
  { t: 1, p: { ...away, lean: 20, crouch: 0.3, rx: 0.62, ry: 0.5, rz: 0.1, rp: -78, lx: 0.2, ly: 1.4, lz: -0.6, lp: 60 }, e: 'in' },         // lets it hang underneath, with two fingers
  { t: 2, p: { ...away, lean: 22, crouch: 0.35, rx: 0.62, ry: 0.4, rz: 0.1, rp: -86, lx: 0.2, ly: 1.44, lz: -0.6, lp: 60 } },
  { t: 3, p: {} } ] };
const chickenSp: Clip = { id: 'r.chicken.sp', face: [[0, 'effort'], [2, 'neutral'], [2.6, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.3, p: { lean: 6, hnod: 14, rx: 0.4, ry: 1.2, rz: 0.3, rp: 60, lx: 0.5, ly: 1.2, lz: 0.1, lp: 60 } },                    // one last look at it
  { t: 0.8, p: { twist: -90, lean: -12, crouch: 0.35, bx: 0.08, hx: -0.06, rx: -0.5, ry: 1.36, rz: 0.4, rp: 20, rw: 170, lx: 0.6, ly: 1.2, lp: 20 } },
  ...sw({ ...lback, twist: 62, lean: 20, crouch: 0.25, x: 0.1, hx: 0.06, rx: 1.02, ry: 1.36, rz: 0.04, rp: 6, rw: 0 },
    { ...lback, twist: 100, lean: 12, rx: 0.3, ry: 1.0, rz: -0.5, rp: -20, rw: -120 }, 'stand', 0.3, 2.3),
  { t: 2.7, p: { lean: -4, hnod: -14, rx: 0.5, ry: 1.56, rz: 0.2, rp: 90, lx: 0.3, ly: 1.0 } },            // hand up, waiting for it to come back
  { t: 3, p: {} } ] };

export default [
  fishSt, fishSt2, fishSt3, fishCr, fishFw, fishAir, fishSp, caneSt, caneCr, caneFw, caneAir, caneSp,
  treeSt, treeCr, treeFw, treeAir, treeSp, gloveSt, gloveCr, gloveFw, gloveAir, gloveSp,
  chickenSt, chickenCr, chickenFw, chickenAir, chickenSp,
] satisfies Clip[];
