// Lower body (b.*), head (h.*) and back (k.*) moves. Attack clips in phase units: t 1 = contact.
import type { Clip, Key } from '../../render/anim.ts';
import type { PartialPose } from '../../render/pose.ts';
type P = PartialPose;

const armsBack: P = { lx: -0.3, ly: 1.22, lz: -0.62, lp: 150, rx: -0.42, ry: 1.12, rz: 0.72, rp: 160 };
const armsUp: P = { lx: 0.3, ly: 1.66, lz: -0.5, lp: 100, rx: 0.0, ry: 1.6, rz: 0.7, rp: 110 };
const tee: P = { twist: -88, hturn: 70, lx: 0.82, ly: 1.16, lz: 0, lp: 0, lw: 0, rx: -0.82, ry: 1.16, rz: 0.1, rp: 180, rw: 0 };       // chest to the camera, arms along the fight line

// ================= ball =================
const bump: P = { ...armsBack, x: 0.1, lean: -21, crouch: 0, bx: 0.14, mx: 0.3, msq: 0.14, hx: -0.15, hnod: -12, twist: -60 };
const ballSt: Clip = { id: 'b.ball.st', face: [[0, 'effort'], [1, 'angry']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: 20, crouch: 0.45, bx: -0.05, mx: -0.15, msq: -0.08, hx: 0.06, hnod: 16, lx: 0.56, ly: 1.0, lp: 10, rx: 0.4, ry: 0.9, rp: 30 } },     // sucks the belly in
  { t: 1, p: bump, e: 'in' },                                                // and out it goes, everything else is left behind
  { t: 2, p: { ...bump, mx: 0.34, lean: -18, hx: -0.1 }, e: 'lin' },
  { t: 2.35, p: { lean: 10, crouch: 0.3, mx: -0.05, msq: -0.06, hx: 0.08, hnod: 10, lx: 0.5, ly: 1.1, rx: 0.2, ry: 0.95 }, e: 'out' },       // wobbles back
  { t: 2.7, p: { lean: 3, mx: 0.03, msq: 0.04, hx: -0.02 } },
  { t: 3, p: {} } ] };
const slide: P = { ...armsUp, lean: -44, crouch: 0.5, bx: 0.46, bsq: 0.12, broll: 200, mx: 0.05, my: -0.14, hx: -0.04, hnod: -20, lx: 0.1, ly: 1.5, rx: -0.2, ry: 1.4 };
const ballCr: Clip = { id: 'b.ball.cr', base: 'crouch', face: [[0, 'effort'], [1, 'grin']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: 22, bx: -0.14, bsq: -0.1, hnod: 14, lx: 0.5, ly: 0.8, rx: 0.3, ry: 0.7 } },
  { t: 1, p: slide, e: 'in' },                                               // the lower ball rolls out from under him
  { t: 2, p: { ...slide, bx: 0.52, broll: 420, lean: -50, my: -0.2 }, e: 'lin' },
  { t: 2.5, p: { lean: 10, bx: -0.06, bsq: 0.14, hnod: 10, hy: 0.06, my: 0.05, lx: 0.5, ly: 0.9, rx: 0.2, ry: 0.8 }, e: 'io' },                 // hops back onto it
  { t: 3, p: {} } ] };
const tuck: P = { crouch: 1, lean: 34, by: 0.14, bx: 0.06, hnod: 36, hx: 0.04, hy: -0.04, lx: 0.4, ly: 0.62, lz: -0.2, lp: 0, rx: 0.36, ry: 0.56, rz: 0.3, rp: 10 };
const ballAir: Clip = { id: 'b.ball.air', base: 'air', face: 'effort', keys: [
  { t: 0, p: {} },
  { t: 0.5, p: { ...armsUp, crouch: 0, bsq: -0.1, lean: -6 } },
  { t: 1, p: { ...tuck, flip: 20 }, e: 'in' },
  { t: 2, p: { ...tuck, flip: 110 }, e: 'lin' },
  { t: 2.5, p: { ...tuck, crouch: 0.6, flip: 20 } },
  { t: 3, p: {} } ] };

// ================= wheels =================
const wheelie: P = { flip: -26, y: 0.06, lean: 14, crouch: 0.2, bx: 0.08, hnod: 12, lx: 0.7, ly: 1.3, lz: -0.5, lp: 20, rx: 0.5, ry: 1.2, rz: 0.7, rp: 30 };
const wheelsSt: Clip = { id: 'b.wheels.st', face: [[0, 'effort'], [1, 'grin'], [2.3, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.5, p: { lean: 18, crouch: 0.5, x: -0.06, hnod: 10, lx: 0.4, ly: 0.9, rx: 0.1, ry: 0.8 } },
  { t: 1, p: wheelie, e: 'in' },
  { t: 2, p: { ...wheelie, flip: -32, ly: 1.5, ry: 1.0, lean: 18 }, e: 'lin' },                 // arms windmill
  { t: 2.35, p: { flip: 7, lean: 16, crouch: 0.5, bsq: 0.18, hx: 0.08, hnod: 16, lx: 0.6, ly: 0.9, rx: 0.3, ry: 0.8 }, e: 'in' },      // front comes down hard
  { t: 3, p: {} } ] };
const drift: P = { spin: 78, roll: -16, lean: -14, bx: 0.1, hturn: -40, lx: 0.3, ly: 1.0, lz: -0.75, lp: 0, rx: 0.2, ry: 0.9, rz: 0.85, rp: 0 };
const wheelsCr: Clip = { id: 'b.wheels.cr', base: 'crouch', face: [[0, 'effort'], [1, 'smug']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { spin: -24, roll: 8, lean: 20, lx: 0.5, ly: 0.8, rx: 0.3, ry: 0.7 } },            // steers the wrong way first
  { t: 1, p: drift, e: 'in' },
  { t: 2, p: { ...drift, spin: 96, roll: -20 }, e: 'lin' },
  { t: 2.5, p: { spin: -14, roll: 8, lean: 14, lx: 0.5, ly: 0.8, rx: 0.3, ry: 0.7 } },             // catches it
  { t: 3, p: {} } ] };
const wheelsAir: Clip = { id: 'b.wheels.air', base: 'air', face: 'grin', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { crouch: 0.7, lean: 10, by: 0.14, lx: 0.4, ly: 1.0, rx: 0.1, ry: 0.9 } },
  { t: 1, p: { ...armsUp, crouch: 0, lean: -8, by: -0.14, bsq: 0.12, hnod: 14, hy: 0.04 }, e: 'in' },         // sits down on him
  { t: 2, p: { ...armsUp, crouch: 0, lean: -10, by: -0.16, bsq: 0.16, hnod: 16, hy: 0.06, ly: 1.74, ry: 1.68 } },
  { t: 3, p: {} } ] };

// ================= tracks =================
const ram: P = { x: 0.1, lean: 26, crouch: 0.45, bx: 0.14, twist: -50, hnod: 30, hx: 0.04, lx: 0.5, ly: 1.2, lz: 0.0, lp: 120, rx: 0.42, ry: 1.0, rz: 0.2, rp: 60 };
const tracksSt: Clip = { id: 'b.tracks.st', face: 'angry', keys: [
  { t: 0, p: {} },
  { t: 0.55, p: { x: -0.1, lean: -6, crouch: 0.3, hx: 0.04, lx: 0.4, ly: 1.3, lp: 110, rx: 0.3, ry: 1.1, rz: 0.2, rp: 70 } },     // reverses a little
  { t: 1, p: ram, e: 'in' },                                                  // head down, arms crossed in front
  { t: 2, p: { ...ram, x: 0.14, lean: 30 }, e: 'lin' },
  { t: 2.4, p: { lean: -4, crouch: 0.2, hx: -0.06, hnod: -4, bsq: 0.08 }, e: 'out' },
  { t: 3, p: {} } ] };
const jackU: P = { y: 0.14, crouch: 0.2, bsq: -0.14, lean: 10, hy: -0.04, hnod: 12, lx: 0.44, ly: 0.9, lz: -0.2, lp: -80, rx: 0.4, ry: 0.86, rz: 0.3, rp: -80 };
const jackD: P = { y: 0, crouch: 1, bsq: 0.3, msq: 0.14, lean: 14, hy: 0.06, hsq: 0.1, hnod: -6, lx: 0.44, ly: 0.56, lz: -0.2, lp: -80, rx: 0.4, ry: 0.52, rz: 0.3, rp: -80 };
const tracksCr: Clip = { id: 'b.tracks.cr', base: 'crouch', face: 'effort', keys: [      // he is the pneumatic drill
  { t: 0, p: {} }, { f: 6, p: { ...jackD, bsq: 0.2 } }, { f: 10, p: jackU, e: 'out' },
  { f: 13, p: jackD, e: 'in' }, { f: 15, p: { ...jackU, y: 0.1 }, e: 'out' },
  { f: 17, p: { ...jackD, roll: 3 }, e: 'in' }, { f: 20, p: { ...jackU, y: 0.12 }, e: 'out' },
  { f: 22, p: { ...jackD, roll: -3, bsq: 0.36 }, e: 'in' }, { f: 26, p: { ...jackU, y: 0.04 }, e: 'out' },
  { t: 3, p: {} } ] };
const roller: P = { flip: 70, crouch: 0, bsq: 0.16, msq: 0.16, lean: 4, hnod: -40, lx: 0.3, ly: 2.0, lz: -0.3, lp: 90, rx: 0.2, ry: 1.9, rz: 0.4, rp: 90 };
const tracksAir: Clip = { id: 'b.tracks.air', base: 'air', face: 'angry', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { ...armsUp, crouch: 0.3, lean: -10, flip: -10 } },
  { t: 1, p: roller, e: 'in' },                                               // flat as a plank
  { t: 2, p: { ...roller, flip: 84, bsq: 0.2, msq: 0.2 } },
  { t: 2.6, p: { flip: 20, crouch: 0.5, lean: 10 } },
  { t: 3, p: {} } ] };

// ================= spring =================
const springSt: Clip = { id: 'b.spring.st', face: [[0, 'effort'], [1, 'grin']], keys: [
  { t: 0, p: {} },
  { t: 0.65, p: { crouch: 1, bsq: 0.42, msq: 0.2, hsq: 0.1, hy: -0.06, lean: 8, lx: 0.4, ly: 0.7, rx: 0.2, ry: 0.6 } },
  { t: 1, p: { ...armsBack, x: 0.1, y: 0.12, crouch: 0, bsq: -0.32, msq: -0.1, lean: -12, bx: 0.1, mx: 0.16, hx: -0.1, hy: -0.04, hnod: -10, ly: 0.9, ry: 0.8 }, e: 'in' },
  { t: 2, p: { ...armsBack, x: 0.1, y: 0.26, crouch: 0, bsq: -0.16, lean: -8, by: 0.06, mx: 0.1, hy: 0.04, ly: 1.2, ry: 1.1 }, e: 'out' },
  { t: 2.4, p: { crouch: 0.9, bsq: 0.3, hy: -0.05, lean: 10, ly: 1.3, ry: 1.2 }, e: 'in' },
  { t: 2.65, p: { y: 0.06, crouch: 0, bsq: -0.14, hy: 0.04, ly: 1.0, ry: 0.9 } },                          // one small boing after
  { t: 2.85, p: { crouch: 0.4, bsq: 0.12 } },
  { t: 3, p: {} } ] };
const trip: P = { lean: -24, bx: 0.72, bsq: -0.2, by: -0.04, my: -0.2, hx: -0.06, hnod: -16, lx: 0.5, ly: 1.2, lz: -0.6, lp: 60, rx: 0.2, ry: 1.1, rz: 0.75, rp: 80 };
const springCr: Clip = { id: 'b.spring.cr', base: 'crouch', face: [[0, 'effort'], [1, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.7, p: { bx: -0.16, bsq: 0.3, lean: 22, hnod: 12, lx: 0.5, ly: 0.7, rx: 0.3, ry: 0.6 } },
  { t: 1, p: trip, e: 'in' },                                                 // the base shoots out along the floor, the rest sits down
  { t: 2, p: { ...trip, bx: 0.76 } },
  { t: 2.4, p: { bx: -0.1, bsq: 0.2, lean: 20, hy: 0.06, my: 0.06, hnod: 10 }, e: 'in' },                   // and snaps back
  { t: 2.7, p: { bx: 0.04, lean: 10 } },
  { t: 3, p: {} } ] };
const pogo = (by: number, sq: number): P => ({ crouch: 0.1, lean: 6, by, bsq: sq, hy: -by * 0.3, hnod: 10, lx: 0.4, ly: 1.1 + by * 0.3, lz: -0.2, lp: 90, rx: 0.36, ry: 1.06 + by * 0.3, rz: 0.3, rp: 90 });
const springAir: Clip = { id: 'b.spring.air', base: 'air', face: 'grin', keys: [
  { t: 0, p: {} }, { t: 0.6, p: pogo(0.1, 0.2) },
  { t: 1, p: pogo(-0.24, -0.3), e: 'in' }, { t: 1.25, p: pogo(-0.04, 0.2) }, { t: 1.5, p: pogo(-0.24, -0.3) }, { t: 1.75, p: pogo(-0.04, 0.2) }, { t: 2, p: pogo(-0.24, -0.3) },
  { t: 2.5, p: pogo(0.04, 0.24) }, { t: 3, p: {} } ] };

// ================= chair =================
const chairSt: Clip = { id: 'b.chair.st', face: [[0, 'smug'], [1, 'grin'], [2.3, 'dizzy']], keys: [
  { t: 0, p: {} },
  { f: 4, p: { ...tee, spin: -70, lean: -4, crouch: 0.4, lx: 0.5, rx: -0.5 } },                              // pushes off backwards
  { f: 8, p: { ...tee, spin: 0, lean: -5, crouch: 0.3 }, e: 'in' },
  { f: 15, p: { ...tee, spin: 360, lean: -5, crouch: 0.3, roll: 3 }, e: 'lin' },
  { f: 18, p: { ...tee, spin: 500, lean: -5, crouch: 0.3, roll: -3 }, e: 'lin' },
  { t: 2.6, p: { ...tee, spin: 720, lean: -8, crouch: 0.3, lx: 0.5, ly: 0.9, rx: -0.5, ry: 0.9 }, e: 'out' },
  { t: 2.601, p: { ...tee, spin: 0, lean: -8, crouch: 0.3, lx: 0.5, ly: 0.9, rx: -0.5, ry: 0.9 }, e: 'hold' },
  { t: 2.85, p: { lean: 6, roll: 5, htilt: -10, hx: 0.05 } },
  { t: 3, p: {} } ] };
const lounge: P = { lean: -46, crouch: 0.6, bx: 0.3, my: -0.06, hnod: 26, hx: 0.02, lx: -0.5, ly: 1.2, lz: -0.3, lp: 60, rx: -0.56, ry: 1.14, rz: 0.4, rp: 40 };
const chairCr: Clip = { id: 'b.chair.cr', base: 'crouch', face: 'smug', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: 16, bx: -0.1, lx: 0.5, ly: 0.8, rx: 0.3, ry: 0.7 } },
  { t: 1, p: lounge, e: 'in' },                                               // leans all the way back, hands behind the head, rolls through
  { t: 2, p: { ...lounge, lean: -50, bx: 0.34 } },
  { t: 2.5, p: { lean: 24, bx: -0.06, hnod: 10, hx: 0.08, lx: 0.6, ly: 0.8, rx: 0.4, ry: 0.7 }, e: 'in' },
  { t: 3, p: {} } ] };
const chairAir: Clip = { id: 'b.chair.air', base: 'air', face: [[0, 'grin'], [2, 'dizzy']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { ...tee, spin: -60, crouch: 0.5, lx: 0.4, rx: -0.4 } },
  { t: 1, p: { ...tee, spin: 90, crouch: 0.3, lean: 0 }, e: 'in' },
  { t: 2, p: { ...tee, spin: 990, crouch: 0.3, lean: 0 }, e: 'lin' },
  { t: 2.4, p: { ...tee, spin: 1080, crouch: 0.4, lean: 0 }, e: 'out' },
  { t: 2.401, p: { ...tee, spin: 0, crouch: 0.4, lean: 0 }, e: 'hold' },
  { t: 3, p: {} } ] };

// ================= robovac =================
const vacSt: Clip = { id: 'b.robovac.st', face: [[0, 'neutral'], [1, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { x: -0.06, lean: 10, hx: 0.05 } },
  { t: 1, p: { x: 0.12, bx: 0.14, lean: -10, mx: -0.02, hx: -0.1, hnod: -10, lx: 0.66, ly: 1.3, lp: 20, rx: 0.4, ry: 1.2, rp: 30 }, e: 'hold' },      // it just drives into him; the snowman is as surprised as anyone
  { t: 2, p: { x: 0.14, bx: 0.14, lean: 6, hx: 0.06, hnod: 8, lx: 0.56, ly: 1.1, rx: 0.2, ry: 1.0 }, e: 'out' },
  { t: 2.4, p: { x: -0.04, lean: 9, hx: 0.04 }, e: 'hold' },
  { t: 2.7, p: { x: 0.02, spin: 8, lean: 5 }, e: 'hold' },
  { t: 3, p: {} } ] };
const suck: P = { lean: 30, bx: 0.1, bsq: 0.3, hnod: 20, hx: 0.06, lx: 0.6, ly: 0.5, lz: -0.4, lp: -30, rx: 0.4, ry: 0.44, rz: 0.6, rp: -20 };
const vacCr: Clip = { id: 'b.robovac.cr', base: 'crouch', face: 'effort', keys: [
  { t: 0, p: {} }, { t: 0.6, p: { lean: 4, bsq: -0.1, hy: 0.04, lx: 0.4, ly: 0.9, rx: 0.2, ry: 0.8 } },
  { t: 1, p: suck, e: 'in' },
  { t: 1.25, p: { ...suck, y: 0.015, roll: 2, hy: 0.03 }, e: 'lin' }, { t: 1.5, p: { ...suck, roll: -2, hy: -0.02 }, e: 'lin' },
  { t: 1.75, p: { ...suck, y: 0.015, roll: 2, hy: 0.03 }, e: 'lin' }, { t: 2, p: { ...suck, roll: -2 }, e: 'lin' },
  { t: 2.5, p: { lean: 8, bsq: -0.06, hy: 0.03 } }, { t: 3, p: {} } ] };
const parcel: P = { crouch: 0.85, bsq: 0.22, msq: 0.12, lean: 0, twist: -80, hturn: 70, hnod: 6, lx: 0.3, ly: 0.9, lz: -0.3, lp: -90, rx: -0.3, ry: 0.9, rz: 0.4, rp: -90 };
const vacAir: Clip = { id: 'b.robovac.air', base: 'air', face: 'neutral', keys: [
  { t: 0, p: {} }, { t: 0.6, p: { ...parcel, crouch: 0.3, bsq: 0 } },
  { t: 1, p: parcel, e: 'in' }, { t: 1.5, p: { ...parcel, roll: 4 } }, { t: 2, p: { ...parcel, roll: -4 } },         // falls like a parcel, arms at his sides
  { t: 3, p: {} } ] };

// ================= heads =================
const dart: P = { flip: 78, y: 0.34, lean: 2, crouch: 0, bsq: -0.12, msq: -0.08, hx: -0.14, hy: 0.06, hnod: -76, hsq: -0.06,      // the head tips back so that the nose leads
  lx: -0.1, ly: 0.5, lz: -0.42, lp: -100, rx: -0.14, ry: 0.46, rz: 0.5, rp: -100 };
const carrot: Clip = { id: 'h.carrot', face: [[0, 'effort'], [1, 'angry'], [2.3, 'pain']], keys: [
  { t: 0, p: {} },
  { t: 0.55, p: { lean: -22, crouch: 0.6, bx: 0.08, hx: -0.2, hnod: -24, lx: 0.6, ly: 1.2, lp: 20, rx: 0.4, ry: 1.1, rp: 30 } },
  { t: 1, p: dart, e: 'in' },                                                 // nose first, horizontal
  { t: 2, p: { ...dart, flip: 84, y: 0.3 } },
  { t: 2.35, p: { ...dart, flip: 90, y: -0.5, bsq: 0.14, msq: 0.14, hnod: -30, hx: 0, lx: 0.3, ly: 1.5, lz: -0.6, lp: 90, rx: 0.3, ry: 1.4, rz: 0.7, rp: 90 }, e: 'in' },     // belly flop
  { t: 2.7, p: { flip: 30, y: -0.1, crouch: 0.8, lean: 20, hnod: 10 }, e: 'io' },
  { t: 3, p: {} } ] };
const lz: P = { lean: -6, crouch: 0.45, twist: -40, hx: -0.05, hsq: 0.1, hnod: 4, lx: 0.3, ly: 0.9, lz: -0.66, lp: -30, rx: 0.06, ry: 0.84, rz: 0.76, rp: -30 };
const laser: Clip = { id: 'h.laser', face: [[0, 'effort'], [0.9, 'angry'], [1.2, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.25, p: lz },
  { t: 0.4, p: { ...lz, hy: 0.03, hsq: 0.14, roll: 1.5 }, e: 'lin' }, { t: 0.5, p: { ...lz, hy: -0.02, hsq: 0.06, roll: -1.5 }, e: 'lin' },      // charges, the head hums
  { t: 0.6, p: { ...lz, hy: 0.04, hsq: 0.18, roll: 2 }, e: 'lin' }, { t: 0.7, p: { ...lz, hy: -0.02, hsq: 0.08, roll: -2 }, e: 'lin' },
  { t: 0.8, p: { ...lz, hy: 0.05, hsq: 0.22, roll: 2.5, hx: -0.1 }, e: 'lin' }, { t: 0.92, p: { ...lz, hy: 0, hsq: 0.26, hx: -0.14, lean: -10 }, e: 'lin' },
  { t: 1, p: { lean: 8, crouch: 0.3, hx: 0.12, hsq: -0.2, hnod: 0, lx: 0.2, ly: 1.0, lz: -0.7, rx: -0.1, ry: 0.9, rz: 0.8 }, e: 'in' },           // fires
  { t: 1.6, p: { lean: -26, crouch: 0.1, bx: 0.12, hx: -0.34, hy: 0.06, hsq: 0.12, hnod: -30, lx: 0.7, ly: 1.4, lp: 20, rx: 0.5, ry: 1.3, rp: 30 }, e: 'out' },   // recoil takes the head
  { t: 2.2, p: { lean: -10, hx: 0.08, hnod: 12, lx: 0.5, ly: 1.2, rx: 0.2, ry: 1.0 } },
  { t: 3, p: {} } ] };
const spit: P = { lean: 30, crouch: 0.35, bx: -0.06, msq: 0.14, hx: 0.16, hnod: -6, hsq: 0.16, lx: -0.3, ly: 1.0, lz: -0.66, lp: 170, rx: -0.44, ry: 0.94, rz: 0.76, rp: 175 };
const chili: Clip = { id: 'h.chili', face: [[0, 'effort'], [1, 'angry'], [2.2, 'pain']], keys: [
  { t: 0, p: {} },
  { t: 0.7, p: { lean: -24, crouch: 0, bsq: -0.06, msq: -0.24, my: 0.04, hx: -0.1, hy: 0.08, hnod: -30, hsq: -0.1, lx: 0.5, ly: 1.5, lz: -0.6, lp: 100, rx: 0.2, ry: 1.42, rz: 0.76, rp: 110 }, e: 'out' },   // a very deep breath
  { f: 15, p: spit, e: 'in' },
  { f: 18, p: { ...spit, hy: 0.03, hsq: 0.1, lean: 28 }, e: 'lin' }, { f: 20, p: { ...spit, hx: 0.2, hsq: 0.2 }, e: 'lin' },
  { f: 23, p: { ...spit, hy: 0.03, hsq: 0.1, lean: 28 }, e: 'lin' }, { f: 25, p: { ...spit, hx: 0.2, hsq: 0.2 }, e: 'lin' },
  { f: 28, p: { ...spit, hy: 0.03, hsq: 0.1, lean: 28 }, e: 'lin' }, { f: 30, p: { ...spit, hx: 0.2, hsq: 0.2, msq: -0.04 }, e: 'lin' },
  { t: 2.3, p: { lean: 14, crouch: 0.3, hnod: 20, hx: 0.06, hy: 0.05, lx: 0.4, ly: 1.3, lz: 0.0, lp: 90, rx: 0.2, ry: 0.9 } },          // coughs into his hand
  { t: 2.5, p: { lean: 20, crouch: 0.4, hnod: 28, hx: 0.1, hy: -0.03, lx: 0.44, ly: 1.26, lz: 0.0, lp: 90, rx: 0.2, ry: 0.9 }, e: 'in' },
  { t: 2.7, p: { lean: 14, crouch: 0.3, hnod: 18, hx: 0.06, hy: 0.04, lx: 0.4, ly: 1.3, lz: 0.0, lp: 90, rx: 0.2, ry: 0.9 } },
  { t: 3, p: {} } ] };
const butt: P = { ...armsBack, lean: 38, crouch: 0.4, x: 0.1, bx: -0.08, mx: 0.04, hx: 0.3, hy: -0.06, hnod: 34, hsq: 0.1 };
const bell = (hx: number, tilt: number): P => ({ lean: 12, crouch: 0.3, hx, htilt: tilt, hnod: 10, hy: Math.abs(hx) * 0.2, lx: 0.4, ly: 1.5, lz: -0.34, lp: 90, rx: 0.14, ry: 1.5, rz: 0.4, rp: 90 });   // hands to the pot
const pot: Clip = { id: 'h.pot', face: [[0, 'effort'], [1, 'angry'], [2, 'dizzy']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { lean: -24, crouch: 0.2, bx: 0.1, hx: -0.32, hy: 0.04, hnod: -36, lx: 0.66, ly: 1.2, lp: 10, rx: 0.5, ry: 1.1, rp: 20 }, e: 'out' },
  { t: 0.9, p: { lean: -28, crouch: 0.3, bx: 0.12, hx: -0.38, hy: 0.04, hnod: -40, lx: 0.7, ly: 1.2, lp: 10, rx: 0.54, ry: 1.1, rp: 20 } },
  { t: 1, p: butt, e: 'in' },
  { t: 2, p: { ...butt, hx: 0.34, lean: 40 } },
  { t: 2.2, p: bell(-0.22, -14), e: 'out' }, { t: 2.4, p: bell(0.16, 12) }, { t: 2.58, p: bell(-0.1, -8) }, { t: 2.74, p: bell(0.06, 5) }, { t: 2.88, p: bell(-0.02, -2) },     // rings like a bell
  { t: 3, p: {} } ] };
const temples: P = { lean: 12, crouch: 0.45, twist: -60, hturn: 40, hnod: -4, lx: 0.2, ly: 1.56, lz: -0.3, lp: 100, rx: -0.04, ry: 1.56, rz: 0.36, rp: 100 };
const rattle: Key[] = Array.from({ length: 13 }, (_, i): Key => ({ f: 16 + i * 2, e: 'lin',
  p: { ...temples, lean: 12 - i * 0.9, x: -i * 0.006, hx: (i % 2 ? -0.07 : 0.03), hy: (i % 3) * 0.025 - 0.02, hsq: i % 2 ? 0.1 : -0.06, roll: i % 2 ? 1.5 : -1.5, bx: i * 0.006 } }));
const gatling: Clip = { id: 'h.gatling', face: [[0, 'effort'], [1, 'angry'], [2.2, 'dizzy']], keys: [
  { t: 0, p: {} },
  { f: 8, p: temples },                                                       // braces, fingers on his temples
  { f: 13, p: { ...temples, hx: -0.1, hsq: 0.12, lean: 14 } },
  ...rattle,
  { t: 2.4, p: { lean: -8, crouch: 0.2, hx: -0.06, htilt: 12, roll: 4, lx: 0.4, ly: 1.0, rx: 0.1, ry: 0.9 } },
  { t: 2.7, p: { lean: 8, htilt: -8, roll: -3 } },
  { t: 3, p: {} } ] };

// ================= backs =================
const copter: P = { ...tee, crouch: 0, bsq: -0.14, msq: -0.08, lean: 0, ly: 1.3, ry: 1.3, hy: 0.04 };
const scarf: Clip = { id: 'k.scarf', face: [[0, 'effort'], [1, 'grin'], [2.2, 'dizzy']], keys: [
  { t: 0, p: {} },
  { f: 3, p: { spin: -60, crouch: 0.9, bsq: 0.2, lean: 10, lx: 0.3, ly: 0.7, lz: 0.2, rx: 0.2, ry: 0.7, rz: -0.1 } },       // winds himself up like a rubber band
  { f: 6, p: { ...copter, spin: 180, crouch: 0.4, bsq: 0 }, e: 'in' },
  { f: 13, p: { ...copter, spin: 900, roll: 3 }, e: 'lin' },
  { f: 18, p: { ...copter, spin: 1440, roll: -3 }, e: 'lin' },
  { f: 21, p: { ...copter, spin: 1720, ly: 1.4, ry: 1.4 }, e: 'lin' },
  { t: 2.5, p: { ...copter, spin: 2160, crouch: 0.3, ly: 1.0, ry: 1.0, roll: 6, lean: -6 }, e: 'out' },
  { t: 2.501, p: { ...copter, spin: 0, crouch: 0.3, ly: 1.0, ry: 1.0, roll: 6, lean: -6 }, e: 'hold' },
  { t: 2.8, p: { lean: 8, roll: -5, htilt: 10, hx: 0.06, crouch: 0.3 } },
  { t: 3, p: {} } ] };
const liftoff: P = { crouch: 0, lean: 10, bsq: -0.24, by: -0.16, msq: -0.08, mx: 0.08, hx: -0.1, hy: -0.06, hnod: -34, lx: 0.4, ly: 0.66, lz: -0.5, lp: -80, rx: 0.14, ry: 0.6, rz: 0.7, rp: -80 };
const rocket: Clip = { id: 'k.rocket', face: [[0, 'neutral'], [0.5, 'shock']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { twist: 10, lean: -4, crouch: 0.3, hturn: 100, hnod: 10, lx: 0.3, ly: 1.2, rx: -0.3, ry: 1.3, rz: 0.2, rp: 150 } },       // looks at the fuse over his shoulder
  { t: 1, p: liftoff, e: 'in' },                                              // the rocket goes, he is dragged up by the back
  { t: 1.33, p: { ...liftoff, roll: 3, hy: -0.02, x: 0.02 }, e: 'lin' }, { t: 1.66, p: { ...liftoff, roll: -3, hy: -0.08, x: -0.02 }, e: 'lin' },
  { t: 2, p: { ...liftoff, roll: 2 }, e: 'lin' },
  { t: 2.5, p: { ...armsUp, crouch: 0.2, lean: -6, by: 0.06, hy: 0.06, hnod: 10 } },                       // burnt out: hangs in the air for a moment
  { t: 3, p: {} } ] };
const dive: P = { flip: 124, crouch: 0, lean: -4, bsq: -0.16, by: -0.08, hx: 0.0, hnod: -50, lx: -0.1, ly: 0.6, lz: -0.5, lp: -100, rx: -0.14, ry: 0.56, rz: 0.6, rp: -100 };
const rocketAir: Clip = { id: 'k.rocket.air', base: 'air', face: [[0, 'shock'], [1, 'angry']], keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { flip: 30, crouch: 0.6, lean: 20, hnod: 20, lx: 0.5, ly: 1.0, rx: 0.3, ry: 0.9 } },
  { t: 1, p: dive, e: 'in' },
  { t: 1.5, p: { ...dive, roll: 3, flip: 127 }, e: 'lin' }, { t: 2, p: { ...dive, roll: -3, flip: 122 }, e: 'lin' },
  { t: 2.5, p: { flip: 40, crouch: 0.8, lean: 20, bsq: 0.2 }, e: 'io' },
  { t: 3, p: {} } ] };
const zA: P = { ...tee, lean: -2, crouch: 0, bsq: -0.1, msq: -0.12, hsq: -0.1, hy: 0.06, hnod: -12, lx: 0.74, ly: 1.42, lp: 60, rx: -0.74, ry: 1.38, rp: 120 };
const zB: P = { ...zA, x: 0.025, roll: 3, hy: 0.11, htilt: 9, ly: 1.5, lp: 80, ry: 1.3, rp: 140, msq: -0.04 };
const zC: P = { ...zA, x: -0.025, roll: -3, hy: 0.02, htilt: -9, ly: 1.34, lp: 40, ry: 1.46, rp: 100, bsq: -0.16 };
const tesla: Clip = { id: 'k.tesla', face: [[0, 'effort'], [1, 'shock'], [2.4, 'dizzy']], keys: [
  { t: 0, p: {} },
  { t: 0.7, p: { crouch: 0.9, lean: 20, bsq: 0.14, hnod: 24, lx: 0.3, ly: 0.7, lz: 0.0, lp: 90, rx: 0.2, ry: 0.66, rz: 0.2, rp: 90 } },
  { t: 1, p: zA, e: 'in' },
  ...[zB, zC, zA, zB, zC, zB, zA, zC].map((p, i): Key => ({ t: 1.12 + i * 0.12, p, e: 'hold' })),
  { t: 2.4, p: { lean: 14, crouch: 0.4, hnod: 20, lx: 0.4, ly: 0.8, lp: 0, rx: 0.15, ry: 0.7, rp: 10 } },
  { t: 3, p: {} } ] };
const bow: P = { lean: 72, crouch: 0.3, bx: -0.06, hnod: 20, hx: 0.04, lx: 0.9, ly: 0.96, lz: -0.3, lp: 0, rx: 0.86, ry: 0.9, rz: 0.36, rp: 0 };       // deep bow, hands over his ears
const fireworks: Clip = { id: 'k.fireworks', face: [[0, 'neutral'], [0.9, 'effort']], keys: [
  { t: 0, p: {} },
  { t: 0.35, p: { lean: -6, crouch: 0, hnod: -10, lx: 0.3, ly: 1.3, rx: 0.1, ry: 1.2 } },             // straightens up first: this is a formal bow
  { t: 0.9, p: bow, e: 'io' },
  { t: 1, p: { ...bow, lean: 76, bsq: 0.14, y: -0.01 }, e: 'in' },
  { t: 1.25, p: { ...bow, lean: 70 } }, { t: 1.33, p: { ...bow, lean: 77, bsq: 0.14 }, e: 'in' },      // each rocket pushes him down a little
  { t: 1.58, p: { ...bow, lean: 70 } }, { t: 1.66, p: { ...bow, lean: 77, bsq: 0.14 }, e: 'in' },
  { t: 1.9, p: { ...bow, lean: 70 } }, { t: 2, p: { ...bow, lean: 76, bsq: 0.12 }, e: 'in' },
  { t: 2.5, p: { ...bow, lean: 60, hnod: -30, hturn: 60 } },                                               // peeks up: is it over?
  { t: 3, p: {} } ] };
const dig = (rx: number, ry: number): P => ({ twist: 66, lean: -8, crouch: 0.3, hturn: -70, hnod: 14, lx: 0.5, ly: 1.1, lp: 40, rx, ry, rz: 0.1, rp: 200 });
const sack: Clip = { id: 'k.sack', face: [[0, 'neutral'], [0.8, 'grin']], keys: [
  { t: 0, p: {} },
  { t: 0.25, p: dig(-0.4, 1.3) }, { t: 0.4, p: dig(-0.52, 1.1) }, { t: 0.55, p: dig(-0.36, 1.4) }, { t: 0.7, p: dig(-0.56, 1.16) },      // rummages
  { t: 0.86, p: { twist: -80, lean: -14, crouch: 0.3, bx: 0.08, hnod: -8, lx: 0.6, ly: 1.2, lp: 20, rx: -0.5, ry: 1.7, rz: 0.4, rp: 120 }, e: 'in' },   // found something
  { t: 1, p: { twist: 60, lean: 22, crouch: 0.3, x: 0.08, hx: 0.08, lx: -0.3, ly: 1.0, lz: -0.5, lp: 150, rx: 0.98, ry: 1.5, rz: 0.06, rp: 10 }, e: 'in' },
  { t: 1.6, p: { twist: 90, lean: 26, crouch: 0.4, hx: 0.1, lx: -0.3, ly: 1.0, lz: -0.5, lp: 150, rx: 0.6, ry: 0.8, rz: -0.3, rp: -40 }, e: 'out' },
  { t: 2.4, p: { lean: -4, hnod: -8, lx: 0.44, ly: 1.6, lz: -0.02, lp: 0, lw: 60, rx: 0.2, ry: 0.9 } },                               // what was it, anyway?
  { t: 3, p: {} } ] };
const order: P = { ...{ lx: 0.12, ly: 0.94, lz: -0.42, lp: -40 }, twist: 20, lean: -9, crouch: 0, bsq: -0.05, hnod: -14, rx: 1.0, ry: 1.36, rz: 0.1, rp: 0 };
const elf: Clip = { id: 'k.elf', face: 'smug', keys: [
  { t: 0, p: {} },
  { t: 0.4, p: { lean: -4, hturn: 70, hnod: 10, lx: 0.12, ly: 0.94, lz: -0.42, lp: -40, rx: 0.3, ry: 1.5, rz: 0.4, rp: 90 } },          // a glance over the shoulder, a snap of the fingers
  { t: 0.8, p: { lean: -6, hturn: 30, hnod: -6, lx: 0.12, ly: 0.94, lz: -0.42, lp: -40, rx: 0.2, ry: 1.6, rz: 0.4, rp: 100 } },
  { t: 1, p: order, e: 'in' },                                                // you. deal with this.
  { t: 2.2, p: { ...order, rx: 1.02, lean: -10 } },
  { t: 2.6, p: { lean: -6, hnod: -16, hturn: 50, lx: 0.12, ly: 0.94, lz: -0.42, lp: -40, rx: 0.5, ry: 1.2, rz: 0.4, rp: -30 } },        // already looking elsewhere
  { t: 3, p: {} } ] };

export default [
  ballSt, ballCr, ballAir, wheelsSt, wheelsCr, wheelsAir, tracksSt, tracksCr, tracksAir, springSt, springCr, springAir,
  chairSt, chairCr, chairAir, vacSt, vacCr, vacAir, carrot, laser, chili, pot, gatling, scarf, rocket, rocketAir, tesla, fireworks, sack, elf,
] satisfies Clip[];
