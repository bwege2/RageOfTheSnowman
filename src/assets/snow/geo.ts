// Geometry toolkit for the snowman, costumes and hats: every piece is painted with vertex colours and a per-vertex
// roughness / metalness / glow, so that a whole costume merges into one mesh per body segment with one material.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BuildCtx } from '../contracts.ts';
import { mirrorText, patchFx } from '../mat.ts';

export type Col = THREE.ColorRepresentation;
export interface Paint { rough?: number; metal?: number; glow?: number }
export type G = THREE.BufferGeometry;

const KEEP = ['position', 'normal', 'uv', 'uvFlip', 'color', 'aPbr'];
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3();

/** Bake colour and pbr attributes and normalise the attribute set (position, normal, uv, color, aPbr + index). */
export function paint(g: G, color: Col, p: Paint = {}): G {
  const n = g.attributes.position.count;
  if (!g.index) { const idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uvFlip) g.setAttribute('uvFlip', g.attributes.uv.clone());
  _c.set(color);
  const col = new Float32Array(n * 3), pbr = new Float32Array(n * 3);
  const r = p.rough ?? 0.7, m = p.metal ?? 0, gl = p.glow ?? 0;
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; pbr[i * 3] = r; pbr[i * 3 + 1] = m; pbr[i * 3 + 2] = gl; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 3));
  g.morphAttributes = {};
  return g;
}

/** Untextured parts sample this corner of an atlas (keep the top-left 8 px of every atlas white). */
export function noUv(g: G): G {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const fl = g.attributes.uvFlip as THREE.BufferAttribute | undefined;
  for (let i = 0; i < uv.count; i++) { uv.setXY(i, 0.004, 0.996); fl?.setXY(i, 0.004, 0.996); }
  return g;
}
/** Map the existing 0..1 uv into a rectangle of an atlas given in pixels from the top-left corner. */
export function uvRect(g: G, x: number, y: number, w: number, h: number, size = 512): G {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  if (!g.attributes.uvFlip) g.setAttribute('uvFlip', uv.clone());
  const fl = g.attributes.uvFlip as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = 1 - (y + (1 - uv.getY(i)) * h) / size;
    uv.setXY(i, (x + u * w) / size, v); fl.setXY(i, (x + (1 - u) * w) / size, v); // uvFlip: mirrored inside the rectangle
  }
  g.userData.uv = true;
  return g;
}

/** Per-vertex colour from a function of the position (after painting). */
export function tint(g: G, fn: (x: number, y: number, z: number, c: THREE.Color, i: number) => void): G {
  const pos = g.attributes.position, col = g.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    _c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), _c, i);
    col.setXYZ(i, _c.r, _c.g, _c.b);
  }
  return g;
}

/** Move vertices with a function (normals are recomputed). */
export function warp(g: G, fn: (p: THREE.Vector3, i: number) => void, normals = true): G {
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) { _p.fromBufferAttribute(pos, i); fn(_p, i); pos.setXYZ(i, _p.x, _p.y, _p.z); }
  if (normals) g.computeVertexNormals();
  return g;
}

/** Faceted look on a smooth material. */
export function facet(g: G): G {
  const n = g.index ? g.toNonIndexed() : g;
  n.deleteAttribute('normal');
  n.computeVertexNormals();
  return n;
}

/** Translate, rotate (degrees, XYZ order), scale. */
export function tr(g: G, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): G {
  const d = Math.PI / 180;
  _q.setFromEuler(_e.set(rx * d, ry * d, rz * d, 'XYZ'));
  g.applyMatrix4(_m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)));
  return g;
}

/** give every geometry an index, normals and uvs, so that anything merges with anything */
function norm(g: G): G {
  const n = g.attributes.position.count;
  if (!g.index) { const idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uvFlip) g.setAttribute('uvFlip', g.attributes.uv.clone());
  g.morphAttributes = {};
  return g;
}

export function merge(list: G[]): G {
  for (const g of list) norm(g);
  if (list.length === 1) return list[0];
  const uv = list.some((g) => g.userData.uv);
  if (uv) for (const g of list) if (!g.userData.uv) noUv(g);
  const m = mergeGeometries(list, false);
  if (!m) throw new Error('merge failed: attribute sets differ');
  for (const g of list) g.dispose();
  if (uv) m.userData.uv = true;
  return m;
}

export function ptsOf(a: ReadonlyArray<readonly [number, number, number]>): THREE.Vector3[] {
  return a.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
}

export interface LimbOpts { radial?: number; steps?: number; caps?: boolean; knots?: number; seed?: number; squash?: number; closed?: boolean; straight?: boolean }

/**
 * Tube with a radius that changes along the way (twigs, straps, horns, cables). `radii` are spread evenly along the
 * path. `knots` adds bark-like bumps, `squash` flattens the cross-section (ribbons).
 */
export function limb(points: ReadonlyArray<readonly [number, number, number]> | THREE.Vector3[], radii: number | number[], o: LimbOpts = {}): G {
  const pts = (points[0] instanceof THREE.Vector3 ? points : ptsOf(points as ReadonlyArray<readonly [number, number, number]>)) as THREE.Vector3[];
  const radial = o.radial ?? 7, closed = o.closed ?? false;
  const steps = o.steps ?? Math.max(2, (pts.length - 1) * 4);
  const curve = pts.length > 2 && !o.straight ? new THREE.CatmullRomCurve3(pts, closed, 'centripetal') : null;
  const rr = typeof radii === 'number' ? [radii, radii] : radii;
  const radAt = (t: number) => { const f = t * (rr.length - 1), i = Math.min(Math.floor(f), rr.length - 2); return rr[i] + (rr[i + 1] - rr[i]) * (f - i); };
  const at = (t: number, out: THREE.Vector3) => {
    if (curve) return curve.getPoint(t, out);
    const f = t * (pts.length - 1), i = Math.min(Math.floor(f), pts.length - 2);
    return out.copy(pts[i]).lerp(pts[i + 1], f - i);
  };
  let sd = (o.seed ?? 1) * 7919 + 13;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const rings = steps + 1, nv = rings * (radial + 1) + (o.caps === false || closed ? 0 : 2);
  const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx: number[] = [];
  const P = new THREE.Vector3(), Pn = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), Tp = new THREE.Vector3();
  const ax = new THREE.Vector3(), q = new THREE.Quaternion();
  const knotAt: number[] = [], knotPh: number[] = [];
  for (let k = 0; k < (o.knots ?? 0); k++) { knotAt.push(0.12 + rnd() * 0.76); knotPh.push(rnd() * Math.PI * 2); }
  for (let i = 0; i < rings; i++) {
    const t = i / steps;
    at(t, P);
    at(Math.min(t + 1e-3, 1), Pn); T.copy(Pn).sub(P);
    if (T.lengthSq() < 1e-12) { at(Math.max(t - 1e-3, 0), Pn); T.copy(P).sub(Pn); }
    T.normalize();
    if (i === 0) {
      N.set(0, 0, 1); if (Math.abs(T.z) > 0.9) N.set(1, 0, 0);
      N.addScaledVector(T, -N.dot(T)).normalize();
    } else {
      ax.crossVectors(Tp, T);
      if (ax.lengthSq() > 1e-12) { q.setFromAxisAngle(ax.normalize(), Math.acos(Math.min(1, Math.max(-1, Tp.dot(T))))); N.applyQuaternion(q); }
      N.addScaledVector(T, -N.dot(T)).normalize();
    }
    Tp.copy(T);
    B.crossVectors(T, N);
    const r = radAt(t);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      let rad = r;
      for (let k = 0; k < knotAt.length; k++) {
        const d = (t - knotAt[k]) * 9, w = Math.cos(a - knotPh[k]) * 0.5 + 0.5;
        rad += r * 0.55 * Math.exp(-d * d) * w * w;
      }
      const cx = Math.cos(a) * rad, cy = Math.sin(a) * rad * (o.squash ?? 1);
      const v = (i * (radial + 1) + j) * 3;
      pos[v] = P.x + N.x * cx + B.x * cy; pos[v + 1] = P.y + N.y * cx + B.y * cy; pos[v + 2] = P.z + N.z * cx + B.z * cy;
      uv[(v / 3) * 2] = j / radial; uv[(v / 3) * 2 + 1] = t;
    }
    if (i < steps) for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  if (o.caps !== false && !closed) {
    const c0 = rings * (radial + 1), c1 = c0 + 1;
    at(0, P); at(1e-3, Pn); T.copy(P).sub(Pn).normalize(); P.addScaledVector(T, radAt(0) * 0.5);
    pos.set([P.x, P.y, P.z], c0 * 3); uv.set([0.5, 0], c0 * 2);
    at(1, P); at(1 - 1e-3, Pn); T.copy(P).sub(Pn).normalize(); P.addScaledVector(T, radAt(1) * 0.5);
    pos.set([P.x, P.y, P.z], c1 * 3); uv.set([0.5, 1], c1 * 2);
    for (let j = 0; j < radial; j++) {
      idx.push(c0, j, j + 1);
      const a = steps * (radial + 1) + j; idx.push(c1, a + 1, a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the seam vertices are doubled: give both the same normal
  const nor = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < rings; i++) {
    const a = i * (radial + 1), b = a + radial;
    _p.set(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize();
    nor.setXYZ(a, _p.x, _p.y, _p.z); nor.setXYZ(b, _p.x, _p.y, _p.z);
  }
  return g;
}

/** Welded icosphere with optional lumps: stones, coal, pompoms, buns. Smooth unless `flat`. */
export function blob(r: number, detail = 2, lumps = 0, seed = 1, flat = false): G {
  let g: G = new THREE.IcosahedronGeometry(r, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, r * 1e-4);
  if (lumps > 0) {
    let s = seed * 9301 + 49297;
    const offs: number[] = [];
    for (let i = 0; i < 6; i++) { s = (s * 233280 + 12345) % 2147483647; offs.push((s / 2147483647) * 6.283); }
    warp(g, (p) => {
      const n = Math.sin(p.x / r * 2.1 + offs[0]) * Math.sin(p.y / r * 2.3 + offs[1]) * Math.sin(p.z / r * 1.9 + offs[2])
        + 0.5 * Math.sin(p.x / r * 4.3 + offs[3]) * Math.sin(p.y / r * 3.9 + offs[4]) * Math.sin(p.z / r * 4.7 + offs[5]);
      p.multiplyScalar(1 + n * lumps);
    }, false);
  }
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return flat ? facet(g) : g;
}

/** Curved slab that hugs a sphere around `cy`: azimuth / elevation ranges in degrees, thickness th outwards from R. */
export function plate(R: number, th: number, az0: number, az1: number, el0: number, el1: number, nu = 8, nv = 6, cy = 0): G {
  const g = new THREE.BoxGeometry(1, 1, 1, nu, nv, 1), d = Math.PI / 180;
  return warp(g, (p) => {
    const u = p.x + 0.5, v = p.y + 0.5, w = p.z + 0.5;
    const edge = Math.min(u, 1 - u, v, 1 - v);
    const r = R + th * w * (edge < 1e-4 ? 0.3 : 1);
    const a = (az1 + (az0 - az1) * u) * d, e = (el0 + (el1 - el0) * v) * d;
    p.set(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r + cy, Math.sin(a) * Math.cos(e) * r);
  });
}

/** Box with bevelled edges. */
export function rbox(w: number, h: number, d: number, bevel = 0.01): G {
  const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3);
  const hx = w / 2, hy = h / 2, hz = d / 2, b = Math.min(bevel, hx * 0.9, hy * 0.9, hz * 0.9);
  const inner = (v: number, half: number) => (Math.abs(v) < half - 1e-6 ? Math.sign(v) * (half - b) : v);
  const cl = (v: number, half: number) => Math.max(-(half - b), Math.min(half - b, v));
  warp(g, (p) => {
    p.set(inner(p.x, hx), inner(p.y, hy), inner(p.z, hz));
    const cx = cl(p.x, hx), cy = cl(p.y, hy), cz = cl(p.z, hz);
    const l = Math.hypot(p.x - cx, p.y - cy, p.z - cz);
    if (l > 1e-9) p.set(cx + ((p.x - cx) / l) * b, cy + ((p.y - cy) / l) * b, cz + ((p.z - cz) / l) * b);
  });
  return g;
}

/** Lathe from [radius, height] pairs. */
export function lathe(profile: ReadonlyArray<readonly [number, number]>, seg = 16): G {
  return new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), seg);
}

/** Flat shape with thickness and bevel, in the XY plane, centred in z. */
export function slab(shape: THREE.Shape, depth: number, bevel = 0.004, curve = 6): G {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(depth - bevel * 2, 1e-4), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: curve });
  g.translate(0, 0, -Math.max(depth - bevel * 2, 1e-4) / 2);
  return g;
}

export interface ToyOpts { map?: THREE.Texture | null; rim?: number; side?: THREE.Side; transparent?: boolean; opacity?: number; rageGlow?: boolean; pupil?: { value: THREE.Color } }

/**
 * Standard material that reads colour from vertex colours and roughness / metalness / glow from `aPbr`.
 * With `rageGlow` the glow attribute works as "ember": values above 0.75 always burn, everything glows with rage.
 */
export function toyMat(ctx: BuildCtx, o: ToyOpts = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1, side: o.side ?? THREE.FrontSide, transparent: o.transparent ?? false, opacity: o.opacity ?? 1 });
  if (o.map) m.map = o.map;
  const pupil = o.pupil;
  return patchFx(m, ctx.fx, o.rim ?? 1, (s) => {
    if (pupil) s.uniforms.uPupil = pupil;
    if (o.map) mirrorText(s, 'attr');
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aPbr; varying vec3 vPbr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPbr;${pupil ? ' uniform vec3 uPupil;' : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vPbr.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vPbr.y;')
      .replace('#include <emissivemap_fragment>', o.rageGlow
        ? `#include <emissivemap_fragment>
{
  float g = vPbr.z;
  vec3 hot = mix(vec3(1.0, 0.16, 0.04), vec3(1.0, 0.62, 0.2), g);
  totalEmissiveRadiance += diffuseColor.rgb * 0.16;
  float flick = 0.85 + 0.15 * sin(uTime * 17.0 + vViewPosition.y * 40.0);
  ${pupil ? 'totalEmissiveRadiance += uPupil * step(0.75, g) * (1.0 + uRage * 1.5);' : 'totalEmissiveRadiance += diffuseColor.rgb * g;'}
  totalEmissiveRadiance += hot * g * uRage * 3.2 * flick * (1.0 - step(0.75, g) * 0.5);
}`
        : '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPbr.z;');
  }, `toy${o.rageGlow ? 'R' : ''}${pupil ? 'P' : ''}${o.map ? 'M' : ''}`);
}

/** Recompute smooth normals of an indexed geometry without allocating. `acc` must hold 3 floats per vertex. */
export function smoothNormals(pos: Float32Array, idx: ArrayLike<number>, out: Float32Array, i0 = 0, i1 = idx.length, v0 = 0, v1 = pos.length / 3): void {
  for (let i = v0 * 3; i < v1 * 3; i++) out[i] = 0;
  for (let i = i0; i < i1; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ax = pos[a], ay = pos[a + 1], az = pos[a + 2];
    const ux = pos[b] - ax, uy = pos[b + 1] - ay, uz = pos[b + 2] - az;
    const vx = pos[c] - ax, vy = pos[c + 1] - ay, vz = pos[c + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    out[a] += nx; out[a + 1] += ny; out[a + 2] += nz;
    out[b] += nx; out[b + 1] += ny; out[b + 2] += nz;
    out[c] += nx; out[c + 1] += ny; out[c + 2] += nz;
  }
  for (let i = v0 * 3; i < v1 * 3; i += 3) {
    const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1;
    out[i] /= l; out[i + 1] /= l; out[i + 2] /= l;
  }
}
