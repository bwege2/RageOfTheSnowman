// "Knock Knock": the politest punch of the game.
import * as THREE from 'three';
import type { ActorKey, CineScript } from '../director.ts';
import { ball, box, group, light, mesh, mix, pipe, smooth } from '../props.ts';

const s: CineScript = {
  id: 'glove',
  cam: [
    { f: 0, x: 0, y: 1.15, dist: 3.4, yaw: 6, pitch: 0 }, { f: 76, dist: 2.9, e: 'lin' },
    { f: 77, x: 0.5, y: 1.12, dist: 1.9, yaw: -6, pitch: 0, e: 'cut' }, { f: 112, dist: 1.7, e: 'lin' },
    { f: 113, x: -0.2, y: 1.2, dist: 4.4, yaw: 0, e: 'cut' }, { f: 142, x: 0, dist: 4, e: 'lin' },
    { f: 143, x: 0.56, y: 1.42, dist: 2, yaw: -8, e: 'cut' }, { f: 170, dist: 1.8, e: 'lin' },
    { f: 171, x: 0.9, y: 1.15, dist: 5, yaw: 0, pitch: 1, e: 'cut' }, { f: 185, x: 0.8 }, { f: 193, x: -0.1, dist: 4.8 }, { f: 204, x: 0.1 }, { f: 244, x: 0, dist: 4.3, e: 'lin' },
  ],
  a: [
    { f: 0, face: 'smug', p: { rx: 0.2, ry: 0.9, rz: 0.34, rp: 20, twist: -30, hturn: 10 } }, { f: 30, x: -0.5, face: 'neutral' }, { f: 44, p: { rx: 0.2, ry: 1.2, rp: 8, twist: 0 } },
    ...[52, 60, 74].flatMap((f): ActorKey[] => [{ f: f - 3, p: { rx: 0.24, twist: 0 } }, { f, e: 'in', p: { rx: 0.42, twist: 16, rp: 2 } }, { f: f + 3, p: { rx: 0.26 } }]),
    { f: 77, e: 'cut', base: 'stand', x: -0.72, face: 'smug', p: { rx: 0, ry: 0.8, rz: 0.4, lx: 0.16, ly: 0.8, hnod: -6 } }, { f: 112 },
    { f: 113, e: 'cut', x: -0.72, face: 'shock', p: { crouch: 0.5, hturn: 30 } }, { f: 119, e: 'cut', look: -1, face: 'grin', p: { crouch: 0.7, lean: 14, lx: 0.4, ly: 1.1, rx: 0.3, ry: 1.2, hturn: 10 } }, ...[125, 131, 137].flatMap((f, i): ActorKey[] => [{ f: f - 3, x: -1 - i * 0.8, y: 0.16 }, { f, x: -1.35 - i * 0.8, y: 0 }]), { f: 142, x: -4.4, e: 'in' },
    { f: 143, e: 'cut', visible: false }, { f: 205, e: 'cut', visible: true, look: 1, x: -3.2, face: 'grin', base: 'stand' }, { f: 222, x: -0.9, e: 'out' }, { f: 230, face: 'smug', p: { hturn: 46, lx: 0.44, ly: 1.36, lp: 90, htilt: 10 } }, { f: 244 },
  ],
  d: [
    { f: 0, face: 'neutral' }, { f: 50, p: { hnod: 10 } }, { f: 52, e: 'cut', p: { mx: -0.04, lean: 4, hnod: 14 } }, { f: 57, p: { mx: 0 } }, { f: 60, e: 'cut', p: { mx: -0.04 } }, { f: 66, p: { mx: 0, hnod: 18 } }, { f: 74, e: 'cut', face: 'shock', p: { mx: -0.06, hnod: 20 } },
    { f: 77, e: 'cut', base: 'stand', face: 'neutral', p: { twist: -62, lean: 0, hnod: 14, hturn: 40, lx: 0.1, ly: 0.7, lz: -0.4, rx: -0.2, ry: 0.72, rz: 0.4, rp: -60, lp: -60 } }, { f: 94, p: { hnod: 30, hturn: 50 } }, { f: 112 },
    { f: 113, e: 'cut', base: 'stand', face: 'neutral' }, { f: 124, p: { hturn: 40, htilt: 8 } }, { f: 142 },
    { f: 143, e: 'cut', base: 'stand', face: 'neutral', p: { hturn: 62, lx: 0.4, ly: 1.2, rx: 0.3, ry: 1.1 } }, { f: 152, p: { ly: 1.42, ry: 1.36, htilt: 12, lp: 90, rp: 90 } }, { f: 160, face: 'smug', p: { ly: 1.1, ry: 1 } }, { f: 166, face: 'neutral', p: { htilt: -6, hturn: -30 } }, { f: 170, face: 'shock' },
    { f: 171, e: 'cut', p: { hturn: -60, lean: 0 } }, { f: 178, e: 'cut', face: 'ko', p: { lean: 40, hnod: -40, hturn: 30, lx: 0.5, ly: 1.5, rx: 0.4, ry: 1.6, mx: 0.1 } }, { f: 185, x: 0.4, p: { lean: 46, msq: -0.2, bsq: -0.16 } }, { f: 192, x: -4, y: 0.9, e: 'lin', p: { flip: 70, msq: 0, bsq: 0 } }, { f: 193, e: 'cut', visible: false },
    { f: 206, e: 'cut', visible: true, x: 4.6, y: 1.6, p: { flip: 0, spin: 0, lean: 10 } }, { f: 217, e: 'lin', x: 0.9, y: 0.1, p: { flip: 420 } }, { f: 218, e: 'cut', base: 'stand', face: 'dizzy', p: { flip: 0, crouch: 0.9, hsq: 0.2 } }, { f: 226, p: { crouch: 0, hsq: 0, htilt: 12 } }, { f: 244, p: { htilt: -12 } },
  ],
  setup(k) {
    const A = k.attacker, V = k.victim, wood = { color: 0x9a5a2c, rough: 0.7 }, hinge = new THREE.Group(), leaf = mesh(k, box(0.19, 0.26, 0.016), wood, 0.095, 0, 0), knob = mesh(k, ball(0.014, 10, 8), { color: 0xffd257, metal: 1, rough: 0.2 }, 0.165, 0, 0.016); hinge.position.set(-0.095, 0, 0.012); hinge.add(leaf, knob, mesh(k, box(0.13, 0.07, 0.006), { color: 0x7a4420, rough: 0.8 }, 0.095, 0.06, 0.009), mesh(k, box(0.13, 0.07, 0.006), { color: 0x7a4420, rough: 0.8 }, 0.095, -0.06, 0.009));
    const tiny = k.head(V); tiny.scale.setScalar(0.3); tiny.position.set(0, -0.04, -0.06); const frame = { color: 0x5c3318, rough: 0.7 };
    const door = group(mesh(k, box(0.2, 0.27, 0.01), light(0x1c0c05, 1), 0, 0, 0.006), mesh(k, box(0.025, 0.31, 0.05), frame, -0.112, 0, 0), mesh(k, box(0.025, 0.31, 0.05), frame, 0.112, 0, 0), mesh(k, box(0.25, 0.028, 0.06), frame, 0, 0.152, 0), mesh(k, box(0.25, 0.028, 0.07), frame, 0, -0.15, 0.004), hinge, tiny);
    door.rotation.y = Math.PI / 2; door.visible = false; tiny.visible = false; k.data.door = door; k.data.hinge = hinge; k.data.tiny = tiny;
    const g = A.parts.armR ? k.ghost(A.parts.armR.object) : new THREE.Group(), turns = 15, coil: [number, number, number][] = Array.from({ length: turns * 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [Math.cos(a) * 0.1, -0.02 - i * 0.0165, Math.sin(a) * 0.1]; });
    const fist = group(g, mesh(k, pipe(coil, 0.016, turns * 22, 6), { color: 0xc8d2de, metal: 1, rough: 0.25 })); fist.scale.setScalar(3.6); fist.rotation.z = Math.PI / 2; fist.visible = false; k.data.fist = k.add(fist, 9, 1.12, 0);
  },
  fx(k) {
    const d = k.data as unknown as { door: THREE.Group; hinge: THREE.Group; tiny: THREE.Group; fist: THREE.Group };
    k.on(0, () => k.attach(k.victim.body.mid, d.door, k.victim.body.dims.midR * 1.03, -0.02, 0));
    for (const f of [52, 60, 74]) k.on(f, () => { k.sfx('hit_bonk', { gain: 0.6, pitch: 0.9 }); if (f > 70) k.vfx('hit_light', 0.35, 1.15); }); k.on(52, () => k.word('KNOCK', -0.2, 2.1, 1)); k.on(60, () => k.word('KNOCK', 0.3, 1.95, 1));
    d.door.visible = k.t >= 77 && k.t < 143; const o = smooth(k.span(82, 91)) - smooth(k.span(120, 125)); d.hinge.rotation.y = -1.9 * o; d.tiny.visible = o > 0.02; { const u = smooth(k.span(90, 98)) - smooth(k.span(113, 119)); d.tiny.position.z = mix(0.01, 0.07, u); d.tiny.scale.setScalar(Math.max(0.001, 0.3 * u)); } d.tiny.rotation.y = Math.sin(k.span(98, 112) * Math.PI * 2) * 0.7;
    k.on(82, () => k.sfx('glue_stretch', { pitch: 1.7, gain: 0.5 })); k.on(96, () => k.word("WHO'S THERE?", 0.9, 1.75, 0.8)); k.on(114, () => k.word('GLOVE.', -1, 2.1, 1.1)); k.on(119, () => k.sfx('elf_run')); k.on(124, () => k.sfx('hit_bonk', { gain: 0.4, pitch: 1.5 }));
    k.on(152, () => k.word('GLOVE WHO?', 0.6, 2, 0.9)); k.on(164, () => k.sfx('whistle', { pitch: 0.6 })); if (k.t > 164 && k.t < 178) k.shake(0.12 + k.span(164, 178) * 0.2);
    const x = k.t < 178 ? mix(10, 2.3, k.span(170, 178)) : k.t < 185 ? mix(2.3, 2.05, k.span(178, 185)) : k.t < 192 ? mix(2.05, -2.4, k.span(185, 192)) : mix(-2.4, 11, k.span(194, 204) ** 2); d.fist.visible = k.t >= 170 && k.t < 204; d.fist.position.x = x;
    k.on(170, () => k.sfx('jet_flyby'));
    k.on(178, () => { k.sfx('super_hit'); k.sfx('hit_boing', { pitch: 0.6 }); k.vfx('super_hit', 0.8, 1.2, { scale: 2 }); k.shake(1); k.word('GLOVE YOU!', 0.2, 2.3, 1.6); }); k.on(185, () => k.sfx('whoosh_huge')); k.on(194, () => k.sfx('spring_boing'));
    k.on(204, () => k.sfx('whistle', { pitch: 1.2 })); k.on(217, () => { k.sfx('knockdown'); k.vfx('snow_land', 0.9, 0.05, { scale: 1.5 }); k.shake(0.5); }); k.on(230, () => k.sfx('rimshot'));
  },
};
export default s;
