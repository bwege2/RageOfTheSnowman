// "The Chicken": nothing happens. Then it does.
import * as THREE from 'three';
import type { CineScript } from '../director.ts';
import { mat } from '../../../assets/mat.ts';
import { backOut, FLAT, group, light, mesh, mix } from '../props.ts';

const s: CineScript = {
  id: 'chicken',
  cam: [
    { f: 0, x: -0.35, y: 1.3, dist: 3.4, yaw: 18, pitch: -9 }, { f: 58, dist: 2.6, e: 'lin' },
    { f: 59, x: 0.1, y: 1.35, dist: 3, yaw: 0, pitch: 0, e: 'cut' }, { f: 70, dist: 2.7 }, { f: 88 },
    { f: 89, x: 0, y: 1.3, dist: 3.2, yaw: 0, pitch: 0, e: 'cut' }, { f: 128, dist: 2.9, e: 'lin' },
    { f: 129, x: -0.2, y: 1.2, dist: 4.4, e: 'cut' }, { f: 150 },
    { f: 151, x: 0.6, y: 1.55, dist: 3.4, yaw: -10, pitch: -10, e: 'cut' }, { f: 170, y: 1.8, dist: 4, e: 'lin' },
    { f: 171, x: 0.5, y: 2.2, dist: 7.6, yaw: 0, pitch: -4, e: 'cut' }, { f: 187, y: 2 }, { f: 200, y: 1.5, dist: 6.4 }, { f: 250, x: 0.3, y: 1.35, dist: 5.6, e: 'lin' },
  ],
  a: [
    { f: 0, face: 'angry', p: { twist: -70, lean: -10, crouch: 0.3, rx: -0.14, ry: 1.82, rz: 0.2, rp: 104, lx: 0.4, ly: 1.2 } }, { f: 30, p: { lean: -16, crouch: 0.5 } }, { f: 56, p: { lean: -20, crouch: 0.4, ry: 1.94 } },
    { f: 59, e: 'cut', trail: 'R' }, { f: 70, e: 'in', x: -0.46, face: 'effort', trail: 'R', p: { twist: 44, lean: 16, crouch: 0, rx: 0.5, ry: 1.46, rz: 0.1, rp: 4 } }, { f: 75, p: { rp: 18 } }, { f: 79, p: { rp: 6 } }, { f: 88 },
    { f: 89, e: 'cut', base: 'stand', x: -0.55, face: 'neutral', p: { rx: 0.4, ry: 1.2, rz: 0.2, rp: 88, hnod: 6, hturn: 6, twist: -20 } }, { f: 103 }, { f: 109, p: { hturn: 66, hnod: 0 } }, { f: 128 },
    { f: 129, e: 'cut', base: 'stand', face: 'grin', p: { lx: 0.4, ly: 1.42, lz: 0, lp: 92, rx: 0.1, ry: 0.8, rp: -40 } }, { f: 137, p: { ly: 1.5 } }, { f: 139, e: 'cut', look: -1 }, { f: 143, x: -1.3, y: 0.16 }, { f: 146, x: -1.9, y: 0 }, { f: 150, x: -4.6, y: 0.1, e: 'in' },
    { f: 151, e: 'cut', visible: false }, { f: 206, e: 'cut', visible: true, look: 1, base: 'stand', x: -4.4, y: 0, face: 'smug' }, { f: 226, x: -1.5, e: 'out' }, { f: 234, p: { hturn: 56, lx: 0.44, ly: 1.36, lp: 90, htilt: 10, rx: 0.1, ry: 0.8, rp: -40 } }, { f: 250, p: { htilt: 14 } },
  ],
  d: [
    { f: 0, face: 'shock', p: { lean: -12, lx: 0.42, ly: 1.42, lz: 0, lp: 92, rx: 0.36, ry: 1.36, rz: 0.2, rp: 92 } }, { f: 59, e: 'cut', face: 'effort', p: { hnod: 10 } }, { f: 70, e: 'cut', p: { hsq: 0.06 } }, { f: 76, p: { hsq: 0 } }, { f: 84, face: 'neutral', p: { lean: 0, ly: 1.1, ry: 1, hnod: 0 } },
    { f: 89, e: 'cut', base: 'stand', face: 'neutral', p: { lean: 8, hnod: 2, hturn: 6 } }, { f: 103 }, { f: 109, p: { hturn: 66, lean: 2 } }, { f: 120, p: { htilt: 8 } }, { f: 128 },
    { f: 129, e: 'cut', base: 'stand', face: 'neutral' }, { f: 142, p: { hturn: 20, lean: 8, htilt: 8 } }, { f: 150 },
    { f: 151, e: 'cut', base: 'stand', face: 'neutral', p: { hturn: 30 } }, { f: 158, face: 'shock', p: { hnod: -26, hturn: 26, lean: -8 } }, { f: 170, p: { hnod: -34 } }, { f: 187, p: { lx: 0.2, ly: 1.8, rx: 0.2, ry: 1.8 } }, { f: 188, e: 'cut', face: 'ko', p: FLAT }, { f: 250 },
  ],
  setup(k) {
    const src = k.attacker.parts.armR?.object, bird = src ? k.ghost(src) : new THREE.Group(), gold = mat(k.ctx, { color: 0xffc233, metal: 1, rough: 0.24, emissive: 0xb86a00, glow: 0.65 });
    bird.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = gold; }); k.undo(() => gold.dispose()); bird.rotation.z = -Math.PI / 2; bird.position.set(-0.26, 0, 0);
    const holder = group(bird), rays = new THREE.Group(); holder.scale.setScalar(8); holder.visible = false; k.data.bird = k.add(holder, 0.62, 8, 0);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, w = 0.11, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, Math.cos(a - w) * 7, Math.sin(a - w) * 7, 0, Math.cos(a + w) * 7, Math.sin(a + w) * 7, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.75, 0.25, 0, 0, 0, 0, 0, 0], 3)); const m = mesh(k, g, light(0xffffff, 1, { vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.castShadow = false; rays.add(m); }
    rays.visible = false; k.data.rays = k.add(rays, 0.62, 3, -1.6);
    const halo = mesh(k, new THREE.TorusGeometry(0.5, 0.05, 10, 48).rotateX(Math.PI / 2 - 0.25), light(0xffe08a, 2.2)); halo.castShadow = false; halo.visible = false; k.data.halo = k.add(halo);
  },
  fx(k) {
    const d = k.data as unknown as { bird: THREE.Group; rays: THREE.Group; halo: THREE.Mesh }, V = k.victim, tool = k.attacker.parts.armR?.object;
    k.on(0, () => k.dark(0.7)); k.on(6, () => { k.sfx('rage_on'); k.say('a', 'super'); }); k.on(28, () => k.sfx('laser_charge')); k.on(60, () => k.sfx('whoosh_huge'));
    k.on(70, () => { k.dark(0); k.sfx('hit_squeak', { pitch: 1.3 }); k.vfx('hit_squeak', 0.4, 1.5, { scale: 0.6 }); k.word('squeak.', 0.4, 2.1, 0.6); });
    if (tool && k.t < 151) k.size(tool, 1 + (k.t > 69 && k.t < 78 ? Math.sin(k.span(69, 78) * Math.PI) * 0.25 : 0));
    k.on(104, () => k.sfx('crowd_gasp', { gain: 0.25, pitch: 0.7 })); k.on(112, () => k.word('. . .', 0, 2.2, 1)); k.on(131, () => { k.word('ONE MOMENT.', -0.6, 2.2, 1); k.sfx('ui_select'); }); k.on(140, () => k.sfx('elf_run'));
    k.on(152, () => { k.sfx('ui_unlock', { pitch: 0.7 }); k.sfx('sleigh_bells'); k.dark(0.35); }); k.on(166, () => k.sfx('bell', { pitch: 0.6 }));
    const on = k.t >= 151; d.bird.visible = on; d.rays.visible = on; d.halo.visible = on && k.t < 188;
    if (on) {
      const y = k.t < 182 ? mix(7.5, 3.9, 1 - (1 - k.span(151, 182)) ** 2) : mix(3.9, 0.75, k.span(182, 188) ** 2), q = k.t < 188 ? 0 : Math.exp(-(k.t - 188) * 0.16) * Math.cos((k.t - 188) * 0.9);
      d.bird.position.set(0.62, y - (k.t < 188 ? 0 : q * 0.18), 0); d.bird.rotation.set(0, Math.sin(k.t * 0.05) * 0.12, Math.sin(k.t * 0.09) * 0.05 * (k.t < 182 ? 1 : 0)); d.bird.scale.set(8 * (1 + q * 0.22), 8 * (1 - q * 0.34), 8 * (1 + q * 0.22));
      d.rays.position.y = y + 0.2; d.rays.rotation.z = k.t * 0.012; d.rays.scale.setScalar((k.t < 188 ? 1 : 1.2 - 0.4 * k.span(200, 240)) * backOut(Math.max(0.05, k.span(151, 164)))); d.halo.position.set(1.9, y + 1.5, 0); if (k.t < 188) V.flashNow(0xffc860, 0.32 + 0.3 * k.span(151, 186));
    }
    k.on(182, () => k.sfx('whistle', { pitch: 0.6 }));
    k.on(188, () => { k.dark(0); k.sfx('hit_squeak', { pitch: 0.36 }); k.sfx('super_hit'); k.sfx('explosion'); k.sfx('ground_bounce'); k.vfx('super_hit', 0.62, 0.8, { scale: 2.4 }); k.vfx('snow_land', 0.62, 0.05, { scale: 3 }); k.vfx('confetti', 0.62, 2.2, { scale: 1.6 }); k.shake(1); k.word('SQUEEEAK!', 0.5, 3.2, 2); });
    k.on(212, () => k.word('NOW WITH 99% DAMAGE!', 0.4, 0.3, 1.5)); k.on(226, () => k.sfx('hit_squeak', { pitch: 0.5, gain: 0.5 }));
  },
};
export default s;
