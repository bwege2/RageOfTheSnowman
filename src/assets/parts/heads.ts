// Head parts. Origin = centre of the head (radius 0.25), the face looks along +X, eyes at about (0.22, 0.07, +-0.09).
import * as THREE from 'three';
import type { BuildCtx, HeadId, PartState } from '../contracts.ts';
import { Kit, at, lathe, tube, rbox, sph, cyl, cone, torus, can, blob, warp, noise3, mixCol, sticker, fitText, ramp, rng, PAL, type Part, type V3 } from './kit.ts';

const PI = Math.PI;
const clamp = THREE.MathUtils.clamp;
const HR = 0.25;
/** matrix that puts a shape built along +Y onto the +X axis */
const alongX = (x = 0, y = 0, z = 0) => at(x, y, z, 0, 0, -PI / 2);

// ------------------------------------------------------------------------------------------------ carrot
function carrot(ctx: BuildCtx): Part {
  const k = new Kit(ctx), r = rng(7);
  const path: V3[] = [[0.19, -0.005, 0], [0.33, 0.0, 0], [0.46, 0.022, 0], [0.56, 0.058, 0]];
  const rad = ramp([0, 0.07, 0.3, 0.064, 0.75, 0.046, 1, 0.034]);
  k.add('satin', tube(path, (t) => rad(t) + 0.0035 * Math.sin(t * 70), { seg: 40, sides: 12, cap: false }), (p) => {
    const c = mixCol(0xff8a1e, 0xc65a0c, clamp(0.5 + 0.5 * Math.sin(p.x * 180) * 0.6 + 0.4 * noise3(p.x * 30, p.y * 30, p.z * 30), 0, 1));
    return c;
  });
  // whittled tip: knife facets, lighter flesh
  const tip = cone(0.036, 0.15, 5, true).toNonIndexed(); tip.computeVertexNormals();
  k.add('satin', tip, (p) => mixCol(0xffb054, 0xffd9a0, clamp(p.y * 8, 0, 1)), at(0.552, 0.055, 0, 0, 0, -PI / 2 + 0.42));
  // leaf stubs like a mean little crown
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.4, cy = Math.cos(a), sz = Math.sin(a);
    k.add('satin', tube([[0.215, cy * 0.06, sz * 0.06], [0.25, cy * 0.085, sz * 0.085], [0.262 + r() * 0.03, cy * 0.11, sz * 0.11]], (t) => 0.014 * (1 - 0.5 * t), { sides: 5, seg: 5 }), 0x3f9a3c);
  }
  // rootlets, duct tape, barbed wire
  for (const [x, a] of [[0.36, 1.2], [0.42, -2.1], [0.47, 2.6], [0.31, -0.6]] as const)
    k.add('satin', tube([[x, Math.cos(a) * 0.05, Math.sin(a) * 0.05], [x + 0.02, Math.cos(a) * 0.075, Math.sin(a) * 0.075], [x + 0.05, Math.cos(a) * 0.085 - 0.01, Math.sin(a) * 0.085]], 0.003, { sides: 4, seg: 5 }), 0xd8a060);
  k.add('satin', cyl(0.06, 0.064, 0.05, 12, false, true), 0x9aa3ad, alongX(0.325, 0.001, 0));
  const wire: V3[] = [];
  for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * PI * 2 * 3.5, x = 0.37 + t * 0.15, rr = rad(0.5 + t * 0.4) + 0.011; wire.push([x, 0.006 + t * 0.03 + Math.cos(a) * rr, Math.sin(a) * rr]); }
  k.add('metal', tube(wire, 0.004, { seg: 90, sides: 4 }), 0x7d8794);
  wire.forEach((p, i) => { if (i % 5 === 2) for (const s of [1, -1]) k.add('metal', cone(0.004, 0.028, 4), 0xc4ccd6, at(p[0], p[1], p[2], r() * 3, r() * 3, s * 1.2)); });
  return k.done({ hidesNose: true, muzzle: [0.69, 0.115, 0] });
}

// ------------------------------------------------------------------------------------------------ laser
function laser(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const STEEL = 0x4a5260, EY = 0.07;
  // riveted face plate and head strap
  k.add('iron', rbox(0.07, 0.13, 0.34, 0.02), (p) => mixCol(STEEL, 0x2c323c, clamp(0.5 + 0.5 * noise3(p.x * 40, p.y * 40, p.z * 40), 0, 1)), at(0.212, EY, 0));
  for (const z of [-0.15, -0.0, 0.15]) for (const y of [-0.05, 0.05]) k.add('metal', sph(0.009, 6, 4), 0xb9c4d2, at(0.249, EY + y, z));
  k.add('matte', torus(0.253, 0.016, 5, 28), 0x23252c, at(0, EY, 0, PI / 2, 0, 0, [1, 1, 1.6]));
  k.add('metal', rbox(0.03, 0.045, 0.012, 0.004), 0xb9c4d2, at(-0.02, EY, 0.262, 0, 0.1, 0));
  // two eyepieces of different make: the camera side one is the fat one
  const barrel = (z: number, r0: number, len: number, col: number) => {
    const m = alongX(0.2, EY, z);
    k.add('iron', lathe([r0 * 0.9, 0, r0, 0.03, r0, len * 0.45, r0 * 1.14, len * 0.47, r0 * 1.14, len * 0.62, r0, len * 0.64, r0, len - 0.03, r0 * 1.2, len - 0.02, r0 * 1.2, len, r0 * 0.92, len, r0 * 0.86, len - 0.025, 0.001, len - 0.03], 16), (p) => (p.y > len * 0.46 && p.y < len * 0.63 ? new THREE.Color(col) : mixCol(0x2a2f38, 0x596270, clamp(0.5 + p.x * 6, 0, 1))), m);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; k.add('matte', rbox(0.008, len * 0.12, 0.012, 0.002, 1), 0x15161c, m.clone().multiply(at(Math.cos(a) * r0 * 1.15, len * 0.545, Math.sin(a) * r0 * 1.15, 0, -a, 0))); }
    k.add('glow', cyl(r0 * 0.84, r0 * 0.84, 0.004, 16), 0xff1a1a, m.clone().multiply(at(0, len - 0.026, 0)));
    k.add('glow', sph(r0 * 0.5, 10, 6), 0xff9a8a, m.clone().multiply(at(0, len - 0.034, 0, 0, 0, 0, [1, 0.5, 1])));
  };
  barrel(0.092, 0.068, 0.21, 0xc9a227);
  barrel(-0.092, 0.056, 0.15, 0x7d8794);
  k.add('iron', rbox(0.05, 0.03, 0.05, 0.008), STEEL, at(0.26, EY, 0));
  // sight on top of the fat one, cooling fins on the small one
  k.add('metal', cyl(0.004, 0.004, 0.05, 5), 0xb9c4d2, at(0.3, EY + 0.09, 0.092));
  k.add('metal', torus(0.016, 0.004, 4, 10), 0xb9c4d2, at(0.3, EY + 0.125, 0.092, 0, PI / 2, 0));
  // wires over the skull to a battery pack at the back
  const WC = [0xe02030, 0xffc93c, 0x19c8ff];
  WC.forEach((c, i) => {
    const z0 = i === 0 ? 0.092 : i === 1 ? -0.092 : 0.03, pts: V3[] = [[0.24, EY + 0.06, z0]];
    for (let j = 1; j <= 7; j++) { const a = 0.45 + (j / 7) * 2.35, R = HR + 0.012 + 0.012 * Math.sin(j * 2.3 + i), z = z0 * (1 - j / 7) + (i - 1) * 0.045 * (j / 7) + 0.02 * Math.sin(j * 1.7 + i * 2); pts.push([Math.cos(a) * R, Math.sin(a) * R + 0.02, z]); }
    k.add('satin', tube(pts, 0.0065, { seg: 36, sides: 5 }), c);
  });
  k.add('satin', rbox(0.09, 0.15, 0.2, 0.014), 0x2f3640, at(-0.262, 0.06, 0, 0, 0, 0.12));
  for (const z of [-0.05, 0.05]) {
    k.add('satin', can(0.036, 0.13, 0.006, 12), (p) => (p.y > 0.095 ? new THREE.Color(0xc9a227) : new THREE.Color(0x14151a)), at(-0.305, -0.005, z, 0, 0, 0.12));
    k.add('metal', cyl(0.012, 0.012, 0.012, 8), 0xd0d8e2, at(-0.322, 0.128, z, 0, 0, 0.12));
  }
  k.add('glowL', sph(0.012, 6, 5), 0x30ff60, at(-0.27, 0.15, 0.08));
  // warning plate on the fat eyepiece
  const a = k.atlas(256);
  const warn = sticker(a, 250, 120, ['DO NOT LOOK', 'INTO SNOWMAN'], { bg: '#ffe100', fg: '#111', border: '#111', style: '900' });
  k.add('decal', a.quad(warn, 0.085, 0.041), 0xffffff, at(0.255, EY - 0.002, 0.092 + 0.0695, 0, 0, 0));
  k.add('decal', a.quad(warn, 0.1, 0.048), 0xffffff, at(-0.27, 0.04, 0.101, 0, 0, 0.12));
  const glow = k.glow('glow'), led = k.glow('glowL');
  return k.done({
    muzzle: [0.43, EY, 0],
    update(s: PartState) {
      glow.value = 1.3 + 0.35 * Math.sin(s.time * 3.1) + 5 * s.active + 1.5 * s.rage;
      led.value = Math.sin(s.time * (3 + 20 * s.active)) > 0 ? 3 : 0.2;
    },
  });
}

// ------------------------------------------------------------------------------------------------ chili
function chili(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const path: V3[] = [[0.19, 0.0, 0], [0.33, -0.022, 0], [0.47, -0.005, 0], [0.575, 0.06, 0], [0.625, 0.15, 0]];
  const rad = ramp([0, 0.064, 0.35, 0.06, 0.75, 0.036, 1, 0.006]);
  k.add('gloss', tube(path, (t) => rad(t) * (1 + 0.05 * Math.sin(t * 9)), { seg: 36, sides: 12 }), (p) => mixCol(0xe01420, 0x8a0c14, clamp(0.45 - p.y * 5 + 0.3 * noise3(p.x * 12, p.y * 12, p.z * 12), 0, 1)));
  // glowing tip
  k.add('glow', tube([[0.588, 0.078, 0], [0.61, 0.118, 0], [0.627, 0.155, 0]], (t) => 0.03 * (1 - 0.85 * t), { seg: 8, sides: 10 }), (p) => mixCol(0xff3a10, 0xffc040, clamp((p.y - 0.08) * 12, 0, 1)));
  // green cap with lobes
  const cap = warp(lathe([0.03, 0.0, 0.075, 0.0, 0.086, 0.022, 0.07, 0.05, 0.05, 0.058], 20), (p) => {
    const a = Math.atan2(p.z, p.x), lobe = 0.5 + 0.5 * Math.cos(a * 5);
    if (p.y > 0.02) { const f = 1 + 0.35 * lobe * (p.y / 0.058); p.x *= f; p.z *= f; p.y += 0.03 * lobe * (p.y / 0.058); }
  });
  k.add('satin', cap, (p) => mixCol(0x2f9e4f, 0x1a6a30, clamp(p.y * 10, 0, 1)), alongX(0.2, 0, 0));
  const a = k.atlas(256);
  const hot = sticker(a, 250, 110, ['XXX HOT'], { bg: '#ffe100', fg: '#e3000f', border: '#111', style: 'italic 900' });
  k.add('decal', a.quad(hot, 0.085, 0.037), 0xffffff, at(0.37, -0.012, 0.0615, -0.1, 0.05, 0.08));
  // smoke puffs
  const puffs = [0, 1, 2, 3].map((i) => { const p = k.sub(); p.add('matte', blob(0.032, (d) => 1 + 0.28 * noise3(d.x * 2.4 + i * 5, d.y * 2.4, d.z * 2.4), 8, 6), 0xdfe4ec); return p.group; });
  const glow = k.glow('glow');
  let heat = 0;
  return k.done({
    hidesNose: true, muzzle: [0.64, 0.13, 0],
    update(s: PartState) {
      heat += (s.active - heat) * Math.min(1, s.dt * 6);
      glow.value = 1.5 + 0.5 * Math.sin(s.time * 7) + 5 * heat + 1.5 * s.rage;
      for (let i = 0; i < 4; i++) {
        const p = (s.time * (0.55 + 1.2 * heat) + i / 4) % 1, g = puffs[i];
        g.position.set(0.63 + Math.sin(p * 5 + i * 2) * 0.03 - p * 0.05, 0.17 + p * (0.26 + 0.2 * heat), Math.cos(p * 4 + i) * 0.025);
        g.scale.setScalar(Math.sin(p * PI) ** 0.7 * (0.55 + 0.6 * p + 0.8 * heat) + 0.001);
      }
    },
  });
}

// ------------------------------------------------------------------------------------------------ pot
function pot(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  // upside-down pot, tilted back so the eyes stay free
  const PM = at(-0.012, 0.085, 0, 0, 0, 0.2);
  const dents: [number, number, number, number][] = [[0.2, 0.16, 0.14, 0.08], [-0.15, 0.12, -0.2, 0.07], [0.05, 0.29, -0.1, 0.09], [-0.12, 0.24, 0.17, 0.07]];
  const body = warp(lathe([0.262, 0.0, 0.282, 0.0, 0.284, 0.016, 0.268, 0.024, 0.262, 0.2, 0.24, 0.262, 0.18, 0.292, 0.09, 0.3, 0.001, 0.302], 28), (p) => {
    for (const [dx, dy, dz, rr] of dents) { const d = Math.hypot(p.x - dx, p.y - dy, p.z - dz) / rr; if (d < 1) { const f = 1 - 0.07 * (1 - d * d); p.x *= f; p.z *= f; p.y -= 0.014 * (1 - d * d) * (p.y > 0.27 ? 1 : 0); } }
  });
  k.add('iron', body, (p) => {
    const c = mixCol(0x2b2d35, 0x4a3a2c, clamp(noise3(p.x * 9, p.y * 9, p.z * 9) * 0.8 + 0.1, 0, 1));
    if (p.y < 0.026) c.lerp(new THREE.Color(0x8a919d), 0.6);
    c.lerp(new THREE.Color(0x0c0c0e), clamp((p.y - 0.2) * 6, 0, 0.6) * (0.5 + 0.5 * noise3(p.x * 20, 3, p.z * 20)));
    return c;
  }, PM);
  // dark inside of the rim
  k.add('matte', lathe([0.262, 0.002, 0.25, 0.002, 0.252, 0.03], 20), 0x0a0a0c, PM);
  // ear handles with rivet plates
  for (const s of [1, -1]) {
    k.add('iron', torus(0.05, 0.014, 6, 12, PI), 0x2b2d35, PM.clone().multiply(at(0, 0.125, s * 0.262, 0, s * PI / 2, -PI / 2)));
    for (const y of [0.075, 0.175]) k.add('metal', sph(0.012, 6, 4), 0x8a919d, PM.clone().multiply(at(0, y, s * 0.266)));
  }
  // ladle as a crest
  const LM = PM.clone().multiply(at(-0.03, 0.29, 0, 0, 0, 0.3));
  k.add('chrome', tube([[0, -0.02, 0], [0, 0.12, 0], [-0.01, 0.235, 0]], 0.014, { sides: 6, seg: 8, shape: [1, 0.5], ref: [0, 0, 1] }), 0xd0d8e2, LM);
  k.add('chrome', lathe([0.001, 0, 0.04, 0.008, 0.062, 0.04, 0.066, 0.07, 0.06, 0.07, 0.056, 0.042, 0.036, 0.016, 0.001, 0.01], 14), 0xd0d8e2, LM.clone().multiply(at(-0.045, 0.296, 0, 0, 0, -PI / 2)));
  k.add('satin', sph(0.05, 10, 6), 0xe8872a, LM.clone().multiply(at(-0.005, 0.296, 0, 0, 0, 0, [0.3, 1, 1])));
  k.add('chrome', torus(0.012, 0.004, 4, 8), 0xd0d8e2, LM.clone().multiply(at(0, -0.02, 0)));
  // dried soup, a noodle, a pea, a carrot slice
  const SOUP = 0xe8872a;
  for (const [a0, len, w] of [[0.5, 0.21, 0.02], [0.72, 0.13, 0.014], [0.3, 0.09, 0.012]] as const) {
    const pts: V3[] = [];
    for (let i = 0; i <= 5; i++) { const y = 0.292 - (len * i) / 5, R = y > 0.262 ? 0.184 + (0.292 - y) * 2 : y > 0.2 ? 0.246 + (0.262 - y) * 0.32 : 0.267; pts.push([Math.cos(a0) * R, y, Math.sin(a0) * R]); }
    k.add('gloss', tube(pts, (t) => w * (0.7 + 0.5 * t * t), { sides: 6, seg: 12, shape: [0.45, 1] }), SOUP, PM);
  }
  k.add('gloss', tube([[0.2, 0.17, 0.165], [0.225, 0.14, 0.15], [0.2, 0.12, 0.185], [0.23, 0.09, 0.15], [0.225, 0.06, 0.17]], 0.007, { sides: 5, seg: 16 }), 0xf6e3a0, PM);
  k.add('gloss', sph(0.014, 6, 5), 0x58c46c, PM.clone().multiply(at(0.19, 0.215, 0.175)));
  k.add('gloss', cyl(0.022, 0.022, 0.008, 10), 0xff8a1e, PM.clone().multiply(at(0.135, 0.105, 0.232, PI / 2, 0.5, 0)));
  // chin strap
  k.add('matte', torus(0.258, 0.011, 5, 22, PI), 0x5a3a22, at(0.0, 0.1, 0, 0, PI / 2, 0, [1, -1, 1]));
  k.add('metal', rbox(0.03, 0.03, 0.012, 0.004), 0xc0c8d2, at(0.0, -0.08, 0.246, 0.35, 0, 0));
  const a = k.atlas(512);
  const soup = sticker(a, 400, 170, ['SOUP OF THE DAY:', 'YOU'], { bg: '#fff6dd', fg: '#b0121e', border: '#b0121e', style: 'italic 900' });
  k.add('decal', a.wrap(soup, 0.266, 0.2, 0.085, 6), 0xffffff, PM.clone().multiply(at(0, 0.115, 0, 0, -0.25, 0)));
  return k.done({});
}

// ------------------------------------------------------------------------------------------------ gatling
function gatling(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const STEEL = 0x3d4450;
  // housing bolted into the face
  k.add('iron', lathe([0.09, 0, 0.1, 0.012, 0.1, 0.03, 0.088, 0.04, 0.088, 0.1, 0.095, 0.105, 0.095, 0.125, 0.07, 0.132, 0.001, 0.132], 18), (p) => (p.y > 0.1 ? new THREE.Color(0xffc93c) : mixCol(STEEL, 0x23272f, clamp(0.5 + 0.5 * noise3(p.x * 40, p.y * 40, p.z * 40), 0, 1))), alongX(0.185));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; k.add('metal', sph(0.01, 6, 4), 0xb9c4d2, at(0.215, Math.cos(a) * 0.092, Math.sin(a) * 0.092)); }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; k.add('matte', rbox(0.022, 0.006, 0.03, 0.002, 1), 0x111216, at(0.298, Math.cos(a) * 0.096, Math.sin(a) * 0.096, a, 0, 0)); }
  // ring sight
  k.add('metal', cyl(0.005, 0.005, 0.06, 5), 0xb9c4d2, at(0.27, 0.125, 0));
  k.add('metal', torus(0.022, 0.005, 4, 12), 0xb9c4d2, at(0.27, 0.172, 0, 0, PI / 2, 0));
  // rotating barrel cluster
  const b = k.sub();
  b.add('iron', cyl(0.018, 0.018, 0.34, 8), STEEL, alongX(0.47));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2, y = Math.cos(a) * 0.05, z = Math.sin(a) * 0.05;
    b.add('metal', lathe([0.019, 0, 0.019, 0.3, 0.025, 0.305, 0.025, 0.345, 0.014, 0.345, 0.012, 0.31], 8), (p) => (p.y > 0.3 ? new THREE.Color(0xff8a1e) : new THREE.Color(0x8a94a2)), alongX(0.31, y, z));
  }
  for (const x of [0.36, 0.5, 0.6]) b.add('iron', can(0.078, 0.022, 0.005, 16), x === 0.5 ? 0xffc93c : 0x2a2f38, alongX(x));
  // belt of baby carrots from an ammo box that hangs on the cheek like an earmuff
  const belt: V3[] = [[-0.01, 0.045, 0.305], [0.06, 0.03, 0.3], [0.14, -0.005, 0.262], [0.215, -0.02, 0.19], [0.262, -0.015, 0.105]];
  const curve = new THREE.CatmullRomCurve3(belt.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  k.add('matte', tube(belt, 0.016, { seg: 20, sides: 4, shape: [0.3, 1.4], ref: [0, 1, 0] }), 0x5a5f3a);
  const pt = new THREE.Vector3();
  for (let i = 0; i < 13; i++) {
    curve.getPointAt(i / 12, pt);
    k.add('satin', lathe([0.001, -0.034, 0.01, -0.03, 0.014, -0.005, 0.0135, 0.02, 0.008, 0.032, 0.001, 0.034], 7), (p) => mixCol(0xff8a1e, 0xe06a0c, clamp(0.5 + p.y * 12, 0, 1)), at(pt.x, pt.y + 0.004, pt.z, (i % 2 ? 1 : -1) * 0.12, 0, 0.1));
    k.add('satin', cyl(0.004, 0.004, 0.008, 5), 0x3f9a3c, at(pt.x, pt.y + 0.04, pt.z));
  }
  k.add('satin', rbox(0.13, 0.15, 0.085, 0.012), (p) => mixCol(0x4a5a2c, 0x38451f, clamp(0.5 + 0.5 * noise3(p.x * 30, p.y * 30, p.z * 30), 0, 1)), at(-0.04, -0.03, 0.286, 0, 0.12, 0.06));
  k.add('satin', rbox(0.14, 0.02, 0.095, 0.006), 0x38451f, at(-0.045, 0.05, 0.287, 0, 0.12, 0.3));
  k.add('metal', rbox(0.03, 0.03, 0.01, 0.003), 0xb9c4d2, at(-0.04, 0.03, 0.332, 0, 0.12, 0.06));
  k.add('matte', torus(0.253, 0.012, 5, 24), 0x38451f, at(-0.03, 0, 0, 0, PI / 2 - 0.0, 0.0).multiply(at(0, 0, 0, 0, 0.0, 0)));
  const a = k.atlas(256);
  const five = sticker(a, 250, 200, ['5 A DAY', 'x 600 rpm'], { bg: '#f4efe2', fg: '#1d1208', border: '#e06a0c', style: '900' });
  k.add('decal', a.quad(five, 0.095, 0.076), 0xffffff, at(-0.035, -0.04, 0.3295, 0, 0.12, 0.06));
  let spin = 0;
  return k.done({
    hidesNose: true, muzzle: [0.67, 0, 0],
    update(s: PartState) {
      spin += (s.active * 34 - spin) * Math.min(1, s.dt * (s.active > 0.05 ? 5 : 1.6));
      b.group.rotation.x += spin * s.dt;
      b.group.position.set(0, Math.sin(s.time * 90) * 0.0015 * s.active, 0);
    },
  });
}

void [fitText, cone];

export function buildHeadPart(ctx: BuildCtx, id: HeadId): Part {
  switch (id) {
    case 'carrot': return carrot(ctx);
    case 'laser': return laser(ctx);
    case 'chili': return chili(ctx);
    case 'pot': return pot(ctx);
    case 'gatling': return gatling(ctx);
  }
}
