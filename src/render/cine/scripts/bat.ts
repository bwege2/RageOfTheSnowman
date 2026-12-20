// "Out of the Park": the head is the ball, the camera is the window.
import * as THREE from 'three';
import type { CineScript } from '../director.ts';
import { canvasTex } from '../../../assets/mat.ts';
import { light, mesh, mix, smooth } from '../props.ts';

const GLASS = 3.62;
const s: CineScript = {
  id: 'bat',
  cam: [
    { f: 0, x: -0.1, y: 1.15, dist: 3.4, yaw: 10 }, { f: 46, dist: 3, e: 'lin' },
    { f: 47, x: 0.5, y: 1.42, dist: 2, yaw: -8, pitch: 0, e: 'cut' }, { f: 76, dist: 1.75, e: 'lin' },
    { f: 77, x: -0.5, y: 1.5, dist: 2.9, yaw: 22, pitch: -16, e: 'cut' }, { f: 112, dist: 2.5, e: 'lin' },
    { f: 113, x: -0.35, y: 1.15, dist: 3.3, yaw: 44, pitch: -3, e: 'cut' }, { f: 140, dist: 2.7, e: 'lin' },
    { f: 141, x: 0.2, y: 1.3, dist: 2.9, yaw: 0, pitch: 0, e: 'cut' }, { f: 151, dist: 2.6 },
    { f: 152, x: 0.1, y: 1.2, dist: 4.6, yaw: 0, pitch: 0, e: 'cut' }, { f: 197 },
    { f: 198, x: 0.05, y: 1.2, dist: 3.9, yaw: 0, pitch: 2, e: 'cut' }, { f: 250, dist: 3.6, e: 'lin' },
  ],
  a: [
    { f: 0, face: 'grin', p: { rx: 0.36, ry: 0.98, rz: 0.24, rp: 46, lx: 0.5, ly: 1, lz: 0.05, lp: 100, twist: -24 } }, { f: 9, p: { rp: 22 } }, { f: 18, p: { rp: 50 } }, { f: 27, p: { rp: 22 } }, { f: 36, p: { rp: 50 } }, { f: 46, p: { rp: 60 } },
    { f: 47, e: 'cut', base: 'stand', face: 'smug', p: { rx: 0.2, ry: 1.3, rz: 0.2, rp: 46 } }, { f: 53, p: { rp: 58 } }, { f: 58, e: 'in', p: { rx: 0.3, ry: 1.46, rp: 2, rz: 0.1 } }, { f: 64, p: { rx: 0.16, ry: 1.4, rp: 40 } }, { f: 76 },
    { f: 77, e: 'cut', base: 'stand', x: -0.62, face: 'smug', p: { twist: -54, lean: -10, rx: 0.52, ry: 1.5, rz: 0.4, rp: 50, rw: 0, lx: 0.16, ly: 0.82, lz: 0.02, lp: -70, hturn: 30, hnod: -14 } }, { f: 112, p: { rp: 58, hnod: -18 } },
    { f: 113, e: 'cut', base: 'stand', face: 'angry', p: { twist: -84, lean: -2, crouch: 0.45, rx: -0.4, ry: 1.36, rz: 0.22, rp: 116, rw: 0, lx: -0.28, ly: 1.3, lz: 0.26, lp: 116, hturn: 4 } }, { f: 120, p: { rp: 130 } }, { f: 127, p: { rp: 108 } }, { f: 134, p: { rp: 130, crouch: 0.6 } }, { f: 141, trail: 'R', p: { rp: 138, lean: -8 } },
    { f: 146, e: 'in', x: -0.5, face: 'effort', trail: 'R', p: { twist: 66, lean: 14, crouch: 0.1, rx: 0.6, ry: 1.48, rz: 0.05, rp: 3, lx: 0.52, ly: 1.44, lz: 0, lp: 3 } },
    { f: 154, e: 'out', p: { twist: 112, rx: 0.05, ry: 1.66, rz: -0.36, rp: 150, lx: 0, ly: 1.6, lz: -0.4, lp: 150, lean: -4 } }, { f: 196 },
    { f: 198, e: 'cut', base: 'stand', x: -0.7, face: 'grin', p: { lx: 0.3, ly: 1.66, lz: 0.02, lp: 175, hnod: -18, hturn: 8, rx: 0.1, ry: 0.74, rp: -62 } }, { f: 222, p: { hnod: -26 } }, { f: 232, face: 'smug', p: { hnod: 4, hturn: 30, lx: 0.4, ly: 0.9, lp: 40 } }, { f: 250 },
  ],
  d: [
    { f: 0, face: 'neutral' }, { f: 47, face: 'neutral', p: { hturn: 12 } }, { f: 58, e: 'cut', face: 'shock', p: { hx: -0.07, hnod: -18, lean: -8, hsq: 0.14 } }, { f: 63, p: { hx: 0.05, hsq: -0.05, hnod: 6, htilt: 14 } }, { f: 69, p: { hx: 0, htilt: -12, hsq: 0 } }, { f: 76, face: 'angry', p: { htilt: 4, lean: 8 } },
    { f: 113, e: 'cut', base: 'stand', face: 'shock', p: { lean: -8 } }, { f: 145 }, { f: 146, e: 'cut', p: { lean: -8, twist: 10, mx: -0.04 } }, { f: 156, p: { lean: 4, mx: 0 } },
    { f: 198, e: 'cut', base: 'stand', p: { lx: 0.42, ly: 1.48, lz: -0.1, lp: 92, rx: 0.3, ry: 1.52, rz: 0.22, rp: 92, lean: 4 } }, { f: 205, p: { lx: 0.26, ly: 1.62, rx: -0.1, ry: 1.5, twist: 6 } }, { f: 212, p: { lx: 0.1, ly: 1.5, rx: 0.28, ry: 1.6, twist: -60 } }, { f: 219, p: { lx: 0.4, ly: 1.62, rx: 0.1, ry: 1.46, twist: -20 } },
    { f: 226, e: 'cut', base: 'stand', face: 'dizzy', p: { hnod: 180, hy: 0.02, hsq: 0.3, crouch: 0.6, hturn: 0 } }, { f: 233, p: { hsq: 0, crouch: 0 } }, { f: 250, p: { htilt: 8 } },
  ],
  setup(k) {
    const tex = canvasTex(512, 512, (g) => {
      g.translate(256, 256); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineCap = 'round';
      for (let i = 0; i < 17; i++) { let a = (i / 17) * 6.283 + Math.sin(i * 7) * 0.2, x = 0, y = 0; g.lineWidth = 5 - (i % 3); g.beginPath(); g.moveTo(0, 0); for (let r = 40; r < 170 + ((i * 53) % 80); r += 34) { a += Math.sin(i * 13 + r) * 0.14; x = Math.cos(a) * r; y = Math.sin(a) * r; g.lineTo(x, y); } g.stroke(); }
      g.lineWidth = 2; for (const r of [46, 88, 132]) { g.beginPath(); for (let i = 0; i <= 17; i++) { const a = (i / 17) * 6.283, q = r + Math.sin(i * 5 + r) * 12; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); }
    });
    const m = mesh(k, new THREE.PlaneGeometry(0.86, 0.86), light(0xffffff, 1.4, { map: tex, transparent: true, depthTest: false, depthWrite: false })); m.castShadow = false; m.renderOrder = 50; m.visible = false;
    k.data.crack = k.add(m, 0.1, 1.24, GLASS + 0.16);
  },
  fx(k) {
    const crack = k.data.crack as THREE.Mesh, V = k.victim;
    for (const f of [9, 27]) k.on(f, () => k.sfx('hit_bonk', { gain: 0.3, pitch: 1.5 }));
    k.on(58, () => { k.sfx('hit_bonk'); k.word('BONK.', 0.5, 1.98, 0.9); });
    k.on(84, () => { k.word('CALLING IT.', -0.2, 2.25, 0.9); k.sfx('crowd_gasp'); }); k.on(113, () => k.dark(0.35));
    k.on(141, () => k.sfx('whoosh_huge'));
    k.on(146, () => {
      const h = (k.data.head = k.head(V)) as THREE.Group; k.hide(V.body.head); k.add(h, 0.62, 1.5, 0); h.scale.setScalar(V.scale);
      k.vfx('super_hit', 0.45, 1.5, { scale: 1.6 }); k.sfx('hit_bat'); k.sfx('super_hit'); k.word('HOME RUN!', 0.2, 2.2, 1.5); k.dark(0); k.sfx('crowd_cheer');
    });
    const h = k.data.head as THREE.Group | undefined;
    if (h) {
      if (k.t < 152) { const u = k.span(146, 152); h.position.set(0.62 + u * 1.5, 1.5 + u * 0.9, 0.1); h.rotation.z = -u * 7; }
      else if (k.t < 166) { const u = k.span(152, 166); h.position.set(mix(1.5, 0.1, u), mix(2.3, 1.2, u) + Math.sin(u * 3.14) * 0.25, mix(-1.5, GLASS, u * u)); h.rotation.set(0, 0, (1 - u) * 12); h.scale.setScalar(V.scale); }
      else if (k.t < 198) {
        const q = Math.exp(-(k.t - 166) * 0.22), sl = smooth(k.span(176, 197)); crack.visible = true;
        h.position.set(0.1, 1.2 - sl * 0.2, GLASS + 0.02); h.rotation.set(0, 0, -0.12 - sl * 0.18); h.scale.set(1.16 + q * 0.5, 1.1 + q * 0.3 + sl * 0.14, 0.42 - q * 0.16).multiplyScalar(V.scale);
      } else if (k.t < 226) { crack.visible = false; const u = k.span(216, 226); h.visible = u > 0; h.position.set(0.62, mix(4.2, 1.5, u * u), 0); h.rotation.set(0, 0, Math.PI + (1 - u) * 5); h.scale.setScalar(V.scale); }
      else h.visible = false;
    }
    k.on(153, () => k.sfx('whoosh_heavy')); k.on(166, () => { k.sfx('hit_squeak'); k.sfx('record_scratch', { gain: 0.5 }); k.shake(0.7); k.flash(0.8); });
    k.on(178, () => k.sfx('glue_stretch', { pitch: 1.4, gain: 0.7 }));
    k.on(226, () => { k.show(V.body.head); k.sfx('nose_pop'); k.sfx('snow_chunk'); k.vfx('snow_burst', 0.62, 1.45); k.word('PLOP.', 0.7, 2.1, 1); });
  },
};
export default s;
