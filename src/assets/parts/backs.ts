// Back parts. Origin = centre of the mid ball (radius 0.33), the part sits on the -X side, straps go round the ball.
// The head (radius 0.25) has its centre 0.48 above the origin: nothing here may poke into it.
import * as THREE from 'three';
import type { BackId, BuildCtx, PartState } from '../contracts.ts';
import { Kit, at, lathe, tube, rbox, box, sph, cyl, cone, torus, can, extrude, blob, noise3, mixCol, sticker, fitText, rng, PAL, type Part, type V3 } from './kit.ts';

const PI = Math.PI;
const clamp = THREE.MathUtils.clamp;
const BR = 0.337;
const pulse = (x: number, boost: number) => 0.3 + 2.8 * Math.max(0, Math.sin(x)) ** 2 + 2.5 * boost;

/** belt at height y and optional shoulder straps (great circles), with a buckle on the chest */
function straps(k: Kit, col: number, beltY: number | null, shoulders: boolean, r = 0.014): void {
  if (beltY !== null) {
    k.add('matte', torus(Math.sqrt(BR * BR - beltY * beltY), r, 5, 28), col, at(0, beltY, 0, PI / 2, 0, 0, [1, 1, 1.5]));
    k.add('metal', rbox(0.012, 0.05, 0.06, 0.004), 0xc0c8d2, at(Math.sqrt(BR * BR - beltY * beltY) + 0.006, beltY, 0));
  }
  if (shoulders) for (const s of [1, -1]) k.add('matte', torus(BR, r, 5, 30), col, at(0, 0, 0, s * 0.55, 0, 0));
}

// ------------------------------------------------------------------------------------------------ scarf
function scarf(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const PX = -0.375, HY = 0.97, ACC = ctx.accent.getHex(), ROPE = 0xc9b48a;
  const wood = (p: THREE.Vector3) => mixCol(0xb27a45, 0x7a5028, clamp(0.5 + 0.5 * noise3(p.x * 60, p.y * 6, p.z * 60), 0, 1));
  // broomstick lashed to the back with rope
  k.add('satin', cyl(0.017, 0.02, HY + 0.3, 8), wood, at(PX, (HY - 0.3) / 2, 0));
  straps(k, ROPE, 0.1, false, 0.011);
  straps(k, ROPE, -0.12, false, 0.011);
  for (const y of [0.1, -0.12]) for (let i = -1; i <= 1; i++) k.add('matte', torus(0.027, 0.009, 5, 10), ROPE, at(PX + 0.012, y + i * 0.016, 0, PI / 2, 0, 0, [1.5, 1, 1]));
  k.add('matte', tube([[PX, 0.12, 0.03], [PX - 0.04, 0.08, 0.05], [PX - 0.05, 0.02, 0.045]], 0.008, { sides: 5, seg: 6 }), ROPE);
  // hub: wooden spool, a knot of scarf, a red knob
  k.add('satin', lathe([0.02, -0.04, 0.045, -0.035, 0.05, -0.012, 0.032, 0.0, 0.05, 0.012, 0.045, 0.035, 0.02, 0.04], 12), wood, at(PX, HY, 0));
  k.add('gloss', sph(0.028, 10, 8), PAL.red, at(PX, HY + 0.06, 0));
  // rotor with two scarf blades that hang folded when idle
  const rotor = k.sub();
  rotor.group.position.set(PX, HY, 0);
  rotor.add('matte', torus(0.036, 0.016, 5, 12), ACC, at(0, 0, 0, PI / 2, 0, 0));
  const blades = [0, 1].map((i) => {
    const arm = rotor.sub();
    arm.group.rotation.y = i * PI;
    const bl = arm.sub();
    for (let j = 0; j < 11; j++) bl.add('matte', rbox(0.052, 0.016, 0.16 - (j === 0 ? 0.06 : 0), 0.006, 1), j % 3 === 1 ? 0xf4f1e6 : ACC, at(0.045 + j * 0.05, 0.008 * Math.sin(j * 1.1 + i), 0, 0, 0, 0.06 * Math.cos(j * 1.1 + i)));
    for (let j = 0; j < 7; j++) bl.add('matte', tube([[0.585, 0, -0.066 + j * 0.022], [0.615, -0.006, -0.068 + j * 0.0225], [0.645, 0.004, -0.064 + j * 0.022]], 0.005, { sides: 4, seg: 4 }), j % 2 ? 0xf4f1e6 : ACC);
    return bl.group;
  });
  // motion blur: a shallow cone of the scarf colour
  const blur = k.setMat('blur', new THREE.MeshBasicMaterial({ color: ctx.accent.clone().lerp(new THREE.Color(0xffffff), 0.35), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const disc = k.sub();
  disc.group.position.set(PX, HY, 0);
  disc.add('blur', lathe([0.07, 0.012, 0.62, 0.13], 28));
  disc.group.visible = false;
  let spin = 0, fold = 0, ang = PI / 2;
  rotor.group.rotation.y = ang;
  return k.done({
    muzzle: [PX, HY + 0.1, 0], muzzleRot: [0, 0, PI / 2],
    update(s: PartState) {
      fold += (s.active - fold) * Math.min(1, s.dt * 10);
      spin += (s.active * 42 - spin) * Math.min(1, s.dt * (s.active > spin / 42 ? 6 : 2.2));
      ang = (ang + spin * s.dt) % (PI * 2);
      // settle sideways (blades towards the camera and away from it) when the rotor has stopped
      if (spin < 0.6) ang += (PI / 2 - ang) * Math.min(1, s.dt * 4) * (1 - spin / 0.6);
      rotor.group.rotation.y = ang;
      const open = Math.min(1, fold * 1.6 + spin / 30);
      for (let i = 0; i < 2; i++) blades[i].rotation.z = (1 - open) * (-1.42 + 0.05 * Math.sin(s.time * 2.3 + i * 2) + 0.012 * s.speed * (i ? 1 : -1)) + open * (0.2 + 0.03 * Math.sin(s.time * 31 + i));
      disc.group.visible = spin > 9;
      blur.opacity = clamp((spin - 9) / 110, 0, 0.24);
    },
  });
}

// ------------------------------------------------------------------------------------------------ rocket
function rocket(ctx: BuildCtx): Part {
  const k = new Kit(ctx), p = k.sub();
  // the pack leans so that the nozzles point down and back, clear of the lower ball
  p.group.position.set(-0.0225, -0.127, 0); p.group.rotation.z = -0.35;
  const RED = 0xe02030, YEL = 0xffc93c, X = -0.435, ZR = 0.105, R = 0.088;
  const paint = (p: THREE.Vector3) => {
    if ((p.y > 0.06 && p.y < 0.095) || (p.y > 0.29 && p.y < 0.31)) return new THREE.Color(YEL);
    if (p.y > 0.37) return new THREE.Color(0xf4f1e6);
    return mixCol(RED, 0xb0121e, clamp(0.5 + 0.5 * noise3(p.x * 20, p.y * 20, p.z * 20), 0, 1) * 0.6);
  };
  for (const s of [1, -1]) {
    const m = at(X, -0.24, s * ZR);
    // tank with nose cone, nozzle and fins
    p.add('gloss', lathe([0.05, 0, R, 0.02, R, 0.06, R, 0.0601, R, 0.095, R, 0.0951, R, 0.29, R, 0.2901, R, 0.31, R, 0.3101, R, 0.37, R * 0.98, 0.3701, R * 0.8, 0.45, R * 0.45, 0.52, 0.012, 0.56], 16), paint, m);
    p.add('gloss', sph(0.02, 8, 6), RED, m.clone().multiply(at(0, 0.565, 0)));
    p.add('iron', lathe([0.062, -0.075, 0.066, -0.07, 0.04, 0.0, 0.05, 0.02, 0.03, 0.0, 0.05, -0.068], 14), 0x3d4450, m);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + (s > 0 ? 0.5 : 2.1);
      p.add('gloss', extrude([[0, 0], [0.085, -0.07], [0.085, -0.01], [0.03, 0.13], [0, 0.15]], 0.012, 0.004, 1), YEL, m.clone().multiply(at(0, 0.02, 0, 0, -a, 0)).multiply(at(R - 0.006, 0, 0)));
    }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; p.add('metal', sph(0.007, 5, 4), 0xd0d8e2, m.clone().multiply(at(Math.cos(a) * R, 0.345, Math.sin(a) * R))); }
  }
  // back plate, gauge, hose
  p.add('satin', rbox(0.1, 0.3, 0.2, 0.02), 0x3d4450, at(X + 0.06, -0.03, 0));
  p.add('satin', rbox(0.05, 0.05, 0.08, 0.01), 0x262a33, at(X, 0.15, 0));
  p.add('metal', can(0.045, 0.024, 0.005, 14), 0xd0d8e2, at(X, 0.2, 0, -0.25, 0, 0.5).multiply(at(0, 0, 0, 0, 0, PI / 2)));
  p.add('satin', tube([[X - 0.02, -0.12, 0.05], [X - 0.11, -0.06, 0.0], [X - 0.02, -0.0, -0.05]], 0.012, { sides: 6, seg: 12 }), 0x15161c);
  // ignition cord over the shoulder
  k.add('matte', tube([[X + 0.04, 0.12, 0.12], [-0.2, 0.3, 0.2], [0.1, 0.3, 0.2], [0.27, 0.14, 0.21], [0.3, 0.02, 0.22]], 0.005, { sides: 4, seg: 20 }), 0xe8e0c8);
  k.add('gloss', cyl(0.014, 0.014, 0.07, 8), RED, at(0.3, -0.0, 0.222, PI / 2, 0, 0.3));
  straps(k, 0x23252c, -0.08, true, 0.016);
  // labels
  const a = k.atlas(512);
  const toy = sticker(a, 260, 110, ['TOY'], { bg: '#ffe100', fg: '#e3000f', border: '#111', style: 'italic 900' });
  const not = sticker(a, 260, 110, ['NOT A TOY'], { bg: '#111', fg: '#ffe100', border: '#ffe100', style: '900' });
  const dial = a.add(128, 128, (g, w) => {
    g.fillStyle = '#f6f3ea'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#222'; g.stroke();
    g.strokeStyle = '#e3000f'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 16, -0.2, 0.9); g.stroke();
    g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 + 38, w / 2 + 22); g.stroke();
    fitText(g, ['OH NO'], 34, 22, 60, 22, '#111', '900');
  });
  p.add('decal', a.wrap(toy, R + 0.001, 0.1, 0.042, 6), 0xffffff, at(X, -0.02, ZR, 0, 0.25, 0));
  p.add('decal', a.wrap(not, R + 0.001, 0.1, 0.042, 6), 0xffffff, at(X, -0.07, ZR, 0, 0.25, -0.06));
  p.add('decal', a.quad(dial, 0.076), 0xffffff, at(X - 0.0125, 0.2218, 0, -0.25, 0, 0.5).multiply(at(0, 0, 0, 0, -PI / 2, 0)));
  // flames
  const flames = [1, -1].map((s) => {
    const f = p.sub();
    f.group.position.set(X, -0.3, s * ZR);
    f.add('glowF', lathe([0.001, -0.36, 0.03, -0.24, 0.058, -0.08, 0.045, 0.0], 12), (p) => mixCol(0xff5a10, 0xff2a1a, clamp(-p.y * 3, 0, 1)));
    f.add('glowW', lathe([0.001, -0.2, 0.02, -0.11, 0.032, -0.03, 0.022, 0.004], 10), 0xfff0b0, at(0, -0.004, 0));
    f.group.visible = false;
    return f.group;
  });
  const gF = k.glow('glowF'), gW = k.glow('glowW');
  gF.value = 3; gW.value = 5;
  let burn = 0;
  return k.done({
    muzzle: [-0.52, -0.39, 0], muzzleRot: [0, 0, -PI / 2 - 0.35],
    update(s: PartState) {
      burn += (s.active - burn) * Math.min(1, s.dt * 14);
      for (let i = 0; i < 2; i++) {
        const f = flames[i], fl = 0.82 + 0.18 * Math.sin(s.time * 57 + i * 2.4) + 0.1 * Math.sin(s.time * 131 + i);
        f.visible = burn > 0.02;
        f.scale.set(0.5 + 0.6 * burn, burn * fl * 1.5 + 0.01, 0.5 + 0.6 * burn);
      }
    },
  });
}

// ------------------------------------------------------------------------------------------------ tesla
function tesla(ctx: BuildCtx): Part {
  const k = new Kit(ctx), r = rng(31);
  const CM = at(-0.44, 0.03, 0, 0, 0, 0.2), COPPER = 0xd07a3a;
  // bakelite box with dials
  k.add('satin', rbox(0.17, 0.24, 0.28, 0.02), (p) => mixCol(0x5a3320, 0x3a2014, clamp(0.5 + 0.5 * noise3(p.x * 30, p.y * 8, p.z * 30), 0, 1)), at(-0.43, -0.1, 0));
  for (const [y, z, c] of [[-0.04, 0.08, 0xf4f1e6], [-0.04, -0.02, 0xf4f1e6], [-0.14, 0.03, 0x15161c]] as const) k.add('gloss', can(0.03, 0.012, 0.004, 12), c, at(-0.43, y, z + 0.14, PI / 2, 0, 0));
  k.add('gloss', cyl(0.006, 0.006, 0.03, 6), PAL.red, at(-0.43, -0.13, 0.168, PI / 2 - 0.5, 0, 0));
  // primary spiral, secondary with fine winding, toroid
  for (let i = 0; i < 4; i++) k.add('metal', torus(0.13 - i * 0.022, 0.011, 6, 22), COPPER, CM.clone().multiply(at(0, 0.02 + i * 0.022, 0, PI / 2, 0, 0)));
  const sec: number[] = [0.05, 0, 0.05, 0.06];
  for (let i = 0; i <= 44; i++) sec.push(0.04 + (i % 2) * 0.0035, 0.07 + i * 0.01);
  sec.push(0.03, 0.52, 0.03, 0.56);
  k.add('metal', lathe(sec, 12), (p) => (p.y < 0.065 ? new THREE.Color(0x15161c) : mixCol(COPPER, 0xa85a22, 0.5 + 0.5 * Math.sin(p.y * 600))), CM);
  k.add('chrome', torus(0.105, 0.05, 10, 24), 0xd0d8e2, CM.clone().multiply(at(0, 0.6, 0, PI / 2, 0, 0)));
  k.add('chrome', sph(0.06, 12, 8), 0xd0d8e2, CM.clone().multiply(at(0, 0.61, 0, 0, 0, 0, [1, 0.7, 1])));
  // fairy lights: round the coil, over the toroid
  const wire: V3[] = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * PI * 2 * 5.5, R = t < 0.86 ? 0.058 : 0.058 + ((t - 0.86) / 0.14) * 0.105, y = t < 0.86 ? 0.08 + (t / 0.86) * 0.46 : 0.54 + ((t - 0.86) / 0.14) * 0.12; wire.push([Math.cos(a) * R, y + 0.012 * Math.sin(a * 3), Math.sin(a) * R]); }
  k.add('matte', tube(wire, 0.0045, { seg: 160, sides: 4 }), 0x0c2a16, CM);
  const LC = [0xff2a2a, 0x2aff5a, 0x3a8cff, 0xffc820, 0xff4adf];
  wire.forEach((p, i) => { if (i % 2 === 1) k.add(['glowA', 'glowB', 'glowC'][((i - 1) / 2) % 3], sph(0.017, 7, 5), LC[((i - 1) / 2) % 5], CM.clone().multiply(at(p[0] * 1.14, p[1], p[2] * 1.14, 0, 0, 0, [1, 1.3, 1]))); });
  // extension cord, plugged into nothing
  k.add('satin', tube([[-0.5, -0.2, 0.05], [-0.56, -0.3, 0.08], [-0.52, -0.42, 0.04], [-0.58, -0.5, 0.0], [-0.55, -0.6, 0.03]], 0.011, { sides: 6, seg: 20 }), 0xff7a1a);
  k.add('satin', rbox(0.05, 0.07, 0.045, 0.01), 0xf4f1e6, at(-0.548, -0.635, 0.032, 0, 0, 0.1));
  for (const z of [-0.012, 0.012]) k.add('metal', cyl(0.005, 0.005, 0.04, 5), 0xd0d8e2, at(-0.545, -0.685, 0.032 + z));
  straps(k, 0x3a2014, -0.06, true, 0.015);
  const a = k.atlas(256);
  const danger = sticker(a, 250, 150, ['DANGER', 'FESTIVE VOLTAGE'], { bg: '#ffe100', fg: '#111', border: '#111', style: '900' });
  k.add('decal', a.quad(danger, 0.12, 0.072), 0xffffff, at(-0.43, -0.17, 0.1405, 0, 0, -0.05));
  // arcs: three prebuilt bolts that flicker in turn
  const arcs = [0, 1, 2].map((i) => {
    const s = k.sub(), pts: V3[] = [[0, 0.62, 0]], dir = [0.75 + r() * 0.3, 0.2 + r() * 0.5, (i - 1) * 0.5];
    for (let j = 1; j <= 6; j++) pts.push([dir[0] * j * 0.075 + (r() - 0.5) * 0.09, 0.62 + dir[1] * j * 0.06 + (r() - 0.5) * 0.09, dir[2] * j * 0.07 + (r() - 0.5) * 0.09]);
    s.add('glowArc', tube(pts, (t) => 0.009 * (1 - 0.6 * t), { seg: 12, sides: 4, tension: 0.05 }), 0xfff27a, CM);
    s.add('glowArc', tube([pts[3], [pts[3][0] + 0.06, pts[3][1] - 0.05, pts[3][2] + 0.07], [pts[3][0] + 0.07, pts[3][1] - 0.13, pts[3][2] + 0.05]], 0.005, { seg: 4, sides: 4, tension: 0.05 }), 0xfff27a, CM);
    s.group.visible = false;
    return s.group;
  });
  const gA = k.glow('glowA'), gB = k.glow('glowB'), gC = k.glow('glowC'), gArc = k.glow('glowArc');
  gArc.value = 6;
  return k.done({
    muzzle: [-0.56, 0.7, 0],
    update(s: PartState) {
      const t = s.time * (2.6 + 10 * s.active);
      gA.value = pulse(t, s.active); gB.value = pulse(t + 2.1, s.active); gC.value = pulse(t + 4.2, s.active);
      const pick = Math.floor(s.time * 22) % 3;
      for (let i = 0; i < 3; i++) arcs[i].visible = s.active > 0.08 && (i === pick || (s.active > 0.7 && i === (pick + 1) % 3));
    },
  });
}

// ------------------------------------------------------------------------------------------------ fireworks
function fireworks(ctx: BuildCtx): Part {
  const k = new Kit(ctx), r = rng(9);
  const X = -0.45;
  // battery: loud cardboard box, taped
  k.add('satin', rbox(0.2, 0.24, 0.32, 0.012), (p) => mixCol(0xd3222f, 0x8a1020, clamp(0.4 - p.y * 3 + 0.3 * noise3(p.x * 25, p.y * 25, p.z * 25), 0, 1)), at(X, -0.04, 0));
  for (const z of [-0.09, 0.09]) k.add('satin', box(0.206, 0.246, 0.035), 0xb8a878, at(X, -0.04, z));
  k.add('satin', box(0.206, 0.04, 0.326), 0x9aa3ad, at(X, -0.11, 0, 0, 0, 0.04));
  // mortar tubes
  const TC = [0x19c8ff, 0xffc93c, 0x2f9e4f, 0xff3d6e, 0x8a3df0, 0xff8a1e];
  for (let i = 0; i < 6; i++) {
    const x = X - 0.045 + (i % 2) * 0.09, z = -0.1 + Math.floor(i / 2) * 0.1, h = 0.1 + r() * 0.1;
    k.add('satin', lathe([0.038, 0, 0.038, h, 0.03, h, 0.03, h - 0.03, 0.001, h - 0.03], 10), (p) => (Math.floor(p.y * 30) % 2 ? new THREE.Color(TC[i]) : new THREE.Color(0xf4f1e6)), at(x, 0.07, z, (r() - 0.5) * 0.25, 0, 0.1 + (r() - 0.5) * 0.25));
  }
  // rockets on sticks, pointing up and back
  const sparks: THREE.Object3D[] = [];
  for (const [z, tilt, lean, len, c] of [[0.12, 0.5, 0.25, 0.5, 0xe02030], [-0.02, 0.28, -0.1, 0.62, 0x19c8ff], [-0.13, 0.62, -0.3, 0.46, 0x2f9e4f], [0.04, 0.85, 0.1, 0.4, 0x8a3df0]] as const) {
    const m = at(X - 0.02, 0.05, z, lean, 0, tilt);
    k.add('matte', cyl(0.006, 0.006, len, 5, true), 0xc99458, m);
    k.add('gloss', can(0.034, 0.15, 0.006, 10), (p) => (p.y > 0.1 || p.y < 0.025 ? new THREE.Color(0xffc93c) : new THREE.Color(c)), m.clone().multiply(at(0.03, len - 0.17, 0)));
    k.add('gloss', cone(0.04, 0.08, 10, true), c, m.clone().multiply(at(0.03, len - 0.02, 0)));
    k.add('matte', tube([[0.03, len - 0.17, 0], [0.05, len - 0.21, 0.01], [0.04, len - 0.25, 0.02]], 0.004, { sides: 4, seg: 5 }), 0x3a3128, m);
    const sp = k.sub();
    sp.group.applyMatrix4(m.clone().multiply(at(0.04, len - 0.25, 0.02)));
    sp.add('glow', new THREE.OctahedronGeometry(0.02), 0xffd070);
    sp.add('glow', new THREE.OctahedronGeometry(0.012), 0xffffff, at(0, 0, 0, 0.6, 0.6, 0));
    sparks.push(sp.group);
  }
  straps(k, 0x23252c, -0.08, true, 0.015);
  // warning labels
  const a = k.atlas(512);
  const illegal = sticker(a, 300, 130, ['ILLEGAL IN', '27 COUNTRIES'], { bg: '#ffe100', fg: '#111', border: '#e3000f', style: 'italic 900' });
  const run = sticker(a, 200, 90, ['LIGHT FUSE.', 'RUN.'], { bg: '#111', fg: '#ffe100', style: '900' });
  const keep = sticker(a, 300, 80, ['KEEP AWAY FROM SNOWMEN'], { bg: '#fff', fg: '#e3000f', border: '#e3000f', style: '900' });
  const sale = sticker(a, 120, 120, ['-80%', "since Jan 1"], { bg: '#e3000f', fg: '#fff', round: 60, style: 'italic 900' });
  k.add('decal', a.quad(illegal, 0.17, 0.073), 0xffffff, at(X, -0.0, 0.1615, 0, 0, 0.05));
  k.add('decal', a.quad(keep, 0.17, 0.045), 0xffffff, at(X, -0.115, 0.1645, 0, 0, 0.04));
  k.add('decal', a.quad(run, 0.2, 0.087), 0xffffff, at(X - 0.1015, -0.03, 0, 0, -PI / 2, -0.06));
  k.add('decal', a.quad(illegal, 0.17, 0.073), 0xffffff, at(X, -0.02, -0.1615, 0, PI, -0.05));
  k.add('decal', a.quad(sale, 0.075), 0xffffff, at(X - 0.06, 0.05, 0.1618, 0, 0, -0.25));
  const glow = k.glow('glow');
  return k.done({
    muzzle: [X, 0.36, 0], muzzleRot: [0, 0, 1.05],
    update(s: PartState) {
      glow.value = (1.2 + 5 * s.active) * (0.65 + 0.35 * Math.sin(s.time * 41));
      for (let i = 0; i < sparks.length; i++) {
        const g = sparks[i], f = 0.5 + 0.5 * Math.sin(s.time * (23 + i * 7) + i * 2);
        g.scale.setScalar((0.45 + 0.55 * f) * (0.7 + 1.6 * s.active));
        g.rotation.z = s.time * (9 + i * 3);
      }
    },
  });
}

// ------------------------------------------------------------------------------------------------ sack
function sack(ctx: BuildCtx): Part {
  const k = new Kit(ctx), sk = k.sub();
  const CX = -0.5, CY = -0.04, BUR = 0xb08a52;
  // corners of boxes press through the burlap
  const corners = [[-0.7, 0.2, 0.6], [-0.5, -0.5, -0.6], [0.2, -0.3, 0.9], [-0.9, -0.2, -0.2], [-0.3, 0.6, -0.7], [0.3, -0.8, 0.3], [-0.6, -0.6, 0.5], [-0.1, 0.1, -1]].map((c) => new THREE.Vector3(c[0], c[1], c[2]).normalize());
  const bulge = (d: THREE.Vector3) => {
    let f = 1 + 0.05 * noise3(d.x * 3, d.y * 3, d.z * 3) - 0.12 * Math.max(0, d.y - 0.45) - 0.18 * Math.max(0, d.x - 0.3);
    for (const c of corners) f += 0.9 * Math.max(0, d.dot(c) - 0.88);
    return f;
  };
  sk.add('matte', blob(0.3, bulge, 26, 18), (p) => {
    const c = mixCol(BUR, 0x7a5a30, clamp(0.5 + 0.5 * noise3(p.x * 60, p.y * 60, p.z * 60), 0, 1) * 0.8);
    c.multiplyScalar(0.72 + 0.28 * clamp(p.y * 2 + 0.6, 0, 1));
    return c;
  }, at(CX, CY, 0, 0, 0, 0, [0.84, 1.12, 0.98]));
  // gathered neck, rope, ruffle
  sk.add('matte', lathe([0.11, 0, 0.075, 0.05, 0.07, 0.08, 0.1, 0.12, 0.125, 0.15, 0.118, 0.152, 0.092, 0.125, 0.06, 0.09], 14), BUR, at(CX + 0.04, 0.25, 0, 0, 0, -0.12));
  for (const dy of [0, 0.014]) sk.add('matte', torus(0.076, 0.009, 5, 16), 0xe8e0c8, at(CX + 0.048, 0.318 + dy, 0, PI / 2, 0, -0.12));
  sk.add('matte', tube([[CX + 0.12, 0.32, 0.03], [CX + 0.17, 0.27, 0.06], [CX + 0.16, 0.2, 0.07]], 0.008, { sides: 5, seg: 6 }), 0xe8e0c8);
  // patches
  sk.add('matte', rbox(0.014, 0.14, 0.13, 0.004, 1), ctx.accent.getHex(), at(CX - 0.02, -0.08, 0.285, 0, -PI / 2 + 0.08, 0.15));
  sk.add('matte', rbox(0.012, 0.09, 0.1, 0.004, 1), 0x4a5a2c, at(CX - 0.2, 0.05, 0.16, 0, -PI / 2 - 0.75, -0.2));
  // what sticks out: a present, a candy cane, a teddy arm waving for help
  sk.add('gloss', rbox(0.13, 0.13, 0.13, 0.008, 1), PAL.red, at(CX + 0.0, 0.43, -0.03, 0.3, 0.5, 0.25));
  for (const ry of [0, PI / 2]) sk.add('gloss', box(0.134, 0.134, 0.028), 0xffc93c, at(CX + 0.0, 0.43, -0.03, 0.3, 0.5, 0.25).multiply(at(0, 0, 0, 0, ry, 0)));
  const cane: V3[] = [[CX + 0.1, 0.34, 0.04], [CX + 0.13, 0.5, 0.05], [CX + 0.14, 0.56, 0.05]];
  for (let i = 1; i <= 8; i++) { const an = PI - (i / 8) * 3.6; cane.push([CX + 0.14 + 0.045 + 0.045 * Math.cos(an), 0.565 + 0.045 * Math.sin(an), 0.05]); }
  sk.add('gloss', tube(cane, 0.017, { seg: 48, sides: 8 }), (p) => (Math.floor((p.y * 2 + p.x + p.z) * 34) % 2 ? new THREE.Color(0xe22a3c) : new THREE.Color(0xfff6f0)));
  const fur = (p: THREE.Vector3) => mixCol(0x9a6a3a, 0x6f4a26, 0.5 + 0.5 * noise3(p.x * 80, p.y * 80, p.z * 80));
  sk.add('matte', tube([[CX + 0.0, 0.36, 0.07], [CX - 0.05, 0.46, 0.11], [CX - 0.09, 0.56, 0.13]], (t) => 0.03 + 0.008 * t, { sides: 8, seg: 10 }), fur);
  sk.add('matte', sph(0.02, 8, 6), 0xe9c9a0, at(CX - 0.1, 0.578, 0.15, 0, 0, 0, [1, 1, 0.5]));
  // tag
  const a = k.atlas(512);
  const tag = sticker(a, 380, 240, ['MYSTERY', 'GIFTS', 'NO RETURNS'], { bg: '#fff6dd', fg: '#1d1208', border: '#d0111f', style: 'italic 900' });
  sk.add('decal', a.quad(tag, 0.15, 0.095, true), 0xffffff, at(CX + 0.165, 0.15, 0.085, 0, 0.35, -0.1));
  const sten = a.add(300, 110, (g, w, h) => { fitText(g, ['MYSTERY'], 4, 4, w - 8, h - 8, '#3a2a14', '900'); });
  sk.add('decal', a.quad(sten, 0.2, 0.073), 0xffffff, at(CX - 0.02, 0.1, 0.289, -0.1, -0.05, 0.08));
  // rope over the shoulder
  k.add('matte', torus(BR, 0.012, 5, 30), 0xe8e0c8, at(0, 0, 0, 0.5, 0, 0));
  k.add('matte', torus(BR, 0.012, 5, 30), 0xe8e0c8, at(0, 0, 0, -0.3, 0, 0.1));
  let ph = 0, amp = 0;
  return k.done({
    muzzle: [CX + 0.04, 0.47, 0], muzzleRot: [0, 0, 1.2],
    update(s: PartState) {
      const v = Math.abs(s.speed);
      amp += (Math.min(v * 0.02, 0.08) + 0.06 * s.active - amp) * Math.min(1, s.dt * 5);
      ph += s.dt * (5 + v * 2.5 + 14 * s.active);
      const w = Math.sin(ph) * (amp + 0.008);
      sk.group.rotation.z = w * 0.9;
      sk.group.scale.set(1 + w * 0.25, 1 - w * 0.25 + 0.06 * s.active * Math.sin(ph * 2), 1);
    },
  });
}

// ------------------------------------------------------------------------------------------------ elf
function elf(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const TILT = -0.21, BM = at(-0.57, -0.22, 0, 0, 0, TILT), LEN = 1.0, R = 0.105;
  // circus cannon: stripes, gold rings, a knob at the breech
  k.add('gloss', lathe([0.001, -0.075, 0.03, -0.07, 0.036, -0.05, 0.022, -0.035, 0.05, -0.02, 0.1, 0.01, R + 0.012, 0.05, R + 0.012, 0.09, R, 0.1, R, 0.36, R + 0.012, 0.37, R + 0.012, 0.41, R, 0.42, R * 0.97, LEN - 0.1, R + 0.016, LEN - 0.085, R + 0.022, LEN - 0.02, R + 0.014, LEN, R - 0.022, LEN, R - 0.022, LEN - 0.06], 22), (p) => {
    const rr = Math.hypot(p.x, p.z);
    if (rr > R + 0.006 || p.y < 0.0) return new THREE.Color(0xffc93c);
    if (rr < R - 0.015) return new THREE.Color(0x08080a);
    return Math.floor((Math.atan2(p.z, p.x) / (PI * 2) + 0.5) * 10 + p.y * 2.2) % 2 ? new THREE.Color(0xd3222f) : new THREE.Color(0xf4f1e6);
  }, BM);
  k.add('matte', cyl(R - 0.022, R - 0.022, 0.004, 16), 0x050506, BM.clone().multiply(at(0, LEN - 0.07, 0)));
  // mount and fuse
  k.add('iron', rbox(0.12, 0.2, 0.16, 0.02), 0x3d4450, at(-0.41, -0.02, 0));
  for (const z of [-0.07, 0.07]) k.add('metal', can(0.03, 0.02, 0.004, 10), 0x8a919d, at(-0.47, -0.02, z, PI / 2, 0, 0).multiply(at(0, -0.01, 0)));
  k.add('matte', tube([[-0.6, -0.25, 0.0], [-0.68, -0.27, 0.02], [-0.72, -0.21, 0.03], [-0.7, -0.15, 0.03]], 0.006, { sides: 4, seg: 10 }), 0x3a3128);
  const spark = k.sub();
  spark.group.position.set(-0.7, -0.14, 0.03);
  spark.add('glow', new THREE.OctahedronGeometry(0.022), 0xffd070);
  spark.add('glow', new THREE.OctahedronGeometry(0.014), 0xffffff, at(0, 0, 0, 0.6, 0.6, 0));
  straps(k, 0x23252c, -0.06, true, 0.016);
  // stars and label
  const a = k.atlas(512);
  const live = sticker(a, 420, 130, ['LIVE AMMUNITION'], { bg: '#ffe100', fg: '#111', border: '#111', style: '900' });
  const wage = sticker(a, 300, 110, ['PAID IN COOKIES'], { bg: '#fff', fg: '#1f7a3d', border: '#1f7a3d', style: 'italic 900' });
  k.add('decal', a.wrap(live, R + 0.002, 0.17, 0.052, 8), 0xffffff, BM.clone().multiply(at(0, 0.24, 0, 0, 0.1, 0.04)));
  k.add('decal', a.wrap(wage, R + 0.002, 0.13, 0.048, 8), 0xffffff, BM.clone().multiply(at(0, 0.6, 0, 0, 0.3, -0.07)));
  // the ammunition looks out of the muzzle, worried
  const e = k.sub();
  const SKIN = 0xf6c9a0, GREEN = 0x2f9e4f;
  const EM = at(0, 0, 0, 0, -0.75, 0);
  e.add('satin', sph(0.07, 14, 10), SKIN, EM.clone().multiply(at(0, 0.075, 0, 0, 0, 0, [1, 1.05, 1])));
  for (const s of [1, -1]) {
    e.add('satin', cone(0.022, 0.1, 6), SKIN, EM.clone().multiply(at(0, 0.085, s * 0.092, s * 1.25, 0, 0, [0.55, 1, 1])));
    e.add('gloss', sph(0.021, 10, 8), 0xffffff, EM.clone().multiply(at(0.056, 0.09, s * 0.026)));
    e.add('gloss', sph(0.008, 6, 5), 0x08080a, EM.clone().multiply(at(0.074, 0.083, s * 0.027)));
    e.add('satin', tube([[0.062, 0.128 - 0.0, s * 0.008], [0.064, 0.118, s * 0.026], [0.058, 0.105, s * 0.046]], 0.0045, { sides: 4, seg: 5 }), 0x7a4a22, EM);
    // mittens on the rim
    e.add('satin', blob(0.026, () => 1, 8, 6), 0xd3222f, EM.clone().multiply(at(0.07, 0.006, s * 0.066, 0, 0, 0, [1.1, 0.8, 1])));
  }
  e.add('satin', sph(0.012, 6, 5), 0xf0a890, EM.clone().multiply(at(0.07, 0.068, 0)));
  e.add('satin', tube([[0.063, 0.046, -0.02], [0.067, 0.04, -0.007], [0.067, 0.046, 0.007], [0.063, 0.04, 0.02]], 0.004, { sides: 4, seg: 8 }), 0x5a2a1a, EM);
  // hat with a bell, hard hat stripe because safety matters
  e.add('satin', lathe([0.075, 0.11, 0.078, 0.13, 0.064, 0.15, 0.04, 0.2, 0.018, 0.25, 0.001, 0.275], 12), (p) => (p.y < 0.135 ? new THREE.Color(0xd3222f) : new THREE.Color(GREEN)), at(0, 0, 0, 0, 0, 0.12));
  e.add('metal', sph(0.016, 8, 6), 0xffc93c, at(-0.036, 0.275, 0));
  e.add('gloss', blob(0.012, () => 1, 6, 5), 0x7fd8ff, EM.clone().multiply(at(0.03, 0.15, 0.085, 0, 0, 0, [0.7, 1.4, 0.7])));
  const glow = k.glow('glow');
  let duck = 0;
  const E0 = new THREE.Vector3(-0.57 + Math.sin(-TILT) * (LEN - 0.02), -0.22 + Math.cos(TILT) * (LEN - 0.02), 0);
  const AX = new THREE.Vector3(Math.sin(-TILT), Math.cos(TILT), 0);
  e.group.rotation.z = TILT;
  return k.done({
    muzzle: [-0.57 + Math.sin(-TILT) * LEN, -0.22 + Math.cos(TILT) * LEN, 0], muzzleRot: [0, 0, PI / 2 + TILT],
    update(s: PartState) {
      duck += (s.active - duck) * Math.min(1, s.dt * (s.active > duck ? 16 : 3));
      const tr = (0.0025 + 0.004 * s.active) * Math.sin(s.time * 47), d = -0.24 * duck;
      e.group.position.set(E0.x + AX.x * d + tr, E0.y + AX.y * d, E0.z + tr * 0.6);
      e.group.rotation.y = Math.sin(s.time * 1.3) * 0.25;
      glow.value = (1.5 + 5 * s.active) * (0.6 + 0.4 * Math.sin(s.time * 43));
      spark.group.scale.setScalar((0.6 + 0.4 * Math.sin(s.time * 29)) * (0.7 + 1.5 * s.active));
      spark.group.rotation.z = s.time * 11;
    },
  });
}

export function buildBack(ctx: BuildCtx, id: BackId): Part {
  switch (id) {
    case 'scarf': return scarf(ctx);
    case 'rocket': return rocket(ctx);
    case 'tesla': return tesla(ctx);
    case 'fireworks': return fireworks(ctx);
    case 'sack': return sack(ctx);
    case 'elf': return elf(ctx);
  }
}
