// The face: coal eyes with ember pupils and lid cuts, twig brows, a carved mouth with ice teeth, carrot nose.
// Everything lives in ONE mesh. Rigid pieces (brows, nose, KO crosses ...) are moved by rewriting their vertices,
// eyes and mouth are rebuilt from a handful of numbers per expression, so faces can blend, blink and tremble.
import * as THREE from 'three';
import type { BuildCtx, Face } from '../contracts.ts';
import { sph } from './ball.ts';
import { blob, facet, lathe, limb, merge, paint, smoothNormals, tint, toyMat, tr, warp, type Col, type G } from './geo.ts';

export interface EyeP { size: number; wide: number; top: number; tilt: number; bot: number; btilt: number; arc: number; px: number; py: number; ps: number }
export interface BrowP { y: number; a: number; out: number }
export interface MouthP { w: number; y: number; curve: number; open: number; bias: number; skew: number; tu: number; tl: number; wob: number; round: number; shift: number }
type Part<T> = { [K in keyof T]?: T[K] };
export interface FaceDef { e?: Part<EyeP>; eL?: Part<EyeP>; eR?: Part<EyeP>; b?: Part<BrowP>; bL?: Part<BrowP>; bR?: Part<BrowP>; m?: Part<MouthP>; ko?: number; dizzy?: number; tear?: number }

export interface EyeSpec { az: number; el: number; size: number; side: 0 | 1; brow: boolean; roll?: number }
export interface FaceStyle {
  eyes?: EyeSpec[];
  pupil?: Col; coal?: Col; brow?: Col; browScale?: number; browThick?: number;
  /** hairy eyebrows instead of twigs */
  bushy?: boolean;
  lips?: Col | null; lashes?: Col | null; bags?: Col | null; blush?: Col | null;
  teeth?: Col; mouthEl?: number; mouthScale?: number;
  noseScale?: number; noseAz?: number; noseEl?: number; noseColor?: Col; nose2?: boolean;
  /** tweak the presets (applied on top of the default expression table) */
  faces?: Partial<Record<Face, FaceDef>>;
  /** applied to every expression */
  all?: FaceDef;
  /** yaw, pitch, roll of the whole face against the head, degrees (SLOPPY) */
  skew?: [number, number, number];
}

const EYE0: EyeP = { size: 1, wide: 1, top: 1.3, tilt: 0, bot: -1.3, btilt: 0, arc: 0, px: 0.2, py: 0, ps: 0.27 };
const BROW0: BrowP = { y: 0, a: 0, out: 0 };
const MOUTH0: MouthP = { w: 1, y: 0, curve: 0, open: 0, bias: 0.5, skew: 0, tu: 0, tl: 0, wob: 0, round: 0.5, shift: 0 };

// The expression table. Angles in degrees, lid lines in eye radii (1 = top of the eye), mouth opening in metres.
export const FACES: Record<Face, FaceDef> = {
  neutral: { e: { top: 0.5, tilt: 0.38, px: 0.22 }, b: { a: 15 }, m: { w: 0.74, curve: -0.55, skew: 0.12, shift: 6 } },
  angry: {
    e: { size: 1.08, top: 0.22, tilt: 0.8, bot: -0.92, ps: 0.2, px: 0.25 }, b: { a: 31, y: -0.012, out: 0.006 },
    m: { w: 1.02, curve: -0.95, open: 0.05, tu: 1, tl: 1, round: 0.28 },
  },
  effort: {
    e: { top: 0.1, tilt: 0.62, bot: -0.12, btilt: -0.62, ps: 0, wide: 1.08 }, b: { a: 37, y: -0.02, out: 0.008 },
    m: { w: 1.12, curve: -0.25, open: 0.04, tu: 1, tl: 1, round: 0.2, wob: 0.25 },
  },
  pain: {
    eL: { size: 1.22, ps: 0.13, px: 0, py: 0.1 }, eR: { top: 0.12, tilt: 0.7, bot: -0.12, btilt: -0.7, ps: 0 },
    bL: { a: -24, y: 0.03 }, bR: { a: -12, y: -0.005 },
    m: { w: 0.9, y: -0.012, curve: -0.3, open: 0.078, bias: 0.45, tu: 0.75, tl: 0.5, wob: 0.7, round: 0.5 },
  },
  shock: {
    e: { size: 1.38, wide: 0.92, ps: 0.11, px: 0.05, py: 0 }, b: { a: -9, y: 0.055, out: 0.01 },
    m: { w: 0.4, y: -0.018, open: 0.088, round: 0.5, shift: 20 },
  },
  dizzy: { e: { size: 0.01, ps: 0 }, bL: { a: -17, y: 0.022 }, bR: { a: 12, y: -0.008 }, m: { w: 0.8, wob: 1.25, open: 0.006, shift: 8 }, dizzy: 1 },
  ko: {
    e: { size: 0.01, ps: 0 }, b: { a: -27, y: 0.012 },
    m: { w: 0.72, y: -0.01, curve: -0.5, open: 0.055, skew: -0.55, round: 0.6, tu: 0.4, bias: 0.3, shift: 10 }, ko: 1,
  },
  grin: {
    e: { top: 0.5, tilt: 0.6, bot: -0.3, arc: 0.42, ps: 0.24, px: 0.22 }, b: { a: 25, y: 0.002 },
    m: { w: 1.18, y: 0.008, curve: 1.05, open: 0.064, bias: 0.12, tu: 1, round: 0.5 },
  },
  smug: {
    e: { top: 0.12, tilt: 0.06, py: -0.12, ps: 0.26 }, eL: { px: 0.42 }, eR: { px: -0.42 },
    bL: { a: 20, y: -0.012 }, bR: { a: -7, y: 0.04, out: 0.006 },
    m: { w: 0.7, curve: 0.5, skew: 0.75, y: 0.004, shift: 12 },
  },
  sad: {
    e: { size: 1.06, top: 0.5, tilt: -0.55, py: -0.3, ps: 0.3, px: 0.1 }, b: { a: -29, y: 0.016 },
    m: { w: 0.5, y: -0.008, curve: -1.0, wob: 0.3, shift: 14 }, tear: 1,
  },
};

// flat parameter vector
const NE = 10, NB = 3, NM = 11;
const O_EL = 0, O_ER = NE, O_BL = NE * 2, O_BR = O_BL + NB, O_M = O_BR + NB, O_KO = O_M + NM, O_DIZZY = O_KO + 1, O_TEAR = O_KO + 2, NP = O_KO + 3;
const EK = ['size', 'wide', 'top', 'tilt', 'bot', 'btilt', 'arc', 'px', 'py', 'ps'] as const;
const BK = ['y', 'a', 'out'] as const;
const MK = ['w', 'y', 'curve', 'open', 'bias', 'skew', 'tu', 'tl', 'wob', 'round', 'shift'] as const;

function pack(defs: (FaceDef | undefined)[]): Float32Array {
  const p = new Float32Array(NP);
  const eL = { ...EYE0 }, eR = { ...EYE0 }, bL = { ...BROW0 }, bR = { ...BROW0 }, m = { ...MOUTH0 };
  let ko = 0, dizzy = 0, tear = 0;
  for (const d of defs) {
    if (!d) continue;
    Object.assign(eL, d.e, d.eL); Object.assign(eR, d.e, d.eR); Object.assign(bL, d.b, d.bL); Object.assign(bR, d.b, d.bR); Object.assign(m, d.m);
    ko = d.ko ?? ko; dizzy = d.dizzy ?? dizzy; tear = d.tear ?? tear;
  }
  EK.forEach((k, i) => { p[O_EL + i] = eL[k]; p[O_ER + i] = eR[k]; });
  BK.forEach((k, i) => { p[O_BL + i] = bL[k]; p[O_BR + i] = bR[k]; });
  MK.forEach((k, i) => { p[O_M + i] = m[k]; });
  p[O_KO] = ko; p[O_DIZZY] = dizzy; p[O_TEAR] = tear;
  return p;
}

interface Range { v0: number; vn: number; i0: number; in: number }
const D2R = Math.PI / 180;
/** where the features sit on the head (degrees). Low enough that a helmet down to the brows leaves the eyes free. */
export const EYE_AZ = 38, EYE_EL = 13, MOUTH_EL = -28, NOSE_EL = -3;
const EYE_R = 0.057, EYE_SEG = 20, EYE_RINGS = 5, PUP_SEG = 10;
const MOUTH_COLS = 24, TEETH_U = [-0.8, -0.56, -0.33, -0.1, 0.13, 0.36, 0.6, 0.8], TEETH_L = [-0.7, -0.44, -0.2, 0.04, 0.3, 0.52, 0.72];
const MISSING_U = 5; // the gap that tells his story

const _n = new THREE.Vector3(), _ex = new THREE.Vector3(), _ey = new THREE.Vector3(), _c = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
const _q = new THREE.Quaternion();

/** right-handed frame on the head: n = outwards, ey = up, ex = towards the far side (so +ex is "outer" for the far eye) */
function frame(az: number, el: number, rot: number): void {
  sph(az, el, _n);
  const a = az * D2R;
  _ex.set(Math.sin(a), 0, -Math.cos(a));
  _ey.crossVectors(_n, _ex);
  if (rot !== 0) { _q.setFromAxisAngle(_n, rot * D2R); _ex.applyQuaternion(_q); _ey.applyQuaternion(_q); }
}

export class FaceRig {
  readonly mesh: THREE.Mesh;
  private readonly R: number;
  private readonly style: FaceStyle;
  private readonly eyes: EyeSpec[];
  private readonly presets: Record<Face, Float32Array>;
  private readonly cur: Float32Array;
  private tgt: Float32Array;
  private readonly pos: Float32Array; private readonly nor: Float32Array;
  private readonly rest: Float32Array; private readonly restN: Float32Array;
  private readonly idx: ArrayLike<number>;
  private readonly rEye: Range[] = []; private readonly rPupil: Range[] = []; private readonly rBrow: (Range | null)[] = [];
  private readonly rX: Range[] = []; private readonly rSpiral: Range[] = []; private readonly rLash: (Range | null)[] = []; private readonly rBag: (Range | null)[] = [];
  private readonly rMouth: Range; private readonly rLips: Range; private readonly rTeeth: Range; private readonly rNose: Range;
  private readonly rNose2: Range | null = null; private readonly rTear: Range; private readonly rBlush: Range[] = [];
  private face: Face = 'neutral';
  private dirty = true;
  private blink = 0; private blinkIn = 1.7;
  private time = 0;
  private boost = 1;
  private noseOn = true;
  private topY = 0; private botY = 0;
  private readonly geo: G;
  readonly pupilColor: { value: THREE.Color };
  readonly material: THREE.MeshStandardMaterial;

  constructor(ctx: BuildCtx, radius: number, style: FaceStyle = {}, seed = 1) {
    this.R = radius; this.style = style;
    this.eyes = style.eyes ?? [
      { az: -EYE_AZ, el: EYE_EL, size: 1, side: 0, brow: true },
      { az: EYE_AZ, el: EYE_EL, size: 1, side: 1, brow: true },
    ];
    this.presets = {} as Record<Face, Float32Array>;
    for (const f of Object.keys(FACES) as Face[]) this.presets[f] = pack([FACES[f], style.all, style.faces?.[f]]);
    this.cur = this.presets.neutral.slice(); this.tgt = this.presets.neutral;

    const coal = style.coal ?? 0x121319, browC = style.brow ?? 0x2e1a0e, bs = style.browScale ?? 1;
    const parts: G[] = [];
    let vAt = 0, iAt = 0;
    const add = (g: G): Range => { const r = { v0: vAt, vn: g.attributes.position.count, i0: iAt, in: g.index!.count }; vAt += r.vn; iAt += r.in; parts.push(g); return r; };
    const bar = (a: number, z: number) => tr(facet(limb([[-0.055, 0, 0], [0.055, 0, 0]], [0.012, 0.016, 0.013], { radial: 5, steps: 3 })), 0, 0, z, 0, 0, a);

    for (const e of this.eyes) {
      const m = e.side === 0 ? 1 : -1;
      this.rEye.push(add(paint(eyeDome(), coal, { rough: 0.32, glow: 0.05 })));
      this.rPupil.push(add(tint(paint(new THREE.CircleGeometry(1, PUP_SEG), 0xffb060, { rough: 0.4, glow: 1 }), (x, y, _z, c) => { if (x * x + y * y < 0.01) c.set(0xfff0c0); })));
      this.rBrow.push(e.brow ? add((style.bushy ? bushGeo : browGeo)(m, bs, style.browThick ?? 1, browC, seed + e.side)) : null);
      this.rX.push(add(paint(merge([bar(45, 0), bar(-45, 0.004)]), coal, { rough: 0.4, glow: 0.1 })));
      this.rSpiral.push(add(paint(spiralGeo(), coal, { rough: 0.4, glow: 0.1 })));
      this.rLash.push(style.lashes ? add(lashGeo(m, style.lashes)) : null);
      this.rBag.push(style.bags ? add(paint(limb([[-0.04, 0.012, 0], [-0.02, -0.004, 0.004], [0, -0.009, 0.005], [0.02, -0.004, 0.004], [0.04, 0.012, 0]], [0.004, 0.011, 0.012, 0.011, 0.004], { radial: 6, squash: 0.45 }), style.bags, { rough: 0.9 })) : null);
    }
    this.rMouth = add(paint(gridGeo(MOUTH_COLS, 3), 0x090b18, { rough: 0.6, glow: 0.14 }));
    this.rLips = add(paint(merge([gridGeo(MOUTH_COLS, 1), gridGeo(MOUTH_COLS, 1)]), style.lips ?? 0xa9c0de, { rough: style.lips ? 0.35 : 0.9 }));
    const teeth: G[] = [];
    for (let i = 0; i < TEETH_U.length - 1 + TEETH_L.length - 1; i++) teeth.push(toothGeo());
    this.rTeeth = add(tint(paint(merge(teeth), style.teeth ?? 0xe6f4ff, { rough: 0.25 }), (_x, _y, _z, c, i) => { if (i % 8 < 4) c.multiplyScalar(0.62); }));
    this.rNose = add(carrotGeo(style.noseColor ?? 0xff7f1a, seed));
    if (style.nose2) this.rNose2 = add(carrotGeo(style.noseColor ?? 0xff7f1a, seed + 5));
    this.rTear = add(paint(lathe([[0, -0.02], [0.011, -0.016], [0.015, -0.006], [0.011, 0.008], [0.004, 0.022], [0, 0.03]], 8), 0x9fe0ff, { rough: 0.12, glow: 0.35 }));
    if (style.blush) for (let i = 0; i < 2; i++) this.rBlush.push(add(paint(tr(blob(0.034, 1), 0, 0, 0, 0, 0, 0, 1.25, 0.8, 0.14), style.blush, { rough: 0.9 })));

    this.geo = merge(parts);
    (this.geo.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    (this.geo.attributes.normal as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    this.pos = this.geo.attributes.position.array as Float32Array;
    this.nor = this.geo.attributes.normal.array as Float32Array;
    this.rest = this.pos.slice(); this.restN = this.nor.slice();
    this.idx = this.geo.index!.array;
    this.pupilColor = { value: new THREE.Color(style.pupil ?? 0xff7a1c).multiplyScalar(1.45) };
    this.material = toyMat(ctx, { rageGlow: true, pupil: this.pupilColor, rim: 0.3 });
    this.mesh = new THREE.Mesh(this.geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    if (style.skew) this.mesh.rotation.set(style.skew[2] * D2R, style.skew[0] * D2R, style.skew[1] * D2R, 'YZX');
    this.write();
  }

  set(face: Face, snap = false): void {
    if (!this.presets[face]) face = 'neutral';
    if (face === this.face && !snap) return;
    this.face = face; this.tgt = this.presets[face]; this.dirty = true;
    if (snap) this.cur.set(this.tgt);
  }

  /** bigger eyes on a smaller body */
  setBoost(k: number): void { if (Math.abs(k - this.boost) > 0.004) { this.boost = k; this.dirty = true; } }
  setNoseVisible(v: boolean): void { if (v !== this.noseOn) { this.noseOn = v; this.dirty = true; } }

  update(dt: number, time: number): void {
    this.time = time;
    const c = this.cur, t = this.tgt;
    let moving = false;
    const k = 1 - Math.exp(-dt * 34);
    for (let i = 0; i < NP; i++) { const d = t[i] - c[i]; if (Math.abs(d) > 1e-4) { c[i] += d * k; moving = true; } else c[i] = t[i]; }
    // blinking (not with crossed or spiral eyes)
    if (this.blink > 0) { this.blink = Math.max(0, this.blink - dt / 0.14); moving = true; }
    else if ((this.blinkIn -= dt) <= 0) { this.blinkIn = 2.2 + ((time * 7.31) % 1) * 3.2; if (c[O_KO] + c[O_DIZZY] < 0.1) this.blink = 1; }
    const f = this.face;
    if (moving || this.dirty || f === 'dizzy' || f === 'angry' || f === 'effort' || f === 'pain' || f === 'shock' || f === 'sad') { this.write(); this.dirty = false; }
  }

  /** write a rigid piece with the basis (_ex, _ey, _n) and an offset */
  private rigid(r: Range, px: number, py: number, pz: number, s: number): void {
    const P = this.pos, N = this.nor, A = this.rest, B = this.restN;
    for (let i = r.v0 * 3, e = (r.v0 + r.vn) * 3; i < e; i += 3) {
      const x = A[i] * s, y = A[i + 1] * s, z = A[i + 2] * s;
      P[i] = px + _ex.x * x + _ey.x * y + _n.x * z; P[i + 1] = py + _ex.y * x + _ey.y * y + _n.y * z; P[i + 2] = pz + _ex.z * x + _ey.z * y + _n.z * z;
      const a = B[i], b = B[i + 1], c = B[i + 2];
      N[i] = _ex.x * a + _ey.x * b + _n.x * c; N[i + 1] = _ex.y * a + _ey.y * b + _n.y * c; N[i + 2] = _ex.z * a + _ey.z * b + _n.z * c;
    }
  }
  private hide(r: Range): void { this.pos.fill(0, r.v0 * 3, (r.v0 + r.vn) * 3); }

  private write(): void {
    const c = this.cur, R = this.R, P = this.pos, A = this.rest, time = this.time, st = this.style;
    const blink = this.blink > 0 ? Math.sin(this.blink * Math.PI) : 0;
    const shake = this.face === 'angry' ? 1 : this.face === 'effort' ? 1.6 : 0;

    for (let e = 0; e < this.eyes.length; e++) {
      const spec = this.eyes[e], o = spec.side === 0 ? O_EL : O_ER, m = spec.side === 0 ? 1 : -1;
      const bo = spec.side === 0 ? O_BL : O_BR, roll = spec.roll ?? 0;
      const size = c[o] * spec.size * this.boost, wide = c[o + 1];
      let top = c[o + 2];
      const bot = c[o + 4], tilt = c[o + 3], btilt = c[o + 5], arc = c[o + 6];
      if (blink > 0) top = top + (Math.max(bot, -1) + 0.1 - top) * blink;
      const er = EYE_R * size, rx = er * wide, ry = er * 1.1, bulge = er * 0.6;
      frame(spec.az, spec.el, roll);
      const nx = _n.x, ny = _n.y, nz = _n.z, exx = _ex.x, exy = _ex.y, exz = _ex.z, eyx = _ey.x, eyy = _ey.y, eyz = _ey.z;
      const r = this.rEye[e];
      const visible = size > 0.06;
      if (!visible) { this.hide(r); this.hide(this.rPupil[e]); }
      else {
        for (let i = r.v0 * 3, end = (r.v0 + r.vn) * 3; i < end; i += 3) {
          const u = A[i], v0 = A[i + 1];
          let vt = top + tilt * u * m, vb = bot + btilt * u * m + arc * (1 - u * u);
          if (vt - vb < 0.2) { const mid = (vt + vb) / 2; vt = mid + 0.1; vb = mid - 0.1; }
          let v = v0, hk = 1;
          if (v > vt) { v = vt; hk = 0.3; } else if (v < vb) { v = vb; hk = 0.3; }
          const h = Math.sqrt(Math.max(0, 1 - u * u - v0 * v0)) * hk;
          const X = u * rx, Y = v * ry;
          const x = nx * R + exx * X + eyx * Y, y = ny * R + exy * X + eyy * Y, z = nz * R + exz * X + eyz * Y;
          const k = (R - 0.004 + h * bulge) / Math.hypot(x, y, z);
          P[i] = x * k; P[i + 1] = y * k; P[i + 2] = z * k;
        }
        smoothNormals(P, this.idx, this.nor, r.i0, r.i0 + r.in, r.v0, r.v0 + r.vn);
        // pupil: an ember that sits on the coal
        const pr = this.rPupil[e];
        let ps = c[o + 9] * (1 - blink);
        if (ps < 0.03) this.hide(pr);
        else {
          if (this.face === 'shock') ps *= 1 + Math.sin(time * 31) * 0.12;
          let pu = -c[o + 7] * m, pv = c[o + 8];
          const vt = top + tilt * pu * m, vb = bot + btilt * pu * m + arc * (1 - pu * pu);
          pv = Math.min(pv, vt - ps * 0.7); pv = Math.max(pv, vb + ps * 0.7);
          const l = Math.hypot(pu, pv); if (l > 0.78) { pu *= 0.78 / l; pv *= 0.78 / l; }
          for (let i = pr.v0 * 3, end = (pr.v0 + pr.vn) * 3; i < end; i += 3) {
            const u = pu + A[i] * ps;
            let v = pv + A[i + 1] * ps;
            const vt2 = top + tilt * u * m, vb2 = bot + btilt * u * m + arc * (1 - u * u);
            if (v > vt2) v = vt2;
            if (v < vb2) v = vb2;
            const h = Math.sqrt(Math.max(0, 1 - u * u - v * v));
            const X = u * rx, Y = v * ry;
            const x = nx * R + exx * X + eyx * Y, y = ny * R + exy * X + eyy * Y, z = nz * R + exz * X + eyz * Y;
            const k = (R - 0.004 + h * bulge + 0.0035) / Math.hypot(x, y, z);
            P[i] = x * k; P[i + 1] = y * k; P[i + 2] = z * k;
            this.nor[i] = nx; this.nor[i + 1] = ny; this.nor[i + 2] = nz;
          }
        }
      }
      // brow: sits on the upper lid line, tilts around its own centre
      const br = this.rBrow[e];
      if (br) {
        const lid = Math.min(Math.max(c[o + 2], 0.15), 1) * EYE_R * 1.1 * Math.min(Math.max(c[o], 0.8), 1.5) * spec.size * this.boost;
        const up = lid + 0.03 * this.boost + c[bo] + (shake ? Math.sin(time * 47 + e * 2) * 0.0016 * shake : 0);
        const ang = c[bo + 1] + (shake ? Math.sin(time * 39 + e) * 1.2 * shake : 0);
        _c.set(nx * R + eyx * up - exx * m * 0.004, ny * R + eyy * up - exy * m * 0.004, nz * R + eyz * up - exz * m * 0.004);
        _c.multiplyScalar((R + 0.012 + c[bo + 2]) / _c.length());
        _v.copy(_c).normalize();
        _w.set(exx, exy, exz); _w.addScaledVector(_v, -_w.dot(_v)).normalize();
        _n.copy(_v); _ex.copy(_w); _ey.crossVectors(_n, _ex);
        _q.setFromAxisAngle(_n, ang * m * D2R); _ex.applyQuaternion(_q); _ey.applyQuaternion(_q);
        this.rigid(br, _c.x, _c.y, _c.z, 0.85 + 0.15 * this.boost);
        frame(spec.az, spec.el, roll);
      }
      // KO crosses and dizzy spirals replace the eye
      const ko = c[O_KO], dz = c[O_DIZZY];
      const pc = R + 0.014;
      if (ko > 0.05) this.rigid(this.rX[e], nx * pc, ny * pc, nz * pc, ko * spec.size * this.boost); else this.hide(this.rX[e]);
      if (dz > 0.05) {
        _q.setFromAxisAngle(_n, time * 7 * m); _ex.applyQuaternion(_q); _ey.applyQuaternion(_q);
        this.rigid(this.rSpiral[e], nx * pc, ny * pc, nz * pc, dz * spec.size * this.boost);
        frame(spec.az, spec.el, roll);
      } else this.hide(this.rSpiral[e]);
      const lr = this.rLash[e];
      if (lr) {
        if (visible) {
          const up = Math.min(top, 0.9) * ry * 0.8, side = m * rx * 0.6;
          _c.set(nx * R + eyx * up + exx * side, ny * R + eyy * up + exy * side, nz * R + eyz * up + exz * side).multiplyScalar((R + 0.006) / R);
          this.rigid(lr, _c.x, _c.y, _c.z, size);
        } else this.hide(lr);
      }
      const bg = this.rBag[e];
      if (bg) {
        const dn = -ry * Math.min(1.12, Math.max(0.5, -bot)) - 0.006;
        _c.set(nx * R + eyx * dn, ny * R + eyy * dn, nz * R + eyz * dn).multiplyScalar((R + 0.002) / R);
        this.rigid(bg, _c.x, _c.y, _c.z, Math.max(size, 0.8));
      }
    }

    this.writeMouth();

    // nose
    const noseS = (this.noseOn ? 1 : 0) * (st.noseScale ?? 1);
    if (noseS > 0) {
      const wig = shake ? Math.sin(time * 43) * 0.0012 * shake : 0;
      sph(st.noseAz ?? 0, st.noseEl ?? NOSE_EL, _v);
      frame(st.noseAz ?? 0, (st.noseEl ?? NOSE_EL) + 6, 0);
      this.rigid(this.rNose, _v.x * (R - 0.03), _v.y * (R - 0.03) + wig, _v.z * (R - 0.03), noseS);
    } else this.hide(this.rNose);
    if (this.rNose2) {
      // SLOPPY: a second nose where no nose should be
      sph(112, 30, _v); frame(112, 30, 40);
      this.rigid(this.rNose2, _v.x * (R - 0.03), _v.y * (R - 0.03), _v.z * (R - 0.03), 0.62);
    }
    // frozen tear under the camera-side eye
    const tear = c[O_TEAR];
    const cam = this.eyes[Math.min(1, this.eyes.length - 1)];
    if (tear > 0.05) {
      frame(cam.az + 5, cam.el - 18 - Math.abs(Math.sin(time * 1.7)) * 2, 0);
      this.rigid(this.rTear, _n.x * (R + 0.008), _n.y * (R + 0.008), _n.z * (R + 0.008), tear * 1.25);
    } else this.hide(this.rTear);
    for (let i = 0; i < this.rBlush.length; i++) {
      frame((cam.az + 13) * (i === 0 ? 1 : -1), cam.el - 22, 0);
      this.rigid(this.rBlush[i], _n.x * R, _n.y * R, _n.z * R, 1);
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  }

  /** lip lines at t = -1..1: upper edge in topY, lower edge in botY (metres along the surface, + = up) */
  private line(t: number, anim: number): void {
    const c = this.cur, ms = this.style.mouthScale ?? 1, t2 = t * t;
    const open = Math.max(c[O_M + 3], 0) * ms;
    const mid = c[O_M + 1] + c[O_M + 2] * 0.046 * (t2 - 0.33) + c[O_M + 5] * 0.03 * t + c[O_M + 8] * 0.011 * Math.sin(t * 8.5 + anim) * (1 - t2 * 0.5);
    const o = open * Math.pow(Math.max(1 - t2, 0), c[O_M + 9]);
    const th = 0.0115 * (1 - t2 * t2 * 0.55) * (0.8 + 0.2 * ms);
    this.topY = mid + o * c[O_M + 4] + th; this.botY = mid - o * (1 - c[O_M + 4]) - th;
  }

  private put(i: number, az: number, y: number, rad: number, el0: number): void {
    const P = this.pos, e = el0 + y / this.R, ce = Math.cos(e);
    P[i] = Math.cos(az) * ce * rad; P[i + 1] = Math.sin(e) * rad; P[i + 2] = Math.sin(az) * ce * rad;
  }

  private writeMouth(): void {
    const c = this.cur, R = this.R, P = this.pos, time = this.time, st = this.style;
    const ms = st.mouthScale ?? 1, el0 = (st.mouthEl ?? MOUTH_EL) * D2R;
    const W = c[O_M] * 50 * D2R * ms, tu = c[O_M + 6], tl = c[O_M + 7], shift = c[O_M + 10] * D2R;
    const anim = this.face === 'dizzy' ? time * 5 : this.face === 'pain' ? time * 21 : this.face === 'effort' ? time * 33 : this.face === 'sad' ? time * 9 : 0;
    const lipW = st.lips ? 0.012 : 0.0, lipH = st.lips ? 0.005 : 0.0005;
    const Rm = R * 1.008;
    const rm = this.rMouth, rl = this.rLips, cols = MOUTH_COLS + 1;
    for (let i = 0; i < cols; i++) {
      const t = -1 + (2 * i) / MOUTH_COLS, az = t * W + shift;
      this.line(t, anim);
      const topY = this.topY, botY = this.botY;
      for (let j = 0; j < 4; j++) this.put((rm.v0 + j * cols + i) * 3, az, botY + (topY - botY) * (j / 3), Rm, el0);
      // lips: lower strip, then upper strip (2 rows each)
      const lw = lipW * (1 - t * t * 0.7);
      this.put((rl.v0 + i) * 3, az, botY - lw, Rm - 0.0015, el0); this.put((rl.v0 + cols + i) * 3, az, botY + 0.001, Rm + lipH, el0);
      this.put((rl.v0 + 2 * cols + i) * 3, az, topY - 0.001, Rm + lipH, el0); this.put((rl.v0 + 3 * cols + i) * 3, az, topY + lw, Rm - 0.0015, el0);
    }
    smoothNormals(P, this.idx, this.nor, rm.i0, rm.i0 + rm.in, rm.v0, rm.v0 + rm.vn);
    smoothNormals(P, this.idx, this.nor, rl.i0, rl.i0 + rl.in, rl.v0, rl.v0 + rl.vn);
    // teeth: irregular blocks of ice, the upper row hangs, the lower row stands
    const rt = this.rTeeth;
    let v = rt.v0 * 3;
    const nU = TEETH_U.length - 1, nL = TEETH_L.length - 1;
    for (let k = 0; k < nU + nL; k++, v += 24) {
      const upper = k < nU, arr = upper ? TEETH_U : TEETH_L, j = upper ? k : k - nU;
      const a = arr[j] + 0.012, b = arr[j + 1] - 0.012;
      const show = upper ? tu : tl;
      this.line((a + b) / 2, anim);
      const gap = this.topY - this.botY - 0.017;
      const vary = 0.82 + 0.3 * (((k * 7919) % 13) / 13);
      let len = show * Math.min(gap * (tu > 0.3 && tl > 0.3 ? 0.56 : 0.5) * vary, 0.034 * ms);
      if (gap < 0.012 || show < 0.05 || (upper && j === MISSING_U)) len = 0;
      if (len <= 0) { P.fill(0, v, v + 24); continue; }
      const dir = upper ? -1 : 1;
      this.line(a, anim); const ya = (upper ? this.topY : this.botY) - dir * 0.004;
      this.line(b, anim); const yb = (upper ? this.topY : this.botY) - dir * 0.004;
      const ia = a + (b - a) * 0.1, ib = b - (b - a) * 0.1;
      const lean = (((k * 31) % 7) - 3) * 0.0012;
      // back four (root a, root b, tip b, tip a), then the front four
      this.put(v, a * W + shift, ya, Rm, el0); this.put(v + 3, b * W + shift, yb, Rm, el0);
      this.put(v + 6, ib * W + shift, yb + dir * len + lean, Rm, el0); this.put(v + 9, ia * W + shift, ya + dir * len - lean, Rm, el0);
      this.put(v + 12, a * W + shift, ya, Rm + 0.007, el0); this.put(v + 15, b * W + shift, yb, Rm + 0.007, el0);
      this.put(v + 18, ib * W + shift, yb + dir * len * 0.93 + lean, Rm + 0.008, el0); this.put(v + 21, ia * W + shift, ya + dir * len * 0.93 - lean, Rm + 0.008, el0);
    }
    // teeth are lit like the front of the face: flat blocks, one normal each is enough
    for (let i = rt.v0 * 3, e = (rt.v0 + rt.vn) * 3; i < e; i += 3) {
      const l = Math.hypot(P[i], P[i + 1], P[i + 2]) || 1;
      this.nor[i] = P[i] / l; this.nor[i + 1] = P[i + 1] / l + 0.25; this.nor[i + 2] = P[i + 2] / l;
    }
  }

  dispose(): void { this.geo.dispose(); this.material.dispose(); }
}

// ------------------------------------------------------------------------------------------------ pieces

/** disc in the xy plane: x, y = normalised eye coordinates (the dome is made when the face is written) */
function eyeDome(): G {
  const pos: number[] = [0, 0, 0], idx: number[] = [];
  for (let r = 1; r <= EYE_RINGS; r++) {
    const rho = Math.sin((r / EYE_RINGS) * Math.PI / 2);
    for (let s = 0; s < EYE_SEG; s++) { const a = (s / EYE_SEG) * Math.PI * 2; pos.push(Math.cos(a) * rho, Math.sin(a) * rho, 0); }
  }
  for (let s = 0; s < EYE_SEG; s++) idx.push(0, 1 + s, 1 + ((s + 1) % EYE_SEG));
  for (let r = 0; r < EYE_RINGS - 1; r++) for (let s = 0; s < EYE_SEG; s++) {
    const a = 1 + r * EYE_SEG + s, b = 1 + r * EYE_SEG + ((s + 1) % EYE_SEG), c = a + EYE_SEG, d = b + EYE_SEG;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** grid with cols+1 x rows+1 vertices, rows from bottom to top, columns towards +Z */
function gridGeo(cols: number, rows: number): G {
  const n = (cols + 1) * (rows + 1), idx: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setIndex(idx);
  return g;
}

/** 8 vertices: back quad (root a, root b, tip b, tip a) and the same in front */
function toothGeo(): G {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(24), 3));
  // both windings: upper and lower teeth mirror each other, and they are tiny
  const f = [4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7];
  const idx: number[] = [];
  for (let i = 0; i < f.length; i += 3) idx.push(f[i], f[i + 1], f[i + 2], f[i], f[i + 2], f[i + 1]);
  g.setIndex(idx);
  return g;
}

function browGeo(m: number, scale: number, thick: number, color: Col, seed: number): G {
  // inner end at -m (towards the nose): thick and blunt; the outer end forks like a twig
  const L = 0.094 * scale, t = thick * 1.3;
  const bend = (x: number) => -(x * x) / 0.5;
  const main = limb([[-m * L, -0.003, bend(L)], [-m * L * 0.4, 0.003, bend(L * 0.4)], [m * L * 0.3, 0.002, bend(L * 0.3)], [m * L, -0.004, bend(L) - 0.004]],
    [0.019 * t, 0.0175 * t, 0.014 * t, 0.009 * t], { radial: 7, steps: 8, knots: 2, seed });
  const fork = limb([[m * L * 0.35, 0.004, bend(L * 0.3)], [m * L * 0.72, 0.022, bend(L * 0.7) + 0.004], [m * L * 0.98, 0.034, bend(L) + 0.004]], [0.009 * t, 0.007 * t, 0.004 * t], { radial: 5, steps: 4 });
  const g = paint(merge([main, fork]), color, { rough: 0.85 });
  const c2 = new THREE.Color(color).multiplyScalar(0.55), c3 = new THREE.Color(color).lerp(new THREE.Color(0xd8e6f5), 0.55);
  return tint(g, (x, y, z, c, i) => {
    const n = Math.sin(x * 260 + i * 0.37) * 0.5 + 0.5;
    c.lerp(c2, n * 0.6);
    if (y > 0.013 * t && z > -0.02) c.lerp(c3, Math.min(0.7, (y - 0.013 * t) * 160)); // a little snow on top
  });
}

function bushGeo(m: number, scale: number, thick: number, color: Col, seed: number): G {
  const L = 0.1 * scale, t = thick, bend = (x: number) => -(x * x) / 0.5, parts: G[] = [];
  parts.push(limb([[-m * L, -0.006, bend(L)], [-m * L * 0.35, 0.004, bend(L * 0.35) + 0.004], [m * L * 0.4, 0.006, bend(L * 0.4) + 0.004], [m * L * 1.05, -0.004, bend(L)]], [0.013 * t, 0.0165 * t, 0.0135 * t, 0.004 * t], { radial: 7, steps: 12, squash: 0.8 }));
  for (let i = 0; i < 11; i++) { // tufts that lean outwards
    const u = -0.95 + i * 0.19, r = Math.abs(Math.sin(seed * 7.3 + i * 12.9)), h = (0.016 + r * 0.012) * t * (1 - 0.35 * Math.abs(u)), x = m * L * u, z = bend(L * u) + 0.004;
    parts.push(limb([[x, -0.004, z], [x + m * 0.008, h * 0.6, z + 0.007 * t], [x + m * (0.02 + r * 0.01), h * 1.15, z + 0.003]], [0.0085 * t, 0.0065 * t, 0.0015], { radial: 5, steps: 4 }));
  }
  const dark = new THREE.Color(color).multiplyScalar(0.62);
  return tint(paint(merge(parts), color, { rough: 0.95 }), (x, y, _z, c, i) => { c.lerp(dark, 0.5 + 0.5 * Math.sin(x * 420 + y * 160 + i)); });
}

function spiralGeo(): G {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI * 4.6, r = 0.006 + (i / 26) * 0.052; pts.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
  return limb(pts, [0.006, 0.0085, 0.0095, 0.0095, 0.008], { radial: 5, steps: 52 });
}

function lashGeo(m: number, color: Col): G {
  const l: G[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (18 + i * 26) * D2R, x = m * Math.cos(a), y = Math.sin(a);
    l.push(limb([[x * 0.005, y * 0.005, 0], [x * 0.03, y * 0.03, 0.006], [x * 0.05 + m * 0.006, y * 0.05 + 0.012, 0.004]], [0.0065, 0.005, 0.002], { radial: 5, steps: 4 }));
  }
  return paint(merge(l), color, { rough: 0.5 });
}

/** Crooked carrot along +Z of its own frame (out of the face), a bite missing, rings, a root hair. */
function carrotGeo(color: Col, seed: number): G {
  const prof: [number, number][] = [[0.0, 0], [0.05, 0.0], [0.058, 0.03], [0.055, 0.075], [0.047, 0.13], [0.036, 0.19], [0.024, 0.25], [0.012, 0.295], [0.004, 0.318], [0, 0.322]];
  let g: G = lathe(prof, 12);
  g.rotateX(Math.PI / 2); // lathe axis (y) -> +z
  const s = seed * 1.7;
  warp(g, (p) => {
    const t = p.z / 0.32;
    const ring = Math.sin(t * 34 + Math.sin(Math.atan2(p.y, p.x) * 2 + s) * 0.8) * 0.0022 * (1 - t);
    const r = Math.hypot(p.x, p.y) || 1;
    p.x *= 1 + ring / r; p.y *= 1 + ring / r;
    // bend upwards and to the side, like a carrot that grew around a stone
    p.y += t * t * 0.035 + Math.sin(t * 5 + s) * 0.004;
    p.x += Math.sin(t * 3.3 + s) * 0.008 * t;
    // the bite
    const bx = p.x + 0.035, by = p.y - 0.04, bz = p.z - 0.165, d = Math.hypot(bx, by, bz * 0.8);
    if (d < 0.042) { const k = 0.042 / Math.max(d, 1e-4); p.x += (bx * k - bx) * 0.75; p.y += (by * k - by) * 0.75; }
  });
  g = paint(g, color, { rough: 0.55 });
  const dark = new THREE.Color(color).multiplyScalar(0.52), tip = new THREE.Color(0xc24a10), pale = new THREE.Color(0xffc37a);
  tint(g, (x, y, z, c) => {
    const t = z / 0.32;
    c.lerp(dark, Math.max(0, Math.sin(t * 34 + Math.sin(Math.atan2(y, x) * 2 + s) * 0.8 + 3.14)) * 0.5 * (1 - t * 0.5));
    c.lerp(tip, Math.max(0, t - 0.8) * 2.5);
    const d = Math.hypot(x + 0.035, y - 0.04, (z - 0.165) * 0.8);
    if (d < 0.048) c.lerp(pale, 0.75);
  });
  // a root hair, because nobody washed this carrot
  const hair = paint(limb([[0.02, -0.03, 0.2], [0.03, -0.055, 0.215], [0.026, -0.07, 0.24]], [0.003, 0.002, 0.001], { radial: 4, steps: 4 }), 0xd9b98a, { rough: 0.8 });
  return merge([g, hair]);
}
