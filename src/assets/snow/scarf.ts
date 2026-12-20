// Scarf: two chunky wraps around the neck (rigid, part of the mid segment) and two tails that are simulated as
// verlet chains in world space, so they trail behind dashes, whip on hits and settle when he stands still.
import * as THREE from 'three';
import { blob, merge, paint, smoothNormals, tint, tr, type G } from './geo.ts';

const SEG = 6, RING = 8, FRINGE = 6;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _t = new THREE.Vector3(), _w = new THREE.Vector3(), _nn = new THREE.Vector3();
const _inv = new THREE.Matrix4(), _c = new THREE.Vector3();

function stripes(base: THREE.Color): [THREE.Color, THREE.Color, THREE.Color] {
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  return [base.clone(), new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.05), hsl.l * 0.42), new THREE.Color().setHSL(hsl.h, hsl.s * 0.35, Math.min(0.93, hsl.l + 0.38))];
}

/** One wrap around the neck: a fat, slightly sagging ring with knitted ribs. */
function wrapGeo(y0: number, R0: number, w: number, h: number, tiltA: number, cols: [THREE.Color, THREE.Color, THREE.Color], phase: number): G {
  const na = 64, nb = 9, pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let i = 0; i <= na; i++) {
    const a = (i / na) * Math.PI * 2;
    const R = R0 + 0.009 * Math.sin(2 * a + phase), y = y0 + 0.016 * Math.sin(a + tiltA) + 0.005 * Math.sin(3 * a + phase);
    const rib = i % 2 ? 1.05 : 0.97;
    const band = Math.floor(((a / (Math.PI * 2)) * 12 + phase) % 12);
    const c = band % 4 === 3 ? cols[2] : band % 2 === 0 ? cols[0] : cols[1];
    for (let j = 0; j < nb; j++) {
      const b = (j / nb) * Math.PI * 2;
      const rr = R + Math.cos(b) * w * rib, yy = y + Math.sin(b) * h * rib;
      pos.push(Math.cos(a) * rr, yy, Math.sin(a) * rr);
      const shade = i % 2 ? 1 : 0.78;
      col.push(c.r * shade, c.g * shade, c.b * shade);
    }
    if (i < na) for (let j = 0; j < nb; j++) {
      const p = i * nb + j, q = i * nb + ((j + 1) % nb);
      idx.push(p, q, p + nb, q, q + nb, p + nb);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  paint(g, 0xffffff, { rough: 0.95 });
  (g.attributes.color.array as Float32Array).set(col);
  // weld the normals at the seam
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let j = 0; j < nb; j++) { const p = j, q = na * nb + j; _a.fromBufferAttribute(n, p).add(_b.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, _a.x, _a.y, _a.z); n.setXYZ(q, _a.x, _a.y, _a.z); }
  return g;
}

interface Tail { len: number; width: number; anchor: THREE.Vector3; out: THREE.Vector3; p: Float32Array; q: Float32Array; v0: number }

export class Scarf {
  /** rigid wraps + knot, in the local space of the mid ball */
  readonly wrap: THREE.Mesh;
  /** tails, a child of the body root; its vertices are rewritten every frame */
  readonly tails: THREE.Mesh;
  private readonly chain: Tail[] = [];
  private readonly pos: Float32Array; private readonly nor: Float32Array; private readonly idx: ArrayLike<number>;
  private readonly local = new Float32Array((SEG + 1) * 3);
  private readonly prevW = new THREE.Vector3(0, 0, 1);
  private started = false;
  private readonly midR: number;
  private readonly anchorSpace: THREE.Object3D;
  private readonly root: THREE.Object3D;

  /**
   * @param anchorSpace the object whose local space the wraps live in (the mass-scaled inner group of the mid segment)
   * @param root the body root: the tails are drawn in its space
   */
  constructor(anchorSpace: THREE.Object3D, root: THREE.Object3D, mat: THREE.Material, tailMat: THREE.Material, accent: THREE.Color, midR: number, neckY: number, neckR: number, knotAz = 112) {
    this.midR = midR; this.anchorSpace = anchorSpace; this.root = root;
    const cols = stripes(accent);
    const ka = knotAz * Math.PI / 180, kx = Math.cos(ka), kz = Math.sin(ka);
    const knot = tint(paint(tr(blob(0.062, 2, 0.12, 3), kx * (neckR + 0.05), neckY - 0.012, kz * (neckR + 0.05), 0, -knotAz, 0, 0.85, 1.05, 1.1), cols[0], { rough: 0.95 }), (_x, y, _z, c) => { c.multiplyScalar(0.8 + 0.2 * Math.sin(y * 300)); });
    const g = merge([
      wrapGeo(neckY - 0.012, neckR, 0.058, 0.05, 1.0, cols, 0),
      wrapGeo(neckY + 0.026, neckR - 0.022, 0.05, 0.04, 3.6, cols, 5),
      knot,
    ]);
    this.wrap = new THREE.Mesh(g, mat);
    this.wrap.castShadow = true; this.wrap.receiveShadow = true;

    const mk = (len: number, width: number, da: number, dy: number, lift: number): Tail => {
      const a = ka + da;
      return {
        len, width, v0: 0, p: new Float32Array((SEG + 1) * 3), q: new Float32Array((SEG + 1) * 3),
        anchor: new THREE.Vector3(Math.cos(a) * (neckR + 0.085), neckY + dy, Math.sin(a) * (neckR + 0.085)),
        out: new THREE.Vector3(Math.cos(a), lift, Math.sin(a)).normalize(),
      };
    };
    this.chain.push(mk(0.46, 0.058, 0.1, -0.03, -0.5), mk(0.3, 0.052, -0.22, -0.045, -1.1));

    // ribbon geometry: SEG+1 rings of RING vertices, an end cap and a fringe per tail
    const per = (SEG + 1) * RING + 1 + FRINGE * 3;
    const n = per * this.chain.length;
    const idx: number[] = [], col = new Float32Array(n * 3), pbr = new Float32Array(n * 3);
    this.chain.forEach((t, k) => {
      const v0 = (t.v0 = k * per);
      for (let i = 0; i <= SEG; i++) {
        const band = (i + k) % 3;
        const c = band === 2 ? cols[2] : band === 0 ? cols[0] : cols[1];
        for (let j = 0; j < RING; j++) {
          const v = v0 + i * RING + j;
          const sh = j % 2 ? 1 : 0.8;
          col[v * 3] = c.r * sh; col[v * 3 + 1] = c.g * sh; col[v * 3 + 2] = c.b * sh;
          if (i < SEG) { const p = v, q = v0 + i * RING + ((j + 1) % RING); idx.push(p, p + RING, q, q, p + RING, q + RING); }
        }
      }
      const cap = v0 + (SEG + 1) * RING;
      col.set([cols[1].r, cols[1].g, cols[1].b], cap * 3);
      for (let j = 0; j < RING; j++) idx.push(cap, v0 + SEG * RING + j, v0 + SEG * RING + ((j + 1) % RING));
      for (let f = 0; f < FRINGE; f++) {
        const v = cap + 1 + f * 3;
        for (let j = 0; j < 3; j++) col.set([cols[2].r, cols[2].g, cols[2].b], (v + j) * 3);
        idx.push(v, v + 1, v + 2);
      }
    });
    for (let i = 0; i < n; i++) pbr[i * 3] = 0.95;
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3);
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    tg.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 3));
    tg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    tg.setIndex(idx);
    this.idx = tg.index!.array;
    this.tails = new THREE.Mesh(tg, tailMat);
    this.tails.frustumCulled = false;
    this.tails.castShadow = true;
  }

  /** dt in seconds. Reads the world matrices of the anchor space and the root (updates them first). */
  update(dt: number, time: number): void {
    const A = this.anchorSpace, root = this.root;
    root.updateWorldMatrix(true, false);
    A.updateWorldMatrix(true, false);
    const mw = A.matrixWorld;
    const scale = Math.hypot(root.matrixWorld.elements[4], root.matrixWorld.elements[5], root.matrixWorld.elements[6]) || 1;
    _c.setFromMatrixPosition(mw); // centre of the mid ball in world space
    const step = Math.min(Math.max(dt, 0), 1 / 30), sub = dt > 1e-5 ? 2 : 0;
    const bodyR = this.midR * Math.hypot(mw.elements[0], mw.elements[1], mw.elements[2]) + 0.025 * scale;
    for (const t of this.chain) {
      const p = t.p, q = t.q, seg = (t.len / SEG) * scale;
      _a.copy(t.anchor).applyMatrix4(mw);
      _b.copy(t.out).transformDirection(mw);
      if (!(_a.x + _a.y + _a.z + _b.x + _b.z === _a.x + _a.y + _a.z + _b.x + _b.z)) return; // broken pose this frame: keep the last good shape
      const jump = Math.hypot(p[0] - _a.x, p[1] - _a.y, p[2] - _a.z) + (p[SEG * 3] + p[SEG * 3 + 1] + p[SEG * 3 + 2]) * 0;
      if (!this.started || jump > 1.6 * scale || !(jump === jump)) {
        // (re)start hanging down
        for (let i = 0; i <= SEG; i++) {
          const k = i * seg, o = i * 3;
          p[o] = _a.x + _b.x * k * 0.45; p[o + 1] = _a.y - k * 0.9; p[o + 2] = _a.z + _b.z * k * 0.45;
          q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2];
        }
      }
      for (let s = 0; s < sub; s++) {
        const h = step / sub, g = 9.5 * scale * h * h, damp = 0.965;
        for (let i = 1; i <= SEG; i++) {
          const o = i * 3;
          const vx = (p[o] - q[o]) * damp, vy = (p[o + 1] - q[o + 1]) * damp, vz = (p[o + 2] - q[o + 2]) * damp;
          q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2];
          // a breath of wind, so it never hangs dead still
          const wind = Math.sin(time * 1.9 + i * 0.8 + t.len * 9) * 0.55 * scale * h * h * i;
          p[o] += vx - wind; p[o + 1] += vy - g; p[o + 2] += vz + wind * 0.4;
        }
        p[0] = _a.x; p[1] = _a.y; p[2] = _a.z;
        // the first link wants to stick out of the knot
        p[3] += (_a.x + _b.x * seg - p[3]) * 0.35; p[4] += (_a.y + _b.y * seg - p[4]) * 0.35; p[5] += (_a.z + _b.z * seg - p[5]) * 0.35;
        for (let it = 0; it < 3; it++) {
          for (let i = 1; i <= SEG; i++) {
            const o = i * 3, m = o - 3;
            let dx = p[o] - p[m], dy = p[o + 1] - p[m + 1], dz = p[o + 2] - p[m + 2];
            const d = Math.hypot(dx, dy, dz) || 1e-6, k = (d - seg) / d;
            if (i === 1) { p[o] -= dx * k; p[o + 1] -= dy * k; p[o + 2] -= dz * k; }
            else { dx *= k * 0.5; dy *= k * 0.5; dz *= k * 0.5; p[m] += dx; p[m + 1] += dy; p[m + 2] += dz; p[o] -= dx; p[o + 1] -= dy; p[o + 2] -= dz; }
            // keep it outside the chest
            const cx = p[o] - _c.x, cy = p[o + 1] - _c.y, cz = p[o + 2] - _c.z, cd = Math.hypot(cx, cy, cz);
            if (cd < bodyR && cd > 1e-5) { const push = bodyR / cd; p[o] = _c.x + cx * push; p[o + 1] = _c.y + cy * push; p[o + 2] = _c.z + cz * push; }
          }
          p[0] = _a.x; p[1] = _a.y; p[2] = _a.z;
        }
      }
    }
    this.started = true;
    this.write();
  }

  private write(): void {
    const P = this.pos, L = this.local;
    _inv.copy(this.root.matrixWorld).invert();
    const e = _inv.elements;
    _c.applyMatrix4(_inv); // mid centre in root space
    for (const t of this.chain) {
      for (let i = 0; i <= SEG; i++) {
        const x = t.p[i * 3], y = t.p[i * 3 + 1], z = t.p[i * 3 + 2];
        L[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; L[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; L[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      this.prevW.set(0, 0, 1);
      for (let i = 0; i <= SEG; i++) {
        const o = i * 3, a = Math.max(i - 1, 0) * 3, b = Math.min(i + 1, SEG) * 3;
        _t.set(L[b] - L[a], L[b + 1] - L[a + 1], L[b + 2] - L[a + 2]).normalize();
        _a.set(L[o] - _c.x, L[o + 1] - _c.y, L[o + 2] - _c.z);
        _w.crossVectors(_t, _a);
        if (_w.lengthSq() < 1e-6) _w.copy(this.prevW); else { _w.normalize(); if (i > 0 && _w.dot(this.prevW) < 0) _w.negate(); }
        this.prevW.copy(_w);
        _nn.crossVectors(_w, _t).normalize();
        const taper = i === 0 ? 0.6 : 1 + 0.12 * Math.sin(i * 1.3), hw = t.width * taper, th = 0.012;
        for (let j = 0; j < RING; j++) {
          const ang = (j / RING) * Math.PI * 2, cx = Math.cos(ang) * hw, cy = Math.sin(ang) * th;
          const v = (t.v0 + i * RING + j) * 3;
          P[v] = L[o] + _w.x * cx + _nn.x * cy; P[v + 1] = L[o + 1] + _w.y * cx + _nn.y * cy; P[v + 2] = L[o + 2] + _w.z * cx + _nn.z * cy;
        }
      }
      // end cap and fringe along the last tangent
      const end = SEG * 3, cap = (t.v0 + (SEG + 1) * RING) * 3;
      P[cap] = L[end] + _t.x * 0.004; P[cap + 1] = L[end + 1] + _t.y * 0.004; P[cap + 2] = L[end + 2] + _t.z * 0.004;
      for (let f = 0; f < FRINGE; f++) {
        const v = cap + 3 + f * 9, u0 = -1 + (2 * f) / FRINGE, u1 = u0 + 1.5 / FRINGE, um = (u0 + u1) / 2, len = 0.034 + 0.012 * ((f * 7) % 3);
        P[v] = L[end] + _w.x * u0 * t.width; P[v + 1] = L[end + 1] + _w.y * u0 * t.width; P[v + 2] = L[end + 2] + _w.z * u0 * t.width;
        P[v + 3] = L[end] + _w.x * u1 * t.width; P[v + 4] = L[end + 1] + _w.y * u1 * t.width; P[v + 5] = L[end + 2] + _w.z * u1 * t.width;
        P[v + 6] = L[end] + _w.x * um * t.width * 1.1 + _t.x * len; P[v + 7] = L[end + 1] + _w.y * um * t.width * 1.1 + _t.y * len - 0.006; P[v + 8] = L[end + 2] + _w.z * um * t.width * 1.1 + _t.z * len;
      }
    }
    smoothNormals(P, this.idx, this.nor);
    this.tails.geometry.attributes.position.needsUpdate = true;
    this.tails.geometry.attributes.normal.needsUpdate = true;
  }

  dispose(): void { this.wrap.geometry.dispose(); this.tails.geometry.dispose(); }
}
