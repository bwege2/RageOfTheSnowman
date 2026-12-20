// Real snow: instanced 3D lumps with gravity that bounce, settle on the floor (y = 0) and melt away.
import * as THREE from 'three';
import { rng } from '../mat.ts';
import { R, rr, rs, type Col } from './util.ts';

const N = 288, F = 14;
// per chunk: 0 px 1 py 2 pz 3 vx 4 vy 5 vz 6 size 7 state(0 dead 1 fly 2 rest) 8 timer 9 ax 10 ay 11 az 12 angle 13 spin
export class Chunks {
  readonly mesh: THREE.InstancedMesh;
  private d = new Float32Array(N * F);
  private sq = new Float32Array(N * 3);
  private cur = 0;
  private alive = 0;
  private col = new THREE.Color();

  constructor() {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position as THREE.BufferAttribute, r = rng(77), seen = new Map<string, number>();
    for (let i = 0; i < p.count; i++) {
      const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      let s = seen.get(k); if (s === undefined) { s = 0.72 + r() * 0.5; seen.set(k, s); }
      p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.85, p.getZ(i) * s);
    }
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true, emissive: 0x7f9fe0, emissiveIntensity: 0.22 });
    this.mesh = new THREE.InstancedMesh(g, m, N);
    this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < N; i++) this.mesh.setColorAt(i, this.col.setRGB(1, 1, 1));
    this.mesh.instanceMatrix.array.fill(0);
    this.mesh.count = 0;
  }

  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, tint: Col | null = null): void {
    const i = this.cur; this.cur = (i + 1) % N;
    const d = this.d, o = i * F;
    if (d[o + 7] === 0) this.alive++;
    d[o] = x; d[o + 1] = Math.max(y, size); d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = size; d[o + 7] = 1; d[o + 8] = 0;
    let ax = rs(), ay = rs(), az = rs(); const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
    d[o + 9] = ax; d[o + 10] = ay; d[o + 11] = az; d[o + 12] = R() * 6.28; d[o + 13] = rr(6, 22) * (R() < 0.5 ? -1 : 1);
    this.sq[i * 3] = rr(0.7, 1.3); this.sq[i * 3 + 1] = rr(0.6, 1.1); this.sq[i * 3 + 2] = rr(0.7, 1.3);
    const c = this.mesh.instanceColor!.array as Float32Array;
    if (tint) { c[i * 3] = tint[0]; c[i * 3 + 1] = tint[1]; c[i * 3 + 2] = tint[2]; } else { const k = rr(0.86, 1); c[i * 3] = k * 0.95; c[i * 3 + 1] = k * 0.98; c[i * 3 + 2] = 1; }
    this.mesh.instanceColor!.needsUpdate = true;
    if (i + 1 > this.mesh.count) this.mesh.count = i + 1;
  }

  /** n lumps thrown from a point: direction (dx, dy), half-angle of the cone, speed range, size range */
  burst(n: number, x: number, y: number, z: number, dx: number, dy: number, cone: number, v0: number, v1: number, s0: number, s1: number, tint: Col | null = null): void {
    const a0 = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) {
      const a = a0 + rs() * cone, v = rr(v0, v1);
      this.add(x + rs() * 0.08, y + rs() * 0.08, z + rs() * 0.1, Math.cos(a) * v, Math.sin(a) * v + 1.2, rs() * 1.3, rr(s0, s1), tint);
    }
  }

  update(dt: number): void {
    if (this.alive === 0) { if (this.mesh.count !== 0) { this.mesh.count = 0; this.cur = 0; } return; }
    if (dt <= 0) return;
    const d = this.d, m = this.mesh.instanceMatrix.array as Float32Array, n = this.mesh.count;
    for (let i = 0; i < n; i++) {
      const o = i * F, st = d[o + 7];
      if (st === 0) continue;
      const size = d[o + 6];
      let k = 1, flat = 1;
      if (st === 1) {
        d[o + 4] -= 19 * dt;
        d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
        d[o + 12] += d[o + 13] * dt;
        const floor = size * 0.55;
        if (d[o + 1] < floor) {
          d[o + 1] = floor;
          if (d[o + 4] > -2.2) { d[o + 7] = 2; d[o + 8] = 0; d[o + 3] = 0; }
          else { d[o + 4] *= -0.34; d[o + 3] *= 0.55; d[o + 5] *= 0.5; d[o + 13] *= 0.5; }
        }
        d[o + 8] += dt; if (d[o + 8] > 4) d[o + 7] = 2;
      } else {
        // rest for a moment, then sink and melt
        const t = (d[o + 8] += dt), rest = 0.7 + (i % 7) * 0.12;
        if (t > rest) { const q = (t - rest) / 0.55; k = Math.max(1 - q * q, 0); flat = Math.max(1 - q * 1.3, 0.05); if (q >= 1) { d[o + 7] = 0; this.alive--; k = 0; } }
      }
      // rotation matrix from axis and angle, with per-axis scale
      const ax = d[o + 9], ay = d[o + 10], az = d[o + 11], c = Math.cos(d[o + 12]), s = Math.sin(d[o + 12]), t1 = 1 - c;
      const sx = size * this.sq[i * 3] * k, sy = size * this.sq[i * 3 + 1] * k, sz = size * this.sq[i * 3 + 2] * k, j = i * 16;
      m[j] = (t1 * ax * ax + c) * sx; m[j + 1] = (t1 * ax * ay + s * az) * sx * flat; m[j + 2] = (t1 * ax * az - s * ay) * sx;
      m[j + 4] = (t1 * ax * ay - s * az) * sy; m[j + 5] = (t1 * ay * ay + c) * sy * flat; m[j + 6] = (t1 * ay * az + s * ax) * sy;
      m[j + 8] = (t1 * ax * az + s * ay) * sz; m[j + 9] = (t1 * ay * az - s * ax) * sz * flat; m[j + 10] = (t1 * az * az + c) * sz;
      m[j + 12] = d[o]; m[j + 13] = d[o + 1] - (1 - flat) * size * 0.5; m[j + 14] = d[o + 2]; m[j + 15] = 1;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear(): void { this.d.fill(0); this.alive = 0; this.cur = 0; this.mesh.count = 0; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
