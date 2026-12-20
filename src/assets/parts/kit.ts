// Building kit for bolt-on parts and projectiles: geometry goes into a few vertex-coloured material buckets and is
// merged into one mesh per bucket, so a detailed prop stays at a handful of draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BuildCtx, PartModel, PartState } from '../contracts.ts';
import { mat, patchFx, type MatOpts } from '../mat.ts';

export type Part = PartModel & { dispose(): void };
export type V3 = [number, number, number];
export type ColFn = (p: THREE.Vector3, n: THREE.Vector3) => number | THREE.Color;
export type Col = number | THREE.Color | ColFn;
export const D = Math.PI / 180;

/** Standard buckets. Everything uses vertex colours. Names starting with `glow` are emissive (colour x uniform). */
const DEFS: Record<string, MatOpts> = {
  matte: { rough: 0.92 },
  satin: { rough: 0.55 },
  gloss: { rough: 0.2 },
  metal: { rough: 0.32, metal: 1 },
  iron: { rough: 0.6, metal: 0.7 },
  chrome: { rough: 0.1, metal: 1 },
};

/** uvf: texture coordinates for a mirrored fighter, so that labels stay readable (see mirrorText in mat.ts) */
interface Buf { pos: number[]; nor: number[]; uv: number[]; uvf: number[]; col: number[]; idx: number[] }
interface Shared {
  ctx: BuildCtx;
  mats: Map<string, THREE.Material>;
  glows: Map<string, { value: number }>;
  kits: Kit[];
  trash: { dispose(): void }[];
  atlas: Atlas | null;
}

const P = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Color(), NM = new THREE.Matrix3();

export function at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | V3 = 1): THREE.Matrix4 {
  const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(s[0], s[1], s[2]);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), sc);
}

export class Kit {
  readonly group = new THREE.Group();
  readonly ctx: BuildCtx;
  private sh: Shared;
  private bufs = new Map<string, Buf>();
  private baked = false;

  constructor(ctx: BuildCtx, shared?: Shared) {
    this.ctx = ctx;
    this.sh = shared ?? { ctx, mats: new Map(), glows: new Map(), kits: [], trash: [], atlas: null };
    this.sh.kits.push(this);
  }

  /** A separately moving piece that shares the materials. Its group is added to `parent` (default: this group). */
  sub(parent: THREE.Object3D = this.group): Kit {
    const k = new Kit(this.ctx, this.sh);
    parent.add(k.group);
    return k;
  }

  /** Bake `geo` (it is disposed afterwards) into a bucket. A colour function gets position and normal in local space. */
  add(bucket: string, geo: THREE.BufferGeometry, col: Col = 0xffffff, m?: THREE.Matrix4): this {
    let b = this.bufs.get(bucket);
    if (!b) this.bufs.set(bucket, (b = { pos: [], nor: [], uv: [], uvf: [], col: [], idx: [] }));
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, uvf = geo.attributes.uvFlip ?? uv;
    const base = b.pos.length / 3;
    if (m) NM.getNormalMatrix(m);
    const fixed = typeof col === 'function' ? null : C.set(col as THREE.ColorRepresentation).clone();
    for (let i = 0; i < pos.count; i++) {
      P.fromBufferAttribute(pos, i); N.fromBufferAttribute(nor, i);
      let c = fixed;
      if (!c) { const r = (col as ColFn)(P, N); c = typeof r === 'number' ? C.set(r) : r; }
      b.col.push(c.r, c.g, c.b);
      if (m) { P.applyMatrix4(m); N.applyMatrix3(NM).normalize(); }
      b.pos.push(P.x, P.y, P.z); b.nor.push(N.x, N.y, N.z);
      if (uv) { b.uv.push(uv.getX(i), uv.getY(i)); b.uvf.push(uvf.getX(i), uvf.getY(i)); } else { b.uv.push(0, 0); b.uvf.push(0, 0); }
    }
    const flip = m ? m.determinant() < 0 : false;
    const n = geo.index ? geo.index.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      const a = geo.index ? geo.index.getX(i) : i, c = geo.index ? geo.index.getX(i + 1) : i + 1, d = geo.index ? geo.index.getX(i + 2) : i + 2;
      if (flip) b.idx.push(base + a, base + d, base + c); else b.idx.push(base + a, base + c, base + d);
    }
    geo.dispose();
    return this;
  }

  /** Material of a bucket. Created on first use; register your own with `setMat` before that. */
  mat(name: string): THREE.Material {
    let m = this.sh.mats.get(name);
    if (m) return m;
    if (name.startsWith('glow')) {
      const u = this.glow(name);
      const sm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
      m = patchFx(sm, this.ctx.fx, 0.3, (s) => {
        s.uniforms.uGlow = u;
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = vColor.rgb * uGlow;');
      }, 'glow');
    } else if (name === 'decal') {
      const sm = mat(this.ctx, { map: this.atlas().tex, rough: 0.62, vertexColors: true, mirrorText: 'attr' });
      sm.alphaTest = 0.5; sm.polygonOffset = true; sm.polygonOffsetFactor = -2; sm.polygonOffsetUnits = -2;
      m = sm;
    } else {
      m = mat(this.ctx, { ...(DEFS[name] ?? DEFS.satin), vertexColors: true });
    }
    this.sh.mats.set(name, m);
    return m;
  }
  setMat<T extends THREE.Material>(name: string, m: T): T { this.sh.mats.set(name, m); return m; }

  /** Intensity uniform of a glow bucket (emissive = vertex colour x value; above 1 it blooms). */
  glow(name = 'glow'): { value: number } {
    let u = this.sh.glows.get(name);
    if (!u) this.sh.glows.set(name, (u = { value: 2.2 }));
    return u;
  }

  /** One label atlas per part; geometry from it goes into the `decal` bucket. */
  atlas(size = 512): Atlas {
    if (!this.sh.atlas) { this.sh.atlas = new Atlas(size); this.sh.trash.push(this.sh.atlas.tex); }
    return this.sh.atlas;
  }

  /** Something extra that has to be freed with the part (own geometries, textures). */
  own<T extends { dispose(): void }>(x: T): T { this.sh.trash.push(x); return x; }

  private bakeSelf(): void {
    if (this.baked) return;
    this.baked = true;
    for (const [name, b] of this.bufs) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      if (name === 'decal') g.setAttribute('uvFlip', new THREE.Float32BufferAttribute(b.uvf, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      g.setIndex(b.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
      const material = this.mat(name);
      const mesh = new THREE.Mesh(g, material);
      mesh.name = name;
      mesh.castShadow = !name.startsWith('glow') && name !== 'decal' && !material.transparent;
      mesh.receiveShadow = !name.startsWith('glow') && !material.transparent;
      this.group.add(mesh);
      this.sh.trash.push(g);
    }
    this.bufs.clear();
  }

  /** Bake this kit and all its subs. Call once, at the end, on the root kit. */
  bake(): THREE.Group {
    for (const k of this.sh.kits) k.bakeSelf();
    return this.group;
  }

  dispose(): void {
    for (const t of this.sh.trash) t.dispose();
    for (const m of this.sh.mats.values()) m.dispose();
    this.sh.trash.length = 0;
  }

  /** Bake and wrap up as a PartModel. Points are in the space of the root group. */
  done(o: {
    tip?: V3; hilt?: V3; muzzle?: V3; muzzleRot?: V3; lift?: number; hidesBall?: boolean; hidesNose?: boolean;
    update?: (s: PartState) => void;
  } = {}): Part {
    const object = this.bake();
    const empty = (p?: V3, parent: THREE.Object3D = object) => { if (!p) return undefined; const e = new THREE.Object3D(); e.position.set(p[0], p[1], p[2]); parent.add(e); return e; };
    const part: Part = { object, dispose: () => this.dispose() };
    const tip = empty(o.tip), hilt = empty(o.hilt), muzzle = empty(o.muzzle);
    if (tip) part.tip = tip;
    if (hilt) part.hilt = hilt;
    if (muzzle) { part.muzzle = muzzle; if (o.muzzleRot) muzzle.rotation.set(o.muzzleRot[0], o.muzzleRot[1], o.muzzleRot[2]); }
    if (o.lift !== undefined) part.lift = o.lift;
    if (o.hidesBall) part.hidesBall = true;
    if (o.hidesNose) part.hidesNose = true;
    if (o.update) part.update = o.update;
    object.userData.dispose = part.dispose;
    return part;
  }
}

// ------------------------------------------------------------------------------------------------ labels

export interface Rect { x: number; y: number; w: number; h: number }

/** Canvas atlas for stickers, labels and tags of one part. */
export class Atlas {
  readonly size: number;
  readonly canvas: HTMLCanvasElement;
  readonly g: CanvasRenderingContext2D;
  readonly tex: THREE.CanvasTexture;
  private x = 0; private y = 0; private rowH = 0;

  constructor(size = 512) {
    this.size = size;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.g = this.canvas.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
  }

  /** Reserve w x h pixels and draw into them (origin at the top left of the region, clipped). */
  add(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): Rect {
    if (this.x + w > this.size) { this.x = 0; this.y += this.rowH + 4; this.rowH = 0; }
    if (this.y + h > this.size) console.warn('label atlas is full');
    const r = { x: this.x, y: this.y, w, h }, g = this.g;
    g.save(); g.translate(r.x, r.y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
    this.x += w + 4; this.rowH = Math.max(this.rowH, h);
    this.tex.needsUpdate = true;
    return r;
  }

  private remap(geo: THREE.BufferGeometry, r: Rect): THREE.BufferGeometry {
    const uv = geo.attributes.uv, s = this.size, e = 0.6;
    const u0 = (r.x + e) / s, u1 = (r.x + r.w - e) / s, v0 = 1 - (r.y + r.h - e) / s, v1 = 1 - (r.y + e) / s;
    const flip = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = v0 + (v1 - v0) * uv.getY(i);
      uv.setXY(i, u0 + (u1 - u0) * u, v); flip[i * 2] = u0 + (u1 - u0) * (1 - u); flip[i * 2 + 1] = v;
    }
    geo.setAttribute('uvFlip', new THREE.BufferAttribute(flip, 2));
    return geo;
  }

  /** Flat label in the XY plane facing +Z, centred. */
  quad(r: Rect, width: number, height = width * r.h / r.w, double = false): THREE.BufferGeometry {
    const g = this.remap(new THREE.PlaneGeometry(width, height), r);
    if (!double) return g;
    const back = this.remap(new THREE.PlaneGeometry(width, height), r).rotateY(Math.PI);
    return joinGeo([g, back]);
  }

  /** Label bent around the Y axis (radius), centred on +Z. `width` is the arc length. */
  wrap(r: Rect, radius: number, width: number, height = width * r.h / r.w, seg = 8): THREE.BufferGeometry {
    const a = width / radius;
    // CylinderGeometry starts at +Z for theta 0 and u runs with theta
    return this.remap(new THREE.CylinderGeometry(radius, radius, height, seg, 1, true, -a / 2, a), r);
  }
}

export const FONT = '"Arial Narrow", "Liberation Sans Narrow", "DejaVu Sans Condensed", "Helvetica Neue", Arial, sans-serif';

/** Draw lines of text so that they fill the box (each line is fitted to the width). */
export function fitText(g: CanvasRenderingContext2D, lines: string[], x: number, y: number, w: number, h: number, color = '#111', style = 'bold', font = FONT): void {
  const lh = h / lines.length;
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => {
    let px = lh * 0.9;
    g.font = `${style} ${px}px ${font}`;
    const tw = g.measureText(t).width;
    if (tw > w) { px *= w / tw; g.font = `${style} ${px}px ${font}`; }
    g.fillText(t, x + w / 2, y + lh * (i + 0.5) + px * 0.04);
  });
}

export interface StickerOpts {
  bg?: string; fg?: string; border?: string; round?: number; style?: string; pad?: number; font?: string;
  /** extra drawing below the text (after the background) */
  under?: (g: CanvasRenderingContext2D, w: number, h: number) => void;
  /** extra drawing above the text */
  over?: (g: CanvasRenderingContext2D, w: number, h: number) => void;
}
/** A rounded sticker with fitted text. Transparent outside the rounded rectangle. */
export function sticker(a: Atlas, w: number, h: number, lines: string[], o: StickerOpts = {}): Rect {
  return a.add(w, h, (g) => {
    const r = o.round ?? Math.min(w, h) * 0.14, b = o.border ? Math.max(2, Math.min(w, h) * 0.06) : 0;
    g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, r); g.fillStyle = o.border ?? o.bg ?? '#fff'; g.fill();
    if (b) { g.beginPath(); g.roundRect(1 + b, 1 + b, w - 2 - 2 * b, h - 2 - 2 * b, Math.max(r - b, 0)); g.fillStyle = o.bg ?? '#fff'; g.fill(); }
    o.under?.(g, w, h);
    const pad = (o.pad ?? 0.1) * Math.min(w, h) + b;
    if (lines.length) fitText(g, lines, pad, pad, w - 2 * pad, h - 2 * pad, o.fg ?? '#111', o.style ?? 'bold', o.font);
    o.over?.(g, w, h);
  });
}

// ------------------------------------------------------------------------------------------------ geometry

/** Give a geometry one constant vertex colour (for meshes that are not baked through a Kit, e.g. instanced ones). */
export function tinted(geo: THREE.BufferGeometry, col: number): THREE.BufferGeometry {
  const c = new THREE.Color(col), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

/** Concatenate geometries (position, normal, uv, colour; white where a piece has none); inputs are disposed. */
export function joinGeo(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], uvf: number[] = [], col: number[] = [], idx: number[] = [], flips = list.some((g) => g.attributes.uvFlip);
  for (const g of list) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const base = pos.length / 3, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, uf = g.attributes.uvFlip ?? u, c = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      if (u) { uv.push(u.getX(i), u.getY(i)); uvf.push(uf.getX(i), uf.getY(i)); } else { uv.push(0, 0); uvf.push(0, 0); }
      if (c) col.push(c.getX(i), c.getY(i), c.getZ(i)); else col.push(1, 1, 1);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(base + i);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (flips) out.setAttribute('uvFlip', new THREE.Float32BufferAttribute(uvf, 2));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
}

/** Piecewise smooth curve through t0,v0,t1,v1,... */
export function ramp(pts: number[]): (t: number) => number {
  return (t) => {
    if (t <= pts[0]) return pts[1];
    for (let i = 2; i < pts.length; i += 2) if (t <= pts[i]) { const u = (t - pts[i - 2]) / (pts[i] - pts[i - 2]), s = u * u * (3 - 2 * u); return pts[i - 1] + (pts[i + 1] - pts[i - 1]) * s; }
    return pts[pts.length - 1];
  };
}

/** Transform a geometry in place and return it (for building compound shapes before `add`). */
export function xf(geo: THREE.BufferGeometry, m: THREE.Matrix4): THREE.BufferGeometry { geo.applyMatrix4(m); return geo; }

/** Weld seams and recompute smooth normals (drops uv). Use after displacing vertices. */
export function smooth(geo: THREE.BufferGeometry, tolerance = 1e-4): THREE.BufferGeometry {
  geo.deleteAttribute('normal'); geo.deleteAttribute('uv');
  const g = mergeVertices(geo, tolerance);
  g.computeVertexNormals();
  geo.dispose();
  return g;
}

/** Move every vertex with `fn` and fix the normals. `weld` gives smooth shading across seams (drops uv). */
export function warp(geo: THREE.BufferGeometry, fn: (p: THREE.Vector3) => void, weld = true): THREE.BufferGeometry {
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); fn(v); pos.setXYZ(i, v.x, v.y, v.z); }
  if (weld) return smooth(geo);
  geo.computeVertexNormals();
  return geo;
}

/** Lathe around Y from a flat list r0,y0,r1,y1,... (bottom to top). Normals always point outwards. */
export function lathe(profile: number[], seg = 16): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < profile.length; i += 2) pts.push(new THREE.Vector2(Math.max(profile[i], 1e-5), profile[i + 1]));
  const g = new THREE.LatheGeometry(pts, seg);
  // make sure the surface faces outwards whatever the direction of the profile
  const p = g.attributes.position, idx = g.index!;
  let vol = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < idx.count; i += 3) { a.fromBufferAttribute(p, idx.getX(i)); b.fromBufferAttribute(p, idx.getX(i + 1)); c.fromBufferAttribute(p, idx.getX(i + 2)); vol += a.dot(b.cross(c)); }
  if (vol < 0) {
    for (let i = 0; i < idx.count; i += 3) { const t = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, t); }
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  }
  return g;
}

export interface TubeOpts {
  /** segments along the path */
  seg?: number;
  /** segments around */
  sides?: number;
  closed?: boolean;
  /** close the ends with a fan (default true) */
  cap?: boolean;
  /** cross section scale along the two frame axes, e.g. [1, 0.2] for a ribbon */
  shape?: [number, number] | ((t: number) => [number, number]);
  /** catmull-rom tension, 0 = sharp corners .. 0.5 = round */
  tension?: number;
  /** rotate the cross section around the path (radians at t) */
  roll?: (t: number) => number;
  /** fixed reference direction for the first section axis (shape[0]); shape[1] is then tangent x ref. Use [0,0,1] for
   *  paths in the XY plane: shape = [thickness in Z, width in the plane]. Without it three's frames are used. */
  ref?: V3;
}
/** Tube along points with a radius that may change along the way (t = 0..1). */
export function tube(path: V3[] | THREE.Curve<THREE.Vector3>, radius: number | ((t: number) => number), o: TubeOpts = {}): THREE.BufferGeometry {
  const closed = o.closed ?? false;
  const curve = Array.isArray(path) ? new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed, 'catmullrom', o.tension ?? 0.5) : path;
  const seg = o.seg ?? (Array.isArray(path) ? path.length * 4 : 24), sides = o.sides ?? 8;
  const fr = curve.computeFrenetFrames(seg, closed);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    curve.getPointAt(closed && i === seg ? 0 : t, p);
    const r = typeof radius === 'number' ? radius : radius(t);
    const sh = typeof o.shape === 'function' ? o.shape(t) : o.shape ?? [1, 1];
    const roll = o.roll ? o.roll(t) : 0;
    const Nn = fr.normals[i], Bn = fr.binormals[i];
    if (o.ref) { const T = fr.tangents[i]; Nn.set(o.ref[0], o.ref[1], o.ref[2]); Nn.addScaledVector(T, -Nn.dot(T)).normalize(); Bn.crossVectors(T, Nn); }
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2 + roll, ca = Math.cos(a), sa = Math.sin(a);
      // position on the (possibly elliptic) section, normal of an ellipse
      pos.push(p.x + r * (ca * sh[0] * Nn.x + sa * sh[1] * Bn.x), p.y + r * (ca * sh[0] * Nn.y + sa * sh[1] * Bn.y), p.z + r * (ca * sh[0] * Nn.z + sa * sh[1] * Bn.z));
      n.set(0, 0, 0).addScaledVector(Nn, ca * sh[1]).addScaledVector(Bn, sa * sh[0]).normalize();
      nor.push(n.x, n.y, n.z); uv.push(t, j / sides);
    }
  }
  const row = sides + 1;
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
    const a = i * row + j, b = a + row;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  if (!closed && o.cap !== false) {
    for (const end of [0, seg]) {
      const c = pos.length / 3, t = fr.tangents[end], s = end === 0 ? -1 : 1;
      curve.getPointAt(end / seg, p);
      pos.push(p.x, p.y, p.z); nor.push(t.x * s, t.y * s, t.z * s); uv.push(end / seg, 0.5);
      const first = pos.length / 3;
      for (let j = 0; j <= sides; j++) { const k = end * row + j; pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); nor.push(t.x * s, t.y * s, t.z * s); uv.push(end / seg, j / sides); }
      for (let j = 0; j < sides; j++) { if (end === 0) idx.push(c, first + j + 1, first + j); else idx.push(c, first + j, first + j + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export const rbox = (w: number, h: number, d: number, r = Math.min(w, h, d) * 0.18, seg = 2): THREE.BufferGeometry => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, Math.min(w, h, d) * 0.499));
export const box = (w: number, h: number, d: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d);
export const sph = (r: number, w = 12, h = 8): THREE.BufferGeometry => new THREE.SphereGeometry(r, w, h);
/** Cylinder along Y. `y0` = true puts the bottom at the origin. */
export const cyl = (rTop: number, rBot: number, h: number, seg = 12, y0 = false, open = false): THREE.BufferGeometry => {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);
  return y0 ? g.translate(0, h / 2, 0) : g;
};
export const cone = (r: number, h: number, seg = 10, y0 = false): THREE.BufferGeometry => { const g = new THREE.ConeGeometry(r, h, seg); return y0 ? g.translate(0, h / 2, 0) : g; };
export const torus = (R: number, r: number, sides = 8, seg = 20, arc = Math.PI * 2): THREE.BufferGeometry => new THREE.TorusGeometry(R, r, sides, seg, arc);
/** Cylinder with bevelled edges (base at y = 0). */
export function can(r: number, h: number, bevel = Math.min(r, h) * 0.15, seg = 16): THREE.BufferGeometry {
  return lathe([0, 0, r - bevel, 0, r, bevel, r, h - bevel, r - bevel, h, 0, h], seg);
}
/** Extrude a 2D outline (x,y pairs, counter-clockwise) along Z, centred on z = 0. */
export function extrude(pts: [number, number][] | THREE.Shape, depth: number, bevel = 0, bevelSeg = 2, curveSeg = 8): THREE.BufferGeometry {
  const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  const d = Math.max(depth - 2 * bevel, 1e-4);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: bevelSeg, curveSegments: curveSeg });
  return g.translate(0, 0, -d / 2);
}
/** Displaced sphere: `fn` returns the radius factor for a unit direction. Smooth normals, no uv. */
export function blob(r: number, fn: (d: THREE.Vector3) => number, w = 16, h = 12): THREE.BufferGeometry {
  const d = new THREE.Vector3();
  return warp(new THREE.SphereGeometry(r, w, h), (p) => { d.copy(p).normalize(); p.copy(d).multiplyScalar(r * fn(d)); });
}

export function hash3(x: number, y: number, z: number): number {
  let h = Math.imul(Math.floor(x) | 0, 374761393) ^ Math.imul(Math.floor(y) | 0, 668265263) ^ Math.imul(Math.floor(z) | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/** Smooth value noise, -1..1 */
export function noise3(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (i: number, j: number, k: number) => hash3(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}

/** Mix two hex colours (in linear space), returns a new Color. */
export function mixCol(a: number, b: number, t: number): THREE.Color { return new THREE.Color(a).lerp(new THREE.Color(b), t); }

/**
 * Coil spring along +Y that can change its length every frame without allocating.
 * `set(length, radiusFactor)` rewrites the vertices.
 */
export function coil(coils: number, radius: number, wire: number, sides = 6, perCoil = 14): { geo: THREE.BufferGeometry; set(length: number, radiusFactor?: number, bulge?: number): void } {
  const seg = Math.round(coils * perCoil), row = sides + 1, count = (seg + 1) * row;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), idx: number[] = [];
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * row + j, b = a + row; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(idx);
  const set = (length: number, rf = 1, bulge = 0) => {
    const pitch = length / (coils * Math.PI * 2);
    let o = 0;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, a = t * coils * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const R = radius * rf * (1 + bulge * Math.sin(t * Math.PI));
      // tangent (-R sa, pitch, R ca), radial (ca, 0, sa), third axis = tangent x radial
      const tl = Math.hypot(R, pitch), tx = -R * sa / tl, ty = pitch / tl, tz = R * ca / tl;
      const bx = ty * sa, by = tz * ca - tx * sa, bz = -ty * ca;
      for (let j = 0; j <= sides; j++) {
        const b = (j / sides) * Math.PI * 2, cb = Math.cos(b), sb = Math.sin(b);
        const nx = ca * cb + bx * sb, ny = by * sb, nz = sa * cb + bz * sb;
        pos[o] = R * ca + wire * nx; pos[o + 1] = t * length + wire * ny; pos[o + 2] = R * sa + wire * nz;
        nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; o += 3;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
  };
  set(1);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 4);
  return { geo, set };
}

/** Deterministic per-build counter helpers are not needed: use rng(seed) from mat.ts for variation. */
export { rng, PAL, mat, patchFx, canvasTex } from '../mat.ts';
