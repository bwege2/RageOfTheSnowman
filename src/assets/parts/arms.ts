// Weapons. Grip at the origin, length along +Y, striking edge towards +X, the lowest 12 cm are inside the fist.
import * as THREE from 'three';
import type { ArmId, BuildCtx, PartState } from '../contracts.ts';
import { Kit, at, lathe, tube, rbox, box, sph, cyl, cone, torus, can, extrude, blob, warp, noise3, mixCol, sticker, fitText, coil, joinGeo, tinted, ramp, rng, PAL, mat, patchFx, type Part, type V3 } from './kit.ts';

const PI = Math.PI;
const clamp = THREE.MathUtils.clamp;
const M4 = new THREE.Matrix4();
const pulse = (x: number) => 0.25 + 3.0 * Math.max(0, Math.sin(x)) ** 2;

const woodCol = (light: number, dark: number, scale = 9, seed = 0) => (p: THREE.Vector3) =>
  mixCol(light, dark, clamp(0.5 + 0.5 * noise3(p.x * scale * 3 + seed, p.y * scale * 0.6, p.z * scale * 3) + 0.25 * noise3(p.x * 40, p.y * 4 + seed, p.z * 40), 0, 1));
const bark = (p: THREE.Vector3) => mixCol(0x6a4528, 0x2e1c10, clamp(0.5 + 0.6 * noise3(p.x * 70, p.y * 16, p.z * 70), 0, 1));

// ------------------------------------------------------------------------------------------------ twig
function twig(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  // wrist stub and a knotty palm
  k.add('matte', tube([[0, -0.05, 0], [0.004, 0.03, 0.002], [0, 0.1, 0]], (t) => 0.025 + 0.009 * Math.sin(t * PI), { sides: 7, seg: 8 }), bark);
  k.add('matte', blob(0.038, (d) => 1 + 0.2 * noise3(d.x * 3, d.y * 3 + 5, d.z * 3), 10, 8), bark, at(0.004, 0.105, 0, 0, 0, 0, [1.05, 0.9, 0.8]));
  // fingers: a claw that opens towards the enemy
  const fingers: [V3[], number][] = [
    [[[0, 0.1, 0], [-0.018, 0.17, 0.006], [0.0, 0.235, 0], [0.034, 0.282, -0.004]], 0.016],
    [[[0.012, 0.1, 0.004], [0.055, 0.155, 0.012], [0.092, 0.195, 0.004], [0.118, 0.24, -0.008]], 0.014],
    [[[-0.012, 0.1, -0.004], [-0.05, 0.16, -0.012], [-0.06, 0.215, -0.002], [-0.04, 0.262, 0.01]], 0.0125],
    [[[0.02, 0.085, 0.012], [0.065, 0.085, 0.034], [0.1, 0.11, 0.046], [0.112, 0.145, 0.04]], 0.012],
    [[[-0.008, 0.2, 0.004], [-0.04, 0.225, 0.02], [-0.075, 0.232, 0.03]], 0.006],
  ];
  for (const [pts, r0] of fingers) k.add('matte', tube(pts, (t) => r0 * (1 - 0.8 * t) + 0.004 * Math.sin(t * PI * 3) ** 2 * (1 - t), { sides: 6, seg: 12 }), bark);
  // the last leaf
  const leaf = extrude([[0, 0], [0.012, 0.012], [0.014, 0.03], [0, 0.055], [-0.014, 0.03], [-0.012, 0.012]], 0.003, 0.001, 1);
  k.add('satin', leaf, (p) => mixCol(0xb8862a, 0x6f8f2a, clamp(p.y * 22, 0, 1)), at(-0.075, 0.232, 0.03, 0.5, 0.3, 1.9));
  // what is left of a mitten: ribbed cuff with a frayed edge, a torn flap, loose threads
  const cuff = new THREE.CylinderGeometry(0.043, 0.04, 0.085, 24, 4, true);
  k.add('matte', warp(cuff, (p) => {
    const a = Math.atan2(p.z, p.x), rib = 1 + 0.07 * Math.cos(a * 12);
    p.x *= rib; p.z *= rib;
    if (p.y > 0.04) p.y += 0.022 * noise3(a * 3.2, 1, 7) + 0.012 * Math.sin(a * 9);
  }), (p) => (p.y > -0.012 && p.y < 0.012 ? new THREE.Color(0xf4f1e6) : mixCol(0xd21f2e, 0x8a1020, 0.5 + 0.5 * Math.cos(Math.atan2(p.z, p.x) * 12))), at(0, -0.005, 0));
  k.add('matte', tube([[-0.036, 0.03, 0.012], [-0.066, 0.05, 0.024], [-0.088, 0.02, 0.03], [-0.084, -0.04, 0.026]], (t) => 0.024 * (1 - 0.45 * t), { sides: 7, shape: [1, 0.4] }), 0xc21c2a);
  for (const [x, z, l] of [[-0.09, 0.03, 0.05], [-0.078, 0.02, 0.07], [0.03, 0.03, 0.04], [0.02, -0.036, 0.055]] as const)
    k.add('matte', tube([[x, 0.035 - (x < -0.05 ? 0.07 : 0), z], [x + 0.006, 0.01 - (x < -0.05 ? 0.07 : 0) - l * 0.4, z + 0.004], [x - 0.004, -(x < -0.05 ? 0.07 : 0) - l, z]], 0.0022, { sides: 4, seg: 5 }), 0xe23a48);
  // plaster on one finger, and the eco tag
  k.add('satin', cyl(0.0125, 0.0135, 0.026, 8, false, true), 0xe9b98f, at(0.074, 0.176, 0.008, 0, 0, -0.75));
  const a = k.atlas(256);
  const tag = sticker(a, 250, 160, ['LOCALLY GROWN', '100% ORGANIC', '0% USEFUL'], { bg: '#c9a56b', fg: '#2c4a1c', border: '#2c4a1c', style: '900', round: 14 });
  k.add('decal', a.quad(tag, 0.085, 0.054, true), 0xffffff, at(0.118, 0.14, 0.03, 0, 0.25, 0.18));
  k.add('matte', tube([[0.112, 0.2, -0.002], [0.122, 0.185, 0.014], [0.118, 0.166, 0.03]], 0.0015, { sides: 4, seg: 5 }), 0xe8e0c8);
  return k.done({ tip: [0.03, 0.28, 0], hilt: [0, 0.06, 0] });
}

// ------------------------------------------------------------------------------------------------ bat
function bat(ctx: BuildCtx): Part {
  const k = new Kit(ctx), r = rng(11);
  // body: knob, thin handle, fat barrel
  k.add('satin', lathe([0, -0.045, 0.03, -0.043, 0.04, -0.03, 0.04, -0.018, 0.026, -0.004, 0.022, 0.03, 0.022, 0.2, 0.027, 0.33, 0.045, 0.47, 0.066, 0.6, 0.072, 0.72, 0.068, 0.81, 0.05, 0.843, 0, 0.85], 18),
    (p) => { const c = woodCol(0xd9a25e, 0x9a6230, 9)(p); if (p.y > 0.5) c.lerp(new THREE.Color(0x5a3418), 0.4 * Math.max(0, noise3(p.x * 30, p.y * 14, p.z * 30))); return c; });
  // grip tape with ridges and a loose end
  const tape: number[] = [];
  for (let i = 0; i <= 16; i++) tape.push(0.0245 + (i % 2) * 0.0035, 0.002 + i * 0.0125);
  k.add('matte', lathe(tape, 12), 0x22242c);
  k.add('matte', tube([[0.022, 0.2, 0.01], [0.042, 0.215, 0.02], [0.054, 0.2, 0.03], [0.052, 0.168, 0.036]], 0.012, { sides: 4, shape: [0.25, 1] }), 0x22242c);
  // duct tape over a crack
  k.add('satin', cyl(0.0445, 0.0375, 0.07, 14, false, true), 0x9aa3ad, at(0, 0.425, 0));
  k.add('satin', cyl(0.047, 0.042, 0.035, 14, false, true), 0x868f9a, at(0, 0.44, 0, 0, 0, 0.12));
  // nails: most of them point at the enemy
  for (let i = 0; i < 11; i++) {
    const y = 0.56 + r() * 0.25, a = i < 7 ? (r() - 0.5) * 1.5 : r() * PI * 2, tilt = (r() - 0.5) * 0.7, len = 0.2 + r() * 0.07;
    const m = at(0, y, 0, 0, -a, tilt).multiply(at(0.02 * (r() - 0.5), 0, 0, 0, 0, -PI / 2));
    const bent = r() < 0.3;
    k.add('metal', cyl(0.0055, 0.0055, len, 6), 0xaab4c0, m.clone().multiply(at(0, 0.01, 0)));
    k.add('metal', cyl(0.016, 0.016, 0.005, 8), 0x8d97a4, m.clone().multiply(at(0, -len / 2 + 0.008, 0)));
    if (bent) k.add('metal', cone(0.0055, 0.05, 6), 0xb9c4d2, m.clone().multiply(at(0.012, len / 2 + 0.028, 0, 0, 0, -0.6)));
    else k.add('metal', cone(0.0055, 0.03, 6), 0xd5dde6, m.clone().multiply(at(0, len / 2 + 0.024, 0)));
  }
  // stickers and tally marks
  const a = k.atlas(512);
  const logo = sticker(a, 300, 120, ['HOME RUN', 'STICK'], { bg: '#e3000f', fg: '#fff', border: '#ffe100', style: 'italic 900' });
  const ages = sticker(a, 150, 150, ['AGES', '3+'], { bg: '#ffe100', fg: '#111', border: '#111', round: 75, style: '900' });
  const dad = sticker(a, 200, 90, ['#1 DAD'], { bg: '#19c8ff', fg: '#fff', border: '#fff', style: 'italic 900' });
  const smile = a.add(120, 120, (g, w) => {
    g.fillStyle = '#ffd400'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#111'; g.stroke();
    g.fillStyle = '#111'; g.fillRect(34, 34, 12, 22); g.fillRect(74, 34, 12, 22); g.beginPath(); g.arc(w / 2, 62, 32, 0.15 * PI, 0.85 * PI); g.stroke();
  });
  const tally = a.add(256, 110, (g, w, h) => {
    g.strokeStyle = '#3a1d0a'; g.lineCap = 'round'; g.lineWidth = 7;
    for (let grp = 0; grp < 3; grp++) {
      const x0 = 12 + grp * 84, n = grp < 2 ? 4 : 3;
      for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(x0 + i * 16 + (i % 2) * 3, 12); g.lineTo(x0 + i * 16 - (i % 2) * 2, h - 34); g.stroke(); }
      if (grp < 2) { g.beginPath(); g.moveTo(x0 - 8, h - 44); g.lineTo(x0 + 60, 20); g.stroke(); }
    }
    fitText(g, ['NOSES BROKEN'], 6, h - 28, w - 12, 26, '#3a1d0a', '900');
  });
  const plaster = a.add(128, 44, (g, w, h) => {
    g.fillStyle = '#e9b98f'; g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, 20); g.fill(); g.fillStyle = '#f6d7b8'; g.fillRect(44, 4, 40, h - 8);
    g.fillStyle = '#c99368'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(14 + i * 10, 14 + j * 16, 2.5, 0, 7); g.fill(); g.beginPath(); g.arc(w - 14 - i * 10, 14 + j * 16, 2.5, 0, 7); g.fill(); }
  });
  k.add('decal', a.wrap(logo, 0.0725, 0.15, 0.06), 0xffffff, at(0, 0.7, 0, 0, 0.5, 0));
  k.add('decal', a.wrap(ages, 0.069, 0.075, 0.075), 0xffffff, at(0, 0.6, 0, 0, -0.55, 0.2));
  k.add('decal', a.wrap(dad, 0.071, 0.1, 0.045), 0xffffff, at(0, 0.775, 0, 0, PI + 0.4, -0.15));
  k.add('decal', a.wrap(smile, 0.0715, 0.06, 0.06), 0xffffff, at(0, 0.66, 0, 0, PI - 0.5, 0.2));
  k.add('decal', a.wrap(tally, 0.058, 0.11, 0.05), 0xffffff, at(0, 0.535, 0, 0, 0.3, 0));
  k.add('decal', a.wrap(plaster, 0.036, 0.075, 0.026), 0xffffff, at(0, 0.36, 0, 0, 0.9, 0.5));
  return k.done({ tip: [0, 0.85, 0], hilt: [0, 0.36, 0] });
}

// ------------------------------------------------------------------------------------------------ chainsaw
function chainsaw(ctx: BuildCtx): Part {
  const k = new Kit(ctx), b = k.sub();
  const ORANGE = 0xf2661a, DARK = 0x262a33;
  // rear handle with ridges, trigger and knuckle guard
  const grip: number[] = [0, -0.04, 0.026, -0.038];
  for (let i = 0; i <= 12; i++) grip.push(0.0225 + (i % 2) * 0.004, -0.028 + i * 0.0135);
  b.add('matte', lathe(grip, 12), 0x1b1c22);
  b.add('satin', rbox(0.016, 0.045, 0.014, 0.005), PAL.red, at(0.027, 0.095, 0, 0, 0, -0.15));
  b.add('satin', tube([[0, -0.034, 0], [0.07, -0.03, 0], [0.105, 0.04, 0], [0.09, 0.15, 0]], 0.011, { sides: 6, seg: 14, shape: [1, 1.6] }), DARK);
  // engine block
  b.add('satin', rbox(0.21, 0.27, 0.15, 0.04, 3), (p) => (p.y < -0.06 ? new THREE.Color(DARK) : mixCol(ORANGE, 0xc74a10, clamp(0.5 - p.y * 4 + 0.3 * noise3(p.x * 30, p.y * 30, p.z * 30), 0, 1))), at(0, 0.275, 0));
  b.add('satin', rbox(0.17, 0.07, 0.125, 0.03, 3), 0xff7a26, at(0.005, 0.412, 0));
  // cooling fins at the back
  for (let i = 0; i < 5; i++) b.add('iron', rbox(0.03, 0.012, 0.13, 0.004, 1), 0x596270, at(-0.105, 0.2 + i * 0.03, 0));
  // starter housing with vents and a pull cord (camera side)
  b.add('satin', can(0.066, 0.03, 0.008, 18), DARK, at(-0.012, 0.275, 0.07, PI / 2, 0, 0));
  b.add('satin', can(0.026, 0.012, 0.004, 12), ORANGE, at(-0.012, 0.275, 0.098, PI / 2, 0, 0));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; b.add('matte', rbox(0.024, 0.007, 0.006, 0.002, 1), 0x0c0d10, at(-0.012 + Math.cos(a) * 0.044, 0.275 + Math.sin(a) * 0.044, 0.1, 0, 0, a)); }
  b.add('matte', tube([[0.03, 0.31, 0.1], [0.06, 0.29, 0.112], [0.078, 0.23, 0.108], [0.08, 0.19, 0.104]], 0.0035, { sides: 4, seg: 8 }), 0xe8e0c8);
  b.add('satin', cyl(0.009, 0.009, 0.05, 8), 0x111216, at(0.08, 0.182, 0.104, 0, 0, PI / 2));
  // fuel cap, exhaust
  b.add('satin', can(0.024, 0.016, 0.004, 10), 0xf3f3ee, at(0.04, 0.445, 0.02));
  b.add('iron', cyl(0.024, 0.027, 0.09, 12), (p) => mixCol(0x8a6a4a, 0x3a3f4a, clamp(0.5 + p.y * 14, 0, 1)), at(-0.13, 0.33, -0.02, 0, 0, PI / 2 - 0.35));
  b.add('matte', cyl(0.017, 0.017, 0.004, 10), 0x050506, at(-0.1725, 0.3145, -0.02, 0, 0, PI / 2 - 0.35));
  // front handle loop and chain brake
  b.add('matte', tube([[0.0, 0.2, 0.082], [-0.09, 0.3, 0.115], [-0.15, 0.4, 0.0], [-0.09, 0.3, -0.115], [0.0, 0.2, -0.082]], 0.013, { sides: 7, seg: 22 }), 0x1b1c22);
  b.add('satin', rbox(0.022, 0.1, 0.14, 0.008), DARK, at(-0.07, 0.475, 0, 0, 0, 0.35));
  // bumper spikes
  for (const z of [-0.026, 0, 0.026]) b.add('metal', cone(0.014, 0.05, 4), 0xd0d8e2, at(0.082, 0.43, z, 0, 0, -0.5));
  // guide bar
  const Y0 = 0.4, Y1 = 0.878, HW = 0.057;
  const bar = new THREE.Shape();
  bar.moveTo(-HW, 0.36); bar.lineTo(HW, 0.36); bar.lineTo(HW, Y1); bar.absarc(0, Y1, HW, 0, PI, false); bar.lineTo(-HW, 0.36);
  b.add('metal', extrude(bar, 0.014, 0.003, 1, 10), (p) => mixCol(0xc7d0db, 0x7b8694, clamp(0.5 + 0.5 * noise3(p.x * 8, p.y * 40, 3) - Math.abs(p.x) * 6, 0, 1)));
  for (const z of [-0.008, 0.008]) b.add('iron', cyl(0.02, 0.02, 0.003, 12), 0x3d4450, at(0, Y1, z, PI / 2, 0, 0));
  // chain: instanced teeth running round the bar
  const N = 42, CR = HW + 0.007, S = Y1 - Y0, A = PI * CR, L = 2 * S + 2 * A;
  const tooth = k.own(joinGeo([
    tinted(box(0.012, 0.026, 0.012), 0x2b3038),
    tinted(new THREE.CylinderGeometry(0.0001, 0.011, 0.02, 3).applyMatrix4(at(0.011, 0.002, 0, 0, 0, -0.5)), 0xe8eef5),
  ]));
  const chain = new THREE.InstancedMesh(tooth, k.mat('metal'), N);
  chain.frustumCulled = false; chain.castShadow = true; k.own(chain);
  b.group.add(chain);
  const layChain = (offset: number) => {
    for (let i = 0; i < N; i++) {
      let s = (offset + (i / N) * L) % L; if (s < 0) s += L;
      let x: number, y: number, ang: number;
      if (s < S) { x = CR; y = Y0 + s; ang = 0; }
      else if (s < S + A) { ang = (s - S) / CR; x = CR * Math.cos(ang); y = Y1 + CR * Math.sin(ang); }
      else if (s < 2 * S + A) { x = -CR; y = Y1 - (s - S - A); ang = PI; }
      else { ang = PI + (s - 2 * S - A) / CR; x = CR * Math.cos(ang); y = Y0 + CR * Math.sin(ang); }
      M4.makeRotationZ(ang); M4.setPosition(x, y, 0); chain.setMatrixAt(i, M4);
    }
    chain.instanceMatrix.needsUpdate = true;
  };
  layChain(0);
  // exhaust puffs (opaque little clouds that grow and vanish)
  const puffs = [0, 1, 2].map(() => { const p = b.sub(); p.add('matte', blob(0.03, (d) => 1 + 0.25 * noise3(d.x * 2.5, d.y * 2.5, d.z * 2.5), 8, 6), 0x7d838f); return p.group; });
  // labels
  const a = k.atlas(512);
  const only = a.add(400, 70, (g, w, h) => { fitText(g, ['FIREWOOD ONLY'], 4, 4, w - 8, h - 8, '#14161c', 'italic 900'); });
  const safety = sticker(a, 300, 100, ['SAFETY THIRD'], { bg: '#ffe100', fg: '#111', border: '#111', style: '900', over: (g, w, h) => { g.strokeStyle = '#e3000f'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.52, h * 0.3); g.lineTo(w * 0.9, h * 0.72); g.stroke(); } });
  const permit = a.add(300, 210, (g, w, h) => {
    g.fillStyle = '#f4edd8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#333'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16);
    fitText(g, ['FIREWOOD PERMIT'], 16, 14, w - 32, 44, '#222', '900');
    fitText(g, ['No. 000001   valid: trees only'], 20, 60, w - 40, 22, '#444', 'bold');
    g.fillStyle = '#999'; for (let i = 0; i < 4; i++) g.fillRect(22, 96 + i * 18, (w - 44) * (i === 3 ? 0.5 : 1), 5);
    g.save(); g.translate(w * 0.62, h * 0.7); g.rotate(-0.3); g.strokeStyle = '#d0111f'; g.lineWidth = 6; g.strokeRect(-92, -30, 184, 60); fitText(g, ['APPROVED'], -86, -26, 172, 52, '#d0111f', '900'); g.restore();
  });
  for (const s of [1, -1]) b.add('decal', a.quad(only, 0.3, 0.05), 0x000000, at(0.0, 0.66, s * 0.0085, 0, s < 0 ? PI : 0, PI / 2));
  b.add('decal', a.quad(safety, 0.13, 0.043), 0xffffff, at(0.0, 0.412, 0.0635, 0, 0, 0.06));
  b.add('decal', a.quad(permit, 0.14, 0.098, true), 0xffffff, at(0.13, 0.1, 0.03, 0, 0.3, -0.2));
  b.add('matte', tube([[0.1, 0.07, 0], [0.115, 0.11, 0.012], [0.118, 0.14, 0.026]], 0.002, { sides: 4, seg: 5 }), 0xe8e0c8);
  let offset = 0, rev = 0;
  return k.done({
    tip: [0, 0.95, 0], hilt: [0, 0.42, 0],
    update(s: PartState) {
      rev += (s.active - rev) * Math.min(1, s.dt * 9);
      offset = (offset + s.dt * (0.35 + 9 * rev)) % L;
      layChain(offset);
      const amp = 0.0012 + 0.0055 * rev, t = s.time;
      b.group.position.set(Math.sin(t * 71) * amp, Math.sin(t * 93 + 1) * amp * 0.6, Math.sin(t * 57 + 2) * amp);
      b.group.rotation.z = Math.sin(t * 83) * amp * 2;
      for (let i = 0; i < 3; i++) {
        const p = (t * (1.1 + 3.2 * rev) + i / 3) % 1, g = puffs[i];
        g.position.set(-0.185 - p * (0.14 + 0.12 * rev), 0.31 + p * p * 0.14 - p * 0.03, -0.02 + Math.sin(i * 2.1 + p * 3) * 0.02);
        g.scale.setScalar(Math.sin(p * PI) * (0.4 + 0.65 * rev) + 0.001);
      }
    },
  });
}

// ------------------------------------------------------------------------------------------------ sword
function sword(ctx: BuildCtx): Part {
  const k = new Kit(ctx), r = rng(5);
  const GOLD = 0xffc93c, YB = 0.165, LEN = 0.985;
  const width = (t: number) => (t < 0.86 ? 0.078 * (1 - 0.38 * t) : 0.078 * (1 - 0.38 * 0.86) * (1 - ((t - 0.86) / 0.14) ** 1.6)) + 0.004 * Math.sin(t * 46) * (1 - t);
  const bend = (t: number) => -0.065 * t * t;
  const thick = (t: number) => 0.026 * (1 - 0.55 * t);
  // faceted blade: 5-sided section swept along the curve (edge at +X)
  const blade = (ws: number, ts: number, n: number) => {
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = width(t) * ws, th = thick(t) * ts, cx = bend(t), y = YB + t * LEN;
      const sec = [[w / 2, 0], [w * 0.08, th / 2], [-w / 2, th * 0.36], [-w / 2, -th * 0.36], [w * 0.08, -th / 2]];
      for (const [x, z] of sec) pos.push(cx + x, y, z);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const a = i * 5 + j, c = i * 5 + (j + 1) % 5; idx.push(a, c, a + 5, c, c + 5, a + 5); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const flat = g.toNonIndexed(); g.dispose(); flat.computeVertexNormals();
    return flat;
  };
  const ice = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.07, transparent: true, emissive: 0x1f9cff, emissiveIntensity: 0.45 });
  k.setMat('ice', patchFx(ice, ctx.fx, 1.8, (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = mix(0.38, 0.98, pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 1.25));\n#include <opaque_fragment>');
  }, 'ice'));
  k.add('ice', blade(1, 1, 16), (p) => mixCol(0xbfefff, 0xeefaff, clamp(noise3(p.x * 30, p.y * 9, p.z * 40) * 0.5 + 0.5, 0, 1)));
  // glowing core and frozen bubbles inside
  k.add('glow', blade(0.3, 0.32, 12), (p) => mixCol(0x7fe0ff, 0xffffff, clamp((p.y - YB) / LEN, 0, 1) * 0.6), at(-0.004, 0.012, 0, 0, 0, 0, [1, 0.985, 1]));
  for (let i = 0; i < 26; i++) {
    const t = 0.04 + r() * 0.78, w = width(t), th = thick(t);
    k.add('gloss', sph(0.0035 + r() * 0.006, 6, 4), 0xffffff, at(bend(t) + (r() - 0.62) * w * 0.62, YB + t * LEN, (r() - 0.5) * th * 0.4));
  }
  // frost crust where the blade leaves the hilt, icicles on the guard
  k.add('matte', blob(0.05, (d) => 1 + 0.3 * noise3(d.x * 4, d.y * 4, d.z * 4), 10, 8), 0xf4fbff, at(0, 0.185, 0, 0, 0, 0, [0.95, 0.55, 0.45]));
  for (const [x, y, l] of [[0.1, 0.136, 0.06], [0.135, 0.15, 0.04], [-0.095, 0.136, 0.075], [-0.13, 0.15, 0.035], [0.06, 0.13, 0.03]] as const)
    k.add('ice', cone(0.009, l, 5), 0xd8f5ff, at(x, y - l / 2, 0, PI, 0, 0));
  // ridiculous hilt: curled quillons with finials, wings, rubies, wrapped grip, pommel with gem and bell
  k.add('metal', rbox(0.085, 0.05, 0.05, 0.014), GOLD, at(0, 0.145, 0));
  for (const s of [1, -1]) {
    const m = at(0, 0, 0, 0, 0, 0, [s, 1, 1]);
    k.add('metal', tube([[0.03, 0.145, 0], [0.09, 0.136, 0], [0.142, 0.158, 0], [0.156, 0.2, 0], [0.13, 0.222, 0], [0.112, 0.2, 0]], (t) => 0.016 - 0.008 * t, { sides: 7, seg: 18 }), GOLD, m);
    k.add('metal', sph(0.016, 8, 6), 0xffe07a, at(s * 0.112, 0.2, 0));
    const wing: [number, number][] = [[0, 0], [0.04, -0.004], [0.085, 0.03], [0.11, 0.1], [0.094, 0.085], [0.09, 0.118], [0.072, 0.09], [0.066, 0.12], [0.05, 0.088], [0.04, 0.108], [0.026, 0.07], [0.0, 0.05]];
    k.add('metal', extrude(wing, 0.01, 0.003, 1), 0xffe07a, at(s * 0.044, 0.168, 0, 0, 0, 0, [s, 1, 1]));
    k.add('glowR', new THREE.OctahedronGeometry(0.02), 0xff1530, at(0, 0.145, s * 0.026, 0, 0, 0, [1, 1.15, 0.6]));
    k.add('metal', torus(0.023, 0.005, 5, 12), 0xfff0b0, at(0, 0.145, s * 0.024));
  }
  k.add('satin', cyl(0.0205, 0.0225, 0.128, 12), 0x7c0f1e, at(0, 0.064, 0));
  for (const s of [1, -1]) {
    const cord: V3[] = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, a = s * t * PI * 2 * 3; cord.push([Math.cos(a) * 0.0225, 0.004 + t * 0.12, Math.sin(a) * 0.0225]); }
    k.add('metal', tube(cord, 0.0042, { sides: 4, seg: 60 }), GOLD);
  }
  k.add('metal', lathe([0, -0.075, 0.018, -0.07, 0.034, -0.045, 0.036, -0.03, 0.026, -0.012, 0.03, -0.004, 0.024, 0.004], 12), GOLD);
  k.add('glowB', new THREE.OctahedronGeometry(0.02), 0x30d0ff, at(0, -0.078, 0, 0, 0, 0, [0.9, 1.1, 0.9]));
  k.add('satin', tube([[-0.03, -0.04, 0.01], [-0.06, -0.06, 0.02], [-0.07, -0.1, 0.022], [-0.064, -0.135, 0.02]], 0.004, { sides: 5, seg: 10 }), PAL.red);
  k.add('metal', sph(0.022, 10, 8), 0xffd95a, at(-0.064, -0.153, 0.02));
  k.add('matte', box(0.03, 0.005, 0.008), 0x1a1208, at(-0.064, -0.168, 0.02));
  // engraving
  const a = k.atlas(512);
  const name = a.add(500, 90, (g, w, h) => { fitText(g, ['EXCALIBRRR'], 4, 2, w - 8, 62, '#fff', 'italic 900'); fitText(g, ['100% TAP WATER  -  KEEP FROZEN'], 60, 62, w - 120, 24, '#fff', 'bold'); });
  for (const s of [1, -1]) k.add('decal', a.quad(name, 0.36, 0.065), 0xe8faff, at(-0.012, 0.47, s * 0.0125, 0, s < 0 ? PI : 0, PI / 2 + s * 0.035));
  const glow = k.glow('glow'), ruby = k.glow('glowR'), gem = k.glow('glowB');
  ruby.value = 1.4; gem.value = 1.6;
  return k.done({
    tip: [bend(1), 1.15, 0], hilt: [0, 0.2, 0],
    update(s: PartState) {
      glow.value = 1.9 + 0.35 * Math.sin(s.time * 2.6) + 2.6 * s.active + 1.2 * s.rage;
      ice.emissiveIntensity = 0.42 + 0.7 * s.active;
      ruby.value = 1.3 + 0.5 * Math.sin(s.time * 4.1);
    },
  });
}

// ------------------------------------------------------------------------------------------------ pan
function pan(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const IRON = 0x24262d;
  // pan space: axis +Y = opening. Turned so the bottom faces the enemy and a bit towards the camera.
  const PM = at(0, 0.438, 0, 0, -0.42, 0).multiply(at(0, 0, 0, 0, 0, PI / 2));
  // face of the last victim: eyes, a deep carrot hole, a coal smile. In pan space +X is up, Z is sideways.
  const dents: [number, number, number, number][] = [[0.045, 0.052, 0.026, 0.014], [0.045, -0.052, 0.026, 0.014], [0.0, 0.0, 0.024, 0.034]];
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; dents.push([-0.035 - 0.045 * Math.cos(a), 0.085 * Math.sin(a), 0.014, 0.009]); }
  const dentAt = (x: number, z: number) => {
    let d = 0.012 * Math.max(0, 1 - (x * x + z * z) / 0.0135);
    for (const [dx, dz, rad, depth] of dents) { const q = Math.hypot(x - dx, z - dz) / rad; if (q < 1) d += depth * (1 - q * q) ** 1.5; }
    return d;
  };
  const prof: number[] = [];
  for (let i = 0; i <= 12; i++) prof.push(0.0001 + (0.152 * i) / 12, 0);
  prof.push(0.17, 0.022, 0.184, 0.06, 0.181, 0.067, 0.172, 0.067, 0.166, 0.06, 0.15, 0.016);
  for (let i = 12; i >= 0; i--) prof.push(0.0001 + (0.146 * i) / 12, 0.013);
  const body = warp(lathe(prof, 40), (p) => { if (p.y < 0.014 && Math.hypot(p.x, p.z) < 0.15) p.y += dentAt(p.x, p.z); });
  k.add('iron', body, (p) => {
    const rr = Math.hypot(p.x, p.z), d = dentAt(p.x, p.z) - 0.012 * Math.max(0, 1 - (rr * rr) / 0.0135);
    const c = mixCol(IRON, 0x3a3128, clamp(0.5 + 0.5 * noise3(p.x * 20, p.y * 20, p.z * 20), 0, 1) * 0.6);
    if (p.y > 0.058) c.lerp(new THREE.Color(0x7d8591), 0.7);
    if (rr < 0.15) c.lerp(new THREE.Color(0xaab2bf), clamp(d * 70, 0, 0.85));
    return c;
  }, PM);
  // the egg that never comes off: draped over the rim
  const path = [[0, 0.013], [0.146, 0.013], [0.168, 0.062], [0.181, 0.069], [0.186, 0.05], [0.172, 0.012], [0.16, -0.01]];
  const along = (d: number): [number, number, number, number] => {
    for (let i = 1; i < path.length; i++) {
      const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      if (d <= l || i === path.length - 1) { const u = d / l, dr = (path[i][0] - path[i - 1][0]) / l, dy = (path[i][1] - path[i - 1][1]) / l; return [path[i - 1][0] + dr * l * u, path[i - 1][1] + dy * l * u, -dy, dr]; }
      d -= l;
    }
    return [0, 0, 0, 1];
  };
  const RINGS = 7, SEG = 28, epos: number[] = [], ecol: THREE.Color[] = [], eidx: number[] = [];
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) {
    const f = (j / SEG) * PI * 2, q = i / RINGS, rho = q * 0.092 * (1 + 0.24 * Math.sin(3 * f + 1) + 0.13 * Math.sin(5 * f + 2));
    const qx = 0.156 + rho * Math.cos(f), qz = rho * Math.sin(f), d = Math.hypot(qx, qz), th = Math.atan2(qz, qx);
    const [pr, py, nr, ny] = along(d), h = 0.0035 + 0.008 * (1 - q * q * q);
    epos.push((pr + nr * h) * Math.cos(th), py + ny * h, (pr + nr * h) * Math.sin(th));
    ecol.push(mixCol(0xfffdf2, 0xc98a3a, clamp((q - 0.8) * 5, 0, 1) * (0.6 + 0.4 * Math.sin(f * 7))));
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const a0 = i * (SEG + 1) + j, b0 = a0 + SEG + 1; eidx.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); }
  const egg = new THREE.BufferGeometry();
  egg.setAttribute('position', new THREE.Float32BufferAttribute(epos, 3)); egg.setIndex(eidx); egg.computeVertexNormals();
  let ei = 0;
  k.add('gloss', egg, () => ecol[ei++], PM);
  const [yr, yy, ynr, yny] = along(0.15);
  k.add('gloss', sph(0.034, 12, 8), (p) => mixCol(0xffa200, 0xffd23c, clamp(p.y * 30, 0, 1)), PM.clone().multiply(at(yr + ynr * 0.014, yy + yny * 0.014, 0, 0, 0, Math.atan2(-ynr, yny), [1, 0.62, 1])));
  // handle with a hanging loop, rivets, and a dish towel as grip tape
  k.add('iron', tube([[0, -0.03, 0], [0, 0.12, 0], [-0.008, 0.2, 0.008], [-0.02, 0.285, 0.022]], (t) => 0.019 + 0.006 * t, { sides: 8, seg: 12, shape: [1, 0.62] }), IRON);
  k.add('iron', torus(0.023, 0.0085, 6, 14), IRON, at(0, -0.052, 0));
  k.add('iron', rbox(0.07, 0.05, 0.02, 0.006), 0x2f323a, at(-0.02, 0.275, 0.024, 0, -0.42, 0));
  for (const x of [-0.02, 0.02]) k.add('metal', sph(0.008, 6, 4), 0x9aa3ad, at(-0.02 + x, 0.275, 0.036));
  for (let i = 0; i < 5; i++) k.add('matte', lathe([0.019, 0, 0.027, 0.004, 0.028, 0.02, 0.02, 0.025], 10), i % 2 ? 0xf4efe2 : 0xd3222f, at(0, 0.002 + i * 0.0245, 0, 0, i * 0.7, (i % 2 ? 1 : -1) * 0.06));
  k.add('matte', tube([[-0.02, 0.12, 0.004], [-0.06, 0.15, 0.012], [-0.085, 0.125, 0.018]], (t) => 0.016 * (1 - 0.3 * t), { sides: 5, shape: [1, 0.3] }), 0xd3222f);
  k.add('matte', tube([[-0.02, 0.118, -0.004], [-0.055, 0.1, -0.014], [-0.07, 0.06, -0.016]], (t) => 0.016 * (1 - 0.3 * t), { sides: 5, shape: [1, 0.3] }), 0xf4efe2);
  return k.done({ tip: [0, 0.62, 0], hilt: [0, 0.27, 0] });
}

// ------------------------------------------------------------------------------------------------ fish
function fish(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  // held by the tail; back towards -X, belly (the slapping side) towards +X, snout at the tip
  const rx = ramp([0, 0.022, 0.17, 0.03, 0.5, 0.098, 0.76, 0.092, 0.92, 0.058, 1, 0.014]);
  const rz = ramp([0, 0.013, 0.17, 0.022, 0.5, 0.062, 0.76, 0.06, 0.92, 0.04, 1, 0.014]);
  const cx = (y: number) => 0.045 * (y / 0.72) ** 2 - 0.012 * Math.sin((y / 0.72) * PI);
  const spine: V3[] = [];
  for (let i = 0; i <= 10; i++) { const y = -0.012 + (0.727 * i) / 10; spine.push([cx(y), y, 0]); }
  const skin = (p: THREE.Vector3) => {
    const t = clamp(p.y / 0.72, 0, 1), side = clamp((p.x - cx(p.y)) / Math.max(rx(t), 0.01), -1, 1); // -1 back .. +1 belly
    const c = mixCol(0x3f5a2a, 0xe9eef2, clamp(side * 1.1 + 0.35, 0, 1));
    c.lerp(new THREE.Color(0xf0566e), 0.9 * Math.max(0, 1 - Math.abs(side - 0.05) * 2.6) * (t > 0.2 && t < 0.86 ? 1 : 0.3));
    if (side < 0.3 && noise3(p.x * 80, p.y * 80, p.z * 50 + 3) > 0.3) c.multiplyScalar(0.3);
    if (t > 0.78) c.lerp(new THREE.Color(0x56664a), 0.35 * (side < 0.3 ? 1 : 0.2));
    c.lerp(new THREE.Color(0xf4fbff), clamp(noise3(p.x * 14 + 9, p.y * 10, p.z * 14) * 1.8 - 0.75, 0, 0.8));
    return c;
  };
  k.add('gloss', tube(spine, (t) => rx(t), { seg: 30, sides: 14, ref: [0, 0, 1], shape: (t) => [rz(t) / rx(t), 1] }), skin);
  const fin = (p: THREE.Vector3) => mixCol(0xb8452c, 0xe6f4fa, clamp(Math.hypot(p.x, p.y) * 9 - 0.25 + 0.3 * noise3(p.x * 50, p.y * 50, 1), 0, 1));
  // tail fin below the fist, dorsal, pelvic and pectoral fins
  k.add('satin', extrude([[0, 0.02], [0.028, -0.012], [0.085, -0.115], [0.03, -0.082], [0, -0.07], [-0.03, -0.082], [-0.085, -0.115], [-0.028, -0.012]], 0.012, 0.004, 1), fin, at(0, -0.006, 0));
  k.add('satin', extrude([[0, 0], [-0.045, 0.015], [-0.068, 0.085], [-0.05, 0.1], [0, 0.125]], 0.008, 0.003, 1), fin, at(-0.078, 0.31, 0));
  k.add('satin', extrude([[0, 0], [0.04, 0.0], [0.05, 0.05], [0, 0.06]], 0.008, 0.003, 1), fin, at(0.078, 0.24, 0));
  for (const s of [1, -1]) k.add('satin', extrude([[0, 0], [0.03, -0.065], [0.012, -0.085], [-0.02, -0.06], [-0.016, 0]], 0.007, 0.003, 1), fin, at(0.05, 0.5, s * 0.052, s * -0.9, 0, 0.5));
  // offended face: side-eye back at whoever holds him, angry brow, grumpy underbite
  const EY = 0.605;
  for (const s of [1, -1]) {
    const ex = cx(EY) - 0.022;
    k.add('gloss', sph(0.032, 12, 8), 0xfffbe8, at(ex, EY, s * 0.046, 0, 0, 0, [1, 1, 0.62]));
    k.add('gloss', sph(0.014, 8, 6), 0x08080a, at(ex - 0.008, EY - 0.013, s * 0.063, 0, 0, 0, [1, 1, 0.5]));
    k.add('satin', tube([[ex - 0.058, EY - 0.03, s * 0.05], [ex - 0.036, EY + 0.016, s * 0.066], [ex - 0.004, EY + 0.046, s * 0.058]], 0.011, { sides: 6, seg: 8 }), 0x2c3620);
    k.add('satin', tube([[cx(0.71) + 0.012, 0.708, s * 0.014], [cx(0.68) + 0.035, 0.676, s * 0.04], [cx(0.65) + 0.06, 0.642, s * 0.043]], 0.0075, { sides: 5, seg: 8 }), 0x271a1c);
    k.add('satin', tube([[cx(0.53) - 0.055, 0.522, s * 0.05], [cx(0.56) + 0.005, 0.562, s * 0.065], [cx(0.53) + 0.065, 0.528, s * 0.048]], 0.0065, { sides: 4, seg: 8 }), 0x3a4a2c);
  }
  k.add('gloss', blob(0.03, () => 1, 8, 6), 0xdfe6ea, at(cx(0.69) + 0.036, 0.69, 0, 0, 0, 0.5, [0.8, 1.2, 0.85]));
  // icicles and frost: he has been in the freezer since 2019
  for (const [y, l] of [[0.6, 0.07], [0.47, 0.05], [0.36, 0.075], [0.26, 0.04]] as const)
    k.add('gloss', cone(0.011, l, 5), 0xcfeeff, at(cx(y) + rx(y / 0.72) + l * 0.25, y - l * 0.3, 0, 0, 0, PI - 0.6));
  k.add('gloss', cone(0.009, 0.05, 5), 0xcfeeff, at(-0.14, 0.34, 0, 0, 0, PI + 0.25));
  const a = k.atlas(256);
  const price = sticker(a, 250, 150, ['FRESH!*', '*in 2019'], { bg: '#ffe100', fg: '#e3000f', border: '#e3000f', style: 'italic 900' });
  const half = sticker(a, 200, 90, ['-70%'], { bg: '#e3000f', fg: '#fff', style: 'italic 900', round: 45 });
  k.add('decal', a.quad(price, 0.11, 0.066), 0xffffff, at(cx(0.38) + 0.012, 0.385, 0.064, 0, 0.12, 0.25));
  k.add('decal', a.quad(half, 0.09, 0.04), 0xffffff, at(cx(0.38) + 0.012, 0.385, -0.064, 0, PI - 0.12, -0.2));
  return k.done({ tip: [cx(0.72), 0.72, 0], hilt: [0, 0.16, 0] });
}

// ------------------------------------------------------------------------------------------------ cane
function cane(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const R = 0.04, HR = 0.118, CY = 0.792;
  const stripes = k.own(new THREE.DataTexture(new Uint8Array(64 * 64 * 4), 64, 64));
  const px = stripes.image.data as Uint8Array;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const s = ((x + y) / 64) % 1, red = s < 0.36, thin = (s > 0.5 && s < 0.56) || (s > 0.66 && s < 0.72), green = s > 0.82 && s < 0.9, o = (y * 64 + x) * 4;
    px[o] = red || thin ? 222 : green ? 30 : 250; px[o + 1] = red || thin ? 24 : green ? 150 : 246; px[o + 2] = red || thin ? 40 : green ? 70 : 238; px[o + 3] = 255;
  }
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.repeat.set(9, 1); stripes.colorSpace = THREE.SRGBColorSpace;
  stripes.magFilter = THREE.LinearFilter; stripes.minFilter = THREE.LinearMipmapLinearFilter; stripes.generateMipmaps = true; stripes.needsUpdate = true;
  k.setMat('candy', mat(ctx, { map: stripes, rough: 0.14, vertexColors: true }));
  const pts: V3[] = [];
  for (let i = 0; i <= 8; i++) pts.push([0, -0.075 + ((CY + 0.075) * i) / 8, 0]);
  const A0 = PI, A1 = -0.62;
  for (let i = 1; i <= 16; i++) { const a = A0 + ((A1 - A0) * i) / 16; pts.push([HR + HR * Math.cos(a), CY + HR * Math.sin(a), 0]); }
  k.add('candy', tube(pts, R, { seg: 64, sides: 14 }), 0xffffff);
  // the hook ends in a point, licked sharp like a prison shiv
  const ex = HR + HR * Math.cos(A1), ey = CY + HR * Math.sin(A1), dir = Math.atan2(Math.sin(A1), -Math.cos(A1)) - PI / 2;
  k.add('gloss', cone(R, 0.15, 14, true), (p) => {
    const s = (Math.atan2(p.z, p.x) / (PI * 2) + p.y * 7 + 2) % 1;
    return mixCol(s < 0.36 ? 0xe22a3c : 0xfff6f0, 0xffe9ee, clamp(p.y * 7.5, 0, 1));
  }, at(ex, ey, 0, 0, 0, dir + PI));
  // broken lower end
  k.add('gloss', blob(0.036, (d) => 1 + 0.25 * noise3(d.x * 5, d.y * 5, d.z * 5), 8, 6), 0xfff2ee, at(0, -0.078, 0, 0, 0, 0, [1, 0.3, 1]));
  // bow with a gift tag
  const GREEN = 0x1c9a48;
  for (const s of [1, -1]) {
    k.add('satin', torus(0.034, 0.013, 6, 14), GREEN, at(s * 0.042, 0.6, 0.047, 0.25, s * 0.5, s * 0.5, [1.25, 0.8, 1]));
    k.add('satin', tube([[s * 0.006, 0.596, 0.05], [s * 0.03, 0.54, 0.056], [s * 0.055, 0.49, 0.05]], 0.014, { sides: 5, shape: [1, 0.3], seg: 8 }), GREEN);
  }
  k.add('satin', sph(0.02, 8, 6), 0x157a38, at(0, 0.6, 0.052));
  k.add('satin', torus(R + 0.004, 0.009, 5, 18), GREEN, at(0, 0.6, 0, PI / 2, 0, 0));
  const a = k.atlas(256);
  const tag = a.add(250, 170, (g, w, h) => {
    g.fillStyle = '#fff6dd'; g.beginPath(); g.moveTo(34, 2); g.lineTo(w - 2, 2); g.lineTo(w - 2, h - 2); g.lineTo(34, h - 2); g.lineTo(2, h / 2); g.closePath(); g.fill();
    g.strokeStyle = '#d0111f'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#d0111f'; g.beginPath(); g.arc(30, h / 2, 8, 0, 7); g.fill();
    fitText(g, ['TO: YOU', 'FROM: ME', '(with hate)'], 52, 12, w - 66, h - 24, '#1b3a22', 'italic 900');
  });
  k.add('decal', a.quad(tag, 0.115, 0.078, true), 0xffffff, at(0.095, 0.5, 0.058, 0, 0.3, 0.35));
  k.add('matte', tube([[0.01, 0.59, 0.056], [0.03, 0.555, 0.064], [0.046, 0.52, 0.06]], 0.0018, { sides: 4, seg: 5 }), 0xe8e0c8);
  return k.done({ tip: [HR, 0.95, 0], hilt: [0, 0.34, 0] });
}

// ------------------------------------------------------------------------------------------------ tree
function tree(ctx: BuildCtx): Part {
  const k = new Kit(ctx), r = rng(24);
  const coneR = (y: number) => 0.31 + (0.07 - 0.31) * clamp((y - 0.3) / (1.36 - 0.3), 0, 1);
  // trunk and the stand it was sold with
  k.add('matte', lathe([0.001, -0.07, 0.034, -0.07, 0.033, 0.1, 0.03, 0.34], 9), bark);
  const STAND = 0x1b6b3a;
  k.add('iron', lathe([0.036, -0.02, 0.06, -0.02, 0.064, -0.03, 0.064, -0.1, 0.15, -0.115, 0.158, -0.125, 0.15, -0.135, 0.03, -0.135], 20), (p) => mixCol(STAND, 0x0f3d22, clamp(0.5 + 0.5 * noise3(p.x * 30, p.y * 30, p.z * 30), 0, 1)));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + 0.5;
    k.add('iron', rbox(0.16, 0.014, 0.036, 0.005), STAND, at(Math.cos(a) * 0.17, -0.137, Math.sin(a) * 0.17, 0, -a, -0.12));
    k.add('metal', cyl(0.007, 0.007, 0.07, 6), 0xc0c8d2, at(Math.cos(a + 1) * 0.08, -0.06, Math.sin(a + 1) * 0.08, 0, -(a + 1), PI / 2));
    k.add('metal', rbox(0.008, 0.03, 0.03, 0.003, 1), 0xc0c8d2, at(Math.cos(a + 1) * 0.118, -0.06, Math.sin(a + 1) * 0.118, 0, -(a + 1), 0));
  }
  // tiers of branches with jagged, drooping, snow-dusted tips
  const TIERS = 6, SP = [11, 10, 9, 8, 7, 6];
  const tips: [number, number, number][] = [];
  for (let i = 0; i < TIERS; i++) {
    const yb = 0.27 + i * 0.185, yt = yb + 0.36 - i * 0.018, R = coneR(yb + 0.03), n = SP[i] * 2, rot = r() * 6;
    const g = warp(lathe([0.03, yb + 0.05, R * 0.6, yb + 0.02, R, yb, R * 0.62, yb + 0.12, R * 0.3, yb + 0.25, 0.012, yt], n), (p) => {
      const rr = Math.hypot(p.x, p.z);
      if (rr < R * 0.5) return;
      const a = Math.atan2(p.z, p.x), q = Math.round((a / (PI * 2)) * n), tip = (((q % 2) + 2) % 2) === 0, w = clamp((rr - R * 0.5) / (R * 0.5), 0, 1);
      const f = tip ? 1 + 0.2 * w : 1 - 0.34 * w;
      p.x *= f; p.z *= f; p.y += tip ? -0.05 * w : 0.035 * w;
    });
    k.add('matte', g, (p, nrm) => {
      const rr = Math.hypot(p.x, p.z) / R, c = mixCol(0x0d3a20, 0x2f9e4f, clamp(rr * 0.95 + 0.25 * noise3(p.x * 25, p.y * 25, p.z * 25), 0, 1));
      if (nrm.y > 0.45 && rr > 0.45) c.lerp(new THREE.Color(0xeefaff), clamp((rr - 0.45) * 1.5, 0, 0.75));
      if (nrm.y < -0.3) c.multiplyScalar(0.45);
      return c;
    }, at(0, 0, 0, 0, rot, 0));
    for (let j = 0; j < SP[i]; j++) {
      const a = -rot + (j / SP[i]) * PI * 2, tr = R * 1.2;
      tips.push([Math.cos(a) * tr, yb - 0.05, Math.sin(a) * tr]);
      k.add('matte', cone(0.034, 0.13, 5), (p) => mixCol(0x1f7a3d, 0x58c46c, clamp(p.y * 8 + 0.5, 0, 1)), at(Math.cos(a) * tr * 0.93, yb - 0.03, Math.sin(a) * tr * 0.93, 0, -a, -PI / 2 - 0.35));
    }
  }
  // baubles
  const BC = [0xe02030, 0xffc93c, 0x19c8ff, 0xff3d6e, 0xd9e2ee, 0x8a3df0];
  tips.forEach((t, i) => {
    if (i % 3 !== 0) return;
    const rad = 0.036 + r() * 0.016, c = BC[(i / 3) % BC.length | 0];
    k.add(i % 2 ? 'chrome' : 'gloss', sph(rad, 12, 8), c, at(t[0], t[1] - rad - 0.012, t[2]));
    k.add('metal', cyl(0.009, 0.011, 0.016, 6), 0xffd76a, at(t[0], t[1] - 0.008, t[2]));
  });
  // tinsel one way, fairy lights the other way
  const helix = (turns: number, y0: number, y1: number, out: number, n: number): V3[] => {
    const p: V3[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n, y = y0 + (y1 - y0) * t, a = t * turns * PI * 2, R = coneR(y) * out; p.push([Math.cos(a) * R, y - 0.02 * Math.abs(Math.sin(a * 4)), Math.sin(a) * R]); }
    return p;
  };
  k.add('metal', tube(helix(4.5, 0.3, 1.3, 0.88, 110), (t) => 0.012 + 0.011 * Math.abs(Math.sin(t * 700)), { seg: 330, sides: 5 }), (p) => mixCol(0xffd76a, 0xfff3c0, 0.5 + 0.5 * noise3(p.x * 90, p.y * 90, p.z * 90)));
  const lights = helix(-5.5, 0.26, 1.34, 1.0, 33);
  k.add('matte', tube(lights, 0.004, { seg: 130, sides: 4 }), 0x0c2a16);
  const LC = [0xff2a2a, 0x2aff5a, 0x3a8cff, 0xffc820];
  lights.forEach((p, i) => { if (i > 0) k.add(['glowA', 'glowB', 'glowC'][i % 3], sph(0.019, 7, 5), LC[i % 4], at(p[0] * 1.04, p[1] - 0.012, p[2] * 1.04, 0, 0, 0, [1, 1.3, 1])); });
  // star
  const star: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = PI / 2 + (i / 10) * PI * 2, R = i % 2 ? 0.045 : 0.105; star.push([Math.cos(a) * R, Math.sin(a) * R]); }
  k.add('glowS', extrude(star, 0.034, 0.01, 1), 0xffc83a, at(0, 1.395, 0));
  // price tag, still on
  const a = k.atlas(512);
  const tag = a.add(380, 250, (g, w, h) => {
    g.fillStyle = '#ffe100'; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 18); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 6; g.stroke();
    fitText(g, ['SALE'], 16, 10, w - 32, 80, '#e3000f', 'italic 900');
    fitText(g, ['49.99'], 22, 96, w * 0.36, 60, '#111', '900'); g.strokeStyle = '#e3000f'; g.lineWidth = 8; g.beginPath(); g.moveTo(18, 150); g.lineTo(w * 0.44, 100); g.stroke();
    fitText(g, ['19.99'], w * 0.46, 84, w * 0.5, 90, '#e3000f', 'italic 900');
    fitText(g, ['SLIGHTLY USED - NO RETURNS'], 18, 180, w - 36, 50, '#111', '900');
  });
  k.add('decal', a.quad(tag, 0.19, 0.125, true), 0xffffff, at(0.06, 0.52, 0.33, 0.1, 0.15, -0.12));
  k.add('matte', tube([[0.02, 0.66, 0.24], [0.03, 0.62, 0.31], [0.04, 0.585, 0.33]], 0.0025, { sides: 4, seg: 6 }), 0xe8e0c8);
  const gA = k.glow('glowA'), gB = k.glow('glowB'), gC = k.glow('glowC'), gS = k.glow('glowS');
  return k.done({
    tip: [0, 1.5, 0], hilt: [0, 0.3, 0],
    update(s: PartState) {
      const t = s.time * (3.2 + 9 * s.active);
      gA.value = pulse(t); gB.value = pulse(t + 2.1); gC.value = pulse(t + 4.2);
      gS.value = 1.5 + 0.4 * Math.sin(s.time * 2.3) + 1.5 * s.active;
    },
  });
}

// ------------------------------------------------------------------------------------------------ glove
function glove(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const wood = woodCol(0xc99458, 0x8a5a2c, 12, 4), dark = woodCol(0x7a4c26, 0x4e2e16, 12, 9);
  // handle with a red trigger
  k.add('satin', lathe([0, -0.04, 0.026, -0.038, 0.03, -0.025, 0.022, -0.012, 0.021, 0.08, 0.026, 0.1], 12), dark);
  k.add('gloss', rbox(0.018, 0.035, 0.016, 0.006), PAL.red, at(0.026, 0.082, 0, 0, 0, -0.2));
  // crate: panels, corner posts, rims, metal corners
  const BY = 0.16, W = 0.2, H = 0.15;
  k.add('satin', box(W - 0.02, H - 0.012, W - 0.02), wood, at(0, BY, 0));
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    k.add('satin', rbox(0.032, H + 0.006, 0.032, 0.006, 1), dark, at(sx * (W / 2 - 0.012), BY, sz * (W / 2 - 0.012)));
    k.add('metal', rbox(0.04, 0.022, 0.04, 0.004, 1), 0x8f98a5, at(sx * (W / 2 - 0.012), BY + H / 2 - 0.006, sz * (W / 2 - 0.012)));
  }
  for (const sy of [1, -1]) for (let i = 0; i < 4; i++) k.add('satin', rbox(W - 0.03, 0.026, 0.02, 0.005, 1), dark, at(0, BY + sy * (H / 2 - 0.012), 0, 0, (i * PI) / 2, 0).multiply(at(0, 0, W / 2 - 0.008)));
  k.add('satin', box(W - 0.02, 0.01, W - 0.02), dark, at(0, BY + H / 2 - 0.004, 0));
  k.add('metal', torus(0.062, 0.011, 6, 18), 0xaab4c0, at(0, BY + H / 2 + 0.002, 0, PI / 2, 0, 0));
  k.add('matte', cyl(0.056, 0.056, 0.004, 16), 0x08080a, at(0, BY + H / 2 + 0.001, 0));
  // jack-in-the-box crank (camera side)
  const crank = k.sub();
  crank.group.position.set(0.05, BY - 0.035, W / 2);
  crank.add('metal', cyl(0.008, 0.008, 0.04, 8), 0xaab4c0, at(0, 0, 0.015, PI / 2, 0, 0));
  crank.add('metal', rbox(0.012, 0.06, 0.008, 0.003, 1), 0xaab4c0, at(0, 0.024, 0.034));
  crank.add('gloss', sph(0.014, 8, 6), PAL.red, at(0, 0.05, 0.05));
  crank.add('metal', cyl(0.004, 0.004, 0.02, 6), 0xaab4c0, at(0, 0.05, 0.04, PI / 2, 0, 0));
  // labels
  const a = k.atlas(512);
  const name = a.add(380, 150, (g, w, h) => { fitText(g, ['SPRING', 'BREAK'], 6, 4, w - 12, h - 8, '#1d1208', 'italic 900'); });
  const face = a.add(300, 150, (g, w, h) => { fitText(g, ['THIS END', 'TOWARDS FACE'], 6, 4, w - 12, h - 44, '#b0121e', '900'); g.fillStyle = '#b0121e'; g.beginPath(); g.moveTo(w / 2 - 70, h - 34); g.lineTo(w / 2 + 40, h - 34); g.lineTo(w / 2 + 40, h - 44); g.lineTo(w / 2 + 76, h - 24); g.lineTo(w / 2 + 40, h - 4); g.lineTo(w / 2 + 40, h - 14); g.lineTo(w / 2 - 70, h - 14); g.fill(); });
  const warr = sticker(a, 300, 110, ['WARRANTY VOID', 'IF PUNCHED'], { bg: '#ffe100', fg: '#111', border: '#111', style: '900' });
  k.add('decal', a.quad(name, 0.1, 0.04), 0xffffff, at(-0.022, BY + 0.028, W / 2 - 0.0095, 0, 0, 0.06));
  k.add('decal', a.quad(face, 0.13, 0.065), 0xffffff, at(W / 2 - 0.0095, BY, 0, 0, PI / 2, PI / 2));
  k.add('decal', a.quad(warr, 0.13, 0.048), 0xffffff, at(0, BY, -(W / 2 - 0.0095), 0, PI, 0.08));
  // spring
  const sp = coil(8, 0.046, 0.0065, 6, 14);
  k.own(sp.geo);
  const springMat = k.setMat('spring', mat(ctx, { color: 0xcfd8e4, metal: 1, rough: 0.22 }));
  const spring = new THREE.Mesh(sp.geo, springMat);
  spring.position.y = 0.13; spring.castShadow = true; spring.frustumCulled = false;
  k.group.add(spring);
  // glove
  const g = k.sub();
  const RED = 0xe0202e;
  g.add('metal', can(0.05, 0.012, 0.003, 14), 0x8f98a5);
  g.add('satin', lathe([0.046, 0.01, 0.054, 0.016, 0.052, 0.05, 0.058, 0.062, 0.05, 0.07], 14), 0xfff1d6);
  for (let i = 0; i < 3; i++) g.add('satin', torus(0.0535, 0.004, 4, 16), 0x9a1420, at(0, 0.022 + i * 0.012, 0, PI / 2, 0, 0));
  g.add('gloss', blob(0.084, (d) => 1 + 0.07 * Math.max(0, d.y) * Math.cos(d.x * 5) - 0.1 * Math.max(0, d.y - 0.55) + 0.05 * Math.max(0, d.x), 18, 14), (p) => mixCol(RED, 0x9c0f1c, clamp(0.4 - p.y * 5, 0, 1)), at(0.004, 0.098, 0, 0, 0, 0, [1.02, 0.87, 0.92]));
  g.add('gloss', blob(0.04, (d) => 1 + 0.1 * d.y, 10, 8), RED, at(-0.012, 0.09, 0.07, 0.35, 0, 0.25, [0.85, 1.45, 0.8]));
  g.add('satin', tube([[-0.07, 0.085, 0.03], [-0.03, 0.105, 0.072], [0.03, 0.1, 0.075], [0.075, 0.085, 0.035]], 0.004, { sides: 4, seg: 10 }), 0x7a0c16);
  const star: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const an = PI / 2 + (i / 10) * PI * 2, R = i % 2 ? 0.014 : 0.034; star.push([Math.cos(an) * R, Math.sin(an) * R]); }
  g.add('gloss', extrude(star, 0.006, 0.002, 1), 0xffe07a, at(0.02, 0.105, -0.076, 0, PI, 0));
  const G0 = 0.19;
  let ext = 0, shown = -1, vel = 0, wob = 0;
  const part = k.done({
    tip: [0, 0.36, 0], hilt: [0, 0.24, 0],
    update(s: PartState) {
      // boing: the glove wobbles on the spring after it moved
      wob += (Math.abs(vel) * 0.02 - wob) * Math.min(1, s.dt * 4); vel *= Math.max(0, 1 - s.dt * 6);
      const w = (0.025 + Math.min(wob, 0.25) + 0.05 * ext) * Math.sin(s.time * 17);
      g.group.rotation.set(w * 0.6, 0, w);
      spring.rotation.z = w * 0.4;
    },
  });
  const extend = (m: number) => {
    const e = clamp(m, 0, 1.2);
    if (e === shown) return;
    vel += (e - ext) * 60; ext = e; shown = e;
    g.group.position.y = G0 + e;
    sp.set(G0 - 0.13 + e + 0.005, 1 - 0.3 * (e / 1.2));
    part.tip!.position.y = 0.36 + e;
    crank.group.rotation.z = -e * 14;
  };
  extend(0);
  part.object.userData.extend = extend;
  return part;
}

// ------------------------------------------------------------------------------------------------ chicken
function chicken(ctx: BuildCtx): Part {
  const k = new Kit(ctx), b = k.sub();
  const SKIN = 0xf8e39a, ORANGE = 0xff9418, REDC = 0xe8222e;
  const skin = (p: THREE.Vector3) => mixCol(SKIN, 0xe9bd62, clamp(0.5 + 0.5 * noise3(p.x * 16, p.y * 16, p.z * 16), 0, 1) * 0.7);
  // legs go through the fist, feet dangle below
  for (const s of [1, -1]) {
    b.add('gloss', tube([[0.004, 0.15, s * 0.03], [0, 0.06, s * 0.016], [0, -0.03, s * 0.016]], 0.0125, { sides: 6, seg: 8 }), ORANGE);
    for (const [dx, dz] of [[0.05, 0], [-0.03, 0.03], [-0.03, -0.03], [0.01, 0.045 * s]] as const)
      b.add('gloss', tube([[0, -0.028, s * 0.016], [dx * 0.6, -0.06, s * 0.016 + dz * 0.6], [dx * 1.25, -0.082, s * 0.016 + dz * 1.25]], (t) => 0.011 * (1 - 0.6 * t), { sides: 5, seg: 6 }), ORANGE);
  }
  // body: fat pimply belly towards the enemy
  b.add('gloss', blob(0.1, (d) => 1 + 0.16 * Math.max(0, d.x) * (1 - Math.abs(d.y)) - 0.12 * Math.max(0, d.y) + 0.025 * noise3(d.x * 14, d.y * 14, d.z * 14), 18, 14), skin, at(0.006, 0.235, 0, 0, 0, -0.08, [0.9, 1.22, 0.78]));
  b.add('gloss', blob(0.045, () => 1, 8, 6), skin, at(-0.035, 0.135, 0, 0, 0, 0.5, [1, 0.8, 0.9]));
  for (const s of [1, -1]) b.add('gloss', blob(0.055, (d) => 1 + 0.12 * Math.sin(d.y * 9), 10, 8), skin, at(-0.012, 0.25, s * 0.078, s * 0.45, 0, 0.25, [0.62, 1.2, 0.3]));
  // neck and head hang forward and wobble
  const h = b.sub();
  h.group.position.set(0.004, 0.33, 0);
  h.add('gloss', tube([[0, -0.02, 0], [0.006, 0.04, 0], [0.03, 0.085, 0], [0.058, 0.108, 0]], (t) => 0.034 - 0.008 * t, { sides: 9, seg: 12 }), skin);
  h.add('gloss', blob(0.047, (d) => 1 + 0.08 * d.x, 12, 10), skin, at(0.062, 0.112, 0));
  const comb: [number, number][] = [[-0.03, 0], [-0.034, 0.028], [-0.018, 0.022], [-0.012, 0.05], [0.004, 0.03], [0.016, 0.052], [0.026, 0.026], [0.04, 0.032], [0.036, 0]];
  h.add('gloss', extrude(comb, 0.014, 0.005, 2), REDC, at(0.06, 0.15, 0, 0, 0, -0.25));
  h.add('gloss', blob(0.02, () => 1, 8, 6), REDC, at(0.088, 0.072, 0, 0, 0, 0, [0.7, 1.5, 0.7]));
  for (const s of [1, -1]) {
    h.add('gloss', sph(0.023, 10, 8), 0xffffff, at(0.078, 0.128, s * 0.034));
    h.add('gloss', sph(0.008, 6, 5), 0x08080a, at(0.094 + (s > 0 ? 0.002 : -0.002), 0.128 + s * 0.008, s * 0.046));
  }
  // beak wide open: screaming
  h.add('gloss', cone(0.024, 0.075, 8), ORANGE, at(0.128, 0.124, 0, 0, 0, -PI / 2 + 0.38, [1, 1, 0.8]));
  h.add('gloss', sph(0.022, 8, 6), 0x9c0f1c, at(0.1, 0.106, 0));
  const jaw = h.sub();
  jaw.group.position.set(0.098, 0.1, 0);
  jaw.add('gloss', cone(0.021, 0.066, 8), 0xf08010, at(0.03, 0, 0, 0, 0, -PI / 2, [1, 1, 0.8]));
  jaw.add('gloss', blob(0.012, () => 1, 6, 5), 0xff7a90, at(0.022, 0.012, 0, 0, 0, 0, [1.9, 0.5, 0.9]));
  const a = k.atlas(256);
  const burst = a.add(250, 250, (g, w) => {
    g.fillStyle = '#e3000f'; g.beginPath();
    for (let i = 0; i < 28; i++) { const an = (i / 28) * PI * 2, R = i % 2 ? w / 2 - 4 : w / 2 - 28; g.lineTo(w / 2 + Math.cos(an) * R, w / 2 + Math.sin(an) * R); }
    g.fill(); fitText(g, ['NOW WITH', '0% DAMAGE!'], 44, 70, w - 88, 110, '#ffe100', 'italic 900');
  });
  b.add('decal', a.wrap(burst, 0.08, 0.085, 0.085, 6), 0xffffff, at(0.012, 0.225, 0, 0, 0.35, -0.1));
  let sq = 0;
  return k.done({
    tip: [0.07, 0.5, 0], hilt: [0, 0.12, 0],
    update(s: PartState) {
      sq += (s.active - sq) * Math.min(1, s.dt * 14);
      const q = sq * (0.75 + 0.25 * Math.sin(s.time * 43));
      b.group.scale.set(1 + 0.2 * q, 1 - 0.1 * q, 1 + 0.2 * q);
      h.group.rotation.z = -0.12 + Math.sin(s.time * 5.3) * 0.09 - 0.2 * q;
      h.group.rotation.x = Math.sin(s.time * 3.7) * 0.08;
      h.group.scale.setScalar(1 + 0.12 * q);
      jaw.group.rotation.z = -0.55 - 0.5 * q - 0.06 * Math.sin(s.time * 31);
    },
  });
}

export function buildArm(ctx: BuildCtx, id: ArmId): Part {
  switch (id) {
    case 'twig': return twig(ctx);
    case 'bat': return bat(ctx);
    case 'chainsaw': return chainsaw(ctx);
    case 'sword': return sword(ctx);
    case 'pan': return pan(ctx);
    case 'fish': return fish(ctx);
    case 'cane': return cane(ctx);
    case 'tree': return tree(ctx);
    case 'glove': return glove(ctx);
    case 'chicken': return chicken(ctx);
  }
}
