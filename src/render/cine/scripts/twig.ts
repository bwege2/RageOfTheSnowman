// "I Came Unarmed": he pulls off his own arm and beats the other one up with it.
import type { ActorKey, CineScript } from '../director.ts';
import type { PartialPose } from '../../pose.ts';

const UP: PartialPose = { twist: 24, lean: -8, hturn: 8, htilt: 0, hnod: 0, crouch: 0, lx: -0.06, ly: 1.62, lz: -0.2, lp: 132, lw: 0 };
const DOWN: PartialPose = { twist: -52, lean: 15, lx: 0.58, ly: 1.34, lz: 0.02, lp: 8 };
const slaps = [84, 98, 112, 126];
const s: CineScript = {
  id: 'twig',
  cam: [
    { f: 0, x: -0.42, y: 1.2, dist: 2.6, yaw: 26, pitch: 1 }, { f: 38, y: 1.28, dist: 2, e: 'lin' },
    { f: 40, x: -0.42, y: 1.35, dist: 1.75, yaw: 10, pitch: 0, e: 'cut' }, { f: 66, dist: 1.6, e: 'lin' },
    { f: 67, x: 0.08, y: 1.18, dist: 3.2, yaw: 8, e: 'cut' }, { f: 130, x: 0.2, dist: 2.7, e: 'lin' },
    { f: 131, x: -0.55, y: 1.05, dist: 3.5, yaw: 10, pitch: -9, e: 'cut' }, { f: 178, x: -0.45, dist: 3, yaw: 4, e: 'lin' },
    { f: 179, x: 0.35, y: 1.25, dist: 3.1, yaw: -8, pitch: 0, e: 'cut' }, { f: 186, dist: 2.4, e: 'out' }, { f: 205, dist: 2.55 },
    { f: 206, x: 0.05, y: 1.12, dist: 3.8, yaw: 4, pitch: 2, e: 'cut' }, { f: 236, dist: 3.55, e: 'lin' },
  ],
  a: [
    { f: 0, face: 'neutral', p: { twist: -26, hturn: 4, hnod: 4, lean: 2, lx: 0.24, ly: 0.8, lp: -50, rx: 0.4, ry: 1.24, rz: 0.26, rp: 92 } },
    { f: 14, face: 'neutral', p: { rx: 0.46, ry: 1.4, hnod: -4, htilt: -8, rp: 100 } }, { f: 22, face: 'sad', p: { hnod: 16, htilt: 6, ry: 1.3 } },
    { f: 32, face: 'effort', p: { lean: 8, crouch: 0.4, lx: 0.42, ly: 1.02, lz: 0.24, lp: 60, twist: -40, rx: 0.5, ry: 1.12 } },
    { f: 41, face: 'shock', e: 'in', p: { lean: -14, crouch: 0, hnod: -8, lx: 0.46, ly: 1.3, lz: 0.16, lp: 92, twist: -6 } },
    { f: 49, face: 'shock', p: { lean: 0, hnod: 0 } }, { f: 55, face: 'grin', p: { hturn: 62, htilt: -12, hnod: -2 } }, { f: 66, p: { lp: 82, htilt: 10 } },
    { f: 67, e: 'cut', base: 'stand', x: -0.5, face: 'grin', p: UP },
    ...slaps.flatMap((f, i): ActorKey[] => [{ f: f - 5, trail: 'L', p: { ...UP, lw: i % 2 ? 55 : -30 } }, { f, e: 'in', face: 'effort', trail: 'L', p: { ...DOWN, lw: i % 2 ? -25 : 20, crouch: i === 3 ? 0.4 : 0 } }]),
    { f: 131, e: 'cut', x: -0.62, face: 'grin', base: 'stand', p: { twist: 74, lean: -6, crouch: 0.5, hturn: 14, hnod: 4, lx: -0.52, ly: 1.26, lz: 0.1, lp: 168 } },
    { f: 148, p: { crouch: 0.75, lp: 182 } }, { f: 162, face: 'angry', p: { crouch: 0.4, lx: -0.6, ly: 1.42, lp: 170, lean: -12 } }, { f: 176, trail: 'L', p: { lean: -16, twist: 84 } },
    { f: 182, e: 'in', x: -0.42, face: 'effort', trail: 'L', p: { twist: -72, lean: 24, crouch: 0.1, lx: 0.66, ly: 1.44, lz: 0, lp: 4, hturn: 0 } },
    { f: 190, e: 'out', p: { twist: -96, lx: 0.3, ly: 1.05, lz: 0.4, lp: -40 } },
    { f: 206, e: 'cut', base: 'stand', x: -0.66, face: 'smug', p: { twist: -14, hturn: 52, htilt: 6, lean: 0, lx: 0.5, ly: 1.02, lz: -0.2, lp: 70 } }, { f: 215, p: { ly: 1.36, lp: 96, htilt: 18, hy: -0.03 } }, { f: 236, p: { htilt: 14 } },
  ],
  d: [
    { f: 0, face: 'neutral' }, { f: 41, face: 'shock', p: { lean: -5 } }, { f: 78, p: { lean: 0 } },
    { f: 84, e: 'cut', face: 'pain', p: { hturn: 84, htilt: 16, lean: -14 } }, { f: 95, p: { hturn: 30, htilt: 0, lean: -2 } },
    { f: 98, e: 'cut', p: { hturn: -54, htilt: -18, lean: -14 } }, { f: 109, p: { hturn: 10, htilt: 0, lean: -2 } },
    { f: 112, e: 'cut', p: { hturn: 88, htilt: 20, lean: -16 } }, { f: 123, p: { hturn: 30, htilt: 0, lean: 0 } },
    { f: 126, e: 'cut', face: 'dizzy', p: { hturn: -30, htilt: -26, lean: 22, hnod: 24, crouch: 0.5 } }, { f: 144, p: { lean: 2, hnod: 0, htilt: 16, crouch: 0.1, hturn: 20 } }, { f: 162, p: { htilt: -14 } }, { f: 178, p: { htilt: 8 } },
    { f: 182, e: 'cut', face: 'ko', p: { lean: -38, hnod: -34, hturn: 40, mx: -0.06 } }, { f: 204, x: 0.72, e: 'out', p: { lean: -8, hnod: 0, mx: 0 } },
    { f: 206, e: 'cut', base: 'stand', face: 'dizzy', p: { lean: 4, hturn: 44, htilt: 12, lx: 0.3, ly: 0.7, rx: 0.2, ry: 0.6, lp: -50, rp: -50 } }, { f: 221, p: { htilt: -10, lean: -4 } }, { f: 236, p: { htilt: 10, lean: 2 } },
  ],
  setup(k) { k.data.arm = k.limb(k.attacker, 'R'); },
  fx(k) {
    const a = k.attacker.body, d = k.victim.body, arm = k.data.arm as import('three').Group;
    k.on(24, () => k.sfx('whistle', { pitch: 0.5, gain: 0.5 }));
    k.on(31, () => k.sfx('snow_chunk'));
    k.on(41, () => { k.hide(a.armR.upper, a.armR.fore, a.armR.hand); k.attach(a.armL.hand, arm, 0, 0.03, 0); k.sfx('nose_pop'); k.word('POP!', -0.2, 1.85, 1.2); k.vfx('snow_burst', -0.55, 1.15, { z: 0.5 }); });
    for (const f of slaps) k.on(f, () => { k.vfx('hit_slap', 0.42, 1.45); k.vfx('snow_puff', 0.5, 1.4); k.sfx('hit_slap', { pitch: 1 + slaps.indexOf(f) * 0.07 }); });
    k.on(128, () => k.dark(0.45)); k.on(176, () => { k.sfx('whoosh_huge'); k.say('a', 'effort_heavy'); });
    k.on(182, () => { k.dark(0); arm.removeFromParent(); k.attach(d.head, arm, 0.1, 0.1, 0.1); arm.rotation.set(0.35, 0, -0.95); k.vfx('super_hit', 0.35, 1.45, { scale: 1.5 }); k.sfx('super_hit'); k.sfx('hit_bonk'); k.word('SMACK!', 0.5, 2.1, 1.5); });
    if (k.t > 182) arm.rotation.z = -0.95 + Math.sin(k.t * 0.55) * 0.3 * (k.t < 206 ? 1 - k.span(182, 205) : 0.7);
    k.on(210, () => { k.word('NEED A HAND?', 0.05, 2.12, 1.3); k.sfx('rimshot'); });
  },
};
export default s;
