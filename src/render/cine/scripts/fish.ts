// "Catch of the Day": the trout grows with every slap. The umbrella does not help.
import * as THREE from 'three';
import type { ActorKey, CineScript } from '../director.ts';
import type { PartialPose } from '../../pose.ts';
import { backOut, ball, cone, FLAT, group, mesh, pop, sign, tin } from '../props.ts';

const slaps = [48, 58, 68, 78, 90, 102], SIZE = [1.15, 1.45, 1.8, 2.2, 2.7, 3.3];
const lift: PartialPose = { twist: -8, lean: -14, crouch: 0.45, lx: 0.02, ly: 1.86, lz: -0.14, lp: 96, rx: 0.06, ry: 1.9, rz: 0.2, rp: 94, rw: 0, hturn: 14, hnod: -6 };
const umbrella = (k: Parameters<NonNullable<CineScript['setup']>>[0]): THREE.Group => {
  const colors = [0xff5fa8, 0xffd23c], top = new THREE.Group();
  for (let i = 0; i < 8; i++) { const g = new THREE.ConeGeometry(0.3, 0.12, 4, 1, true, (i * Math.PI) / 4, Math.PI / 4); top.add(mesh(k, g, { color: colors[i % 2], rough: 0.8, side: THREE.DoubleSide, flat: true, emissive: colors[i % 2], glow: 0.15 })); }
  top.position.y = 0.42; return group(top, mesh(k, tin(0.007, 0.007, 0.5, 6), { color: 0xc9a36a }, 0, 0.23, 0), mesh(k, ball(0.02, 8, 6), { color: 0xd02038 }, 0, 0.49, 0));
};
const s: CineScript = {
  id: 'fish',
  cam: [
    { f: 0, x: -0.2, y: 1.25, dist: 2.9, yaw: 14, pitch: 0 }, { f: 40, dist: 2.5, e: 'lin' },
    { f: 41, x: 0.15, y: 1.2, dist: 3.3, yaw: 4, e: 'cut' }, { f: 78, dist: 3.7, e: 'lin' }, { f: 108, x: 0.1, y: 1.3, dist: 4.5, e: 'lin' },
    { f: 112, x: -0.2, y: 2.75, dist: 9, yaw: 10, pitch: -8, e: 'cut' }, { f: 142, dist: 9.6, e: 'lin' },
    { f: 143, x: 0.55, y: 1.52, dist: 2.5, yaw: -14, pitch: 2, e: 'cut' }, { f: 171, dist: 2.2, e: 'lin' },
    { f: 172, x: 0.9, y: 1.4, dist: 5.6, yaw: 0, pitch: 4, e: 'cut' }, { f: 190, y: 1.1, dist: 5 }, { f: 240, dist: 4.5, e: 'lin' },
  ],
  a: [
    { f: 0, face: 'grin', p: { rx: 0.42, ry: 1.16, rz: 0.3, rp: 86, hturn: 12, twist: -30 } }, { f: 12, p: { rw: 22 } }, { f: 20, p: { rw: -22 } }, { f: 28, face: 'smug', p: { rw: 12, ry: 1.28 } }, { f: 40, p: { rw: 0 } },
    { f: 41, e: 'cut', base: 'stand', x: -0.7, face: 'grin', p: { twist: -70, lean: -8, rx: -0.2, ry: 1.66, rz: 0.2, rp: 132 } },
    ...slaps.flatMap((f, i): ActorKey[] => [{ f: f - 4, trail: 'R', p: { twist: i % 2 ? 60 : -70, lean: -8, rx: i % 2 ? 0.2 : -0.2, ry: 1.7, rz: i % 2 ? -0.3 : 0.2, rp: 128 } }, { f, e: 'in', x: -0.7 - i * 0.03, face: 'effort', trail: 'R', p: { twist: i % 2 ? -20 : 46, lean: 15, rx: 0.5, ry: 1.34, rz: 0.1, rp: 5 + i * 2 } }]),
    { f: 112, e: 'cut', base: 'stand', x: -1.15, face: 'effort', p: lift }, { f: 120, p: { rp: 99, lean: -18 } }, { f: 129, p: { rp: 90, lean: -10 } }, { f: 138, p: { rp: 98, lean: -16 } }, { f: 171 },
    { f: 172, e: 'cut', x: -1.15, p: { ...lift, rp: 104, lean: -20 } }, { f: 180, e: 'in', face: 'angry', p: { lean: 36, crouch: 0.5, twist: 10, rx: 0.5, ry: 0.72, rp: -6, lx: 0.42, ly: 0.72, lp: -6, hnod: 0 } }, { f: 196 },
    { f: 206, base: 'stand', face: 'smug', p: { lx: 0.4, ly: 1.16, lz: 0.02, rx: 0.4, ry: 1.16, rz: 0.12, hturn: 34 } }, { f: 211, p: { ly: 1.24, ry: 1.08 } }, { f: 216, p: { ly: 1.08, ry: 1.24 } }, { f: 221, p: { ly: 1.24, ry: 1.08 } }, { f: 240, p: { ly: 1, ry: 1, hturn: 56 } },
  ],
  d: [
    { f: 0, face: 'neutral', p: { hturn: 10 } }, { f: 41, face: 'neutral' },
    ...slaps.flatMap((f, i): ActorKey[] => [{ f, e: 'cut', face: i < 3 ? 'pain' : 'dizzy', p: { hturn: i % 2 ? -50 : 84, htilt: i % 2 ? -16 : 18, lean: -12 - i * 2, hnod: -4 } }, { f: f + 6, p: { hturn: 16, htilt: 0, lean: -3 } }]),
    { f: 112, e: 'cut', base: 'stand', face: 'dizzy', p: { lean: 2 } }, { f: 126, face: 'shock', p: { hnod: -30, lean: -8 } }, { f: 142 },
    { f: 143, e: 'cut', p: { hnod: -26, hturn: 20, lx: 0.3, ly: 1, lz: 0.02, lp: 60 } }, { f: 152, p: { lx: 0.16, ly: 1.6, lz: 0.02, lp: 92 } }, { f: 160, face: 'smug', p: { hnod: -6, hturn: 40, htilt: 8 } }, { f: 171 },
    { f: 172, e: 'cut', p: { hnod: -10 } }, { f: 180, e: 'cut', x: 0.8, face: 'ko', p: { ...FLAT, bsq: 0.86, msq: 0.86, hsq: 0.6 } }, { f: 240 },
  ],
  setup(k) {
    const u = (k.data.umb = umbrella(k)); u.visible = false;
    const u2 = (k.data.umb2 = k.add(umbrella(k), 1.5, 0.95, 0.5)); u2.visible = false; u2.rotation.z = -0.35;
    const board = sign(k, 1.2, 0.5, ['CATCH OF THE DAY', '9.50 / KG'], { bg: '#fff3d0', fg: '#b01020', border: '#b01020', lit: true, style: 'italic 900' }); board.position.y = 0.66;
    k.data.flag = k.add(group(mesh(k, tin(0.016, 0.016, 0.75, 8), { color: 0xc9a36a }, 0, 0.34, 0), board), 0.55, 0.95, 0.3); (k.data.flag as THREE.Object3D).visible = false;
  },
  fx(k) {
    const d = k.data as unknown as { umb: THREE.Group; umb2: THREE.Group; flag: THREE.Group }, fish = k.attacker.parts.armR?.object;
    k.on(0, () => k.attach(k.victim.body.armL.hand, d.umb));
    for (const f of [12, 20]) k.on(f, () => k.sfx('hit_squeak', { gain: 0.3, pitch: 1.4 }));
    if (fish) { let n = 1; slaps.forEach((f, i) => { const u = k.span(f - 5, f + 1); if (u > 0) n = (i ? SIZE[i - 1] : 1) + (SIZE[i] - (i ? SIZE[i - 1] : 1)) * backOut(u); }); k.size(fish, k.t < 112 ? n : 5); }
    slaps.forEach((f, i) => k.on(f, () => { k.sfx('hit_slap', { pitch: 1.2 - i * 0.09 }); k.vfx('hit_slap', 0.45, 1.45, { scale: 0.8 + i * 0.14 }); k.vfx('snow_puff', 0.5, 1.4); if (i) k.sfx('glue_stretch', { pitch: 1.5 - i * 0.12, gain: 0.5 }); }));
    k.on(104, () => k.word('MORE FISH!', -0.3, 2.3, 1)); k.on(112, () => { k.dark(0.3); k.sfx('chair_spin', { pitch: 0.5, gain: 0.6 }); k.say('a', 'effort_heavy'); });
    k.on(146, () => { d.umb.visible = true; k.sfx('ui_equip'); }); if (k.t < 180) d.umb.children[0].scale.set(0.15 + 0.85 * k.span(152, 157), 2.2 - 1.2 * k.span(152, 157), 0.15 + 0.85 * k.span(152, 157));
    k.on(154, () => k.sfx('hit_boing', { pitch: 1.8, gain: 0.5 })); k.on(172, () => k.sfx('whoosh_huge'));
    k.on(180, () => { d.umb.visible = false; k.dark(0); k.sfx('super_hit'); k.sfx('hit_slap', { pitch: 0.5 }); k.sfx('ground_bounce'); k.vfx('super_hit', 0.8, 0.6, { scale: 1.8 }); k.vfx('snow_land', 0.8, 0.05, { scale: 2.2 }); k.shake(1); k.word('FLOP!', 0.9, 2.4, 1.7); });
    k.on(197, () => { if (fish) k.leave(fish); });
    pop(k, d.umb2, 200, 8, 1.2); k.on(200, () => k.sfx('nose_pop')); pop(k, d.flag, 208, 8); k.on(208, () => k.sfx('cash_register'));
  },
};
export default s;
