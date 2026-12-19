// Base parts. Origin = floor below the body, +X forward. The lower snowball (radius 0.44) has its centre at
// y = 0.42 + lift. The part is attached to the body root, not to the rolling ball.
import * as THREE from 'three';
import type { BaseId, BuildCtx, PartState } from '../contracts.ts';
import { Kit, at, lathe, tube, rbox, box, sph, cyl, cone, torus, can, extrude, blob, noise3, mixCol, sticker, fitText, coil, joinGeo, tinted, rng, PAL, mat, type Part, type V3 } from './kit.ts';

const PI = Math.PI;
const clamp = THREE.MathUtils.clamp;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), ZAX = new THREE.Vector3(0, 0, 1);

// ------------------------------------------------------------------------------------------------ ball
function ball(ctx: BuildCtx): Part {
  const k = new Kit(ctx), r = rng(17);
  const snow = (p: THREE.Vector3, n: THREE.Vector3) => mixCol(0xc9d8f2, 0xf6fbff, clamp(n.y * 0.7 + 0.45 + 0.2 * noise3(p.x * 30, p.y * 30, p.z * 30), 0, 1));
  // crushed snow pushed out from under the ball
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * PI * 2 + r() * 0.3, d = 0.31 + r() * 0.12, s = 0.07 + r() * 0.06;
    k.add('matte', blob(s, (v) => 1 + 0.3 * noise3(v.x * 2.2 + i * 3, v.y * 2.2, v.z * 2.2), 9, 6), snow, at(Math.cos(a) * d, s * 0.22, Math.sin(a) * d, 0, r() * 6, 0, [1.25, 0.5 + r() * 0.25, 1.05]));
  }
  for (let i = 0; i < 16; i++) {
    const a = r() * PI * 2, d = 0.44 + r() * 0.16, s = 0.018 + r() * 0.028;
    const g = new THREE.DodecahedronGeometry(s, 0);
    k.add('matte', g, snow, at(Math.cos(a) * d, s * 0.6, Math.sin(a) * d, r() * 6, r() * 6, r() * 6));
  }
  // gravel, a dead leaf, and the patch nobody talks about
  for (let i = 0; i < 6; i++) { const a = r() * PI * 2, d = 0.4 + r() * 0.2; k.add('matte', new THREE.DodecahedronGeometry(0.012 + r() * 0.01, 0), 0x4a4e58, at(Math.cos(a) * d, 0.008, Math.sin(a) * d, r() * 6, r() * 6, 0)); }
  k.add('satin', extrude([[0, 0], [0.02, 0.02], [0.022, 0.05], [0, 0.085], [-0.022, 0.05], [-0.02, 0.02]], 0.003, 0.001, 1), 0x9a5a22, at(0.36, 0.012, 0.42, -PI / 2 + 0.2, 0, 0.9));
  k.add('matte', cyl(0.075, 0.085, 0.012, 12), 0xf0df6a, at(-0.5, 0.004, 0.3, 0, 0, 0, [1.3, 1, 0.9]));
  return k.done({ lift: 0 });
}

// ------------------------------------------------------------------------------------------------ wheels
function wheels(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const LIFT = 0.14, WR = 0.3, WZ = 0.57, AY = 0.3, PAINT = 0xd3222f;
  const ws = [1, -1].map((s) => {
    const w = k.sub();
    w.group.position.set(0, AY, s * WZ);
    const m = at(0, 0, 0, s * PI / 2, 0, 0);
    w.add('matte', lathe([0.17, -0.1, 0.25, -0.112, 0.288, -0.098, 0.298, -0.06, 0.298, 0.06, 0.288, 0.098, 0.25, 0.112, 0.17, 0.1], 26), (p) => mixCol(0x1b1c22, 0x2c2e36, clamp(0.5 + 0.5 * noise3(p.x * 30, p.y * 30, p.z * 30), 0, 1)), m);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2;
      for (const h of [1, -1]) w.add('matte', rbox(0.05, 0.11, 0.06, 0.012, 1), 0x15161b, m.clone().multiply(at(Math.cos(a) * 0.303, h * 0.055, Math.sin(a) * 0.303, 0, -a, 0)).multiply(at(0, 0, 0, h * 0.5, 0, 0)));
    }
    // chrome rim, bolts, and a hub spike for the neighbours' shins
    w.add('metal', lathe([0.172, 0.1, 0.176, 0.118, 0.15, 0.085, 0.07, 0.06, 0.05, 0.09, 0.001, 0.095], 20), (q) => (Math.floor((Math.atan2(q.z, q.x) / (PI * 2) + 0.5) * 10) % 2 && Math.hypot(q.x, q.z) > 0.08 && Math.hypot(q.x, q.z) < 0.15 ? new THREE.Color(0x3d4450) : new THREE.Color(0xe8eef5)), m);
    w.add('metal', cone(0.045, 0.17, 10, true), 0xf4f8fc, m.clone().multiply(at(0, 0.085, 0)));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; w.add('metal', cyl(0.014, 0.014, 0.02, 6), 0x8a919d, m.clone().multiply(at(Math.cos(a) * 0.105, 0.078, Math.sin(a) * 0.105))); }
    w.add('matte', rbox(0.05, 0.004, 0.11, 0.002, 1), 0xffe100, m.clone().multiply(at(0.215, 0.106, 0, 0, 0, 0.1)));
    return w.group;
  });
  // axle and a cradle for the ball
  k.add('chrome', cyl(0.034, 0.034, WZ * 2, 10), 0x3d4450, at(0, AY, 0, PI / 2, 0, 0));
  k.add('gloss', lathe([0.05, 0.085, 0.26, 0.1, 0.38, 0.19, 0.415, 0.29, 0.395, 0.295, 0.34, 0.21, 0.24, 0.14, 0.05, 0.125], 24), (p) => {
    const a = Math.atan2(p.z, p.x), flame = p.y - 0.12 - 0.07 * Math.abs(Math.sin(a * 5)) - 0.03 * Math.sin(a * 13);
    return flame < 0 ? mixCol(0xffc93c, 0xff7a1a, clamp(-flame * 14, 0, 1)) : new THREE.Color(PAINT);
  });
  // bull bar with fog lights
  k.add('chrome', tube([[0.3, 0.17, -0.37], [0.47, 0.2, -0.25], [0.53, 0.22, 0], [0.47, 0.2, 0.25], [0.3, 0.17, 0.37]], 0.024, { sides: 7, seg: 20 }), 0xd0d8e2);
  k.add('chrome', tube([[0.34, 0.32, -0.3], [0.48, 0.36, -0.16], [0.5, 0.37, 0], [0.48, 0.36, 0.16], [0.34, 0.32, 0.3]], 0.018, { sides: 6, seg: 16 }), 0xd0d8e2);
  for (const z of [-0.14, 0.14]) {
    k.add('chrome', cyl(0.016, 0.016, 0.15, 6), 0xd0d8e2, at(0.49, 0.29, z));
    k.add('matte', can(0.05, 0.04, 0.008, 12), 0x262a33, at(0.5, 0.43, z, 0, 0, -PI / 2).multiply(at(0, -0.02, 0)));
    k.add('glow', cyl(0.042, 0.042, 0.004, 12), 0xfff0a0, at(0.522, 0.43, z, 0, 0, -PI / 2));
  }
  // twin exhausts
  for (const s of [1, -1]) {
    k.add('chrome', tube([[-0.28, 0.17, s * 0.28], [-0.48, 0.2, s * 0.33], [-0.56, 0.4, s * 0.35], [-0.6, 0.72, s * 0.35], [-0.63, 0.9, s * 0.35]], (t) => 0.03 + 0.012 * Math.max(0, t - 0.75) * 4, { sides: 8, seg: 20 }), (p) => mixCol(0xd0d8e2, 0x6a7cc0, clamp((p.y - 0.6) * 3, 0, 0.7)));
    k.add('matte', cyl(0.034, 0.034, 0.004, 8), 0x050506, at(-0.6315, 0.9, s * 0.35, 0, 0, 0.16));
  }
  // mud flap and plate
  k.add('matte', rbox(0.014, 0.19, 0.36, 0.005, 1), 0x15161b, at(-0.43, 0.15, 0, 0, 0, -0.15));
  const a = k.atlas(512);
  const drive = sticker(a, 400, 170, ["HOW'S MY DRIVING?", 'CALL 0800-SNOWMAN'], { bg: '#fff', fg: '#111', border: '#e3000f', style: 'italic 900' });
  const plate = sticker(a, 300, 100, ['L8 4 XMAS'], { bg: '#ffe100', fg: '#111', border: '#111', style: '900' });
  k.add('decal', a.quad(drive, 0.26, 0.11), 0xffffff, at(-0.439, 0.16, 0, 0, -PI / 2, 0).multiply(at(0, 0, 0, 0, 0, 0)));
  k.add('gloss', rbox(0.012, 0.075, 0.21, 0.004, 1), 0xffe100, at(-0.415, 0.3, 0, 0, 0, 0.2));
  k.add('decal', a.quad(plate, 0.2, 0.066), 0xffffff, at(-0.4225, 0.3, 0, 0, -PI / 2, 0).multiply(at(0, 0, 0, -0.2, 0, 0)));
  const lamp = k.glow('glow');
  return k.done({
    lift: LIFT,
    update(s: PartState) {
      const d = (s.speed / WR) * s.dt;
      ws[0].rotation.z -= d; ws[1].rotation.z -= d;
      const sh = s.airborne ? 0 : Math.sin(s.time * 38) * 0.0015 * Math.min(Math.abs(s.speed), 4);
      ws[0].position.y = AY + sh; ws[1].position.y = AY - sh;
      lamp.value = 2.2 + 2.5 * s.active;
    },
  });
}

// ------------------------------------------------------------------------------------------------ tracks
function tracks(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const LIFT = 0.2, LR = 0.135, HX = 0.31, TZ = 0.47, HULL = 0x4d5a66, DARK = 0x262a33;
  // tread plates with grousers and snow chain links, both sides in one instanced mesh
  const N = 34, S = HX * 2, A = PI * LR, L = 2 * S + 2 * A;
  const plateGeo = k.own(joinGeo([
    tinted(box(0.022, 0.052, 0.2), 0x23262d),
    tinted(box(0.02, 0.014, 0.2).translate(0.018, 0, 0), 0x3a3f4a),
    tinted(box(0.012, 0.012, 0.11).applyMatrix4(at(0.03, 0, 0.045, 0.45, 0, 0)), 0xd5dde6),
    tinted(box(0.012, 0.012, 0.11).applyMatrix4(at(0.03, 0, -0.045, -0.45, 0, 0)), 0xd5dde6),
  ]));
  const plates = new THREE.InstancedMesh(plateGeo, k.mat('metal'), N * 2);
  plates.frustumCulled = false; plates.castShadow = true; k.own(plates);
  k.group.add(plates);
  // road wheels, also instanced
  const wheelGeo = k.own(joinGeo([
    tinted(can(0.112, 0.16, 0.012, 14).applyMatrix4(at(0, 0, -0.08, PI / 2, 0, 0)), 0x3a3f4a),
    tinted(can(0.05, 0.176, 0.008, 8).applyMatrix4(at(0, 0, -0.088, PI / 2, 0, 0)), 0xb9c4d2),
    ...[0, 1, 2, 3, 4].map((i) => tinted(new THREE.CylinderGeometry(0.022, 0.022, 0.166, 6).applyMatrix4(at(Math.cos(i * 1.2566) * 0.075, Math.sin(i * 1.2566) * 0.075, 0, PI / 2, 0, 0)), 0x15161b)),
  ]));
  const WP: [number, number, number][] = [[-HX, 0.135, 1], [HX, 0.135, 1], [-0.105, 0.085, 0.62], [0.105, 0.085, 0.62]];
  const wheelsI = new THREE.InstancedMesh(wheelGeo, k.mat('metal'), 8);
  wheelsI.frustumCulled = false; wheelsI.castShadow = true; k.own(wheelsI);
  k.group.add(wheelsI);
  const lay = (offset: number) => {
    for (let side = 0; side < 2; side++) {
      const z = side ? -TZ : TZ;
      for (let i = 0; i < N; i++) {
        let s = (offset + (i / N) * L) % L; if (s < 0) s += L;
        let x: number, y: number, ang: number;
        if (s < S) { x = -HX + s; y = 2 * LR; ang = PI / 2; }
        else if (s < S + A) { ang = PI / 2 - (s - S) / LR; x = HX + LR * Math.cos(ang); y = LR + LR * Math.sin(ang); }
        else if (s < 2 * S + A) { x = HX - (s - S - A); y = 0; ang = -PI / 2; }
        else { ang = -PI / 2 - (s - 2 * S - A) / LR; x = -HX + LR * Math.cos(ang); y = LR + LR * Math.sin(ang); }
        M4.makeRotationZ(ang); M4.setPosition(x, y + 0.012, z); plates.setMatrixAt(side * N + i, M4);
      }
      for (let i = 0; i < 4; i++) {
        const w = WP[i];
        Q.setFromAxisAngle(ZAX, -offset / (0.115 * w[2]));
        M4.compose(V.set(w[0], w[1] * (i < 2 ? 1 : 1) + 0.012, z), Q, SC.set(w[2], w[2], 1));
        wheelsI.setMatrixAt(side * 4 + i, M4);
      }
    }
    plates.instanceMatrix.needsUpdate = true; wheelsI.instanceMatrix.needsUpdate = true;
  };
  lay(0);
  // hull, turret ring, fenders, side skirts
  k.add('iron', rbox(0.8, 0.17, 0.74, 0.03), (p) => mixCol(HULL, 0x38424c, clamp(0.5 + 0.5 * noise3(p.x * 14, p.y * 14, p.z * 14), 0, 1)), at(0, 0.2, 0));
  k.add('iron', lathe([0.26, 0.27, 0.34, 0.275, 0.36, 0.3, 0.36, 0.345, 0.33, 0.35, 0.3, 0.31, 0.26, 0.3], 22), DARK);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; k.add('metal', sph(0.012, 6, 4), 0xb9c4d2, at(Math.cos(a) * 0.345, 0.348, Math.sin(a) * 0.345)); }
  for (const s of [1, -1]) {
    k.add('iron', rbox(0.84, 0.02, 0.24, 0.008, 1), HULL, at(-0.01, 0.31, s * TZ));
    k.add('iron', rbox(0.16, 0.02, 0.24, 0.008, 1), HULL, at(0.47, 0.262, s * TZ, 0, 0, -0.7));
    k.add('iron', rbox(0.62, 0.105, 0.016, 0.006, 1), (p) => (p.y < -0.03 ? new THREE.Color(DARK) : new THREE.Color(HULL)), at(-0.02, 0.255, s * (TZ + 0.112)));
    for (const x of [-0.29, -0.1, 0.09, 0.25]) k.add('metal', sph(0.01, 6, 4), 0xb9c4d2, at(x, 0.285, s * (TZ + 0.121)));
  }
  // front plate with hazard stripes, headlight, tow hook, antenna with pennant
  k.add('iron', rbox(0.03, 0.14, 0.6, 0.008, 1), DARK, at(0.41, 0.2, 0, 0, 0, -0.25));
  k.add('iron', can(0.05, 0.05, 0.008, 12), DARK, at(0.4, 0.33, 0.2, 0, 0, -PI / 2));
  k.add('glow', cyl(0.042, 0.042, 0.004, 12), 0xfff0a0, at(0.452, 0.33, 0.2, 0, 0, -PI / 2));
  k.add('metal', torus(0.04, 0.012, 5, 12, PI * 1.5), 0x8a919d, at(-0.44, 0.17, 0, PI / 2, 0, 0));
  k.add('metal', cyl(0.004, 0.006, 0.62, 5, true), 0x8a919d, at(-0.4, 0.3, -0.3, 0, 0, 0.18));
  k.add('satin', extrude([[0, 0], [0.13, -0.035], [0, -0.07]], 0.004, 0, 1), ctx.accent.getHex(), at(-0.512, 0.91, -0.3, 0, PI, 0.18));
  const a = k.atlas(512);
  const chains = sticker(a, 420, 80, ['SNOW CHAINS MANDATORY'], { bg: '#ffe100', fg: '#111', border: '#111', style: '900' });
  const hazard = a.add(300, 60, (g, w, h) => { g.fillStyle = '#ffe100'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let x = -h; x < w; x += 44) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 22, h); g.lineTo(x + 22 + h, 0); g.lineTo(x + h, 0); g.fill(); } });
  k.add('decal', a.quad(chains, 0.34, 0.065), 0xffffff, at(-0.03, 0.262, TZ + 0.121));
  k.add('decal', a.quad(chains, 0.34, 0.065), 0xffffff, at(-0.03, 0.262, -(TZ + 0.121), 0, PI, 0));
  k.add('decal', a.quad(hazard, 0.56, 0.06), 0xffffff, at(0.4262, 0.22, 0, 0, PI / 2, 0).multiply(at(0, 0, 0, 0.25, 0, 0)));
  const lamp = k.glow('glow');
  let offset = 0;
  return k.done({
    lift: LIFT,
    update(s: PartState) {
      offset = (offset + s.speed * s.dt) % (L * 40);
      lay(offset);
      lamp.value = 2.4 + 0.3 * Math.sin(s.time * 50) * Math.min(1, Math.abs(s.speed));
    },
  });
}

// ------------------------------------------------------------------------------------------------ spring
function spring(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const LIFT = 0.42, FOOT = 0.03, TOP = 0.34;
  // foot plate
  const foot = k.sub();
  foot.add('iron', lathe([0.001, 0, 0.22, 0, 0.235, 0.012, 0.22, 0.03, 0.001, 0.03], 20), 0x3d4450);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + 0.6; foot.add('matte', cyl(0.035, 0.04, 0.012, 8), 0x15161b, at(Math.cos(a) * 0.18, -0.002, Math.sin(a) * 0.18)); foot.add('metal', cyl(0.016, 0.016, 0.012, 6), 0xb9c4d2, at(Math.cos(a) * 0.15, 0.033, Math.sin(a) * 0.15)); }
  // the coil
  const sp = coil(4.5, 0.175, 0.024, 7, 16);
  k.own(sp.geo);
  const mesh = new THREE.Mesh(sp.geo, k.setMat('spring', mat(ctx, { color: 0xb9c4d2, metal: 1, rough: 0.28 })));
  mesh.castShadow = true; mesh.frustumCulled = false;
  k.group.add(mesh);
  // top pad: a piece of the mattress it came from
  const pad = k.sub();
  pad.add('iron', lathe([0.001, 0, 0.2, 0, 0.21, 0.012, 0.001, 0.014], 18), 0x3d4450, at(0, TOP - 0.012, 0));
  pad.add('matte', rbox(0.5, 0.1, 0.5, 0.035, 3), (p) => mixCol(0xf2ede0, 0xd9d0bc, clamp(0.5 + 0.5 * noise3(p.x * 20, p.y * 20, p.z * 20), 0, 1)), at(0, TOP + 0.05, 0));
  for (let i = 0; i < 6; i++) pad.add('matte', rbox(0.028, 0.104, 0.504, 0.012, 1), 0x4f77c4, at(-0.2 + i * 0.08, TOP + 0.05, 0));
  for (const [x, z] of [[0.253, 0.12], [0.253, -0.12], [-0.253, 0.0], [0.1, 0.253], [-0.12, 0.253], [0.0, -0.253]] as const) pad.add('matte', sph(0.018, 6, 4), 0x2c4f9a, at(x, TOP + 0.05, z, 0, 0, 0, Math.abs(x) > 0.2 ? [0.4, 1, 1] : [1, 1, 0.4]));
  // torn foam and a loose spring
  pad.add('matte', blob(0.06, (d) => 1 + 0.35 * noise3(d.x * 3, d.y * 3, d.z * 3), 8, 6), 0xf0d98a, at(-0.24, TOP + 0.045, -0.2, 0, 0, 0, [1, 0.7, 1]));
  const loose: V3[] = [];
  for (let i = 0; i <= 30; i++) { const t = i / 30, an = t * PI * 2 * 3; loose.push([-0.27 - t * 0.09 + Math.cos(an) * 0.02, TOP + 0.05 + t * 0.03 + Math.sin(an) * 0.02, -0.14 + t * 0.02]); }
  pad.add('metal', tube(loose, 0.005, { seg: 60, sides: 4 }), 0xb9c4d2);
  const a = k.atlas(512);
  const law = a.add(420, 230, (g, w, h) => {
    g.fillStyle = '#fbfbf4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
    fitText(g, ['DO NOT REMOVE'], 16, 12, w - 32, 78, '#111', '900');
    fitText(g, ['UNDER PENALTY OF LAW'], 16, 88, w - 32, 50, '#111', '900');
    fitText(g, ['this mattress has seen things', '100% second-hand springs'], 30, 146, w - 60, 66, '#444', 'italic bold');
  });
  pad.add('decal', a.quad(law, 0.2, 0.11, true), 0xffffff, at(0.14, TOP - 0.035, 0.262, 0.2, 0.08, -0.06));
  let c = 0, v = 0, f = 0, was = false;
  const set = () => {
    const padDip = clamp(c, -0.01, 0.03);
    pad.group.position.y = -padDip;
    foot.group.position.y = f;
    mesh.position.y = FOOT + f - 0.004;
    sp.set(TOP - padDip - FOOT - f + 0.004, 1 + clamp(c, -0.3, 0.6) * 0.9, clamp(c * 2.2, -0.2, 0.5));
  };
  set();
  return k.done({
    lift: LIFT,
    update(s: PartState) {
      const dt = Math.min(s.dt, 0.033);
      if (was && !s.airborne) v += 3.4;
      if (!was && s.airborne) v -= 1.6;
      was = s.airborne;
      // damped spring, plus a small idle breath
      v += (-260 * c - 7.5 * v) * dt; c += v * dt;
      f += ((s.airborne ? 0.09 + 0.02 * Math.sin(s.time * 13) : 0) - f) * Math.min(1, dt * 12);
      c += Math.sin(s.time * 2.2) * 0.0004 + Math.abs(s.speed) * Math.sin(s.time * 15) * 0.0006;
      set();
    },
  });
}

// ------------------------------------------------------------------------------------------------ chair
function chair(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const LIFT = 0.3, FAB = 0x3a4a78, PLASTIC = 0x1b1c22;
  // five-star base with castors
  k.add('satin', lathe([0.001, 0.07, 0.07, 0.07, 0.075, 0.1, 0.045, 0.125, 0.001, 0.125], 12), PLASTIC);
  const CP: [number, number][] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.31, c = Math.cos(a), s = Math.sin(a);
    k.add('satin', rbox(0.32, 0.035, 0.06, 0.012, 1), PLASTIC, at(c * 0.2, 0.09, s * 0.2, 0, -a, -0.08));
    k.add('satin', cyl(0.012, 0.012, 0.05, 6), 0x8a919d, at(c * 0.35, 0.075, s * 0.35));
    k.add('satin', rbox(0.06, 0.03, 0.05, 0.01, 1), PLASTIC, at(c * 0.35, 0.06, s * 0.35));
    CP.push([c * 0.35, s * 0.35]);
  }
  const castor = k.own(joinGeo([
    tinted(can(0.04, 0.02, 0.006, 12).applyMatrix4(at(0, 0, 0.012, PI / 2, 0, 0)), 0x15161b),
    tinted(can(0.04, 0.02, 0.006, 12).applyMatrix4(at(0, 0, -0.032, PI / 2, 0, 0)), 0x15161b),
    tinted(box(0.012, 0.03, 0.066).translate(0.022, 0, 0), 0x8a919d),
  ]));
  const castors = new THREE.InstancedMesh(castor, k.mat('satin'), 5);
  castors.frustumCulled = false; castors.castShadow = true; k.own(castors);
  k.group.add(castors);
  // gas lift, stuck at the lowest setting
  const col: number[] = [];
  for (let i = 0; i <= 8; i++) col.push(0.036 + (i % 2) * 0.008, 0.12 + i * 0.012);
  k.add('matte', lathe(col, 10), PLASTIC);
  k.add('chrome', cyl(0.024, 0.024, 0.06, 8), 0xd0d8e2, at(0, 0.235, 0));
  // seat, backrest and armrests swivel together
  const seat = k.sub();
  seat.add('satin', rbox(0.3, 0.05, 0.3, 0.015, 1), PLASTIC, at(0, 0.235, 0));
  seat.add('matte', rbox(0.64, 0.085, 0.62, 0.04, 3), (p) => mixCol(FAB, 0x2a3760, clamp(0.5 + 0.5 * noise3(p.x * 60, p.y * 60, p.z * 60), 0, 1)), at(0.01, 0.285, 0));
  seat.add('satin', tube([[0.1, 0.24, 0.1], [0.2, 0.23, 0.3], [0.24, 0.225, 0.4]], 0.01, { sides: 5, seg: 8 }), 0x8a919d);
  seat.add('gloss', sph(0.02, 8, 6), PAL.red, at(0.245, 0.225, 0.41));
  // backrest on a bent support: short, so back parts stay free
  seat.add('satin', tube([[-0.1, 0.235, 0], [-0.36, 0.25, 0], [-0.43, 0.42, 0], [-0.46, 0.62, 0]], 0.028, { sides: 6, seg: 14, shape: [1.6, 0.7], ref: [0, 0, 1] }), PLASTIC);
  const BK = at(-0.455, 0.7, 0, 0, 0, 0.16);
  seat.add('matte', rbox(0.075, 0.42, 0.56, 0.035, 3), (p) => (Math.abs(p.z) > 0.24 || Math.abs(p.y) > 0.17 ? new THREE.Color(PLASTIC) : mixCol(FAB, 0x53669c, 0.5 + 0.5 * Math.sin(p.y * 260) * Math.sin(p.z * 260))), BK);
  seat.add('matte', rbox(0.06, 0.1, 0.4, 0.03, 2), 0x2a3760, BK.clone().multiply(at(0.035, -0.11, 0)));
  for (const s of [1, -1]) {
    seat.add('satin', tube([[0.02, 0.26, s * 0.3], [0.02, 0.3, s * 0.42], [0.0, 0.5, s * 0.44]], 0.02, { sides: 6, seg: 10 }), PLASTIC);
    seat.add('satin', rbox(0.3, 0.035, 0.08, 0.015, 2), 0x2c2e36, at(-0.02, 0.515, s * 0.44));
  }
  // stickers: asset tag, sticky note, coffee ring
  const a = k.atlas(512);
  const prop = sticker(a, 420, 90, ['PROPERTY OF ACCOUNTING'], { bg: '#f4f4f0', fg: '#111', border: '#111', style: '900' });
  const note = a.add(170, 170, (g, w, h) => { g.fillStyle = '#ffe85a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8cc30'; g.fillRect(0, 0, w, 22); fitText(g, ['ERGONOMIC*', '', '*citation', 'needed'], 10, 28, w - 20, h - 38, '#1a2a6a', 'italic bold'); });
  const kick = a.add(170, 170, (g, w, h) => { g.fillStyle = '#ffe85a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8cc30'; g.fillRect(0, 0, w, 22); fitText(g, ['BACK IN', '5 MIN', '(2019)'], 12, 28, w - 24, h - 38, '#b0121e', 'italic bold'); });
  seat.add('decal', a.quad(prop, 0.3, 0.064), 0xffffff, at(0.02, 0.283, 0.3115, 0, 0, 0.02));
  seat.add('decal', a.quad(note, 0.1, 0.1), 0xffffff, at(-0.02, 0.515, 0.4815, 0, 0, -0.1).multiply(at(0.08, -0.03, 0)));
  seat.add('decal', a.quad(kick, 0.15, 0.15), 0xffffff, BK.clone().multiply(at(-0.0385, 0.04, 0.08, 0, -PI / 2, 0)).multiply(at(0, 0, 0, 0, 0, 0.12)));
  let roll = 0, sw = 0;
  const layCastors = (yaw: number) => {
    for (let i = 0; i < 5; i++) {
      M4.makeRotationY(yaw * (i % 2 ? 1 : -0.6)); M4.multiply(MR.makeRotationZ(-roll / 0.04)); M4.setPosition(CP[i][0], 0.04, CP[i][1]);
      castors.setMatrixAt(i, M4);
    }
    castors.instanceMatrix.needsUpdate = true;
  };
  layCastors(0);
  return k.done({
    lift: LIFT,
    update(s: PartState) {
      roll += s.speed * s.dt;
      sw += (clamp(-s.speed * 0.12, -0.5, 0.5) - sw) * Math.min(1, s.dt * 5);
      layCastors(sw + Math.sin(s.time * 1.1) * 0.15);
      seat.group.rotation.y = Math.sin(s.time * 0.9) * 0.05 + sw * 0.25 + s.active * Math.sin(s.time * 30) * 0.05;
      seat.group.rotation.z = -sw * 0.06;
    },
  });
}
const MR = new THREE.Matrix4();

// ------------------------------------------------------------------------------------------------ robovac
function robovac(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  const LIFT = 0.085, R = 0.42, WHITE = 0xe9ecf0, DARK = 0x23262d;
  // disc with dark bumper at the front, lid, lidar puck
  k.add('gloss', lathe([0.001, 0.012, R - 0.03, 0.012, R, 0.028, R, 0.066, R - 0.02, 0.086, 0.001, 0.09], 36), (p) => {
    if (p.y < 0.03) return new THREE.Color(DARK);
    if (p.x > 0.05 && Math.hypot(p.x, p.z) > R - 0.045) return new THREE.Color(DARK);
    return mixCol(WHITE, 0xcfd5de, clamp(0.5 + 0.5 * noise3(p.x * 9, 2, p.z * 9), 0, 1));
  });
  k.add('gloss', lathe([0.2, 0.089, 0.255, 0.092, 0.26, 0.097, 0.001, 0.099], 28), 0xd5dae2);
  k.add('gloss', can(0.07, 0.035, 0.008, 16), DARK, at(0.3, 0.088, 0));
  k.add('glowL', torus(0.05, 0.007, 5, 20), 0x30ffb0, at(0.3, 0.125, 0, PI / 2, 0, 0));
  k.add('glowL', torus(0.262, 0.005, 4, 40), 0x30ffb0, at(0, 0.094, 0, PI / 2, 0, 0));
  // drive wheels and a caster peek out below
  for (const z of [-0.3, 0.3]) k.add('matte', can(0.04, 0.05, 0.008, 12), 0x15161b, at(-0.02, 0.04, z - 0.025, PI / 2, 0, 0));
  // googly eyes on the bumper
  for (const z of [-0.085, 0.085]) {
    k.add('gloss', sph(0.05, 12, 8), 0xffffff, at(0.365, 0.105, z, 0, 0, 0, [0.55, 1, 1]));
    k.add('gloss', sph(0.024, 8, 6), 0x08080a, at(0.392, 0.092 + (z > 0 ? 0.012 : -0.004), z + (z > 0 ? -0.012 : 0.01), 0, 0, 0, [0.5, 1, 1]));
  }
  // the knife, taped on
  k.add('metal', extrude([[0, -0.03], [0.24, -0.03], [0.33, 0.0], [0.24, 0.014], [0, 0.014]], 0.005, 0.0015, 1), (p) => mixCol(0xd0d8e2, 0xf4f8fc, clamp(-p.y * 30, 0, 1)), at(0.36, 0.06, 0.21, 0, 0.12, 0));
  k.add('satin', rbox(0.15, 0.04, 0.03, 0.012, 2), 0x15161b, at(0.3, 0.06, 0.218, 0, 0.12, 0));
  for (const x of [0.25, 0.3, 0.35]) k.add('metal', sph(0.006, 5, 4), 0xd0d8e2, at(x, 0.066, 0.236));
  for (const x of [0.27, 0.33]) k.add('satin', rbox(0.035, 0.012, 0.12, 0.004, 1), 0x9aa3ad, at(x, 0.09, 0.2, 0, 0.5, 0));
  k.add('satin', rbox(0.035, 0.07, 0.012, 0.004, 1), 0x9aa3ad, at(0.3, 0.056, 0.244, 0, 0.12, 0));
  // antenna with a pennant, leaning back
  k.add('metal', cyl(0.004, 0.007, 0.62, 5, true), 0x8a919d, at(-0.4, 0.08, -0.05, 0, 0, 0.42));
  k.add('satin', extrude([[0, 0], [0.16, -0.045], [0, -0.09]], 0.004, 0, 1), ctx.accent.getHex(), at(-0.652, 0.645, -0.05, 0, PI, 0.42));
  k.add('gloss', sph(0.014, 6, 5), PAL.red, at(-0.655, 0.648, -0.05));
  // collected snow
  for (const [x, z, s] of [[-0.25, 0.2, 0.06], [-0.3, -0.12, 0.05], [-0.14, -0.28, 0.045], [0.38, -0.2, 0.035]] as const) k.add('matte', blob(s, (d) => 1 + 0.3 * noise3(d.x * 2.5 + x * 9, d.y * 2.5, d.z * 2.5), 8, 6), 0xeef6ff, at(x, 0.095, z, 0, 0, 0, [1.2, 0.5, 1]));
  // side brushes
  const brushes = [1, -1].map((s) => {
    const b = k.sub();
    b.group.position.set(0.3, 0.012, s * 0.3);
    b.add('satin', cyl(0.03, 0.03, 0.012, 8), 0xffc93c);
    for (let i = 0; i < 3; i++) { const an = (i / 3) * PI * 2; for (const o of [-0.12, 0, 0.12]) b.add('satin', tube([[Math.cos(an) * 0.02, 0, Math.sin(an) * 0.02], [Math.cos(an + o) * 0.1, -0.004, Math.sin(an + o) * 0.1], [Math.cos(an + o * 1.6) * 0.17, -0.01, Math.sin(an + o * 1.6) * 0.17]], 0.0045, { sides: 4, seg: 4 }), 0xffc93c); }
    return b.group;
  });
  const a = k.atlas(512);
  const hello = a.add(360, 190, (g, w, h) => {
    g.fillStyle = '#e3000f'; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 18); g.fill(); g.fillStyle = '#fff'; g.fillRect(12, 78, w - 24, h - 96);
    fitText(g, ['HELLO'], 20, 4, w - 40, 50, '#fff', '900'); fitText(g, ['my name is'], 60, 50, w - 120, 26, '#fff', 'bold');
    fitText(g, ['KEVIN'], 30, 82, w - 60, h - 104, '#1a2a6a', 'italic 900');
  });
  const stab = sticker(a, 300, 80, ['STAB MODE: ON'], { bg: '#111', fg: '#30ffb0', style: '900' });
  k.add('decal', a.wrap(hello, R + 0.002, 0.12, 0.062, 6), 0xffffff, at(0, 0.048, 0, 0, -0.35, 0));
  k.add('decal', a.wrap(stab, R + 0.002, 0.14, 0.036, 6), 0xffffff, at(0, 0.047, 0, 0, 0.35, 0));
  const led = k.glow('glowL');
  let ang = 0;
  return k.done({
    lift: LIFT,
    update(s: PartState) {
      ang += s.dt * (5 + Math.abs(s.speed) * 9 + 20 * s.active);
      brushes[0].rotation.y = ang; brushes[1].rotation.y = -ang;
      led.value = 1.6 + 1.2 * Math.sin(s.time * 3) + 3 * s.active;
    },
  });
}

void [cone, fitText];

export function buildBase(ctx: BuildCtx, id: BaseId): Part {
  switch (id) {
    case 'ball': return ball(ctx);
    case 'wheels': return wheels(ctx);
    case 'tracks': return tracks(ctx);
    case 'spring': return spring(ctx);
    case 'chair': return chair(ctx);
    case 'robovac': return robovac(ctx);
  }
}
