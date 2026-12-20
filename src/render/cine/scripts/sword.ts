// "On the Rocks": one cut, a long silence, ice cubes.
import * as THREE from 'three';
import type { CineScript } from '../director.ts';
import { backOut, ball, box, cone, light, mesh, mix, pipe, pop, R, tin, turn } from '../props.ts';

interface Cube { x: number; y: number; z: number; tx: number; ty: number; tz: number; r: number }
const CUBE = 0.165, GX = 0.62;
const s: CineScript = {
  id: 'sword',
  cam: [
    { f: 0, x: 0, y: 0.95, dist: 4.6, yaw: 0, pitch: -3 }, { f: 40, dist: 4, e: 'lin' },
    { f: 41, x: -0.28, y: 1.16, dist: 1.5, yaw: 30, pitch: 0, e: 'cut' }, { f: 57, dist: 1.3, e: 'lin' },
    { f: 58, x: 0.65, y: 1.12, dist: 4.6, yaw: 0, pitch: 0, e: 'cut' }, { f: 98, dist: 4.3, e: 'lin' },
    { f: 99, x: 0.5, y: 1.42, dist: 1.9, yaw: -22, pitch: 0, e: 'cut' }, { f: 140, dist: 1.7, e: 'lin' },
    { f: 141, x: 1.9, y: 1.28, dist: 2.6, yaw: 18, pitch: -2, e: 'cut' }, { f: 166, dist: 2.3, e: 'lin' },
    { f: 167, x: 0.8, y: 1.05, dist: 3.6, yaw: 0, pitch: 0, e: 'cut' }, { f: 182 }, { f: 208, x: 1, y: 1, dist: 3.2 }, { f: 240, dist: 3, e: 'lin' },
  ],
  a: [
    { f: 0, face: 'neutral', p: { rx: -0.1, ry: 0.84, rz: 0.46, rp: 196, lx: 0.16, ly: 0.9, lz: 0.2, lp: 40, lean: 12, twist: -40 } }, { f: 30, face: 'angry', p: { crouch: 0.6, lean: 18 } }, { f: 58, p: { crouch: 0.7 } },
    { f: 60, trail: 'R' }, { f: 64, e: 'in', x: 1.95, trail: 'R', face: 'effort', p: { crouch: 0.5, lean: 20, twist: 60, rx: 0.6, ry: 1.12, rz: 0.1, rp: 10, lx: -0.3, ly: 0.8, lp: 150 } }, { f: 72, p: { rx: 0.66, rp: 4 } }, { f: 98 },
    { f: 141, e: 'cut', base: 'stand', face: 'smug', p: { rx: 0.42, ry: 1.2, rz: 0.36, rp: 96, lx: 0.1, ly: 0.9, lz: 0.2, lp: 180, hturn: 6, lean: 2 } }, { f: 152, p: { rx: 0.36, ry: 1.36, rp: 150 } }, { f: 164, p: { rx: 0.1, ry: 1.05, rp: 196 } }, { f: 172, e: 'in', p: { rx: -0.06, ry: 0.86, rp: 200, hnod: 10 } }, { f: 190, p: { hnod: 4 } },
    { f: 204, e: 'cut', look: -1, face: 'neutral', base: 'stand', p: { rx: 0.1, ry: 0.8, rp: -50, lx: 0.3, ly: 1, hnod: 6 } }, { f: 214, x: 1.42, face: 'grin', p: { lean: 16, hnod: 12, lx: 0.4, ly: 1.1, lp: 40 } }, { f: 218, face: 'smug', p: { hsq: 0.08, hx: 0.03 } }, { f: 224, p: { hsq: -0.02 } }, { f: 230, p: { hsq: 0.08 } }, { f: 240, face: 'grin', p: { hsq: 0, hturn: 50, lean: 6 } },
  ],
  d: [
    { f: 0, face: 'neutral' }, { f: 41, face: 'angry', p: { crouch: 0.3 } }, { f: 64, e: 'cut', base: 'stand', face: 'shock', p: { lean: -3 } }, { f: 98 },
    { f: 99, e: 'cut', face: 'shock', p: { lean: 0, hturn: 10, lx: 0.2, ly: 0.9, rx: 0.16, ry: 0.86 } }, { f: 108, p: { hnod: 24 } }, { f: 116, p: { hnod: 20, hturn: 40, lx: 0.1, ly: 1.1 } }, { f: 122, face: 'smug', p: { hnod: -6, hturn: 20, lx: 0.4, ly: 1.1 } }, { f: 140, face: 'grin', p: { htilt: 10, lean: -6 } },
    { f: 167, e: 'cut', face: 'grin', p: { lean: -4, hturn: 24 } }, { f: 172, e: 'cut', visible: false }, { f: 240 },
  ],
  setup(k) {
    const list: Cube[] = [], size = k.victim.body.dims.headY / 1.5;
    for (const [cy, r] of [[0.42, 0.4], [1.02, 0.3], [1.5, 0.23]]) for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) { const a = x * CUBE * 1.02, b = y * CUBE * 1.02, c = z * CUBE * 1.02; if (Math.hypot(a, b, c) < r + 0.02) list.push({ x: a * size, y: Math.max(0.09, cy + b) * size, z: c * size, tx: 0, ty: 0, tz: 0, r: R(list.length) }); }
    list.sort((a, b) => a.y - b.y); list.splice(84);
    list.forEach((c, i) => { const a = i * 2.4, q = i % 7 === 0 ? 0.02 : 0.2 + 0.09 * R(i); c.tx = Math.cos(a) * q; c.tz = Math.sin(a) * q; c.ty = 0.16 + Math.floor(i / 7) * 0.092; });
    const m = new THREE.InstancedMesh(box(CUBE, CUBE, CUBE), mesh(k, box(1, 1, 1), { color: 0xd2f0ff, rough: 0.08, transparent: true, opacity: 0.78, emissive: 0x2f7fc0, glow: 0.35 }).material, list.length); m.frustumCulled = false; m.castShadow = true; m.visible = false;
    k.data.list = list; k.data.cubes = k.add(m);
    const glass = mesh(k, turn([[0, 0], [0.4, 0], [0.42, 0.02], [0.47, 1.22], [0.455, 1.24], [0.44, 1.22], [0.39, 0.09], [0, 0.07]], 48), { color: 0xdcefff, rough: 0.04, transparent: true, opacity: 0.2, side: THREE.DoubleSide, emissive: 0x8fc8ff, glow: 0.12 }); (glass.material as THREE.Material).depthWrite = false; glass.castShadow = false; glass.visible = false; glass.renderOrder = 6; k.data.glass = k.add(glass, GX, 0, 0);
    const rim = mesh(k, new THREE.TorusGeometry(0.463, 0.011, 8, 48).rotateX(Math.PI / 2), { color: 0xffffff, rough: 0.1, emissive: 0xffffff, glow: 0.6 }, 0, 1.235, 0); glass.add(rim);
    const drink = mesh(k, tin(0.43, 0.385, 1, 40).translate(0, 0.5, 0), light(0xe08408, 0.5, { transparent: true, opacity: 0.95 }), 0, 0.085, 0); drink.castShadow = false; drink.renderOrder = 5; (drink.material as THREE.Material).depthWrite = false; glass.add(drink); k.data.drink = drink;
    k.data.carrot = k.add(mesh(k, cone(0.06, 0.42, 12), { color: 0xff8a1e, rough: 0.6 })); const eye = () => { const e = mesh(k, ball(0.072), { color: 0x15161c, rough: 0.3 }); e.add(mesh(k, ball(0.02, 8, 6), light(0xffffff, 1.2), -0.02, 0.026, 0.06)); e.visible = false; return k.add(e); }; k.data.eyes = [eye(), eye()];
    (k.data.carrot as THREE.Object3D).visible = false;
    const straw = mesh(k, pipe([[0, 0, 0], [0.1, 1.1, 0], [0.16, 1.34, 0], [0.34, 1.44, 0]], 0.022, 40, 10), { color: 0xff3048, rough: 0.4 }); straw.visible = false; k.data.straw = k.add(straw, GX + 0.08, 0.2, 0.12);
    const line = mesh(k, new THREE.PlaneGeometry(9, 0.05), light(0xffffff, 4, { transparent: true, depthWrite: false }), 0.6, 1.06, 0.9); line.castShadow = false; line.visible = false; line.rotation.z = 0.06; k.data.line = k.add(line);
  },
  fx(k) {
    const d = k.data as unknown as { list: Cube[]; cubes: THREE.InstancedMesh; glass: THREE.Mesh; drink: THREE.Mesh; carrot: THREE.Mesh; eyes: THREE.Mesh[]; straw: THREE.Mesh; line: THREE.Mesh };
    k.on(0, () => k.dark(0.35)); k.on(44, () => k.sfx('perfect_parry', { gain: 0.5, pitch: 1.5 })); k.on(60, () => k.sfx('whoosh_blade'));
    k.on(64, () => { k.sfx('hit_slice'); k.flash(1); k.dark(0.55); }); { const u = k.span(62, 78); d.line.visible = u > 0 && u < 1; d.line.scale.set(1, 1 - u, 1); (d.line.material as THREE.Material).opacity = 1 - u * u; }
    k.on(99, () => k.dark(0)); k.on(124, () => { k.word('MISSED ME.', 0.5, 1.95, 0.8); k.say('d', 'laugh'); });
    k.on(172, () => { k.sfx('ui_select', { pitch: 1.4 }); k.sfx('perfect_parry', { pitch: 1.2 }); k.sfx('super_hit'); k.word('*click*', 1.9, 1.5, 0.7); d.cubes.visible = true; k.vfx('snow_burst', GX, 1.1, { scale: 1.4 }); });
    if (k.t >= 172) {
      const G = k.span(178, 186); d.glass.visible = G > 0; d.glass.scale.setScalar(Math.max(0.001, backOut(G)));
      d.list.forEach((c, i) => {
        const open = 1 + 0.16 * k.span(172, 178), start = 182 + i * 0.22, u = k.span(start, start + 11), e = u * u;
        D.position.set(GX + mix(c.x * open, c.tx, u), mix(c.y * (1 + (open - 1) * 0.5) + (1 - u) * 0.02, c.ty, e) + Math.sin(u * 3.14) * 0.32, mix(c.z * open, c.tz, u)); D.rotation.set(u * (c.r * 5 + 1), u * c.r * 7, u * (c.r * 3 - 1)); D.scale.setScalar(u >= 1 ? 0.94 : 1); D.updateMatrix(); d.cubes.setMatrixAt(i, D.matrix);
      }); d.cubes.instanceMatrix.needsUpdate = true;
      for (const f of [188, 192, 196, 200]) k.on(f, () => k.sfx('hit_boing', { gain: 0.25, pitch: 1.6 + R(f) * 0.5 }));
      const fill = k.span(196, 210) * 1 - k.span(218, 238) * 0.55; d.drink.visible = fill > 0.01; d.drink.scale.set(0.96 + fill * 0.06, Math.max(0.01, fill), 0.96 + fill * 0.06);
      const u = k.span(196, 206); d.carrot.visible = u > 0; d.carrot.position.set(GX - 0.43, mix(2.9, 1.27, u * u), 0.1); d.carrot.rotation.set(0.3, 0, (1 - u) * 9 + 1.15);
      d.eyes.forEach((e, i) => { e.visible = fill > 0.2; e.position.set(GX - 0.1 + i * 0.2, 0.14 + fill * 0.94 + Math.sin(k.t * 0.2 + i) * 0.012, 0.37); e.scale.y = k.t % 26 > 23 ? 0.15 : 1; });
      pop(k, d.straw, 211, 6);
    }
    k.on(196, () => k.sfx('gulp', { pitch: 0.7, gain: 0.7 })); k.on(206, () => { k.sfx('bell'); k.word('ON THE ROCKS.', 0.7, 2.2, 1.2); }); k.on(218, () => k.sfx('gulp')); k.on(228, () => k.sfx('gulp', { pitch: 1.2 })); k.on(238, () => k.sfx('burp'));
  },
};
const D = new THREE.Object3D();
export default s;
