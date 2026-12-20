// The snowman: three balls of packed snow that shrink, get dirty and take craters, an expressive face, a scarf in
// the colour of the player side, coal buttons and stick arms. Costumes (costumes.ts) dress the same body.
import * as THREE from 'three';
import { SNOWMAN_DIMS, type ArmModel, type BodyModel, type BuildCtx, type Face, type RigDims, type Segment, type SnowmanOptions } from './contracts.ts';
import { canvasTex, rng } from './mat.ts';
import { COSTUMES } from './costumes.ts';
import { armGeos } from './snow/arms.ts';
import { SnowBall, sph, type ShellBuilder } from './snow/ball.ts';
import { FaceRig } from './snow/face.ts';
import { blob, facet, merge, noUv, paint, toyMat, type G } from './snow/geo.ts';
import type { AddOpts, CostumeDef, CostumeSpec, Kit, Seg } from './snow/kit.ts';
import { Scarf } from './snow/scarf.ts';
import { snowMat, snowUniforms, type SnowUniforms } from './snow/snowMat.ts';

// how the default snowman is stacked: centre heights as fractions of the radii
const BASE_K = SNOWMAN_DIMS.baseY / SNOWMAN_DIMS.baseR;
const MID_K = (SNOWMAN_DIMS.midY - SNOWMAN_DIMS.baseY) / (SNOWMAN_DIMS.baseR + SNOWMAN_DIMS.midR);
const HEAD_K = (SNOWMAN_DIMS.headY - SNOWMAN_DIMS.midY) / (SNOWMAN_DIMS.midR + SNOWMAN_DIMS.headR);
const SEGS: Segment[] = ['base', 'mid', 'head'];
const BUTTONS: [number, number][] = [[4, 24], [-3, 1], [5, -23], [-6, -44], [9, 44]];

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
const Z = new THREE.Vector3(0, 0, 1);

function stack(d: RigDims, br: number, mr: number, hr: number, sh: [number, number]): void {
  d.baseR = br; d.midR = mr; d.headR = hr;
  d.baseY = BASE_K * br; d.midY = d.baseY + MID_K * (br + mr); d.headY = d.midY + HEAD_K * (mr + hr);
  d.shoulderL[0] = 0; d.shoulderL[1] = sh[0] * mr; d.shoulderL[2] = -sh[1] * mr;
  d.shoulderR[0] = 0; d.shoulderR[1] = sh[0] * mr; d.shoulderR[2] = sh[1] * mr;
}

/** `def`: a costume from outside the table (the bosses) */
export function buildSnowman(ctx: BuildCtx, opts: SnowmanOptions & { def?: CostumeDef } = {}): BodyModel {
  const def = opts.def ?? (opts.costume ? COSTUMES[opts.costume] ?? null : null);
  const spec: CostumeSpec = def?.spec ?? {};
  const seed = opts.seed ?? 1;
  const rnd = rng(seed * 31 + 7);
  const geos: THREE.BufferGeometry[] = [], mats: THREE.Material[] = [], texs: THREE.Texture[] = [];
  const updates: ((dt: number, time: number) => void)[] = [];
  let mass = 1, applied = -1;

  // ---------------------------------------------------------------- proportions
  const shoulder: [number, number] = spec.shoulder ?? [SNOWMAN_DIMS.shoulderR[1] / SNOWMAN_DIMS.midR, SNOWMAN_DIMS.shoulderR[2] / SNOWMAN_DIMS.midR];
  const R0 = { base: spec.dims?.baseR ?? SNOWMAN_DIMS.baseR, mid: spec.dims?.midR ?? SNOWMAN_DIMS.midR, head: spec.dims?.headR ?? SNOWMAN_DIMS.headR };
  const dims: RigDims = { ...SNOWMAN_DIMS, shoulderL: [0, 0, 0], shoulderR: [0, 0, 0], upperArm: spec.dims?.upperArm ?? SNOWMAN_DIMS.upperArm, foreArm: spec.dims?.foreArm ?? SNOWMAN_DIMS.foreArm };
  stack(dims, R0.base, R0.mid, R0.head, shoulder);
  const full: RigDims = { ...dims, shoulderL: [...dims.shoulderL], shoulderR: [...dims.shoulderR] };

  // ---------------------------------------------------------------- balls
  const root = new THREE.Group();
  const toy = toyMat(ctx), toy2 = toyMat(ctx, { side: THREE.DoubleSide });
  mats.push(toy, toy2);
  const seg = {} as Record<Segment, THREE.Group>, inner = {} as Record<Segment, THREE.Group>;
  const ball = {} as Record<Segment, SnowBall>, snowU = {} as Record<Segment, SnowUniforms>, snowM = {} as Record<Segment, THREE.Material>;
  const detail = { base: 21, mid: 17, head: 15 };
  SEGS.forEach((s, i) => {
    const b = new SnowBall({
      radius: R0[s], detail: detail[s], seed: seed * 10 + i * 3 + 1, lumps: (s === 'head' ? 0.8 : 1) * (spec.snow?.lumps ?? 1),
      keep: s === 'head' ? { x: 1, y: 0, z: 0, angle: 52 } : undefined, stretch: spec.stretch?.[s], maxDents: s === 'head' ? 6 : 8,
    });
    const u = snowUniforms(R0[s], seed * 10 + i * 3 + 1);
    u.gloss.value = spec.snow?.gloss ?? 0;
    const m = snowMat(ctx, u, spec.snow?.color ?? 0xdbe8f7);
    const mesh = new THREE.Mesh(b.geometry, m);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    const g = new THREE.Group(), inn = new THREE.Group();
    inn.add(mesh); g.add(inn); root.add(g);
    seg[s] = g; inner[s] = inn; ball[s] = b; snowU[s] = u; snowM[s] = m;
    mats.push(m);
  });

  // ---------------------------------------------------------------- face
  const face = new FaceRig(ctx, R0.head, spec.face, seed);
  inner.head.add(face.mesh);

  // ---------------------------------------------------------------- buttons
  const nButtons = Math.min(spec.buttons ?? 3, BUTTONS.length);
  let buttons: THREE.InstancedMesh | null = null;
  let buttonMask = -1;
  const seatButtons = (mass: number): void => {
    if (!buttons) return;
    // buttons pop off as he loses snow: the middle one first, then the top one
    const mask = (mass < 0.3 ? 0 : 1) | (mass < 0.58 ? 0 : 2) | 4 | 8 | 16;
    buttonMask = mask;
    for (let i = 0; i < nButtons; i++) {
      sph(BUTTONS[i][0], BUTTONS[i][1], _v);
      const r = ball.mid.radiusAt(_v.x, _v.y, _v.z) - 0.006;
      _q.setFromUnitVectors(Z, _v).multiply(_q2.setFromAxisAngle(Z, i * 2.3 + seed));
      const on = (mask >> i) & 1, k = 0.92 + ((i * 7 + seed) % 3) * 0.09;
      _m.compose(_v.multiplyScalar(r), _q, _s.set(k * on, k * 0.9 * on, 0.6 * on));
      buttons.setMatrixAt(i, _m);
    }
    buttons.instanceMatrix.needsUpdate = true;
  };
  if (nButtons > 0) {
    const g = paint(facet(blob(0.04, 1, 0.2, seed + 4)), 0x14151b, { rough: 0.38 });
    geos.push(g);
    buttons = new THREE.InstancedMesh(g, toy, nButtons);
    buttons.frustumCulled = false; buttons.castShadow = true;
    inner.mid.add(buttons);
    ball.mid.onChange = () => seatButtons(mass);
  }

  // ---------------------------------------------------------------- arms
  const mkArm = (side: 1 | -1): ArmModel => {
    const g = armGeos({ upper: dims.upperArm, fore: dims.foreArm, thick: spec.armThick, color: spec.armColor, hand: side === 1 ? spec.handR : spec.handL, seed: seed + (side === 1 ? 3 : 8), side, leaf: side === -1 && spec.leaf !== false });
    const part = (geo: G) => { const o = new THREE.Group(), m = new THREE.Mesh(geo, toy); m.castShadow = true; m.frustumCulled = false; o.add(m); root.add(o); geos.push(geo); return o; };
    return { upper: part(g.upper), fore: part(g.fore), hand: part(g.hand) };
  };
  const armL = mkArm(-1), armR = mkArm(1);

  // ---------------------------------------------------------------- scarf
  let scarf: Scarf | null = null;
  if (spec.scarf !== false) {
    const dh = full.headY - full.midY, ny = (dh * dh + R0.mid * R0.mid - R0.head * R0.head) / (2 * dh), nr = Math.sqrt(Math.max(R0.mid * R0.mid - ny * ny, 0.01));
    scarf = new Scarf(inner.mid, root, toy, toy2, ctx.accent, R0.mid * Math.max(...(spec.stretch?.mid ?? [1])), ny - 0.05, Math.max(nr + 0.046, R0.head * 0.82));
    inner.mid.add(scarf.wrap);
    root.add(scarf.tails);
  }

  // ---------------------------------------------------------------- sockets
  const sock = (parent: THREE.Object3D, y: number, scale: number) => { const o = new THREE.Object3D(); o.position.y = y; o.scale.setScalar(scale); parent.add(o); return o; };
  const hatSocket = sock(inner.head, R0.head, R0.head / SNOWMAN_DIMS.headR);
  const headSocket = sock(inner.head, 0, R0.head / SNOWMAN_DIMS.headR);
  const backSocket = sock(inner.mid, 0, R0.mid / SNOWMAN_DIMS.midR);
  const baseSocket = sock(seg.base, -dims.baseY, 1);

  // ---------------------------------------------------------------- costume
  const groupOf = (s: Seg): THREE.Object3D => (s === 'base' || s === 'mid' || s === 'head' ? inner[s]
    : s === 'upperL' ? armL.upper : s === 'upperR' ? armR.upper : s === 'foreL' ? armL.fore : s === 'foreR' ? armR.fore : s === 'handL' ? armL.hand : armR.hand);
  const mapMats = new Map<THREE.Texture, THREE.Material>();
  const matFor = (o?: AddOpts): THREE.Material => {
    if (o?.map) {
      let m = mapMats.get(o.map);
      if (!m) { m = toyMat(ctx, { map: o.map, side: THREE.DoubleSide }); mapMats.set(o.map, m); mats.push(m); }
      return m;
    }
    return o?.double ? toy2 : toy;
  };
  const one = (g: G | G[], fix: boolean): G => {
    const list = Array.isArray(g) ? g : [g];
    if (fix) for (const x of list) if (!x.userData.uv) noUv(x);
    const out = merge(list);
    geos.push(out);
    return out;
  };
  const shells = new Map<Segment, ShellBuilder>();
  let atlas: THREE.Texture | null = null;
  if (def?.build) {
    const kit: Kit = {
      ctx, dims: full, rnd, ball, body: { root, base: seg.base, mid: seg.mid, head: seg.head },
      add(s, g, o) {
        const m = new THREE.Mesh(one(g, true), matFor(o));
        m.castShadow = o?.shadow ?? true; m.receiveShadow = true; m.frustumCulled = false;
        groupOf(s).add(m);
        return m;
      },
      addSnow(s, g) {
        const m = new THREE.Mesh(one(g, false), snowM.mid);
        m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
        groupOf(s).add(m);
        return m;
      },
      shell(s) { let b = shells.get(s); if (!b) { b = ball[s].shell(); shells.set(s, b); } return b; },
      atlas(draw) {
        atlas = canvasTex(512, 512, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); draw(g); });
        texs.push(atlas);
        return atlas;
      },
      onUpdate(fn) { updates.push(fn); },
    };
    def.build(kit);
    for (const [s, b] of shells) {
      if (b.empty) continue;
      const m = new THREE.Mesh(b.build(), matFor({ map: atlas }));
      m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
      inner[s].add(m);
      ((root.userData.shells ??= {}) as Record<string, THREE.Mesh>)[s] = m;
    }
  }

  // ---------------------------------------------------------------- mass
  const dirtBias = spec.snow?.dirt ?? 0;
  const setMass = (m: number): void => {
    m = Math.min(Math.max(m, 0.02), 1.2);
    if (Math.abs(m - applied) < 0.0015) return;
    mass = applied = m;
    // the base melts fastest, the head hardly at all: at 10 % he is a small heap with a big angry head
    const u = Math.max(1 - m, 0), o = Math.max(m - 1, 0);
    const sb = 1 - 0.27 * u + 0.42 * o, sm = 1 - 0.22 * u + 0.36 * o, sh = 1 - 0.055 * u + 0.12 * o;
    inner.base.scale.setScalar(sb); inner.mid.scale.setScalar(sm); inner.head.scale.setScalar(sh);
    stack(dims, R0.base * sb, R0.mid * sm, R0.head * sh, shoulder);
    baseSocket.position.y = -dims.baseY;
    const dirt = Math.min(1, Math.pow(u * 1.08, 1.15) + dirtBias), wear = Math.min(Math.max((0.9 - m) / 0.8, 0), 1);
    snowU.base.dirt.value = Math.min(1, dirt * 1.15 + 0.03); snowU.mid.dirt.value = dirt * 0.9; snowU.head.dirt.value = dirt * 0.62;
    for (const s of SEGS) { snowU[s].wear.value = wear; ball[s].setWear(s === 'head' ? wear * 0.55 : wear); }
    face.setBoost(1 + Math.min(u, 0.9) * 0.4);
    const mask = (m < 0.3 ? 0 : 1) | (m < 0.58 ? 0 : 2) | 28;
    if (mask !== buttonMask) seatButtons(m);
  };
  setMass(1);

  return {
    root, dims, base: seg.base, mid: seg.mid, head: seg.head, armL, armR, hatSocket, backSocket, headSocket, baseSocket,
    setFace(f: Face) { face.set(f); },
    setMass,
    dent(s: Segment, dir: THREE.Vector3, strength: number) { ball[s]?.addDent(dir, strength); },
    heal(amount: number) { for (const s of SEGS) ball[s].heal(amount); },
    setNoseVisible(v: boolean) { face.setNoseVisible(v); },
    update(dt: number, time: number) {
      face.update(dt, time);
      scarf?.update(dt, time);
      for (let i = 0; i < updates.length; i++) updates[i](dt, time);
    },
    dispose() {
      for (const s of SEGS) ball[s].dispose();
      face.dispose(); scarf?.dispose();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
    },
  };
}
