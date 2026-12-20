// One packed snowball: a welded icosphere with hand-patted lumps, craters that are carved into the geometry at run
// time, and "shells" (clothes, hair) that follow the same surface, so that a vest gets dented together with the snow.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { smoothNormals, type Paint } from './geo.ts';

// ------------------------------------------------------------------------------------------------ noise (CPU)
function h3(x: number, y: number, z: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** value noise, -1..1 */
export function noise3(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = h3(xi, yi, zi), b = h3(xi + 1, yi, zi), c = h3(xi, yi + 1, zi), d = h3(xi + 1, yi + 1, zi);
  const e = h3(xi, yi, zi + 1), f = h3(xi + 1, yi, zi + 1), g = h3(xi, yi + 1, zi + 1), h = h3(xi + 1, yi + 1, zi + 1);
  const l1 = a + (b - a) * u, l2 = c + (d - c) * u, l3 = e + (f - e) * u, l4 = g + (h - g) * u;
  const m1 = l1 + (l2 - l1) * v, m2 = l3 + (l4 - l3) * v;
  return (m1 + (m2 - m1) * w) * 2 - 1;
}

export interface BallOpts {
  radius: number;
  /** icosphere subdivisions: 20 * (detail + 1)^2 triangles */
  detail: number;
  seed: number;
  /** strength of the lumps, 1 = default */
  lumps?: number;
  /** direction and half angle (degrees) of a zone that stays smooth and takes no dents (the face) */
  keep?: { x: number; y: number; z: number; angle: number };
  /** radial scale per axis (wide shoulders etc.), applied to the finished shape */
  stretch?: [number, number, number];
  maxDents?: number;
}

interface Surface {
  n: number;
  dir: Float32Array; lump: Float32Array; chip: Float32Array; jit: Float32Array; off: Float32Array;
  pos: Float32Array; nor: Float32Array; dent: Float32Array | null; idx: ArrayLike<number>;
  geometry: THREE.BufferGeometry;
}

export interface ShellVertex { dir: THREE.Vector3; h: number; color: THREE.Color; rough: number; metal: number; glow: number }
export interface ShellGridOpts { wrapU?: boolean; tuck?: number; uv?: [number, number, number, number]; flip?: boolean }

const DENT = 6; // floats per dent: x y z cosR depth strength
const _d = new THREE.Vector3(), _t = new THREE.Vector3();

export class SnowBall {
  readonly radius: number;
  readonly geometry: THREE.BufferGeometry;
  readonly maxDents: number;
  private readonly seed: number;
  private readonly lumps: number;
  private readonly keep: BallOpts['keep'];
  private readonly keepCos: number;
  private readonly stretch: [number, number, number];
  private readonly surfaces: Surface[] = [];
  private readonly dents: Float32Array;
  private dentCount = 0;
  private dentSerial = 0;
  private wear = 0;
  private readonly pats: number[] = [];
  /** called after the shape changed (dent, heal, wear): things that sit on the surface re-seat themselves */
  onChange: (() => void) | null = null;

  constructor(o: BallOpts) {
    this.radius = o.radius; this.seed = o.seed; this.lumps = o.lumps ?? 1; this.keep = o.keep;
    this.keepCos = o.keep ? Math.cos(o.keep.angle * Math.PI / 180) : 2;
    this.stretch = o.stretch ?? [1, 1, 1];
    this.maxDents = o.maxDents ?? 8;
    this.dents = new Float32Array(this.maxDents * DENT);
    // a few flat spots where mittens patted the ball
    let s = o.seed * 7 + 3;
    for (let i = 0; i < 7; i++) {
      const a = h3(s++, 1, 2) * Math.PI * 2, y = h3(s++, 3, 4) * 1.6 - 0.8, r = Math.sqrt(1 - y * y);
      this.pats.push(Math.cos(a) * r, y, Math.sin(a) * r, 0.955 + h3(s++, 5, 6) * 0.03);
    }
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, o.detail);
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    g = mergeVertices(g, 1e-5);
    const n = g.attributes.position.count;
    const src = g.attributes.position.array as Float32Array;
    const sf = this.makeSurface(n, g.index!.array, g, true);
    for (let i = 0; i < n; i++) {
      _d.set(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]).normalize();
      this.seedVertex(sf, i, _d, 0);
    }
    this.geometry = g;
    this.surfaces.push(sf);
    this.rebuild();
  }

  private makeSurface(n: number, idx: ArrayLike<number>, g: THREE.BufferGeometry, withDent: boolean): Surface {
    const sf: Surface = {
      n, dir: new Float32Array(n * 3), lump: new Float32Array(n), chip: new Float32Array(n), jit: new Float32Array(n), off: new Float32Array(n),
      pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), dent: withDent ? new Float32Array(n) : null, idx, geometry: g,
    };
    g.setAttribute('position', new THREE.BufferAttribute(sf.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(sf.nor, 3).setUsage(THREE.DynamicDrawUsage));
    if (sf.dent) g.setAttribute('aDent', new THREE.BufferAttribute(sf.dent, 1).setUsage(THREE.DynamicDrawUsage));
    return sf;
  }

  private seedVertex(sf: Surface, i: number, d: THREE.Vector3, off: number): void {
    sf.dir[i * 3] = d.x; sf.dir[i * 3 + 1] = d.y; sf.dir[i * 3 + 2] = d.z;
    sf.lump[i] = this.lumpAt(d.x, d.y, d.z);
    sf.chip[i] = this.chipAt(d.x, d.y, d.z);
    sf.jit[i] = 1 + noise3(d.x * 6.5 + this.seed, d.y * 6.5, d.z * 6.5) * 0.42 + noise3(d.x * 15 + 3, d.y * 15 + this.seed, d.z * 15) * 0.16;
    sf.off[i] = off;
  }

  private keepMask(x: number, y: number, z: number): number {
    const k = this.keep;
    if (!k) return 1;
    const c = x * k.x + y * k.y + z * k.z;
    const t = Math.min(Math.max((c - this.keepCos) / (1 - this.keepCos) * 2.2, 0), 1);
    return 1 - t * t * (3 - 2 * t) * 0.88;
  }

  /** relative radius offset of the intact ball */
  private lumpAt(x: number, y: number, z: number): number {
    const s = this.seed * 3.17;
    let l = noise3(x * 1.7 + s, y * 1.7 + 5.2, z * 1.7 - s) * 0.036
      + noise3(x * 3.9 - s, y * 3.9 + s, z * 3.9 + 1.3) * 0.018
      + noise3(x * 8.5 + 9.1, y * 8.5 - s, z * 8.5 + s) * 0.006;
    const p = this.pats;
    for (let i = 0; i < p.length; i += 4) {
      const c = x * p[i] + y * p[i + 1] + z * p[i + 2];
      if (c > p[i + 3]) l += (p[i + 3] / c - 1) * 0.8;
    }
    return l * this.lumps * this.keepMask(x, y, z);
  }

  /** extra erosion at full wear (always inwards): chipped, hollowed, sorry-looking */
  private chipAt(x: number, y: number, z: number): number {
    const s = this.seed * 1.91;
    const a = noise3(x * 4.6 + s, y * 4.6 - 2.7, z * 4.6 + s), b = noise3(x * 2.3 - s, y * 2.3 + s, z * 2.3 + 6.1);
    return -(Math.max(0, Math.abs(a) - 0.12) * 0.085 + Math.max(0, b) * 0.07) * this.keepMask(x, y, z);
  }

  /** Radius of the current surface in direction (x, y, z) (unit vector), in the local space of the ball. */
  radiusAt(x: number, y: number, z: number): number {
    const st = this.stretch;
    let r = this.radius * (1 + this.lumpAt(x, y, z) + this.wear * this.chipAt(x, y, z));
    const jit = 1 + noise3(x * 6.5 + this.seed, y * 6.5, z * 6.5) * 0.42 + noise3(x * 15 + 3, y * 15 + this.seed, z * 15) * 0.16;
    r += this.dentAt(x, y, z, jit, null);
    return r * Math.hypot(x * st[0], y * st[1], z * st[2]);
  }

  private dentAt(x: number, y: number, z: number, jit: number, out: Float32Array | null, oi = 0): number {
    const D = this.dents;
    let dr = 0, mark = 0;
    for (let k = 0, e = this.dentCount * DENT; k < e; k += DENT) {
      const c = x * D[k] + y * D[k + 1] + z * D[k + 2];
      const one = 1 - D[k + 3];
      const t = ((1 - c) / one) * jit;
      if (t < 1) {
        const f = (1 - t) * Math.sqrt(1 - t);
        dr -= D[k + 4] * (f + 0.07 * (1 - t) * (jit - 1) * 4);
        mark += f * (0.45 + D[k + 5] * 0.75) + 0.25 * (1 - t);
      } else if (t < 1.7) {
        const u = (t - 1) / 0.7;
        dr += D[k + 4] * 0.11 * Math.sin(u * Math.PI) * (1 - u);
      }
    }
    if (out) out[oi] = mark > 1 ? 1 : mark;
    const lim = -this.radius * 0.5;
    return dr < lim ? lim : dr;
  }

  /** Recompute positions and normals of the ball and everything that follows its surface. */
  rebuild(): void {
    const R = this.radius, w = this.wear, st = this.stretch;
    for (const sf of this.surfaces) {
      const { dir, pos, lump, chip, jit, off } = sf;
      for (let i = 0, j = 0; i < sf.n; i++, j += 3) {
        const x = dir[j], y = dir[j + 1], z = dir[j + 2];
        const r = R * (1 + lump[i] + w * chip[i]) + this.dentAt(x, y, z, jit[i], sf.dent, i) + off[i];
        pos[j] = x * r * st[0]; pos[j + 1] = y * r * st[1]; pos[j + 2] = z * r * st[2];
      }
      smoothNormals(pos, sf.idx, sf.nor);
      sf.geometry.attributes.position.needsUpdate = true;
      sf.geometry.attributes.normal.needsUpdate = true;
      if (sf.dent) sf.geometry.attributes.aDent.needsUpdate = true;
    }
    this.onChange?.();
  }

  setWear(w: number): void {
    w = Math.round(Math.min(Math.max(w, 0), 1) * 40) / 40;
    if (w === this.wear) return;
    this.wear = w;
    this.rebuild();
  }

  /** Carve a crater. `dir` is a unit vector in the local space of the ball, strength 0..1. */
  addDent(dir: THREE.Vector3, strength: number): void {
    const s = Math.min(Math.max(strength, 0.05), 1), k = this.keep, D = this.dents;
    _d.copy(dir);
    if (_d.lengthSq() < 1e-8) _d.set(1, 0, 0);
    _d.normalize();
    this.dentSerial++;
    let ang = 0.34 + 0.3 * s;
    if (k) {
      // the face is not carved: the crater slides to the forehead, a cheek or the back of the head
      const lim = Math.cos((k.angle + 18) * Math.PI / 180);
      const c = _d.x * k.x + _d.y * k.y + _d.z * k.z;
      ang = 0.26 + 0.16 * s;
      if (c > lim) {
        _t.set(_d.x - k.x * c, _d.y - k.y * c, _d.z - k.z * c);
        if (_t.lengthSq() < 0.02) { const a = h3(this.dentSerial, 7, this.seed | 0) * Math.PI * 1.3 - 0.15 * Math.PI; _t.set(0, Math.sin(a), Math.cos(a)); _t.addScaledVector(_d.set(k.x, k.y, k.z), -_t.dot(_d)); }
        if (_t.y < -0.5 * _t.length()) _t.y = -_t.y * 0.3; // not under the chin, the scarf is there
        _t.normalize();
        const sin = Math.sqrt(1 - lim * lim);
        _d.set(k.x * lim + _t.x * sin, k.y * lim + _t.y * sin, k.z * lim + _t.z * sin).normalize();
      }
    }
    const depth = this.radius * (0.07 + 0.17 * s) * (k ? 0.8 : 1);
    const cosR = Math.cos(ang);
    // merge with a crater that is already there
    let best = -1, bestC = Math.cos(ang * 0.55);
    for (let i = 0; i < this.dentCount; i++) {
      const c = _d.x * D[i * DENT] + _d.y * D[i * DENT + 1] + _d.z * D[i * DENT + 2];
      if (c > bestC) { bestC = c; best = i; }
    }
    if (best < 0 && this.dentCount >= this.maxDents) {
      // full: recycle the shallowest one
      best = 0;
      for (let i = 1; i < this.dentCount; i++) if (D[i * DENT + 4] < D[best * DENT + 4]) best = i;
      D[best * DENT + 4] = 0; D[best * DENT + 5] = 0; D[best * DENT + 3] = 1;
      D[best * DENT] = _d.x; D[best * DENT + 1] = _d.y; D[best * DENT + 2] = _d.z;
    }
    if (best >= 0) {
      const o = best * DENT;
      _t.set(D[o], D[o + 1], D[o + 2]).lerp(_d, 0.4).normalize();
      D[o] = _t.x; D[o + 1] = _t.y; D[o + 2] = _t.z;
      D[o + 3] = Math.min(D[o + 3], cosR) - 0.012;
      D[o + 4] = Math.min(D[o + 4] + depth * 0.6, this.radius * 0.36);
      D[o + 5] = Math.min(1, Math.max(D[o + 5], s) + 0.1);
    } else {
      const o = this.dentCount++ * DENT;
      D[o] = _d.x; D[o + 1] = _d.y; D[o + 2] = _d.z; D[o + 3] = cosR; D[o + 4] = depth; D[o + 5] = s;
    }
    this.rebuild();
  }

  /** amount 0..1: fills the craters, 1 = like new */
  heal(amount: number): void {
    if (this.dentCount === 0) return;
    const D = this.dents, keepF = 1 - Math.min(Math.max(amount, 0), 1);
    let n = 0;
    for (let i = 0; i < this.dentCount; i++) {
      const o = i * DENT, depth = D[o + 4] * keepF;
      if (depth < this.radius * 0.012) continue;
      if (n !== i) for (let j = 0; j < DENT; j++) D[n * DENT + j] = D[o + j];
      D[n * DENT + 4] = depth; D[n * DENT + 5] *= 0.5 + 0.5 * keepF;
      n++;
    }
    this.dentCount = n;
    this.rebuild();
  }

  get dentTotal(): number {
    let t = 0;
    for (let i = 0; i < this.dentCount; i++) t += this.dents[i * DENT + 4];
    return t / this.radius;
  }

  /** Collect patches of cloth / hair that follow the surface of this ball. */
  shell(): ShellBuilder { return new ShellBuilder(this); }

  /** @internal */
  addShell(n: number, dirs: number[], offs: number[], idx: number[], g: THREE.BufferGeometry): void {
    const sf = this.makeSurface(n, idx, g, false);
    for (let i = 0; i < n; i++) { _d.set(dirs[i * 3], dirs[i * 3 + 1], dirs[i * 3 + 2]); this.seedVertex(sf, i, _d, offs[i]); }
    g.setIndex(idx);
    this.surfaces.push(sf);
  }

  dispose(): void {
    for (const sf of this.surfaces) sf.geometry.dispose();
  }
}

/** Unit vector from azimuth (0 = +X forward, 90 = +Z camera side) and elevation in degrees. */
export function sph(az: number, el: number, out: THREE.Vector3): THREE.Vector3 {
  const a = az * Math.PI / 180, e = el * Math.PI / 180, c = Math.cos(e);
  return out.set(Math.cos(a) * c, Math.sin(e), Math.sin(a) * c);
}

export class ShellBuilder {
  private readonly ball: SnowBall;
  private dirs: number[] = []; private offs: number[] = []; private idx: number[] = [];
  private col: number[] = []; private pbr: number[] = []; private uv: number[] = []; private uvF: number[] = [];
  private readonly v: ShellVertex = { dir: new THREE.Vector3(), h: 0, color: new THREE.Color(), rough: 0.8, metal: 0, glow: 0 };

  constructor(ball: SnowBall) { this.ball = ball; }

  /**
   * A grid patch. `fn` fills in direction, height above the snow and colour for u, v in 0..1. The open borders get an
   * extra row that is tucked into the snow, so that the cloth has a visible thickness.
   */
  grid(nu: number, nv: number, fn: (u: number, v: number, o: ShellVertex) => void, o: ShellGridOpts = {}): this {
    const wrap = o.wrapU ?? false, tuck = o.tuck ?? 0.014, v = this.v;
    const u0 = wrap ? 0 : -1, u1 = wrap ? nu - 1 : nu + 1, cols = u1 - u0 + 1, rows = nv + 3;
    const base = this.dirs.length / 3;
    const rect = o.uv;
    for (let j = -1; j <= nv + 1; j++) for (let i = u0; i <= u1; i++) {
      const cu = Math.min(Math.max(i, 0), nu) / nu, cv = Math.min(Math.max(j, 0), nv) / nv;
      v.h = 0.012; v.rough = 0.8; v.metal = 0; v.glow = 0; v.color.setRGB(1, 1, 1);
      fn(cu, cv, v);
      const edge = j < 0 || j > nv || (!wrap && (i < 0 || i > nu));
      v.dir.normalize();
      this.dirs.push(v.dir.x, v.dir.y, v.dir.z);
      this.offs.push(edge ? -tuck : v.h);
      this.col.push(v.color.r, v.color.g, v.color.b);
      this.pbr.push(v.rough, v.metal, v.glow);
      const tv = rect ? 1 - (rect[1] + (1 - cv) * rect[3]) / 512 : 0.996;
      this.uv.push(rect ? (rect[0] + cu * rect[2]) / 512 : 0.004, tv);
      this.uvF.push(rect ? (rect[0] + (1 - cu) * rect[2]) / 512 : 0.004, tv);
    }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < (wrap ? cols : cols - 1); i++) {
      const a = base + j * cols + i, b = base + j * cols + ((i + 1) % cols), c = a + cols, d = b + cols;
      if (o.flip) this.idx.push(a, b, c, b, d, c); else this.idx.push(a, c, b, b, c, d);
    }
    return this;
  }

  /** A band around the ball between two elevations (degrees), e.g. a belt or a waistband. */
  band(el0: number, el1: number, h: number, color: THREE.ColorRepresentation, p: Paint = {}, seg = 40): this {
    const c = new THREE.Color(color);
    return this.grid(seg, 2, (u, v, o) => { sph(u * 360, el0 + (el1 - el0) * v, o.dir); o.h = h; o.color.copy(c); o.rough = p.rough ?? 0.8; o.metal = p.metal ?? 0; o.glow = p.glow ?? 0; }, { wrapU: true });
  }

  get empty(): boolean { return this.idx.length === 0; }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.dirs.length / 3;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('aPbr', new THREE.BufferAttribute(new Float32Array(this.pbr), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('uvFlip', new THREE.BufferAttribute(new Float32Array(this.uvF), 2));
    this.ball.addShell(n, this.dirs, this.offs, this.idx, g);
    this.ball.rebuild();
    return g;
  }
}
