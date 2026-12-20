// Second toolbox of the stages: noise, snow, trees, crowds, light chains, smoke, contact shadows, sky, camera flashes and the
// reactions that all stages have in common (Life).
import * as THREE from 'three';
import { Batch, M, crowdU, cyl, extrude, lathe, post, rbox, sph, tube, type AddOpts, type BakeLight, type CrowdU, type ShakeU } from './common-b.ts';
import type { StageEvent } from '../contracts.ts';

export type P3 = [number, number, number];
export const rng = (seed: number) => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const pick = <T>(r: () => number, a: readonly T[]): T => a[Math.floor(r() * a.length) % a.length];
export const mixHex = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// ------------------------------------------------------------------------------------------------ noise
let NOISE: Uint8Array | null = null;
/** Tiling noise, 256 x 256: r = soft clouds, g = horizontal streaks, b = billows, a = fine grain. Every call is a new texture (dispose it). */
export function noiseTex(): THREE.DataTexture {
  const n = 256;
  if (!NOISE) {
    const r = rng(11), out = [0, 1, 2, 3].map(() => new Float32Array(n * n));
    const layer = (dst: Float32Array, fx: number, fy: number, amp: number, billow = false) => {
      const g = new Float32Array(fx * fy); for (let i = 0; i < g.length; i++) g[i] = r();
      for (let y = 0; y < n; y++) {
        const v = (y / n) * fy, j = Math.floor(v), a = v - j, w = a * a * (3 - 2 * a), j0 = j * fx, j1 = ((j + 1) % fy) * fx;
        for (let x = 0; x < n; x++) {
          const u = (x / n) * fx, i = Math.floor(u), b = u - i, q = b * b * (3 - 2 * b), k = (i + 1) % fx;
          const s = (g[j0 + i] * (1 - q) + g[j0 + k] * q) * (1 - w) + (g[j1 + i] * (1 - q) + g[j1 + k] * q) * w;
          dst[y * n + x] += amp * (billow ? Math.abs(s * 2 - 1) : s);
        }
      }
    };
    for (const [f, a] of [[4, 1], [8, 0.55], [16, 0.32], [32, 0.2], [64, 0.12]]) layer(out[0], f, f, a);
    for (const [f, a] of [[2, 1], [4, 0.6], [8, 0.4], [16, 0.25]]) layer(out[1], f, f * 12 > 256 ? 256 : f * 12, a);
    for (const [f, a] of [[4, 1], [8, 0.5], [16, 0.28], [32, 0.15]]) layer(out[2], f, f, a, true);
    for (const [f, a] of [[64, 1], [128, 0.8]]) layer(out[3], f, f, a);
    NOISE = new Uint8Array(n * n * 4);
    out.forEach((o, c) => { let a = 1e9, b = -1e9; for (const v of o) { if (v < a) a = v; if (v > b) b = v; } for (let i = 0; i < o.length; i++) NOISE![i * 4 + c] = ((o[i] - a) / (b - a)) * 255; });
  }
  const t = new THREE.DataTexture(NOISE, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------------------------------------------ shapes
function grid(nx: number, nz: number, f: (u: number, v: number) => [number, number, number]): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(2, 2, nx, nz), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), -p.getY(i)); p.setXYZ(i, q[0], q[1], q[2]); }
  g.computeVertexNormals(); return g;
}
/** Puffy layer of snow on a surface of the size w x d (y = 0), hanging a little over the rim. */
export function pillow(w: number, d: number, h: number, r: () => number, over = 0.04, nx = Math.max(3, Math.min(14, Math.round(w / 0.16))), nz = Math.max(3, Math.min(10, Math.round(d / 0.16)))): THREE.BufferGeometry {
  const a = r() * 9, b = r() * 9;
  return grid(nx, nz, (u, v) => {
    const s = Math.sin((u * Math.PI) / 2), t = Math.sin((v * Math.PI) / 2), k = Math.pow(Math.max(0, (1 - s * s) * (1 - t * t)), 0.24);
    const x = s * (w / 2 + over), z = t * (d / 2 + over), n = Math.sin(x * 5.1 + a) * Math.cos(z * 6.3 + b) * 0.16 + Math.sin(x * 2.2 + b) * 0.14;
    return [x, h * (k * (1.2 + n) - 0.3), z];
  });
}
/** Heap with a soft top, radius r and height h, standing on y = 0. rough makes it lumpy. */
export function heap(r: number, h: number, rnd: () => number, rough = 0.14, seg = 16, rings = 6, pow = 1.4): THREE.BufferGeometry {
  const a = rnd() * 9, pos: number[] = [0, h, 0], idx: number[] = [], at = (i: number, j: number) => 1 + (i - 1) * seg + (j % seg);
  for (let i = 1; i <= rings; i++) for (let j = 0; j < seg; j++) {
    const t = i / rings, w = (j / seg) * Math.PI * 2, n = 1 + rough * (Math.sin(w * 3 + a) * 0.6 + Math.sin(w * 5 + a * 2.3 + i) * 0.5 + (rnd() - 0.5) * 0.5) * t;
    pos.push(Math.cos(w) * r * t * n, Math.max(0, h * Math.pow(1 - t * t, pow / 2 + 0.2) * (1 + rough * (rnd() - 0.5))), Math.sin(w) * r * t * n);
  }
  for (let j = 0; j < seg; j++) idx.push(0, at(1, j + 1), at(1, j));
  for (let i = 1; i < rings; i++) for (let j = 0; j < seg; j++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Lumpy ball: bushes, bags, rocks, peas. */
export function lump(r: number, rnd: () => number, rough = 0.12, w = 12, h = 8): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, w, h), p = g.attributes.position, a = rnd() * 9, b = rnd() * 9;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + rough * (Math.sin(x * 3.1 + a + y * 2) + Math.sin(z * 3.7 + b) * 0.8 + Math.sin(y * 4.3 + a * b) * 0.6); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
/** Star polygon for neon signs, badges and tree tops. */
export const starPts = (n: number, R: number, r: number, rot = Math.PI / 2): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const a = rot + (i * Math.PI) / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
/** One storey of a fir: zigzag skirt with drooping tips. */
function skirt(R: number, h: number, n: number, rnd: () => number): THREE.BufferGeometry {
  const pos: number[] = [], rim: P3[] = [], a0 = rnd() * 6;
  for (let i = 0; i < n * 2; i++) { const a = a0 + (i * Math.PI) / n, k = (i % 2 ? 0.8 : 1) * (0.94 + rnd() * 0.12); rim.push([Math.cos(a) * R * k, i % 2 ? h * 0.13 : -h * 0.03, Math.sin(a) * R * k]); }
  for (let i = 0; i < rim.length; i++) { const p = rim[i], q = rim[(i + 1) % rim.length]; pos.push(0, h, 0, ...q, ...p, 0, h * 0.2, 0, ...p, ...q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export function fir(b: Batch, x: number, z: number, h: number, color: number, rnd: () => number, tiers = 4, y = 0): void {
  b.add(post(h * 0.035, h * 0.05, h * 0.25, 7), 0x3a2620, M(x, y, z));
  for (let i = 0; i < tiers; i++) { const t = i / tiers, R = h * (0.3 - 0.21 * t), y0 = y + h * (0.12 + 0.72 * t); b.add(skirt(R, h * (0.36 - 0.1 * t), 8, rnd), mixHex(color, 0xffffff, rnd() * 0.06), M(x, y0, z), { shade: 0.45 }); }
}
/** Row of icicles under an edge. */
export function icicles(b: Batch, x0: number, x1: number, y: number, z: number, len: number, rnd: () => number, color = 0x9cc4ff, gap = 0.11): void {
  for (let x = x0; x < x1; x += gap * (0.6 + rnd() * 0.9)) { const l = len * (0.25 + rnd() * rnd() * 1.1); b.add(cyl(0.018 + l * 0.05, 0.002, l, 5), color, M(x, y - l / 2, z)); }
}
/** Present with ribbon and bow; origin at the centre of the bottom. */
export function gift(b: Batch, x: number, y: number, z: number, w: number, h: number, d: number, color: number, ribbon: number, ry = 0, o: { anim?: P4; glow?: number; rx?: number; rz?: number } = {}): void {
  const m = M(x, y, z, o.rx ?? 0, ry, o.rz ?? 0), at = (g: THREE.BufferGeometry, c: number, q: THREE.Matrix4) => b.add(g, c, m.clone().multiply(q), { anim: o.anim, shade: 0.6 });
  at(rbox(w, h * 0.78, d, 0.025), color, M(0, h * 0.39, 0)); at(rbox(w * 1.07, h * 0.24, d * 1.07, 0.025), color, M(0, h * 0.88, 0));
  const t = Math.min(w, d) * 0.16; at(rbox(t, h * 1.01, d * 1.09, 0.008), ribbon, M(0, h * 0.506, 0)); at(rbox(w * 1.09, h * 1.01, t, 0.008), ribbon, M(0, h * 0.506, 0));
  for (const s of [-1, 1]) at(new THREE.TorusGeometry(t * 0.75, t * 0.26, 5, 9), ribbon, M(s * t * 0.72, h + t * 0.62, 0, 0, 0.5 * s, 0.5 * s, 1.15, 0.75, 1));
}
export type P4 = [number, number, number, number];

/** Floor made of rows (dense near the fight line); uv = metres. height and tint are functions of x and z. */
export function floor(x0: number, x1: number, rows: number[], step: number, height: (x: number, z: number) => number = () => 0, tint?: (x: number, z: number, c: THREE.Color) => void): THREE.BufferGeometry {
  const nx = Math.round((x1 - x0) / step), pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (const z of rows) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; pos.push(x, height(x, z), z); uv.push(x, -z); c.setRGB(1, 1, 1); tint?.(x, z, c); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const up = rows[1] < rows[0]; if (!up) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  if (up) for (let i = 0; i < idx.length; i += 3) { /* rows run away from the camera: winding is already right */ }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; if (n.getY(0) < 0) { const I = g.index!; for (let i = 0; i < I.count; i += 3) { const t = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, t); } g.computeVertexNormals(); }
  return g;
}

// ------------------------------------------------------------------------------------------------ contact shadows
/** Soft dark patches under things, one draw call. */
export class Contacts {
  private b = new Batch();
  add(x: number, z: number, w: number, d: number, strength = 0.6, ry = 0, y = 0.012): this {
    const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(strength), 3));
    this.b.add(g, null, M(x, y, z, 0, ry)); return this;
  }
  build(color = 0x070b22): THREE.Mesh {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { c: { value: new THREE.Color(color) } }, vertexColors: true,
      vertexShader: 'varying vec2 vUv; varying float a; void main() { vUv = uv * 2.0 - 1.0; a = color.r; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vUv; varying float a; uniform vec3 c; void main() { float d = length(max(abs(vUv) - 0.35, 0.0) / 0.65); float k = 1.0 - clamp(d, 0.0, 1.0); gl_FragColor = vec4(c, a * k * k * (3.0 - 2.0 * k)); }',
    });
    const mesh = this.b.unlit(m); mesh.renderOrder = 0.5; return mesh;
  }
}

// ------------------------------------------------------------------------------------------------ light chains
const BULB_VERT = /* glsl */ `
attribute vec3 aPos; attribute vec3 aCol; attribute vec4 aPar;
uniform float uTime, uBoost, uPower, uSpeed; varying vec2 vUv; varying vec3 vCol;
void main() {
  vUv = position.xy * 2.0; float t = uTime * uSpeed, ph = aPar.z, k = 1.0, m = aPar.w;
  if (m > 0.5 && m < 1.5) k = 0.3 + 0.7 * smoothstep(-0.4, 0.5, sin(t * (1.4 + fract(ph * 7.0) * 2.2) + ph * 40.0));
  else if (m > 1.5 && m < 2.5) k = 0.12 + 0.88 * smoothstep(0.1, 0.5, sin((t * 0.8 - ph) * 6.2832));
  else if (m > 2.5 && m < 3.5) k = 0.03 + 0.97 * step(abs(mod(floor(t * 3.2), 3.0) - ph), 0.5);
  else if (m > 3.5 && m < 4.5) k = 0.06 + 0.94 * step(0.5, fract(t * 0.7 + ph));
  else if (m > 4.5) k = 0.1 + 0.9 * step(0.25, fract(sin(floor(t * 11.0 + ph * 9.0)) * 43758.5)) * step(0.15, fract(t * 0.21 + ph));
  k *= uPower * (1.0 + uBoost * (0.6 + 0.6 * sin(uTime * 31.0 + ph * 50.0)));
  vCol = aCol * k;
  vec4 mv = modelViewMatrix * vec4(aPos, 1.0); mv.xy += position.xy * aPar.x * (0.9 + 0.1 * min(k, 3.0)); mv.z += 0.04;
  gl_Position = projectionMatrix * mv;
}`;
const BULB_FRAG = /* glsl */ `
varying vec2 vUv; varying vec3 vCol;
void main() {
  float d = length(vUv); if (d > 1.0) discard;
  float core = smoothstep(0.34, 0.2, d), halo = pow(1.0 - d, 2.6); float w = max(vCol.r, max(vCol.g, vCol.b));
  gl_FragColor = vec4(mix(vCol, vec3(w), 0.35 * core) * (core * 1.5 + halo * 0.42), 1.0);
}`;
/** How a bulb behaves: steady, random twinkling, running along the chain, three pictures (phase = 0, 1, 2), on and off, broken */
export const BULB = { on: 0, twinkle: 1, chase: 2, frames: 3, blink: 4, broken: 5 } as const;
export interface LineOpts { size?: number; mode?: number; power?: number; phase?: (i: number, n: number) => number; jitter?: number }
/** Hundreds of small bulbs with a bright core and a halo in one draw call. */
export class Bulbs {
  readonly mesh: THREE.Mesh; readonly u: { uTime: THREE.IUniform; uBoost: THREE.IUniform; uPower: THREE.IUniform; uSpeed: THREE.IUniform };
  private geo = new THREE.InstancedBufferGeometry(); private mat: THREE.ShaderMaterial; private p: number[] = []; private c: number[] = []; private q: number[] = [];
  constructor() {
    this.u = { uTime: { value: 0 }, uBoost: { value: 0 }, uPower: { value: 1 }, uSpeed: { value: 1 } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: BULB_VERT, fragmentShader: BULB_FRAG, uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  get count(): number { return this.p.length / 3; }
  add(x: number, y: number, z: number, color: number, size = 0.1, mode = 0, phase = 0, power = 1): void {
    const c = new THREE.Color(color); this.p.push(x, y, z); this.c.push(c.r * power, c.g * power, c.b * power); this.q.push(size, 0, phase, mode);
  }
  /** bulbs along a polyline with equal distances */
  line(pts: P3[], gap: number, colors: number | readonly number[], o: LineOpts = {}): void {
    let len = 0; const seg: number[] = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); seg.push(l); len += l; }
    const n = Math.max(1, Math.round(len / gap)), cs = typeof colors === 'number' ? [colors] : colors;
    for (let k = 0, i = 0, done = 0; k <= n; k++) {
      const s = (len * k) / n; while (i < seg.length - 1 && s > done + seg[i]) done += seg[i++];
      const t = seg[i] ? Math.min(1, (s - done) / seg[i]) : 0, a = pts[i], b = pts[i + 1] ?? a;
      this.add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, cs[k % cs.length], o.size ?? 0.1, o.mode ?? 0, o.phase ? o.phase(k, n) : (k * 0.618) % 1, o.power ?? 1);
    }
  }
  /** writes a text with bulbs: every set pixel of a tiny picture of the text becomes one bulb. Returns the width. */
  write(s: string, x: number, y: number, z: number, height: number, colors: number | readonly number[], o: LineOpts & { px?: number; font?: string; ry?: number } = {}): number {
    const px = o.px ?? 11, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, f = o.font ?? `bold ${Math.round(px * 1.36)}px "Liberation Sans", Arial, sans-serif`;
    g.font = f; c.width = Math.ceil(g.measureText(s).width) + 4; c.height = px + 4; g.font = f; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(s, 2, px + 1);
    const d = g.getImageData(0, 0, c.width, c.height).data, k = height / px, w = c.width * k, cs = typeof colors === 'number' ? [colors] : colors, ca = Math.cos(o.ry ?? 0), sa = Math.sin(o.ry ?? 0); let i = 0;
    for (let a = 0; a < c.width; a++) for (let b = 0; b < c.height; b++) if (d[(b * c.width + a) * 4 + 3] > 120) { const lx = a * k - w / 2; this.add(x + lx * ca, y + height - b * k, z - lx * sa, cs[Math.floor(a / 5) % cs.length], o.size ?? k * 1.9, o.mode ?? 0, o.phase ? o.phase(a, c.width) : (i++ * 0.618) % 1, o.power ?? 1); }
    return w;
  }
  build(): THREE.Mesh {
    const p = new THREE.PlaneGeometry(1, 1); this.geo.setAttribute('position', p.attributes.position); this.geo.setIndex(p.index);
    this.geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(this.p), 3)); this.geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(this.c), 3)); this.geo.setAttribute('aPar', new THREE.InstancedBufferAttribute(new Float32Array(this.q), 4));
    this.geo.instanceCount = this.p.length / 3; return this.mesh;
  }
  update(time: number, boost = 0): void { this.u.uTime.value = time; this.u.uBoost.value = boost; }
}
/** Points of a cable that hangs between a and b. */
export function sagging(a: P3, b: P3, sag: number, n = 10): P3[] { return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }); }
export function cable(b: Batch, pts: P3[], r = 0.008, color = 0x11131f): void { b.add(tube(pts, r, pts.length * 2, 3), color); }

// ------------------------------------------------------------------------------------------------ smoke and steam
const PUFF_VERT = /* glsl */ `
attribute vec3 aPos; attribute vec3 aVel; attribute vec4 aCol; attribute vec4 aPar; uniform float uTime, uGain; varying vec2 vUv; varying vec4 vCol; varying float vS;
void main() {
  float q = uTime / aPar.z + aPar.w, a = fract(q), s = fract(sin(floor(q) * 12.9 + aPar.w * 78.2) * 43758.5); vS = s; vUv = position.xy;
  vec3 p = aPos + aVel * a * aPar.z * (0.8 + 0.4 * s); p.x += sin(q * 5.0 + s * 20.0) * 0.12 * a * aPar.y + (s - 0.5) * aPar.x * 0.7;
  float size = mix(aPar.x, aPar.y, pow(a, 0.6)); vCol = vec4(aCol.rgb, aCol.a * uGain * smoothstep(0.0, 0.12, a) * pow(1.0 - a, 1.3));
  vec4 mv = modelViewMatrix * vec4(p, 1.0); float r = s * 6.28 + a * (s - 0.5) * 2.0, c = cos(r), n = sin(r); mv.xy += mat2(c, n, -n, c) * position.xy * size; gl_Position = projectionMatrix * mv;
}`;
const PUFF_FRAG = /* glsl */ `
uniform sampler2D tNoise; varying vec2 vUv; varying vec4 vCol; varying float vS;
void main() {
  float d = length(vUv) * 2.0, n = texture2D(tNoise, vUv * 0.32 + vS).r, a = smoothstep(0.15, 0.85, (1.0 - d) * (0.55 + n)) * vCol.a; if (a < 0.003) discard;
#ifdef ADD
  gl_FragColor = vec4(vCol.rgb * a, 1.0);
#else
  gl_FragColor = vec4(vCol.rgb * (0.72 + 0.56 * n), a);
#endif
}`;
export interface PuffOpts { n?: number; vel?: P3; size?: [number, number]; life?: number; color?: number; power?: number; alpha?: number; spread?: number }
/** Columns of smoke or steam from many places, one draw call. */
export class Puffs {
  readonly mesh: THREE.Mesh; readonly u: Record<string, THREE.IUniform>; private geo = new THREE.InstancedBufferGeometry(); private a: number[][] = [[], [], [], []]; private r: () => number;
  constructor(noise: THREE.Texture, additive = false, seed = 5) {
    this.r = rng(seed); this.u = { uTime: { value: 0 }, uGain: { value: 1 }, tNoise: { value: noise } };
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ vertexShader: PUFF_VERT, fragmentShader: PUFF_FRAG, uniforms: this.u, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, defines: additive ? { ADD: '' } : {} }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  add(x: number, y: number, z: number, o: PuffOpts = {}): void {
    const n = o.n ?? 6, c = new THREE.Color(o.color ?? 0x8f9fd0).multiplyScalar(o.power ?? 1), s = o.spread ?? 0.05, v = o.vel ?? [0.08, 0.55, 0];
    for (let i = 0; i < n; i++) { this.a[0].push(x + (this.r() - 0.5) * s, y, z + (this.r() - 0.5) * s); this.a[1].push(...v); this.a[2].push(c.r, c.g, c.b, o.alpha ?? 0.3); this.a[3].push(o.size?.[0] ?? 0.2, o.size?.[1] ?? 0.9, (o.life ?? 3) * (0.9 + this.r() * 0.2), i / n + this.r() * 0.05); }
  }
  build(): THREE.Mesh {
    const p = new THREE.PlaneGeometry(1, 1), at = (n: string, k: number, s: number) => this.geo.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(this.a[k]), s));
    this.geo.setAttribute('position', p.attributes.position); this.geo.setIndex(p.index); at('aPos', 0, 3); at('aVel', 1, 3); at('aCol', 2, 4); at('aPar', 3, 4); this.geo.instanceCount = this.a[0].length / 3; return this.mesh;
  }
  update(time: number): void { this.u.uTime.value = time; }
}

// ------------------------------------------------------------------------------------------------ sky
export interface SkyOpts {
  noise: THREE.Texture; top: number; mid: number; low: number; /** tangent of the elevation where the top colour is reached */ span?: number; power?: number;
  stars?: number; moon?: { az: number; el: number; r: number; color: number; power?: number; halo?: number };
  clouds?: { lit: number; dark: number; cover: number; scale?: number; speed?: number }; aurora?: { a: number; b: number; power: number };
}
const SKY_FRAG = /* glsl */ `
varying vec3 vD; uniform sampler2D tNoise; uniform vec3 uTop, uMid, uLow, uLit, uDark, uMoonC, uAurA, uAurB; uniform vec4 uMoon, uCloud; uniform float uTime, uSpan, uStars, uHalo, uAur, uPower;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float l = length(vD.xz), el = vD.y / max(l, 1e-4), az = atan(vD.x, -vD.z); float t = clamp(el / uSpan, 0.0, 1.0);
  vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.42, t)); c = mix(c, uTop, smoothstep(0.35, 1.0, t)); c *= uPower;
#ifdef STARS
  { vec2 g = vec2(az, el) * 62.0, i = floor(g); float h = h1(i); vec2 o = vec2(h1(i + 7.1), h1(i + 3.7)) * 0.7 + 0.15; float r = 0.035 + 0.06 * h1(i + 1.3) * h1(i + 9.2);
    c += uStars * step(0.6, h) * smoothstep(r, r * 0.2, length(fract(g) - o)) * (0.55 + 0.45 * sin(uTime * (1.0 + 3.0 * h) + h * 60.0)) * smoothstep(0.05, 0.22, el) * mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.9, 0.75), h1(i + 5.0)); }
#endif
#ifdef AURORA
  { float w = texture2D(tNoise, vec2(az * 0.35 + uTime * 0.004, 0.3)).r, y = el - 0.06 - 0.22 * w; float ray = 0.55 + 0.45 * texture2D(tNoise, vec2(az * 3.1 + uTime * 0.01, 0.7)).r;
    c += uAur * mix(uAurA, uAurB, clamp(y * 5.0, 0.0, 1.0)) * smoothstep(-0.015, 0.02, y) * exp(-max(y, 0.0) * 11.0) * ray * ray * smoothstep(0.25, 0.6, texture2D(tNoise, vec2(az * 0.6 - uTime * 0.006, 0.9)).r); }
#endif
#ifdef MOON
  { vec2 d = vec2(az - uMoon.x, el - uMoon.y); float r = length(d) / uMoon.z; float cr = texture2D(tNoise, d / uMoon.z * 0.16 + 0.4).r;
    float disc = smoothstep(1.02, 0.98, r); c = mix(c, uMoonC * uMoon.w * (0.62 + 0.55 * smoothstep(0.35, 0.6, cr)) * (1.0 - 0.25 * r * r), disc); c += uMoonC * uHalo * (0.5 * exp(-max(r - 1.0, 0.0) * 1.1) + 0.14 * exp(-max(r - 1.0, 0.0) * 0.22)) * (1.0 - disc); }
#endif
#ifdef CLOUDS
  { vec2 u = vec2(az * 0.55, el * 1.5) * uCloud.y; u.x += uTime * uCloud.z; float n = texture2D(tNoise, u).r * 0.62 + texture2D(tNoise, u * 2.7 + 0.3).r * 0.28 + texture2D(tNoise, u * 7.1).r * 0.1;
    float n2 = texture2D(tNoise, u + vec2(0.012, 0.03)).r * 0.62 + texture2D(tNoise, (u + vec2(0.012, 0.03)) * 2.7 + 0.3).r * 0.28 + 0.05;
    float k = smoothstep(uCloud.x, uCloud.x + 0.16, n) * smoothstep(-0.01, 0.09, el); vec3 cc = mix(uDark, uLit, clamp((n - n2) * 5.0 + 0.45, 0.0, 1.0));
#ifdef MOON
    cc += uMoonC * uHalo * 0.35 * exp(-length(vec2(az, el) - uMoon.xy) / uMoon.z * 0.45);
#endif
    c = mix(c, cc, k * uCloud.w); }
#endif
  gl_FragColor = vec4(c, 1.0);
}`;
/** Sky that is always centred on the camera. */
export class Sky {
  readonly mesh: THREE.Mesh; readonly u: Record<string, THREE.IUniform>;
  constructor(o: SkyOpts) {
    const col = (c = 0) => ({ value: new THREE.Color(c) }), d: Record<string, string> = {};
    if (o.stars) d.STARS = ''; if (o.moon) d.MOON = ''; if (o.clouds) d.CLOUDS = ''; if (o.aurora) d.AURORA = '';
    this.u = {
      tNoise: { value: o.noise }, uTop: col(o.top), uMid: col(o.mid), uLow: col(o.low), uSpan: { value: o.span ?? 0.34 }, uPower: { value: o.power ?? 1 }, uTime: { value: 0 }, uStars: { value: o.stars ?? 0 },
      uMoon: { value: new THREE.Vector4(o.moon?.az ?? 0, o.moon?.el ?? 0, o.moon?.r ?? 1, o.moon?.power ?? 1) }, uMoonC: col(o.moon?.color), uHalo: { value: o.moon?.halo ?? 0.5 },
      uLit: col(o.clouds?.lit), uDark: col(o.clouds?.dark), uCloud: { value: new THREE.Vector4(o.clouds?.cover ?? 0.5, o.clouds?.scale ?? 1, o.clouds?.speed ?? 0.0015, 0.92) },
      uAurA: col(o.aurora?.a), uAurB: col(o.aurora?.b), uAur: { value: o.aurora?.power ?? 0 },
    };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.ShaderMaterial({
      uniforms: this.u, defines: d, side: THREE.BackSide, depthWrite: false, depthTest: false, fragmentShader: SKY_FRAG,
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 50.0, 1.0); }',
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -100;
  }
  update(time: number): void { this.u.uTime.value = time; }
}

// ------------------------------------------------------------------------------------------------ crowd
export type Hat = 'beanie' | 'bobble' | 'santa' | 'curlers' | 'top' | 'cap' | 'muffs' | 'none' | 'bucket' | 'elf' | 'helmet' | 'party';
export type Hold = 'phone' | 'phoneUp' | 'mug' | 'cheer' | 'none' | 'sign' | 'flag' | 'glass';
export interface FigOpts {
  hat?: Hat; hatColor?: number; scarf?: number; /** jacket with shirt and tie */ suit?: number; tie?: number; robe?: number; trim?: number; hold?: Hold; snow?: number; ry?: number; mood?: 'happy' | 'angry' | 'wow' | 'drunk'; lie?: number; /** direction of the head when the figure lies on its back, 1 = right */
  sway?: number; beard?: number; glow?: number;
  /** paints the sign in the hand: called with the matrix of the board (0.62 x 0.42 m) */
  sign?: (m: THREE.Matrix4, o: { anim: P4; arm: P3 }) => void;
}
const face = (put: (g: THREE.BufferGeometry, c: number, m: THREE.Matrix4, head?: number) => void, y: number, r: number, mood: FigOpts['mood'], k = 1) => {
  for (const s of [-1, 1]) {
    put(sph(0.042 * k, 7, 5), 0x0c0e18, M(s * 0.092 * k, y + 0.055 * k, r * 0.89, 0, 0, 0, 1, mood === 'drunk' ? 0.45 : mood === 'wow' ? 1.35 : 1.1, 0.6), 1);
    put(rbox(0.1 * k, 0.026 * k, 0.03 * k, 0.01), 0x1a1c2c, M(s * 0.098 * k, y + (mood === 'wow' ? 0.15 : 0.12) * k, r * 0.93, 0, 0, s * (mood === 'angry' ? 0.45 : mood === 'drunk' ? -0.35 : -0.15)), 1);
  }
  if (mood === 'wow' || mood === 'angry') put(sph(0.05 * k, 8, 6), 0x1a0c16, M(0, y - 0.1 * k, r * 0.87, 0, 0, 0, mood === 'wow' ? 1 : 1.35, mood === 'wow' ? 1.25 : 0.7, 0.5), 1);
  else put(new THREE.TorusGeometry(0.065 * k, 0.014 * k, 4, 8, Math.PI), 0x0c0e18, M(0, y - 0.055 * k, r * 0.92, 0.2, 0, Math.PI), 1);
};
/** Small snowman for the crowd, about 1.5 m tall at s = 1, looks along +z and follows the fight with its head. */
export function snowFolk(b: Batch, x: number, y: number, z: number, s: number, r: () => number, o: FigOpts = {}): void {
  const L = o.lie ?? 0, base = L ? M(x, y, z, -Math.PI / 2, 0, (-L * Math.PI) / 2, s) : M(x, y, z, 0, o.ry ?? 0, 0, s), an: P4 = [x, y, z, (o.sway ?? 0) + 0.02 + r() * 0.96], snow = o.snow ?? 0x7f90c6, hat = o.hat ?? 'beanie', hc = o.hatColor ?? 0xc83a3a, hold = o.hold ?? 'none';
  const put = (g: THREE.BufferGeometry, c: number, m: THREE.Matrix4, head = 0, glow?: number) => { b.add(g, c, base.clone().multiply(m), { anim: an, head: L ? 0 : head, glow }); };
  const limb = (g: THREE.BufferGeometry, c: number, m: THREE.Matrix4, side: number, ang: number, glow?: number) => { b.add(g, c, base.clone().multiply(m), { anim: an, arm: L ? undefined : [side * ang, side * 0.26 * s, 0.98 * s], glow }); };
  b.add(sph(0.42, 14, 9), snow, base.clone().multiply(M(0, 0.36, 0, 0, 0, 0, 1, 0.94, 1)), { anim: an, shade: 0.55 });
  put(sph(0.315, 13, 9), snow, M(0, 0.9, 0, 0, 0, 0, 1, 0.95, 1));
  if (o.suit !== undefined) {
    put(new THREE.LatheGeometry([[0.47, 0.15], [0.45, 0.48], [0.352, 0.82], [0.33, 1.0], [0.2, 1.13]].map((p) => new THREE.Vector2(p[0], p[1])), 14), o.suit, M()); const l = mixHex(o.suit, 0xffffff, 0.16), front = (g: THREE.BufferGeometry, c: number, px: number, py: number, d: number, rz = 0) => put(g, c, M(px, 1.09 + py, 0.268 + d - py * 0.36, -0.36, 0, rz));
    front(extrude([[-0.11, 0], [0, -0.44], [0.11, 0]], 0.012, 0.004), 0xb8c0e0, 0, 0, 0); front(extrude([[-0.03, 0], [-0.05, -0.27], [0, -0.35], [0.05, -0.27], [0.03, 0]], 0.02, 0.006), o.tie ?? 0xd02a3a, 0, 0, 0.018); for (const q of [-1, 1]) { front(rbox(0.07, 0.42, 0.03, 0.012), l, q * 0.095, -0.2, 0.008, q * -0.24); put(sph(0.02, 6, 4), l, M(0.03, 0.56 + q * 0.07, 0.435 - q * 0.02)); }
  } else if (o.robe !== undefined) {
    put(new THREE.LatheGeometry([[0.5, 0.14], [0.455, 0.5], [0.35, 0.82], [0.33, 1.02], [0.2, 1.13]].map((p) => new THREE.Vector2(p[0], p[1])), 14), o.robe, M());
    const t = o.trim ?? mixHex(o.robe, 0x0a0c20, 0.45); for (const q of [-1, 1]) { put(rbox(0.1, 0.36, 0.035, 0.015), t, M(q * 0.075, 0.95, 0.318, -0.24, q * 0.25, q * -0.32)); put(rbox(0.05, 0.2, 0.025, 0.01), t, M(0.04 + q * 0.04, 0.64, 0.445, -0.16, 0, q * 0.2)); }
    put(new THREE.TorusGeometry(0.385, 0.036, 5, 16), t, M(0, 0.76, 0, Math.PI / 2)); put(sph(0.05, 7, 5), t, M(0.04, 0.76, 0.41)); put(rbox(0.012, 0.6, 0.02, 0.004), mixHex(o.robe, 0x0a0c20, 0.5), M(-0.03, 0.42, 0.463, -0.1));
  } else for (const q of [0.78, 0.92, 1.04]) put(sph(0.028, 6, 4), 0x11131f, M(0, q, 0.31 - Math.abs(q - 0.9) * 0.14));
  put(sph(0.255, 13, 9), snow, M(0, 1.33, 0), 1); face((g, c, m) => put(g, c, m, 1), 1.33, 0.255, o.mood ?? (hold === 'cheer' ? 'happy' : r() < 0.35 ? 'wow' : 'happy'));
  put(new THREE.ConeGeometry(0.045, 0.24, 7).rotateX(Math.PI / 2), 0xff7a1e, M(0.0, 1.33, 0.35, (r() - 0.5) * 0.3, (r() - 0.5) * 0.4), 1);
  if (o.scarf !== undefined) { put(new THREE.TorusGeometry(0.2, 0.068, 6, 14), o.scarf, M(0, 1.11, 0, Math.PI / 2, 0, 0, 1.08, 1.08, 1)); put(rbox(0.13, 0.36, 0.06, 0.02), o.scarf, M(0.14, 0.93, 0.27, -0.18, 0, 0.12)); }
  if (hat === 'beanie' || hat === 'bobble') { put(new THREE.SphereGeometry(0.262, 13, 6, 0, 6.3, 0, 1.45), hc, M(0, 1.39, -0.02, -0.14), 1); put(new THREE.TorusGeometry(0.25, 0.042, 5, 14), mixHex(hc, 0xffffff, 0.35), M(0, 1.425, -0.02, Math.PI / 2 - 0.14), 1); if (hat === 'bobble') put(sph(0.085, 8, 6), mixHex(hc, 0xffffff, 0.6), M(0, 1.69, -0.05), 1); }
  else if (hat === 'santa' || hat === 'elf' || hat === 'party') { const a = hat === 'party' ? 0.16 : 0.24; put(new THREE.ConeGeometry(a, 0.42, 12), hc, M(0.03, 1.69, -0.03, -0.1, 0, -0.16), 1); if (hat !== 'party') put(new THREE.TorusGeometry(0.225, 0.05, 5, 14), 0xc9d4f5, M(0, 1.47, -0.01, Math.PI / 2 - 0.1), 1); put(sph(hat === 'party' ? 0.045 : 0.07, 8, 6), 0xd9e2ff, M(0.075, 1.91, -0.06), 1); }
  else if (hat === 'curlers') for (const [cx, cy, cz] of [[-0.13, 1.54, 0.08], [0, 1.6, 0.06], [0.13, 1.54, 0.08], [-0.08, 1.58, -0.1], [0.09, 1.58, -0.1]]) put(cyl(0.062, 0.062, 0.15, 8), hc, M(cx, cy, cz, 0, 0.1, Math.PI / 2), 1);
  else if (hat === 'top') { put(cyl(0.18, 0.165, 0.3, 14), hc, M(0, 1.69, -0.03, -0.1), 1); put(cyl(0.3, 0.3, 0.035, 16), hc, M(0, 1.55, -0.02, -0.1), 1); put(cyl(0.172, 0.172, 0.06, 14), 0xc02a3a, M(0, 1.59, -0.02, -0.1), 1); }
  else if (hat === 'cap' || hat === 'helmet') { put(new THREE.SphereGeometry(0.27, 13, 6, 0, 6.3, 0, 1.4), hc, M(0, 1.38, -0.01, -0.1), 1); put(rbox(0.32, 0.035, 0.2, 0.015), hc, M(0, 1.43, 0.27, 0.12), 1); if (hat === 'helmet') put(rbox(0.07, 0.06, 0.42, 0.02), mixHex(hc, 0xffffff, 0.3), M(0, 1.64, 0, -0.1), 1); }
  else if (hat === 'muffs') { put(new THREE.TorusGeometry(0.27, 0.025, 5, 14, Math.PI), 0x22253a, M(0, 1.35, 0), 1); for (const q of [-1, 1]) put(sph(0.095, 8, 6), hc, M(q * 0.27, 1.34, 0, 0, 0, 0, 0.7, 1, 1), 1); }
  else if (hat === 'bucket') put(cyl(0.17, 0.24, 0.32, 14), hc, M(0.02, 1.66, -0.03, -0.14, 0, -0.1), 1);
  const wood = 0x4a3126, stick = (p: P3[], side: number, ang: number) => limb(tube(p, 0.024, 5, 5), wood, M(), side, ang);
  if (hold === 'phone' || hold === 'phoneUp') {
    const up = hold === 'phoneUp' ? 0.42 : 0, py = 1.2 + up, sd = r() < 0.5 ? -1 : 1, px = sd * (up ? 0.24 : 0.12);
    stick([[sd * 0.26, 0.98, 0.1], [sd * 0.42, 1.05 + up * 0.4, 0.3], [px + sd * 0.05, py - 0.04, 0.46]], sd, 0.12); stick([[-sd * 0.26, 0.98, 0.08], [-sd * 0.5, 0.82, 0.2], [-sd * 0.62, 1.02, 0.24]], -sd, 1.1);
    limb(rbox(0.15, 0.27, 0.025, 0.012), 0x141826, M(px, py, 0.48, -0.1, 0, 0.12), sd, 0.12); limb(rbox(0.165, 0.285, 0.008, 0.004), 0x58d8ff, M(px, py, 0.466, -0.1, 0, 0.12), sd, 0.12, 1.1);
    limb(cyl(0.02, 0.02, 0.01, 8).rotateX(Math.PI / 2), 0xf4fbff, M(px + 0.035, py + 0.085, 0.5, -0.1), sd, 0.12, 4.5);
  } else if (hold === 'mug' || hold === 'glass') {
    const sd = r() < 0.5 ? -1 : 1; stick([[sd * 0.26, 0.98, 0.08], [sd * 0.5, 1.0, 0.2], [sd * 0.52, 1.28, 0.28]], sd, 0.5); stick([[-sd * 0.26, 0.98, 0.05], [-sd * 0.5, 1.02, 0.14], [-sd * 0.64, 1.25, 0.1]], -sd, 1.2);
    if (hold === 'mug') { limb(cyl(0.085, 0.075, 0.17, 10), o.trim ?? 0xb82a3c, M(sd * 0.52, 1.37, 0.3, 0.1, 0, sd * -0.15), sd, 0.5); limb(new THREE.TorusGeometry(0.05, 0.016, 4, 8), o.trim ?? 0xb82a3c, M(sd * 0.62, 1.37, 0.3), sd, 0.5); limb(cyl(0.088, 0.085, 0.02, 10), 0xe8ecff, M(sd * 0.525, 1.46, 0.305, 0.1, 0, sd * -0.15), sd, 0.5); }
    else { limb(cyl(0.05, 0.02, 0.13, 8), 0xffd27a, M(sd * 0.52, 1.43, 0.3), sd, 0.5, 0.7); limb(cyl(0.012, 0.04, 0.1, 6), 0xc8d4ff, M(sd * 0.52, 1.32, 0.3), sd, 0.5); }
  } else if (hold === 'sign' || hold === 'flag') {
    const sd = r() < 0.5 ? -1 : 1; stick([[sd * 0.26, 0.98, 0.06], [sd * 0.44, 0.95, 0.3], [sd * 0.3, 1.1, 0.4]], sd, 0.25); stick([[-sd * 0.26, 0.98, 0.05], [-sd * 0.52, 1.1, 0.14], [-sd * 0.6, 1.4, 0.1]], -sd, 0.7);
    limb(cyl(0.018, 0.018, 1.25, 6), 0x8a6238, M(sd * 0.3, 1.45, 0.4), sd, 0.25); o.sign?.(base.clone().multiply(M(sd * 0.3, 2.12, 0.42, 0, 0, sd * 0.05)), { anim: an, arm: [sd * 0.25, sd * 0.26 * s, 0.98 * s] });
  } else for (const sd of [-1, 1]) {
    const e = hold === 'cheer' ? 0.3 : 0; stick([[sd * 0.26, 0.98, 0.04], [sd * 0.5, 0.98 + e, 0.14], [sd * 0.66, 1.22 + e * 1.3, 0.16]], sd, 0.8); limb(tube([[sd * 0.6, 1.12 + e, 0.15], [sd * 0.72, 1.16 + e, 0.2]], 0.014, 2, 4), wood, M(), sd, 0.8);
  }
}
/** Elf: bell-shaped coat, big ears, pointed hat; about 1.15 m tall at s = 1. */
export function elf(b: Batch, x: number, y: number, z: number, s: number, r: () => number, o: FigOpts = {}): void {
  const L = o.lie ?? 0, base = L ? M(x, y, z, -Math.PI / 2, 0, (-L * Math.PI) / 2, s) : M(x, y, z, 0, o.ry ?? 0, 0, s), an: P4 = [x, y, z, (o.sway ?? 0) + 0.02 + r() * 0.96], coat = o.robe ?? 0x2f8a4a, trim = o.trim ?? 0xe8c23c, skin = o.snow ?? 0xd09a7c, hc = o.hatColor ?? coat, hold = o.hold ?? 'none';
  const put = (g: THREE.BufferGeometry, c: number, m: THREE.Matrix4, head = 0, glow?: number) => { b.add(g, c, base.clone().multiply(m), { anim: an, head: L ? 0 : head, glow }); };
  const limb = (g: THREE.BufferGeometry, c: number, m: THREE.Matrix4, side: number, ang: number, glow?: number) => { b.add(g, c, base.clone().multiply(m), { anim: an, arm: L ? undefined : [side * ang, side * 0.17 * s, 0.6 * s], glow }); };
  for (const q of [-1, 1]) { put(post(0.06, 0.07, 0.2, 8), 0x7a2f3c, M(q * 0.1, 0.04, 0)); put(sph(0.085, 8, 6), 0x2a1c1c, M(q * 0.11, 0.06, 0.06, 0, 0, 0, 0.9, 0.75, 1.5)); }
  put(new THREE.LatheGeometry([[0.27, 0.16], [0.245, 0.3], [0.17, 0.52], [0.14, 0.66], [0.07, 0.72]].map((p) => new THREE.Vector2(p[0], p[1])), 13), coat, M());
  put(new THREE.TorusGeometry(0.262, 0.032, 5, 14), trim, M(0, 0.18, 0, Math.PI / 2)); put(new THREE.TorusGeometry(0.212, 0.026, 5, 14), 0x2a1c1c, M(0, 0.4, 0, Math.PI / 2)); put(rbox(0.08, 0.07, 0.03, 0.01), trim, M(0, 0.4, 0.22));
  put(sph(0.215, 13, 9), skin, M(0, 0.86, 0, 0, 0, 0, 1.05, 0.95, 1), 1); face((g, c, m) => put(g, c, m, 1), 0.87, 0.215, o.mood ?? (r() < 0.4 ? 'wow' : 'happy'), 0.9);
  put(sph(0.055, 8, 6), o.mood === 'drunk' ? 0xe04a3a : mixHex(skin, 0xe04a3a, 0.35), M(0, 0.85, 0.23), 1);
  for (const q of [-1, 1]) put(new THREE.ConeGeometry(0.06, 0.24, 6), skin, M(q * 0.28, 0.89, -0.02, 0, 0, q * -1.25, 1, 1, 0.45), 1);
  if (o.beard !== undefined) put(new THREE.ConeGeometry(0.15, 0.34, 9).rotateX(Math.PI), o.beard, M(0, 0.66, 0.12, 0.15), 1);
  put(new THREE.ConeGeometry(0.225, 0.3, 12), hc, M(0, 1.1, -0.02, -0.12), 1); put(new THREE.ConeGeometry(0.12, 0.3, 9), hc, M(0.06, 1.29, -0.06, -0.2, 0, -0.5), 1); put(new THREE.TorusGeometry(0.212, 0.04, 5, 14), trim, M(0, 0.98, -0.01, Math.PI / 2 - 0.1), 1); put(sph(0.045, 7, 5), trim, M(0.145, 1.41, -0.09), 1);
  const sleeve = (p: P3[], side: number, ang: number) => { limb(tube(p, 0.05, 4, 6), coat, M(), side, ang); limb(sph(0.062, 7, 5), trim, M(...p[p.length - 1]), side, ang); };
  if (hold === 'mug' || hold === 'glass') {
    const sd = r() < 0.5 ? -1 : 1; sleeve([[sd * 0.15, 0.6, 0.02], [sd * 0.32, 0.6, 0.12], [sd * 0.36, 0.84, 0.2]], sd, 0.6); sleeve([[-sd * 0.15, 0.6, 0.02], [-sd * 0.3, 0.5, 0.08], [-sd * 0.36, 0.36, 0.1]], -sd, 2.2);
    limb(cyl(0.085, 0.075, 0.17, 10), 0xb82a3c, M(sd * 0.36, 0.97, 0.22, 0, 0, sd * -0.2), sd, 0.6); limb(cyl(0.09, 0.085, 0.022, 10), 0xe8ecff, M(sd * 0.378, 1.055, 0.22, 0, 0, sd * -0.2), sd, 0.6); limb(new THREE.TorusGeometry(0.05, 0.016, 4, 8), 0xb82a3c, M(sd * 0.46, 0.97, 0.22), sd, 0.6);
  } else if (hold === 'sign') {
    const sd = r() < 0.5 ? -1 : 1; sleeve([[sd * 0.15, 0.6, 0.04], [sd * 0.28, 0.56, 0.18], [sd * 0.2, 0.7, 0.28]], sd, 0.22); sleeve([[-sd * 0.15, 0.6, 0.02], [-sd * 0.34, 0.74, 0.06], [-sd * 0.4, 1.0, 0.06]], -sd, 0.6);
    limb(cyl(0.016, 0.016, 1.1, 6), 0x8a6238, M(sd * 0.2, 1.0, 0.29), sd, 0.22); o.sign?.(base.clone().multiply(M(sd * 0.2, 1.66, 0.31, 0, 0, sd * 0.06)), { anim: an, arm: [sd * 0.22, sd * 0.17 * s, 0.6 * s] });
  } else if (hold === 'phone' || hold === 'phoneUp') {
    const sd = r() < 0.5 ? -1 : 1, up = hold === 'phoneUp' ? 0.3 : 0; sleeve([[sd * 0.15, 0.6, 0.04], [sd * 0.28, 0.66 + up * 0.5, 0.2], [sd * 0.12, 0.8 + up, 0.34]], sd, 0.1); sleeve([[-sd * 0.15, 0.6, 0.02], [-sd * 0.32, 0.62, 0.08], [-sd * 0.38, 0.82, 0.1]], -sd, 1.6);
    limb(rbox(0.14, 0.24, 0.025, 0.012), 0x141826, M(sd * 0.12, 0.9 + up, 0.37, -0.1), sd, 0.1); limb(rbox(0.152, 0.252, 0.008, 0.004), 0x58d8ff, M(sd * 0.12, 0.9 + up, 0.356, -0.1), sd, 0.1, 1.1); limb(cyl(0.018, 0.018, 0.01, 8).rotateX(Math.PI / 2), 0xf4fbff, M(sd * 0.12 + 0.035, 0.98 + up, 0.387, -0.1), sd, 0.1, 4.5);
  } else for (const q of [-1, 1]) { const e = hold === 'cheer' ? 1 : 0; sleeve(e ? [[q * 0.15, 0.6, 0.02], [q * 0.34, 0.72, 0.06], [q * 0.4, 1.02, 0.08]] : [[q * 0.15, 0.6, 0.02], [q * 0.3, 0.48, 0.08], [q * 0.34, 0.32, 0.1]], q, e ? 0.5 : 2.3); }
}

// ------------------------------------------------------------------------------------------------ reactions
/** Excitement of a stage: crowd, shaking things, bulbs, camera flashes. Use react() and update() and read the values. */
export class Life {
  readonly crowd: CrowdU = crowdU(); readonly shake: ShakeU = { value: new THREE.Vector3() };
  /** everybody cheers / near the hit / lamps / power cut and everything else that a stage wants to do on a ko */
  cheer = 0; local = 0; boost = 0; ko = 0; time = 0; private hold = 0; private jerk = 0; private jx = 0; private lx = 0; private flashes = 0; private spots: P3[]; private fl: { i: number; t: number; at: number }[] = []; private r = rng(99);
  readonly flash: THREE.Mesh; private fp: Float32Array; private fa: THREE.InstancedBufferAttribute; private fb: THREE.InstancedBufferAttribute; private fs: Float32Array;
  constructor(spots: P3[] = [], color = 0xdff2ff) {
    this.spots = spots; const n = 8, g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.setAttribute('position', p.attributes.position); g.setIndex(p.index);
    this.fp = new Float32Array(n * 3); this.fs = new Float32Array(n); this.fa = new THREE.InstancedBufferAttribute(this.fp, 3); this.fb = new THREE.InstancedBufferAttribute(this.fs, 1); g.setAttribute('aPos', this.fa); g.setAttribute('aK', this.fb); g.instanceCount = n;
    this.flash = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) } },
      vertexShader: 'attribute vec3 aPos; attribute float aK; varying vec2 vUv; varying float k; void main() { vUv = position.xy * 2.0; k = aK; vec4 mv = modelViewMatrix * vec4(aPos, 1.0); mv.xy += position.xy * (0.6 + 1.6 * aK) * step(0.001, aK); mv.z += 0.25; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec2 vUv; varying float k; uniform vec3 c; void main() { float d = length(vUv); vec2 a = abs(vUv); float s = exp(-min(a.x, a.y) * 26.0) * max(0.0, 1.0 - d); gl_FragColor = vec4(c * k * (pow(max(0.0, 1.0 - d), 4.0) * 5.0 + s * 1.3), 1.0); }',
    })); this.flash.frustumCulled = false; this.flash.renderOrder = 7;
    for (let i = 0; i < n; i++) this.fl.push({ i, t: 0, at: -1 });
  }
  react(e: StageEvent, x: number): void {
    this.crowd.at.value.x = x; this.shake.value.x = x; this.jx = x;
    if (e === 'light') { this.jerk = 1; this.local = Math.max(this.local, 0.16); this.boost = Math.max(this.boost, 0.25); if (this.r() < 0.4) this.snap(1); }
    else if (e === 'heavy') { this.jerk = 1; this.local = Math.max(this.local, 1.15); this.cheer = Math.max(this.cheer, 0.18); this.shake.value.y = 1; this.boost = Math.max(this.boost, 0.8); this.snap(3); }
    else if (e === 'ko') { this.cheer = 1.3; this.hold = 2.1; this.ko = 2.2; this.shake.value.y = 1.6; this.boost = 1.6; this.snap(26); }
    else if (e === 'taunt') { this.cheer = Math.max(this.cheer, 0.45); this.snap(3); }
    else if (e === 'intro') { this.cheer = Math.max(this.cheer, 0.6); this.snap(5); }
    else { this.cheer = Math.max(this.cheer, e === 'super' ? 1.15 : 0.9); this.hold = Math.max(this.hold, e === 'super' ? 1.1 : 0.7); this.boost = Math.max(this.boost, 1.1); this.snap(e === 'super' ? 14 : 8); if (e === 'super') this.shake.value.y = Math.max(this.shake.value.y, 0.8); }
  }
  private snap(n: number): void { this.flashes = Math.min(30, this.flashes + n); }
  /** focus = x of the fight (the target of the key light) */
  update(dt: number, time: number, focus: number): void {
    this.time = time; this.hold = Math.max(0, this.hold - dt); this.ko = Math.max(0, this.ko - dt);
    if (!this.hold) this.cheer = Math.max(0, this.cheer - dt * (0.35 + this.cheer * 0.7));
    this.local = Math.max(0, this.local - dt * (0.5 + this.local * 1.5)); this.boost = Math.max(0, this.boost - dt * (0.4 + this.boost * 2.2)); this.jerk = Math.max(0, this.jerk - dt * 1.4); this.lx += (focus - this.lx) * Math.min(1, dt * 5);
    const c = this.crowd; c.time.value = time; c.excite.value = this.cheer; c.at.value.y = this.local; c.look.value.set(this.lx, this.jx, Math.min(1, this.jerk * 2));
    const s = this.shake.value; s.y = Math.max(0, s.y - dt * (0.6 + s.y * 3.2)); s.z = time;
    let dirty = false;
    for (const f of this.fl) {
      if (f.t > 0) { f.t = Math.max(0, f.t - dt); this.fs[f.i] = Math.pow(f.t / 0.16, 1.6); dirty = true; }
      else if (this.flashes > 0 && this.spots.length && this.r() < dt * (3 + this.flashes * 1.4)) { this.flashes--; f.t = 0.16; const q = this.spots[Math.floor(this.r() * this.spots.length)]; this.fp[f.i * 3] = q[0]; this.fp[f.i * 3 + 1] = q[1]; this.fp[f.i * 3 + 2] = q[2]; this.fs[f.i] = 1; dirty = true; }
    }
    if (dirty) { this.fa.needsUpdate = true; this.fb.needsUpdate = true; }
    this.flash.visible = this.fl.some((f) => f.t > 0);
  }
}
/** Lamps near the faces of people who look at their phones. */
export const phoneLight = (x: number, y: number, z: number, color = 0x7fdcff, power = 1.1): BakeLight => ({ x, y, z, color, power, radius: 0.75 });
/** Warm lamp, short form for lists of baked lights. */
export const lamp = (x: number, y: number, z: number, color: number, power: number, radius: number): BakeLight => ({ x, y, z, color, power, radius });

// ------------------------------------------------------------------------------------------------ floors with a pattern
/** Colour and normal map of a tile from a function: f writes height (0..1) and colour (0..1) into out = [h, r, g, b]. u and v run 0..1 and repeat. */
export function tileTex(n: number, f: (u: number, v: number, out: Float32Array) => void, bump = 3, repeat = 0.5): { map: THREE.DataTexture; normal: THREE.DataTexture } {
  const h = new Float32Array(n * n), a = new Uint8Array(n * n * 4), b = new Uint8Array(n * n * 4), o = new Float32Array(4);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { f(x / n, y / n, o); h[i] = o[0]; a[i * 4] = o[1] * 255; a[i * 4 + 1] = o[2] * 255; a[i * 4 + 2] = o[3] * 255; a[i * 4 + 3] = 255; }
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const dx = (h[y * n + ((x + n - 1) % n)] - h[y * n + ((x + 1) % n)]) * bump, dy = (h[((y + n - 1) % n) * n + x] - h[((y + 1) % n) * n + x]) * bump, l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
    b[i * 4] = (dx * l * 0.5 + 0.5) * 255; b[i * 4 + 1] = (dy * l * 0.5 + 0.5) * 255; b[i * 4 + 2] = (l * 0.5 + 0.5) * 255; b[i * 4 + 3] = 255;
  }
  const mk = (d: Uint8Array<ArrayBuffer>, srgb: boolean) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.repeat.setScalar(repeat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: mk(a, true), normal: mk(b, false) };
}
/** cheap hash for patterns, 0..1 */
export const h2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------------------------------------ fireworks
const N_BURST = 7;
/** Bursts of sparks in the sky, one draw call. */
export class Fireworks {
  readonly mesh: THREE.Mesh; private b = Array.from({ length: N_BURST }, () => new THREE.Vector4(0, 0, 0, 99)); private c = Array.from({ length: N_BURST }, () => new THREE.Vector4(1, 1, 1, 1)); private next = 0; private geo = new THREE.InstancedBufferGeometry();
  constructor(per = 64, seed = 3) {
    const r = rng(seed), n = per * N_BURST, d = new Float32Array(n * 3), q = new Float32Array(n * 2), p = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < n; i++) { const z = r() * 2 - 1, a = r() * 6.283, w = Math.sqrt(1 - z * z), k = 0.82 + 0.18 * r(); d.set([Math.cos(a) * w * k, Math.sin(a) * w * k, z * k], i * 3); q.set([Math.floor(i / per), r()], i * 2); }
    this.geo.setAttribute('position', p.attributes.position); this.geo.setIndex(p.index); this.geo.setAttribute('aDir', new THREE.InstancedBufferAttribute(d, 3)); this.geo.setAttribute('aId', new THREE.InstancedBufferAttribute(q, 2)); this.geo.instanceCount = n;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uB: { value: this.b }, uC: { value: this.c } },
      vertexShader: `attribute vec3 aDir; attribute vec2 aId; uniform vec4 uB[${N_BURST}]; uniform vec4 uC[${N_BURST}]; varying vec2 vUv; varying vec3 vC;
void main() { int i = int(aId.x + 0.5); vec4 b = uB[i], c = uC[i]; float a = b.w; vUv = position.xy * 2.0; vec3 p = b.xyz + aDir * c.w * (1.0 - exp(-a * 3.4)) - vec3(0.0, 0.55 * a * a * c.w * 0.4, 0.0);
  float life = clamp(1.0 - a / (1.1 + aId.y * 0.6), 0.0, 1.0); vC = mix(vec3(1.6), c.rgb * 1.7, smoothstep(0.0, 0.25, a)) * life * (0.55 + 0.45 * step(0.35, fract(a * 9.0 + aId.y * 7.0)) + smoothstep(0.5, 0.0, a));
  vec4 mv = modelViewMatrix * vec4(p, 1.0); mv.xy += position.xy * c.w * 0.1 * life; gl_Position = life <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv; }`,
      fragmentShader: 'varying vec2 vUv; varying vec3 vC; void main() { float d = max(0.0, 1.0 - length(vUv)); gl_FragColor = vec4(vC * d * d * 1.6, 1.0); }',
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -1; this.mesh.visible = false;
  }
  fire(x: number, y: number, z: number, color: number, radius = 2.2, delay = 0): void { const i = this.next++ % N_BURST, c = new THREE.Color(color); this.b[i].set(x, y, z, -delay); this.c[i].set(c.r, c.g, c.b, radius); this.mesh.visible = true; }
  /** brightness of the youngest burst, to light up clouds or roofs */
  update(dt: number): number { let k = 0, on = false; for (const b of this.b) { b.w += dt; if (b.w < 1.8) on = true; if (b.w >= 0 && b.w < 0.5) k = Math.max(k, 1 - b.w * 2); if (b.w < 0) b.setW(b.w); } this.mesh.visible = on; return k; }
}

// ------------------------------------------------------------------------------------------------ furniture of several stages
export function barrel(b: Batch, x: number, y: number, z: number, s: number, color: number, m0?: THREE.Matrix4): void {
  const m = M(x, y, z, 0, x * 3, 0, s), q = (g: THREE.BufferGeometry, c: number, w: THREE.Matrix4) => b.add(g, c, (m0 ?? m).clone().multiply(w), { shade: 0.6 });
  q(new THREE.LatheGeometry([[0, 0], [0.25, 0], [0.31, 0.2], [0.33, 0.4], [0.31, 0.6], [0.25, 0.8], [0, 0.8]].map((p) => new THREE.Vector2(p[0], p[1])), 14), color, M()); for (const [h, r] of [[0.12, 0.293], [0.28, 0.327], [0.52, 0.327], [0.68, 0.293]]) q(new THREE.CylinderGeometry(r, r, 0.05, 14, 1, true), 0x2a2c48, M(0, h, 0));
}
/** Wooden box made of planks. */
export function plankBox(b: Batch, w: number, h: number, d: number, color: number, m: THREE.Matrix4, r: () => number, rows = 3): void {
  b.add(rbox(w * 0.96, h * 0.96, d * 0.96, 0.02), mixHex(color, 0x000000, 0.55), m); const t = 0.035;
  for (let i = 0; i < rows; i++) { const y = (-0.5 + (i + 0.5) / rows) * h, c = mixHex(color, 0x1a0f0a, r() * 0.35), k = h / rows - 0.018; b.add(rbox(w, k, t, 0.01), c, m.clone().multiply(M(0, y, d / 2))); b.add(rbox(t, k, d, 0.01), c, m.clone().multiply(M(w / 2, y, 0))); b.add(rbox(t, k, d, 0.01), c, m.clone().multiply(M(-w / 2, y, 0))); }
  for (const q of [-1, 1]) b.add(rbox(0.07, h * 1.02, t * 1.4, 0.01), mixHex(color, 0x1a0f0a, 0.25), m.clone().multiply(M(q * (w / 2 - 0.05), 0, d / 2 + 0.012)));
}

// ------------------------------------------------------------------------------------------------ tools of violence
/** Toy-like tools in the xy plane, centred, 0.6 to 0.9 m long, upright. For walls, shelves, barrels and crates. */
export type Tool = 'pan' | 'saw' | 'axe' | 'bat' | 'plunger' | 'hammer' | 'cane' | 'brush' | 'sword' | 'fish' | 'shovel' | 'pin' | 'handsaw' | 'wrench' | 'mace' | 'fork';
export function tool(b: Batch, kind: Tool, m: THREE.Matrix4, o?: AddOpts): void {
  const p = (g: THREE.BufferGeometry, c: number, q: THREE.Matrix4 = M()) => b.add(g, c, m.clone().multiply(q), o), WOOD = 0x9a6436, STEEL = 0xa9b4cc, DARK = 0x2a2c3a, grip = (l: number, y: number, c = WOOD, r = 0.026) => p(cyl(r, r * 1.15, l, 8), c, M(0, y, 0));
  if (kind === 'pan') { p(lathe([[0, -0.03], [0.17, -0.03], [0.21, 0.035], [0.2, 0.04], [0.165, -0.01], [0, -0.01]], 18).rotateX(Math.PI / 2), 0x33364a, M(0, -0.14, 0)); p(rbox(0.055, 0.36, 0.03, 0.012), 0x1d1f2b, M(0, 0.24, 0)); p(new THREE.TorusGeometry(0.03, 0.01, 5, 10), STEEL, M(0, 0.44, 0)); }
  else if (kind === 'saw') { p(rbox(0.3, 0.26, 0.17, 0.04), 0xff6a1c, M(0, 0.24, 0)); p(rbox(0.2, 0.1, 0.18, 0.03), DARK, M(-0.02, 0.35, 0)); p(new THREE.TorusGeometry(0.11, 0.024, 6, 14, Math.PI), DARK, M(0.02, 0.37, 0)); p(rbox(0.115, 0.5, 0.03, 0.014), STEEL, M(0, -0.14, 0)); p(cyl(0.057, 0.057, 0.03, 12).rotateX(Math.PI / 2), STEEL, M(0, -0.39, 0)); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) p(rbox(0.035, 0.035, 0.035, 0.006), DARK, M(s * 0.065, 0.04 - i * 0.07, 0, 0, 0, 0.5)); p(cyl(0.045, 0.045, 0.02, 10).rotateX(Math.PI / 2), 0xffe14a, M(0.07, 0.24, 0.09)); }
  else if (kind === 'axe') { grip(0.78, 0); p(extrude([[-0.05, 0.16], [0.09, 0.17], [0.24, 0.27], [0.27, 0.06], [0.24, -0.13], [0.09, -0.02], [-0.05, -0.01]], 0.045, 0.012), 0xc8323c, M(0, 0.24, 0)); p(extrude([[0.2, 0.25], [0.25, 0.29], [0.29, 0.07], [0.25, -0.16], [0.2, -0.11]], 0.03, 0.008), 0xd5ddf0, M(0, 0.24, 0)); }
  else if (kind === 'bat') { p(lathe([[0.028, -0.4], [0.045, -0.39], [0.026, -0.34], [0.034, -0.1], [0.066, 0.2], [0.068, 0.36], [0.04, 0.42], [0, 0.43]], 12), 0xb8804a); p(cyl(0.03, 0.033, 0.17, 10), 0x8c1c2c, M(0, -0.27, 0)); for (let i = 0; i < 7; i++) { const a = i * 2.4; p(cyl(0.007, 0.004, 0.17, 4).rotateX(Math.PI / 2), STEEL, M(0, 0.12 + i * 0.04, 0, 0, a)); } }
  else if (kind === 'plunger') { grip(0.56, 0.12); p(lathe([[0.15, 0], [0.16, 0.02], [0.12, 0.1], [0.055, 0.15], [0.03, 0.17]], 14), 0xc2283a, M(0, -0.3, 0)); }
  else if (kind === 'hammer') { grip(0.72, -0.04); p(rbox(0.34, 0.17, 0.17, 0.035), 0x5a6282, M(0, 0.32, 0)); for (const s of [-1, 1]) p(rbox(0.03, 0.15, 0.15, 0.01), 0xffc93c, M(s * 0.13, 0.32, 0)); }
  else if (kind === 'cane') { const pts: P3[] = [[0, -0.42, 0], [0, 0.18, 0], [0.03, 0.31, 0], [0.13, 0.38, 0], [0.24, 0.33, 0], [0.27, 0.22, 0]]; p(tube(pts, 0.045, 20, 8), 0xe8e4ea); const c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.35); for (let i = 1; i < 12; i++) { const q = c.getPointAt(i / 12.2), t = c.getTangentAt(i / 12.2); p(cyl(0.048, 0.048, 0.034, 8), 0xd8243a, M(q.x, q.y, 0, 0, 0, -Math.atan2(t.x, t.y) + 0.35)); } }
  else if (kind === 'brush') { grip(0.42, 0.18, 0xf0f2ff, 0.018); p(cyl(0.07, 0.07, 0.2, 10), 0x58c8e8, M(0, -0.12, 0)); for (let i = 0; i < 14; i++) p(rbox(0.16, 0.012, 0.012, 0.003), 0xd8f4ff, M(0, -0.21 + i * 0.014, 0, 0, i * 0.9)); }
  else if (kind === 'sword') { p(extrude([[-0.05, 0], [0.05, 0], [0.045, 0.5], [0, 0.6], [-0.045, 0.5]], 0.018, 0.01), 0x9fe0ff, M(0, -0.16, 0)); p(rbox(0.28, 0.05, 0.06, 0.015), 0xffc93c, M(0, -0.18, 0)); p(cyl(0.024, 0.024, 0.18, 8), 0x6a2a4a, M(0, -0.29, 0)); p(sph(0.042, 8, 6), 0xff4a5a, M(0, -0.4, 0)); }
  else if (kind === 'fish') { p(sph(0.15, 14, 9), 0x7fa6c8, M(0, 0.03, 0, 0, 0, 0, 0.78, 1.95, 0.48)); p(extrude([[0, 0], [0.13, -0.17], [0, -0.1], [-0.13, -0.17]], 0.02, 0.01), 0x5a86b0, M(0, -0.22, 0)); for (const s of [-1, 1]) p(sph(0.028, 8, 6), 0xf0f4ff, M(s * 0.055, 0.2, 0.05)); p(rbox(0.05, 0.012, 0.02, 0.004), 0x1a2038, M(0, 0.28, 0.04)); p(extrude([[0.1, 0.08], [0.19, 0], [0.1, -0.08]], 0.015, 0.006), 0x5a86b0); }
  else if (kind === 'shovel') { grip(0.62, 0.12); p(rbox(0.17, 0.04, 0.04, 0.012), DARK, M(0, 0.44, 0)); p(extrude([[-0.13, 0.12], [0.13, 0.12], [0.13, -0.12], [0, -0.22], [-0.13, -0.12]], 0.025, 0.01), 0x8794b8, M(0, -0.24, 0)); }
  else if (kind === 'pin') { p(cyl(0.065, 0.065, 0.42, 12), 0xc8945a); for (const s of [-1, 1]) { p(cyl(0.024, 0.024, 0.14, 8), 0xa03040, M(0, s * 0.28, 0)); p(sph(0.032, 8, 6), 0xa03040, M(0, s * 0.35, 0)); } }
  else if (kind === 'handsaw') { p(extrude([[-0.02, -0.4], [0.05, -0.4], [0.16, 0.16], [-0.02, 0.16]], 0.012, 0.004), STEEL); for (let i = 0; i < 12; i++) p(new THREE.ConeGeometry(0.018, 0.035, 4), STEEL, M(-0.028, -0.38 + i * 0.045, 0, 0, 0, Math.PI / 2)); p(extrude([[-0.04, 0], [0.18, 0], [0.2, 0.2], [0.02, 0.24]], 0.045, 0.015, [[[0.03, 0.05], [0.05, 0.17], [0.14, 0.15], [0.13, 0.05]]]), 0xc87a34, M(0, 0.15, 0)); }
  else if (kind === 'wrench') { p(rbox(0.07, 0.5, 0.035, 0.012), 0x8a97bc); p(extrude([[-0.1, 0], [0.1, 0], [0.12, 0.12], [0.07, 0.19], [0.045, 0.08], [-0.045, 0.08], [-0.07, 0.19], [-0.12, 0.12]], 0.04, 0.01), 0x8a97bc, M(0, 0.23, 0)); p(new THREE.TorusGeometry(0.065, 0.028, 6, 12), 0x8a97bc, M(0, -0.29, 0)); }
  else if (kind === 'mace') { grip(0.5, -0.14, 0x5a3428); p(new THREE.TorusGeometry(0.035, 0.01, 4, 8), STEEL, M(0, 0.14, 0)); p(sph(0.14, 14, 10), 0xd02a4a, M(0, 0.29, 0)); for (let i = 0; i < 12; i++) { const y = 1 - (i + 0.5) / 6, r = Math.sqrt(1 - y * y), a = i * 2.4; p(new THREE.ConeGeometry(0.024, 0.08, 5).translate(0, 0.17, 0), 0xe0e6f8, M(0, 0.29, 0).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))))); } p(cyl(0.035, 0.035, 0.05, 8), 0xffc93c, M(0, 0.44, 0)); }
  else { grip(0.5, 0.16, 0x6a4a30); for (const x of [-0.09, 0, 0.09]) p(cyl(0.012, 0.006, 0.3, 5), STEEL, M(x, -0.26, 0)); p(rbox(0.22, 0.03, 0.03, 0.01), STEEL, M(0, -0.1, 0)); }
}
/** Can with a coloured band; box with a label from the atlas is done by the stages themselves. */
export function can(b: Batch, x: number, y: number, z: number, r: number, h: number, color: number, lid = 0xaab4cc): void { b.add(cyl(r, r, h, 14), color, M(x, y + h / 2, z)); for (const q of [0.02, h - 0.02]) b.add(cyl(r * 1.05, r * 1.05, 0.025, 14), lid, M(x, y + q, z)); b.add(cyl(r * 0.88, r * 0.88, 0.01, 14), mixHex(lid, 0x10142a, 0.3), M(x, y + h, z)); }

/** Ball with a face that looks at the fight and hops: peas, baubles, snowballs. */
export function critter(b: Batch, x: number, y: number, z: number, R: number, color: number, r: () => number, mood?: FigOpts['mood'], sway = 1): void {
  const an: P4 = [x, y - R, z, sway + 0.02 + r() * 0.96], m = M(x, y, z, 0, (r() - 0.5) * 0.4); b.add(lump(R, r, 0.04, 16, 11), color, m, { anim: an, head: 0.8, shade: 0.5 });
  if (mood) face((g, c, q) => b.add(g, c, m.clone().multiply(q), { anim: an, head: 0.8 }), 0, R, mood, R / 0.26);
}
/** Bends a flat label around a can or tub of radius R (the label faces +z and touches the wall). */
export function bend(g: THREE.BufferGeometry, R: number): THREE.BufferGeometry { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / R; p.setXYZ(i, Math.sin(a) * R, p.getY(i), Math.cos(a) * R); } g.computeVertexNormals(); return g; }
/** Cluster of six-sided ice crystals growing from a point; dir turns the whole cluster. */
export function crystals(b: Batch, x: number, y: number, z: number, s: number, n: number, color: number, rnd: () => number, rz = 0, rx = 0): void {
  const base = M(x, y, z, rx, 0, rz); for (let i = 0; i < n; i++) { const a = rnd() * 6.28, t = (i ? 0.25 + rnd() * 0.65 : 0.05), h = s * (1 - t * 0.6) * (0.7 + rnd() * 0.5), w = h * (0.13 + rnd() * 0.06); const g = new THREE.CylinderGeometry(w * 0.62, w, h * 0.8, 6).translate(0, h * 0.4, 0), tip = new THREE.ConeGeometry(w * 0.62, h * 0.26, 6).translate(0, h * 0.93, 0), m = base.clone().multiply(M(Math.cos(a) * s * 0.22 * t, -0.04, Math.sin(a) * s * 0.22 * t, Math.sin(a) * t * 0.85, 0, -Math.cos(a) * t * 0.85)), c = mixHex(color, 0xffffff, rnd() * 0.25); b.add(g.toNonIndexed(), c, m, { shade: 0.45 }); b.add(tip.toNonIndexed(), mixHex(c, 0xffffff, 0.3), m); }
}
