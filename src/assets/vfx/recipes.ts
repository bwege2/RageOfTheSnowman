// What every effect is made of. All functions only fill pooled sprites / chunks: nothing is allocated here.
// Anatomy of an impact: white-hot graphic shape for 2 to 3 frames -> flat paint splat with dark outline that is
// eaten away from its edges -> drops, powder and lumps that land on the floor.
import type { VfxKind } from '../contracts.ts';
import type { Chunks } from './chunks.ts';
import { BACK, FRONT, MID, type Sprite, type SpriteBatch } from './sprites.ts';
import type { CellName } from './atlas.ts';
import { PALETTE as P, R, rr, rs, type Col } from './util.ts';

export interface ScreenCtl { play(kind: number, x: number, y: number, scale: number): void; flash(c: Col, alpha: number, dur: number): void; glitch(x: number, y: number, s: number): void }
export const SCR = { super: 1, ko: 2, perfect: 3, impact: 4, superhit: 5, rage: 6 } as const;

let sp: SpriteBatch, ch: Chunks, C: Record<CellName, number>, scr: ScreenCtl;
export function bind(s: SpriteBatch, c: Chunks, screen: ScreenCtl): void { sp = s; ch = c; C = s.cell; scr = screen; }

const TAU = Math.PI * 2, F = 1 / 60;
const cos = Math.cos, sin = Math.sin;

// ------------------------------------------------------------------------------------------------ building blocks

/** graphic shape that pops for a few frames, white-hot at first */
function star(layer: number, cell: number, x: number, y: number, z: number, rot: number, w: number, h: number, life: number, a: Col, b: Col, o: Col, ow = 0.6, core = 0.22, flash = 0.03): Sprite {
  const s = sp.at(cell, x, y, z); s.rot = rot; s.w0 = w * 0.6; s.h0 = h * 0.6; s.w1 = w; s.h1 = h; s.pop = 80; s.life = life;
  s.a = a; s.b = b; s.o = o; s.ow = ow; s.core = core; s.gain = 2.8; s.flash = flash; s.eAt = 0.25; s.noise = 0.3; s.end = 0.8;
  sp.put(layer); return s;
}
/** flat paint shape with outline that erodes */
function paint(layer: number, cell: number, x: number, y: number, z: number, rot: number, w: number, h: number, life: number, a: Col, b: Col, o: Col, pivot = 0, delay = 0, core = 2): void {
  const s = sp.at(cell, x, y, z); s.rot = rot; s.w0 = w * 0.55; s.h0 = h * 0.65; s.w1 = w; s.h1 = h; s.pop = 42; s.life = life; s.delay = delay; s.pivot = pivot;
  s.a = a; s.b = b; s.o = o; s.ow = 0.62; s.eAt = 0.2; s.noise = 0.75; s.flash = delay > 0 ? 0 : 0.034; s.core = core; s.gain = 2.2;
  sp.put(layer);
}
function ring(layer: number, x: number, y: number, z: number, rot: number, w0: number, h0: number, w1: number, h1: number, life: number, a: Col, b: Col, o: Col, thin = 0, delay = 0, mode = 0): void {
  const s = sp.at(C.ring, x, y, z); s.rot = rot; s.w0 = w0; s.h0 = h0; s.w1 = w1; s.h1 = h1; s.pop = 16; s.life = life; s.delay = delay; s.mode = mode;
  s.a = a; s.b = b; s.o = o; s.ow = 0.5; s.e0 = thin; s.eAt = 0; s.noise = 0.3; s.core = 0.55; s.gain = 2.2;
  sp.put(layer);
}
function streaks(n: number, x: number, y: number, z: number, ang: number, cone: number, v0: number, v1: number, len: number, wid: number, life: number, a: Col, b: Col, o: Col, grav = 0, cell = C.streak): void {
  for (let i = 0; i < n; i++) {
    const an = ang + rs() * cone, v = rr(v0, v1), s = sp.at(cell, x + cos(an) * 0.08, y + sin(an) * 0.08, z);
    s.vx = cos(an) * v; s.vy = sin(an) * v; s.drag = 7; s.grav = grav; s.mode = 3; s.pivot = 0.3;
    s.w0 = s.w1 = len * rr(0.6, 1.25); s.h0 = s.h1 = wid * rr(0.8, 1.3); s.life = life * rr(0.7, 1.15);
    s.a = a; s.b = b; s.o = o; s.ow = 0.5; s.core = 0.3; s.eAt = 0.45; s.noise = 0.2;
    sp.put(FRONT);
  }
}
/** paint drops that fly in an arc and stay on the floor for a moment */
function drops(n: number, x: number, y: number, z: number, ang: number, cone: number, v0: number, v1: number, size: number, life: number, a: Col, b: Col, o: Col, grav = 15, layer = MID): void {
  for (let i = 0; i < n; i++) {
    const an = ang + rs() * cone, v = rr(v0, v1), s = sp.at(R() < 0.6 ? C.tear : C.dot, x, y, z + rs() * 0.1), k = rr(0.6, 1.3);
    s.vx = cos(an) * v; s.vy = sin(an) * v + 1; s.drag = 1.6; s.grav = grav; s.mode = 2; s.pivot = 0.2;
    s.w0 = s.w1 = size * k * 1.5; s.h0 = s.h1 = size * k; s.life = life * rr(0.7, 1.2); s.a = a; s.b = b; s.o = o; s.ow = 0.55; s.eAt = 0.55; s.noise = 0.3;
    sp.put(layer);
  }
}
const PUFFS: CellName[] = ['puff1', 'puff2', 'puffA', 'puffB', 'puff3'];
function puffs(n: number, x: number, y: number, z: number, ang: number, cone: number, v0: number, v1: number, s0: number, s1: number, life: number, a: Col = P.frost, b: Col = P.ice, o: Col = P.ink, layer = MID, rise = 0): void {
  for (let i = 0; i < n; i++) {
    const an = ang + rs() * cone, v = rr(v0, v1), k = rr(0.75, 1.25), s = sp.at(C[PUFFS[(R() * 4) | 0]], x + rs() * 0.06, y + rs() * 0.06, z + rs() * 0.12);
    s.vx = cos(an) * v; s.vy = sin(an) * v + rise; s.drag = 5; s.rot = rs() * 3; s.spin = rs() * 1.6;
    s.w0 = s.h0 = s0 * k; s.w1 = s.h1 = s1 * k; s.pop = 11; s.life = life * rr(0.75, 1.2); s.a = a; s.b = b; s.o = o; s.ow = 0.34; s.eAt = 0.12; s.noise = 1.0; s.e1 = 1;
    sp.put(layer);
  }
}
const SHARDS: CellName[] = ['shardA', 'shardB', 'shardC', 'hex'];
function shards(n: number, x: number, y: number, z: number, ang: number, cone: number, v0: number, v1: number, s0: number, s1: number, life: number, a: Col, b: Col, o: Col, grav = 13, hexes = 0.3): void {
  for (let i = 0; i < n; i++) {
    const an = ang + rs() * cone, v = rr(v0, v1), k = rr(s0, s1), s = sp.at(C[R() < hexes ? 'hex' : SHARDS[(R() * 3) | 0]], x + cos(an) * 0.1, y + sin(an) * 0.1, z + rs() * 0.15);
    s.vx = cos(an) * v; s.vy = sin(an) * v + 1.5; s.drag = 2.2; s.grav = grav; s.rot = R() * TAU; s.spin = rs() * 14; s.flip = R() < 0.5 ? rr(8, 18) : 0;
    s.w0 = s.w1 = k; s.h0 = s.h1 = k; s.life = life * rr(0.7, 1.15); s.a = a; s.b = b; s.o = o; s.ow = 0.6; s.eAt = 0.7; s.noise = 0.1; s.core = 0.6; s.gain = 1.8; s.flash = 0.034;
    sp.put(FRONT);
  }
}
/** many small sprites of one shape thrown in a cone (stars, hearts, coins ...) */
function toss(n: number, cell: number, x: number, y: number, z: number, ang: number, cone: number, v0: number, v1: number, s0: number, s1: number, life: number, a: Col, b: Col, o: Col, grav: number, drag = 1.5, spin = 6, flip = 0, layer = FRONT): void {
  for (let i = 0; i < n; i++) {
    const an = ang + rs() * cone, v = rr(v0, v1), k = rr(s0, s1), s = sp.at(cell, x + rs() * 0.05, y + rs() * 0.05, z + rs() * 0.15);
    s.vx = cos(an) * v; s.vy = sin(an) * v; s.drag = drag; s.grav = grav; s.rot = rs() * 0.5; s.spin = rs() * spin; s.flip = flip ? flip * rr(0.6, 1.4) : 0;
    s.w0 = s.h0 = k * 0.5; s.w1 = s.h1 = k; s.pop = 30; s.life = life * rr(0.75, 1.2); s.a = a; s.b = b; s.o = o; s.ow = 0.6; s.eAt = 0.75; s.noise = 0.15;
    sp.put(layer);
  }
}
function floorSplat(x: number, z: number, size: number, life: number, a: Col, b: Col, o: Col = P.ink, cell = C.splat1): void {
  const s = sp.at(cell, x, 0.022, z); s.mode = 1; s.rot = R() * TAU; s.w0 = s.h0 = size * 0.4; s.w1 = s.h1 = size; s.pop = 30; s.life = life;
  s.a = a; s.b = b; s.o = o; s.ow = 0.4; s.eAt = 0.55; s.noise = 0.6; sp.put(BACK);
}
function snow(n: number, x: number, y: number, z: number, ang: number, cone: number, v0: number, v1: number, s0 = 0.035, s1 = 0.075, tint: Col | null = null): void {
  ch.burst(Math.round(n), x, y, z, cos(ang), sin(ang), cone, v0, v1, s0, s1, tint);
}

// ------------------------------------------------------------------------------------------------ recipes

type Recipe = (x: number, y: number, z: number, ang: number, s: number, c: Col | null, dir: number) => void;

function hitBase(tier: number, x: number, y: number, z: number, ang: number, s: number, main: Col, hot: Col, dark: Col): void {
  const dx = cos(ang), dy = sin(ang);
  if (tier === 0) {
    star(FRONT, C.spark4, x, y, z, ang + 0.3, 0.95 * s, 0.6 * s, 0.11, hot, main, dark, 0.7, 0.18);
    paint(MID, C.splat2, x + dx * 0.08 * s, y + dy * 0.08 * s, z, ang, 0.6 * s, 0.45 * s, 0.2, main, P.blue, P.navy, 0, 0, 0.5);
    streaks(5, x, y, z, ang, 0.75, 6, 11, 0.34 * s, 0.05 * s, 0.17, hot, main, dark);
    puffs(1, x, y, z, ang, 0.5, 1, 2, 0.14 * s, 0.3 * s, 0.3);
    snow(2, x, y, z, ang, 0.7, 2, 4, 0.025, 0.045);
    return;
  }
  if (tier === 1) {
    star(FRONT, C.pow, x, y, z, ang + rs() * 0.3, 1.1 * s, 0.9 * s, 0.12, hot, main, dark, 0.75, 0.2);
    paint(MID, C.comet, x, y, z, ang, 1.3 * s, 0.8 * s, 0.26, main, P.blue, P.navy, -0.225, 0, 0.5);
    ring(MID, x, y, z, ang, 0.2 * s, 0.55 * s, 0.5 * s, 1.35 * s, 0.2, hot, main, dark, 0.35);
    streaks(8, x, y, z, ang, 0.8, 8, 14, 0.5 * s, 0.055 * s, 0.2, hot, main, dark);
    drops(4, x, y, z, ang, 0.8, 3, 6, 0.05 * s, 0.4, P.frost, main, P.navy);
    puffs(2, x, y, z, ang, 0.7, 1.5, 3, 0.18 * s, 0.4 * s, 0.36);
    snow(4, x, y, z, ang, 0.8, 2.5, 5);
    return;
  }
  // heavy: dark counter-shape behind, big directional splat through the body, white-hot burst, thick ring
  paint(BACK, C.splatA, x + dx * 0.15 * s, y + dy * 0.15 * s, z - 0.02, R() * TAU, 1.8 * s, 1.6 * s, 0.2, P.violet, P.navy, P.black);
  paint(MID, C.comet, x - dx * 0.1 * s, y - dy * 0.1 * s, z, ang, 1.8 * s, 1.1 * s, 0.32, main, P.blue, P.navy, -0.225, 0, 0.45);
  paint(MID, C.spray, x + dx * 0.2 * s, y + dy * 0.2 * s, z, ang + rs() * 0.15, 1.65 * s, 1.05 * s, 0.3, P.frost, main, P.navy, -0.4);
  star(FRONT, C.burst, x, y, z, ang + rs() * 0.4, 1.7 * s, 1.15 * s, 0.12, hot, main, dark, 0.7, 0.12);
  // impact lines that point at the contact
  for (let i = 0; i < 7; i++) {
    const a = ang + Math.PI + (i / 6 - 0.5) * 3.6 + rs() * 0.15, r = rr(0.75, 1.0) * s, q = sp.at(C.line, x + cos(a) * r, y + sin(a) * r, z);
    q.rot = a + Math.PI; q.pivot = 0.42; q.w0 = 0.9 * s; q.w1 = rr(0.35, 0.6) * s; q.h0 = q.h1 = rr(0.1, 0.18) * s; q.pop = 30; q.life = 0.1; q.a = P.white; q.b = main; q.o = P.navy; q.ow = 0.7; q.eAt = 0.5; q.noise = 0.2; sp.put(FRONT);
  }
  ring(MID, x, y, z, ang, 0.3 * s, 0.8 * s, 0.75 * s, 1.9 * s, 0.18, hot, main, dark, 0.2);
  streaks(12, x, y, z, ang, 0.9, 10, 19, 0.75 * s, 0.07 * s, 0.22, hot, main, dark);
  drops(9, x, y, z, ang, 0.9, 3, 8, 0.065 * s, 0.5, P.frost, main, P.navy);
  puffs(4, x, y, z, ang, 0.9, 2, 4.5, 0.24 * s, 0.55 * s, 0.42);
  snow(7, x, y, z, ang, 0.8, 3, 7, 0.04, 0.085);
  if (y < 1.7) floorSplat(x + dx * 0.5, z, 0.9 * s, 0.9, P.frost, P.ice);
}

const RECIPES: Record<VfxKind, Recipe> = {
  hit_light: (x, y, z, ang, s, c) => hitBase(0, x, y, z, ang, s, c ?? P.ice, P.white, P.deep),
  hit_medium: (x, y, z, ang, s, c) => hitBase(1, x, y, z, ang, s, c ?? P.ice, P.white, P.deep),
  hit_heavy: (x, y, z, ang, s, c) => hitBase(2, x, y, z, ang, s, c ?? P.cyan, P.white, P.deep),

  hit_slash: (x, y, z, ang, s, c) => {
    const a = ang + 0.55 * (R() < 0.5 ? 1 : -1), m = c ?? P.cyan;
    paint(BACK, C.slash, x, y, z - 0.02, a, 2.9 * s, 1.2 * s, 0.22, P.violet, P.navy, P.black);
    star(FRONT, C.slash, x, y, z, a, 2.6 * s, 0.85 * s, 0.17, P.white, m, P.deep, 0.8, 0.15);
    paint(MID, C.spray, x, y, z, ang, 1.3 * s, 0.9 * s, 0.26, P.frost, m, P.navy, -0.4, F);
    streaks(9, x, y, z, a, 0.25, 9, 17, 0.6 * s, 0.05 * s, 0.2, P.white, m, P.deep);
    streaks(5, x, y, z, a + Math.PI, 0.25, 7, 13, 0.5 * s, 0.05 * s, 0.18, P.white, m, P.deep);
    drops(6, x, y, z, ang, 1, 3, 7, 0.05 * s, 0.45, P.frost, m, P.navy);
    snow(4, x, y, z, ang, 0.9, 3, 6);
  },
  hit_saw: (x, y, z, ang, s) => {
    for (let i = 0; i < 3; i++) star(FRONT, C.cres, x + rs() * 0.15 * s, y + rs() * 0.15 * s, z, ang + rs() * 1.2, 0.9 * s, 0.5 * s, 0.1, P.white, P.amber, P.brown, 0.7, 0.2).delay = i * F;
    star(FRONT, C.burst, x, y, z, R() * TAU, 0.8 * s, 0.8 * s, 0.08, P.white, P.yellow, P.orange, 0.7, 0.15);
    streaks(11, x, y, z, ang + 0.9, 0.5, 9, 18, 0.45 * s, 0.04 * s, 0.26, P.white, P.amber, P.brown, 14);
    streaks(5, x, y, z, ang - 0.6, 0.5, 6, 12, 0.35 * s, 0.04 * s, 0.2, P.white, P.yellow, P.brown, 14);
    paint(MID, C.spray, x, y, z, ang + 0.5, 1.1 * s, 0.7 * s, 0.22, P.frost, P.ice, P.navy, -0.4);
    puffs(2, x, y, z, ang, 0.8, 2, 4, 0.15 * s, 0.35 * s, 0.3);
    snow(4, x, y, z, ang + 0.5, 0.6, 3, 7, 0.02, 0.05);
  },
  hit_bonk: (x, y, z, ang, s) => {
    star(FRONT, C.pow, x, y, z, R() * TAU, 1.25 * s, 1.1 * s, 0.14, P.white, P.yellow, P.brown, 0.85, 0.3);
    paint(BACK, C.pow, x, y, z - 0.02, R() * TAU, 1.6 * s, 1.45 * s, 0.22, P.orange, P.crimson, P.black);
    for (let i = 0; i < 3; i++) ring(MID, x, y, z, 0, 0.3 * s, 0.3 * s, (1.0 + i * 0.45) * s, (1.0 + i * 0.45) * s, 0.26, P.white, P.yellow, P.brown, 0.5, i * 2 * F);
    toss(5, C.star5, x, y, z, Math.PI / 2, 1.3, 3, 6, 0.16 * s, 0.26 * s, 0.6, P.yellow, P.gold, P.brown, 9, 1.5, 8);
    puffs(2, x, y, z, ang, 1.5, 1, 3, 0.16 * s, 0.36 * s, 0.34);
    snow(3, x, y, z, ang, 1, 2, 5);
  },
  hit_slap: (x, y, z, ang, s) => {
    star(FRONT, C.splatB, x, y, z, R() * TAU, 1.0 * s, 1.0 * s, 0.15, P.white, P.pink, P.crimson, 0.7, 0.3);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rs() * 0.15, q = sp.at(C.line, x + cos(a) * 0.5 * s, y + sin(a) * 0.5 * s, z); q.rot = a + Math.PI; q.w0 = 0.2 * s; q.w1 = 0.42 * s; q.h0 = q.h1 = 0.09 * s; q.life = 0.2; q.vx = cos(a) * 2.5; q.vy = sin(a) * 2.5; q.drag = 8; q.a = P.white; q.b = P.red; q.o = P.crimson; q.eAt = 0.4; q.flash = 0.03; sp.put(FRONT); }
    drops(8, x, y, z, ang, 1.4, 3, 7, 0.05 * s, 0.45, P.ice, P.cyan, P.navy);
    ring(MID, x, y, z, ang, 0.2 * s, 0.5 * s, 0.4 * s, 1.1 * s, 0.18, P.white, P.pink, P.crimson, 0.4);
    snow(3, x, y, z, ang, 1, 2, 5);
  },
  hit_electric: (x, y, z, ang, s) => {
    star(FRONT, C.burst, x, y, z, R() * TAU, 1.3 * s, 1.3 * s, 0.1, P.white, P.yellow, P.purple, 0.8, 0.15);
    for (let i = 0; i < 7; i++) {
      const a = R() * TAU, q = sp.at(R() < 0.5 ? C.boltA : C.boltB, x, y, z); q.rot = a; q.pivot = -0.45; q.w0 = 0.5 * s; q.w1 = rr(0.7, 1.2) * s; q.h0 = q.h1 = 0.45 * s; q.pop = 70; q.life = rr(0.07, 0.12); q.delay = ((R() * 5) | 0) * 2 * F;
      q.a = P.yellow; q.b = P.yellow; q.o = P.purple; q.ow = 0.7; q.core = 0.25; q.gain = 3; q.eAt = 0.6; q.noise = 0.1; sp.put(FRONT);
    }
    paint(BACK, C.splatA, x, y, z - 0.02, R() * TAU, 1.5 * s, 1.5 * s, 0.22, P.purple, P.navy, P.black);
    toss(6, C.spark4, x, y, z, ang, 3, 2, 6, 0.1 * s, 0.2 * s, 0.3, P.white, P.yellow, P.purple, 0, 4, 10);
    snow(3, x, y, z, ang, 1, 2, 5);
  },
  hit_fire: (x, y, z, ang, s) => {
    star(FRONT, C.burst, x, y, z, R() * TAU, 1.05 * s, 0.95 * s, 0.1, P.white, P.yellow, P.orange, 0.8, 0.2);
    for (let i = 0; i < 6; i++) {
      const a = ang + rs() * 1.1, v = rr(2, 5), q = sp.at(i % 2 ? C.flameA : C.flameB, x, y, z); q.vx = cos(a) * v; q.vy = sin(a) * v + 2; q.drag = 4; q.mode = 2; q.pivot = -0.3;
      q.w0 = 0.3 * s; q.h0 = 0.2 * s; q.w1 = rr(0.55, 0.9) * s; q.h1 = rr(0.3, 0.45) * s; q.pop = 25; q.life = rr(0.2, 0.32); q.a = P.amber; q.b = P.red; q.o = P.crimson; q.ow = 0.6; q.core = 0.35; q.gain = 2.6; q.eAt = 0.25; q.noise = 0.8; sp.put(MID);
    }
    puffs(3, x, y, z, Math.PI / 2, 0.8, 1, 3, 0.18 * s, 0.4 * s, 0.45, P.smoke, P.black, P.black, BACK, 1);
    toss(6, C.dot, x, y, z, Math.PI / 2, 1.2, 2, 5, 0.03 * s, 0.06 * s, 0.5, P.yellow, P.orange, P.crimson, -2, 2, 0);
    if (s > 0.6) snow(3, x, y, z, ang, 1, 2, 5);
  },
  hit_prickle: (x, y, z, ang, s) => {
    star(FRONT, C.spark4, x, y, z, R() * TAU, 1.0 * s, 1.0 * s, 0.1, P.white, P.lime, P.forest, 0.8, 0.2);
    streaks(14, x, y, z, ang, 1.5, 5, 12, 0.3 * s, 0.035 * s, 0.3, P.lime, P.green, P.forest, 8);
    toss(4, C.twig, x, y, z, ang, 1.2, 3, 6, 0.3 * s, 0.42 * s, 0.55, P.green, P.forest, P.black, 12, 1.5, 10);
    paint(MID, C.splat2, x, y, z, ang, 0.8 * s, 0.6 * s, 0.22, P.frost, P.ice, P.navy);
    snow(3, x, y, z, ang, 1, 2, 5);
  },
  hit_squeak: (x, y, z, ang, s) => {
    star(FRONT, C.star5, x, y, z, rs() * 0.5, 1.0 * s, 1.0 * s, 0.16, P.yellow, P.gold, P.brown, 0.8, 0.4, 0);
    for (let i = 0; i < 2; i++) ring(MID, x, y, z, 0, 0.3 * s, 0.24 * s, (0.9 + i * 0.5) * s, (0.7 + i * 0.4) * s, 0.24, P.white, P.pink, P.purple, 0.5, i * 3 * F);
    toss(3, C.note, x, y + 0.1, z, Math.PI / 2, 0.9, 2.5, 4.5, 0.2 * s, 0.3 * s, 0.7, P.pink, P.magenta, P.navy, 2, 2.5, 2);
    toss(4, C.feather, x, y, z, ang, 1.5, 2, 5, 0.16 * s, 0.26 * s, 0.7, P.white, P.frost, P.brown, 4, 3, 5, 5);
    snow(2, x, y, z, ang, 1, 2, 4);
  },
  // overlays on top of a hit: told apart by shape (X for counter, long cross for punish)
  counter: (x, y, z, ang, s) => {
    for (const k of [-1, 1]) { paint(BACK, C.slash, x, y, z - 0.01, ang + k * 0.62, 2.6 * s, 0.6 * s, 0.2, P.crimson, P.black, P.black); star(FRONT, C.slash, x, y, z + 0.02, ang + k * 0.62, 2.3 * s, 0.36 * s, 0.15, P.white, P.yellow, P.red, 0.85, 0.2); }
    ring(MID, x, y, z, ang, 0.3 * s, 0.7 * s, 0.8 * s, 1.9 * s, 0.17, P.yellow, P.red, P.crimson, 0.4);
    ring(MID, x, y, z, ang, 0.2 * s, 0.5 * s, 0.55 * s, 1.4 * s, 0.17, P.white, P.orange, P.crimson, 0.55, 3 * F);
    streaks(8, x, y, z, ang, 3.1, 9, 16, 0.5 * s, 0.05 * s, 0.2, P.white, P.yellow, P.red);
    toss(5, C.spark4, x, y, z, ang, 3, 3, 7, 0.12 * s, 0.24 * s, 0.3, P.white, P.yellow, P.red, 0, 5, 8);
  },
  punish: (x, y, z, ang, s) => {
    paint(BACK, C.glint, x, y, z - 0.01, 0, 5.4 * s, 0.6 * s, 0.22, P.purple, P.black, P.black);
    paint(BACK, C.glint, x, y, z - 0.01, Math.PI / 2, 3.4 * s, 0.5 * s, 0.22, P.purple, P.black, P.black);
    star(FRONT, C.glint, x, y, z + 0.02, 0, 5.0 * s, 0.32 * s, 0.15, P.white, P.magenta, P.purple, 0.85, 0.15);
    star(FRONT, C.glint, x, y, z + 0.02, Math.PI / 2, 3.0 * s, 0.26 * s, 0.15, P.white, P.magenta, P.purple, 0.85, 0.15);
    for (let i = 0; i < 3; i++) ring(MID, x, y, z, ang, 0.4 * s, 0.9 * s, (0.7 + i * 0.3) * s, (1.7 + i * 0.6) * s, 0.16, P.white, P.magenta, P.purple, 0.45 + i * 0.12, i * 2 * F);
    shards(8, x, y, z, ang, 3.1, 4, 10, 0.1 * s, 0.2 * s, 0.4, P.pink, P.magenta, P.purple, 6, 0);
    streaks(10, x, y, z, ang, 3.1, 10, 20, 0.7 * s, 0.06 * s, 0.22, P.white, P.magenta, P.purple);
  },
  // blocks: hard hexagonal ice, no paint, shards bounce back towards the attacker
  block: (x, y, z, ang, s, c) => {
    const m = c ?? P.steel, q = star(FRONT, C.hexring, x, y, z, ang, 0.7 * s, 1.25 * s, 0.17, P.white, m, P.navy, 0.8, 0.5); q.end = 1.15;
    const h = sp.at(C.hex, x, y, z - 0.01); h.rot = ang; h.w0 = 0.4 * s; h.h0 = 0.75 * s; h.w1 = 0.66 * s; h.h1 = 1.2 * s; h.pop = 60; h.life = 0.1; h.a = P.ice; h.b = P.blue; h.o = P.navy; h.alpha = 0.55; h.fade = 0.2; h.e1 = 0; sp.put(MID);
    shards(5, x, y, z, ang + Math.PI, 1.1, 3, 7, 0.09 * s, 0.17 * s, 0.4, P.frost, m, P.navy, 13, 0.5);
    streaks(4, x, y, z, ang + Math.PI, 1.3, 5, 9, 0.25 * s, 0.04 * s, 0.14, P.white, P.ice, P.navy);
  },
  block_heavy: (x, y, z, ang, s, c) => {
    const m = c ?? P.steel;
    paint(BACK, C.hex, x, y, z - 0.02, ang, 0.8 * s, 1.5 * s, 0.14, P.deep, P.navy, P.black);
    star(FRONT, C.honey, x, y, z, ang, 0.75 * s, 1.4 * s, 0.2, P.white, m, P.navy, 0.85, 0.5).end = 1.12;
    star(FRONT, C.hexring, x, y, z, ang, 0.85 * s, 1.6 * s, 0.14, P.white, P.ice, P.navy, 0.8, 0.45).end = 1.25;
    shards(10, x, y, z, ang + Math.PI, 1.3, 4, 9, 0.1 * s, 0.22 * s, 0.45, P.frost, m, P.navy, 13, 0.5);
    streaks(7, x, y, z, ang + Math.PI, 1.4, 6, 12, 0.35 * s, 0.045 * s, 0.16, P.white, P.ice, P.navy);
    puffs(2, x, y, z, ang + Math.PI, 1, 1, 2.5, 0.14 * s, 0.3 * s, 0.3);
    snow(3, x, y, z, ang + Math.PI, 1, 2, 4, 0.02, 0.04);
  },
  armor: (x, y, z, ang, s) => {
    paint(BACK, C.hex, x, y, z - 0.02, ang, 0.9 * s, 1.6 * s, 0.16, P.orange, P.brown, P.black);
    star(FRONT, C.hexring, x, y, z, ang, 0.85 * s, 1.5 * s, 0.2, P.amber, P.orange, P.brown, 0.85, 0.45, 0);
    star(FRONT, C.pow, x, y, z, R() * TAU, 0.8 * s, 0.8 * s, 0.1, P.white, P.amber, P.brown, 0.7, 0.2);
    shards(7, x, y, z, ang + Math.PI, 1.2, 3, 8, 0.09 * s, 0.18 * s, 0.4, P.amber, P.orange, P.brown, 12, 0.6);
    streaks(8, x, y, z, ang + Math.PI, 1.2, 6, 12, 0.35 * s, 0.05 * s, 0.18, P.white, P.orange, P.brown);
  },
  parry: (x, y, z, ang, s) => {
    paint(BACK, C.glint, x, y, z - 0.02, 0.5, 2.6 * s, 0.5 * s, 0.2, P.deep, P.navy, P.black);
    star(FRONT, C.glint, x, y, z, 0.5, 2.3 * s, 0.3 * s, 0.16, P.white, P.cyan, P.deep, 0.8, 0.15);
    star(FRONT, C.hexring, x, y, z, ang, 0.7 * s, 1.3 * s, 0.2, P.cyan, P.blue, P.navy, 0.8, 0.45, 0);
    ring(MID, x, y, z, 0, 0.3 * s, 0.3 * s, 1.5 * s, 1.5 * s, 0.2, P.white, P.cyan, P.deep, 0.55);
    toss(4, C.flake, x, y, z, ang + Math.PI, 2, 1.5, 4, 0.12 * s, 0.2 * s, 0.45, P.white, P.cyan, P.deep, 2, 3, 6);
    streaks(6, x, y, z, ang + Math.PI, 3.1, 6, 11, 0.3 * s, 0.04 * s, 0.15, P.white, P.cyan, P.deep);
  },
  perfect_parry: (x, y, z, ang, s) => {
    scr.play(SCR.perfect, x, y, s);
    paint(BACK, C.glint, x, y, z - 0.02, 0, 6.0 * s, 0.6 * s, 0.26, P.deep, P.navy, P.black);
    paint(BACK, C.glint, x, y, z - 0.02, Math.PI / 2, 3.6 * s, 0.5 * s, 0.26, P.deep, P.navy, P.black);
    star(FRONT, C.glint, x, y, z, 0, 5.5 * s, 0.34 * s, 0.2, P.white, P.cyan, P.blue, 0.8, 0.12);
    star(FRONT, C.glint, x, y, z, Math.PI / 2, 3.2 * s, 0.28 * s, 0.2, P.white, P.cyan, P.blue, 0.8, 0.12);
    const q = star(MID, C.honey, x, y, z, ang, 1.1 * s, 1.8 * s, 0.26, P.white, P.cyan, P.navy, 0.85, 0.5); q.end = 1.3;
    for (let i = 0; i < 3; i++) { const h = sp.at(C.hexring, x, y, z); h.rot = 0; h.w0 = h.h0 = 0.5 * s; h.w1 = h.h1 = (1.4 + i * 0.8) * s; h.pop = 9 - i * 2; h.life = 0.36; h.delay = i * 3 * F; h.a = P.white; h.b = P.cyan; h.o = P.navy; h.ow = 0.6; h.core = 0.5; h.e0 = 0.2 + i * 0.15; h.eAt = 0; h.noise = 0.2; sp.put(MID); }
    toss(12, C.flake, x, y, z, 0, 3.14, 0.6, 2.5, 0.12 * s, 0.24 * s, 0.85, P.white, P.cyan, P.deep, 0.5, 2.5, 3);
    shards(10, x, y, z, ang + Math.PI, 3.1, 2, 6, 0.1 * s, 0.2 * s, 0.7, P.frost, P.cyan, P.navy, 3, 0.7);
    streaks(12, x, y, z, 0, 3.14, 8, 16, 0.55 * s, 0.05 * s, 0.25, P.white, P.cyan, P.deep);
  },
  guard_break: (x, y, z, ang, s) => {
    paint(BACK, C.splatA, x, y, z - 0.02, R() * TAU, 2.2 * s, 2.2 * s, 0.3, P.crimson, P.black, P.black);
    star(FRONT, C.cracks, x, y, z, R() * TAU, 2.0 * s, 2.0 * s, 0.26, P.white, P.red, P.crimson, 0.85, 0.3);
    const q = star(MID, C.honey, x, y, z, ang, 1.0 * s, 1.8 * s, 0.22, P.white, P.steel, P.navy, 0.8, 0.5); q.noise = 1.2; q.eAt = 0.05; q.end = 1.5;
    shards(16, x, y, z, 0, 3.14, 4, 11, 0.12 * s, 0.26 * s, 0.6, P.frost, P.steel, P.navy, 13, 0.6);
    ring(MID, x, y, z, 0, 0.4 * s, 0.4 * s, 2.4 * s, 2.4 * s, 0.24, P.white, P.red, P.crimson, 0.4);
    streaks(10, x, y, z, 0, 3.14, 8, 16, 0.5 * s, 0.05 * s, 0.2, P.white, P.red, P.crimson);
    snow(5, x, y, z, Math.PI / 2, 1.5, 2, 5);
  },
  throw_tech: (x, y, z, _a, s) => {
    paint(MID, C.comet, x, y, z, Math.PI, 1.5 * s, 0.9 * s, 0.28, P.p1, P.blue, P.navy, -0.225, 0, 0.5);
    paint(MID, C.comet, x, y, z, 0, 1.5 * s, 0.9 * s, 0.28, P.p2, P.crimson, P.navy, -0.225, 0, 0.5);
    star(FRONT, C.pow, x, y, z, R() * TAU, 1.2 * s, 1.2 * s, 0.13, P.white, P.frost, P.navy, 0.8, 0.15);
    ring(MID, x, y, z, 0, 0.2 * s, 0.6 * s, 0.6 * s, 2.0 * s, 0.2, P.white, P.ice, P.navy, 0.3);
    streaks(5, x, y, z, 0, 0.5, 8, 14, 0.5 * s, 0.05 * s, 0.2, P.white, P.p2, P.navy);
    streaks(5, x, y, z, Math.PI, 0.5, 8, 14, 0.5 * s, 0.05 * s, 0.2, P.white, P.p1, P.navy);
    puffs(3, x, y, z, Math.PI / 2, 1.5, 1, 3, 0.2 * s, 0.4 * s, 0.35);
  },
  wall_splat: (x, y, z, _a, s, _c, dir) => {
    const side = x >= 0 ? 1 : -1, wx = x + side * 0.25; void dir;
    paint(BACK, C.splatA, wx, y, z - 0.03, R() * TAU, 1.1 * s, 2.9 * s, 0.4, P.violet, P.navy, P.black);
    paint(MID, C.splatB, wx, y, z, Math.PI / 2, 2.4 * s, 0.9 * s, 0.4, P.frost, P.ice, P.navy);
    star(FRONT, C.cracks, wx, y, z, R() * TAU, 2.0 * s, 2.4 * s, 0.22, P.white, P.ice, P.deep, 0.8, 0.3);
    star(FRONT, C.pow, wx, y, z, R() * TAU, 0.9 * s, 1.6 * s, 0.1, P.white, P.ice, P.deep, 0.8, 0.15);
    streaks(10, wx, y, z, Math.PI / 2, 0.5, 8, 16, 0.6 * s, 0.06 * s, 0.22, P.white, P.ice, P.deep);
    streaks(8, wx, y, z, -Math.PI / 2, 0.5, 8, 14, 0.6 * s, 0.06 * s, 0.22, P.white, P.ice, P.deep);
    drops(10, wx, y, z, side > 0 ? Math.PI : 0, 1.3, 2, 6, 0.07 * s, 0.6, P.frost, P.ice, P.navy);
    puffs(5, wx, y, z, side > 0 ? Math.PI : 0, 1.4, 1.5, 4, 0.25 * s, 0.55 * s, 0.5);
    snow(14, wx - side * 0.1, y, z, side > 0 ? Math.PI : 0, 1.3, 2, 6, 0.04, 0.09);
  },
  ground_bounce: (x, _y, z, _a, s) => {
    ring(BACK, x, 0.03, z, 0, 0.6 * s, 0.6 * s, 3.2 * s, 3.2 * s, 0.3, P.white, P.ice, P.navy, 0.3, 0, 1);
    floorSplat(x, z, 1.6 * s, 1.0, P.frost, P.ice);
    star(FRONT, C.pow, x, 0.12, z, 0, 2.2 * s, 0.7 * s, 0.12, P.white, P.ice, P.deep, 0.8, 0.15);
    for (const k of [-1, 1]) paint(MID, C.spray, x + k * 0.15, 0.08, z, Math.PI / 2 - k * 0.75, 1.6 * s, 0.9 * s, 0.3, P.frost, P.ice, P.navy, -0.4);
    paint(MID, C.spray, x, 0.05, z, Math.PI / 2, 1.9 * s, 1.0 * s, 0.32, P.frost, P.ice, P.navy, -0.4, F);
    streaks(10, x, 0.1, z, Math.PI / 2, 1.2, 8, 15, 0.55 * s, 0.05 * s, 0.2, P.white, P.ice, P.deep);
    for (const k of [-1, 1]) puffs(3, x + k * 0.2, 0.15, z, k > 0 ? 0.2 : Math.PI - 0.2, 0.3, 3, 6, 0.25 * s, 0.6 * s, 0.5);
    snow(12 * s, x, 0.1, z, Math.PI / 2, 1.1, 3, 7, 0.04, 0.09);
  },
  ko: (x, y, z, ang, s, c) => {
    scr.play(SCR.ko, x, y, s); scr.flash(P.white, 0.75, 0.055);
    hitBase(2, x, y, z, ang, 1.35 * s, c ?? P.cyan, P.white, P.deep);
    star(FRONT, C.glint, x, y, z + 0.03, 0.2, 8 * s, 0.5 * s, 0.2, P.white, P.ice, P.blue, 0.8, 0.1);
    star(FRONT, C.glint, x, y, z + 0.03, 0.2 + Math.PI / 2, 4.5 * s, 0.4 * s, 0.2, P.white, P.ice, P.blue, 0.8, 0.1);
    for (let i = 0; i < 3; i++) ring(MID, x, y, z, ang, 0.5 * s, 1.2 * s, (1.2 + i * 0.6) * s, (2.8 + i * 1.2) * s, 0.24, P.white, P.ice, P.deep, 0.3 + i * 0.15, i * 3 * F);
    for (let i = 0; i < 6; i++) paint(MID, C.spray, x, y, z, i / 6 * TAU + rs() * 0.3, rr(1.6, 2.6) * s, 1.1 * s, 0.45, P.frost, P.ice, P.navy, -0.4, (i % 3) * F);
    drops(18, x, y, z, Math.PI / 2, 2.6, 3, 9, 0.08 * s, 0.9, P.frost, P.ice, P.navy);
    puffs(8, x, y, z, 0, 3.14, 2, 6, 0.3 * s, 0.8 * s, 0.8);
    snow(46, x, y, z, Math.PI / 2, 2.2, 3, 10, 0.05, 0.13);
  },

  // ---------------------------------------------------------------------------------------------- snow
  snow_burst: (x, y, z, ang, s, c) => {
    const n = 4 + 10 * s;
    paint(MID, C.spray, x, y, z - 0.01, ang, 1.25 * s, 0.85 * s, 0.26, P.frost, c ?? P.ice, P.ink, -0.4, F);
    drops(Math.round(2 + 4 * s), x, y, z, ang, 0.8, 3, 7, 0.05 * Math.sqrt(s), 0.45, P.frost, P.ice, P.ink);
    puffs(Math.round(1 + 2 * s), x, y, z, ang, 0.7, 2, 4.5, 0.16 * s + 0.08, 0.36 * s + 0.16, 0.4);
    snow(n, x, y, z, ang, 0.75, 2.5, 4.5 + 3 * s, 0.03, 0.05 + 0.04 * s);
  },
  snow_puff: (x, y, z, _a, s) => {
    for (const k of [-1, 1]) puffs(2, x + k * 0.1, y + 0.08, z, k > 0 ? 0.25 : Math.PI - 0.25, 0.3, 1.5, 3.5, 0.2 * s, 0.5 * s, 0.4);
    puffs(1, x, y + 0.1, z + 0.1, Math.PI / 2, 0.5, 0.5, 1.5, 0.2 * s, 0.45 * s, 0.4);
    toss(4, C.dot, x, y + 0.05, z, Math.PI / 2, 1.3, 1.5, 3.5, 0.03 * s, 0.06 * s, 0.4, P.frost, P.ice, P.ink, 12, 1, 0, 0, MID);
  },
  snow_land: (x, _y, z, _a, s) => {
    ring(BACK, x, 0.03, z, 0, 0.5 * s, 0.5 * s, 2.2 * s, 2.2 * s, 0.26, P.frost, P.ice, P.ink, 0.5, 0, 1);
    for (const k of [-1, 1]) {
      const q = sp.at(C.puff3, x + k * 0.25 * s, 0.14 * s, z); q.vx = k * 4.5 * s; q.drag = 6; q.w0 = k * 0.3 * s; q.h0 = 0.2 * s; q.w1 = k * 0.95 * s; q.h1 = 0.5 * s; q.pop = 14; q.life = 0.4;
      q.a = P.frost; q.b = P.ice; q.o = P.ink; q.ow = 0.35; q.eAt = 0.15; q.noise = 0.9; sp.put(MID);
      puffs(1, x + k * 0.2, 0.12, z + 0.1, k > 0 ? 0.3 : Math.PI - 0.3, 0.3, 2, 4, 0.16 * s, 0.4 * s, 0.38);
    }
    streaks(6, x, 0.06, z, Math.PI / 2, 1.3, 3, 7, 0.25 * s, 0.035 * s, 0.16, P.white, P.ice, P.ink);
    snow(3 + 3 * s, x, 0.08, z, Math.PI / 2, 1.2, 1.5, 4, 0.025, 0.05);
  },
  snow_dash: (x, y, z, ang, s) => {
    const b = ang + Math.PI, bx = cos(b);
    const q = sp.at(C.puff3, x, y + 0.16 * s, z); q.vx = bx * 3; q.drag = 5; q.w0 = -bx * 0.4 * s; q.h0 = 0.24 * s; q.w1 = -bx * 1.2 * s; q.h1 = 0.55 * s; q.pop = 16; q.life = 0.36;
    q.a = P.frost; q.b = P.ice; q.o = P.ink; q.ow = 0.35; q.eAt = 0.12; q.noise = 0.9; sp.put(MID);
    puffs(2, x + bx * 0.2, y + 0.14, z, b + 0.3 * bx, 0.3, 2, 5, 0.18 * s, 0.42 * s, 0.36);
    for (let i = 0; i < 4; i++) { const l = sp.at(C.line, x + bx * rr(0.1, 0.5), y + rr(0.15, 1.1), z + 0.1); l.rot = b; l.vx = bx * rr(5, 9); l.drag = 6; l.w0 = 0.3 * s; l.w1 = rr(0.7, 1.3) * s; l.h0 = l.h1 = 0.09 * s; l.pop = 40; l.life = rr(0.12, 0.2); l.a = P.white; l.b = P.ice; l.o = P.ink; l.ow = 0.25; l.eAt = 0.3; l.noise = 0.3; l.delay = i * F * 0.5; sp.put(MID); }
    toss(4, C.dot, x, y + 0.05, z, b - bx * 0.7, 0.5, 2, 5, 0.03 * s, 0.06 * s, 0.35, P.frost, P.ice, P.ink, 12, 1, 0, 0, MID);
    snow(2, x, y + 0.05, z, b - bx * 0.6, 0.5, 2, 4, 0.02, 0.04);
  },
  snow_pickup: (x, y, z, _a, s) => {
    const cy = y + 0.8;
    const r = sp.at(C.ring, x, cy, z); r.w0 = r.h0 = 2.2 * s; r.w1 = r.h1 = 0.3 * s; r.pop = 9; r.life = 0.3; r.a = P.white; r.b = P.cyan; r.o = P.deep; r.ow = 0.5; r.e0 = 0.45; r.e1 = 0.75; r.eAt = 0; r.noise = 0.2; r.core = 0.6; sp.put(MID);
    for (let i = 0; i < 12; i++) {
      const a = R() * TAU, d = rr(0.7, 1.2) * s, q = sp.at(i % 3 === 0 ? C.flake : C.dot, x + cos(a) * d, Math.max(0.05, cy + sin(a) * d), z + 0.1), k = rr(0.07, 0.13) * (i % 3 === 0 ? 1.8 : 1) * s;
      q.vx = -cos(a) * d * 6; q.vy = -sin(a) * d * 6; q.drag = 6; q.w0 = q.h0 = k; q.w1 = q.h1 = k * 0.6; q.pop = 6; q.spin = rs() * 8; q.life = rr(0.22, 0.32); q.a = P.white; q.b = P.cyan; q.o = P.deep; q.ow = 0.6; q.eAt = 0.7; q.noise = 0.1; sp.put(FRONT);
    }
    star(FRONT, C.spark4, x, cy, z, 0, 0.9 * s, 0.9 * s, 0.14, P.white, P.cyan, P.deep, 0.7, 0.2).delay = 0.16;
    toss(3, C.plus, x, cy, z, Math.PI / 2, 0.6, 1.5, 3, 0.12 * s, 0.18 * s, 0.5, P.white, P.cyan, P.deep, 0, 3, 0);
  },
  snowball_hit: (x, y, z, ang, s, c) => {
    star(FRONT, C.splatA, x, y, z, R() * TAU, 1.1 * s, 1.1 * s, 0.2, P.white, c ?? P.ice, P.ink, 0.7, 0.35);
    paint(MID, C.spray, x, y, z, ang, 1.1 * s, 0.8 * s, 0.24, P.frost, P.ice, P.ink, -0.4);
    puffs(3, x, y, z, ang, 1.5, 1, 3.5, 0.2 * s, 0.5 * s, 0.4);
    toss(3, C.flake, x, y, z, ang, 1.5, 2, 4, 0.1 * s, 0.18 * s, 0.4, P.white, P.ice, P.ink, 3, 3, 6);
    snow(8 * s, x, y, z, ang, 1.2, 2, 6, 0.03, 0.07);
  },
  melt: (x, y, z, _a, s) => {
    floorSplat(x, z, 1.3 * s, 1.6, P.ice, P.blue, P.deep, C.splat2);
    for (let i = 0; i < 7; i++) { const q = sp.at(C.drop, x + rs() * 0.35 * s, y + rr(0.3, 1.3) * s, z + 0.2); q.vy = -0.5; q.grav = 9; q.w0 = q.w1 = 0.07 * s; q.h0 = 0.08 * s; q.h1 = 0.14 * s; q.pop = 8; q.life = rr(0.45, 0.7); q.delay = R() * 0.25; q.a = P.frost; q.b = P.cyan; q.o = P.deep; q.eAt = 0.8; q.noise = 0.1; sp.put(MID); }
    puffs(4, x, y + 0.5, z, Math.PI / 2, 0.5, 0.8, 1.8, 0.2 * s, 0.5 * s, 0.9, P.frost, P.steel, P.grey, MID, 0.6);
  },

  // ---------------------------------------------------------------------------------------------- system
  impact_charge: (x, y, z, _a, s) => {
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + R(), q = sp.at(C.comet, x, y, z - 0.02); q.rot = a; q.spin = 9; q.pivot = 0.42; q.w0 = 1.9 * s; q.h0 = 1.0 * s; q.w1 = 0.9 * s; q.h1 = 0.5 * s; q.pop = 7; q.life = 0.3; q.a = i % 2 ? P.magenta : P.orange; q.b = i % 2 ? P.purple : P.red; q.o = P.black; q.ow = 0.7; q.eAt = 0.3; q.noise = 0.7; sp.put(BACK); }
    const r = sp.at(C.ring, x, y, z); r.w0 = r.h0 = 2.8 * s; r.w1 = r.h1 = 0.4 * s; r.pop = 8; r.life = 0.3; r.a = P.amber; r.b = P.magenta; r.o = P.black; r.e0 = 0.35; r.e1 = 0.7; r.eAt = 0; r.core = 0.6; sp.put(MID);
    for (let i = 0; i < 10; i++) { const a = R() * TAU, d = rr(0.9, 1.5) * s, q = sp.at(C.tear, x + cos(a) * d, y + sin(a) * d, z + 0.1); q.vx = -cos(a) * d * 7; q.vy = -sin(a) * d * 7; q.drag = 7; q.mode = 2; q.w0 = q.w1 = 0.3 * s; q.h0 = q.h1 = 0.11 * s; q.life = 0.26; q.a = i % 2 ? P.magenta : P.amber; q.b = P.red; q.o = P.black; q.ow = 0.6; q.eAt = 0.6; sp.put(FRONT); }
    star(FRONT, C.spark4, x, y, z + 0.1, 0.4, 0.9 * s, 0.9 * s, 0.12, P.white, P.amber, P.crimson, 0.8, 0.2);
  },
  impact_hit: (x, y, z, ang, s) => {
    const dx = cos(ang), dy = sin(ang);
    scr.play(SCR.impact, x, y, s);
    paint(BACK, C.splatA, x + dx * 0.2, y, z - 0.03, R() * TAU, 2.4 * s, 2.2 * s, 0.3, P.purple, P.black, P.black);
    paint(BACK, C.comet, x - dx * 0.2, y - dy * 0.2, z - 0.02, ang + 0.12, 2.7 * s, 1.7 * s, 0.36, P.magenta, P.purple, P.black, -0.225);
    paint(MID, C.comet, x - dx * 0.1, y - dy * 0.1, z, ang - 0.1, 2.2 * s, 1.3 * s, 0.34, P.amber, P.orange, P.black, -0.225, 0, 0.55);
    paint(MID, C.spray, x + dx * 0.2, y + dy * 0.2, z, ang, 2.0 * s, 1.15 * s, 0.32, P.yellow, P.amber, P.crimson, -0.4, F);
    star(FRONT, C.burst, x, y, z + 0.02, ang + rs() * 0.4, 1.8 * s, 1.4 * s, 0.12, P.white, P.yellow, P.orange, 0.8, 0.1);
    ring(MID, x, y, z, ang, 0.4 * s, 0.9 * s, 1.0 * s, 2.5 * s, 0.2, P.white, P.amber, P.crimson, 0.2);
    ring(MID, x, y, z, ang, 0.3 * s, 0.7 * s, 0.7 * s, 1.8 * s, 0.2, P.white, P.magenta, P.purple, 0.5, 3 * F);
    streaks(16, x, y, z, ang, 1.0, 11, 22, 0.9 * s, 0.08 * s, 0.24, P.white, P.amber, P.crimson);
    drops(12, x, y, z, ang, 1.1, 4, 10, 0.09 * s, 0.7, P.amber, P.orange, P.black);
    drops(10, x, y, z, ang, 1.3, 3, 9, 0.08 * s, 0.7, P.pink, P.magenta, P.black);
    puffs(4, x, y, z, ang, 1, 2, 5, 0.25 * s, 0.6 * s, 0.45);
    snow(16 * s, x, y, z, ang, 0.9, 4, 10, 0.05, 0.1);
    floorSplat(x + dx * 0.7, z, 1.5 * s, 1.3, P.amber, P.orange, P.black);
    floorSplat(x + dx * 1.4, z + 0.2, 1.0 * s, 1.3, P.magenta, P.purple, P.black, C.splat2);
  },
  rush: (x, y, z, ang, s) => {
    const b = ang + Math.PI, bx = cos(b), cy = y + 0.9;
    ring(MID, x, cy, z, 0, 0.3 * s, 1.0 * s, 0.9 * s, 2.6 * s, 0.22, P.white, P.cyan, P.deep, 0.3);
    ring(MID, x + bx * 0.3, cy, z, 0, 0.2 * s, 0.7 * s, 0.6 * s, 1.9 * s, 0.24, P.white, P.ice, P.deep, 0.5, 2 * F);
    paint(BACK, C.spray, x, cy, z - 0.03, b, 2.6 * s, 1.9 * s, 0.28, P.cyan, P.deep, P.navy, -0.4);
    for (let i = 0; i < 9; i++) { const l = sp.at(C.line, x + bx * rr(0, 0.4), y + rr(0.15, 1.7), z + 0.1); l.rot = b; l.vx = bx * rr(8, 14); l.drag = 5; l.w0 = 0.5 * s; l.w1 = rr(1.0, 2.2) * s; l.h0 = l.h1 = rr(0.04, 0.08) * s; l.pop = 40; l.life = rr(0.16, 0.26); l.delay = (i % 4) * F; l.a = P.white; l.b = P.cyan; l.o = P.deep; l.ow = 0.5; l.core = 0.3; l.eAt = 0.3; l.noise = 0.3; sp.put(FRONT); }
    puffs(3, x, y + 0.15, z, b, 0.3, 3, 6, 0.25 * s, 0.6 * s, 0.4);
    toss(5, C.flake, x, cy, z, b, 0.8, 2, 5, 0.1 * s, 0.2 * s, 0.45, P.white, P.cyan, P.deep, 1, 3, 7);
    snow(4, x, y + 0.1, z, b - bx * 0.6, 0.5, 2, 5, 0.02, 0.045);
  },
  ex: (x, y, z, _a, s) => {
    paint(BACK, C.pow, x, y, z - 0.02, R() * TAU, 1.9 * s, 1.9 * s, 0.2, P.brown, P.black, P.black);
    star(FRONT, C.pow, x, y, z, R() * TAU, 1.4 * s, 1.4 * s, 0.14, P.yellow, P.amber, P.brown, 0.85, 0.3, 0);
    star(FRONT, C.glint, x, y, z + 0.02, 0.3, 3.0 * s, 0.32 * s, 0.16, P.white, P.yellow, P.amber, 0.8, 0.15);
    ring(MID, x, y, z, 0, 0.4 * s, 0.4 * s, 2.0 * s, 2.0 * s, 0.2, P.white, P.yellow, P.brown, 0.45);
    streaks(10, x, y, z, 0, 3.14, 7, 14, 0.45 * s, 0.05 * s, 0.2, P.white, P.yellow, P.brown);
    toss(5, C.spark4, x, y, z, Math.PI / 2, 2, 2, 5, 0.12 * s, 0.22 * s, 0.35, P.white, P.yellow, P.brown, 0, 4, 8);
  },
  super_flash: (x, y, z, _a, s) => {
    scr.play(SCR.super, x, y, s); scr.flash(P.white, 0.5, 0.05);
    paint(BACK, C.glint, x, y, z - 0.02, 0.12, 10 * s, 0.5 * s, 0.2, P.crimson, P.black, P.black);
    star(FRONT, C.glint, x, y, z + 0.05, 0.12, 9 * s, 0.3 * s, 0.14, P.white, P.amber, P.red, 0.8, 0.1);
    star(FRONT, C.glint, x, y, z + 0.05, 0.12 + Math.PI / 2, 3.4 * s, 0.24 * s, 0.12, P.white, P.amber, P.red, 0.8, 0.1);
    star(FRONT, C.burst, x, y, z + 0.04, R() * TAU, 0.8 * s, 0.8 * s, 0.08, P.white, P.yellow, P.red, 0.7, 0.1);
    for (let i = 0; i < 3; i++) { const r = sp.at(C.ring, x, y, z); r.w0 = r.h0 = (3.5 + i * 1.5) * s; r.w1 = r.h1 = 0.3 * s; r.pop = 7; r.life = 0.42; r.delay = i * 5 * F; r.a = P.amber; r.b = P.magenta; r.o = P.black; r.ow = 0.6; r.e0 = 0.5; r.e1 = 0.8; r.eAt = 0; r.core = 0.6; sp.put(MID); }
    for (let i = 0; i < 22; i++) { const a = R() * TAU, d = rr(1.5, 3.2) * s, q = sp.at(C.tear, x + cos(a) * d, y + sin(a) * d, z + 0.1); q.vx = -cos(a) * d * 5; q.vy = -sin(a) * d * 5; q.drag = 5; q.mode = 2; q.w0 = q.w1 = rr(0.3, 0.6) * s; q.h0 = q.h1 = 0.1 * s; q.life = rr(0.3, 0.45); q.delay = R() * 0.25; q.a = i % 3 ? P.amber : P.magenta; q.b = P.red; q.o = P.black; q.ow = 0.6; q.core = 0.4; q.eAt = 0.6; sp.put(FRONT); }
  },
  super_hit: (x, y, z, ang, s) => {
    const dx = cos(ang), dy = sin(ang);
    scr.play(SCR.superhit, x, y, s); scr.flash(P.white, 0.5, 0.04);
    paint(BACK, C.splatA, x + dx * 0.2, y, z - 0.03, R() * TAU, 2.8 * s, 2.5 * s, 0.32, P.crimson, P.black, P.black);
    paint(MID, C.comet, x - dx * 0.2, y - dy * 0.2, z, ang, 2.7 * s, 1.6 * s, 0.36, P.amber, P.red, P.black, -0.225, 0, 0.5);
    paint(MID, C.spray, x + dx * 0.2, y + dy * 0.2, z, ang, 2.3 * s, 1.4 * s, 0.34, P.frost, P.amber, P.crimson, -0.4, F);
    star(FRONT, C.burst, x, y, z + 0.02, ang + rs() * 0.4, 2.1 * s, 1.7 * s, 0.13, P.white, P.yellow, P.red, 0.8, 0.1);
    star(FRONT, C.glint, x, y, z + 0.03, ang + 0.1, 6 * s, 0.4 * s, 0.16, P.white, P.amber, P.red, 0.8, 0.12);
    for (let i = 0; i < 3; i++) ring(MID, x, y, z, ang, 0.5 * s, 1.2 * s, (1.0 + i * 0.5) * s, (2.5 + i * 1.0) * s, 0.2, P.white, i % 2 ? P.magenta : P.amber, P.crimson, 0.3 + i * 0.15, i * 2 * F);
    streaks(18, x, y, z, ang, 1.2, 12, 24, 1.0 * s, 0.08 * s, 0.26, P.white, P.amber, P.crimson);
    drops(16, x, y, z, ang, 1.2, 4, 11, 0.09 * s, 0.8, P.amber, P.red, P.black);
    puffs(6, x, y, z, ang, 1.2, 2, 6, 0.3 * s, 0.7 * s, 0.55);
    snow(30 * s, x, y, z, ang, 1.0, 4, 11, 0.05, 0.12);
    floorSplat(x + dx * 0.8, z, 1.8 * s, 1.4, P.frost, P.ice);
  },
  burnout: (x, y, z, _a, s) => {
    const cy = y + 1.0;
    paint(BACK, C.splatA, x, cy, z - 0.03, R() * TAU, 2.4 * s, 2.4 * s, 0.34, P.smoke, P.black, P.black);
    star(FRONT, C.cracks, x, cy, z, R() * TAU, 2.0 * s, 2.0 * s, 0.24, P.white, P.steel, P.smoke, 0.8, 0.3);
    shards(12, x, cy, z, Math.PI / 2, 2.4, 3, 8, 0.1 * s, 0.22 * s, 0.7, P.steel, P.grey, P.black, 13, 0.7);
    ring(MID, x, cy, z, 0, 0.5 * s, 0.5 * s, 2.6 * s, 2.6 * s, 0.26, P.frost, P.grey, P.smoke, 0.45);
    puffs(7, x, cy, z, Math.PI / 2, 1.6, 1, 3.5, 0.3 * s, 0.75 * s, 0.9, P.steel, P.grey, P.smoke, MID, 1.2);
    for (let i = 0; i < 6; i++) { const q = sp.at(C.drop, x + rs() * 0.4, cy + rs() * 0.4, z + 0.25); q.grav = 10; q.w0 = q.w1 = 0.08 * s; q.h0 = 0.1 * s; q.h1 = 0.16 * s; q.life = rr(0.4, 0.6); q.delay = R() * 0.3; q.a = P.ice; q.b = P.blue; q.o = P.navy; q.eAt = 0.8; sp.put(MID); }
  },
  rage_on: (x, y, z, _a, s) => {
    const cy = y + 0.9;
    scr.play(SCR.rage, x, cy, s);
    ring(BACK, x, 0.03, z, 0, 0.6 * s, 0.6 * s, 4.2 * s, 4.2 * s, 0.34, P.amber, P.red, P.black, 0.25, 0, 1);
    paint(BACK, C.comet, x, y, z - 0.03, Math.PI / 2, 3.4 * s, 2.0 * s, 0.42, P.red, P.crimson, P.black, -0.3);
    paint(MID, C.spray, x, y + 0.2, z - 0.02, Math.PI / 2, 3.0 * s, 1.5 * s, 0.4, P.amber, P.orange, P.black, -0.4, F, 0.5);
    star(FRONT, C.burst, x, cy, z + 0.1, R() * TAU, 2.2 * s, 2.2 * s, 0.13, P.white, P.amber, P.red, 0.85, 0.1);
    ring(MID, x, cy, z, 0, 0.5 * s, 0.5 * s, 3.2 * s, 3.2 * s, 0.26, P.white, P.orange, P.crimson, 0.3);
    for (let i = 0; i < 14; i++) { const q = sp.at(i % 2 ? C.flameA : C.tear, x + rs() * 0.5 * s, y + rr(0, 1.2), z + rs() * 0.3); q.vy = rr(3, 7); q.vx = rs() * 1.5; q.drag = 2.5; q.mode = 2; q.w0 = 0.2 * s; q.w1 = rr(0.35, 0.6) * s; q.h0 = q.h1 = rr(0.12, 0.22) * s; q.pop = 14; q.life = rr(0.3, 0.55); q.delay = R() * 0.15; q.a = P.amber; q.b = i % 3 ? P.red : P.magenta; q.o = P.black; q.ow = 0.6; q.core = 0.4; q.eAt = 0.4; q.noise = 0.6; sp.put(i % 3 ? MID : FRONT); }
    streaks(12, x, cy, z, Math.PI / 2, 1.4, 8, 16, 0.6 * s, 0.06 * s, 0.24, P.white, P.amber, P.crimson);
    snow(8, x, y + 0.3, z, Math.PI / 2, 1.5, 3, 7);
  },
  heal: (x, y, z, _a, s) => {
    const cy = y + 0.9;
    const r = sp.at(C.ring, x, cy, z); r.w0 = r.h0 = 2.4 * s; r.w1 = r.h1 = 0.5 * s; r.pop = 8; r.life = 0.34; r.a = P.white; r.b = P.green; r.o = P.forest; r.e0 = 0.45; r.e1 = 0.8; r.eAt = 0; r.core = 0.6; sp.put(MID);
    toss(7, C.plus, x, y + 0.5, z + 0.1, Math.PI / 2, 0.5, 1.5, 3.5, 0.16 * s, 0.28 * s, 0.7, P.lime, P.green, P.forest, -1, 2, 0);
    toss(6, C.spark4, x, cy, z + 0.1, Math.PI / 2, 2.5, 1, 3, 0.1 * s, 0.2 * s, 0.5, P.white, P.lime, P.forest, 0, 3, 5);
    toss(4, C.flake, x, cy, z, Math.PI / 2, 2, 1, 2.5, 0.12 * s, 0.2 * s, 0.6, P.white, P.ice, P.deep, 0, 2, 4);
  },

  // ---------------------------------------------------------------------------------------------- parts and bosses
  explosion: (x, y, z, _a, s) => {
    scr.flash(P.amber, 0.25, 0.05);
    paint(BACK, C.splatA, x, y, z - 0.03, R() * TAU, 3.2 * s, 3.2 * s, 0.4, P.smoke, P.black, P.black);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + R(), d = 0.45 * s, q = sp.at(i % 2 ? C.puffA : C.puffB, x + cos(a) * d * 0.4, y + sin(a) * d * 0.4, z); q.vx = cos(a) * 3 * s; q.vy = sin(a) * 3 * s + 0.6; q.drag = 5; q.rot = R() * TAU; q.spin = rs();
      q.w0 = q.h0 = 0.7 * s; q.w1 = q.h1 = rr(1.2, 1.6) * s; q.pop = 22; q.life = rr(0.4, 0.55); q.a = P.amber; q.b = P.smoke; q.o = P.black; q.ow = 0.55; q.core = 0.5; q.gain = 2.4; q.flash = 0.05; q.eAt = 0.25; q.noise = 1; sp.put(MID); }
    star(FRONT, C.burst, x, y, z + 0.02, R() * TAU, 2.6 * s, 2.6 * s, 0.14, P.white, P.yellow, P.orange, 0.85, 0.1);
    ring(MID, x, y, z, 0, 0.6 * s, 0.6 * s, 3.8 * s, 3.8 * s, 0.26, P.white, P.amber, P.crimson, 0.25);
    streaks(16, x, y, z, 0, 3.14, 10, 22, 0.8 * s, 0.07 * s, 0.26, P.white, P.amber, P.crimson);
    shards(8, x, y, z, Math.PI / 2, 2.6, 5, 11, 0.08 * s, 0.16 * s, 0.7, P.smoke, P.black, P.black, 14, 0);
    drops(8, x, y, z, Math.PI / 2, 2.5, 4, 9, 0.06 * s, 0.6, P.yellow, P.orange, P.crimson);
    snow(10 * s, x, y, z, Math.PI / 2, 2.4, 3, 8);
    if (y < 1.2) floorSplat(x, z, 2.0 * s, 1.5, P.smoke, P.black, P.black);
  },
  firework: (x, y, z, _a, s, c) => {
    const cols = [P.red, P.gold, P.green, P.cyan, P.magenta, P.yellow], m = c ?? cols[(R() * cols.length) | 0], m2 = cols[(R() * cols.length) | 0];
    star(FRONT, C.burst, x, y, z, R() * TAU, 1.8 * s, 1.8 * s, 0.12, m, m2, P.navy, 0.8, 0.3, 0.017);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + rs() * 0.1, v = (i % 2 ? 6.5 : 4) * s, q = sp.at(C.tear, x, y, z); q.vx = cos(a) * v; q.vy = sin(a) * v; q.drag = 3; q.grav = 3; q.mode = 2; q.pivot = 0.3;
      q.w0 = 0.6 * s; q.w1 = 0.36 * s; q.h0 = q.h1 = 0.15 * s; q.pop = 6; q.life = rr(0.5, 0.75); q.a = i % 2 ? m : m2; q.b = i % 2 ? m : m2; q.o = P.navy; q.ow = 0.4; q.core = 0.7; q.gain = 3; q.eAt = 0.6; q.noise = 0.4; sp.put(FRONT); }
    toss(10, C.spark4, x, y, z, 0, 3.14, 1, 4, 0.1 * s, 0.22 * s, 0.8, P.white, m2, P.navy, 2, 2, 6);
    ring(MID, x, y, z, 0, 0.4 * s, 0.4 * s, 2.6 * s, 2.6 * s, 0.24, P.white, m, P.navy, 0.5);
  },
  muzzle: (x, y, z, ang, s) => {
    const q = star(FRONT, C.wedge, x, y, z, ang + Math.PI, 1.2 * s, 0.75 * s, 0.09, P.white, P.yellow, P.orange, 0.7, 0.2); q.pivot = 0.42;
    star(FRONT, C.spark4, x, y, z, 0.4, 0.7 * s, 0.7 * s, 0.07, P.white, P.yellow, P.orange, 0.7, 0.2);
    streaks(4, x, y, z, ang, 0.4, 7, 13, 0.3 * s, 0.04 * s, 0.14, P.white, P.amber, P.brown);
    puffs(1, x, y, z, ang, 0.3, 1, 2, 0.12 * s, 0.3 * s, 0.35, P.grey, P.smoke, P.black);
  },
  electric_aura: (x, y, z, _a, s) => {
    paint(BACK, C.splatB, x, y, z - 0.03, R() * TAU, 2.4 * s, 2.4 * s, 0.26, P.purple, P.navy, P.black);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU + rs() * 0.3, q = sp.at(i % 2 ? C.boltA : C.boltB, x + cos(a) * 0.25 * s, y + sin(a) * 0.25 * s, z + 0.1); q.rot = a; q.pivot = -0.45; q.w0 = 0.6 * s; q.w1 = rr(0.9, 1.5) * s; q.h0 = q.h1 = 0.55 * s; q.pop = 60; q.life = rr(0.07, 0.11); q.delay = ((R() * 6) | 0) * 2 * F;
      q.a = P.yellow; q.b = P.yellow; q.o = P.purple; q.ow = 0.7; q.core = 0.25; q.gain = 3; q.eAt = 0.6; q.noise = 0.1; sp.put(FRONT);
    }
    ring(MID, x, y, z, 0, 0.5 * s, 0.5 * s, 2.6 * s, 2.6 * s, 0.22, P.white, P.yellow, P.purple, 0.5);
    toss(8, C.spark4, x, y, z, 0, 3.14, 2, 6, 0.1 * s, 0.22 * s, 0.35, P.white, P.yellow, P.purple, 0, 4, 10);
  },
  rocket_boost: (x, y, z, ang, s) => {
    const b = ang + Math.PI;
    const q = star(FRONT, C.wedge, x, y, z, ang, 1.5 * s, 0.8 * s, 0.14, P.white, P.amber, P.red, 0.8, 0.25); q.pivot = 0.42;
    paint(MID, C.spray, x, y, z, b, 1.9 * s, 1.1 * s, 0.26, P.amber, P.red, P.crimson, -0.4);
    ring(MID, x, y, z, ang, 0.2 * s, 0.6 * s, 0.6 * s, 1.8 * s, 0.2, P.white, P.amber, P.crimson, 0.4);
    puffs(5, x, y, z, b, 0.6, 2, 6, 0.25 * s, 0.6 * s, 0.6, P.steel, P.grey, P.smoke);
    streaks(8, x, y, z, b, 0.5, 8, 15, 0.5 * s, 0.05 * s, 0.2, P.white, P.amber, P.crimson);
  },
  salt: (x, y, z, ang, s) => {
    star(FRONT, C.splatB, x, y, z, R() * TAU, 0.9 * s, 0.9 * s, 0.12, P.white, P.frost, P.grey, 0.6, 0.4);
    for (let i = 0; i < 20; i++) { const a = ang + rs() * 0.9, v = rr(2, 7), q = sp.at(C.rect, x, y, z + rs() * 0.2); q.vx = cos(a) * v; q.vy = sin(a) * v + 2; q.drag = 1; q.grav = 16; q.rot = R() * TAU; q.spin = rs() * 20;
      q.w0 = q.w1 = rr(0.04, 0.075) * s; q.h0 = q.h1 = q.w0; q.life = rr(0.6, 1.0); q.a = P.white; q.b = P.frost; q.o = P.grey; q.ow = 0.7; q.eAt = 0.85; q.noise = 0.1; sp.put(FRONT); }
    puffs(2, x, y, z, ang, 0.6, 1, 3, 0.15 * s, 0.4 * s, 0.4, P.white, P.frost, P.grey);
    ch.burst(8, x, y, z, cos(ang), sin(ang), 0.8, 2, 6, 0.012, 0.022, P.white);
  },
  egg: (x, y, z, ang, s) => {
    const q = sp.at(C.splatA, x, y, z); q.rot = R() * TAU; q.w0 = q.h0 = 0.6 * s; q.w1 = q.h1 = 1.3 * s; q.pop = 40; q.life = 0.5; q.a = P.white; q.b = P.amber; q.coreB = 1; q.core = 0.45; q.gain = 1.2; q.o = P.brown; q.ow = 0.6; q.eAt = 0.45; q.noise = 0.5; q.flash = 0.03; sp.put(MID);
    toss(6, C.shell, x, y, z, ang + Math.PI, 1.6, 2, 6, 0.14 * s, 0.24 * s, 0.6, P.white, P.glue, P.brown, 13, 1.5, 12);
    drops(7, x, y, z, ang, 1.5, 2, 6, 0.06 * s, 0.6, P.yellow, P.amber, P.brown);
    drops(5, x, y, z, ang, 1.5, 2, 5, 0.06 * s, 0.6, P.white, P.frost, P.brown);
    if (y < 1.4) floorSplat(x, z, 0.8 * s, 1.4, P.white, P.yellow, P.brown);
  },
  splash_wine: (x, y, z, ang, s) => {
    paint(BACK, C.splatA, x, y, z - 0.02, R() * TAU, 1.9 * s, 1.9 * s, 0.36, P.wineDark, P.black, P.black);
    paint(MID, C.comet, x, y, z, ang, 2.0 * s, 1.2 * s, 0.36, P.wine, P.wineDark, P.black, -0.225, 0, 0.6);
    paint(MID, C.spray, x, y, z, ang + 0.5, 1.6 * s, 1.0 * s, 0.3, P.red, P.wine, P.black, -0.4, F);
    star(FRONT, C.splatB, x, y, z, R() * TAU, 0.9 * s, 0.9 * s, 0.1, P.white, P.pink, P.wine, 0.7, 0.2);
    drops(14, x, y, z, ang, 1.2, 3, 8, 0.08 * s, 0.7, P.red, P.wine, P.black);
    puffs(3, x, y, z, Math.PI / 2, 0.7, 0.8, 2, 0.2 * s, 0.5 * s, 0.7, P.frost, P.pink, P.wine, MID, 0.8);
    floorSplat(x + cos(ang) * 0.5, z, 1.4 * s, 1.8, P.wine, P.wineDark, P.black);
  },
  burp: (x, y, z, ang, s) => {
    puffs(4, x, y, z, ang, 0.35, 2, 4.5, 0.2 * s, 0.6 * s, 0.7, P.lime, P.green, P.forest);
    for (let i = 0; i < 3; i++) { const q = sp.at(C.arc, x + cos(ang) * 0.15, y + sin(ang) * 0.15, z); q.rot = ang; q.vx = cos(ang) * 4; q.vy = sin(ang) * 4; q.drag = 3; q.w0 = 0.2 * s; q.h0 = 0.3 * s; q.w1 = 0.5 * s; q.h1 = (0.8 + i * 0.3) * s; q.pop = 12; q.life = 0.3; q.delay = i * 3 * F; q.a = P.white; q.b = P.lime; q.o = P.forest; q.ow = 0.6; q.eAt = 0.4; q.noise = 0.3; sp.put(FRONT); }
    toss(5, C.bubble, x, y, z, ang, 0.6, 1, 3, 0.08 * s, 0.16 * s, 0.7, P.lime, P.green, P.forest, -1.5, 2, 0);
  },
  stamp: (x, y, z, _a, s) => {
    const rot = rs() * 0.3;
    const q = sp.at(C.stamp, x, y, z); q.rot = rot; q.w0 = q.h0 = 3.4 * s; q.w1 = q.h1 = 1.7 * s; q.pop = 50; q.life = 0.75; q.a = P.red; q.b = P.red; q.o = P.crimson; q.ow = 0.35; q.eAt = 0.7; q.noise = 0.8; q.flash = 0.034; sp.put(FRONT);
    ring(MID, x, y, z, 0, 0.6 * s, 0.4 * s, 2.6 * s, 1.6 * s, 0.2, P.white, P.red, P.crimson, 0.5, 2 * F);
    toss(10, C.dot, x, y, z, 0, 3.14, 2, 6, 0.04 * s, 0.08 * s, 0.4, P.red, P.crimson, P.black, 8, 2, 0, 0, MID);
    puffs(2, x, y - 0.3, z, Math.PI / 2, 1.5, 1, 3, 0.2 * s, 0.4 * s, 0.35);
  },
  glitch: (x, y, z, _a, s) => {
    scr.glitch(x, y, s);
    const cols = [P.magenta, P.cyan, P.lime, P.white, P.black];
    for (let i = 0; i < 22; i++) {
      const q = sp.at(i % 4 === 0 ? C.pixels : C.block, x + Math.round(rs() * 5) * 0.16 * s, y + Math.round(rs() * 5) * 0.14 * s, z + 0.05); const w = rr(0.3, 1.2) * s;
      q.w0 = q.w1 = w; q.h0 = q.h1 = (R() < 0.4 ? 0.1 : rr(0.16, 0.42)) * s; q.pop = 1; q.life = rr(0.05, 0.15); q.delay = ((R() * 9) | 0) * 2 * F; q.a = cols[i % 5]; q.b = cols[(i + 2) % 5]; q.o = cols[(i + 1) % 5]; q.ow = i % 3 ? 0 : 0.5; q.eAt = 1; q.noise = 0;
      sp.put(FRONT);
    }
    for (let i = 0; i < 4; i++) { const q = sp.at(C.line, x, y + rs() * 0.7 * s, z + 0.05); q.w0 = q.w1 = rr(1.5, 3.5) * s; q.h0 = q.h1 = 0.03 * s; q.rot = R() < 0.5 ? 0 : Math.PI; q.life = 0.05; q.delay = i * 3 * F; q.a = P.cyan; q.b = P.magenta; q.o = P.black; q.ow = 0.3; q.eAt = 1; sp.put(FRONT); }
  },
  coins: (x, y, z, ang, s) => {
    toss(Math.round(9 * s), C.coin, x, y, z, Math.PI / 2 + cos(ang) * -0.3, 0.9, 3, 7, 0.14, 0.2, 0.9, P.gold, P.amber, P.brown, 14, 0.8, 4, 14);
    toss(4, C.spark4, x, y, z, Math.PI / 2, 2, 1, 3, 0.12 * s, 0.24 * s, 0.4, P.white, P.gold, P.brown, 0, 3, 6);
    star(FRONT, C.spark4, x, y, z, 0.4, 0.9 * s, 0.9 * s, 0.1, P.white, P.gold, P.brown, 0.7, 0.2);
  },
  hearts: (x, y, z, _a, s) => {
    toss(Math.round(7 * s), C.heart, x, y, z, Math.PI / 2, 0.9, 1.5, 3.5, 0.18 * s, 0.34 * s, 0.9, P.pink, P.red, P.crimson, -0.5, 2, 1.5);
    ring(MID, x, y, z, 0, 0.3 * s, 0.3 * s, 1.5 * s, 1.5 * s, 0.22, P.white, P.pink, P.crimson, 0.55);
    toss(4, C.spark4, x, y, z, Math.PI / 2, 2.5, 1, 3, 0.1 * s, 0.2 * s, 0.4, P.white, P.pink, P.crimson, 0, 3, 6);
  },
  money_up: (x, y, z, _a, s) => money(x, y, z, s, 1),
  money_down: (x, y, z, _a, s) => money(x, y, z, s, -1),
  scream: (x, y, z, ang, s) => {
    for (let i = 0; i < 5; i++) {
      const q = sp.at(C.arc, x + cos(ang) * 0.2, y + sin(ang) * 0.2, z); q.rot = ang; q.vx = cos(ang) * 9 * s; q.vy = sin(ang) * 9 * s; q.drag = 2.2; q.w0 = 0.25 * s; q.h0 = 0.4 * s; q.w1 = (0.7 + i * 0.12) * s; q.h1 = (1.5 + i * 0.5) * s; q.pop = 9;
      q.life = 0.42; q.delay = i * 3 * F; q.a = P.white; q.b = i % 2 ? P.pink : P.yellow; q.o = P.purple; q.ow = 0.7; q.core = 0.5; q.gain = 2.2; q.eAt = 0.35; q.noise = 0.5; sp.put(FRONT);
    }
    for (let i = 0; i < 7; i++) { const a = ang + (i / 6 - 0.5) * 1.5, q = sp.at(C.line, x + cos(a) * 0.35, y + sin(a) * 0.35, z); q.rot = a + Math.PI; q.vx = cos(a) * 3; q.vy = sin(a) * 3; q.drag = 5; q.w0 = 0.25 * s; q.w1 = 0.7 * s; q.h0 = q.h1 = 0.1 * s; q.life = 0.22; q.delay = (i % 3) * 2 * F; q.a = P.white; q.b = P.yellow; q.o = P.purple; q.ow = 0.6; q.eAt = 0.4; sp.put(FRONT); }
    toss(3, C.excl, x, y + 0.3, z, Math.PI / 2 + cos(ang) * -0.5, 0.5, 2, 4, 0.22 * s, 0.34 * s, 0.5, P.yellow, P.red, P.purple, 4, 2, 2);
  },
  confetti: (x, y, z, _a, s) => {
    const cols = [P.red, P.gold, P.green, P.cyan, P.magenta, P.white];
    for (let i = 0; i < Math.round(34 * s); i++) { const a = Math.PI / 2 + rs() * 1.1, v = rr(3, 9), q = sp.at(i % 5 === 0 ? C.wave : C.rect, x, y, z + rs() * 0.4); q.vx = cos(a) * v; q.vy = sin(a) * v; q.drag = 2.6; q.grav = 3.2; q.rot = R() * TAU; q.spin = rs() * 6; q.flip = rr(8, 16); q.sway = 0.12;
      q.w0 = q.w1 = rr(0.09, 0.15); q.h0 = q.h1 = rr(0.05, 0.08); q.life = rr(1.0, 1.7); q.a = cols[i % 6]; q.b = cols[i % 6]; q.o = P.navy; q.ow = 0.5; q.eAt = 0.9; q.noise = 0.1; sp.put(FRONT); }
    star(FRONT, C.pow, x, y, z, R() * TAU, 1.0 * s, 1.0 * s, 0.1, P.white, P.gold, P.brown, 0.7, 0.2);
  },
  flash_photo: (x, y, z, _a, s) => {
    scr.flash(P.white, 0.92, 0.12);
    star(FRONT, C.glint, x, y, z, 0, 4.5 * s, 0.4 * s, 0.2, P.white, P.frost, P.steel, 0.6, 0.05);
    star(FRONT, C.glint, x, y, z, Math.PI / 2, 3.0 * s, 0.3 * s, 0.2, P.white, P.frost, P.steel, 0.6, 0.05);
    star(FRONT, C.spark4, x, y, z, Math.PI / 4, 1.4 * s, 1.4 * s, 0.16, P.white, P.frost, P.steel, 0.6, 0.05);
    ring(MID, x, y, z, 0, 0.3 * s, 0.3 * s, 1.4 * s, 1.4 * s, 0.16, P.white, P.frost, P.steel, 0.6);
  },
  greenwash: (x, y, z, ang, s) => {
    paint(BACK, C.splatA, x, y, z - 0.03, R() * TAU, 2.9 * s, 2.7 * s, 0.5, P.forest, P.black, P.black);
    paint(MID, C.comet, x, y, z, ang, 3.0 * s, 1.9 * s, 0.5, P.green, P.forest, P.black, -0.225, 0, 0.55);
    paint(MID, C.spray, x, y, z, ang + 0.4, 2.4 * s, 1.5 * s, 0.45, P.lime, P.green, P.forest, -0.4, F);
    paint(MID, C.spray, x, y, z, ang - 0.5, 2.0 * s, 1.3 * s, 0.45, P.green, P.forest, P.black, -0.4, 2 * F);
    star(FRONT, C.splatB, x, y, z, R() * TAU, 1.2 * s, 1.2 * s, 0.1, P.white, P.lime, P.forest, 0.7, 0.2);
    drops(20, x, y, z, ang, 1.3, 3, 9, 0.09 * s, 0.8, P.lime, P.green, P.forest);
    for (let i = 0; i < 6; i++) { const q = sp.at(C.drop, x + rs() * 0.8 * s, y + rs() * 0.5 * s, z + 0.1); q.grav = 6; q.w0 = q.w1 = 0.11 * s; q.h0 = 0.12 * s; q.h1 = 0.3 * s; q.pop = 5; q.life = rr(0.5, 0.8); q.delay = 0.1 + R() * 0.2; q.a = P.green; q.b = P.forest; q.o = P.black; q.eAt = 0.8; sp.put(MID); }
    floorSplat(x + cos(ang) * 0.6, z, 2.2 * s, 2.2, P.green, P.forest, P.black);
    toss(4, C.dollar, x, y, z, Math.PI / 2, 1, 2, 4, 0.2 * s, 0.3 * s, 0.8, P.lime, P.green, P.forest, 2, 2, 2);
  },
  teleport: (x, y, z, _a, s) => {
    const cy = y + 0.9;
    for (let i = 0; i < 6; i++) { const q = sp.at(C.block, x + rs() * 0.3 * s, cy, z); q.w0 = rr(0.3, 0.9) * s; q.w1 = 0.04 * s; q.h0 = 1.0 * s; q.h1 = rr(2.2, 3.4) * s; q.pop = 18; q.life = rr(0.14, 0.24); q.delay = i * F; q.a = i % 2 ? P.cyan : P.white; q.b = P.magenta; q.o = P.navy; q.ow = 0.4; q.eAt = 0.5; q.noise = 0.3; sp.put(i % 2 ? MID : FRONT); }
    ring(BACK, x, 0.03, z, 0, 2.0 * s, 2.0 * s, 0.3 * s, 0.3 * s, 0.22, P.white, P.cyan, P.navy, 0.4, 0, 1);
    toss(8, C.pixels, x, cy, z, Math.PI / 2, 2.5, 2, 6, 0.12 * s, 0.26 * s, 0.3, P.cyan, P.magenta, P.navy, 0, 4, 0);
    streaks(8, x, cy, z, Math.PI / 2, 0.2, 8, 16, 0.6 * s, 0.05 * s, 0.2, P.white, P.cyan, P.navy);
  },
  glue: (x, y, z, ang, s) => {
    paint(MID, C.splatA, x, y, z, R() * TAU, 1.5 * s, 1.5 * s, 0.6, P.white, P.glue, P.brown, 0, 0, 0.55);
    paint(MID, C.comet, x, y, z, ang, 1.6 * s, 0.9 * s, 0.5, P.glue, P.gold, P.brown, -0.225);
    for (let i = 0; i < 7; i++) { const q = sp.at(C.drop, x + rs() * 0.5 * s, y + rs() * 0.3 * s, z + 0.1); q.grav = 2.5; q.w0 = q.w1 = 0.1 * s; q.h0 = 0.12 * s; q.h1 = rr(0.4, 0.8) * s; q.pivot = 0; q.pop = 4; q.life = rr(0.6, 0.95); q.delay = R() * 0.15; q.a = P.white; q.b = P.glue; q.o = P.brown; q.ow = 0.6; q.eAt = 0.8; q.noise = 0.2; sp.put(MID); }
    drops(8, x, y, z, ang, 1.4, 2, 5, 0.07 * s, 0.6, P.white, P.glue, P.brown, 10);
    floorSplat(x, z, 1.5 * s, 2.5, P.glue, P.gold, P.brown);
  },
};

function money(x: number, y: number, z: number, s: number, up: number): void {
  const m = up > 0 ? P.green : P.red, d = up > 0 ? P.forest : P.crimson;
  const q = sp.at(C.chart, x, y + 0.3 * up, z); q.w0 = 0.7 * s; q.h0 = up * 0.5 * s; q.w1 = 1.7 * s; q.h1 = up * 1.7 * s; q.pop = 22; q.vy = up * 1.6; q.drag = 2; q.life = 0.7; q.a = up > 0 ? P.lime : P.red; q.b = m; q.o = d; q.ow = 0.7; q.core = 0.75; q.gain = 2; q.flash = 0.034; q.eAt = 0.65; q.noise = 0.5; sp.put(FRONT);
  paint(BACK, C.chart, x + 0.05, y + 0.3 * up - 0.06, z - 0.02, 0, 1.85 * s, up * 1.85 * s, 0.6, d, P.black, P.black);
  toss(5, up > 0 ? C.dollar : C.percent, x, y, z, up * Math.PI / 2, 0.8, 2, 4.5, 0.2 * s, 0.32 * s, 0.7, up > 0 ? P.lime : P.pink, m, d, up * -1, 2, 2);
  toss(6, C.tri, x, y, z, up * Math.PI / 2, 0.9, 2, 5, 0.08 * s, 0.14 * s, 0.5, P.white, m, d, 0, 2, 0);
  if (up > 0) toss(4, C.coin, x, y, z, Math.PI / 2, 0.9, 3, 6, 0.12, 0.18, 0.8, P.gold, P.amber, P.brown, 13, 0.8, 4, 14);
  else drops(6, x, y, z, -Math.PI / 2, 0.8, 1, 4, 0.06 * s, 0.5, P.red, P.crimson, P.black);
}

export function spawn(kind: VfxKind, x: number, y: number, z: number, ang: number, s: number, c: Col | null, dir: number): void {
  const r = RECIPES[kind]; if (r) r(x, y, z, ang, s, c, dir);
}
export const KINDS = Object.keys(RECIPES) as VfxKind[];
