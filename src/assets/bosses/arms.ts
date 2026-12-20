// The twelve boss weapons. Grip at the origin, length along +Y, striking edge +X, label side +Z (camera).
import * as THREE from 'three';
import type { BossId, BuildCtx, PartModel } from '../contracts.ts';
import { Kit, at, blob, can, cone, cyl, extrude, hash3, lathe, mixCol, noise3, ramp, rbox, smooth, sph, sticker, torus, tube, warp, xf, type Part, type V3 } from '../parts/kit.ts';

const PI = Math.PI, TAU = PI * 2, STEEL = 0xb9c2cf, GOLD = 0xffc24a;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** grip wrapped in tape */
const tape = (k: Kit, r: number, y0: number, y1: number, col: number, dark: number) => k.add('matte', warp(cyl(r, r * 1.06, y1 - y0, 14, true).translate(0, y0, 0), () => {}), (p) => mixCol(col, dark, 0.5 + 0.5 * Math.sin((p.y * 130) + Math.atan2(p.z, p.x))));
/** a flame that licks along +Y (add to a glow bucket) */
const flame = (h: number, r: number, seed = 0): THREE.BufferGeometry => warp(new THREE.ConeGeometry(r, h, 9, 7).translate(0, h * 0.42, 0), (p) => { const t = clamp(p.y / h); p.x += Math.sin(t * 4 + seed) * r * 0.75 * t; p.z += Math.cos(t * 3.4 + seed * 2) * r * 0.5 * t; const w = 1 + 0.35 * Math.sin(Math.min(1, t * 1.6) * PI); p.x *= w; p.z *= w; });
const hot = (h: number) => (p: THREE.Vector3) => mixCol(0xffd545, 0xff3208, clamp(p.y / h));

// ---------------------------------------------------------------------------------------------------------- Steve
function mouse(ctx: BuildCtx): Part {
  const k = new Kit(ctx); tape(k, 0.03, -0.1, 0.17, 0x23262f, 0x0d0e13);
  k.add('gloss', torus(0.034, 0.01, 8, 20), 0xe3122b, at(0, 0.17, 0, PI / 2)).add('gloss', can(0.036, 0.03), 0xe3122b, at(0, -0.12));
  k.add('matte', tube([[0, 0.17, 0], [0.03, 0.24, 0.02], [-0.03, 0.31, -0.02], [0.025, 0.38, 0.02], [0, 0.44, 0]], 0.0125, { seg: 34, sides: 7 }), (p) => (Math.sin(p.y * 260) > 0 ? new THREE.Color(0x9dff4a) : new THREE.Color(0x15171f)));
  const m = k.sub(); m.group.position.set(0, 0.43, 0);
  const shell = (s: number) => warp(new THREE.SphereGeometry(1, 30, 20), (p) => { const up = p.y, box = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e; p.x = box(p.x, 0.72) * (0.118 - 0.02 * Math.cos(up * 2.2)) * s; p.y = box(p.y, 0.8) * 0.2 + 0.17; p.z = p.z > 0 ? box(p.z, 0.8) * 0.1 * s * (1 - 0.3 * Math.max(0, up)) : box(p.z, 0.6) * 0.035; });
  m.add('satin', shell(1), (p) => new THREE.Color(p.y < 0.19 ? 0x1c1f2a : 0x343a4c));
  for (const l of [[[0, 0.372, 0.01], [0, 0.35, 0.047], [0, 0.29, 0.072], [0, 0.2, 0.094]], [[-0.1, 0.19, 0.03], [-0.07, 0.196, 0.076], [0, 0.2, 0.094], [0.07, 0.196, 0.076], [0.1, 0.19, 0.03]]] as V3[][]) m.add('matte', tube(l, 0.0045, { seg: 20, sides: 5 }), 0x030406);
  m.add('gloss', torus(0.03, 0.014, 8, 18), 0x11131a, at(0, 0.285, 0.07, 0.2, PI / 2)); // wheel
  m.add('glow', torus(0.031, 0.006, 6, 18), 0x9dff4a, at(0, 0.285, 0.074, 0.2, PI / 2));
  m.add('glow', tube(Array.from({ length: 24 }, (_, i): V3 => { const a = (i / 24) * TAU, b = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e; return [b(Math.cos(a), 0.72) * 0.117, b(Math.sin(a), 0.8) * 0.203 + 0.17, 0]; }), 0.0065, { seg: 60, sides: 6, closed: true }), 0x9dff4a);
  m.add('glow', extrude([[0, 0.034], [-0.03, -0.006], [-0.004, -0.004], [-0.012, -0.038], [0.028, 0.006], [0.004, 0.004]], 0.008), 0xff3048, at(0, 0.1, 0.096, -0.2, 0, 0, 1.15));
  for (const s of [1, -1]) m.add('gloss', rbox(0.014, 0.045, 0.022, 0.006), 0xe3122b, at(s * 0.113, 0.2, 0.03, 0, 0, s * -0.12)).add('gloss', rbox(0.014, 0.045, 0.022, 0.006), 0xe3122b, at(s * 0.116, 0.145, 0.03));
  const g = m.glow(); g.value = 1.9; let a = 0, v = 0;
  return k.done({ tip: [0, 0.8, 0], hilt: [0, 0.42, 0], update(s) { v += (-a * 60 - v * 7 + (s.active ? 14 : 0)) * s.dt; a += v * s.dt; m.group.rotation.z = -a * 0.5 + 0.06 * Math.sin(s.time * 2.1); m.group.rotation.y = 0.12 * Math.sin(s.time * 1.3); g.value = s.active ? 3.4 : 1.6 + 0.3 * Math.sin(s.time * 4); } });
}
function keyboard(ctx: BuildCtx): Part {
  const k = new Kit(ctx); tape(k, 0.03, -0.12, 0.13, 0x23262f, 0x0d0e13);
  k.add('satin', rbox(0.235, 0.74, 0.042, 0.016), 0x1b1e28, at(0.02, 0.5, 0)).add('metal', rbox(0.25, 0.05, 0.05, 0.016), 0xe3122b, at(0.02, 0.125, 0)).add('metal', rbox(0.25, 0.024, 0.048, 0.01), 0xe3122b, at(0.02, 0.872, 0));
  const rows = 5, cols = 15, gone = new Set([17, 33, 34, 58, 70]), key = (w: number) => xf(new THREE.CylinderGeometry(0.0128 * Math.SQRT2, 0.0172 * Math.SQRT2, 0.02, 4, 1).rotateY(PI / 4), at(0, 0, 0, PI / 2, 0, 0, [1, w, 1]));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, x = 0.02 + (2 - r) * 0.041, y = 0.175 + c * 0.0465; if (r === 4 && c > 4 && c < 10) continue;
    k.add('glow', new THREE.PlaneGeometry(0.044, 0.05), new THREE.Color().setHSL((c / cols + r * 0.04) % 1, 1, 0.5), at(x, y, 0.0216));
    if (gone.has(i)) { k.add('matte', cyl(0.006, 0.006, 0.014, 6), 0xd8dde6, at(x, y, 0.028, PI / 2)); continue; }
    const red = (r === 2 && c > 1 && c < 5) || (r === 1 && c === 3) || i === 0; k.add('satin', key(1.12), red ? 0xff2a3c : (i * 7) % 11 === 0 ? 0x4a5064 : 0x2f3443, at(x, y, 0.033));
  }
  k.add('satin', key(6.4), 0x3a4052, at(0.02 - 2 * 0.041, 0.5, 0.033));
  const tex = k.atlas(), st = sticker(tex, 300, 90, ['QWERTZ!', 'WARRANTY: VOID'], { bg: '#ffe100', fg: '#111' }); k.add('decal', tex.quad(st, 0.3, 0.09, true), 0xffffff, at(0.02, 0.5, -0.024, 0, 0, PI / 2 + 0.08));
  const loose: V3[][] = [[[0.05, 0.87, 0], [0.1, 0.98, 0.04], [0.02, 1.03, 0.07], [0.08, 1.1, 0.02]], [[0, 0.87, 0], [-0.06, 0.95, 0.02], [-0.08, 1.02, -0.03]]]; for (const l of loose) k.add('matte', tube(l, 0.008, { seg: 18, sides: 6 }), 0x15171f); k.add('metal', rbox(0.022, 0.04, 0.012, 0.003), STEEL, at(0.085, 1.12, 0.02, 0, 0, -0.3));
  const g = k.glow(); return k.done({ tip: [0.04, 0.95, 0], hilt: [0.03, 0.16, 0], update(s) { g.value = s.active ? 3 : 1.15 + 0.35 * Math.sin(s.time * 5); } });
}

// ---------------------------------------------------------------------------------------------------------- Günther
function mug(ctx: BuildCtx): Part {
  const k = new Kit(ctx), X = 0.17, Y = -0.02;
  k.add('gloss', tube([[X - 0.1, 0.24, 0], [0.0, 0.235, 0], [-0.055, 0.15, 0], [-0.045, 0.04, 0], [0.01, -0.005, 0], [X - 0.1, 0.02, 0]], 0.026, { seg: 36, sides: 10 }), 0xe9dfc8);
  k.add('gloss', lathe([0, 0, 0.135, 0, 0.15, 0.02, 0.15, 0.05, 0.14, 0.065, 0.14, 0.3, 0.15, 0.32, 0.15, 0.345, 0.132, 0.345, 0.128, 0.3, 0, 0.3], 34), (p) => new THREE.Color(Math.abs(p.y - 0.06) < 0.014 || Math.abs(p.y - 0.31) < 0.012 ? 0x2d4f9e : 0xf0e8d4).multiplyScalar(0.94 + 0.06 * noise3(p.x * 30, p.y * 30, p.z * 30)), at(X, Y, 0));
  const tex = k.atlas(), l = tex.add(400, 230, (g, w, h) => { g.fillStyle = '#f0e8d4'; g.fillRect(0, 0, w, h); g.fillStyle = '#2d4f9e'; g.textAlign = 'center'; g.font = "900 92px Anton, 'Arial Black', sans-serif"; g.fillText('1 L', w / 2, 92); g.font = "700 40px Georgia, serif"; g.fillText('of vitamins', w / 2, 142); g.font = "italic 30px Georgia, serif"; g.fillStyle = '#a01a28'; g.fillText('(it is hot, so it is soup)', w / 2, 190); });
  k.add('decal', tex.wrap(l, 0.1415, 0.33, 0.19, 12), 0xffffff, at(X, Y + 0.185, 0, 0, 0.12));
  const wine = k.sub(); wine.group.position.set(X, Y + 0.315, 0); wine.add('gloss', lathe([0, 0.004, 0.129, 0, 0.129, -0.02], 26), 0x8a0f22);
  wine.add('satin', cyl(0.058, 0.058, 0.012, 20), (p) => (Math.hypot(p.x, p.z) > 0.047 ? new THREE.Color(0xff8a1e) : mixCol(0xffb75e, 0xffe0ae, 0.5 + 0.5 * Math.sin(Math.atan2(p.z, p.x) * 8))), at(0.06, 0.04, 0.085, 1.25, 0, -0.35)).add('matte', cyl(0.014, 0.014, 0.28, 9), 0x7a3f1c, at(-0.04, 0.07, -0.02, 0.2, 0, 0.35)).add('matte', cyl(0.014, 0.014, 0.25, 9), 0x8a4a22, at(-0.02, 0.06, -0.045, 0.3, 0, 0.22));
  for (let i = 0; i < 5; i++) wine.add('matte', sph(0.011, 8, 6), 0x3a1c10, at(Math.cos(i * 2.3) * 0.08, 0.008, Math.sin(i * 2.3) * 0.08));
  const steam = [0, 1, 2].map((i) => { const s = k.sub(); s.add('glowsteam', warp(tube([[0, 0, 0], [0.03, 0.07, 0.01], [-0.02, 0.14, 0], [0.02, 0.22, -0.01]], (t) => 0.014 * Math.sin(Math.min(1, t * 1.1 + 0.05) * PI) + 0.002, { seg: 16, sides: 6 }), () => {}), 0xf4f7ff); s.group.position.set(X - 0.05 + i * 0.05, Y + 0.36, (i - 1) * 0.04); return s; }); k.glow('glowsteam').value = 0.5;
  let a = 0, v = 0; return k.done({ tip: [X + 0.05, 0.36, 0], hilt: [X, 0, 0], update(s) { v += (-a * 90 - v * 5 + (s.active ? 24 : 0)) * s.dt; a += v * s.dt; wine.group.rotation.z = clamp(a, -0.35, 0.35) + 0.04 * Math.sin(s.time * 2.4); wine.group.rotation.x = 0.04 * Math.sin(s.time * 1.9); steam.forEach((t, i) => { const u = (s.time * 0.5 + i / 3) % 1; t.group.position.y = Y + 0.34 + u * 0.12; t.group.scale.setScalar(0.5 + Math.sin(u * PI) * 0.8); t.group.rotation.y = s.time + i * 2; }); } });
}
function bratwurst(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  k.add('satin', lathe([0, -0.16, 0.024, -0.155, 0.032, -0.12, 0.026, -0.04, 0.03, 0.06, 0.024, 0.16, 0.016, 0.18, 0, 0.18], 14), (p) => mixCol(0x8d5a2e, 0x5f3818, 0.5 + 0.5 * noise3(p.x * 60, p.y * 12, p.z * 60))).add('metal', torus(0.022, 0.006, 6, 14), GOLD, at(0, -0.165, 0, 0, PI / 2));
  k.add('metal', cyl(0.011, 0.013, 0.42, 10, true), STEEL, at(0, 0.17, 0)); for (const s of [1, -1]) k.add('metal', tube([[0, 0.57, 0], [s * 0.036, 0.61, 0], [s * 0.042, 0.7, 0], [s * 0.04, 0.93, 0]], (t) => 0.011 * (t > 0.9 ? (1 - t) * 10 : 1) + 0.0008, { seg: 24, sides: 8 }), STEEL);
  const w = k.sub(); w.group.position.set(0, 0.79, 0); const path: V3[] = [[-0.25, 0.07, 0], [-0.13, 0.008, 0], [0, -0.01, 0], [0.13, 0.008, 0], [0.25, 0.07, 0]], R = (t: number) => 0.064 * Math.sqrt(clamp(1 - Math.abs(t * 2 - 1) ** 7)) + 0.004;
  w.add('gloss', warp(tube(path, R, { seg: 44, sides: 16 }), (p) => { p.z *= 1.02; }), (p) => { const grill = Math.sin(p.x * 78 + p.z * 22) > 0.72 && p.z > 0.012 ? 0.85 : 0; return mixCol(0xc96f2c, 0x3a1408, clamp(grill + 0.18 * noise3(p.x * 30, p.y * 40, p.z * 40) + 0.1)); });
  for (const s of [1, -1]) w.add('gloss', sph(0.016, 8, 6), 0x7a3c14, at(s * 0.265, 0.08, 0)).add('gloss', cone(0.014, 0.03, 7), 0x7a3c14, at(s * 0.282, 0.09, 0, 0, 0, s * -1.1));
  const mus: V3[] = Array.from({ length: 15 }, (_, i) => { const x = -0.2 + (i / 14) * 0.4, y = 0.0 + 1.0 * x * x; return [x, y + (i % 2 ? 0.026 : -0.02), 0.062] as V3; }); w.add('gloss', tube(mus, 0.0105, { seg: 70, sides: 7, tension: 0.4 }), 0xffc21a);
  const tex = k.atlas(), f = tex.add(220, 120, (g, W, H) => { g.fillStyle = '#fff6dc'; g.fillRect(0, 0, W, H); g.fillStyle = '#b3121f'; g.textAlign = 'center'; g.font = "900 40px Anton, 'Arial Black', sans-serif"; g.fillText('HALF A', W / 2, 50); g.fillText('METRE', W / 2, 96); }); k.add('decal', tex.quad(f, 0.15, 0.082, true), 0xffffff, at(0.09, 0.3, 0, 0, 0.2, -0.05)).add('matte', cyl(0.016, 0.016, 0.09, 8), 0xb3121f, at(0.008, 0.3, 0));
  let a = 0, v = 0; return k.done({ tip: [0, 0.93, 0], hilt: [0, 0.5, 0], update(s) { v += (-a * 120 - v * 6 + (s.active ? 22 : 0)) * s.dt; a += v * s.dt; w.group.rotation.z = a * 0.6; w.group.rotation.x = 0.05 * Math.sin(s.time * 2.2); } });
}

// ---------------------------------------------------------------------------------------------------------- Harald
const EGGS = [0xff5aa8, 0x43c8ff, 0xffd23c, 0x7be04a, 0xb06bff, 0xff7a2a];
const egg = (i: number) => (p: THREE.Vector3) => { const c = EGGS[i % 6], d = EGGS[(i + 2) % 6], y = p.y * 1; return new THREE.Color(i % 3 === 0 ? (Math.sin(y * 150) > 0.2 ? c : d) : i % 3 === 1 ? (Math.abs(y + 0.008 * Math.sign(Math.sin(Math.atan2(p.z, p.x) * 6))) < 0.011 ? 0xffffff : c) : (hash3(Math.round(p.x * 60), Math.round(p.y * 60), Math.round(p.z * 60)) > 0.8 ? 0xffffff : c)); };
const eggGeo = (r = 0.05) => warp(sph(r, 14, 12), (p) => { p.y *= 1.3; if (p.y > 0) { const w = 1 - 0.22 * (p.y / (r * 1.3)) ** 2; p.x *= w; p.z *= w; } });
function basket(ctx: BuildCtx): Part {
  const k = new Kit(ctx), weave = (p: THREE.Vector3) => { const a = Math.atan2(p.z, p.x), w = Math.sin(a * 22) * Math.sin(p.y * 150 + PI * 0.5); return mixCol(0xc98f4a, 0x6b421c, clamp(0.45 - 0.55 * w)); };
  k.add('matte', cyl(0.024, 0.03, 0.2, 10, true), 0x8a5a2a, at(0, -0.1, 0)).add('matte', lathe([0, 0.085, 0.105, 0.085, 0.125, 0.11, 0.15, 0.2, 0.168, 0.275, 0.15, 0.275, 0.13, 0.2, 0, 0.2], 66), weave);
  for (const [y, r] of [[0.275, 0.16], [0.1, 0.118]] as const) k.add('matte', warp(torus(r, 0.017, 7, 60).rotateX(PI / 2).translate(0, y, 0), (p) => { const a = Math.atan2(p.z, p.x); p.y += 0.006 * Math.sin(a * 24); }), (p) => mixCol(0xd9a05a, 0x7a4a20, 0.5 + 0.5 * Math.sin(Math.atan2(p.z, p.x) * 24)));
  k.add('matte', tube([[-0.16, 0.27, 0], [-0.15, 0.42, 0], [0, 0.53, 0], [0.15, 0.42, 0], [0.16, 0.27, 0]], (t) => 0.016 + 0.003 * Math.sin(t * 120), { seg: 60, sides: 7 }), (p) => mixCol(0xd9a05a, 0x7a4a20, 0.5 + 0.5 * Math.sin((p.x + p.y) * 110)));
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.05 + (i % 7) * 0.02; k.add('matte', xf(cone(0.005, 0.11, 3), at(0, 0.03, 0)), i % 3 ? 0x7fd646 : 0x4fa82c, at(Math.cos(a) * r, 0.25, Math.sin(a) * r, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9)); }
  const pos: V3[] = [[0.075, 0.305, 0.06], [-0.075, 0.305, 0.055], [0.0, 0.31, 0.1], [0.08, 0.305, -0.055], [-0.07, 0.305, -0.06], [0.0, 0.35, 0.0], [0.005, 0.3, -0.1]]; pos.forEach((p, i) => k.add('gloss', eggGeo(), egg(i), at(p[0], p[1], p[2], 0.5 * Math.sin(i * 2.1), i, 0.5 * Math.cos(i * 1.7))));
  for (const s of [1, -1]) k.add('satin', warp(sph(1, 14, 10), (p) => { const t = (p.x * s + 1) / 2; p.y *= 0.012 + 0.04 * t; p.z *= 0.02; p.x = s * t * 0.1; }), 0xd3122a, at(0.0, 0.2, 0.158, 0, 0, s * 0.25)); k.add('satin', sph(0.02, 10, 8), 0xb00d22, at(0, 0.2, 0.166));
  const tex = k.atlas(), st = sticker(tex, 240, 90, ['FREE RANGE', '(THROWING RANGE)'], { bg: '#fff', fg: '#0a7a3a', border: '#0a7a3a' }); k.add('decal', tex.wrap(st, 0.148, 0.19, 0.07, 8), 0xffffff, at(0, 0.13, 0, 0.16, 0.5));
  return k.done({ tip: [0.12, 0.42, 0], hilt: [0.05, 0.1, 0], muzzle: [0.05, 0.4, 0] });
}
function carrot(ctx: BuildCtx): Part {
  const k = new Kit(ctx), R = ramp([-0.16, 0.004, -0.12, 0.018, 0.0, 0.03, 0.2, 0.055, 0.5, 0.1, 0.66, 0.116, 0.74, 0.1, 0.775, 0.045]), pr: number[] = []; for (let i = 0; i <= 34; i++) { const y = -0.16 + (i / 34) * 0.935; pr.push(R(y), y); } pr.push(0, 0.765);
  const ring = (y: number, a: number) => { let d = 0; for (let i = 0; i < 11; i++) { const c = 0.05 + i * 0.064 + 0.012 * Math.sin(i * 5), w = Math.abs(a - (i * 2.1) % TAU + PI); if (Math.abs(y - c) < 0.0142 && w < 1.5) d = 1; } return d; };
  k.add('satin', warp(lathe(pr, 30), (p) => { const a = Math.atan2(p.z, p.x), w = 1 - 0.09 * ring(p.y, a) + 0.03 * noise3(p.x * 14, p.y * 9, p.z * 14); p.x *= w; p.z *= w; const bx = p.x - 0.12, by = p.y - 0.57, bz = p.z - 0.05, d = Math.hypot(bx, by, bz); if (d < 0.085) { const q = (0.085 - d) / 0.085; p.x -= 0.065 * q; p.z -= 0.02 * q; } }), (p) => { const a = Math.atan2(p.z, p.x), bite = Math.hypot(p.x - 0.1, p.y - 0.57, p.z - 0.04) < 0.066; return bite ? mixCol(0xffb05a, 0xffd08a, 0.5 + 0.5 * noise3(p.x * 60, p.y * 60, p.z * 60)) : mixCol(0xff7a14, 0xb8450a, clamp(ring(p.y, a) * 0.8 + 0.25 * noise3(p.x * 20, p.y * 20, p.z * 20))); });
  const top = k.sub(); top.group.position.set(0, 0.75, 0);
  for (let i = 0; i < 13; i++) { const a = i * 2.4, l = 0.22 + 0.1 * hash3(i, 3, 1), o = 0.05 + 0.1 * hash3(i, 5, 2), path: V3[] = [[0, 0, 0], [Math.cos(a) * o * 0.4, l * 0.5, Math.sin(a) * o * 0.4], [Math.cos(a) * o * 1.5, l, Math.sin(a) * o * 1.5]]; top.add('matte', tube(path, (t) => 0.0095 * (1 - t * 0.7), { seg: 9, sides: 5 }), 0x3f9a2a); for (let j = 1; j < 5; j++) { const t = 0.35 + j * 0.15; for (const s of [1, -1]) top.add('matte', cone(0.016 * (1.25 - t * 0.5), 0.065, 4), i % 2 ? 0x55b83a : 0x2f8420, at(Math.cos(a) * o * 1.5 * t * t + s * 0.018, l * t, Math.sin(a) * o * 1.5 * t * t, 0, a, s * -0.9)); } }
  const tex = k.atlas(), st = sticker(tex, 200, 110, ['EVIDENCE', 'NO. 24'], { bg: '#ffe100', fg: '#111', border: '#111' }); k.add('decal', tex.wrap(st, 0.0905, 0.12, 0.066, 6), 0xffffff, at(0, 0.37, 0.002, -0.14, 0.1));
  let a = 0, v = 0; return k.done({ tip: [0, 0.86, 0], hilt: [0, 0.2, 0], update(s) { v += (-a * 90 - v * 6 + (s.active ? 26 : 0)) * s.dt; a += v * s.dt; top.group.rotation.z = a * 0.7 + 0.05 * Math.sin(s.time * 2.3); } });
}

// ---------------------------------------------------------------------------------------------------------- Santa
function stamp(ctx: BuildCtx): Part {
  const k = new Kit(ctx);
  k.add('gloss', lathe([0, -0.13, 0.035, -0.125, 0.05, -0.09, 0.042, -0.05, 0.026, -0.02, 0.028, 0.06, 0.034, 0.12, 0.03, 0.17, 0.046, 0.2, 0.05, 0.225, 0, 0.225], 24), (p) => mixCol(0x7a3f1c, 0x3f1d0b, 0.5 + 0.5 * noise3(p.x * 50, p.y * 9, p.z * 50)));
  k.add('metal', lathe([0, 0.22, 0.055, 0.22, 0.06, 0.235, 0.055, 0.25, 0, 0.25], 24), GOLD).add('gloss', rbox(0.3, 0.12, 0.2, 0.024), (p) => mixCol(0x8a4a22, 0x54290f, 0.5 + 0.5 * noise3(p.x * 8, p.y * 50, p.z * 40)), at(0, 0.31, 0)).add('metal', rbox(0.31, 0.02, 0.21, 0.008), GOLD, at(0, 0.36, 0)).add('matte', rbox(0.28, 0.035, 0.18, 0.006), 0xb3121f, at(0, 0.385, 0));
  const tex = k.atlas(), side = tex.add(400, 140, (g, w, h) => { g.strokeStyle = '#ff2a3a'; g.fillStyle = '#ff2a3a'; g.lineWidth = 12; g.strokeRect(10, 10, w - 20, h - 20); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "900 88px Anton, 'Arial Black', Impact, sans-serif"; g.fillText('DENIED', w / 2, h / 2 + 4, w - 50); }), face = tex.add(400, 250, (g, w, h) => { g.fillStyle = '#8a0c18'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#ff5a64'; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "900 88px Anton, 'Arial Black', Impact, sans-serif"; g.fillText('DENIED', w / 2, h / 2, w - 70); });
  k.add('decal', tex.quad(side, 0.26, 0.09, false), 0xffffff, at(0, 0.306, 0.1015)).add('decal', tex.quad(side, 0.26, 0.09, false), 0xffffff, at(0, 0.306, -0.1015, 0, PI)).add('decal', tex.quad(face, 0.27, 0.17), 0xffffff, at(0, 0.4035, 0, -PI / 2));
  for (let i = 0; i < 5; i++) k.add('gloss', sph(0.012 - i * 0.001, 8, 6), 0xd3122a, at(-0.11 + i * 0.055, 0.37 - (i % 3) * 0.02, 0.103, 0, 0, 0, [1, 1.7, 0.5]));
  return k.done({ tip: [0.08, 0.42, 0], hilt: [0.05, 0.22, 0], muzzle: [0.1, 0.4, 0] });
}
function mailSack(ctx: BuildCtx): Part {
  const k = new Kit(ctx); k.add('matte', warp(lathe([0.02, -0.14, 0.085, -0.1, 0.06, -0.03, 0.045, 0.02, 0.05, 0.07], 26), (p) => { const a = Math.atan2(p.z, p.x); const w = 1 + 0.16 * Math.sin(a * 7) * clamp((0.04 - p.y) * 9); p.x *= w; p.z *= w; }), 0x9a7444).add('satin', torus(0.056, 0.014, 8, 20), 0xd3122a, at(0, 0.062, 0, PI / 2)).add('satin', torus(0.056, 0.014, 8, 20), 0xd3122a, at(0, 0.084, 0, PI / 2 + 0.1));
  const b = k.sub(); b.group.position.set(0, 0.07, 0);
  const R = ramp([0, 0.05, 0.08, 0.1, 0.26, 0.2, 0.46, 0.235, 0.6, 0.2, 0.69, 0.11, 0.72, 0.0]), pr: number[] = []; for (let i = 0; i <= 26; i++) { const y = (i / 26) * 0.72; pr.push(R(y), y); }
  const lump = (p: THREE.Vector3) => 1 + 0.1 * noise3(p.x * 8, p.y * 8, p.z * 8) + 0.05 * Math.sin(Math.atan2(p.z, p.x) * 9) * clamp(1 - p.y * 4);
  b.add('matte', warp(lathe(pr, 38), (p) => { const w = lump(p); p.x *= w * 1.06; p.z *= w * 0.92; }), (p) => mixCol(0xa47c4c, 0x6b4c28, clamp(0.4 + 0.5 * noise3(p.x * 13, p.y * 13, p.z * 13) + 0.12 * Math.sin(p.x * 240) * Math.sin(p.y * 240))));
  const tex = k.atlas(), txt = tex.add(360, 230, (g, w) => { g.fillStyle = '#3a2410'; g.textAlign = 'center'; g.font = "900 74px Anton, 'Arial Black', Impact, sans-serif"; g.fillText('WISHES', w / 2, 70, w - 20); g.font = "900 42px Anton, 'Arial Black', Impact, sans-serif"; g.fillText('1823 – 2026', w / 2, 126, w - 30); g.fillStyle = '#b3121f'; g.font = "900 50px Anton, 'Arial Black', Impact, sans-serif"; g.fillText('(UNREAD)', w / 2, 190, w - 40); }), env = tex.add(140, 92, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9b0a0'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); g.beginPath(); g.moveTo(2, 2); g.lineTo(w / 2, h * 0.58); g.lineTo(w - 2, 2); g.stroke(); g.fillStyle = '#d3122a'; g.beginPath(); g.arc(w / 2, h * 0.56, 11, 0, 7); g.fill(); });
  b.add('decal', tex.wrap(txt, 0.232, 0.32, 0.205, 12), 0xffffff, at(0, 0.4, 0.012));
  const es: [number, number, number, number, number][] = [[0.12, 0.2, 0.115, 0.7, 0.5], [-0.12, 0.19, 0.1, -0.7, -0.6], [0.2, 0.36, 0.07, 1.1, 0.2], [-0.16, 0.6, 0.09, -0.6, 0.8], [0.06, 0.68, 0.07, 0.3, -0.3], [0.02, 0.14, 0.11, 0.1, 0.2]]; es.forEach((e) => b.add('decal', tex.quad(env, 0.12, 0.079, true), 0xffffff, at(e[0], e[1], e[2], -0.3, e[3], e[4])));
  b.add('matte', rbox(0.1, 0.1, 0.012, 0.004), 0x4a6a9a, at(-0.13, 0.46, 0.185, 0, -0.6, 0.2)).add('matte', rbox(0.09, 0.08, 0.012, 0.004), 0xb3402a, at(0.1, 0.57, 0.175, -0.3, 0.45, -0.3));
  let a = 0, v = 0; return k.done({ tip: [0.1, 0.78, 0], hilt: [0.1, 0.25, 0], update(s) { v += (-a * 46 - v * 5 + (s.active ? 13 : 0)) * s.dt; a += v * s.dt; b.group.rotation.z = -a * 0.55 + 0.03 * Math.sin(s.time * 1.7); b.group.rotation.x = 0.03 * Math.sin(s.time * 1.3); b.group.scale.set(1 - a * 0.1, 1 + Math.abs(a) * 0.16, 1 - a * 0.1); } });
}

// ---------------------------------------------------------------------------------------------------------- Sunny
/** flames that flicker on their own: pieces with their own group */
function fire(k: Kit, list: [x: number, y: number, z: number, h: number, r: number, rz: number][]): (t: number, f: number) => void {
  const fs = list.map((f, i) => { const s = k.sub(); s.add('glow', flame(f[3], f[4], i * 1.7), hot(f[3])); s.group.position.set(f[0], f[1], f[2]); s.group.rotation.z = f[5]; return s.group; });
  return (t, f) => fs.forEach((g, i) => { const a = 0.86 + 0.2 * Math.sin(t * 9 + i * 2.1) + 0.12 * Math.sin(t * 17 + i); g.scale.set(1, a * f, 1); g.rotation.y = t * (i % 2 ? 2 : -2) + i; });
}
function lavaFist(ctx: BuildCtx): Part {
  const k = new Kit(ctx), crack = (p: THREE.Vector3) => Math.min(Math.abs(noise3(p.x * 15, p.y * 15, p.z * 15)), Math.abs(noise3(p.x * 24 + 9, p.y * 24, p.z * 24)));
  const geo = () => blob(0.125, (d) => 1 + 0.07 * noise3(d.x * 4, d.y * 4, d.z * 4) + (d.x > 0.35 ? 0.06 * Math.abs(Math.sin(d.y * 7)) : 0), 34, 26); k.add('glowlava', geo(), (p) => mixCol(0xffc23a, 0xff3a08, clamp(crack(p) * 5)), at(0.015, 0.035, 0));
  k.add('matte', warp(geo(), (p) => { const c = crack(p); const l = 1 + (c > 0.07 ? 0.085 : -0.08); p.multiplyScalar(l); }), (p) => mixCol(0x2a1512, 0x5a2416, clamp(0.5 + noise3(p.x * 30, p.y * 30, p.z * 30))), at(0.015, 0.035, 0)).add('matte', lathe([0.075, -0.14, 0.092, -0.13, 0.1, -0.09, 0.088, -0.05], 22), 0x2a1512);
  k.add('gloss', sticker2(k, ['ECO', 'FRIENDLY FIRE'], '#1fae55', '#fff'), 0xffffff); const f = fire(k, [[0, 0.13, 0, 0.2, 0.05, 0.1], [0.06, 0.11, 0.05, 0.16, 0.042, -0.25], [-0.06, 0.1, 0.04, 0.17, 0.042, 0.35], [0.05, 0.1, -0.06, 0.15, 0.04, -0.2], [-0.05, 0.1, -0.05, 0.16, 0.04, 0.3]]);
  const g = k.glow('glowlava'); k.glow().value = 1.7; return k.done({ tip: [0.12, 0.2, 0], hilt: [0.1, -0.05, 0], muzzle: [0.16, 0.05, 0], update(s) { g.value = (s.active ? 2.6 : 1.3) + 0.3 * Math.sin(s.time * 6); f(s.time, s.active ? 1.7 : 1); } });
}
/** tiny degenerate helper geometry plus a sticker on the cuff */
function sticker2(k: Kit, lines: string[], bg: string, fg: string): THREE.BufferGeometry { const tex = k.atlas(), st = sticker(tex, 260, 110, lines, { bg, fg }); k.add('decal', tex.wrap(st, 0.101, 0.13, 0.055, 8), 0xffffff, at(0, -0.095, 0, 0, 0.3)); return torus(0.094, 0.009, 6, 24).rotateX(PI / 2).translate(0, -0.05, 0); }
function treaty(ctx: BuildCtx): Part {
  const k = new Kit(ctx), PAPER = 0xf3e4bd;
  k.add('gloss', cyl(0.018, 0.018, 1.0, 12, true), 0x6b3a18, at(0, -0.14, 0)); for (const y of [-0.15, 0.86]) k.add('metal', sph(0.034, 14, 10), GOLD, at(0, y, 0));
  const char = (y: number) => clamp((y - 0.6) * 7); k.add('matte', lathe([0.02, 0.07, 0.056, 0.07, 0.06, 0.08, 0.058, 0.8, 0.05, 0.81, 0.02, 0.8], 22), (p) => { const c = mixCol(PAPER, 0xc9ab6a, 0.5 + 0.5 * Math.sin(p.y * 40 + Math.atan2(p.z, p.x) * 3) * 0.4); return c.lerp(new THREE.Color(0x15100c), char(p.y + 0.05 * noise3(p.x * 30, p.y * 30, p.z * 30))); });
  const tex = k.atlas(), doc = tex.add(300, 480, (g, w, h) => { g.beginPath(); g.moveTo(0, 60); for (let x = 0; x <= w; x += 12) g.lineTo(x, 44 + 24 * Math.sin(x * 0.09) + 14 * Math.sin(x * 0.31)); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); const gr = g.createLinearGradient(0, 30, 0, 190); gr.addColorStop(0, '#120c08'); gr.addColorStop(0.35, '#5a3a1a'); gr.addColorStop(1, '#f3e4bd'); g.fillStyle = gr; g.fill(); g.save(); g.clip(); g.fillStyle = '#2a1a0c'; g.textAlign = 'center'; g.font = "900 44px Georgia, serif"; g.fillText('CLIMATE', w / 2, 190); g.fillText('TREATY', w / 2, 236); g.fillStyle = '#c0121f'; g.font = "900 33px Anton, 'Arial Black', sans-serif"; g.save(); g.translate(w / 2, 300); g.rotate(-0.12); g.strokeStyle = '#c0121f'; g.lineWidth = 6; g.strokeRect(-138, -30, 276, 58); g.fillText('NON-BINDING', 0, 12, 262); g.restore(); g.strokeStyle = '#8a7650'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(30, 356 + i * 20); g.lineTo(i === 3 ? 170 : 270, 356 + i * 20); g.stroke(); } g.strokeStyle = '#20408a'; g.lineWidth = 4; g.beginPath(); g.moveTo(160, 452); for (let i = 0; i < 9; i++) g.quadraticCurveTo(166 + i * 13, 418 + (i % 2) * 40, 172 + i * 13, 446 - (i % 3) * 8); g.stroke(); g.restore(); });
  const sheet = k.sub(), geo = tex.quad(doc, 0.36, 0.6, true); { const p = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.18); } void smooth; sheet.add('decal', geo, 0xffffff); sheet.group.position.set(0.04, 0.4, 0.045);
  const f = fire(k, [[0, 0.78, 0, 0.26, 0.055, 0], [0.05, 0.74, 0.03, 0.2, 0.045, -0.3], [-0.05, 0.75, 0.02, 0.2, 0.045, 0.3], [0.17, 0.66, 0.05, 0.17, 0.035, -0.1], [0.29, 0.66, 0.05, 0.14, 0.03, -0.25], [0, 0.74, -0.05, 0.19, 0.04, 0.1]]);
  k.glow().value = 1.7; return k.done({ tip: [0.02, 0.95, 0], hilt: [0.03, 0.2, 0], muzzle: [0.05, 0.9, 0], update(s) { f(s.time, s.active ? 1.8 : 1); sheet.group.rotation.y = -0.16 + 0.1 * Math.sin(s.time * 2.6) - (s.active ? 0.5 : 0); } });
}

// ---------------------------------------------------------------------------------------------------------- Ruprecht
function birch(ctx: BuildCtx): Part {
  const k = new Kit(ctx); const bark = (p: THREE.Vector3) => (noise3(p.x * 30, p.y * 42, p.z * 30) > 0.42 ? new THREE.Color(0x2a221e) : mixCol(0xe8e0d2, 0xb9a994, 0.5 + 0.5 * noise3(p.x * 12, p.y * 5, p.z * 12)));
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r0 = 0.012 + 0.011 * Math.sqrt(i % 8), sp = 0.05 + 0.15 * hash3(i, 1, 2), l = 0.82 + 0.26 * hash3(i, 4, 1), cx = Math.cos(a), cz = Math.sin(a), path: V3[] = [[cx * r0, -0.14, cz * r0], [cx * r0, 0.12, cz * r0], [cx * sp * 0.45, l * 0.5, cz * sp * 0.45], [cx * sp + 0.03 * Math.sin(i * 3), l * 0.8, cz * sp], [cx * sp * 1.4 + 0.07, l, cz * sp * 1.3]];
    k.add('matte', tube(path, (t) => 0.0125 * (1 - t * 0.82), { seg: 20, sides: 6 }), i % 3 ? (p) => (p.y > 0.5 ? mixCol(0x5a3d2a, 0x3a2418, p.y - 0.4) : bark(p)) : bark);
    for (let j = 0; j < 3; j++) { const t = 0.55 + j * 0.15, y = l * t, q = sp * (0.45 + (t - 0.5) * 1.8), b = a + (j - 1) * 1.3; k.add('matte', tube([[cx * q, y, cz * q], [cx * q + Math.cos(b) * 0.04, y + 0.07, cz * q + Math.sin(b) * 0.04], [cx * q + Math.cos(b) * 0.07 + 0.02, y + 0.16, cz * q + Math.sin(b) * 0.07]], (u) => 0.005 * (1 - u * 0.8), { seg: 6, sides: 4 }), 0x4a3020); } }
  for (let i = 0; i < 5; i++) k.add('satin', torus(0.047 - i * 0.0005, 0.0095, 7, 20), 0xd3122a, at(0, 0.1 + i * 0.016, 0, PI / 2 + (i % 2 ? 0.09 : -0.09)));
  for (const s of [1, -1]) k.add('satin', tube([[0.04, 0.13, 0.03], [0.1, 0.11 + s * 0.05, 0.07 + s * 0.02], [0.12, 0.02 + s * 0.06, 0.1]], 0.013, { seg: 12, sides: 6, shape: [1, 0.35] }), 0xb00d22);
  const tex = k.atlas(), tag = sticker(tex, 200, 120, ['EDUCATION', '€ 4.99'], { bg: '#fff6dc', fg: '#111', border: '#e3000f' }); k.add('decal', tex.quad(tag, 0.12, 0.072, true), 0xffffff, at(0.14, 0.03, 0.11, 0, 0.2, -0.25));
  return k.done({ tip: [0.1, 1.0, 0], hilt: [0.02, 0.2, 0] });
}
function wrench(ctx: BuildCtx): Part {
  const k = new Kit(ctx), RED = 0xd01a1a, chip = (p: THREE.Vector3) => (noise3(p.x * 26, p.y * 18, p.z * 26) > 0.5 ? new THREE.Color(0x6b727e) : mixCol(RED, 0x7a0c0c, 0.35 + 0.3 * noise3(p.x * 12, p.y * 8, p.z * 12)));
  k.add('satin', extrude([[-0.032, -0.15], [0.026, -0.15], [0.034, 0.1], [0.03, 0.4], [0.05, 0.5], [0.05, 0.62], [-0.062, 0.62], [-0.062, 0.5], [-0.036, 0.4], [-0.034, 0.1]], 0.048, 0.01), chip).add('satin', torus(0.028, 0.013, 8, 18), RED, at(-0.003, -0.175, 0));
  k.add('iron', rbox(0.012, 0.3, 0.056, 0.004), 0x8d95a2, at(0.0, 0.24, 0)); // the beam web
  k.add('metal', extrude([[-0.05, 0.6], [0.062, 0.6], [0.07, 0.69], [0.165, 0.7], [0.17, 0.665], [0.2, 0.72], [0.16, 0.76], [0.02, 0.765], [-0.05, 0.72]], 0.07, 0.008), STEEL);
  for (let i = 0; i < 6; i++) k.add('metal', cone(0.012, 0.018, 4), 0x8d95a2, at(0.084 + i * 0.0145, 0.694, 0, PI, 0, 0, [1, 1, 2.6]));
  const jaw = k.sub(); jaw.group.position.set(0, 0.0, 0); jaw.add('metal', extrude([[0.06, 0.42], [0.1, 0.42], [0.105, 0.57], [0.19, 0.575], [0.2, 0.615], [0.1, 0.62], [0.06, 0.6]], 0.052, 0.007), STEEL); for (let i = 0; i < 6; i++) jaw.add('metal', cone(0.012, 0.018, 4), 0x8d95a2, at(0.108 + i * 0.0145, 0.624, 0, 0, 0, 0, [1, 1, 2.2]));
  k.add('metal', can(0.034, 0.05, 0.006, 18), (p) => mixCol(0xe0b050, 0x8a5a1a, Math.sin(Math.atan2(p.z, p.x) * 18) > 0 ? 0.1 : 0.8), at(0.08, 0.47, 0));
  const tex = k.atlas(), p1 = sticker(tex, 190, 190, ['-70%'], { bg: '#ffe100', fg: '#e3000f', round: 95 }), p2 = tex.add(330, 60, (g, w, h) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "900 40px Anton, 'Arial Black', sans-serif"; g.fillText('PERSUADER 3000', w / 2, h / 2, w - 8); });
  k.add('decal', tex.quad(p1, 0.11, 0.11, true), 0xffffff, at(-0.015, 0.56, 0.034, 0, 0, 0.25)).add('decal', tex.quad(p2, 0.3, 0.054), 0xffffff, at(0.0, 0.25, 0.0295, 0, 0, PI / 2)).add('decal', tex.quad(p2, 0.3, 0.054), 0xffffff, at(0.0, 0.25, -0.0295, 0, PI, PI / 2));
  // chain: slung around the neck, the end swings
  const link = (m: THREE.Matrix4) => k.add('iron', torus(0.021, 0.0068, 6, 12), 0x9aa2ae, m.multiply(at(0, 0, 0, 0, 0, 0, [1, 1.35, 1]))); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; link(at(-0.005 + Math.cos(a) * 0.062, 0.385 + 0.03 * Math.sin(a), Math.sin(a) * 0.05, i % 2 ? 1.1 : 0, -a, PI / 2)); }
  const ends: THREE.Group[] = []; let par: THREE.Object3D = k.group; for (let i = 0; i < 6; i++) { const c = k.sub(par); c.group.position.set(i ? 0 : -0.05, i ? -0.046 : 0.37, i ? 0 : 0.045); c.add('iron', torus(0.021, 0.0068, 6, 12), 0x9aa2ae, at(0, -0.023, 0, 0, i % 2 ? PI / 2 : 0, 0, [1, 1.35, 1])); if (i === 5) c.add('iron', tube([[0, -0.05, 0], [0.0, -0.085, 0], [0.035, -0.11, 0], [0.055, -0.08, 0], [0.04, -0.06, 0]], (t) => 0.009 * (1 - t * 0.6), { seg: 18, sides: 7 }), 0xb9c0cc); ends.push(c.group); par = c.group; }
  let a = 0, v = 0; return k.done({ tip: [0.1, 0.78, 0], hilt: [0.04, 0.35, 0], update(s) { v += (-a * 50 - v * 4 + (s.active ? 20 : 0)) * s.dt; a += v * s.dt; jaw.group.position.y = 0.012 * Math.sin(s.time * 5) * (s.active ? 1 : 0.25); ends.forEach((e, i) => { e.rotation.z = a * 0.32 + 0.06 * Math.sin(s.time * 2.6 + i * 0.5); e.rotation.x = 0.05 * Math.sin(s.time * 2.1 + i * 0.6); }); } });
}

const ARMS: Record<BossId, [(c: BuildCtx) => Part, (c: BuildCtx) => Part]> = { steve: [mouse, keyboard], guenther: [mug, bratwurst], bunny: [basket, carrot], santa: [stamp, mailSack], sun: [lavaFist, treaty], ruprecht: [birch, wrench] };
export const bossArm = (ctx: BuildCtx, id: BossId, side: 'L' | 'R'): PartModel => ARMS[id][side === 'L' ? 0 : 1](ctx);
