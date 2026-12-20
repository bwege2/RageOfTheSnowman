// Steve (salt shaker with a gaming chair), Günther (snowman in a wine barrel) and Harald (last year's chocolate bunny).
import * as THREE from 'three';
import { sph, type ShellVertex } from '../snow/ball.ts';
import { HAND, card, label, on, patch, signedAz, upright } from '../costumes.ts';
import { blob, lathe, limb, merge, paint, rbox, slab, tint, tr, uvRect, warp, type G } from '../snow/geo.ts';
import { D, TAU, bare, fist, inner, lerp, noNose, noTwigs, sleeve, sstep, type BossDef } from './common.ts';

export type Rect4 = [number, number, number, number];
/** label bent around the Y axis, centred on azimuth az (0 = forward, 90 = camera side) */
export function wrapLabel(R: number, az: number, y: number, w: number, h: number, rect: Rect4, rTop = R, rough = 0.6): G {
  const a = w / R, g = new THREE.CylinderGeometry(rTop, R, h, 10, 1, true, (90 - az) * D - a / 2, a).translate(0, y, 0);
  return uvRect(paint(g, 0xffffff, { rough }), rect[0], rect[1], rect[2], rect[3]);
}
/** ring of small boxes or cylinders around Y */
export const around = (n: number, fn: (a: number, i: number) => G): G[] => Array.from({ length: n }, (_, i) => fn((i / n) * 360, i));

// ---------------------------------------------------------------------------------------------------------- Steve
export const steve: BossDef = (b) => ({
  spec: {
    dims: { baseR: 0.42, midR: 0.42, headR: 0.26, upperArm: 0.35, foreArm: 0.35 }, shoulder: [0.24, 0.86], buttons: 0, scarf: false, leaf: false,
    face: {
      pupil: 0x9dff4a, brow: 0x14161e, bushy: true, browThick: 1.35, browScale: 1, bags: 0x5b5f86, lips: 0x4b5260, mouthScale: 1.1,
      faces: {
        neutral: { e: { top: 0.2, tilt: 0.22, bot: -0.75, ps: 0.3 }, b: { a: 20, y: -0.004 }, m: { w: 0.7, curve: -0.5, skew: 0.35 } },
        smug: { e: { top: 0.1, tilt: 0.1 }, b: { a: 6, y: 0.016 }, m: { w: 0.8, curve: 0.6, skew: 0.7, open: 0.02, tu: 1 } },
      },
    },
  },
  build(k) {
    bare(k, 'base', 'mid', 'head');
    b.after((m) => { noTwigs(m); noNose(m); });
    const tex = k.atlas((g) => {
      g.fillStyle = '#f7f9ff'; g.fillRect(8, 8, 300, 190); g.strokeStyle = '#10131c'; g.lineWidth = 9; g.strokeRect(16, 16, 284, 174);
      label(g, 24, 22, 268, 104, ['SALT'], { fg: '#10131c' }); label(g, 24, 122, 268, 34, ['EXTRA SALTY'], { fg: '#e3122b' }); label(g, 24, 154, 268, 30, ['0 % skill, 100 % lag'], { fg: '#10131c' });
      label(g, 324, 8, 180, 96, ['0 FRIENDS', 'ONLINE'], { bg: '#23a55a', fg: '#fff', rot: -3 });
      label(g, 324, 116, 180, 80, ['GIT GUD'], { bg: '#ffe100', fg: '#111' });
      g.fillStyle = '#0d1016'; g.fillRect(8, 212, 250, 200); label(g, 8, 220, 250, 110, ['RAGE'], { fg: '#9dff4a' }); label(g, 8, 322, 250, 40, ['ENERGY (LEGAL)'], { fg: '#fff' }); label(g, 8, 362, 250, 40, ['900 mg of everything'], { fg: '#9dff4a' });
      label(g, 270, 212, 234, 120, ['TILT'], { bg: '#e3122b', fg: '#fff' });
      label(g, 270, 344, 234, 100, ["IT'S THE", 'CONTROLLER'], { bg: '#fff', fg: '#111', font: HAND, rot: 2 });
    });
    const black = 0x15171f, red = 0xe3122b, steel = { rough: 0.2, metal: 1 };
    // ---- the chair: star base, casters, gas lift, seat
    const f = -0.401, chair: G[] = [];
    for (const g of around(5, (a) => merge([
      paint(tr(rbox(0.33, 0.042, 0.06, 0.015), 0.19, f + 0.105, 0, 0, 0, -5), 0x2a2d38, { rough: 0.45 }),
      paint(tr(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 14), 0.35, f + 0.05, 0.022, 90, 0, 0), black, { rough: 0.5 }), paint(tr(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 14), 0.35, f + 0.05, -0.022, 90, 0, 0), black, { rough: 0.5 }),
      paint(tr(new THREE.CylinderGeometry(0.02, 0.02, 0.076, 8), 0.35, f + 0.05, 0, 90, 0, 0), red, { rough: 0.4 })].map((x) => tr(x, 0, 0, 0, 0, a + 18, 0))))) chair.push(g);
    chair.push(paint(tr(new THREE.CylinderGeometry(0.036, 0.036, 0.26, 14), 0, f + 0.23, 0), 0xc9d2de, steel), paint(tr(new THREE.CylinderGeometry(0.058, 0.066, 0.14, 14), 0, f + 0.16, 0), black, { rough: 0.5 }));
    const seat = warp(rbox(0.74, 0.15, 0.82, 0.06), (p) => { const e = sstep(0.34, 0.4, Math.abs(p.z)); p.y += e * 0.05 * (p.y > 0 ? 1 : 0.3) - 0.02 * sstep(0, 0.33, p.x) * (p.y > 0 ? 1 : 0); });
    chair.push(tint(paint(tr(seat, 0.02, 0.005, 0), black, { rough: 0.55 }), (_x, _y, z, c) => { if (Math.abs(z) > 0.35) c.set(red); }));
    for (const s of [1, -1]) chair.push(paint(tr(rbox(0.05, 0.28, 0.035, 0.012), -0.06, 0.12, s * 0.43, 0, 0, 6), 0x2a2d38, { rough: 0.4 }), paint(tr(rbox(0.3, 0.05, 0.1, 0.022), 0.02, 0.27, s * 0.435), black, { rough: 0.6 }));
    const cm = k.add('base', chair);
    // the can in its holder, and its friends
    const can = (x: number, y: number, z: number, rz: number): G[] => [uvRect(paint(tr(new THREE.CylinderGeometry(0.045, 0.045, 0.13, 16, 1, true), x, y, z, 0, 30, rz), 0xffffff, { rough: 0.25 }), 8, 212, 250, 200), paint(tr(lathe([[0, -0.072], [0.034, -0.072], [0.045, -0.064]], 16), x, y, z, 0, 0, rz), 0xb9c4d2, steel), paint(tr(lathe([[0.045, 0.064], [0.036, 0.074], [0, 0.07]], 16), x, y, z, 0, 0, rz), 0xb9c4d2, steel)];
    const cans = k.add('base', [...can(0.24, 0.28, 0.475, 0), paint(tr(new THREE.TorusGeometry(0.052, 0.009, 6, 18), 0.24, 0.25, 0.475, 90, 0, 0), black, { rough: 0.4 }), ...can(0.3, f + 0.047, 0.33, 90), ...can(-0.34, f + 0.047, 0.3, 90)], { map: tex });
    upright(k, cm); upright(k, cans);
    // ---- backrest: goes with the body
    const sh = new THREE.Shape(); sh.moveTo(-0.29, -0.5); sh.bezierCurveTo(-0.37, -0.2, -0.4, 0.05, -0.36, 0.3); sh.bezierCurveTo(-0.33, 0.44, -0.24, 0.5, -0.24, 0.62); sh.bezierCurveTo(-0.23, 0.8, -0.12, 0.84, 0, 0.84);
    sh.bezierCurveTo(0.12, 0.84, 0.23, 0.8, 0.24, 0.62); sh.bezierCurveTo(0.24, 0.5, 0.33, 0.44, 0.36, 0.3); sh.bezierCurveTo(0.4, 0.05, 0.37, -0.2, 0.29, -0.5); sh.closePath();
    const back: G[] = [paint(tr(slab(sh, 0.11, 0.03, 10), -0.37, 0, 0, 0, 90, 4), black, { rough: 0.55 })];
    for (const s of [1, -1]) {
      const w = new THREE.Shape(); w.moveTo(s * 0.21, -0.44); w.bezierCurveTo(s * 0.28, -0.2, s * 0.31, 0.05, s * 0.28, 0.28); w.bezierCurveTo(s * 0.26, 0.4, s * 0.17, 0.46, s * 0.17, 0.6); w.lineTo(s * 0.2, 0.62); w.bezierCurveTo(s * 0.21, 0.5, s * 0.31, 0.42, s * 0.335, 0.28); w.bezierCurveTo(s * 0.37, 0.05, s * 0.345, -0.2, s * 0.27, -0.46); w.closePath();
      back.push(paint(tr(slab(w, 0.15, 0.02, 8), -0.365, 0, 0, 0, 90, 4), red, { rough: 0.5 }));
    }
    back.push(paint(tr(rbox(0.07, 0.16, 0.26, 0.03), -0.3, 0.64, 0), red, { rough: 0.7 }));
    k.add('mid', back);
    k.add('mid', [uvRect(paint(tr(new THREE.PlaneGeometry(0.3, 0.15), -0.452, 0.36, 0, 0, -90, 0), 0xffffff, { rough: 0.6 }), 270, 212, 234, 120)], { map: tex, shadow: false });
    // ---- the shaker: salt, glass, edges, label, collar
    const salt = warp(lathe([[0, -0.53], [0.27, -0.53], [0.302, -0.48], [0.3, -0.1], [0.288, 0.12], [0.2, 0.19], [0, 0.23]], 30), (p) => { if (p.y > 0.08) p.y += 0.035 * Math.sin(p.x * 17 + 1) * Math.cos(p.z * 13); });
    k.add('mid', tint(paint(salt, 0xeef4ff, { rough: 0.95, glow: 0.07 }), (x, y, z, c) => { const n = Math.sin(x * 211 + y * 97) * Math.sin(z * 173 + y * 131); c.multiplyScalar(n > 0.55 ? 1.12 : n < -0.6 ? 0.82 : 0.97); }));
    const shape: [number, number][] = [[0.02, -0.565], [0.3, -0.565], [0.338, -0.52], [0.342, -0.46], [0.33, -0.1], [0.3, 0.2], [0.268, 0.33], [0.262, 0.4]];
    const glass = new THREE.MeshStandardMaterial({ color: 0xa8d8ff, transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0.1, envMapIntensity: 3, depthWrite: false, flatShading: true });
    b.mesh(inner(k, 'mid'), lathe(shape, 10), glass);
    const edges: G[] = around(10, (a) => tr(limb(shape.slice(2).map((p) => [p[0] * 1.004, p[1], 0] as const), 0.0065, { radial: 4, steps: 12 }), 0, 0, 0, 0, a, 0));
    k.add('mid', [paint(merge(edges), 0xb9e2f8, { rough: 0.1, glow: 0.12 }), paint(lathe([[0.31, -0.585], [0.35, -0.57], [0.352, -0.535], [0.335, -0.525]], 30), 0xcfeaff, { rough: 0.1, glow: 0.12 })], { shadow: false });
    k.add('mid', [wrapLabel(0.341, 46, -0.14, 0.43, 0.27, [8, 8, 300, 190], 0.329), tr(wrapLabel(0.342, 118, -0.36, 0.2, 0.105, [324, 8, 180, 96]), 0, 0, 0), tr(wrapLabel(0.315, 108, 0.12, 0.17, 0.076, [324, 116, 180, 80]), 0, 0, 0, 0, 0, 5)], { map: tex, shadow: false });
    const clamp = [paint(lathe([[0.305, 0.06], [0.327, 0.065], [0.325, 0.135], [0.3, 0.14]], 30), 0xaab4c2, steel)];
    for (const s of [1, -1]) clamp.push(paint(tr(blob(0.066, 2), 0, 0.1, s * 0.35), 0x30343f, { rough: 0.35, metal: 0.6 }));
    k.add('mid', clamp);
    // ---- the cap is his head
    const R = 0.262, chrome = { rough: 0.24, metal: 0.72, glow: 0.05 };
    const dome: [number, number][] = [[0, R], ...Array.from({ length: 13 }, (_, i): [number, number] => { const e = (84 - i * 11.4) * D; return [Math.cos(e) * R, Math.sin(e) * R]; })];
    const head: G[] = [paint(lathe(dome.reverse(), 34), 0xe4ebf4, chrome)];
    const knurl = warp(lathe([[0.16, -0.195], [0.262, -0.2], [0.284, -0.215], [0.29, -0.35], [0.27, -0.365], [0.2, -0.365]], 72), (p) => { if (p.y < -0.21 && p.y > -0.355) { const a = Math.atan2(p.z, p.x), w = Math.round((a / TAU) * 72) % 2 ? 1 : 0.955; p.x *= w; p.z *= w; } });
    head.push(paint(knurl, 0xc4cedb, { rough: 0.3, metal: 0.75, glow: 0.04 }));
    const hole = (az: number, el: number) => head.push(on(merge([paint(tr(new THREE.CylinderGeometry(0.019, 0.019, 0.006, 12), 0, 0, 0, 90, 0, 0), 0x07080c, { rough: 0.9 }), paint(new THREE.TorusGeometry(0.021, 0.004, 5, 14), 0x8b96a6, chrome)]), R, az, el, 0.002));
    hole(0, 89); for (let i = 0; i < 6; i++) hole(i * 60 + 15, 72); for (let i = 0; i < 11; i++) hole(i * 32.7, 55);
    k.add('head', head);
    // a few grains on the cap
    k.add('head', paint(merge(Array.from({ length: 16 }, (_, i) => on(rbox(0.013, 0.013, 0.013, 0.002), R, i * 97, 50 + (i * 23) % 36, 0.005, i * 40))), 0xffffff, { rough: 0.6, glow: 0.2 }), { shadow: false });
    // headset
    const set: G[] = [paint(limb(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [-0.02, Math.sin(a) * 0.315 + 0.01, Math.cos(a) * 0.305] as const; }), [0.018, 0.024, 0.03, 0.024, 0.018], { radial: 8, squash: 0.6 }), black, { rough: 0.45 })];
    for (const s of [1, -1]) set.push(paint(tr(lathe([[0, -0.035], [0.085, -0.035], [0.1, -0.02], [0.1, 0.02], [0.075, 0.04], [0, 0.04]], 20), -0.01, 0.0, s * 0.285, s * 90, 0, 0), black, { rough: 0.4 }), paint(tr(new THREE.TorusGeometry(0.083, 0.026, 8, 20), -0.01, 0, s * 0.252), 0x272a35, { rough: 0.9 }));
    set.push(paint(limb([[0.03, -0.05, 0.3], [0.13, -0.15, 0.29], [0.23, -0.19, 0.2]], 0.011, { radial: 6 }), black, { rough: 0.4 }), paint(tr(blob(0.034, 2, 0.06), 0.245, -0.19, 0.185), 0x22242c, { rough: 1 }));
    k.add('head', set);
    // ---- arms: braided cables with light rings
    const cable = (len: number): G => merge([paint(limb([[0, 0, 0], [0.012, len * 0.5, 0.008], [0, len, 0]], [0.052, 0.044, 0.048], { radial: 9, steps: 14 }), 0x1b1e28, { rough: 0.6 }), ...Array.from({ length: 5 }, (_, i) => paint(tr(new THREE.TorusGeometry(0.05, 0.007, 5, 14), 0.006, len * (0.14 + i * 0.18), 0.003, 90, 0, 0), 0x3a3f50, { rough: 0.5 }))]);
    for (const s of ['L', 'R'] as const) { k.add(`upper${s}`, cable(0.35)); k.add(`fore${s}`, cable(0.35)); k.add(`hand${s}`, merge([fist(0xf6f8ff, 0.08), paint(tr(lathe([[0.04, -0.05], [0.066, -0.04], [0.062, 0.0], [0.05, 0.01]], 14), 0, 0, 0), red, { rough: 0.6 })])); }
    // ---- everything RGB
    const rgb = b.lamp(0xffffff), rings: G[] = [];
    const glowAt = (p: THREE.Object3D, g: G) => b.mesh(p, g, rgb);
    const strip = glowAt(inner(k, 'base'), merge([tr(rbox(0.56, 0.016, 0.012, 0.004), 0.02, -0.072, 0.395), tr(rbox(0.56, 0.016, 0.012, 0.004), 0.02, -0.072, -0.395), tr(rbox(0.012, 0.016, 0.64, 0.004), 0.372, -0.072, 0), tr(new THREE.TorusGeometry(0.07, 0.008, 5, 22), 0, f + 0.24, 0, 90, 0, 0)])); upright(k, strip);
    for (const s of [1, -1]) rings.push(tr(new THREE.TorusGeometry(0.062, 0.0095, 6, 24), -0.01, 0, s * 0.327));
    glowAt(inner(k, 'head'), merge(rings));
    glowAt(inner(k, 'mid'), merge([1, -1].map((s) => tr(limb([[-0.33, -0.42, s * 0.3], [-0.34, -0.1, s * 0.365], [-0.335, 0.26, s * 0.345], [-0.33, 0.44, s * 0.255]], 0.009, { radial: 5 }), 0, 0, 0))));
    k.onUpdate((_dt, t) => { const h = (t * 0.22) % 1; rgb.color.setHSL(h, 1, 0.5).multiplyScalar(2.1); });
  },
});

// ---------------------------------------------------------------------------------------------------------- Günther
export const guenther: BossDef = (b) => ({
  spec: {
    dims: { baseR: 0.45, midR: 0.41, headR: 0.27, upperArm: 0.34, foreArm: 0.34 }, stretch: { mid: [1.08, 0.98, 1.12] }, shoulder: [0.3, 0.98], armThick: 1.5, buttons: 0, scarf: false, leaf: false,
    face: {
      pupil: 0xffc04a, brow: 0x7a3814, browThick: 2, browScale: 1.12, blush: 0xff4a3a, bags: 0x9a7aa8, mouthScale: 1.15,
      all: { eL: { top: 0.16, tilt: -0.1, px: 0.05 }, eR: { top: 0.42, tilt: -0.16, px: 0.34, py: 0.1 } },
      faces: { neutral: { m: { w: 0.9, curve: 0.7, open: 0.04, tu: 1, wob: 0.5, skew: 0.3 }, bL: { a: -8, y: 0.02 }, bR: { a: -16, y: 0.004 } }, grin: { m: { w: 1.1, curve: 0.9, open: 0.09, tu: 1, tl: 0.6, wob: 0.3 } } },
    },
  },
  build(k) {
    bare(k, 'base');
    b.after(noNose);
    const mid = k.ball.mid, head = k.ball.head;
    const tex = k.atlas((g) => {
      label(g, 8, 8, 330, 190, ['MULLED WINE', '80 % VOL.', 'VINTAGE: TUESDAY'], { fg: '#2a1208' });
      g.fillStyle = '#fff'; g.fillRect(350, 8, 154, 190); g.fillStyle = '#d8202c'; for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(350 + i * 25.7, 8 + j * 23.8, 25.7, 23.8);
      label(g, 8, 210, 300, 150, ["GÜNTHER'S", 'GLÜHWEIN', 'OPEN SINCE BREAKFAST'], { bg: '#fff6dc', fg: '#7a1418', border: '#7a1418' });
      label(g, 320, 210, 184, 120, ['NO REFUNDS', 'ON LOST', 'DIGNITY'], { bg: '#ffe100', fg: '#111', rot: -2 });
    });
    // ---- the barrel he wears
    const wood = lathe([[0, -0.43], [0.34, -0.43], [0.36, -0.415], [0.43, -0.22], [0.457, 0], [0.435, 0.2], [0.392, 0.34], [0.38, 0.385], [0.352, 0.385], [0.345, 0.33], [0, 0.33]], 54);
    const barrel: G[] = [tint(paint(wood, 0x8d5a2e, { rough: 0.78 }), (x, y, z, c) => {
      const a = (Math.atan2(z, x) / TAU + 0.5) * 18, n = Math.round(a * 3) % 3, s = Math.floor(a + 0.01);
      c.multiplyScalar((0.82 + 0.26 * Math.abs(Math.sin(s * 12.9))) * (n === 0 ? 0.42 : 1) * (0.94 + 0.08 * Math.sin(y * 70 + s)));
      if (y > 0.32 && Math.hypot(x, z) < 0.35) c.set(0x7a0f1f);
    })];
    const hoop = (y: number, r0: number, r1: number) => paint(lathe([[r0 - 0.01, y - 0.03], [r0 + 0.012, y - 0.028], [r1 + 0.012, y + 0.028], [r1 - 0.01, y + 0.03]], 40), 0x4a4e58, { rough: 0.42, metal: 0.85 });
    barrel.push(hoop(-0.33, 0.392, 0.412), hoop(-0.15, 0.442, 0.45), hoop(0.14, 0.452, 0.442), hoop(0.29, 0.41, 0.398));
    for (let i = 0; i < 4; i++) barrel.push(paint(on(blob(0.016, 1), 0.452, 30 + i * 90, 0, 0.0), 0xd9a54a, { rough: 0.3, metal: 1 }));
    // brass tap with the last drop
    const brass = { rough: 0.24, metal: 1 };
    barrel.push(...[paint(tr(new THREE.CylinderGeometry(0.022, 0.026, 0.15, 10), 0.5, -0.1, 0, 0, 0, 90), 0xe0a63a, brass), paint(limb([[0.56, -0.1, 0], [0.6, -0.11, 0], [0.605, -0.18, 0]], [0.022, 0.022, 0.018], { radial: 8 }), 0xe0a63a, brass), paint(tr(rbox(0.022, 0.1, 0.022, 0.006), 0.545, -0.035, 0), 0xe0a63a, brass), paint(tr(blob(0.034, 2), 0.545, 0.025, 0, 0, 0, 0, 1, 0.8, 1.5), 0xd8202c, { rough: 0.35 })].map((g) => tr(g, 0, 0, 0, 0, -42, 0)));
    const bm = k.add('base', barrel), bl = k.add('base', [wrapLabel(0.4635, 88, 0.0, 0.46, 0.2, [8, 8, 330, 190]), wrapLabel(0.4635, 10, 0.02, 0.2, 0.13, [320, 210, 184, 120])], { map: tex, shadow: false });
    upright(k, bm); upright(k, bl);
    const drop = b.mesh(inner(k, 'base'), blob(0.02, 1), new THREE.MeshStandardMaterial({ color: 0xa01028, roughness: 0.1, emissive: 0x400008 })); drop.visible = true;
    k.onUpdate((_dt, t) => { const u = (t * 0.55) % 1, q = k.body.base.quaternion; _p.set(Math.cos(42 * D) * 0.605, -0.19 - Math.max(0, u - 0.45) ** 2 * 0.9, Math.sin(42 * D) * 0.605).applyQuaternion(_q.copy(q).invert()); drop.position.copy(_p); drop.scale.setScalar(u < 0.45 ? 0.3 + u * 1.5 : u < 0.97 ? 1 : 0); });
    // ---- apron and braces
    patch(k.shell('mid'), -62, 98, -58, 20, 26, 12, (_a, _e, o) => { o.h = 0.02; o.rough = 0.85; }, [504, 8, -154, 190]);
    patch(k.shell('mid'), -8, 60, -24, 9, 14, 8, (_a, _e, o) => { o.h = 0.026; o.rough = 0.85; }, [308, 210, -300, 150]);
    for (const s of [1, -1]) k.shell('mid').grid(22, 2, (u, v, o) => { const th = (-8 + 196 * u) * D; o.dir.set(Math.cos(th), Math.sin(th), s * (0.52 + (v - 0.5) * 0.17)); o.h = 0.024; o.color.set(Math.abs(v - 0.5) > 0.4 ? 0x3c2212 : 0x6b4020); o.rough = 0.7; }, { flip: s > 0 });
    k.shell('mid').band(-12, -3, 0.016, 0xfff6dc, { rough: 0.9 }, 44);
    k.add('mid', [...[1, -1].map((s) => paint(on(rbox(0.07, 0.07, 0.02, 0.008), mid, s * 33, 12, 0.03), 0xd9a54a, brass)), ...[0, 1].map((i) => paint(on(blob(0.022, 1), mid, -6 + i * 66, 13, 0.024), 0xf6e6c0, { rough: 0.5 }))]);
    // ---- head: the nose, a proper moustache, a hat that has seen things
    const noseMat = new THREE.MeshStandardMaterial({ color: 0xe01f1f, roughness: 0.3, emissive: 0xff2010, emissiveIntensity: 0.25 });
    const nose = b.mesh(inner(k, 'head'), tr(blob(0.074, 3, 0.08, 3), 0, 0, 0, 0, 0, 0, 1.06, 0.95, 1), noseMat, true); nose.position.set(0.3, -0.015, 0);
    k.add('head', [1, -1].flatMap((s) => [paint(limb([[0.285, -0.07, s * 0.005], [0.285, -0.092, s * 0.085], [0.225, -0.1, s * 0.185], [0.18, -0.05, s * 0.285], [0.2, 0.03, s * 0.3], [0.215, 0.02, s * 0.262]], [0.03, 0.06, 0.052, 0.027, 0.014, 0.005], { radial: 9, steps: 22 }), 0xc0622a, { rough: 0.95 })]).map((g) => tint(g, (x, y, z, c) => { c.multiplyScalar(0.8 + 0.35 * Math.sin(z * 90 + y * 60 + x * 30)); })));
    const felt = { rough: 0.95 }, hat: G[] = [];
    const brim = warp(lathe([[0.17, 0], [0.29, -0.006], [0.315, 0.012], [0.29, 0.016], [0.17, 0.02]], 32), (p) => { const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z); if (r > 0.2) p.y += 0.04 * Math.cos(a * 2) + 0.012 * Math.sin(a * 5); });
    hat.push(paint(brim, 0x2f5d38, felt), tint(paint(warp(lathe([[0.2, 0.0], [0.19, 0.07], [0.165, 0.15], [0.14, 0.175], [0.08, 0.17], [0, 0.155]], 26), (p) => { p.x *= 1 + 0.1 * p.y; if (p.y > 0.12) p.y -= 0.03 * Math.exp(-((p.z / 0.05) ** 2)); }), 0x376b41, felt), (x, _y, z, c) => { c.multiplyScalar(0.92 + 0.1 * Math.sin(x * 70) * Math.sin(z * 61)); }));
    hat.push(paint(lathe([[0.204, 0.012], [0.206, 0.02], [0.2, 0.05], [0.194, 0.052]], 26), 0xc9a24a, { rough: 0.6 }));
    for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.012 + (i % 4) * 0.008; hat.push(paint(limb([[-0.09, 0.05, 0.18], [-0.1 + Math.cos(a) * r, 0.16, 0.195 + Math.sin(a) * r], [-0.115 + Math.cos(a) * r * 3.2, 0.3 - (i % 3) * 0.02, 0.2 + Math.sin(a) * r * 3]], [0.007, 0.01, 0.003], { radial: 5, steps: 5 }), i % 3 ? 0x4b3826 : 0xd9c8a4, { rough: 0.9 })); }
    hat.push(paint(tr(blob(0.026, 1), -0.09, 0.055, 0.185), 0xd9a54a, brass));
    const tilt = (g: G): G => tr(g, -0.02, 0.185, 0.015, 9, 0, 7), hats = k.add('head', hat.map(tilt));
    // fairy lights around the brim, two circuits
    const cols = [0xff3a2a, 0xffc93c, 0x3dff6a, 0x35b8ff, 0xff5ad0], lamps = [0, 1].map((c) => { const gs: G[] = []; for (let i = c; i < 14; i += 2) { const a = (i / 14) * TAU; const g = tr(blob(0.019, 1), Math.cos(a) * 0.27, 0.035 + 0.045 * Math.cos(a * 2), Math.sin(a) * 0.27, 0, 0, 0, 1, 1.35, 1), n = g.attributes.position.count, cc = new THREE.Color(cols[i % 5]), arr = new Float32Array(n * 3); for (let j = 0; j < n; j++) arr.set([cc.r, cc.g, cc.b], j * 3); g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); gs.push(tilt(g)); }
      const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.toneMapped = false; b.mesh(hats, merge(gs), m); return m; });
    k.add('head', [tilt(paint(limb(Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * TAU; return [Math.cos(a) * 0.272, 0.022 + 0.045 * Math.cos(a * 2) + (i % 2) * 0.006, Math.sin(a) * 0.272] as const; }), 0.005, { radial: 4, steps: 42 }), 0x14301c, { rough: 0.6 }))], { shadow: false });
    // ---- how drunk is he
    let want = 0, now = 0; const data = k.body.root.userData as Record<string, unknown>; data.setDrunk = (n: number) => { want = Math.min(1, Math.max(0, n)); };
    k.onUpdate((dt, t) => {
      now += (want - now) * Math.min(1, dt * 3); noseMat.emissiveIntensity = 0.25 + now * (1.6 + 0.8 * Math.sin(t * 5)); nose.scale.setScalar(1 + now * 0.22 + now * 0.04 * Math.sin(t * 9));
      const s = Math.floor(t * (1.6 + now * 5)) % 2; lamps[0].color.setScalar(s ? 2.4 : 0.35); lamps[1].color.setScalar(s ? 0.35 : 2.4);
      hats.rotation.x = now * 0.16 * Math.sin(t * 2.1); hats.rotation.z = now * 0.1 * Math.sin(t * 1.4);
    });
    void head; void lerp; void signedAz;
  },
});
const _p = new THREE.Vector3(), _q = new THREE.Quaternion();

// ---------------------------------------------------------------------------------------------------------- Harald
const gold = new THREE.Color(0xffbe3a), goldDark = new THREE.Color(0xa05c10);
/** triangle wave: flat facets with sharp creases */
const tri = (u: number) => Math.abs(u - Math.floor(u) - 0.5) * 4 - 1;
/** crumpled gold foil */
const foil = (o: ShellVertex, az: number, el: number, s: number): void => {
  const { x, y, z } = o.dir, n = tri(x * 1.7 + y * 2.3 + s) * 0.7 + tri(y * 3.1 - z * 2.4 + x * 1.1 + s * 1.7) * 0.6, c2 = tri(z * 4.3 + y * 1.9 - x * 3.7 + s * 0.3); void az; void el;
  o.h = 0.018 + 0.0085 * n + 0.0045 * c2; o.color.copy(gold).lerp(goldDark, Math.min(1, Math.max(0, 0.22 - 0.3 * n - 0.16 * c2))); o.rough = 0.26 + 0.07 * n; o.metal = 0.95; o.glow = 0.1;
};
const foilGeo = (g: G, s = 1): G => tint(paint(g, 0xffbe3a, { rough: 0.28, metal: 0.95, glow: 0.1 }), (x, y, z, c) => { c.copy(gold).lerp(goldDark, Math.max(0, 0.3 - 0.4 * Math.sin(x * 47 + s) * Math.sin(y * 53 + s * 2) - 0.2 * Math.sin(z * 71))); });
export const bunny: BossDef = (b) => ({
  spec: {
    dims: { baseR: 0.36, midR: 0.33, headR: 0.27, upperArm: 0.32, foreArm: 0.33 }, stretch: { base: [1, 1, 1.04], mid: [0.98, 1.04, 0.96] }, shoulder: [0.34, 0.9], buttons: 0, scarf: false, leaf: false,
    snow: { color: 0x7a4524, gloss: 0.9, lumps: 0.5 },
    face: {
      pupil: 0xff6a3a, coal: 0x1a0d08, brow: 0x2c1509, bushy: true, browThick: 1.4, bags: 0xc99a6a, lips: 0x4a2412, teeth: 0xfff3d6, mouthEl: -37, mouthScale: 0.92,
      eyes: [{ az: -33, el: 18, size: 1.06, side: 0, brow: true }, { az: 33, el: 18, size: 1.06, side: 1, brow: true }],
      faces: {
        neutral: { e: { top: 0.02, tilt: -0.06, bot: -0.85, py: -0.1, ps: 0.2 }, b: { a: 8, y: 0.0 }, m: { w: 0.7, curve: -0.35, skew: 0.3 } },
        smug: { e: { top: 0.14, tilt: 0.16 }, b: { a: 12, y: 0.006 }, m: { w: 0.8, curve: 0.5, skew: 0.5, open: 0.02, tu: 1 } },
      },
    },
  },
  build(k) {
    b.after((m) => { noTwigs(m); noNose(m); });
    const mid = k.ball.mid, hr = 0.27, choc = { rough: 0.32 };
    const tex = k.atlas((g) => {
      g.fillStyle = '#e3000f'; g.fillRect(8, 8, 244, 244); g.fillStyle = '#ffe100'; g.beginPath(); for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU, r = i % 2 ? 102 : 90; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill();
      label(g, 34, 62, 188, 84, ['-90 %'], { fg: '#e3000f', rot: -7 }); label(g, 44, 136, 170, 50, ['EASTER', 'LEFTOVER'], { fg: '#111', rot: -7 });
      label(g, 270, 16, 226, 120, ['BEST BEFORE:', 'APRIL'], { bg: '#fff', fg: '#111' });
      label(g, 270, 150, 226, 90, ['MAY CONTAIN', 'TRACES OF ANGER'], { bg: '#fff', fg: '#111' });
    });
    // ---- foil: whole on the body, torn open at the chest and on the belly
    patch(k.shell('base'), 0, 360, -86, 88, 84, 34, (az, el, o) => foil(o, az, el, 1.3));
    const tear = (a: number) => 34 + 10 * Math.sin(a * 0.09) + 7 * Math.sin(a * 0.27 + 1) + 4 * Math.sin(a * 0.71) - 22 * Math.exp(-(((a - 38) / 26) ** 2));
    patch(k.shell('mid'), 0, 360, -88, 0, 84, 28, (az, _e, o, _u, v) => { const a = signedAz(az), el = -88 + (tear(a) + 88) * v; sph(az, el, o.dir); foil(o, az, el, 4.1); if (v > 0.93) o.h += 0.016; });
    // ---- head: chocolate, muzzle, teeth, whiskers
    const face: G[] = [];
    for (const s of [1, -1]) face.push(paint(on(tr(blob(0.084, 3), 0, 0, 0, 0, 0, 0, 1.05, 0.82, 0.7), hr, s * 15, -13, -0.012), 0xa8693a, choc));
    face.push(paint(on(tr(blob(0.036, 2), 0, 0, 0, 0, 0, 0, 1.25, 0.8, 0.9), hr, 0, -3, 0.034), 0xff8fa8, { rough: 0.35 }));
    for (const s of [1, -1]) face.push(tint(paint(on(tr(rbox(0.044, 0.082, 0.02, 0.008), 0, 0, 0, 0, 0, s * 2), hr, s * 5.6, -31, 0.022), 0xfff6dd, { rough: 0.3 }), (_x, _y, _z, c) => c));
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const e = -8 - i * 6; sph(s * 24, e, _p); const p = _p.clone().multiplyScalar(hr + 0.05); face.push(paint(limb([[p.x, p.y, p.z], [p.x * 0.95, p.y + 0.02 - i * 0.02, p.z + s * 0.1], [p.x * 0.72, p.y + 0.02 - i * 0.045, p.z + s * 0.19]], [0.0045, 0.004, 0.0015], { radial: 4, steps: 6 }), 0x2c1509, { rough: 0.6 })); }
    // a crack in the hollow skull
    face.push(paint(limb([[0.02, hr * 0.98, 0.04], [0.07, hr * 0.94, 0.07], [0.09, hr * 0.86, 0.13], [0.13, hr * 0.74, 0.15], [0.12, hr * 0.62, 0.19]], [0.002, 0.007, 0.005, 0.007, 0.002], { radial: 4, steps: 14, straight: true }), 0x1a0c05, { rough: 1 }));
    k.add('head', face);
    // ---- ears: one of them has been tasted
    const ear = (bite: boolean, g = 0): G => {
      const s = new THREE.Shape(), q = 1 - g; s.moveTo(-0.04 * q, g * 0.1); s.bezierCurveTo(-0.11 * q, 0.14, -0.115 * q, 0.28, -0.09 * q, 0.33);
      if (bite) { s.quadraticCurveTo(-0.05, 0.27, -0.03, 0.335); s.quadraticCurveTo(0.004, 0.275, 0.025, 0.35); s.quadraticCurveTo(0.05, 0.3, 0.084 * q, 0.375); }
      else { s.bezierCurveTo(-0.07 * q, 0.44, -0.03 * q, 0.5 * q, 0.005, 0.5 * q); s.bezierCurveTo(0.045 * q, 0.5 * q, 0.08 * q, 0.44, 0.09 * q, 0.36); }
      s.bezierCurveTo(0.11 * q, 0.25, 0.1 * q, 0.12, 0.04 * q, g * 0.1); s.closePath(); return slab(s, g ? 0.02 : 0.07, g ? 0.006 : 0.02, 8);
    };
    const ears: G[] = [];
    for (const s of [1, -1]) {
      const bite = s > 0, put = (g: G) => tr(g, -0.035, hr * 0.8, s * 0.1, s * 12, 52, bite ? -4 : 15);
      ears.push(put(tint(paint(ear(bite), 0x7a4524, choc), (_x, y, _z, c) => { if (y > (bite ? 0.27 : 2)) c.set(0xb57a48); })), put(tr(paint(ear(bite, 0.34), 0xc98a58, { rough: 0.5 }), 0, 0.02, 0.034)));
      ears.push(put(foilGeo(warp(lathe([[0.05, -0.02], [0.085, 0.0], [0.1, 0.06], [0.104, 0.12], [0.095, 0.135]], 18), (p) => { p.z *= 0.62; p.y += p.y > 0.1 ? 0.022 * Math.sin(Math.atan2(p.z, p.x) * 5) : 0; }), s)));
    }
    k.add('head', ears, { double: true });
    // ---- ribbon with bow and bell
    const red = 0xd3122a, silk = { rough: 0.38 }, rib: G[] = [], ny = 0.275;
    rib.push(paint(limb(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return [Math.cos(a) * 0.215, ny + 0.012 * Math.sin(a * 3), Math.sin(a) * 0.215] as const; }), 0.032, { radial: 6, steps: 36, squash: 0.45 }), red, silk));
    const bow = (g: G) => tr(tr(g, 0, 0, 0, 0, 0, 0, 0.8), 0.2, ny - 0.045, 0.14, 0, -36, 0);
    const loop = (s: number) => warp(blob(1, 3), (p) => { const t = (p.z * s + 1) / 2, a = p.y; p.y *= 0.03 + 0.1 * sstep(0, 0.75, t); p.x = p.x * (0.02 + 0.045 * Math.sin(Math.min(1, t * 1.15) * Math.PI)) + 0.012 * Math.sin(a * 7) * (1 - t) + 0.035; p.z = s * t * 0.24; p.y += 0.02 * t; });
    for (const s of [1, -1]) rib.push(bow(tint(paint(loop(s), red, silk), (_x, y, z, c) => { c.multiplyScalar(0.8 + 0.3 * Math.cos(y * 60) * (1 - Math.abs(z) * 3)); })), bow(paint(limb([[0.02, -0.01, s * 0.01], [0.045, -0.1, s * 0.06], [0.03, -0.21, s * 0.085]], [0.022, 0.036, 0.04], { radial: 6, squash: 0.25 }), 0xb00d22, silk)));
    rib.push(bow(paint(tr(blob(0.038, 2), 0.035, 0, 0), red, silk)), bow(paint(tr(blob(0.062, 3), 0.075, -0.075, 0, 0, 0, 0, 1, 0.95, 1), 0xffc93c, { rough: 0.16, metal: 1 })), bow(paint(tr(rbox(0.012, 0.012, 0.085, 0.004), 0.13, -0.095, 0), 0x241204, { rough: 0.9 })), bow(paint(tr(new THREE.TorusGeometry(0.0625, 0.007, 5, 20), 0.075, -0.07, 0, 90, 0, 0), 0xd08a18, { rough: 0.25, metal: 1 })));
    k.add('mid', rib);
    k.add('mid', [on(uvRect(paint(new THREE.CircleGeometry(0.115, 28), 0xffffff, { rough: 0.5 }), 24, 24, 208, 208), mid, 60, -16, 0.045, -4)], { map: tex, double: true });
    // ---- feet and tail stay below him
    const low: G[] = [];
    for (const s of [1, -1]) low.push(foilGeo(tr(warp(blob(0.15, 3), (p) => { p.y *= p.y < 0 ? 0.35 : 0.62; p.x *= 1.35; }), 0.15, -0.285, s * 0.17, 0, s * -9, 0), s), ...[-1, 0, 1].map((i) => paint(tr(blob(0.038, 2), 0.335, -0.275, s * 0.195 + i * 0.05, 0, 0, 0, 1.1, 0.9, 0.9), 0x7a4524, choc)));
    low.push(paint(tr(blob(0.095, 2, 0.12, 5), -0.37, -0.08, 0), 0xfff0d8, { rough: 0.9 }));
    upright(k, k.add('base', low)); upright(k, k.add('base', [on(card(0.17, 0.09, [270, 16, 226, 120]), 0.39, 78, 6, 0.01, 8)], { map: tex, double: true, shadow: false }));
    // ---- arms
    for (const s of ['L', 'R'] as const) { k.add(`upper${s}`, foilGeo(sleeve(0.32, 0.076, 0.062, 0xffbe3a, { folds: 0.12, seed: s === 'L' ? 1 : 4 }), 3)); k.add(`fore${s}`, paint(merge([sleeve(0.33, 0.06, 0.052, 0x7a4524, { folds: 0.03 })]), 0x7a4524, choc)); k.add(`hand${s}`, fist(0x8a5230, 0.08, { rough: 0.32 })); }
  },
});
