// "Silent Night": a silent film with shadow theatre. He is an artist.
import * as THREE from 'three';
import type { CineScript } from '../director.ts';
import { canvasTex } from '../../../assets/mat.ts';
import { ball, Bits, box, card, CARD, group, light, mesh, R, sign, turn } from '../props.ts';

const CUTS = [72, 92, 112, 132], ANGLE = [-0.6, 0.75, -0.12, 1.3];
const s: CineScript = {
  id: 'chainsaw',
  cam: [
    { f: 0, x: -0.4, y: 1.15, dist: 2.7, yaw: 24, pitch: -3 }, { f: 27, dist: 2.1, e: 'lin' },
    { f: 28, ...CARD, e: 'cut' }, { f: 49 },
    { f: 50, x: 0, y: 1.2, z: 0, dist: 4.5, yaw: 0, pitch: 0, e: 'cut' }, { f: 139, dist: 3.9, e: 'lin' },
    { f: 140, ...CARD, e: 'cut' }, { f: 160 },
    { f: 161, x: 0.1, y: 1.1, dist: 3.5, yaw: -6, pitch: 1, e: 'cut' }, { f: 190, x: 0.25, dist: 3, e: 'lin' }, { f: 200, x: 0.25, y: 1, dist: 3.3 }, { f: 252, dist: 3.6, e: 'lin' },
  ],
  a: [
    { f: 0, face: 'angry', p: { rx: 0.34, ry: 1.04, rz: 0.24, rp: 12, lx: 0.5, ly: 1.1, lz: 0.2, lp: 60, twist: -30 } }, { f: 7, e: 'in', p: { lx: 0.06, ly: 1.34, lz: 0.3 } }, { f: 11, p: { lx: 0.5, ly: 1.1 } }, { f: 17, e: 'in', face: 'grin', active: 1, p: { lx: 0.02, ly: 1.36, lz: 0.3 } }, { f: 24, active: 1, p: { ry: 1.3, rp: 46, rx: 0.4, lx: 0.4, ly: 1.2, lz: 0.2, lean: -6 } }, { f: 49, active: 1 },
    { f: 50, e: 'cut', base: 'stand', active: 1, p: { rx: 0.1, ry: 1.6, rz: 0.1, rp: 118, lx: 0.1, ly: 1.5, lp: 118, twist: -60 } }, { f: 66, active: 1, p: { ry: 1.8, rp: 130, lean: -10 } },
    { f: 72, e: 'in', active: 1, x: -0.4, p: { rx: 0.62, ry: 0.9, rp: -28, lx: 0.5, ly: 0.9, lp: -28, twist: 30, lean: 18 } }, { f: 85, active: 1, p: { rx: 0.1, ry: 0.5, rp: -60, lx: 0.1, ly: 0.6, twist: -50, lean: 10 } },
    { f: 92, e: 'in', active: 1, p: { rx: 0.6, ry: 1.6, rp: 50, lx: 0.5, ly: 1.5, twist: 40, lean: -4 } }, { f: 106, active: 1, p: { rx: -0.2, ry: 1.2, rp: 170, lx: 0, ly: 1.2, twist: -70 } },
    { f: 112, e: 'in', active: 1, p: { rx: 0.7, ry: 1.2, rp: 0, lx: 0.5, ly: 1.2, lp: 0, twist: 50, lean: 12 } }, { f: 126, active: 1, p: { rx: 0.1, ry: 1.9, rp: 100, lx: 0.1, ly: 1.8, twist: -20, lean: -12 } },
    { f: 132, e: 'in', active: 1, p: { rx: 0.66, ry: 0.8, rp: -50, lx: 0.6, ly: 0.8, twist: 20, lean: 24, crouch: 0.4 } }, { f: 160 },
    { f: 161, e: 'cut', base: 'stand', x: -0.72, face: 'smug', p: { twist: -30, lean: -4, rx: 0.2, ry: 0.78, rz: 0.4, rp: -56, lx: 0.34, ly: 1.3, lz: 0.12, lp: 95, hturn: 20 } }, { f: 174, face: 'smug', p: { htilt: 16, hnod: 4 } }, { f: 182, face: 'neutral', p: { htilt: -16, hx: 0.05 } },
    { f: 189, p: { rx: 0.3, ry: 1.36, rp: 12, htilt: 0 } }, { f: 196, e: 'in', x: -0.64, active: 1, p: { rx: 0.5, ry: 1.36, rz: 0.1, rp: 0, lean: 10 } }, { f: 206, face: 'shock', x: -0.74, p: { rx: 0.2, ry: 0.9, rp: -40, lean: -6, lx: 0.3, ly: 1.42 } }, { f: 222, face: 'grin', p: { hturn: 56, htilt: 12, lx: 0.44, ly: 1.2 } }, { f: 252 },
  ],
  d: [
    { f: 0, face: 'shock' }, { f: 50, face: 'shock', p: { lean: -8 } }, { f: 71 }, { f: 72, e: 'cut', p: { lean: -18, htilt: 10 } }, { f: 88, p: { lean: -4 } }, { f: 92, e: 'cut', p: { lean: -20, msq: -0.25 } }, { f: 108, p: { lean: -2 } }, { f: 112, e: 'cut', p: { lean: -16, bsq: -0.2, htilt: -14 } }, { f: 128, p: { lean: 0 } }, { f: 132, e: 'cut', p: { lean: -10, hsq: -0.2, y: 0.1 } },
    { f: 140, e: 'cut', visible: false }, { f: 209, e: 'cut', base: 'stand', visible: true, y: -1.1, face: 'dizzy', p: { lean: 0, hturn: 30, lx: 0.4, ly: 1.1, rx: 0.3, ry: 1 } }, { f: 219, e: 'back', y: -0.62 }, { f: 234, p: { htilt: 14 } }, { f: 252, p: { htilt: -10 } },
  ],
  setup(k) {
    card(k, ['“Silent night . . .”']).name = 'c1'; const c2 = card(k, ['“. . . holey night.”']); c2.visible = false; k.data.c2 = c2; k.data.c1 = k.stage.children.find((c) => c.name === 'c1');
    // theatre: warm paper with moon and trees, black floor
    const tex = canvasTex(1024, 576, (g, w, h) => {
      const r = g.createRadialGradient(w * 0.5, h * 0.36, 60, w * 0.5, h * 0.4, w * 0.62); r.addColorStop(0, '#ffe9b8'); r.addColorStop(0.45, '#f0b568'); r.addColorStop(1, '#5b2417'); g.fillStyle = r; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff6da'; g.beginPath(); g.arc(w * 0.5, h * 0.36, 128, 0, 7); g.fill(); g.fillStyle = 'rgba(214,170,104,0.35)'; for (const [x, y, q] of [[-40, -30, 24], [36, 22, 34], [10, -62, 14], [-52, 40, 16]]) { g.beginPath(); g.arc(w * 0.5 + x, h * 0.36 + y, q, 0, 7); g.fill(); }
      g.fillStyle = '#1a0d10'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.72); g.quadraticCurveTo(w * 0.25, h * 0.6, w * 0.5, h * 0.78); g.quadraticCurveTo(w * 0.75, h * 0.64, w, h * 0.74); g.lineTo(w, h); g.fill();
      for (const [x, y, q] of [[0.06, 0.74, 150], [0.14, 0.72, 96], [0.87, 0.72, 170], [0.95, 0.74, 110], [0.78, 0.71, 70]]) for (let i = 0; i < 4; i++) { const b = q * (1 - i * 0.2), yy = h * y - i * q * 0.3; g.beginPath(); g.moveTo(w * x - b * 0.42, yy); g.lineTo(w * x, yy - b * 0.6); g.lineTo(w * x + b * 0.42, yy); g.fill(); }
    });
    const back = mesh(k, new THREE.PlaneGeometry(9.6, 5.4), light(0xffffff, 0.92, { map: tex }), 0, 1.75, -1.1), ground = mesh(k, box(14, 0.02, 6.4), light(0x0b0507), 0, 0.01, 2.1);
    const cu = [-1, 1].map((q) => { const c = mesh(k, new THREE.PlaneGeometry(1.6, 6), light(0x3d0a12), q * 2.95, 1.6, 0.9); return c; }); for (const o of [back, ground, ...cu]) o.castShadow = o.receiveShadow = false;
    k.data.theatre = k.add(group(back, ground, ...cu));
    k.data.cuts = ANGLE.map((a) => { const m = mesh(k, new THREE.PlaneGeometry(3, 0.035), light(0xfff4e0, 3), 0.62, 1.02, 0.7); m.rotation.z = a; m.castShadow = false; m.visible = false; return k.add(m); });
    k.data.black = new Bits(k, new THREE.IcosahedronGeometry(0.5, 0), light(0x0b0507), 48);
    // museum: a marble column with the only piece that was still good
    const fl: [number, number][] = [[0, 0], [0.34, 0], [0.34, 0.07], [0.3, 0.09], [0.27, 0.13], [0.22, 0.16], [0.2, 0.2], [0.185, 0.8], [0.22, 0.84], [0.3, 0.9], [0.31, 0.96], [0, 0.96]], g0 = turn(fl, 48), P = g0.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > 0.18 && y < 0.82) { const a = Math.atan2(P.getZ(i), P.getX(i)), q = 1 - 0.1 * Math.abs(Math.sin(a * 8)); P.setX(i, P.getX(i) * q); P.setZ(i, P.getZ(i) * q); } } g0.computeVertexNormals();
    const marble = { color: 0xe9e4dc, rough: 0.35 }, bust = turn([[0, 0.96], [0.15, 0.96], [0.13, 1.02], [0.1, 1.06], [0.27, 1.16], [0.31, 1.24], [0.24, 1.31], [0.12, 1.34], [0, 1.35]], 36).scale(1, 1, 0.8), plate = sign(k, 0.46, 0.2, ['“UNTITLED (HELP)”', 'snow and fear, 2026'], { bg: '#d8b25a', fg: '#2a1a06', border: '#7a5a1e', lit: true }); plate.position.set(0, 0.5, 0.235);
    const spot = mesh(k, new THREE.ConeGeometry(0.75, 4, 28, 1, true), light(0xffe9c0, 0.16, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 2, 0); spot.castShadow = false;
    k.data.museum = k.add(group(mesh(k, g0, marble), mesh(k, bust.translate(0, 0.02, 0), marble), plate, spot), 0.62, 0, 0); (k.data.museum as THREE.Group).visible = false;
    k.data.white = new Bits(k, new THREE.DodecahedronGeometry(0.5, 0), { color: 0xeef0f4, rough: 0.5, flat: true }, 44);
    const heap = mesh(k, ball(1, 22, 12), { color: 0xf2f5fb, rough: 0.8, flat: true }, 0.66, -0.02, 0), hp = heap.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < hp.count; i++) { const q = 0.9 + R(Math.round(hp.getX(i) * 9) * 31 + Math.round(hp.getY(i) * 9) * 7 + Math.round(hp.getZ(i) * 9)) * 0.22; hp.setXYZ(i, hp.getX(i) * 0.66 * q, hp.getY(i) * 0.34 * q, hp.getZ(i) * 0.5 * q); } heap.geometry.computeVertexNormals(); heap.visible = false; k.data.heap = k.add(heap);
  },
  fx(k) {
    const d = k.data as { c1: THREE.Object3D; c2: THREE.Object3D; theatre: THREE.Object3D; cuts: THREE.Mesh[]; black: Bits; museum: THREE.Group; white: Bits; heap: THREE.Mesh; head?: THREE.Group }, V = k.victim;
    k.on(5, () => k.sfx('saw_idle', { gain: 0.5 })); k.on(15, () => k.sfx('saw_start'));
    const show = k.t >= 50 && k.t < 140; d.theatre.visible = show; d.c1.visible = k.t < 50; d.c2.visible = k.t >= 140 && k.t < 161; d.black.mesh.visible = show;
    if (show) { k.attacker.flashNow(0x0b0507, 1.18); V.flashNow(0x0b0507, 1.18); }
    k.on(28, () => k.sfx('bell')); k.on(50, () => k.sfx('saw_rev'));
    CUTS.forEach((f, i) => {
      k.on(f, () => { k.sfx('hit_saw'); k.sfx('snow_chunk'); k.flash(0.5); for (let j = 0; j < 12; j++) { const n = i * 12 + j; d.black.put(n, 0.62 + (R(n) - 0.5) * 0.5, 0.6 + R(n + 9) * 0.9, 0.4, 0.07 + R(n + 3) * 0.13); d.black.fling(n, (R(n + 1) - 0.3) * 4, 1.5 + R(n + 2) * 3.5, (R(n + 4) - 0.5) * 1.5); } if (i === 2) k.hide(V.body.armL.upper, V.body.armL.fore, V.body.armL.hand); if (i === 1) k.hide(V.body.armR.upper, V.body.armR.fore, V.body.armR.hand); });
      const u = k.span(f, f + 9); d.cuts[i].visible = u > 0 && u < 1; d.cuts[i].scale.set(0.4 + u, 1 - u, 1);
    });
    d.black.step(k.dt);
    k.on(140, () => k.sfx('bell', { pitch: 0.8 }));
    k.on(161, () => { d.museum.visible = true; d.head = k.head(V); d.museum.add(d.head); d.head.position.set(0, 1.53, 0); k.dark(0.5); k.sfx('crowd_gasp', { gain: 0.6 }); k.show(V.body.armL.upper, V.body.armL.fore, V.body.armL.hand, V.body.armR.upper, V.body.armR.fore, V.body.armR.hand); });
    if (d.head && k.t < 196) d.head.rotation.y = Math.sin((k.t - 161) * 0.3) * 0.35 - 0.3;
    k.on(172, () => k.word('ART.', 0.62, 2.15, 1));
    k.on(196, () => {
      k.dark(0); k.sfx('hit_saw'); k.sfx('super_hit'); k.sfx('snow_chunk'); k.vfx('super_hit', 0.5, 1.35, { scale: 1.3 }); d.museum.visible = false; d.heap.visible = true; k.word('OOPS.', -0.5, 2.15, 1.2);
      for (let i = 0; i < 44; i++) { d.white.put(i, 0.62 + (R(i) - 0.5) * 0.5, 0.1 + R(i + 5) * 1.4, (R(i + 8) - 0.5) * 0.5, 0.08 + R(i + 2) * 0.16); d.white.fling(i, (R(i + 1) - 0.4) * 3.4, 1 + R(i + 3) * 2.8, (R(i + 4) - 0.3) * 2.4); }
      const h = k.head(V); k.add(h, 0.62, 1.5, 0.1); d.head = h;
    });
    d.white.step(k.dt);
    if (d.head && k.t > 196) { const u = k.span(196, 209); d.head.position.set(0.62, 1.5 - 1.15 * u * u, 0.12); d.head.rotation.z = u * 5; d.head.visible = u < 1; d.heap.scale.setScalar(0.4 + 0.6 * k.span(196, 206)); }
    k.on(209, () => { k.sfx('snow_chunk'); k.vfx('snow_burst', 0.62, 0.5); }); k.on(219, () => k.sfx('sad_trombone'));
  },
};
export default s;
