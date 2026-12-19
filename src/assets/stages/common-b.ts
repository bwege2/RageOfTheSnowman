// Shared helpers of the stages factory, summit, basement and shop.
//
// The idea: almost everything static goes into a few merged meshes ("batches") with vertex colours. Static lamps are
// baked into a per-vertex light attribute that is added as emissive (albedo x light), so a stage can have dozens of
// coloured light pools for the price of none. Real lights are only the key light, a hemisphere and up to three extras.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const _c = new THREE.Color(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

/** Transform matrix from position, euler angles and scale. */
export function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.Matrix4 {
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
}

// ------------------------------------------------------------------------------------------------ geometry
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
/** chamfered box, origin in the centre */
export const rbox = (w: number, h: number, d: number, r = 0.03, seg = 1) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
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
  /** crowd animation: pivot x, pivot y, phase 0..1, amplitude */
  anim?: [number, number, number, number];
  /** crowd animation: displacement of this piece when the figure waves / claps */
  arm?: [number, number, number];
  /** do not dispose the source geometry */
  keep?: boolean;
}

/** Collects geometry with vertex colours and builds one mesh from it. */
export class Batch {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private col: number[] = [];
  private glow: number[] = []; private light: number[] = []; private anim: number[] = []; private arm: number[] = [];
  private idx: number[] = [];
  private n = 0; private baked = false; private hasAnim = false;

  get tris(): number { return this.idx.length / 3; }

  add(g: THREE.BufferGeometry, color: number | null, m?: THREE.Matrix4, o?: AddOpts): this {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
    const base = this.n, cnt = P.count, glow = o?.glow ?? 0;
    if (color !== null) _c.setHex(color); else _c.setRGB(1, 1, 1);
    if (m) _nm.getNormalMatrix(m);
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < cnt; i++) {
      _v.fromBufferAttribute(P, i); if (m) _v.applyMatrix4(m);
      this.pos.push(_v.x, _v.y, _v.z);
      if (_v.y < y0) y0 = _v.y; if (_v.y > y1) y1 = _v.y;
      if (N) { _n.fromBufferAttribute(N, i); if (m) _n.applyMatrix3(_nm).normalize(); } else _n.set(0, 1, 0);
      this.nor.push(_n.x, _n.y, _n.z);
      if (U) this.uv.push(U.getX(i), U.getY(i)); else this.uv.push(0, 0);
      if (C) this.col.push(_c.r * C.getX(i), _c.g * C.getY(i), _c.b * C.getZ(i)); else this.col.push(_c.r, _c.g, _c.b);
      this.glow.push(glow); this.light.push(0, 0, 0);
      if (o?.anim) { this.anim.push(o.anim[0], o.anim[1], o.anim[2], o.anim[3]); this.hasAnim = true; } else this.anim.push(0, 0, 0, 0);
      if (o?.arm) this.arm.push(o.arm[0], o.arm[1], o.arm[2]); else this.arm.push(0, 0, 0);
    }
    if (o?.shade !== undefined && y1 > y0) {
      for (let i = 0; i < cnt; i++) {
        const k = o.shade + (1 - o.shade) * ((this.pos[(base + i) * 3 + 1] - y0) / (y1 - y0)), j = (base + i) * 3;
        this.col[j] *= k; this.col[j + 1] *= k; this.col[j + 2] *= k;
      }
    }
    const flip = m ? m.determinant() < 0 : false;
    if (g.index) {
      const I = g.index;
      for (let i = 0; i < I.count; i += 3) {
        const a = I.getX(i) + base, b = I.getX(i + 1) + base, c = I.getX(i + 2) + base;
        if (flip) this.idx.push(a, c, b); else this.idx.push(a, b, c);
      }
    } else for (let i = 0; i < cnt; i += 3) { if (flip) this.idx.push(base + i, base + i + 2, base + i + 1); else this.idx.push(base + i, base + i + 1, base + i + 2); }
    this.n += cnt;
    if (!o?.keep) g.dispose();
    return this;
  }

  /** Bake static lamps into the vertices. ambient / sky: [colour, power]; sky is weighted by how much a face looks up. */
  bake(lights: BakeLight[], ambient?: [number, number], sky?: [number, number], wrap = 0.35): this {
    this.baked = true;
    const L = lights.map((l) => { _c.setHex(l.color); return { ...l, r: _c.r * l.power, g: _c.g * l.power, b: _c.b * l.power }; });
    let ar = 0, ag = 0, ab = 0, sr = 0, sg = 0, sb = 0;
    if (ambient) { _c.setHex(ambient[0]); ar = _c.r * ambient[1]; ag = _c.g * ambient[1]; ab = _c.b * ambient[1]; }
    if (sky) { _c.setHex(sky[0]); sr = _c.r * sky[1]; sg = _c.g * sky[1]; sb = _c.b * sky[1]; }
    const P = this.pos, N = this.nor, O = this.light;
    for (let i = 0, j = 0; i < this.n; i++, j += 3) {
      const up = N[j + 1] * 0.5 + 0.5;
      let r = ar + sr * up, g = ag + sg * up, b = ab + sb * up;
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
    const g = new THREE.BufferGeometry(), n = this.n;
    const col = new Float32Array(n * 3), light = new Float32Array(n * 3);
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const gl = this.glow[i];
      let lr = gl, lg = gl, lb = gl;
      if (gl <= 0) { if (this.baked) { lr = this.light[j]; lg = this.light[j + 1]; lb = this.light[j + 2]; } else lr = lg = lb = lit ? 0 : 1; }
      if (lit) { col[j] = this.col[j]; col[j + 1] = this.col[j + 1]; col[j + 2] = this.col[j + 2]; light[j] = lr; light[j + 1] = lg; light[j + 2] = lb; }
      else { col[j] = this.col[j] * lr; col[j + 1] = this.col[j + 1] * lg; col[j + 2] = this.col[j + 2] * lb; }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (lit) g.setAttribute('aLight', new THREE.BufferAttribute(light, 3));
    if (this.hasAnim) {
      g.setAttribute('aAnim', new THREE.BufferAttribute(new Float32Array(this.anim), 4));
      g.setAttribute('aArm', new THREE.BufferAttribute(new Float32Array(this.arm), 3));
    }
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    this.pos = []; this.nor = []; this.uv = []; this.col = []; this.glow = []; this.light = []; this.anim = []; this.arm = []; this.idx = [];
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
/** Uniforms of animated crowds (see AddOpts.anim / arm). */
export interface CrowdU { time: { value: number }; excite: { value: number }; arm: { value: number } }
export const crowdU = (): CrowdU => ({ time: { value: 0 }, excite: { value: 0 }, arm: { value: 1 } });

const CROWD_DECL = /* glsl */ `
attribute vec4 aAnim; attribute vec3 aArm; uniform float uCrowdTime; uniform float uCrowdExcite; uniform float uCrowdArm;`;
const CROWD_MOVE = /* glsl */ `
{
  float ph = aAnim.z, amp = aAnim.w, ct = uCrowdTime;
  float idle = sin(ct * (1.6 + fract(ph * 3.7) * 1.4) + ph * 6.283);
  float hop = abs(sin(ct * (6.0 + fract(ph * 5.3) * 3.0) + ph * 9.0));
  float sway = amp * 0.05 * sin(ct * 1.3 + ph * 14.0) * (1.0 + 1.5 * uCrowdExcite);
  vec2 rel = transformed.xy - aAnim.xy; float cs = cos(sway), sn = sin(sway);
  transformed.xy = aAnim.xy + vec2(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs);
  transformed.y += amp * (0.015 * idle + uCrowdExcite * hop * 0.3);
  float burst = smoothstep(-0.3, 0.3, sin(ct * 0.45 + ph * 6.283));
  float wave = abs(sin(ct * (3.4 + fract(ph * 2.1) * 2.6) + ph * 5.0));
  transformed += aArm * mix(wave * wave * burst * uCrowdArm, hop, min(uCrowdExcite, 1.0));
}`;

function patch(m: THREE.Material, light: boolean, crowd?: CrowdU): void {
  m.onBeforeCompile = (s) => {
    if (crowd) {
      s.uniforms.uCrowdTime = crowd.time; s.uniforms.uCrowdExcite = crowd.excite; s.uniforms.uCrowdArm = crowd.arm;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${CROWD_DECL}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>${CROWD_MOVE}`);
    }
    if (light) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLight; varying vec3 vLight;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLight = aLight;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLight;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vLight;');
    }
  };
  m.customProgramCacheKey = () => `stageb${light ? 'L' : ''}${crowd ? 'C' : ''}`;
}

export interface LitOpts {
  rough?: number; metal?: number; map?: THREE.Texture | null; roughnessMap?: THREE.Texture | null; normalMap?: THREE.Texture | null;
  /** strength of the reflections of the environment map */
  env?: number; side?: THREE.Side; crowd?: CrowdU; color?: number; flat?: boolean; alphaTest?: number; transparent?: boolean; opacity?: number;
}
/** Standard material with vertex colours and the baked light attribute of Batch.lit(). */
export function litMat(o: LitOpts = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? 0xffffff, vertexColors: true, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide,
    envMapIntensity: o.env ?? 0.35, flatShading: o.flat ?? false, alphaTest: o.alphaTest ?? 0, transparent: o.transparent ?? false, opacity: o.opacity ?? 1,
  });
  if (o.map) m.map = o.map;
  if (o.roughnessMap) m.roughnessMap = o.roughnessMap;
  if (o.normalMap) m.normalMap = o.normalMap;
  patch(m, true, o.crowd);
  return m;
}
export interface UnlitOpts { map?: THREE.Texture | null; additive?: boolean; side?: THREE.Side; crowd?: CrowdU; fog?: boolean; transparent?: boolean; opacity?: number; alphaTest?: number; color?: number }
/** Unlit material with vertex colours (which may be above 1 and then bloom). */
export function unlitMat(o: UnlitOpts = {}): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({
    color: o.color ?? 0xffffff, vertexColors: true, side: o.side ?? THREE.FrontSide, fog: o.fog ?? !o.additive, transparent: o.transparent ?? !!o.additive,
    opacity: o.opacity ?? 1, alphaTest: o.alphaTest ?? 0,
  });
  if (o.map) m.map = o.map;
  if (o.additive) { m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
  if (o.crowd) patch(m, false, o.crowd);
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
export const FONT = 'Impact, "Arial Narrow", "Nimbus Sans Narrow", "Liberation Sans Narrow", "DejaVu Sans Condensed", sans-serif';
export const HAND = '"Comic Sans MS", "Chalkboard SE", "Comic Neue", "Segoe Print", "Bradley Hand", cursive';

export interface TextOpts { color?: string; align?: CanvasTextAlign; font?: string; weight?: string; stroke?: string; strokeW?: number; rot?: number; italic?: boolean; spacing?: number }
/** One line of text that shrinks until it fits maxW. (x, y) is the anchor: centre (or left / right) and vertical middle. */
export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, px: number, o: TextOpts = {}): void {
  const font = o.font ?? FONT, pre = `${o.italic ? 'italic ' : ''}${o.weight ?? 'bold'} `;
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
/** Dirt, scratches and darker edges so that a sign does not look freshly printed. */
export function grime(g: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, amount = 1): void {
  g.save();
  for (let i = 0; i < 26 * amount; i++) {
    const x = rnd() * w, y = rnd() * h, r = (0.03 + rnd() * 0.12) * Math.max(w, h);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() < 0.7;
    gr.addColorStop(0, dark ? `rgba(20,14,10,${0.10 * amount})` : `rgba(255,250,235,${0.07 * amount})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.lineWidth = 1;
  for (let i = 0; i < 18 * amount; i++) {
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.16)';
    const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = (0.05 + rnd() * 0.2) * w;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const e = g.createLinearGradient(0, 0, 0, h);
  e.addColorStop(0, `rgba(0,0,0,${0.10 * amount})`); e.addColorStop(0.15, 'rgba(0,0,0,0)'); e.addColorStop(0.8, 'rgba(0,0,0,0)'); e.addColorStop(1, `rgba(0,0,0,${0.22 * amount})`);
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
  private x = 2; private y = 2; private rowH = 0; readonly size: number;
  constructor(size = 1024) {
    this.size = size;
    [this.canvas, this.g] = canvas(size, size);
    this.tex = tex(this.canvas);
  }
  /** Reserve w x h pixels and draw into them (origin top left of the slot, clipped). */
  slot(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): Slot {
    if (this.x + w + 2 > this.size) { this.x = 2; this.y += this.rowH + 4; this.rowH = 0; }
    if (this.y + h + 2 > this.size) throw new Error(`atlas full (${w}x${h})`);
    const g = this.g, x = this.x, y = this.y;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y);
    draw(g, w, h);
    g.restore();
    // bleed the border by one pixel against mip-map seams
    g.drawImage(this.canvas, x, y, w, 1, x, y - 1, w, 1); g.drawImage(this.canvas, x, y + h - 1, w, 1, x, y + h, w, 1);
    g.drawImage(this.canvas, x, y - 1, 1, h + 2, x - 1, y - 1, 1, h + 2); g.drawImage(this.canvas, x + w - 1, y - 1, 1, h + 2, x + w, y - 1, 1, h + 2);
    this.x += w + 4; this.rowH = Math.max(this.rowH, h);
    this.tex.needsUpdate = true;
    const s = this.size;
    return { u0: x / s, v0: 1 - (y + h) / s, u1: (x + w) / s, v1: 1 - y / s, aspect: w / h };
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
