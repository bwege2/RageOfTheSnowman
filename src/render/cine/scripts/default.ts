// Plain beating, used when a weapon has no script of its own. Also shows how scripts are written.
import type { CineScript } from '../director.ts';

const s: CineScript = {
  id: 'default',
  cam: [
    { f: 0, x: -0.4, y: 1.3, dist: 2.6, yaw: 24, pitch: -4 }, { f: 30, x: -0.2, y: 1.25, dist: 2.3, yaw: 18 },
    { f: 31, x: 0.1, y: 1.1, dist: 3.6, yaw: -12, e: 'cut' }, { f: 110, x: 0.15, y: 1.1, dist: 3.1, yaw: -4 },
    { f: 111, x: 0, y: 0.9, dist: 4.4, yaw: 10, pitch: -6, e: 'cut' }, { f: 170, x: 0.3, y: 1.1, dist: 5, yaw: 0 },
  ],
  a: [
    { f: 0, face: 'grin', p: { rx: -0.1, ry: 1.4, rp: 120 } }, { f: 30, p: { rx: -0.3, ry: 1.5, rp: 140, twist: -70 } },
    { f: 40, x: -0.45, e: 'in', p: { rx: 0.7, ry: 1.2, rp: 0, twist: 45, lean: 18 } }, { f: 60, x: -0.45, p: { lx: 0.1, ly: 1.2, twist: 30 } },
    { f: 70, x: -0.4, e: 'in', p: { lx: 0.8, ly: 1.1, lp: 0, twist: -60, lean: 16 } }, { f: 90, x: -0.4, p: { rx: -0.2, ry: 1.2, rp: 150, twist: -70 } },
    { f: 100, x: -0.35, e: 'in', p: { rx: 0.75, ry: 1.3, rp: 10, twist: 50, lean: 20 } }, { f: 128, x: -0.5, face: 'angry', p: { crouch: 1, rx: -0.3, ry: 0.4, rp: -60, twist: -70, lean: 20 } },
    { f: 140, x: -0.35, e: 'in', p: { crouch: -0.2, rx: 0.4, ry: 1.9, rp: 100, twist: 60, lean: -14 } }, { f: 170, x: -0.35, p: { crouch: 0, rx: 0.3, ry: 1.8, rp: 100, twist: 50, lean: -8 } },
  ],
  d: [
    { f: 0, face: 'shock' }, { f: 38, face: 'shock' }, { f: 40, face: 'pain', e: 'cut', p: { lean: -28, hnod: -24 } }, { f: 64, p: { lean: -6 } },
    { f: 70, face: 'pain', e: 'cut', p: { lean: -30, hnod: 10, htilt: 24 } }, { f: 94, p: { lean: -4 } }, { f: 100, face: 'dizzy', e: 'cut', p: { lean: -34, hnod: -30 } }, { f: 136, face: 'dizzy', p: { lean: 12, crouch: 0.5 } },
    { f: 140, face: 'ko', e: 'cut', y: 0.1, p: { lean: -30, flip: -20 } }, { f: 170, x: 1, y: 1.6, e: 'out', p: { flip: -240 } },
  ],
  fx(k) {
    for (const f of [40, 70, 100]) k.on(f, () => { k.vfx('super_hit', 0.35, 1.2); k.sfx('hit_heavy'); k.sfx('snow_chunk'); k.vfx('snow_burst', 0.4, 1.2); });
    k.on(140, () => { k.vfx('super_hit', 0.3, 1.3, { scale: 1.6 }); k.sfx('super_hit'); k.word('POW!', 0.4, 2, 1.5); });
  },
};
export default s;
