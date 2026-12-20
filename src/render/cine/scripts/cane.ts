// "Sugar Crash": hooked, spun into candy floss, tasted, teed off.
import * as THREE from 'three';
import type { ActorKey, CineScript } from '../director.ts';
import { cone, light, mesh, R, star, cut } from '../props.ts';

interface Puff { x: number; y: number; z: number; s: number; gone: number }
const s: CineScript = {
  id: 'cane',
  cam: [
    { f: 0, x: 0, y: 1.15, dist: 3.4, yaw: 8, pitch: 0 }, { f: 50, dist: 2.9, e: 'lin' }, { f: 64, x: 0.25, dist: 3.5 }, { f: 112, x: 0.35, dist: 3.1, e: 'lin' }, { f: 124, dist: 3.3 },
    { f: 125, x: 0.05, y: 1.2, dist: 4.1, yaw: 4, pitch: -2, e: 'cut' }, { f: 166, y: 1.25, dist: 3.7, e: 'lin' },
    { f: 167, x: -0.1, y: 1, dist: 3.9, yaw: 10, pitch: -6, e: 'cut' }, { f: 184, dist: 3.5, e: 'lin' }, { f: 200, x: 1.2, y: 1.9, dist: 5.4 },
    { f: 203, x: -0.5, y: 1.45, dist: 2.5, yaw: 18, pitch: -4, e: 'cut' }, { f: 225, dist: 2.3, e: 'lin' },
    { f: 226, x: 0.1, y: 1.1, dist: 4, yaw: 0, pitch: 2, e: 'cut' }, { f: 240 },
  ],
  a: [
    { f: 0, face: 'smug', p: { rx: 0.4, ry: 1.02, rz: 0.3, rp: 84, twist: -30 } }, { f: 16, p: { rr: 360, ry: 1.18 } }, { f: 30, p: { rr: 360, ry: 1.05 } }, { f: 46, face: 'grin', trail: 'R', p: { twist: -66, lean: -8, rx: -0.1, ry: 1.56, rz: 0.2, rp: 116 } },
    { f: 56, e: 'in', face: 'effort', p: { twist: 30, lean: 12, rx: 0.36, ry: 1.36, rz: 0.1, rp: 10 } }, { f: 62, p: { twist: -40, lean: -16, rx: 0.02, ry: 1.26, rp: 14 } },
    ...[70, 78, 85, 91, 97, 102, 107, 112].flatMap((f, i): ActorKey[] => [{ f, e: 'lin', face: 'grin', p: i % 2 ? { rx: 0.02, ry: 1.26, rz: 0.3, rp: 14, twist: -40, lean: -10 } : { rx: 0.4, ry: 1.36, rz: -0.06, rp: 8, twist: 20, lean: 6 } }]),
    { f: 116, e: 'in', face: 'angry', p: { rx: -0.16, ry: 1.3, rz: 0.4, rp: 60, twist: -70, lean: -18 } }, { f: 124 },
    { f: 125, e: 'cut', base: 'stand', x: -0.52, face: 'grin', p: { rx: 0.1, ry: 0.8, rz: 0.5, rp: 70, hturn: 12, hnod: -10 } }, { f: 137, p: { lean: 10, hnod: -6 } }, { f: 143, e: 'in', face: 'effort', p: { lean: 30, hx: 0.16, hsq: -0.06, hnod: -16 } }, { f: 149, face: 'smug', p: { lean: 2, hx: 0, hnod: 0, hsq: 0.06, hturn: 40 } }, { f: 153, p: { hsq: -0.03 } }, { f: 157, p: { hsq: 0.08 } }, { f: 161, p: { hsq: -0.03 } }, { f: 166, face: 'grin', p: { hsq: 0.04 } },
    { f: 167, e: 'cut', base: 'stand', x: -0.2, face: 'angry', p: { lean: 20, twist: -20, crouch: 0.3, rx: 0.3, ry: 0.78, rz: 0.12, rp: -56, rw: 0, lx: 0.26, ly: 0.86, lz: 0.06, lp: -56, hnod: 14 } }, { f: 171, p: { rx: 0.22 } }, { f: 174, p: { rx: 0.32 } },
    { f: 181, e: 'out', trail: 'R', p: { twist: -104, lean: 8, crouch: 0.2, rx: -0.44, ry: 1.42, rz: 0.2, rp: 140, lx: -0.36, ly: 1.4, lz: 0.2, lp: 140 } }, { f: 186, e: 'in', face: 'effort', trail: 'R', p: { twist: 40, lean: 14, rx: 0.5, ry: 0.72, rz: 0.04, rp: -42, lx: 0.44, ly: 0.78, lz: -0.02, lp: -42 } },
    { f: 193, e: 'out', p: { twist: 116, lean: -10, crouch: 0, rx: 0.02, ry: 1.7, rz: -0.34, rp: 142, lx: 0, ly: 1.62, lz: -0.38, lp: 142, hnod: -16 } }, { f: 202 },
    { f: 203, e: 'cut', base: 'stand', x: -0.6, face: 'grin', p: { lx: 0.3, ly: 1.66, lz: 0.02, lp: 175, hnod: -16, hturn: 10, rx: 0.12, ry: 0.72, rp: -66 } }, { f: 225 }, { f: 226, face: 'smug' }, { f: 240, p: { hnod: 0, lx: 0.44, ly: 1, lp: 60, hturn: 40 } },
  ],
  d: [
    { f: 0, face: 'neutral' }, { f: 46, face: 'shock', p: { lean: -8 } }, { f: 56, e: 'cut', face: 'shock', p: { lean: 18, hx: 0.12, hnod: 20, mx: 0.05 } }, { f: 62, p: { lean: 8, hx: 0.04, hnod: 6, mx: 0 } },
    { f: 64, face: 'shock', p: { spin: 0, lean: 0, hx: 0 } }, { f: 100, face: 'dizzy', e: 'in', p: { spin: 1440 } }, { f: 116, e: 'lin', p: { spin: 2880 } }, { f: 117, e: 'cut', base: 'stand', face: 'dizzy', p: { spin: 0, htilt: 14 } }, { f: 124, p: { htilt: -10 } },
    { f: 125, e: 'cut', y: 0.52, x: 0.6, scale: 0.86, p: { htilt: 8, spin: 10 } }, { f: 140, p: { htilt: -8, spin: -4 } }, { f: 143, e: 'cut', face: 'shock', p: { htilt: 0, hnod: -6 } }, { f: 166 },
    { f: 167, e: 'cut', x: 0.5, y: 0, scale: 0.72, face: 'shock', p: { crouch: 0.4, spin: 0 } }, { f: 185 }, { f: 186, e: 'cut', face: 'ko', p: { spin: 0 } }, { f: 202, x: 9, y: 6.4, e: 'lin', p: { flip: -900 } },
    { f: 203, e: 'cut', visible: false }, { f: 226, e: 'cut', visible: true, base: 'stand', x: 0.8, y: 4.4, scale: 1, face: 'ko', p: { flip: 180 } }, { f: 234, e: 'in', y: 0.12, p: { flip: 180 } }, { f: 236, p: { hsq: 0.3, msq: 0.2 } }, { f: 240, p: { hsq: 0, msq: 0 } },
  ],
  setup(k) {
    const list: Puff[] = [];
    for (let i = 0; i < 130; i++) { const u = 1 - (2 * (i + 0.5)) / 130, a = i * 2.39996, q = Math.sqrt(1 - u * u), x = Math.cos(a) * q, z = Math.sin(a) * q, y = 1 + u * 0.82; if (x < -0.05 && z > -0.1 && y > 1.32 && y < 1.72 && x < 0.2 - z * 0.2) continue; list.push({ x: x * 0.5, y, z: z * 0.5, s: 0.16 + R(i) * 0.13, gone: 0 }); }
    const m = new THREE.InstancedMesh(fluff(), mesh(k, new THREE.BoxGeometry(), { color: 0xffa6d6, rough: 1, emissive: 0xff6ab8, glow: 0.42 }).material, list.length); m.frustumCulled = false; m.castShadow = true; m.visible = false;
    for (let i = 0; i < list.length; i++) m.setColorAt(i, new THREE.Color().setHSL(0.91 + R(i) * 0.04, 0.9, 0.78 + R(i + 9) * 0.1));
    k.data.list = list; k.data.floss = k.add(m);
    const tex = mesh(k, cone(0.34, 1, 24).rotateX(Math.PI), { color: 0xfff6ea, rough: 0.8 }, 0.6, 0.36, 0); tex.visible = false; for (let i = 0; i < 4; i++) { const r = 0.34 * (1 - i * 0.24); tex.add(mesh(k, new THREE.TorusGeometry(r * 0.9, 0.02, 6, 28).rotateX(Math.PI / 2), { color: 0xe0203c, rough: 0.6 }, 0, 0.45 - i * 0.24, 0)); }
    k.data.cone = k.add(tex);
    const tw = mesh(k, cut(star(4, 0.22, 0.045), 0.01, 0), light(0xffffff, 3), 1.2, 2.25, -3.4); tw.castShadow = false; tw.visible = false; k.data.ting = k.add(tw);
  },
  fx(k) {
    const d = k.data as unknown as { list: Puff[]; floss: THREE.InstancedMesh; cone: THREE.Mesh; ting: THREE.Mesh }, V = k.victim, p = k.at(V), spin = ((V.override?.pose?.spin ?? 0) * Math.PI) / 180, sc = V.override?.scale ?? 1, flip = ((V.override?.pose?.flip ?? 0) * Math.PI) / 180;
    k.on(8, () => k.sfx('whoosh_light')); k.on(50, () => k.sfx('whoosh_heavy'));
    k.on(56, () => { k.sfx('cane_hook'); k.vfx('hit_medium', 0.5, 1.3); k.say('d', 'hurt_light'); }); k.on(64, () => k.sfx('chair_spin')); k.on(80, () => k.sfx('chair_spin', { pitch: 1.4 })); k.on(96, () => k.sfx('chair_spin', { pitch: 1.9 }));
    k.on(116, () => { k.sfx('spring_boing'); k.sfx('ui_unlock'); k.vfx('snow_puff', 0.6, 1.2, { scale: 1.6 }); k.word('FLUFFY!', 0.6, 2.3, 1.2); });
    k.on(143, () => { k.sfx('bite'); for (const q of d.list) if (Math.hypot(q.x + 0.42, (q.y - 1.12) * 0.9, q.z - 0.2) < 0.4) q.gone = 1; }); k.on(150, () => k.word('MMH!', -0.6, 2.2, 1)); k.on(159, () => k.sfx('gulp'));
    k.on(174, () => k.word('FORE!', -0.3, 2.2, 1.3)); k.on(182, () => k.sfx('whoosh_huge'));
    k.on(186, () => { k.sfx('hit_bat'); k.sfx('super_hit'); k.vfx('super_hit', 0.5, 0.8, { scale: 1.6 }); for (let i = 0; i < 4; i++) k.vfx('snow_burst', 0.4 + i * 0.2, 0.8 + i * 0.2); });
    const show = k.t > 64 && k.t < 203; d.floss.visible = show;
    if (show) {
      const flying = k.t >= 186;
      d.list.forEach((q, i) => {
        const born = 68 + R(i + 40) * 44, g = Math.min(1, Math.max(0, (k.t - born) / 9)) * (q.gone ? 0 : 1) * (1 + Math.sin(k.t * 0.3 + i) * 0.03), a = spin + (k.t < 117 ? R(i) * 0.5 : 0), c = Math.cos(a), n = Math.sin(a), wide = k.t < 117 ? 1.08 + (1 - g) * 1.6 : 1;
        let x = (q.x * c + q.z * n) * wide, y = q.y, z = (-q.x * n + q.z * c) * wide;
        if (flying) { const cy = 0.9, yy = y - cy, cf = Math.cos(-flip), sf = Math.sin(-flip), lag = R(i + 5) * k.span(188, 202) * 1.4; const x2 = x * cf - yy * sf, y2 = x * sf + yy * cf; x = x2 - lag * 2.4; y = y2 + cy - lag * 1.3; }
        D.position.set(p.x + x * sc, p.y + y * sc, p.z + z * sc); const e = Math.max(1e-4, q.s * g * sc); D.scale.set(e * 1.5, e * 0.92, e * 0.95); D.rotation.set(R(i + 2) * 0.5, Math.atan2(x, z) + (flying ? lagTurn(i, k.t) : 0), R(i + 6) * 0.5 - 0.1); D.updateMatrix(); d.floss.setMatrixAt(i, D.matrix);
      });
      d.floss.instanceMatrix.needsUpdate = true;
    }
    d.cone.visible = k.t >= 125 && k.t < 167;
    { const u = k.span(209, 221); d.ting.visible = u > 0 && u < 1; d.ting.scale.setScalar(Math.max(0.001, Math.sin(u * Math.PI) * 1.5)); d.ting.rotation.z = u * 1.6; } k.on(209, () => k.sfx('bell', { pitch: 2, gain: 0.6 }));
    k.on(226, () => k.sfx('whistle', { pitch: 0.7, gain: 0.6 })); k.on(234, () => { k.sfx('knockdown'); k.vfx('snow_land', 0.8, 0.05, { scale: 1.6 }); k.shake(0.6); k.word('HOLE IN ONE.', 0.3, 2.3, 1.4); });
  },
};
const D = new THREE.Object3D();
const lagTurn = (i: number, t: number): number => R(i + 11) * (t - 186) * 0.3;
/** a tuft of spun sugar: lumpy, no hard edge anywhere */
function fluff(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const n = Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7 - v.y * 2.1) * 0.16 + Math.sin(v.x * 11 - v.z * 9) * Math.sin(v.y * 12) * 0.07; v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y, v.z); }
  const flat = g.index ? g.toNonIndexed() : g; flat.computeVertexNormals(); const q = flat.attributes.position as THREE.BufferAttribute, m = flat.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).normalize(); m.setXYZ(i, v.x * 0.7 + m.getX(i) * 0.3, v.y * 0.7 + m.getY(i) * 0.3, v.z * 0.7 + m.getZ(i) * 0.3); }
  return flat;
}
export default s;
