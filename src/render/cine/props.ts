// Props and small helpers for the finishing films. Script coordinates: x = 0 between the fighters, + = towards the victim.
import * as THREE from 'three';
import { canvasTex, mat, type MatOpts } from '../../assets/mat.ts';
import { fitText } from '../../assets/parts/kit.ts';
import type { PartialPose } from '../pose.ts';
import type { CineKit } from './director.ts';

type G = THREE.BufferGeometry;
export const PI = Math.PI;
export const ball = (r: number, w = 20, h = 14): G => new THREE.SphereGeometry(r, w, h);
/** r0 = top, r1 = bottom */
export const tin = (r0: number, r1: number, h: number, n = 20): G => new THREE.CylinderGeometry(r0, r1, h, n);
export const cone = (r: number, h: number, n = 16): G => new THREE.ConeGeometry(r, h, n);
export const box = (w: number, h: number, d: number): G => new THREE.BoxGeometry(w, h, d);
export const turn = (pts: [number, number][], n = 36): G => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
export const cut = (pts: [number, number][], depth: number, bevel = 0.01): G => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, -depth / 2); };
export const star = (n: number, R: number, r: number): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const a = PI / 2 + (i * PI) / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
export const pipe = (pts: [number, number, number][], r: number, seg = 40, sides = 8, closed = false): G => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, sides, closed);

export function mesh(k: CineKit, g: G, m: MatOpts | THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(g, m instanceof THREE.Material ? m : mat(k.ctx, m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o;
}
/** colour without light, above 1 it glows */
export const light = (color: THREE.ColorRepresentation, power = 1, o: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), fog: false, ...o });
export const group = (...list: THREE.Object3D[]): THREE.Group => { const g = new THREE.Group(); g.add(...list); return g; };

export interface SignOpts { bg?: string; fg?: string; border?: string; px?: number; style?: string; font?: string; lit?: boolean; alpha?: boolean; draw?: (g: CanvasRenderingContext2D, w: number, h: number) => void }
/** board with text, readable on both sides of the arena, looks into the camera */
export function sign(k: CineKit, w: number, h: number, lines: string[], o: SignOpts = {}): THREE.Group {
  const W = o.px ?? 512, H = Math.round((W * h) / w);
  const map = canvasTex(W, H, (g) => {
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, W, H); }
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = W * 0.02; g.strokeRect(W * 0.025, W * 0.025, W * 0.95, H - W * 0.05); }
    o.draw?.(g, W, H);
    if (lines.length) fitText(g, lines, W * 0.07, H * 0.14, W * 0.86, H * 0.72, o.fg ?? '#111', o.style ?? 'bold', o.font);
  });
  const m = o.lit ? mat(k.ctx, { map, rough: 0.7, transparent: o.alpha }) : light(0xffffff, 1, { map, transparent: o.alpha ?? false, depthWrite: !o.alpha });
  const p = mesh(k, new THREE.PlaneGeometry(w, h), m); p.castShadow = false; p.scale.x = k.dir; return group(p);
}
/** title card of a silent film, far above the arena; point the camera at CARD */
export const CARD = { x: 0, y: 40, z: 0, dist: 3, yaw: 0, pitch: 0, roll: 0 } as const;
export function card(k: CineKit, lines: string[]): THREE.Group {
  const c = sign(k, 3.5, 1.97, [], { px: 1024, draw: (g, w, h) => {
    g.fillStyle = '#07070b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9d2bf'; g.lineWidth = 5; g.strokeRect(96, 70, w - 192, h - 140); g.lineWidth = 2; g.strokeRect(110, 84, w - 220, h - 168);
    for (const [x, y] of [[96, 70], [w - 96, 70], [96, h - 70], [w - 96, h - 70]]) { g.save(); g.translate(x, y); g.fillStyle = '#07070b'; g.fillRect(-26, -26, 52, 52); for (let i = 0; i < 6; i++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26); g.moveTo(-8, 18); g.lineTo(0, 11); g.lineTo(8, 18); g.stroke(); } g.restore(); }
    g.fillStyle = '#f2ecd9'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 76px Georgia, "DejaVu Serif", "Liberation Serif", serif'; lines.forEach((t, i) => g.fillText(t, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 96));
  } });
  return k.add(c, 0, 40, 0);
}
export const backOut = (u: number): number => { const w = u - 1; return 1 + 2.7 * w ** 3 + 1.7 * w * w; };
export const smooth = (u: number): number => u * u * (3 - 2 * u);
export const mix = (a: number, b: number, u: number): number => a + (b - a) * u;
/** plops into the picture at frame f */
export function pop(k: CineKit, o: THREE.Object3D, f: number, len = 9, s = 1): void { const u = k.span(f, f + len); o.visible = u > 0; if (u > 0) o.scale.setScalar(Math.max(0.001, backOut(u) * s)); }

/** squashed as flat as a pancake, arms and all */
export const FLAT: PartialPose = { lean: 0, twist: -70, crouch: 0, bsq: 0.8, msq: 0.8, hsq: 0.34, by: -0.33, my: -0.445, hy: -0.27, hx: 0.03, hturn: 44, hnod: -8, htilt: 0, flip: 0, spin: 0, lx: -0.62, ly: 0.16, lz: -0.3, lp: 180, rx: 0.62, ry: 0.16, rz: 0.36, rp: 0 };

/** many small things that fly and bounce */
export class Bits {
  readonly mesh: THREE.InstancedMesh; readonly p: THREE.Vector3[] = []; readonly v: THREE.Vector3[] = []; readonly e: THREE.Euler[] = []; readonly s: number[] = []; private w: THREE.Vector3[] = []; private free: boolean[] = [];
  private half: number; readonly n: number; floor = 0;
  constructor(k: CineKit, g: G, m: MatOpts | THREE.Material, n: number, half = 0.5) {
    this.n = n; this.half = half; this.mesh = new THREE.InstancedMesh(g, m instanceof THREE.Material ? m : mat(k.ctx, m), n); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    for (let i = 0; i < n; i++) { this.p.push(new THREE.Vector3()); this.v.push(new THREE.Vector3()); this.w.push(new THREE.Vector3()); this.e.push(new THREE.Euler(R(i) * 6, R(i + 50) * 6, R(i + 99) * 6)); this.s.push(0); this.free.push(false); }
    k.add(this.mesh); this.write();
  }
  put(i: number, x: number, y: number, z: number, s: number): void { this.p[i].set(x, y, z); this.s[i] = s; this.free[i] = false; }
  fling(i: number, x: number, y: number, z: number, spin = 9): void { this.v[i].set(x, y, z); this.w[i].set(R(i + 7) - 0.5, R(i + 17) - 0.5, R(i + 27) - 0.5).multiplyScalar(spin * 2); this.free[i] = true; }
  step(dt: number): void {
    for (let i = 0; i < this.n; i++) if (this.free[i] && this.s[i] > 0) {
      const p = this.p[i], v = this.v[i], w = this.w[i], lo = this.floor + this.s[i] * this.half; v.y -= 11 * dt; p.addScaledVector(v, dt); this.e[i].x += w.x * dt; this.e[i].y += w.y * dt; this.e[i].z += w.z * dt;
      if (p.y < lo) { p.y = lo; v.y *= -0.34; v.x *= 0.55; v.z *= 0.55; w.multiplyScalar(0.5); if (Math.abs(v.y) < 0.4) v.y = 0; }
    }
    this.write();
  }
  write(): void { for (let i = 0; i < this.n; i++) { D.position.copy(this.p[i]); D.rotation.copy(this.e[i]); D.scale.setScalar(Math.max(1e-4, this.s[i])); D.updateMatrix(); this.mesh.setMatrixAt(i, D.matrix); } this.mesh.instanceMatrix.needsUpdate = true; }
}
const D = new THREE.Object3D();
/** fixed random numbers 0..1 */
export const R = (i: number): number => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
