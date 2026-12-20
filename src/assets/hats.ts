// Hats. Origin = top of the skull, +Y up, the face looks along +X, head radius 0.25 (its centre is at y = -0.25).
// Rule for all of them: in front (the face) nothing hangs lower than y = -0.08, or it would cover the brows.
import * as THREE from 'three';
import type { BuildCtx, HatId, PartModel, PartState } from './contracts.ts';
import { canvasTex, mat } from './mat.ts';
import { blob, facet, lathe, limb, merge, paint, plate, rbox, slab, tint, toyMat, tr, warp, type G } from './snow/geo.ts';

const D = Math.PI / 180;
const HR = 0.25;
/** height (negative) at which the head has radius r: where a rim of that radius comes to rest */
const seat = (r: number) => Math.sqrt(HR * HR - r * r) - HR;
/** spherical cap around the head centre that covers the skull down to `polar` degrees from the top */
const cap = (R: number, polar: number, seg = 22) => tr(new THREE.SphereGeometry(R, seg, 8, 0, Math.PI * 2, 0, polar * Math.PI / 180), 0, -HR, 0);
const C = (h: number) => new THREE.Color(h);

interface Hat { geos: G[]; extra?: THREE.Object3D[]; update?: (s: PartState, o: THREE.Group) => void; tilt?: [number, number, number] }

function label(ctx: BuildCtx, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.MeshStandardMaterial {
  return mat(ctx, { map: canvasTex(w, h, (g) => draw(g)), rough: 0.7, side: THREE.DoubleSide, mirrorText: 'flip' });
}

const HATS: Record<Exclude<HatId, 'none'>, (ctx: BuildCtx) => Hat> = {
  // ---------------------------------------------------------------------------------------- top hat
  tophat(ctx) {
    const y0 = seat(0.165);
    const brim = warp(lathe([[0.14, 0.004], [0.25, 0], [0.266, 0.012], [0.25, 0.026], [0.14, 0.03]], 26), (p) => { p.y += 0.05 * (p.z / 0.25) ** 2 - 0.012 * (p.x / 0.25) ** 2; });
    const crown = warp(lathe([[0.158, 0.02], [0.15, 0.1], [0.156, 0.22], [0.176, 0.32], [0.168, 0.338], [0.1, 0.345], [0, 0.34]], 26), (p) => {
      // someone sat on it
      const d = Math.hypot(p.x - 0.12, p.y - 0.25, p.z - 0.1);
      if (d < 0.14) { const k = (1 - d / 0.14) ** 2 * 0.05; p.x -= k * 0.8; p.z -= k * 0.6; }
      if (p.y > 0.33) p.y -= 0.03 * Math.max(0, 1 - Math.hypot(p.x + 0.03, p.z) / 0.12);
    });
    const felt = tint(paint(merge([brim, crown]), 0x1a1b24, { rough: 0.55 }), (x, y, z, c) => { c.offsetHSL(0, 0, Math.sin(x * 90 + z * 70 + y * 40) * 0.012); });
    const band = paint(lathe([[0.163, 0.03], [0.166, 0.034], [0.158, 0.088], [0.154, 0.09]], 26), 0xc41830, { rough: 0.35 });
    const buckle = paint(tr(rbox(0.012, 0.05, 0.06, 0.006), 0.163, 0.06, 0, 0, 0, 3), 0xffc93c, { rough: 0.25, metal: 1 });
    // a feather, slightly chewed
    const fe = new THREE.Shape(); fe.moveTo(0, 0); fe.bezierCurveTo(0.04, 0.05, 0.035, 0.16, 0, 0.22); fe.bezierCurveTo(-0.03, 0.15, -0.035, 0.05, 0, 0);
    const feather = tint(paint(tr(slab(fe, 0.006, 0.002), 0.02, 0.07, 0.165, 8, 20, -24), 0xeefaff, { rough: 0.8 }), (_x, y, _z, c) => { c.lerp(C(0x19c8ff), Math.max(0, (y - 0.12) * 5)); });
    const tag = new THREE.Mesh(tr(new THREE.PlaneGeometry(0.1, 0.062), -0.05, 0.11 + y0, 0.185, 0, 14, -12), label(ctx, 160, 100, (g) => {
      g.fillStyle = '#ffe100'; g.fillRect(0, 0, 160, 100); g.fillStyle = '#e3000f'; g.font = 'bold italic 34px Arial'; g.textAlign = 'center';
      g.fillText('RENTAL', 80, 40); g.fillStyle = '#111'; g.font = 'bold 15px Arial'; g.fillText('return clean. or else.', 80, 70);
      g.beginPath(); g.arc(14, 14, 6, 0, 7); g.fill();
    }));
    const string = paint(limb([[-0.03, 0.09, 0.155], [-0.05, 0.14, 0.17], [-0.085, 0.125, 0.185]], 0.003, { radial: 4 }), 0xeeeeee);
    return { geos: [tr(merge([felt, band, buckle, feather, string]), 0, y0, 0)], extra: [tag], tilt: [5, 0, 7] };
  },
  // ---------------------------------------------------------------------------------------- santa
  santa() {
    const y0 = seat(0.18);
    const trim = warp(tr(new THREE.TorusGeometry(0.19, 0.058, 9, 26), 0, 0.02, 0, 90), (p) => { const k = 1 + Math.sin(p.x * 60) * Math.sin(p.z * 60 + 1) * Math.sin(p.y * 80) * 0.14; p.x *= k; p.z *= k; p.y *= 0.5 + k * 0.5; });
    const cone = limb([[0, 0.02, 0], [-0.03, 0.15, 0.015], [-0.12, 0.27, 0.05], [-0.25, 0.3, 0.09], [-0.35, 0.22, 0.12], [-0.38, 0.1, 0.13]], [0.2, 0.16, 0.115, 0.08, 0.055, 0.04], { radial: 14, steps: 20 });
    const red = tint(paint(cone, 0xd3122a, { rough: 0.75 }), (x, y, _z, c) => { c.multiplyScalar(0.82 + 0.18 * Math.sin(x * 37 + y * 21)); });
    const pom = tr(blob(0.075, 2, 0.16, 5), -0.385, 0.05, 0.132);
    const white = paint(merge([trim, pom]), 0xf4f8ff, { rough: 1 });
    // the price is still on it
    const tagG = paint(tr(rbox(0.05, 0.034, 0.003, 0.001), -0.2, 0.2, 0.15, 10, 30, 20), 0xffe100, { rough: 0.6 });
    return {
      geos: [tr(merge([red, white, tagG]), 0, y0, 0)], tilt: [0, 0, 4],
      update: (s, o) => { o.rotation.x = Math.sin(s.time * 2.6) * 0.03; o.rotation.z = 0.07 + Math.sin(s.time * 3.4) * 0.025 + Math.min(Math.abs(s.speed), 6) * 0.03; },
    };
  },
  // ---------------------------------------------------------------------------------------- traffic cone
  cone() {
    const y0 = seat(0.15);
    const body = lathe([[0.19, 0.0], [0.196, 0.03], [0.16, 0.036], [0.15, 0.06], ...[0.155, 0.16, 0.25, 0.255, 0.305, 0.31, 0.37, 0.375].map((y): [number, number] => [0.15 - (y - 0.06) * 0.2575, y]), [0.047, 0.46], [0.04, 0.475], [0.022, 0.478], [0, 0.474]], 20);
    const g = tint(paint(body, 0xff5a10, { rough: 0.45 }), (x, y, z, c) => {
      if ((y > 0.158 && y < 0.252) || (y > 0.308 && y < 0.372)) { c.set(0xf2f6fa); }
      c.multiplyScalar(0.9 + 0.1 * Math.sin(x * 50 + z * 43)); // scuffs
      if (y < 0.08) c.lerp(C(0x3a2a22), 0.35 * Math.max(0, Math.sin(x * 31 + z * 17)));
    });
    const foot = paint(tr(rbox(0.4, 0.035, 0.4, 0.012), 0, 0.012, 0), 0x16171c, { rough: 0.8 });
    warp(foot, (p) => { if (Math.hypot(p.x, p.z) > 0.2) p.y += 0.02 * Math.sin(p.x * 9) + 0.012; });
    return { geos: [tr(merge([g, foot]), 0, y0, 0)], tilt: [6, 25, 9] };
  },
  // ---------------------------------------------------------------------------------------- chef
  chef() {
    const y0 = seat(0.172);
    const band = lathe([[0.176, 0], [0.18, 0.01], [0.176, 0.13], [0.165, 0.14]], 26);
    const puff = warp(tr(blob(0.2, 3, 0, 1), 0, 0.245, 0, 0, 0, 0, 1.22, 0.72, 1.22), (p) => {
      const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z);
      const pleat = 1 + Math.sin(a * 16) * 0.035 * Math.min(1, r / 0.12);
      p.x *= pleat; p.z *= pleat;
      p.y += Math.sin(a * 2 + 1) * 0.02 * (r / 0.24) + (p.x < 0 ? -0.03 * (r / 0.24) : 0.012);
    });
    const g = tint(paint(merge([band, puff]), 0xfbfbf6, { rough: 0.9 }), (x, y, z, c) => {
      if (y > 0.14) c.multiplyScalar(0.9 + 0.1 * Math.cos(Math.atan2(z, x) * 16));
      // tomato sauce
      const d = Math.hypot(x - 0.15, y - 0.07, z - 0.09); if (d < 0.035) c.lerp(C(0xc1272d), 0.85);
      const d2 = Math.hypot(x - 0.12, y - 0.045, z - 0.135); if (d2 < 0.016) c.lerp(C(0xc1272d), 0.85);
    });
    return { geos: [tr(g, 0, y0, 0)], tilt: [-4, 0, 6] };
  },
  // ---------------------------------------------------------------------------------------- ushanka
  ushanka() {
    const fur = (g: G, k = 0.05) => warp(g, (p) => { const n = Math.sin(p.x * 75 + p.y * 33) * Math.sin(p.z * 71 + p.x * 23) + Math.sin(p.y * 95 + p.z * 17) * 0.6; const y = p.y + HR; p.x *= 1 + n * k; p.z *= 1 + n * k; p.y = y * (1 + n * k) - HR; });
    const dome = tint(paint(cap(0.272, 62, 24), 0x6e3d1e, { rough: 0.7 }), (x, y, z, c) => { c.multiplyScalar(0.85 + 0.15 * Math.sin(x * 60 + z * 50 + y * 30)); });
    const top = paint(tr(blob(0.032, 1), 0, 0.02, 0, 0, 0, 0, 1, 0.5, 1), 0x4a2c1a, { rough: 0.9 });
    // fur flap folded up at the front, ear flaps hanging down, neck flap at the back
    // ear flaps get round corners: the further down, the narrower
    const ear = (s2: number) => fur(warp(plate(0.262, 0.062, s2 * 95 - 36, s2 * 95 + 36, -40, 18, 10, 9, -HR), (p) => {
      const y = p.y + HR, r = Math.hypot(p.x, p.z), el = Math.atan2(y, r) / D, t = Math.min(Math.max((18 - el) / 58, 0), 1);
      const az = Math.atan2(p.z, p.x) / D - s2 * 95, a2 = (s2 * 95 + az * (1 - 0.6 * t * t * t)) * D, bulge = 1 + 0.07 * Math.sin(t * Math.PI);
      p.x = Math.cos(a2) * r * bulge; p.z = Math.sin(a2) * r * bulge;
    }), 0.075);
    const furG = tint(paint(merge([
      fur(plate(0.276, 0.06, -56, 56, 36, 62, 12, 5, -HR), 0.075), ear(1), ear(-1),
      fur(plate(0.26, 0.055, 128, 232, -26, 18, 10, 6, -HR), 0.075),
    ]), 0xb39a78, { rough: 1 }), (x, y, z, c) => { c.multiplyScalar(0.72 + 0.34 * Math.abs(Math.sin(x * 140 + y * 90 + z * 110))); });
    const strings = paint(merge([
      limb([[0.0, -0.43, 0.262], [0.02, -0.5, 0.27], [0.035, -0.555, 0.255]], 0.007, { radial: 4 }), tr(blob(0.02, 1), 0.035, -0.565, 0.255),
      limb([[0.0, -0.43, -0.262], [0.015, -0.5, -0.27], [0.02, -0.54, -0.262]], 0.007, { radial: 4 }), tr(blob(0.02, 1), 0.02, -0.55, -0.262),
    ]), 0x2a221d);
    // badge: a snowflake, because the star was taken
    const star: G[] = [];
    for (let i = 0; i < 3; i++) star.push(tr(rbox(0.014, 0.085, 0.014, 0.004), 0, 0, 0, i * 60, 0, 0));
    const badge = paint(tr(merge(star), 0.196, -0.012, 0, 0, 0, -36), 0x8fe3ff, { rough: 0.2, metal: 0.6, glow: 1.1 });
    return { geos: [merge([dome, top, furG, strings, badge])], tilt: [0, 0, 3] };
  },
  // ---------------------------------------------------------------------------------------- party hat
  party() {
    const y0 = seat(0.115);
    const cone = lathe([[0.122, 0], [0.118, 0.012], [0.01, 0.33], [0, 0.335]], 18);
    const g = tint(paint(cone, 0xff3d6e, { rough: 0.28, metal: 0.25 }), (x, y, z, c) => {
      const a = Math.atan2(z, x), s = Math.sin(a * 3 + y * 38);
      if (s > 0.35) c.set(0xffe100); else if (s < -0.5) c.set(0x19c8ff);
    });
    const frill: G[] = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; frill.push(tr(blob(0.026, 1, 0.1, i), Math.cos(a) * 0.12, 0.006, Math.sin(a) * 0.12)); }
    const pom: G[] = [tr(blob(0.05, 2, 0.3, 3), 0, 0.35, 0)];
    for (let i = 0; i < 8; i++) { const a = i * 0.8; pom.push(limb([[0, 0.35, 0], [Math.cos(a) * 0.05, 0.39, Math.sin(a) * 0.05], [Math.cos(a) * 0.085, 0.365 - (i % 3) * 0.012, Math.sin(a) * 0.085]], [0.011, 0.009, 0.006], { radial: 4 })); }
    const tinsel = paint(merge([...frill, ...pom]), 0xffd75a, { rough: 0.22, metal: 0.9 });
    // the rubber band that always snaps
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 14; i++) { const a = -0.42 * Math.PI + (i / 14) * 1.84 * Math.PI; pts.push([0.03 + Math.sin(a) * 0.02, -0.215 + Math.sin(a) * 0.262 - y0, Math.cos(a) * 0.268]); }
    const band = paint(limb(pts.filter((p) => p[1] < 0.02), 0.004, { radial: 4 }), 0xf4f4f4, { rough: 0.6 });
    return { geos: [tr(merge([g, tinsel]), 0, y0, 0, 9, 0, -14), tr(band, 0, y0, 0)] };
  },
  // ---------------------------------------------------------------------------------------- beer helmet
  beer(ctx) {
    const tall = (g: G) => warp(g, (p) => { if (p.y > -0.08) p.y = -0.08 + (p.y + 0.08) * 1.55; });
    const shell = paint(merge([tall(cap(0.266, 50, 24)), tr(rbox(0.26, 0.04, 0.06, 0.018), -0.02, 0.05, 0), lathe([[0.2, -0.085], [0.218, -0.09], [0.214, -0.07], [0.2, -0.066]], 24)]), 0xffd21c, { rough: 0.3 });
    const visor = paint(warp(tr(rbox(0.1, 0.018, 0.26, 0.008), 0.245, -0.075, 0, 0, 0, -8), (p) => { p.x -= (p.z * p.z) * 1.6; }), 0xffd21c, { rough: 0.3 });
    const parts: G[] = [shell, visor];
    const canMat = label(ctx, 256, 128, (g) => {
      g.fillStyle = '#e8e8ec'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#17539c'; g.fillRect(0, 22, 256, 84);
      g.fillStyle = '#ffe100'; g.font = 'bold italic 44px Arial'; g.textAlign = 'center';
      for (const x of [64, 192]) { g.fillText('BEER', x, 72); }
      g.fillStyle = '#fff'; g.font = 'bold 15px Arial'; for (const x of [64, 192]) g.fillText('basically a salad', x, 94);
    });
    const cans = new THREE.Group();
    for (const z of [1, -1]) {
      const can = new THREE.Mesh(tr(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 16, 1, true), 0, -0.16, z * 0.315, 0, z > 0 ? 200 : 20, 0), canMat);
      can.castShadow = true; cans.add(can);
      parts.push(paint(merge([tr(lathe([[0, 0.072], [0.042, 0.072], [0.05, 0.066], [0.05, 0.07]], 16), 0, -0.16, z * 0.315), tr(lathe([[0, -0.074], [0.04, -0.074], [0.05, -0.066]], 16), 0, -0.16, z * 0.315)]), 0xc9ced6, { rough: 0.25, metal: 1 }));
      // holder
      parts.push(paint(merge([tr(new THREE.TorusGeometry(0.054, 0.01, 6, 16), 0, -0.16, z * 0.315, 90), tr(rbox(0.03, 0.03, 0.07, 0.008), 0, -0.14, z * 0.265)]), 0x22242c, { rough: 0.5 }));
      // the straw: up, forward, down the cheek to the corner of the mouth
      parts.push(paint(limb([[0, -0.09, z * 0.315], [0.02, -0.02, z * 0.33], [0.11, -0.03, z * 0.31], [0.19, -0.14, z * 0.25], [0.225, -0.27, z * 0.17], [0.235, -0.33, z * 0.1]], 0.011, { radial: 6, steps: 18 }), z > 0 ? 0xff3d6e : 0x8fe3ff, { rough: 0.25, glow: 0.15 }));
    }
    return { geos: [merge(parts)], extra: [cans], tilt: [0, 0, 2] };
  },
  // ---------------------------------------------------------------------------------------- crown
  crown() {
    const y0 = seat(0.125);
    const band = lathe([[0.128, 0], [0.136, 0.008], [0.13, 0.03], [0.134, 0.075], [0.126, 0.08], [0.12, 0.075], [0.12, 0]], 20);
    const parts: G[] = [band], gems: G[] = [], pearls: G[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 0.133, z = Math.sin(a) * 0.133;
      parts.push(tr(facet(lathe([[0.034, 0], [0.012, 0.1], [0.0, 0.105]], 4)), x, 0.07, z, 0, -a * 180 / Math.PI + 45, 0, 1, 1, 1));
      pearls.push(tr(blob(0.019, 1), x * 0.98, 0.182, z * 0.98));
      gems.push(tr(facet(new THREE.OctahedronGeometry(0.022)), Math.cos(a + 0.52) * 0.137, 0.042, Math.sin(a + 0.52) * 0.137, 0, 0, 0, 1, 1.3, 1));
    }
    const gold = tint(paint(merge(parts), 0xffc93c, { rough: 0.22, metal: 1 }), (x, y, z, c) => { c.multiplyScalar(0.85 + 0.15 * Math.sin(x * 200 + y * 160 + z * 180)); });
    const gemG = tint(paint(merge(gems), 0xff2a3d, { rough: 0.08, metal: 0.2, glow: 0.7 }), (_x, _y, _z, c, i) => { if (Math.floor(i / 24) % 2) c.set(0x19c8ff); });
    const fur = warp(tr(new THREE.TorusGeometry(0.128, 0.03, 7, 20), 0, 0.006, 0, 90), (p) => { const k = 1 + Math.sin(p.x * 90) * Math.sin(p.z * 90) * 0.12; p.x *= k; p.z *= k; });
    const furG = tint(paint(fur, 0xf7f7ff, { rough: 1 }), (x, _y, z, c) => { if (Math.sin(Math.atan2(z, x) * 7) > 0.86) c.set(0x15161c); });
    const dome = paint(tr(blob(0.118, 2), 0, 0.07, 0, 0, 0, 0, 1, 0.75, 1), 0x7a1030, { rough: 0.85 });
    return { geos: [tr(merge([gold, gemG, paint(merge(pearls), 0xfdf6e8, { rough: 0.2 }), furG, dome]), 0, y0, 0)], tilt: [0, 0, 13] };
  },
  // ---------------------------------------------------------------------------------------- halo
  halo(ctx) {
    // costume-shop halo: wire, tape, and a tube that flickers
    const wire = paint(merge([
      limb([[-0.13, -0.045, 0.02], [-0.2, 0.06, 0.01], [-0.17, 0.2, 0], [-0.1, 0.235, 0]], 0.006, { radial: 5, steps: 12 }),
      tr(rbox(0.07, 0.012, 0.03, 0.004), -0.135, -0.04, 0.02, 0, 0, 50), tr(rbox(0.07, 0.012, 0.03, 0.004), -0.135, -0.04, 0.02, 0, 60, 50),
    ]), 0xb9c4d2, { rough: 0.35, metal: 0.9 });
    tint(wire, (x, y, _z, c) => { if (y < -0.02 && x > -0.18) c.set(0xe8dcc0); });
    const m = mat(ctx, { color: 0x2a2208, emissive: 0xffd76a, glow: 2.4, rough: 0.3, rim: 0 });
    const ring = new THREE.Mesh(tr(new THREE.TorusGeometry(0.16, 0.021, 8, 28), 0.01, 0.235, 0, 90), m);
    ring.rotation.z = 0.12;
    const ends = paint(merge([tr(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), -0.15, 0.218, 0, 0, 0, 90), tr(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), -0.12, 0.221, 0.1, 0, -40, 90)]), 0x3a3d48, { rough: 0.5 });
    return {
      geos: [merge([wire, ends])], extra: [ring],
      update: (s) => {
        // dies for a few frames every now and then
        const t = s.time * 1.3, k = (Math.sin(t * 7.3) + Math.sin(t * 12.1 + 1.3)) > 1.55 ? 0.25 : 1;
        m.emissiveIntensity = (2.2 + Math.sin(s.time * 31) * 0.15 + s.rage * 2) * k;
        ring.position.y = Math.sin(s.time * 2.2) * 0.008;
      },
    };
  },
  // ---------------------------------------------------------------------------------------- viking
  viking() {
    const dome = cap(0.264, 54, 24);
    const rimB = lathe([[0.212, -0.094], [0.228, -0.1], [0.23, -0.07], [0.214, -0.062]], 24);
    const ridge = tr(rbox(0.5, 0.03, 0.045, 0.012), 0, -0.25, 0);
    warp(ridge, (p) => { const a = (p.x / 0.25) * 0.92, r = 0.264 + (p.y + 0.25) + 0.008; p.x = Math.sin(a) * r; p.y = Math.cos(a) * r - 0.25; });
    const nose = warp(tr(rbox(0.03, 0.16, 0.05, 0.01), 0.262, -0.135, 0), (p) => { p.x -= ((p.y + 0.08) ** 2) * 1.6; p.z *= 1 + (-0.06 - p.y) * 2.5; });
    const steel = tint(paint(merge([dome, rimB, ridge, nose]), 0x8e98a6, { rough: 0.38, metal: 0.95 }), (x, y, z, c) => { c.multiplyScalar(0.8 + 0.2 * Math.sin(x * 60 + y * 47 + z * 52)); if (Math.sin(x * 23 + z * 31 + y * 5) > 0.93) c.lerp(C(0x7a4a2a), 0.6); });
    const rivets: G[] = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; rivets.push(tr(blob(0.014, 1), Math.cos(a) * 0.228, -0.082, Math.sin(a) * 0.228)); }
    const brass = paint(merge(rivets), 0xd9a441, { rough: 0.3, metal: 1 });
    const horn = (z: number, broken: boolean): G => {
      const pts: [number, number, number][] = [[0.0, -0.09, z * 0.2], [0.0, -0.06, z * 0.33], [0.02, 0.05, z * 0.43], [0.05, 0.2, z * 0.43], [0.09, 0.3, z * 0.36]];
      const g = limb(broken ? pts.slice(0, 4) : pts, broken ? [0.07, 0.062, 0.05, 0.04] : [0.07, 0.062, 0.05, 0.032, 0.008], { radial: 9, steps: 14 });
      return tint(paint(g, 0xf0e2c0, { rough: 0.4 }), (_x, y, _z, c) => { c.lerp(C(0x4a3526), Math.max(0, (y - 0.1) * 3.2)); c.multiplyScalar(0.88 + 0.12 * Math.sin(y * 150)); });
    };
    const sockets = paint(merge([tr(new THREE.TorusGeometry(0.068, 0.016, 6, 14), 0, -0.07, 0.262, 0, 0, 0), tr(new THREE.TorusGeometry(0.068, 0.016, 6, 14), 0, -0.07, -0.262)]), 0xd9a441, { rough: 0.3, metal: 1 });
    return { geos: [merge([steel, brass, horn(1, false), horn(-1, true), sockets])], tilt: [0, 0, 4] };
  },
  // ---------------------------------------------------------------------------------------- propeller beanie
  propeller(ctx) {
    const cols = [0xe02030, 0xffe100, 0x19c8ff, 0x2f9e4f, 0xff8a1e, 0x9b5de5];
    const beanie = tint(paint(cap(0.266, 50, 24), 0xffffff, { rough: 0.8 }), (x, _y, z, c) => { c.set(cols[Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 6 + 0.001) % 6]); });
    const brim = paint(warp(tr(rbox(0.11, 0.016, 0.22, 0.007), 0.26, -0.07, 0, 0, 0, -6), (p) => { p.x -= p.z * p.z * 2.4; }), 0x19c8ff, { rough: 0.5 });
    const stem = paint(merge([lathe([[0.03, 0.01], [0.016, 0.03], [0.012, 0.085], [0.02, 0.09], [0, 0.094]], 10), tr(blob(0.03, 1), 0, 0.012, 0, 0, 0, 0, 1, 0.5, 1)]), 0xe8e8ee, { rough: 0.3, metal: 0.7 });
    const blade = (a: number, col: number): G => {
      const sh = new THREE.Shape(); sh.moveTo(0.01, -0.012); sh.bezierCurveTo(0.08, -0.05, 0.19, -0.045, 0.21, 0); sh.bezierCurveTo(0.19, 0.045, 0.08, 0.04, 0.01, 0.012); sh.closePath();
      return paint(tr(tr(slab(sh, 0.008, 0.003), 0, 0, 0, -90 + 18, 0, 0), 0, 0, 0, 0, a, 0), col, { rough: 0.3 });
    };
    const rotor = new THREE.Mesh(merge([blade(0, 0xe02030), blade(180, 0xffe100), paint(tr(blob(0.022, 1), 0, 0.004, 0), 0x19c8ff, { rough: 0.25, metal: 0.5 })]), toyMat(ctx));
    rotor.position.y = 0.094; rotor.castShadow = true;
    return {
      geos: [merge([beanie, brim, stem])], extra: [rotor],
      update: (s) => { rotor.rotation.y += s.dt * (5 + Math.min(Math.abs(s.speed), 8) * 5 + s.active * 40 + (s.airborne ? 25 : 0)); },
    };
  },
  // ---------------------------------------------------------------------------------------- gamer headset
  headset() {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 12; i++) { const a = (-0.5 + i / 12) * Math.PI * 1.02; pts.push([-0.02, -0.25 + Math.cos(a) * 0.282, Math.sin(a) * 0.282]); }
    const band = paint(limb(pts, [0.016, 0.02, 0.026, 0.03, 0.026, 0.02, 0.016], { radial: 8, steps: 24, squash: 2.2 }), 0x15161c, { rough: 0.45 });
    const pad = paint(limb(pts.slice(4, 9).map((p) => [p[0], p[1] - 0.012, p[2]] as [number, number, number]), 0.02, { radial: 8, squash: 2.4 }), 0x2a2d3a, { rough: 0.95 });
    const parts: G[] = [band, pad];
    for (const z of [1, -1]) {
      const cup = tr(lathe([[0, 0.07], [0.07, 0.07], [0.1, 0.05], [0.106, 0.01], [0.09, -0.02], [0, -0.02]], 18), -0.02, -0.27, z * 0.25, z * 90, 0, 0);
      parts.push(paint(cup, 0x1b1c22, { rough: 0.4 }));
      parts.push(paint(tr(new THREE.TorusGeometry(0.078, 0.012, 6, 22), -0.02, -0.27, z * 0.318), z > 0 ? 0x19c8ff : 0xff3d6e, { rough: 0.3, glow: 2.6 }));
      parts.push(paint(tr(new THREE.TorusGeometry(0.092, 0.03, 8, 20), -0.02, -0.27, z * 0.252), 0x33364a, { rough: 0.95 }));
      parts.push(paint(tr(facet(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 6)), -0.02, -0.27, z * 0.322, 90, 0, 0), 0x9b5de5, { rough: 0.3, glow: 1.6 }));
    }
    // microphone on the camera side, far too close to the mouth
    parts.push(paint(limb([[0.0, -0.3, 0.33], [0.1, -0.36, 0.32], [0.2, -0.36, 0.24], [0.26, -0.34, 0.13]], 0.009, { radial: 6, steps: 12 }), 0x15161c, { rough: 0.4 }));
    parts.push(paint(tr(blob(0.034, 1, 0.1, 2), 0.27, -0.336, 0.11), 0x3a3d4c, { rough: 1 }));
    parts.push(paint(tr(blob(0.008, 1), 0.245, -0.345, 0.165), 0xff2a3d, { rough: 0.3, glow: 3 }));
    return { geos: [merge(parts)] };
  },
  // ---------------------------------------------------------------------------------------- bucket
  bucket(ctx) {
    const y0 = seat(0.178);
    const body = lathe([[0.19, -0.03], [0.2, -0.026], [0.2, -0.012], [0.19, -0.008], [0.186, 0.05], [0.19, 0.056], [0.184, 0.062], [0.165, 0.2], [0.17, 0.206], [0.162, 0.212], [0.155, 0.27], [0.14, 0.282], [0, 0.276]], 26);
    warp(body, (p) => {
      const d = Math.hypot(p.x - 0.17, p.y - 0.15, p.z - 0.06); if (d < 0.11) { const k = (1 - d / 0.11) ** 2 * 0.04; p.x -= k; }
      const d2 = Math.hypot(p.x + 0.1, p.y - 0.22, p.z + 0.12); if (d2 < 0.09) { const k = (1 - d2 / 0.09) ** 2 * 0.03; p.x += k * 0.6; p.z += k * 0.7; p.y -= k * 0.4; }
    });
    const steel = tint(paint(body, 0xaab4c2, { rough: 0.32, metal: 0.95 }), (x, y, z, c) => {
      c.multiplyScalar(0.78 + 0.22 * Math.sin(Math.atan2(z, x) * 9 + y * 30) * Math.sin(y * 70 + x * 20));
      if (y < 0.03 && Math.sin(Math.atan2(z, x) * 5 + 1) > 0.5) c.lerp(C(0x8a4a22), 0.55); // rust at the rim
    });
    const ears = paint(merge([tr(rbox(0.02, 0.04, 0.04, 0.006), 0, 0.03, 0.196), tr(rbox(0.02, 0.04, 0.04, 0.006), 0, 0.03, -0.196)]), 0x7d8794, { rough: 0.4, metal: 1 });
    const hp: [number, number, number][] = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; hp.push([-0.05 - Math.sin(a) * 0.19, 0.03 - Math.sin(a) * 0.05, Math.cos(a) * 0.2]); }
    const handle = paint(merge([limb(hp, 0.007, { radial: 5, steps: 20 }), tr(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 8), -0.24, -0.02, 0, 90, 0, 0)]), 0x5a626e, { rough: 0.45, metal: 0.9 });
    tint(handle, (x, _y, _z, c) => { if (x < -0.22) c.set(0x7a4a2a); });
    const sticker = new THREE.Mesh(tr(new THREE.PlaneGeometry(0.15, 0.085), 0.0, 0.125 + y0, 0.181, -6, 0, 0), label(ctx, 220, 124, (g) => {
      g.fillStyle = '#e3000f'; g.fillRect(0, 0, 220, 124); g.fillStyle = '#ffe100'; g.font = 'bold italic 40px Arial'; g.textAlign = 'center';
      g.fillText('-70%', 110, 50); g.fillStyle = '#fff'; g.font = 'bold 19px Arial'; g.fillText('SLIGHTLY USED', 110, 82); g.font = 'bold 14px Arial'; g.fillText('(as a toilet)', 110, 104);
    }));
    sticker.rotation.y = 0.5;
    return { geos: [tr(merge([steel, ears, handle]), 0, y0, 0)], extra: [sticker], tilt: [0, 0, 12] };
  },
  // ---------------------------------------------------------------------------------------- rubber duck
  duck() {
    const body = warp(tr(blob(0.115, 3), 0, 0.09, 0, 0, 0, 0, 1.3, 0.88, 1.05), (p) => { if (p.x < -0.08) p.y += (-0.08 - p.x) * 0.9; });
    const head = tr(blob(0.078, 3), 0.085, 0.215, 0);
    const wing = (z: number) => tr(blob(0.06, 2), -0.02, 0.1, z * 0.105, 0, 0, 20, 1.3, 0.75, 0.4);
    const yellow = tint(paint(merge([body, head, wing(1), wing(-1)]), 0xffd21c, { rough: 0.22 }), (_x, y, _z, c) => { c.lerp(C(0xff9a1c), Math.max(0, 0.06 - y) * 4); });
    const beak = paint(merge([tr(blob(0.04, 2), 0.16, 0.208, 0, 0, 0, -8, 1.25, 0.3, 1.05), tr(blob(0.034, 2), 0.155, 0.19, 0, 0, 0, 10, 1.15, 0.26, 0.95)]), 0xff6a10, { rough: 0.3 });
    const eyes = paint(merge([tr(blob(0.018, 1), 0.135, 0.245, 0.045), tr(blob(0.018, 1), 0.135, 0.245, -0.045)]), 0x15161c, { rough: 0.15 });
    const glint = paint(merge([tr(blob(0.006, 1), 0.148, 0.252, 0.05), tr(blob(0.006, 1), 0.148, 0.252, -0.04)]), 0xffffff, { rough: 0.2, glow: 1.2 });
    // angry brows, it has seen things
    const brows = paint(merge([tr(rbox(0.012, 0.012, 0.05, 0.004), 0.142, 0.272, 0.04, 28, 0, 0), tr(rbox(0.012, 0.012, 0.05, 0.004), 0.142, 0.272, -0.04, -28, 0, 0)]), 0x8a5a10, { rough: 0.6 });
    return {
      geos: [tr(merge([yellow, beak, eyes, glint, brows]), 0, -0.012, 0)],
      update: (s, o) => { o.rotation.z = Math.sin(s.time * 3.1) * 0.06 - Math.max(-0.2, Math.min(0.2, s.speed * 0.03)); o.rotation.x = Math.sin(s.time * 2.3) * 0.05; o.scale.y = 1 + Math.sin(s.time * 6.2) * 0.025; },
    };
  },
};

/** Build a hat. 'none' gives an empty object. */
export function buildHat(ctx: BuildCtx, id: HatId): PartModel {
  const object = new THREE.Group();
  const make = id === 'none' ? null : HATS[id];
  if (!make) return { object };
  const h = make(ctx);
  // tilting slides the hat around the skull: the pivot is the centre of the head
  const pivot = new THREE.Group(), inner = new THREE.Group(), tm = toyMat(ctx);
  pivot.position.y = -HR; inner.position.y = HR;
  for (const g of h.geos) {
    const m = new THREE.Mesh(g, tm);
    m.castShadow = true; m.receiveShadow = true;
    inner.add(m);
  }
  for (const e of h.extra ?? []) inner.add(e);
  if (h.tilt) pivot.rotation.set(h.tilt[0] * Math.PI / 180, h.tilt[1] * Math.PI / 180, h.tilt[2] * Math.PI / 180);
  pivot.add(inner);
  object.add(pivot);
  const up = h.update;
  return up ? { object, update: (s) => up(s, object) } : { object };
}
