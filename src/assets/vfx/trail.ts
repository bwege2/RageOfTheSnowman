// Weapon trail: a ribbon between hilt and tip. Samples are interpolated with a spline (direction and length
// separately, so that very fast swings stay round), the look is a flat-colour paint stroke with a ragged tail.
import * as THREE from 'three';
import type { TrailFx } from '../contracts.ts';

const MAX = 20, SUB = 5, QUADS = (MAX - 1) * SUB;

const VERT = /* glsl */ `
attribute vec3 aT; varying vec3 vT;
void main() { vT = aT; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */ `
varying vec3 vT;
uniform float uTime; uniform vec3 uA, uB, uC, uD;
// x ragged, y stripes, z teeth, w zigzag
uniform vec4 uK; uniform float uFlow, uQ, uAlpha;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
float tri(float x) { return abs(fract(x) - 0.5) * 2.0; }
float aa(float th, float x) { float w = fwidth(x) * 0.8 + 1e-5; return smoothstep(th - w, th + w, x); }
void main() {
  float u = vT.x, v = vT.y;
  // tongues: bands across the ribbon end at different lengths, like a dry brush stroke
  float band = vnoise(vec2(v * 6.0 + 3.0, vT.z * 0.5 - uTime * uFlow));
  band = mix(band, floor(band * 4.0 + 0.5) / 4.0, uQ);
  float n = band - 0.5 + (vnoise(vec2(v * 19.0, vT.z * 1.6 - uTime * uFlow * 2.0)) - 0.5) * 0.35;
  float t = u + n * uK.x * 0.6 * (0.25 + u);
  float vis = 1.0 - aa(0.9, t);
  // inner edge gets eaten away towards the tail, the tip edge can have teeth
  vis *= aa(u * 0.3, v);
  vis *= 1.0 - aa(1.0 - uK.z * 0.2 * tri(vT.z * 9.0 - uTime * 14.0), v);
  if (vis < 0.01) discard;
  vec3 main = uB;
  main = mix(main, vec3(1.0), uK.y * step(0.5, fract(vT.z * 3.2 - v * 1.1)));
  main = mix(main, uD, aa(0.34, t) * step(0.001, dot(uD, uD)));
  vec3 col = mix(main, uC, aa(0.6, t));
  // hot core: young and close to the tip edge
  float core = (1.0 - aa(0.24, t)) * aa(0.6 + u * 1.4, v);
  col = mix(col, uA, core);
  float zig = uK.w * (1.0 - aa(0.07, abs(v - 0.5 - 0.3 * (tri(vT.z * 5.0 + uTime * 23.0) - 0.5))));
  col = mix(col, uC, zig * (1.0 - core));
  // dark rim on both edges so that it reads on bright backgrounds
  float rim = max(aa(0.94, v), 1.0 - aa(u * 0.3 + 0.06, v));
  col = mix(col, uC, rim * (1.0 - core) * 0.85);
  vis *= mix(uAlpha, 1.0, core);
  gl_FragColor = vec4(col * vis, vis);
}`;

type Style = Parameters<TrailFx['setStyle']>[0];
// core, main, dark, second band, [ragged, stripes, teeth, zigzag], flow, life, reach
const STYLES: Record<Style, [number[], number[], number[], number[], number[], number, number, number]> = {
  plain: [[1.6, 1.7, 1.9], [0.4, 0.62, 1.0], [0.05, 0.08, 0.34], [0, 0, 0], [1.0, 0, 0, 0], 0, 0.11, 1.0],
  ice: [[2.3, 2.8, 3.0], [0.1, 0.72, 1.0], [0.02, 0.05, 0.32], [0.05, 0.3, 0.95], [1.1, 0, 0, 0], 0, 0.16, 1.04],
  fire: [[3.2, 2.5, 1.0], [1.5, 0.42, 0.03], [0.28, 0.01, 0.02], [1.2, 0.1, 0.03], [1.5, 0, 0, 0], 3.5, 0.19, 1.06],
  candy: [[2.6, 2.4, 2.4], [0.95, 0.04, 0.1], [0.22, 0.0, 0.06], [0, 0, 0], [0.6, 1, 0, 0], 0, 0.16, 1.02],
  saw: [[3.2, 2.4, 0.9], [0.55, 0.6, 0.72], [0.035, 0.035, 0.06], [1.3, 0.4, 0.03], [1.0, 0, 1.6, 0], 2.0, 0.14, 1.05],
  ex: [[3.2, 3.0, 1.4], [1.5, 1.15, 0.03], [0.16, 0.02, 0.3], [1.3, 0.5, 0.02], [0.7, 0, 0.5, 1], 0, 0.17, 1.08],
  rage: [[3.4, 3.0, 2.6], [1.7, 0.3, 0.02], [0.16, 0.0, 0.04], [1.25, 0.04, 0.42], [1.2, 0, 0, 0], 2.5, 0.22, 1.18],
};

class Trail implements TrailFx {
  readonly object: THREE.Mesh;
  // newest sample first: hilt xyz, tip xyz, age, stroke id
  private s = new Float32Array(MAX * 8);
  private n = 0;
  private stroke = 0;
  private wasOn = false;
  private pos = new Float32Array(QUADS * 4 * 3);
  private uv = new Float32Array(QUADS * 4 * 3);
  private geo = new THREE.BufferGeometry();
  private u = { uTime: { value: 0 }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3() },
    uK: { value: new THREE.Vector4() }, uFlow: { value: 0 }, uQ: { value: 0 }, uAlpha: { value: 1 } };
  private life = 0.14;
  private reach = 1;
  private inner = 0.42;
  private style: Style | '' = '';
  private c = new Float32Array(7);
  private warm = 2;

  constructor() {
    const idx = new Uint16Array(QUADS * 6);
    for (let q = 0; q < QUADS; q++) idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 2, q * 4 + 1, q * 4 + 3], q * 6);
    this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aT', new THREE.BufferAttribute(this.uv, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setDrawRange(0, 0);
    this.object = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, transparent: true, depthWrite: false,
      premultipliedAlpha: true, side: THREE.DoubleSide, toneMapped: false }));
    this.object.frustumCulled = false; this.object.renderOrder = 8;
    this.setStyle('plain');
  }

  setStyle(style: Style): void {
    if (style === this.style) return;
    this.style = style;
    const [a, b, c, d, k, flow, life, reach] = STYLES[style] ?? STYLES.plain;
    this.u.uA.value.fromArray(a); this.u.uB.value.fromArray(b); this.u.uC.value.fromArray(c); this.u.uD.value.fromArray(d); this.u.uK.value.fromArray(k);
    this.u.uFlow.value = flow; this.u.uQ.value = style === 'ice' ? 1 : 0; this.u.uAlpha.value = style === 'plain' ? 0.5 : 0.92; this.inner = style === 'plain' ? 0.58 : style === 'rage' ? 0.3 : 0.42; this.life = life; this.reach = reach;
  }

  push(hilt: THREE.Vector3, tip: THREE.Vector3, on: boolean, dt: number): void {
    const s = this.s;
    this.u.uTime.value = (this.u.uTime.value + dt) % 1000;
    for (let i = 0; i < this.n; i++) s[i * 8 + 6] += dt;
    // drop samples that are too old (one beyond the end is kept for the spline)
    while (this.n > 1 && s[(this.n - 2) * 8 + 6] >= this.life) this.n--;
    if (this.n === 1 && s[6] >= this.life) this.n = 0;
    if (on) {
      if (!this.wasOn) this.stroke = (this.stroke + 1) % 1000;
      const fresh = this.n === 0 || s[7] !== this.stroke || (dt > 0 && s[6] > 0);
      if (fresh) { s.copyWithin(8, 0, (MAX - 1) * 8); if (this.n < MAX) this.n++; }
      s[0] = hilt.x; s[1] = hilt.y; s[2] = hilt.z; s[3] = tip.x; s[4] = tip.y; s[5] = tip.z; s[6] = 0; s[7] = this.stroke;
    }
    this.wasOn = on;
    this.build();
  }

  /** point on the spline between samples i (newer) and i + 1 (older) */
  private col(i0: number, i1: number, i2: number, i3: number, t: number): void {
    const s = this.s, c = this.c, t2 = t * t, t3 = t2 * t;
    const w0 = -0.5 * t3 + t2 - 0.5 * t, w1 = 1.5 * t3 - 2.5 * t2 + 1, w2 = -1.5 * t3 + 2 * t2 + 0.5 * t, w3 = 0.5 * t3 - 0.5 * t2;
    let dx = 0, dy = 0, dz = 0;
    for (let k = 0; k < 3; k++) c[k] = w0 * s[i0 * 8 + k] + w1 * s[i1 * 8 + k] + w2 * s[i2 * 8 + k] + w3 * s[i3 * 8 + k];
    dx = w0 * (s[i0 * 8 + 3] - s[i0 * 8]) + w1 * (s[i1 * 8 + 3] - s[i1 * 8]) + w2 * (s[i2 * 8 + 3] - s[i2 * 8]) + w3 * (s[i3 * 8 + 3] - s[i3 * 8]);
    dy = w0 * (s[i0 * 8 + 4] - s[i0 * 8 + 1]) + w1 * (s[i1 * 8 + 4] - s[i1 * 8 + 1]) + w2 * (s[i2 * 8 + 4] - s[i2 * 8 + 1]) + w3 * (s[i3 * 8 + 4] - s[i3 * 8 + 1]);
    dz = w0 * (s[i0 * 8 + 5] - s[i0 * 8 + 2]) + w1 * (s[i1 * 8 + 5] - s[i1 * 8 + 2]) + w2 * (s[i2 * 8 + 5] - s[i2 * 8 + 2]) + w3 * (s[i3 * 8 + 5] - s[i3 * 8 + 2]);
    const l1 = Math.hypot(s[i1 * 8 + 3] - s[i1 * 8], s[i1 * 8 + 4] - s[i1 * 8 + 1], s[i1 * 8 + 5] - s[i1 * 8 + 2]);
    const l2 = Math.hypot(s[i2 * 8 + 3] - s[i2 * 8], s[i2 * 8 + 4] - s[i2 * 8 + 1], s[i2 * 8 + 5] - s[i2 * 8 + 2]);
    const l = (l1 + (l2 - l1) * t) / (Math.hypot(dx, dy, dz) || 1);
    c[3] = dx * l; c[4] = dy * l; c[5] = dz * l;
    c[6] = s[i1 * 8 + 6] + (s[i2 * 8 + 6] - s[i1 * 8 + 6]) * t;
  }

  private L = new Float32Array(8);
  /** one cross-section of the ribbon: inner point, tip point, age 0..1 */
  private column(i0: number, i1: number, i2: number, i3: number, t: number): void {
    this.col(i0, i1, i2, i3, t);
    const c = this.c, L = this.L, u = Math.min(c[6] / this.life, 1);
    // the ribbon covers the outer part of the weapon and narrows towards the tip at its tail
    const inner = this.inner + (0.92 - this.inner) * Math.pow(u, 1.4);
    L[0] = c[0] + c[3] * inner; L[1] = c[1] + c[4] * inner; L[2] = c[2] + c[5] * inner;
    L[3] = c[0] + c[3] * this.reach; L[4] = c[1] + c[4] * this.reach; L[5] = c[2] + c[5] * this.reach; L[6] = u;
  }

  private build(): void {
    const s = this.s, P = this.pos, U = this.uv, L = this.L, n = this.n;
    let q = 0, arc = 0;
    for (let i = 0; i < n - 1 && q < QUADS; i++) {
      if (s[i * 8 + 7] !== s[(i + 1) * 8 + 7]) continue;
      const i0 = i > 0 && s[(i - 1) * 8 + 7] === s[i * 8 + 7] ? i - 1 : i, i3 = i + 2 < n && s[(i + 2) * 8 + 7] === s[i * 8 + 7] ? i + 2 : i + 1;
      this.column(i0, i, i + 1, i3, 0);
      for (let k = 1; k <= SUB && q < QUADS; k++, q++) {
        let o = q * 12;
        for (let e = 0; e < 2; e++) {
          if (e === 1) { const px = L[3], py = L[4], pz = L[5]; this.column(i0, i, i + 1, i3, k / SUB); arc += Math.hypot(L[3] - px, L[4] - py, L[5] - pz); }
          P[o] = L[0]; P[o + 1] = L[1]; P[o + 2] = L[2]; P[o + 3] = L[3]; P[o + 4] = L[4]; P[o + 5] = L[5];
          U[o] = L[6]; U[o + 1] = 0; U[o + 2] = arc; U[o + 3] = L[6]; U[o + 4] = 1; U[o + 5] = arc;
          o += 6;
        }
      }
    }
    this.geo.setDrawRange(0, q * 6);
    if (q > 0) { (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true; (this.geo.attributes.aT as THREE.BufferAttribute).needsUpdate = true; }
    if (this.warm > 0) this.warm--; else this.object.visible = q > 0;
  }

  clear(): void { this.n = 0; this.geo.setDrawRange(0, 0); this.wasOn = false; if (this.warm <= 0) this.object.visible = false; }
  dispose(): void { this.geo.dispose(); (this.object.material as THREE.Material).dispose(); }
}

export function createTrail(): TrailFx { return new Trail(); }
