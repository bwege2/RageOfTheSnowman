// "Full English Breakfast": flat, flipped, served.
import * as THREE from 'three';
import type { ActorKey, CineScript } from '../director.ts';
import { ball, Bits, box, cut, FLAT, group, mesh, pipe, pop, R, sign, tin, turn } from '../props.ts';

const toss = (f0: number, f1: number, turns: number, face: ActorKey['face']): ActorKey[] => [
  { f: f0, e: 'in', y: 0.97, p: { bsq: 0.86, msq: 0.86 } }, { f: (f0 + f1) / 2 - 2, e: 'out', y: 1.62, face: 'shock', p: { flip: turns * 180, bsq: 0.7, msq: 0.7 } }, { f: f1, e: 'in', y: 0.97, p: { flip: turns * 360, bsq: 0.86, msq: 0.86 } }, { f: f1 + 5, face, p: { bsq: 0.78, msq: 0.78 } },
];
const HOLD = { rx: 0.42, ry: 0.94, rz: 0.1, rp: -4, rw: 0, lx: 0.16, ly: 0.94, lz: 0.2, lp: -4, twist: -30, lean: 6, hturn: 14 };
const s: CineScript = {
  id: 'pan',
  cam: [
    { f: 0, x: -0.3, y: 1.35, dist: 2.7, yaw: 20, pitch: -2 }, { f: 36, dist: 2.3, e: 'lin' },
    { f: 37, x: 0.1, y: 1.15, dist: 3.5, yaw: 0, pitch: 0, e: 'cut' }, { f: 62, dist: 3.2, e: 'lin' }, { f: 68, x: 0.3, y: 0.8, dist: 2.9 }, { f: 79 },
    { f: 80, x: 0.3, y: 1.4, dist: 4.2, yaw: -4, pitch: 9, e: 'cut' }, { f: 128, dist: 3.9, e: 'lin' }, { f: 152, dist: 3.6, e: 'lin' },
    { f: 154, x: 0.35, y: 0.5, dist: 2.8, yaw: -6, pitch: 22, e: 'cut' }, { f: 188, dist: 2.5, e: 'lin' },
    { f: 189, x: 0.2, y: 1.1, dist: 3.6, yaw: 4, pitch: 2, e: 'cut' }, { f: 240, dist: 3.4, e: 'lin' },
  ],
  a: [
    { f: 0, face: 'smug', p: { rx: 0.36, ry: 1.22, rz: 0.3, rp: 86, lx: 0.2, ly: 0.82, lz: 0.1, lp: -60, hturn: 34, twist: -30 } }, { f: 14, p: { rr: 360, ry: 1.36 } }, { f: 30, face: 'grin', p: { rr: 720, ry: 1.22 } },
    { f: 37, e: 'cut', base: 'stand', face: 'angry', p: { rx: -0.1, ry: 1.9, rz: 0.2, rp: 130, lean: -14, lx: -0.1, ly: 1.8, lz: 0.1, lp: 130 } }, { f: 56, trail: 'R', p: { lean: -20, crouch: 0.1 } },
    { f: 62, e: 'in', x: -0.45, trail: 'R', face: 'effort', p: { lean: 38, crouch: 0.6, rx: 0.74, ry: 0.72, rp: -22, lx: 0.6, ly: 0.72, lp: -22 } }, { f: 79, p: { lean: 34 } },
    { f: 80, e: 'cut', base: 'stand', x: -0.78, face: 'neutral', p: HOLD }, { f: 86, p: { ry: 0.8, rp: -14, ly: 0.8 } }, { f: 91, e: 'out', face: 'grin', p: { ry: 1.16, rp: 12, ly: 1.16, lean: -4 } }, { f: 104, p: HOLD }, { f: 108, p: { ry: 0.84, ly: 0.84 } }, { f: 116, p: HOLD },
    { f: 124, p: { ry: 0.74, rp: -16, ly: 0.74, crouch: 0.3 } }, { f: 130, e: 'out', face: 'effort', p: { ry: 1.26, rp: 16, ly: 1.26, lean: -8, crouch: 0 } }, { f: 148, face: 'smug', p: HOLD }, { f: 152, p: { ry: 0.82, ly: 0.82 } },
    { f: 154, e: 'cut', base: 'stand', x: -0.62, face: 'smug', p: { rx: 0.1, ry: 0.8, rz: 0.5, rp: -60, lx: 0.4, ly: 1.1, lp: 40, lean: 12, hnod: 14 } }, { f: 176, p: { lx: 0.3, ly: 1.44, lz: 0.02, lp: 140 } }, { f: 183, e: 'out', p: { lx: 0.66, ly: 1.5, lp: 60, hnod: -10 } },
    { f: 189, e: 'cut', base: 'stand', face: 'angry', p: { rx: 0, ry: 1.94, rz: 0.1, rp: 124, lean: -18, lx: -0.1, ly: 1.86, lz: 0, lp: 124 } }, { f: 190, trail: 'R' }, { f: 196, e: 'in', x: -0.42, trail: 'R', face: 'effort', p: { lean: 42, crouch: 0.7, rx: 0.78, ry: 0.5, rp: -20, lx: 0.66, ly: 0.5, lp: -20 } }, { f: 208 },
    { f: 218, x: -0.62, base: 'stand', face: 'smug', p: { hturn: 50, rx: 0.2, ry: 0.8, rp: -50, lx: 0.5, ly: 1.4, lz: 0, lp: 92 } }, { f: 240, p: { htilt: 12 } },
  ],
  d: [
    { f: 0, face: 'neutral' }, { f: 37, face: 'shock', p: { lean: -6, hnod: -14 } }, { f: 61 }, { f: 62, e: 'cut', base: 'stand', face: 'ko', p: FLAT }, { f: 66, p: { bsq: 0.7, msq: 0.7 } }, { f: 70, p: { bsq: 0.8, msq: 0.8 } }, { f: 79 },
    { f: 80, e: 'cut', x: 0.84, y: 0.97, scale: 0.66, face: 'dizzy' }, ...toss(88, 106, 1, 'dizzy'), { f: 124 }, ...toss(127, 150, 2, 'ko'),
    { f: 154, e: 'cut', y: 0.07, x: 0.62, scale: 0.8, p: { flip: 0 } }, { f: 195 }, { f: 196, e: 'cut', y: 0.02, p: { bsq: 0.94, msq: 0.94, hsq: 0.92 } }, { f: 203, y: 0.14, e: 'out', p: { bsq: 0.7, msq: 0.7 } }, { f: 210, y: 0.04, face: 'dizzy', p: { bsq: 0.84, msq: 0.84, hsq: 0.8 } }, { f: 240 },
  ],
  setup(k) {
    const white = { color: 0xfafaf5, rough: 0.8 }, band = tin(0.17, 0.165, 0.2, 24).translate(0, 0.1, 0), puff = [0, 1, 2, 3, 4].map((i) => { const a = i * 1.2566, b = mesh(k, ball(0.13), white, Math.cos(a) * 0.11, 0.26, Math.sin(a) * 0.11); b.scale.y = 0.85; return b; });
    k.data.hat = group(mesh(k, band, white), ...puff, mesh(k, ball(0.12), white, 0, 0.33, 0));
    const plate = mesh(k, turn([[0, 0.02], [0.55, 0.02], [0.86, 0.07], [0.88, 0.085], [0.84, 0.085], [0.55, 0.04], [0, 0.04]], 56), { color: 0xf4f6ff, rough: 0.25 }), ring = mesh(k, new THREE.TorusGeometry(0.76, 0.012, 8, 56).rotateX(Math.PI / 2), { color: 0x2b59c9, rough: 0.3 }, 0, 0.073, 0);
    const egg: [number, number][] = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 6.283, r = 0.2 + 0.035 * Math.sin(a * 3) + 0.03 * Math.sin(a * 5 + 1); return [Math.cos(a) * r, Math.sin(a) * r]; });
    const fried = group(mesh(k, cut(egg, 0.016, 0.012).rotateX(-Math.PI / 2), { color: 0xffffff, rough: 0.35 }), mesh(k, ball(0.082).scale(1, 0.62, 1), { color: 0xffb200, rough: 0.15, emissive: 0xff8a00, glow: 0.25 }, 0.02, 0.02, 0));
    const bacon = (z: number) => { const g = box(0.46, 0.012, 0.11).toNonIndexed(), q = new THREE.BoxGeometry(0.46, 0.014, 0.11, 18, 1, 5), p = q.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3); g.dispose(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), w = p.getZ(i); p.setY(i, p.getY(i) + Math.sin(x * 26) * 0.022); const fat = Math.abs(Math.sin(w * 48 + Math.sin(x * 9) * 0.6)) > 0.72; col.set(fat ? [0.95, 0.72, 0.6] : [0.6, 0.11, 0.07], i * 3); } q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); return mesh(k, q, { vertexColors: true, rough: 0.4 }, 0, 0.1, z); };
    const sausage = mesh(k, pipe([[-0.18, 0, 0.03], [0, 0, 0.07], [0.18, 0, 0.02]], 0.048, 24, 12), { color: 0x9a4a1e, rough: 0.3 }), toast = mesh(k, cut([[-0.16, -0.14], [0.16, -0.14], [0.16, 0.08], [0.1, 0.16], [0, 0.13], [-0.1, 0.16], [-0.16, 0.08]], 0.04, 0.012).rotateX(-1.2), { color: 0xd08a3c, rough: 0.85 }), tom = mesh(k, ball(0.09).scale(1, 0.8, 1), { color: 0xe22018, rough: 0.2 });
    const flag = group(mesh(k, tin(0.006, 0.006, 0.36, 6), { color: 0xc9a36a }, 0, 0.18, 0), (() => { const t = sign(k, 0.24, 0.13, ['1 STAR', '“CRUNCHY”'], { bg: '#e2202f', fg: '#fff', lit: true }); t.position.set(0.12, 0.3, 0); return t; })());
    const items: [THREE.Object3D, number, number, number, number][] = [[fried, 0, 0.52, 0.03, 158], [group(bacon(0), bacon(0.12)), -0.46, 0.02, 0.28, 163], [sausage, 0.46, 0.12, 0.34, 168], [toast, -0.5, 0.22, -0.22, 172], [tom, 0.52, 0.14, -0.1, 176], [flag, 0.22, 0.2, 0.1, 181]];
    const table = group(plate, ring, ...items.map(([o, x, y, z]) => { o.position.set(x, y, z); return o; })); table.visible = false; k.data.items = items; k.data.table = k.add(table, 0.62, 0, 0);
    k.data.peas = new Bits(k, ball(0.5, 10, 8), { color: 0x5fb83a, rough: 0.4 }, 26); k.data.bell = k.add(group(mesh(k, ball(0.13, 24, 12).scale(1, 0.8, 1), { color: 0xffd257, metal: 1, rough: 0.2, emissive: 0x8a5a00, glow: 0.3 }), mesh(k, tin(0.15, 0.16, 0.03, 24), { color: 0x2a2320, rough: 0.5 }, 0, -0.07, 0), mesh(k, ball(0.026), { color: 0xffe9a8, metal: 1, rough: 0.2 }, 0, 0.12, 0)), -0.14, 1.36, 0.05); (k.data.bell as THREE.Object3D).visible = false;
  },
  fx(k) {
    const d = k.data as unknown as { items: [THREE.Object3D, number, number, number, number][]; table: THREE.Group; peas: Bits; bell: THREE.Group; hat: THREE.Group }, A = k.attacker, V = k.victim;
    k.on(0, () => { k.attach(A.body.hatSocket, d.hat); k.hide(A.parts.hat?.object); });
    k.on(6, () => k.sfx('whoosh_light')); k.on(22, () => k.sfx('whoosh_light', { pitch: 1.2 })); k.on(56, () => k.sfx('whoosh_heavy'));
    k.on(62, () => { k.hide(V.parts.back?.object); k.sfx('hit_bonk'); k.sfx('ground_bounce'); k.vfx('super_hit', 0.5, 0.6); k.vfx('snow_land', 0.62, 0.05, { scale: 1.4 }); k.word('SPLAT!', 0.6, 1.4, 1.3); });
    if (k.t >= 80 && k.t < 154) k.size(A.parts.armR?.object, 2.6); else if (k.t >= 154) k.size(A.parts.armR?.object, 1.35);
    for (const f of [90, 129]) k.on(f, () => k.sfx('whoosh_heavy', { pitch: 1.2 }));
    k.on(106, () => { k.sfx('hit_bonk', { pitch: 0.8 }); k.sfx('melt'); k.vfx('snow_puff', 0.5, 1.05); k.word('SIZZLE', 0.7, 1.75, 0.9); }); k.on(150, () => { k.sfx('hit_bonk', { pitch: 0.7 }); k.sfx('melt', { pitch: 1.3 }); k.vfx('snow_puff', 0.5, 1.05); k.word('GOLDEN BROWN', 0.4, 1.85, 1); });
    const brown = k.t < 106 ? 0 : k.t < 150 ? 0.62 : 0.84; if (brown) V.flashNow(k.t < 150 ? 0xe0a050 : 0xb06a22, brown + 0.15);
    d.table.visible = k.t >= 154; for (const [o, , , , f] of d.items) { pop(k, o, f); k.on(f, () => k.sfx('ui_equip', { pitch: 0.9 + (f - 158) * 0.02 })); }
    k.on(183, () => { k.word('MWAH!', -0.35, 1.35, 0.9); k.sfx('nose_pop', { pitch: 1.4 }); });
    k.on(190, () => k.sfx('whoosh_huge'));
    k.on(196, () => { k.sfx('hit_bonk', { pitch: 0.6 }); k.sfx('super_hit'); k.vfx('super_hit', 0.62, 0.5, { scale: 1.5 }); for (let i = 0; i < 26; i++) { d.peas.put(i, 0.62 + (R(i) - 0.5) * 0.7, 0.2, (R(i + 3) - 0.3) * 0.7, 0.05 + R(i + 1) * 0.03); d.peas.fling(i, (R(i + 5) - 0.5) * 5, 2 + R(i + 6) * 4, (R(i + 7) - 0.3) * 3); } });
    d.peas.step(k.dt);
    pop(k, d.bell, 212, 6); for (const f of [219, 225]) k.on(f, () => k.sfx('bell', { pitch: 1.3 })); if (k.t > 219) d.bell.rotation.z = Math.sin(k.t * 1.4) * 0.16; k.on(219, () => k.word('ORDER UP!', 0.15, 2.12, 1.4));
  },
};
export default s;
