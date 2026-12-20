// Shared helpers of all stages: geometry, batches with baked light, materials, signs, glows, particles. Crowds, light chains,
// smoke, snow and sky are in kit.ts.
//
// The idea: almost everything static goes into a few merged meshes ("batches") with vertex colours. Static lamps are
// baked into a per-vertex light attribute that is added as emissive (albedo x light), so a stage can have dozens of
// coloured light pools for the price of none. Real lights are only the key light, a hemisphere and up to three extras.
import '@fontsource/anton/latin-400.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/sedgwick-ave-display/latin-400.css';
import * as THREE from 'three';

const _c = new THREE.Color(), _nm = new THREE.Matrix3();
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

/** Transform matrix from position, euler angles and scale. */
export function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.Matrix4 {
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
}

// ------------------------------------------------------------------------------------------------ geometry
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
let BOX_I: number[] | null = null;
/** Faces, edges and corners of a chamfered box. Vertex = corner (3 bits) x 3 + axis of the face it belongs to. */
function boxIndex(): number[] {
  if (BOX_I) return BOX_I;
  const out: number[] = [], id = (k: number, a: number) => k * 3 + a;
  const at = (i: number, q: number) => ((Math.floor(i / 3) >> q) & 1 ? 1 : -1) * (i % 3 === q ? 1 : 0.8);
  const tri = (a: number, b: number, c: number) => {
    const u = [0, 1, 2].map((q) => at(b, q) - at(a, q)), v = [0, 1, 2].map((q) => at(c, q) - at(a, q));
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * at(a, 0) + n[1] * at(a, 1) + n[2] * at(a, 2) < 0) out.push(a, c, b); else out.push(a, b, c);
  };
  const quad = (a: number, b: number, c: number, d: number) => { tri(a, b, c); tri(a, c, d); };
  for (let a = 0; a < 3; a++) {
    const u = 1 << ((a + 1) % 3), v = 1 << ((a + 2) % 3), w = 1 << a;
    for (const s of [0, w]) quad(id(s, a), id(s | u, a), id(s | u | v, a), id(s | v, a));
    for (const s of [0, u]) for (const t of [0, v]) quad(id(s | t, (a + 1) % 3), id(s | t | w, (a + 1) % 3), id(s | t | w, (a + 2) % 3), id(s | t, (a + 2) % 3));
  }
  for (let k = 0; k < 8; k++) tri(id(k, 0), id(k, 1), id(k, 2));
  return (BOX_I = out);
}
/** Chamfered box, origin in the centre. 24 vertices that carry the normals of the six faces, so the edges look rounded. */
export function rbox(w: number, h: number, d: number, r = 0.03): THREE.BufferGeometry {
  const c = Math.min(r, w * 0.49, h * 0.49, d * 0.49), H = [w / 2, h / 2, d / 2], pos = new Float32Array(72), nor = new Float32Array(72), uv = new Float32Array(48);
  for (let k = 0, i = 0; k < 8; k++) for (let a = 0; a < 3; a++, i++) {
    for (let q = 0; q < 3; q++) { const s = (k >> q) & 1 ? 1 : -1; pos[i * 3 + q] = s * (H[q] - (q === a ? 0 : c)); nor[i * 3 + q] = q === a ? s : 0; }
    const U = a === 0 ? 2 : 0, V = a === 1 ? 2 : 1; uv[i * 2] = pos[i * 3 + U] / (2 * H[U]) + 0.5; uv[i * 2 + 1] = pos[i * 3 + V] / (2 * H[V]) + 0.5;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(boxIndex()); return g;
}
/** box standing on y = 0 */
export const crate = (w: number, h: number, d: number, r = 0.03) => rbox(w, h, d, r).translate(0, h / 2, 0);
export const cyl = (rTop: number, rBot: number, h: number, seg = 12, open = false) => new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);
/** cylinder standing on y = 0 */
export const post = (rTop: number, rBot: number, h: number, seg = 10) => new THREE.CylinderGeometry(rTop, rBot, h, seg).translate(0, h / 2, 0);
export const sph = (r: number, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
export const plane = (w: number, h: number, sw = 1, sh = 1) => new THREE.PlaneGeometry(w, h, sw, sh);
/** horizontal plane facing up */
export const ground = (w: number, d: number, sw = 1, sd = 1) => new THREE.PlaneGeometry(w, d, sw, sd).rotateX(-Math.PI / 2);
export const lathe = (pts: [number, number][], seg = 16) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
export function tube(pts: [number, number, number][], r: number, seg = 16, radial = 6, closed = false): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed, 'catmullrom', 0.35);
  return new THREE.TubeGeometry(curve, seg, r, radial, closed);
}
/** flat shape in the xy plane, extruded along z (centred), with a bevel */
export function extrude(pts: [number, number][], depth: number, bevel = 0.02, holes: [number, number][][] = []): THREE.ExtrudeGeometry {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  for (const h of holes) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 });
  return g.translate(0, 0, -depth / 2);
}
/** light cone for fake volumetric shafts: bright at the top (y = 0), black at the bottom (y = -h) */
export function shaft(rTop: number, rBot: number, h: number, seg = 14): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 3, true).translate(0, -h / 2, 0);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = 1 + p.getY(i) / h, k = t * t; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// ------------------------------------------------------------------------------------------------ batches
export interface BakeLight {
  x: number; y: number; z: number; color: number; power: number; radius: number;
  /** spot: direction and cosine of the half angle */
  dir?: [number, number, number]; cone?: number;
}
export interface AddOpts {
  /** brightness at the lowest point of the piece (fake ambient occlusion towards the ground), 1 = off */
  shade?: number;
  /** self-lit: colour is multiplied by this, baking does not touch the piece (above 1 it blooms) */
  glow?: number;
  /** moving figure: base x, y, z and phase 0..1 (whole numbers added to the phase make it sway more); belts use x */
  anim?: [number, number, number, number];
  /** this piece is (part of) the head and turns to the fight, 1 = completely */
  head?: number;
  /** this piece is an arm: angle in radians when raised, shoulder relative to the base */
  arm?: [number, number, number];
  /** do not dispose the source geometry */
  keep?: boolean;
}

/** Collects geometry with vertex colours and builds one mesh from it. */
export class Batch {
  // typed arrays that double when they are full: much faster than pushing millions of numbers
  private cap = 512; private icap = 1024; private n = 0; private ni = 0; private baked = false; private hasAnim = false;
  private pos = new Float32Array(512 * 3); private nor = new Float32Array(512 * 3); private uv = new Float32Array(512 * 2); private col = new Float32Array(512 * 3);
  private glow = new Float32Array(512); private light = new Float32Array(0); private anim = new Float32Array(0); private arm = new Float32Array(0); private idx = new Uint32Array(1024);

  get tris(): number { return this.ni / 3; }
  private room(v: number, i: number): void {
    const more = (a: Float32Array<ArrayBuffer>, k: number) => { const b = new Float32Array(this.cap * k); b.set(a); return b; };
    if (this.n + v > this.cap) { while (this.n + v > this.cap) this.cap *= 2; this.pos = more(this.pos, 3); this.nor = more(this.nor, 3); this.uv = more(this.uv, 2); this.col = more(this.col, 3); this.glow = more(this.glow, 1); if (this.hasAnim) { this.anim = more(this.anim, 4); this.arm = more(this.arm, 4); } }
    if (this.ni + i > this.icap) { while (this.ni + i > this.icap) this.icap *= 2; const b = new Uint32Array(this.icap); b.set(this.idx); this.idx = b; }
  }

  add(g: THREE.BufferGeometry, color: number | null, m?: THREE.Matrix4, o?: AddOpts): this {
    const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute | undefined, U = g.attributes.uv as THREE.BufferAttribute | undefined, C = g.attributes.color as THREE.BufferAttribute | undefined, I = g.index;
    const cnt = P.count, base = this.n, ic = I ? I.count : cnt; this.room(cnt, ic);
    if (color !== null) _c.setHex(color); else _c.setRGB(1, 1, 1);
    const r = _c.r, gr = _c.g, b = _c.b, e = m?.elements, p = P.array, q = N?.array, u = U?.array, c = C?.array, pos = this.pos, nor = this.nor, uv = this.uv, col = this.col;
    const ne = m ? _nm.getNormalMatrix(m).elements : null;
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0, j = base * 3, k = base * 2; i < cnt; i++, j += 3, k += 2) {
      const a = i * 3, x = p[a], y = p[a + 1], z = p[a + 2];
      if (e) { pos[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } else { pos[j] = x; pos[j + 1] = y; pos[j + 2] = z; }
      const h = pos[j + 1]; if (h < y0) y0 = h; if (h > y1) y1 = h;
      if (q) {
        let nx = q[a], ny = q[a + 1], nz = q[a + 2];
        if (ne) { const tx = ne[0] * nx + ne[3] * ny + ne[6] * nz, ty = ne[1] * nx + ne[4] * ny + ne[7] * nz, tz = ne[2] * nx + ne[5] * ny + ne[8] * nz, l = 1 / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1); nx = tx * l; ny = ty * l; nz = tz * l; }
        nor[j] = nx; nor[j + 1] = ny; nor[j + 2] = nz;
      } else { nor[j] = 0; nor[j + 1] = 1; nor[j + 2] = 0; }
      if (u) { uv[k] = u[i * 2]; uv[k + 1] = u[i * 2 + 1]; }
      if (c) { col[j] = r * c[a]; col[j + 1] = gr * c[a + 1]; col[j + 2] = b * c[a + 2]; } else { col[j] = r; col[j + 1] = gr; col[j + 2] = b; }
    }
    this.glow.fill(o?.glow ?? 0, base, base + cnt);
    if (o?.anim || this.hasAnim) {
      if (!this.hasAnim) { this.hasAnim = true; this.anim = new Float32Array(this.cap * 4); this.arm = new Float32Array(this.cap * 4); }
      const A = o?.anim, R = o?.arm, H = o?.head ?? 0;
      if (A) for (let i = base * 4; i < (base + cnt) * 4; i += 4) { this.anim[i] = A[0]; this.anim[i + 1] = A[1]; this.anim[i + 2] = A[2]; this.anim[i + 3] = A[3]; if (R) { this.arm[i + 1] = R[0]; this.arm[i + 2] = R[1]; this.arm[i + 3] = R[2]; } else this.arm[i] = H; }
    }
    if (o?.shade !== undefined && y1 > y0) for (let j = base * 3; j < (base + cnt) * 3; j += 3) { const k = o.shade + (1 - o.shade) * ((pos[j + 1] - y0) / (y1 - y0)); col[j] *= k; col[j + 1] *= k; col[j + 2] *= k; }
    const s = m && m.determinant() < 0 ? 1 : 0, idx = this.idx, t = I?.array; let w = this.ni;
    for (let i = 0; i < ic; i += 3, w += 3) { idx[w] = base + (t ? t[i] : i); idx[w + 1 + s] = base + (t ? t[i + 1] : i + 1); idx[w + 2 - s] = base + (t ? t[i + 2] : i + 2); }
    this.n += cnt; this.ni += ic;
    if (!o?.keep) g.dispose();
    return this;
  }

  /** Bake static lamps into the vertices. ambient / sky: [colour, power]; sky is weighted by how much a face looks up.
   *  suns: light from far away as [x, y, z of the direction it comes from, colour, power] */
  bake(lights: BakeLight[], ambient?: [number, number], sky?: [number, number], wrap = 0.35, suns: [number, number, number, number, number][] = []): this {
    this.baked = true;
    const SU = suns.map((l) => { const n = Math.hypot(l[0], l[1], l[2]); _c.setHex(l[3]); return [l[0] / n, l[1] / n, l[2] / n, _c.r * l[4], _c.g * l[4], _c.b * l[4]]; });
    const L = lights.map((l) => { _c.setHex(l.color); return { ...l, r: _c.r * l.power, g: _c.g * l.power, b: _c.b * l.power }; });
    let ar = 0, ag = 0, ab = 0, sr = 0, sg = 0, sb = 0;
    if (ambient) { _c.setHex(ambient[0]); ar = _c.r * ambient[1]; ag = _c.g * ambient[1]; ab = _c.b * ambient[1]; }
    if (sky) { _c.setHex(sky[0]); sr = _c.r * sky[1]; sg = _c.g * sky[1]; sb = _c.b * sky[1]; }
    const P = this.pos, N = this.nor, O = (this.light = new Float32Array(this.n * 3)), G = this.glow;
    for (let i = 0, j = 0; i < this.n; i++, j += 3) {
      if (G[i] > 0) continue;
      const up = N[j + 1] * 0.5 + 0.5;
      let r = ar + sr * up, g = ag + sg * up, b = ab + sb * up;
      for (const l of SU) { const k = (N[j] * l[0] + N[j + 1] * l[1] + N[j + 2] * l[2] + wrap) / (1 + wrap); if (k > 0) { r += l[3] * k; g += l[4] * k; b += l[5] * k; } }
      for (const l of L) {
        const dx = l.x - P[j], dy = l.y - P[j + 1], dz = l.z - P[j + 2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= l.radius * l.radius) continue;
        const d = Math.sqrt(d2) || 1e-4;
        let k = (N[j] * dx + N[j + 1] * dy + N[j + 2] * dz) / d;
        k = (k + wrap) / (1 + wrap); if (k <= 0) continue;
        const f = 1 - d2 / (l.radius * l.radius); k *= f * f;
        if (l.dir && l.cone !== undefined) {
          const c = -(dx * l.dir[0] + dy * l.dir[1] + dz * l.dir[2]) / d;
          if (c <= l.cone) continue;
          const t = Math.min(1, (c - l.cone) / ((1 - l.cone) * 0.6)); k *= t * t * (3 - 2 * t);
        }
        r += l.r * k; g += l.g * k; b += l.b * k;
      }
      O[j] = r; O[j + 1] = g; O[j + 2] = b;
    }
    return this;
  }

  private geometry(lit: boolean): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.n, light = this.baked ? this.light : new Float32Array(n * 3).fill(lit ? 0 : 1), cut = (a: Float32Array, k: number) => new THREE.BufferAttribute(a.slice(0, n * k), k);
    for (let i = 0; i < n; i++) { const k = this.glow[i]; if (k > 0) light[i * 3] = light[i * 3 + 1] = light[i * 3 + 2] = k; }
    g.setAttribute('position', cut(this.pos, 3)); g.setAttribute('normal', cut(this.nor, 3)); g.setAttribute('uv', cut(this.uv, 2)); g.setAttribute('color', cut(this.col, 3));
    g.setAttribute('aLight', new THREE.BufferAttribute(light, 3));
    if (this.hasAnim) { g.setAttribute('aAnim', cut(this.anim, 4)); g.setAttribute('aArm', cut(this.arm, 4)); }
    const I = this.idx.subarray(0, this.ni); g.setIndex(new THREE.BufferAttribute(n > 65535 ? I.slice() : new Uint16Array(I), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    this.pos = this.nor = this.uv = this.col = this.glow = this.light = this.anim = this.arm = new Float32Array(0); this.idx = new Uint32Array(0); this.n = this.ni = 0; this.cap = this.icap = 1;
    return g;
  }

  /** Mesh for a material from litMat(): real lights + baked light as emissive. */
  lit(material: THREE.Material, shadow: 'cast' | 'receive' | 'both' | 'none' = 'receive'): THREE.Mesh {
    const m = new THREE.Mesh(this.geometry(true), material);
    m.castShadow = shadow === 'cast' || shadow === 'both'; m.receiveShadow = shadow === 'receive' || shadow === 'both';
    return m;
  }
  /** Mesh for a material from unlitMat(): colour x baked light, no real lights. */
  unlit(material: THREE.Material): THREE.Mesh {
    return new THREE.Mesh(this.geometry(false), material);
  }
}

// ------------------------------------------------------------------------------------------------ materials
/** Uniforms of animated crowds (see AddOpts.anim / head / arm). look.x = where the heads look, jerk = some look at another x;
 *  at = place and strength of a local excitement. */
export interface CrowdU { time: { value: number }; excite: { value: number }; arm: { value: number }; look: { value: THREE.Vector3 }; at: { value: THREE.Vector2 } }
export const crowdU = (): CrowdU => ({ time: { value: 0 }, excite: { value: 0 }, arm: { value: 1 }, look: { value: new THREE.Vector3() }, at: { value: new THREE.Vector2() } });
/** x = where something hit the ground, y = strength, z = time */
export interface ShakeU { value: THREE.Vector3 }
/** conveyor belt: pieces with AddOpts.anim run along x and start again: x = start, y = length, z = way so far in metres */
export interface BeltU { value: THREE.Vector3 }

const VERT_DECL = /* glsl */ `
varying vec3 sbP; varying vec3 sbN; attribute vec3 aLight; varying vec3 sbL;
#if defined(SB_CROWD) || defined(SB_BELT)
attribute vec4 aAnim; attribute vec4 aArm;
#endif
#ifdef SB_CROWD
uniform float uCrowdTime, uCrowdExcite, uCrowdArm; uniform vec3 uCrowdLook; uniform vec2 uCrowdAt;
#endif
#ifdef SB_SHAKE
uniform vec3 uShake;
#endif
#ifdef SB_BELT
uniform vec3 uBelt;
#endif`;
const VERT_MOVE = /* glsl */ `
sbL = aLight; sbN = normalize(mat3(modelMatrix) * normal);
#ifdef SB_CROWD
if (aAnim.w > 0.0) {
  float ph = fract(aAnim.w), amp = 1.0 + floor(aAnim.w), t = uCrowdTime;
  vec3 q = transformed - aAnim.xyz;
  float ex = clamp(uCrowdExcite + uCrowdAt.y * exp(-pow((aAnim.x - uCrowdAt.x) / 2.3, 2.0)), 0.0, 1.5);
  if (aArm.y != 0.0) {
    float burst = smoothstep(0.1, 0.6, sin(t * 0.5 + ph * 6.283)), wv = 0.5 + 0.5 * sin(t * (5.0 + ph * 3.0) + ph * 20.0);
    float a = aArm.y * mix(burst * (0.5 + 0.5 * wv) * uCrowdArm, 0.75 + 0.35 * wv, min(ex, 1.0)), c = cos(a), n = sin(a);
    vec2 r = q.xy - aArm.zw; q.xy = aArm.zw + vec2(r.x * c - r.y * n, r.x * n + r.y * c);
  }
  if (aArm.x > 0.0) {
    float lx = mix(uCrowdLook.x, uCrowdLook.y, step(ph, 0.45) * uCrowdLook.z);
    float w = aArm.x * (clamp(atan(lx - aAnim.x, 0.8 - aAnim.z), -1.1, 1.1) + 0.22 * sin(t * 0.37 + ph * 17.0) * (1.0 - min(ex, 1.0)));
    float c = cos(w), n = sin(w); q.xz = vec2(q.x * c + q.z * n, q.z * c - q.x * n);
  }
  float hop = abs(sin(t * (5.5 + fract(ph * 5.3) * 2.5) + ph * 9.0)), sq = ex * (hop - 0.5) * 0.13;
  q.y *= 1.0 + sq; q.xz *= 1.0 - sq * 0.5;
  float sway = amp * 0.035 * sin(t * (0.9 + ph * 0.5) + ph * 14.0) * (1.0 + 1.2 * ex), c2 = cos(sway), s2 = sin(sway);
  q.xy = vec2(q.x * c2 - q.y * s2, q.x * s2 + q.y * c2);
  q.y += ex * hop * 0.2 + 0.006 * amp * sin(t * (1.6 + ph) + ph * 6.283);
  transformed = aAnim.xyz + q;
}
#endif
#ifdef SB_BELT
transformed.x += mod(aAnim.x + uBelt.z - uBelt.x, uBelt.y) + uBelt.x - aAnim.x;
#endif
#ifdef SB_SHAKE
{
  float f = uShake.y * exp(-pow((transformed.x - uShake.x) / 2.2, 2.0)) * smoothstep(0.02, 0.6, transformed.y) * smoothstep(-8.0, -1.5, transformed.z);
  transformed.y += abs(sin(uShake.z * 27.0 + transformed.x * 2.0)) * 0.07 * f; transformed.x += sin(uShake.z * 43.0 + transformed.z * 3.0) * 0.022 * f;
}
#endif
sbP = (modelMatrix * vec4(transformed, 1.0)).xyz;`;
const FRAG_DECL = /* glsl */ `
varying vec3 sbP; varying vec3 sbN; varying vec3 sbL;
uniform sampler2D tNoise; uniform vec2 uNoise; uniform vec4 uSnow; uniform vec4 uRim; uniform float uGlitter; uniform vec2 uBump; uniform vec3 uSnowCol;
float sbHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`;
const FRAG_COLOR = /* glsl */ `
#ifdef SB_NOISE
{
  vec3 a = abs(sbN); vec2 uv = (a.y > 0.62 ? sbP.xz : (a.x > a.z ? sbP.zy : sbP.xy)) * uNoise.x;
  float n = texture2D(tNoise, uv).r * 0.6 + texture2D(tNoise, uv * 0.21 + 0.37).r * 0.8 + texture2D(tNoise, uv * vec2(0.5, 1.9)).g * 0.6 - 1.0;
  diffuseColor.rgb *= max(0.0, 1.0 + n * uNoise.y);
#ifdef SB_SNOW
  float sn = smoothstep(uSnow.x, uSnow.x + uSnow.y, sbN.y + n * uSnow.z) * uSnow.w;
  diffuseColor.rgb = mix(diffuseColor.rgb, uSnowCol * (1.0 + n * 0.12), sn);
#endif
}
#endif
#ifdef SB_MUL
diffuseColor.rgb *= sbL;
#endif
#ifdef SB_RIM
{
  vec3 v = normalize(cameraPosition - sbP); float f = pow(1.0 - clamp(dot(normalize(sbN), v), 0.0, 1.0), uRim.w) * (0.3 + 0.7 * clamp(sbN.y + 0.45, 0.0, 1.0));
#ifdef SB_MUL
  diffuseColor.rgb += uRim.rgb * f;
#else
  totalEmissiveRadiance += uRim.rgb * f;
#endif
}
#endif`;
const FRAG_NORMAL = /* glsl */ `
#ifdef SB_BUMP
{
  vec2 b = sbP.xz * uBump.x; float e = 0.011, h = texture2D(tNoise, b).r;
  normal = normalize(normal + (viewMatrix * vec4(h - texture2D(tNoise, b + vec2(e, 0.0)).r, 0.0, h - texture2D(tNoise, b + vec2(0.0, e)).r, 0.0)).xyz * uBump.y);
}
#endif`;
const FRAG_EMIT = /* glsl */ `
#ifndef SB_MUL
totalEmissiveRadiance += diffuseColor.rgb * sbL;
#endif
#ifdef SB_GLITTER
{
  vec2 g = sbP.xz * 46.0, c = floor(g); float h = sbHash(c), d = length(cameraPosition - sbP);
  float tw = fract(h * 57.3 + dot(normalize(cameraPosition - sbP), vec3(19.7, 11.1, 13.3)));
  totalEmissiveRadiance += (0.15 + sbL + diffuseColor.rgb) * uGlitter * step(0.972, h) * smoothstep(0.42, 0.05, length(fract(g) - 0.5)) * smoothstep(0.72, 1.0, tw) * smoothstep(13.0, 4.0, d);
}
#endif`;

/** What every stage surface can do in addition to three's materials. */
export interface SurfaceOpts {
  crowd?: CrowdU; shake?: ShakeU; belt?: BeltU;
  /** noiseTex() of kit.ts; breaks up flat colours: repeats per metre and strength */
  noise?: THREE.Texture; noiseScale?: number; noiseAmount?: number;
  /** snow (or frost, dust) on everything that looks up, 0..1; needs noise */
  snow?: number; snowColor?: number; snowFrom?: number;
  /** coloured light on the edges, colour, strength and how narrow it is */
  rim?: number; rimPower?: number; rimNarrow?: number;
  /** sparkling crystals, for floors */
  glitter?: number;
  /** bumps from the noise texture, for floors: repeats per metre and strength */
  bump?: [number, number];
}
function patch(m: THREE.Material, o: SurfaceOpts, mul: boolean): void {
  const d = { ...((m as THREE.MeshStandardMaterial).defines ?? {}) } as Record<string, string>;
  if (mul) d.SB_MUL = ''; if (o.crowd) d.SB_CROWD = ''; if (o.shake) d.SB_SHAKE = ''; if (o.belt) d.SB_BELT = '';
  if (o.noise) { d.SB_NOISE = ''; if (o.snow) d.SB_SNOW = ''; if (o.bump && !mul) d.SB_BUMP = ''; (m as unknown as { sbNoise: THREE.Texture }).sbNoise = o.noise; }
  if (o.rim !== undefined) d.SB_RIM = ''; if (o.glitter && !mul) d.SB_GLITTER = '';
  (m as THREE.MeshStandardMaterial).defines = d;
  const rim = new THREE.Color(o.rim ?? 0).multiplyScalar(o.rimPower ?? 0.5), u: Record<string, THREE.IUniform> = {
    tNoise: { value: o.noise ?? null }, uNoise: { value: new THREE.Vector2(o.noiseScale ?? 0.6, o.noiseAmount ?? 0.35) },
    uSnow: { value: new THREE.Vector4(o.snowFrom ?? 0.5, 0.22, 0.45, o.snow ?? 0) }, uSnowCol: { value: new THREE.Color(o.snowColor ?? 0xb9cdf2) },
    uRim: { value: new THREE.Vector4(rim.r, rim.g, rim.b, o.rimNarrow ?? 3) }, uGlitter: { value: o.glitter ?? 0 }, uBump: { value: new THREE.Vector2(...(o.bump ?? [0.5, 1])) },
  };
  if (o.crowd) { u.uCrowdTime = o.crowd.time; u.uCrowdExcite = o.crowd.excite; u.uCrowdArm = o.crowd.arm; u.uCrowdLook = o.crowd.look; u.uCrowdAt = o.crowd.at; }
  if (o.shake) u.uShake = o.shake; if (o.belt) u.uBelt = o.belt;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${VERT_DECL}`).replace('#include <begin_vertex>', `#include <begin_vertex>${VERT_MOVE}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${FRAG_DECL}`).replace('#include <color_fragment>', `#include <color_fragment>${FRAG_COLOR}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${FRAG_NORMAL}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${FRAG_EMIT}`);
  };
  m.customProgramCacheKey = () => 'stage-b';
}

export interface LitOpts extends SurfaceOpts {
  rough?: number; metal?: number; map?: THREE.Texture | null; roughnessMap?: THREE.Texture | null; normalMap?: THREE.Texture | null; normalScale?: number;
  /** strength of the reflections of the environment map */
  env?: number; side?: THREE.Side; color?: number; flat?: boolean; alphaTest?: number; transparent?: boolean; opacity?: number;
}
/** Standard material with vertex colours and the baked light attribute of Batch.lit(). */
export function litMat(o: LitOpts = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? 0xffffff, vertexColors: true, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide,
    envMapIntensity: o.env ?? 0.35, flatShading: o.flat ?? false, alphaTest: o.alphaTest ?? 0, transparent: o.transparent ?? false, opacity: o.opacity ?? 1,
  });
  if (o.map) m.map = o.map;
  if (o.roughnessMap) m.roughnessMap = o.roughnessMap;
  if (o.normalMap) { m.normalMap = o.normalMap; m.normalScale.setScalar(o.normalScale ?? 1); }
  patch(m, o, false);
  return m;
}
export interface UnlitOpts extends SurfaceOpts { map?: THREE.Texture | null; additive?: boolean; side?: THREE.Side; fog?: boolean; transparent?: boolean; opacity?: number; alphaTest?: number; color?: number }
/** Unlit material: vertex colour x baked light (which may be above 1 and then bloom). */
export function unlitMat(o: UnlitOpts = {}): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({
    color: o.color ?? 0xffffff, vertexColors: true, side: o.side ?? THREE.FrontSide, fog: o.fog ?? !o.additive, transparent: o.transparent ?? !!o.additive,
    opacity: o.opacity ?? 1, alphaTest: o.alphaTest ?? 0,
  });
  if (o.map) m.map = o.map;
  if (o.additive) { m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
  patch(m, o, true);
  return m;
}

/** Key light with the shadow frustum the game expects (about 10 x 6 m around the fighters). */
export function keyLight(parent: THREE.Object3D, color: number, intensity: number, x: number, y: number, z: number): THREE.DirectionalLight {
  const key = new THREE.DirectionalLight(color, intensity);
  key.position.set(x, y, z); key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 6, bottom: -4, near: 0.5, far: 40 });
  parent.add(key, key.target);
  return key;
}

// ------------------------------------------------------------------------------------------------ textures
/** headlines (Anton), small print (Barlow Condensed, weight 800) and handwriting; the files are part of the game */
export const FONT = 'Anton, Impact, "Arial Narrow", "Liberation Sans Narrow", sans-serif';
export const BODY = '"Barlow Condensed", "Arial Narrow", "Liberation Sans Narrow", sans-serif';
export const HAND = '"Sedgwick Ave Display", "Comic Sans MS", "Segoe Print", cursive';
let fontsLoaded = false;
const FACES = ['400 20px Anton', '800 20px "Barlow Condensed"', '400 20px "Sedgwick Ave Display"'];
/** resolves when the signs can be written with the right fonts */
export const fonts: Promise<unknown> = typeof document !== 'undefined' && document.fonts ? Promise.all(FACES.map((f) => document.fonts.load(f))).then(() => { fontsLoaded = true; }, () => { fontsLoaded = true; }) : Promise.resolve();

export interface TextOpts { color?: string; align?: CanvasTextAlign; font?: string; weight?: string; stroke?: string; strokeW?: number; rot?: number; italic?: boolean; spacing?: number }
/** One line of text that shrinks until it fits maxW. (x, y) is the anchor: centre (or left / right) and vertical middle. */
export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, px: number, o: TextOpts = {}): void {
  const font = o.font ?? FONT, pre = `${o.italic ? 'italic ' : ''}${o.weight ?? (font === BODY ? '800' : '400')} `;
  g.save();
  g.translate(x, y); if (o.rot) g.rotate(o.rot);
  g.textAlign = o.align ?? 'center'; g.textBaseline = 'middle';
  g.font = `${pre}${px}px ${font}`;
  const w = g.measureText(s).width;
  if (w > maxW) g.font = `${pre}${Math.max(4, Math.floor(px * maxW / w))}px ${font}`;
  if (o.stroke) { g.lineJoin = 'round'; g.lineWidth = o.strokeW ?? px * 0.16; g.strokeStyle = o.stroke; g.strokeText(s, 0, 0); }
  g.fillStyle = o.color ?? '#fff';
  g.fillText(s, 0, 0);
  g.restore();
}
/** Several centred lines; `sizes` are relative heights per line. Fills the box (x, y, w, h). */
export function textBlock(g: CanvasRenderingContext2D, lines: string[], x: number, y: number, w: number, h: number, o: TextOpts & { sizes?: number[]; colors?: string[] } = {}): void {
  const sizes = lines.map((_, i) => o.sizes?.[i] ?? 1), total = sizes.reduce((a, b) => a + b, 0);
  let cy = y;
  lines.forEach((l, i) => {
    const lh = h * sizes[i] / total;
    text(g, l, x + w / 2, cy + lh / 2, w, lh * 0.88, { ...o, color: o.colors?.[i] ?? o.color });
    cy += lh;
  });
}
let DIRT: HTMLCanvasElement | null = null;
/** 320 x 320 pixels of transparent dirt and scratches; painted once, signs take random pieces of it */
function dirt(rnd: () => number): HTMLCanvasElement {
  if (DIRT) return DIRT;
  const n = 320, [c, g] = canvas(n, n);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * n, y = rnd() * n, r = 10 + rnd() * 34, q = rnd() < 0.7, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, q ? 'rgba(20,14,10,0.13)' : 'rgba(255,250,235,0.09)'); gr.addColorStop(1, q ? 'rgba(20,14,10,0)' : 'rgba(255,250,235,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.lineWidth = 1;
  for (let i = 0; i < 60; i++) { g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.17)'; const x = rnd() * n, y = rnd() * n, a = rnd() * 6.28, l = 8 + rnd() * 46; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return (DIRT = c);
}
/** Dirt, scratches and darker edges so that a sign does not look freshly printed. */
export function grime(g: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, amount = 1): void {
  g.save(); g.globalAlpha = Math.min(1, amount);
  const k = Math.min(1, 300 / Math.max(w, h)); g.drawImage(dirt(rnd), rnd() * (320 - w * k), rnd() * (320 - h * k), w * k, h * k, 0, 0, w, h);
  const e = g.createLinearGradient(0, 0, 0, h);
  e.addColorStop(0, 'rgba(0,0,0,0.10)'); e.addColorStop(0.15, 'rgba(0,0,0,0)'); e.addColorStop(0.8, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = e; g.fillRect(0, 0, w, h);
  g.restore();
}
/** Per-pixel noise on a canvas region (brightness jitter). */
export function grain(g: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, amount = 14): void {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 2 * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}
export function tex(c: HTMLCanvasElement, repeat = false, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

export interface Slot { u0: number; v0: number; u1: number; v1: number; aspect: number }
/** One texture for all signs, posters and labels of a stage. */
export class Atlas {
  readonly canvas: HTMLCanvasElement; readonly g: CanvasRenderingContext2D; readonly tex: THREE.CanvasTexture;
  private x = 2; private y = 2; private rowH = 0; readonly size: number; private again: (() => void)[] = [];
  constructor(size = 1024) {
    this.size = size;
    [this.canvas, this.g] = canvas(size, size);
    this.tex = tex(this.canvas);
    // the very first stage can be built before the fonts are there: then write everything once more
    if (!fontsLoaded) { let gone = false; this.tex.addEventListener('dispose', () => { gone = true; }); void fonts.then(() => { if (!gone) { for (const f of this.again) f(); this.tex.needsUpdate = true; } this.again = []; }); }
  }
  /** Reserve w x h pixels and draw into them (origin top left of the slot, clipped). */
  slot(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): Slot {
    if (this.x + w + 2 > this.size) { this.x = 2; this.y += this.rowH + 4; this.rowH = 0; }
    if (this.y + h + 2 > this.size) throw new Error(`atlas full (${w}x${h})`);
    const g = this.g, x = this.x, y = this.y;
    const paint = () => {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.clearRect(x, y, w, h); g.translate(x, y);
      draw(g, w, h);
      g.restore();
    };
    paint(); if (!fontsLoaded) this.again.push(paint);
    this.x += w + 4; this.rowH = Math.max(this.rowH, h);
    this.tex.needsUpdate = true;
    const s = this.size;
    const e = 1.2; // stay a little inside, so that the neighbours do not shine through
    return { u0: (x + e) / s, v0: 1 - (y + h - e) / s, u1: (x + w - e) / s, v1: 1 - (y + e) / s, aspect: w / h };
  }
  /** Plane in the xy plane (facing +z) that shows a slot. Height follows the aspect ratio when omitted. */
  quad(s: Slot, width: number, height = width / s.aspect, sw = 1, sh = 1): THREE.PlaneGeometry {
    const g = new THREE.PlaneGeometry(width, height, sw, sh), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, s.u0 + uv.getX(i) * (s.u1 - s.u0), s.v0 + uv.getY(i) * (s.v1 - s.v0));
    return g;
  }
}

// ------------------------------------------------------------------------------------------------ glow sprites
const GLOW_VERT = /* glsl */ `
attribute vec3 aPos; attribute vec4 aCol; attribute vec3 aSize;
uniform float uTime; varying vec2 vUv; varying vec3 vCol;
void main() {
  vUv = position.xy * 2.0;
  float fl = 1.0 - aCol.a * (0.5 + 0.5 * sin(uTime * 13.0 + aSize.z * 40.0) * sin(uTime * 7.3 + aSize.z * 17.0));
  vCol = aCol.rgb * fl;
#ifdef FLAT
  vec4 mv = modelViewMatrix * vec4(aPos + vec3(position.x * aSize.x, 0.0, position.y * aSize.y), 1.0);
#else
  vec4 mv = modelViewMatrix * vec4(aPos, 1.0);
  mv.xy += position.xy * aSize.xy;
#endif
  gl_Position = projectionMatrix * mv;
}`;
const GLOW_FRAG = /* glsl */ `
varying vec2 vUv; varying vec3 vCol; uniform float uSharp;
void main() {
  float d = length(vUv);
  float a = pow(max(0.0, 1.0 - d), uSharp);
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

/** Additive soft discs in one draw call: billboards (lamp halos) or flat on the floor (light pools). */
export class Glows {
  readonly mesh: THREE.Mesh;
  private pos: Float32Array; private col: Float32Array; private size: Float32Array; private base: Float32Array;
  private geo: THREE.InstancedBufferGeometry; private mat: THREE.ShaderMaterial; private n = 0;
  constructor(max: number, flat = false, sharp = 2.2) {
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max * 3); this.base = new Float32Array(max * 3);
    const p = new THREE.PlaneGeometry(1, 1);
    this.geo = new THREE.InstancedBufferGeometry();
    this.geo.setAttribute('position', p.attributes.position); this.geo.setIndex(p.index);
    this.geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(this.pos, 3));
    this.geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(this.col, 4));
    this.geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(this.size, 3));
    this.geo.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: { uTime: { value: 0 }, uSharp: { value: sharp } },
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, defines: flat ? { FLAT: 1 } : {}, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = flat ? 1 : 5;
  }
  /** w, h in metres (for flat ones: x and z extent). Returns the index for move() / power(). */
  add(x: number, y: number, z: number, w: number, h: number, color: number, power = 1, flicker = 0): number {
    const i = this.n++;
    if (i * 3 >= this.pos.length) throw new Error('too many glows');
    this.pos.set([x, y, z], i * 3);
    _c.setHex(color);
    this.base.set([_c.r * power, _c.g * power, _c.b * power], i * 3);
    this.col.set([_c.r * power, _c.g * power, _c.b * power, flicker], i * 4);
    this.size.set([w, h, (i * 0.618034) % 1], i * 3);
    this.geo.instanceCount = this.n;
    return i;
  }
  move(i: number, x: number, y: number, z: number): void {
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.geo.attributes.aPos.needsUpdate = true;
  }
  /** brightness relative to the value given in add() */
  power(i: number, k: number): void {
    this.col[i * 4] = this.base[i * 3] * k; this.col[i * 4 + 1] = this.base[i * 3 + 1] * k; this.col[i * 4 + 2] = this.base[i * 3 + 2] * k;
    this.geo.attributes.aCol.needsUpdate = true;
  }
  tint(i: number, r: number, g: number, b: number): void {
    this.col[i * 4] = r; this.col[i * 4 + 1] = g; this.col[i * 4 + 2] = b; this.geo.attributes.aCol.needsUpdate = true;
  }
  scale(i: number, w: number, h: number): void { this.size[i * 3] = w; this.size[i * 3 + 1] = h; this.geo.attributes.aSize.needsUpdate = true; }
  update(time: number): void { this.mat.uniforms.uTime.value = time; }
  dispose(): void { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------------------------------------ particles
const MOTE_VERT = /* glsl */ `
attribute vec3 aSeed; attribute vec2 aRnd;
uniform vec3 uMin, uBox, uVel; uniform float uTime, uSize, uWob, uStretch;
varying vec2 vUv; varying float vA;
void main() {
  vUv = position.xy * 2.0;
  vec3 p = fract(aSeed + uVel * uTime / uBox * (0.55 + 0.9 * aRnd.x));
  vec3 w = uMin + p * uBox;
  w.x += sin(uTime * (0.5 + aRnd.y) + aRnd.x * 40.0) * uWob;
  w.z += cos(uTime * (0.4 + aRnd.x) + aRnd.y * 40.0) * uWob;
  vec3 e = smoothstep(vec3(0.0), vec3(0.1), p) * (1.0 - smoothstep(vec3(0.9), vec3(1.0), p));
  vec3 use = step(vec3(0.001), abs(uVel));
  e = mix(vec3(1.0), e, use);
  vA = e.x * e.y * e.z * (0.45 + 0.55 * sin(uTime * (1.0 + aRnd.x * 3.0) + aRnd.y * 30.0) * 0.5 + 0.275);
  vec4 mv = modelViewMatrix * vec4(w, 1.0);
  float s = uSize * (0.45 + aRnd.y);
  mv.xy += position.xy * vec2(s, s * uStretch);
  gl_Position = projectionMatrix * mv;
}`;
const MOTE_FRAG = /* glsl */ `
varying vec2 vUv; varying float vA; uniform vec3 uColor; uniform float uAlpha;
void main() {
  float a = max(0.0, 1.0 - length(vUv)); a = a * a * vA;
#ifdef ADD
  gl_FragColor = vec4(uColor * a, 1.0);
#else
  gl_FragColor = vec4(uColor, a * uAlpha);
#endif
}`;
export interface MoteOpts {
  count: number; min: [number, number, number]; max: [number, number, number]; vel: [number, number, number];
  size: number; color: number; power?: number; wobble?: number; additive?: boolean; alpha?: number; seed?: number; stretch?: number;
}
/** Looping particles in a box (snow, dust, sparks, steam). Animated in the vertex shader, one draw call. */
export class Motes {
  readonly mesh: THREE.Mesh; readonly uniforms: Record<string, THREE.IUniform>;
  private geo: THREE.InstancedBufferGeometry; private mat: THREE.ShaderMaterial;
  constructor(o: MoteOpts) {
    const seed = new Float32Array(o.count * 3), rnd = new Float32Array(o.count * 2);
    let s = ((o.seed ?? 7) * 2654435761) >>> 0 || 1;
    const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    for (let i = 0; i < seed.length; i++) seed[i] = r();
    for (let i = 0; i < rnd.length; i++) rnd[i] = r();
    const p = new THREE.PlaneGeometry(1, 1);
    this.geo = new THREE.InstancedBufferGeometry();
    this.geo.setAttribute('position', p.attributes.position); this.geo.setIndex(p.index);
    this.geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 3));
    this.geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 2));
    this.geo.instanceCount = o.count;
    const additive = o.additive ?? true;
    this.uniforms = {
      uMin: { value: new THREE.Vector3(...o.min) }, uBox: { value: new THREE.Vector3(o.max[0] - o.min[0], o.max[1] - o.min[1], o.max[2] - o.min[2]) },
      uVel: { value: new THREE.Vector3(...o.vel) }, uTime: { value: 0 }, uSize: { value: o.size }, uWob: { value: o.wobble ?? 0 },
      uColor: { value: new THREE.Color(o.color).multiplyScalar(o.power ?? 1) }, uAlpha: { value: o.alpha ?? 1 }, uStretch: { value: o.stretch ?? 1 },
    };
    this.mat = new THREE.ShaderMaterial({
      vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, uniforms: this.uniforms, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, defines: additive ? { ADD: 1 } : {},
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  update(time: number): void { this.uniforms.uTime.value = time; }
  dispose(): void { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------------------------------------ misc
/** Disposes every geometry, material and texture below a group (each only once). */
export function disposeAll(root: THREE.Object3D, extra: { dispose(): void }[] = []): void {
  const seen = new Set<{ dispose(): void }>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) seen.add(m.geometry);
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mt of mats) {
      seen.add(mt);
      for (const v of Object.values(mt)) if (v && (v as THREE.Texture).isTexture) seen.add(v as THREE.Texture);
    }
  });
  for (const e of extra) seen.add(e);
  for (const s of seen) s.dispose();
}

/** Decaying value for reactions: kick() sets it, step() lets it fall back to 0. */
export class Pulse {
  v = 0; private rate: number;
  constructor(rate = 3) { this.rate = rate; }
  kick(v: number): void { if (v > this.v) this.v = v; }
  step(dt: number): number { this.v = Math.max(0, this.v - dt * this.rate * Math.max(this.v, 0.15)); return this.v; }
}

export const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
