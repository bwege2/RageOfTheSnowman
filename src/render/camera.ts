// Fight camera: keeps both fighters in the picture, shakes on impact, moves in for the big moments.
import * as THREE from 'three';

const D = Math.PI / 180;
interface Shot { x: number; y: number; z: number; dist: number; yaw: number; pitch: number; roll: number; fov: number }
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class FightCamera {
  readonly cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 400);
  private s: Shot = { x: 0, y: 1.15, z: 0, dist: 6, yaw: 0, pitch: 2, roll: 0, fov: 32 };
  private trauma = 0; private dirX = 0; private dirY = 0; private kick = 0; private punch = 0; private roll = 0;
  private focus: Partial<Shot> | null = null; private focusW = 0; private focusSpeed = 8;
  private fixed: Shot | null = null;
  /** accessibility: 0..1 */
  shakeAmount = 1;
  wall = 7.5;
  /** height of the taller fighter including a hat */
  tall = 1.88;
  /** distance and height when both just stand there */
  rest = { dist: 4.75, y: 1.02 };
  private first = true;

  resize(aspect: number) { this.cam.aspect = aspect; this.cam.updateProjectionMatrix(); }
  /** strength 0..1, dir = direction of the blow */
  shake(v: number, dir = 0, up = 0) { this.trauma = Math.min(1, Math.max(this.trauma, v)); this.kick = v * 0.22; this.dirX = dir; this.dirY = up; }
  /** short zoom towards the fighters */
  zoom(v: number) { this.punch = Math.max(this.punch, v); }
  tilt(deg: number) { this.roll = deg; }
  look(f: Partial<Shot> | null, speed = 8) { this.focus = f ?? this.focus; this.focusSpeed = speed; this.want = f ? 1 : 0; }
  private want = 0;
  /** takes full control (cinematics, menus); null gives it back */
  hold(s: Partial<Shot> | null) { this.fixed = s ? { ...this.s, ...s } : null; }
  cut() { this.first = true; this.focusW = this.want; }
  get state(): Shot { return this.s; }

  update(ax: number, ay: number, bx: number, by: number, dt: number, time: number) {
    const c = this.cam, aspect = c.aspect;
    const t = this.s;
    if (this.fixed) Object.assign(t, this.fixed);
    else {
      const sep = Math.abs(ax - bx), th = Math.tan((32 * D) / 2) * Math.min(aspect, 2.1);
      const hi = Math.max(ay, by), low = Math.min(ay, by) - 0.32, top = hi + this.tall, tv = Math.tan((32 * D) / 2);
      // wide enough for both, and high enough for somebody who jumps (the floor may be cut a little)
      const dist = Math.min(8.2, Math.max(this.rest.dist, (sep / 2 + 1.35) / th, ((top - low) / (2 * tv)) * 0.86));
      const half = dist * th, lim = Math.max(0, this.wall + 1.15 - half);
      const gx = Math.max(-lim, Math.min(lim, (ax + bx) / 2));
      const goal: Shot = { x: gx, y: Math.max(this.rest.y + (dist - this.rest.dist) * 0.1, top + 0.12 - dist * tv), z: 0, dist, yaw: 0, pitch: 2.4, roll: 0, fov: 32 };
      const k = this.first ? 1 : 1 - Math.exp(-dt * 9), kd = this.first ? 1 : 1 - Math.exp(-dt * (goal.dist > t.dist ? 9 : 4));
      this.base.x = mix(this.base.x, goal.x, k); this.base.y = mix(this.base.y, goal.y, this.first ? 1 : 1 - Math.exp(-dt * (goal.y > this.base.y ? 15 : 8))); this.base.dist = mix(this.base.dist, goal.dist, kd);
      this.first = false;
      this.focusW += (this.want - this.focusW) * (1 - Math.exp(-dt * this.focusSpeed));
      if (this.focusW < 0.002 && !this.want) { this.focusW = 0; this.focus = null; }
      const f = this.focus, w = f ? this.focusW : 0;
      t.x = mix(this.base.x, f?.x ?? this.base.x, w); t.y = mix(this.base.y, f?.y ?? this.base.y, w); t.z = mix(0, f?.z ?? 0, w);
      t.dist = mix(this.base.dist, f?.dist ?? this.base.dist, w); t.yaw = mix(0, f?.yaw ?? 0, w); t.pitch = mix(goal.pitch, f?.pitch ?? goal.pitch, w);
      t.roll = mix(0, f?.roll ?? 0, w); t.fov = mix(32, f?.fov ?? 32, w);
    }
    // impact
    this.trauma = Math.max(0, this.trauma - dt * 2.3); this.kick *= Math.exp(-dt * 16); this.punch *= Math.exp(-dt * 9); this.roll *= Math.exp(-dt * 7);
    const a = this.trauma * this.trauma * this.shakeAmount, n = (p: number) => Math.sin(time * 61 + p) * 0.6 + Math.sin(time * 37.7 + p * 2.3) * 0.4;
    const sx = n(1) * a * 0.17 + this.dirX * this.kick * this.shakeAmount, sy = n(5) * a * 0.15 + this.dirY * this.kick * this.shakeAmount;
    const dist = t.dist * (1 - this.punch * 0.16), yaw = t.yaw * D, pitch = t.pitch * D;
    c.position.set(t.x + sx + Math.sin(yaw) * Math.cos(pitch) * dist, t.y + sy + Math.sin(pitch) * dist, t.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    c.up.set(0, 1, 0);
    look.set(t.x + sx * 0.55, t.y + sy * 0.55, t.z);
    c.lookAt(look);
    c.rotateZ((t.roll + this.roll + n(9) * a * 1.4) * D);
    if (Math.abs(c.fov - t.fov) > 0.01) { c.fov = t.fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
  }
  private base = { x: 0, y: 1.1, dist: 6 };
}
const look = new THREE.Vector3();
