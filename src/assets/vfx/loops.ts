// Effects that stay attached to something and run until stopped. Each frame a loop writes a few "dyn" sprites
// (positions follow the fighter exactly) and emits ordinary stateless particles at a fixed rate.
import type { LoopFx, LoopKind } from '../contracts.ts';
import type { Beam } from './beam.ts';
import type { Chunks } from './chunks.ts';
import { BACK, DYN, FRONT, MID, type SpriteBatch } from './sprites.ts';
import { PALETTE as P, R, rr, rs } from './util.ts';

const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin;
/** feet of the flames of an aura, relative to the chest of a standing snowman: x, y, size */
const LICK: readonly (readonly [number, number, number])[] = [[-0.4, -0.62, 0.5], [0.4, -0.62, 0.5], [-0.36, -0.36, 0.56], [0.36, -0.36, 0.56], [-0.31, -0.06, 0.58], [0.31, -0.06, 0.58],
  [-0.26, 0.16, 0.6], [0.26, 0.16, 0.6], [-0.2, 0.42, 0.62], [0.2, 0.42, 0.62], [-0.1, 0.6, 0.72], [0.1, 0.6, 0.72], [0, 0.66, 0.8]];

export class Loop implements LoopFx {
  kind: LoopKind;
  x = 0; y = 0; dir = 1; power = 1; len = 6;
  on = false; age = 0; acc = 0; acc2 = 0;
  beam: Beam | null = null;
  private host: Loops;
  constructor(host: Loops, kind: LoopKind) { this.host = host; this.kind = kind; }
  set(x: number, y: number, dir: number, strength: number, length?: number): void {
    this.x = x; this.y = y; this.dir = dir < 0 ? -1 : 1; this.power = strength; if (length !== undefined) this.len = length;
    if (!this.on) { this.on = true; this.age = 0; this.acc = 0; this.acc2 = 0; this.host.active.push(this); }
  }
  stop(): void {
    if (!this.on) return;
    this.on = false;
    const a = this.host.active, i = a.indexOf(this); if (i >= 0) { a[i] = a[a.length - 1]; a.pop(); }
    if (this.beam) { this.beam.mesh.visible = false; this.beam.used = false; this.beam = null; }
  }
}

export class Loops {
  readonly active: Loop[] = [];
  private sp: SpriteBatch;
  private ch: Chunks;
  private beams: Beam[];
  constructor(sp: SpriteBatch, ch: Chunks, beams: Beam[]) { this.sp = sp; this.ch = ch; this.beams = beams; }
  create(kind: LoopKind): Loop { return new Loop(this, kind); }
  clear(): void { while (this.active.length) this.active[this.active.length - 1].stop(); }

  update(dt: number): void {
    for (let i = 0; i < this.active.length; i++) { const l = this.active[i]; l.age += dt; this.run(l, dt); }
  }

  /** how many particles to emit this frame for a rate per second */
  private n(l: Loop, rate: number, dt: number): number { l.acc += rate * dt; const n = Math.floor(l.acc); l.acc -= n; return n; }
  private n2(l: Loop, rate: number, dt: number): number { l.acc2 += rate * dt; const n = Math.floor(l.acc2); l.acc2 -= n; return n; }

  private run(l: Loop, dt: number): void {
    const sp = this.sp, C = sp.cell, x = l.x, y = l.y, d = l.dir, pw = l.power, t = l.age, fr = Math.floor(t * 60);
    switch (l.kind) {
      case 'laser': {
        if (!l.beam) { const b = this.beams.find((q) => !q.used); if (b) { b.used = true; l.beam = b; } }
        const len = Math.max(l.len, 0.05), ex = x + d * len;
        l.beam?.set(x, y, 0.32, d, pw, len, t);
        // muzzle flare and impact star flicker every frame
        let q = sp.at(C.spark4, x, y, 0.36); q.rot = fr * 1.3; q.w0 = q.w1 = (0.55 + (fr % 2) * 0.25) * pw; q.h0 = q.h1 = q.w0; q.life = 1; q.a = P.red; q.o = P.crimson; q.ow = 0.6; q.core = 0.25; q.gain = 3; q.e1 = 0; sp.put(DYN);
        q = sp.at(C.burst, ex, y, 0.36); q.rot = fr * 2.1; q.w0 = q.w1 = (0.7 + (fr % 3) * 0.2) * pw; q.h0 = q.h1 = q.w0; q.life = 1; q.a = P.red; q.o = P.crimson; q.ow = 0.7; q.core = 0.2; q.gain = 3; q.e1 = 0; sp.put(DYN);
        for (let i = this.n(l, 50, dt); i > 0; i--) {
          const a = (d > 0 ? Math.PI : 0) + rs() * 1.2, v = rr(4, 10); q = sp.at(C.streak, ex, y, 0.36); q.vx = cos(a) * v; q.vy = sin(a) * v + 1; q.drag = 5; q.grav = 10; q.mode = 3; q.pivot = 0.3;
          q.w0 = q.w1 = rr(0.25, 0.45); q.h0 = q.h1 = 0.06; q.life = rr(0.15, 0.3); q.a = P.yellow; q.b = P.red; q.o = P.red; q.ow = 0.35; q.core = 0.2; q.eAt = 0.5; sp.put(FRONT);
        }
        for (let i = this.n2(l, 9, dt); i > 0; i--) { q = sp.at(C.puff1, ex, y, 0.3); q.vy = rr(1, 2); q.vx = -d * rr(0, 1.5); q.drag = 3; q.w0 = q.h0 = 0.15; q.w1 = q.h1 = rr(0.3, 0.5); q.pop = 10; q.rot = R() * TAU; q.life = 0.5; q.a = P.grey; q.b = P.smoke; q.o = P.black; q.ow = 0.3; q.eAt = 0.1; q.noise = 1; sp.put(BACK); }
        break;
      }
      case 'flame': {
        let q = sp.at(C.spark4, x, y, 0.3); q.rot = fr * 0.9; q.w0 = q.w1 = (0.35 + (fr % 2) * 0.12) * pw; q.h0 = q.h1 = q.w0; q.life = 1; q.a = P.amber; q.o = P.crimson; q.core = 0.2; q.gain = 3; q.e1 = 0; sp.put(DYN);
        for (let i = this.n(l, 75, dt); i > 0; i--) {
          const a = (d > 0 ? 0 : Math.PI) + rs() * 0.3, v = rr(5.5, 8.5) * pw; q = sp.at(R() < 0.5 ? C.flameA : C.flameB, x, y, 0.3 + rs() * 0.12);
          q.vx = cos(a) * v; q.vy = sin(a) * v; q.drag = 3.2; q.grav = -3; q.mode = 2; q.pivot = -0.2;
          const k = rr(0.55, 1.0) * pw; q.w0 = 0.22; q.h0 = 0.12 * (R() < 0.5 ? 1 : -1); q.w1 = k * 1.3; q.h1 = k * 0.95 * Math.sign(q.h0); q.pop = 6; q.life = rr(0.26, 0.4);
          q.a = P.amber; q.b = P.red; q.o = P.crimson; q.ow = 0.5; q.core = 0.42; q.gain = 2.8; q.flash = 0.02; q.eAt = 0.3; q.noise = 0.9; sp.put(MID);
        }
        for (let i = this.n2(l, 14, dt); i > 0; i--) { q = sp.at(C.puff2, x + d * rr(1.2, 2.0) * pw, y + rr(0.1, 0.5), 0.2); q.vx = d * 2; q.vy = rr(1, 2.5); q.drag = 2; q.w0 = q.h0 = 0.2; q.w1 = q.h1 = rr(0.4, 0.7); q.pop = 8; q.rot = R() * TAU; q.life = 0.55; q.delay = 0.15; q.a = P.smoke; q.b = P.black; q.o = P.black; q.ow = 0.3; q.eAt = 0.1; q.noise = 1; sp.put(BACK); }
        break;
      }
      case 'rage_aura': case 'ex_aura': {
        const ex = l.kind === 'ex_aura', grow = Math.min(1, t * 7);
        // tongues that stick to the outline of the three balls; they stand behind him, so his shape stays readable
        for (let i = 0; i < LICK.length; i++) {
          const k = LICK[i], w = 0.62 + 0.26 * sin(t * (ex ? 31 : 15) + i * 1.7) + 0.18 * sin(t * (ex ? 47 : 26) + i * 4.1);
          const q = sp.at(ex ? C.tear : (Math.floor(t * 11) + i) % 3 ? C.flameA : C.flameB, x + k[0], y + k[1], -0.22);
          q.rot = Math.PI / 2 - k[0] * (ex ? 0.5 : 0.9) + sin(t * 8 + i * 2.1) * (ex ? 0.06 : 0.2); q.pivot = -0.36; q.life = 1; q.e1 = 0;
          q.w0 = q.w1 = k[2] * w * grow * pw * (ex ? 1.35 : 1.15); q.h0 = q.h1 = k[2] * (ex ? 0.3 : 0.62) * (0.85 + 0.15 * w) * grow * pw * (i % 2 ? 1 : -1);
          q.a = ex ? P.yellow : P.amber; q.b = q.a; q.o = ex ? P.amber : P.crimson; q.ow = ex ? 0.35 : 0.5; q.core = ex ? 0.22 : 0.42; q.gain = ex ? 2.8 : 2.4; sp.put(DYN);
        }
        for (let i = this.n(l, (ex ? 50 : 34) * pw, dt); i > 0; i--) {
          // most licks start at the outline of the body and rise behind it, a few small ones in front
          const front = R() < 0.22, side = R() < 0.5 ? -1 : 1, h = rr(-0.95, 0.75);
          const q = sp.at(ex ? C.tear : R() < 0.6 ? C.flameA : C.tear, x + side * rr(0.3, 0.62) * (h > 0.3 ? 0.75 : 1), y + h, front ? 0.5 : -0.2);
          q.vy = ex ? rr(4, 8) : rr(1.8, 3.8); q.vx = side * rr(0, 0.6); q.drag = 2; q.mode = 2; q.pivot = -0.2;
          const k = front ? 0.55 : 1;
          q.w0 = 0.14; q.w1 = (ex ? rr(0.45, 0.8) : rr(0.4, 0.65)) * k; q.h0 = q.h1 = (ex ? 0.13 : rr(0.16, 0.26)) * k; q.pop = 12; q.life = ex ? rr(0.16, 0.26) : rr(0.3, 0.5);
          q.a = ex ? P.yellow : P.amber; q.b = ex ? P.amber : R() < 0.4 ? P.magenta : P.red; q.o = ex ? P.brown : P.crimson; q.ow = ex ? 0.3 : 0.5; q.core = ex ? 0.25 : 0.4; q.gain = 2.6; q.eAt = 0.35; q.noise = 0.7; sp.put(front ? FRONT : BACK);
        }
        if (ex) for (let i = this.n2(l, 14, dt); i > 0; i--) { const q = sp.at(C.spark4, x + rs() * 0.6, y + rr(-0.8, 0.8), 0.5); q.w0 = q.h0 = 0.1; q.w1 = q.h1 = rr(0.2, 0.36); q.pop = 30; q.spin = 6; q.life = 0.16; q.a = P.white; q.b = P.yellow; q.o = P.brown; q.core = 0.3; q.eAt = 0.5; sp.put(FRONT); }
        break;
      }
      case 'parry_shield': {
        const pulse = 1 + 0.05 * sin(t * 30), pop = 1 + 0.5 * Math.exp(-t * 26);
        let q = sp.at(C.hexring, x, y, 0.45); q.w0 = q.w1 = 0.72 * pulse * pop; q.h0 = q.h1 = 1.35 * pulse * pop; q.life = 1; q.a = P.cyan; q.o = P.navy; q.ow = 0.7; q.core = 0.5; q.gain = 2.4; q.e1 = 0; sp.put(DYN);
        q = sp.at(C.honey, x - d * 0.04, y, 0.42); q.w0 = q.w1 = 0.6 * pop; q.h0 = q.h1 = 1.1 * pop; q.life = 1; q.a = P.ice; q.o = P.deep; q.ow = 0.3; q.alpha = 0.45 + 0.2 * (fr % 2); q.add = 0.6; q.e1 = 0; sp.put(DYN);
        for (let i = this.n(l, 7, dt); i > 0; i--) { q = sp.at(C.flake, x + rs() * 0.3, y + rs() * 0.6, 0.5); q.vx = d * rr(0.5, 1.5); q.vy = rr(0.5, 1.5); q.spin = rs() * 5; q.w0 = q.h0 = 0.06; q.w1 = q.h1 = rr(0.1, 0.16); q.pop = 20; q.life = 0.35; q.a = P.white; q.b = P.cyan; q.o = P.deep; q.eAt = 0.6; sp.put(FRONT); }
        break;
      }
      case 'rocket_trail': {
        for (let i = this.n(l, 50 * pw, dt); i > 0; i--) {
          const a = (d > 0 ? Math.PI : 0) + rs() * 0.25, v = rr(3, 6), q = sp.at(R() < 0.5 ? C.flameA : C.flameB, x, y, 0.1 + rs() * 0.1); q.vx = cos(a) * v; q.vy = sin(a) * v; q.drag = 4; q.mode = 2; q.pivot = -0.2;
          q.w0 = 0.2; q.w1 = rr(0.4, 0.7); q.h0 = q.h1 = rr(0.18, 0.3); q.pop = 14; q.life = rr(0.14, 0.24); q.a = P.yellow; q.b = P.red; q.o = P.crimson; q.core = 0.3; q.gain = 2.8; q.eAt = 0.3; q.noise = 0.8; sp.put(MID);
        }
        for (let i = this.n2(l, 22 * pw, dt); i > 0; i--) { const q = sp.at(R() < 0.5 ? C.puff1 : C.puff2, x - d * 0.3, y + rs() * 0.1, rs() * 0.1); q.vx = -d * rr(1, 2.5); q.vy = rr(0.2, 1); q.drag = 2.5; q.rot = R() * TAU; q.spin = rs(); q.w0 = q.h0 = 0.15; q.w1 = q.h1 = rr(0.35, 0.6); q.pop = 8; q.life = rr(0.4, 0.7); q.a = P.steel; q.b = P.grey; q.o = P.smoke; q.ow = 0.3; q.eAt = 0.1; q.noise = 1; sp.put(BACK); }
        break;
      }
      case 'sparks': {
        const q0 = sp.at(C.spark4, x, y, 0.4); q0.rot = fr * 1.7; q0.w0 = q0.w1 = 0.4 + (fr % 2) * 0.2; q0.h0 = q0.h1 = q0.w0; q0.life = 1; q0.a = P.yellow; q0.o = P.brown; q0.core = 0.2; q0.gain = 3; q0.e1 = 0; sp.put(DYN);
        // also runs during hit-stop (dt = 0): a grinding saw must keep spraying
        for (let i = this.n(l, 110 * pw, dt > 0 ? dt : 1 / 60); i > 0; i--) {
          const a = (d > 0 ? 0.9 : Math.PI - 0.9) + rs() * 0.7, v = rr(6, 14), q = sp.at(C.streak, x, y, 0.4); q.vx = cos(a) * v; q.vy = sin(a) * v; q.drag = 4; q.grav = 16; q.mode = 3; q.pivot = 0.3;
          q.w0 = q.w1 = rr(0.3, 0.55); q.h0 = q.h1 = 0.06; q.life = rr(0.2, 0.4); q.a = P.yellow; q.b = P.orange; q.o = P.orange; q.ow = 0.35; q.core = 0.2; q.gain = 3; q.eAt = 0.5; sp.put(FRONT);
        }
        if (dt > 0 && fr % 3 === 0) this.ch.burst(1, x, y, 0.3, d * 0.6, 0.8, 0.6, 2, 5, 0.02, 0.04);
        break;
      }
      case 'heat': {
        for (let i = this.n(l, 9 * pw, dt); i > 0; i--) { const q = sp.at(C.wave, x + rs() * 0.5, y + rr(-0.6, 0.6), 0.45); q.rot = Math.PI / 2; q.vy = rr(0.8, 1.6); q.sway = 0.05; q.w0 = 0.25; q.w1 = rr(0.4, 0.6); q.h0 = q.h1 = 0.2; q.pop = 6; q.life = rr(0.6, 0.9); q.a = P.amber; q.b = P.red; q.o = P.crimson; q.ow = 0.35; q.alpha = 0.75; q.fade = 0.5; q.eAt = 0.5; q.noise = 0.6; sp.put(MID); }
        for (let i = this.n2(l, 5 * pw, dt); i > 0; i--) { const q = sp.at(C.drop, x + rs() * 0.4, y + rr(-0.5, 0.4), 0.45); q.grav = 8; q.w0 = q.w1 = 0.06; q.h0 = 0.07; q.h1 = 0.13; q.pop = 6; q.life = 0.6; q.a = P.frost; q.b = P.cyan; q.o = P.deep; q.eAt = 0.8; sp.put(MID); }
        break;
      }
      case 'dizzy': {
        // stars and carrots tumble around the head; the far half of the orbit is hidden by the head (depth test)
        for (let i = 0; i < 5; i++) {
          const a = t * 5.2 + i / 5 * TAU, carrot = i % 2 === 1, q = sp.at(carrot ? C.carrot : C.star5, x + cos(a) * 0.36, y + sin(a * 2 + i) * 0.035 + sin(a) * 0.05, sin(a) * 0.36);
          const k = (carrot ? 0.3 : 0.2) * (1 + 0.25 * sin(a)); q.rot = t * (carrot ? 9 : -6) + i; q.w0 = q.w1 = k; q.h0 = q.h1 = k; q.life = 1;
          q.a = carrot ? P.carrot : P.yellow; q.o = carrot ? P.brown : P.brown; q.ow = 0.7; q.core = carrot ? 2 : 0.5; q.gain = 2; q.e1 = 0; sp.put(DYN);
        }
        break;
      }
      case 'burnout_steam': {
        for (let i = this.n(l, 13 * pw, dt); i > 0; i--) { const q = sp.at(R() < 0.5 ? C.puff1 : C.puff2, x + rs() * 0.25, y, 0.1 + rs() * 0.2); q.vy = rr(1.2, 2.2); q.vx = rs() * 0.4; q.drag = 1.2; q.sway = 0.06; q.rot = rs(); q.spin = rs(); q.w0 = q.h0 = 0.16; q.w1 = q.h1 = rr(0.34, 0.55); q.pop = 6; q.life = rr(0.6, 0.9); q.a = P.steel; q.b = P.grey; q.o = P.smoke; q.ow = 0.35; q.eAt = 0.15; q.noise = 1; sp.put(MID); }
        for (let i = this.n2(l, 3, dt); i > 0; i--) { const q = sp.at(C.drop, x + rs() * 0.35, y - rr(0.2, 0.9), 0.45); q.grav = 8; q.w0 = q.w1 = 0.06; q.h0 = 0.07; q.h1 = 0.13; q.pop = 6; q.life = 0.6; q.a = P.frost; q.b = P.cyan; q.o = P.deep; q.eAt = 0.8; sp.put(MID); }
        break;
      }
      case 'impact_aura': {
        // paint swirls that tighten while the blow charges
        for (let i = 0; i < 3; i++) {
          const a = -d * t * 13 + i / 3 * TAU, r = 0.75 - 0.25 * pw, q = sp.at(C.comet, x + cos(a) * r, y + sin(a) * r * 0.9, i === 0 ? 0.5 : -0.3);
          q.rot = a + d * (Math.PI / 2 + 0.25) + Math.PI; q.w0 = q.w1 = (0.8 + 0.5 * pw); q.h0 = q.h1 = (0.34 + 0.2 * pw) * -d; q.life = 1; q.a = i === 1 ? P.magenta : P.orange; q.o = P.black; q.ow = 0.7; q.core = 0.6; q.gain = 2; q.e0 = 0.12; q.e1 = 0.12; q.eAt = 0; q.noise = 0.6; sp.put(DYN);
        }
        for (let i = this.n(l, 30 + 40 * pw, dt); i > 0; i--) {
          const a = R() * TAU, r = rr(0.8, 1.4), q = sp.at(C.tear, x + cos(a) * r, y + sin(a) * r, R() < 0.5 ? 0.5 : -0.3); q.vx = -cos(a) * r * 7; q.vy = -sin(a) * r * 7; q.drag = 7; q.mode = 2;
          q.w0 = q.w1 = rr(0.25, 0.42); q.h0 = q.h1 = 0.12; q.life = 0.24; q.a = R() < 0.5 ? P.magenta : P.amber; q.b = P.red; q.o = P.black; q.ow = 0.6; q.core = 0.5; q.eAt = 0.6; sp.put(FRONT);
        }
        break;
      }
    }
  }
}
