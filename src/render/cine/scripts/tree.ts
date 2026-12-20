// "Oh Christmas Tree": planted on top of him, decorated, plugged in. Only the star is missing.
import * as THREE from 'three';
import type { ActorKey, CineScript } from '../director.ts';
import { ball, box, cut, group, light, mesh, pipe, pop, R, star, turn } from '../props.ts';

const H = 2.34, TX = 0.62;
/** radius of the tree at height y */
const wide = (y: number) => 0.86 * (1 - Math.min(1, Math.max(0, (y - 0.12) / (H - 0.1)))) + 0.05;
const spots: [number, number][] = Array.from({ length: 11 }, (_, i) => [0.36 + i * 0.152, -0.15 - R(i + 3) * 2.4]); // height, angle on the side of the camera
const s: CineScript = {
  id: 'tree',
  cam: [
    { f: 0, x: -0.2, y: 1.45, dist: 4.4, yaw: 10, pitch: -8 }, { f: 56, dist: 4, e: 'lin' }, { f: 66, x: 0.25, y: 1.2, dist: 3.9, yaw: 2, pitch: 0 }, { f: 71 },
    { f: 72, x: 0.3, y: 1.3, dist: 3.7, yaw: -4, pitch: 0, e: 'cut' }, { f: 114, dist: 3.4, e: 'lin' },
    { f: 115, x: -0.44, y: 0.34, dist: 1.7, yaw: -6, pitch: 6, e: 'cut' }, { f: 127, dist: 1.55, e: 'lin' },
    { f: 128, x: 0.35, y: 1.25, dist: 3.8, yaw: 0, pitch: 0, e: 'cut' }, { f: 152, dist: 3.6, e: 'lin' },
    { f: 153, x: -0.5, y: 1.42, dist: 2.2, yaw: 24, pitch: -2, e: 'cut' }, { f: 172, dist: 2, e: 'lin' },
    { f: 173, x: TX, y: 2.2, dist: 2.1, yaw: 6, pitch: -8, e: 'cut' }, { f: 186, dist: 1.9, e: 'lin' },
    { f: 187, x: 0.2, y: 1.3, dist: 4.4, yaw: 0, pitch: -4, e: 'cut' }, { f: 201 }, { f: 209, x: 0.5, y: 2.3, dist: 5.8, pitch: -6 }, { f: 230, y: 1.9, dist: 5.4 }, { f: 246, x: 0.9, y: 1.3, dist: 5.2 }, { f: 250 },
  ],
  a: [
    { f: 0, x: -0.78, face: 'effort', p: { twist: -8, lean: -10, crouch: 0.5, lx: 0.04, ly: 1.82, lz: -0.14, lp: 92, rx: 0.08, ry: 1.84, rz: 0.2, rp: 92, rw: 0, hnod: -8 } }, { f: 14, p: { rp: 97, lean: -14 } }, { f: 28, p: { rp: 87, lean: -8 } }, { f: 44, p: { rp: 98, lean: -18 } }, { f: 58, p: { rp: 104, lean: -22 } },
    { f: 66, e: 'in', x: -0.5, face: 'angry', p: { lean: 30, crouch: 0.3, rx: 0.66, ry: 1.16, rp: 74, lx: 0.6, ly: 1.12, lp: 74 } }, { f: 71 },
    { f: 72, e: 'cut', base: 'stand', x: -0.42, face: 'smug', p: { rx: 0.1, ry: 0.74, rz: 0.4, rp: -50, lx: 0.6, ly: 0.6, lp: 0 } },
    ...spots.slice(0, 10).flatMap(([y], i): ActorKey[] => [{ f: 74 + i * 4, p: { lx: 0.46, ly: Math.min(1.8, y + 0.1), hnod: -(y - 1) * 14, lean: y < 0.8 ? 14 : 2, crouch: y < 0.8 ? 0.5 : 0 } }, { f: 76 + i * 4, p: { lx: 0.66, ly: Math.min(1.85, y) } }]),
    { f: 115, e: 'cut', base: 'crouch', x: -1.3, face: 'grin', p: { lean: 30, rx: 0.56, ry: 0.36, rz: 0.4, rp: 0, lx: 0.2, ly: 0.5, hnod: 16 } }, { f: 126, e: 'in', p: { rx: 0.8, ry: 0.34 } },
    { f: 128, e: 'cut', base: 'stand', x: -0.7, face: 'grin', p: { lx: 0.4, ly: 1.5, lz: 0, rx: 0.36, ry: 1.46, rz: 0.2, rp: 60, lean: -8 } }, { f: 140, p: { ly: 1.38, ry: 1.56 } }, { f: 152, p: { ly: 1.5, ry: 1.44 } },
    { f: 153, e: 'cut', base: 'stand', x: -0.62, face: 'neutral', p: { lx: 0.2, ly: 1.3, lz: 0.02, lp: 110, rx: 0.1, ry: 0.78, rz: 0.4, rp: -60, htilt: 12, hnod: -4 } }, { f: 162, p: { htilt: -10, hnod: -18 } }, { f: 168, face: 'grin', p: { htilt: 0, hnod: -20 } }, { f: 172 },
    { f: 187, e: 'cut', base: 'stand', x: -0.42, face: 'angry', p: { crouch: 0.9, lean: 18, twist: -70, rx: -0.2, ry: 0.5, rz: 0.4, rp: -70, lx: 0.4, ly: 0.8 } }, { f: 195, trail: 'R', p: { crouch: 1, rx: -0.26, ry: 0.42 } },
    { f: 200, e: 'in', face: 'effort', trail: 'R', p: { crouch: -0.1, lean: -16, twist: 50, rx: 0.4, ry: 1.9, rz: 0.1, rp: 84, hnod: -14 } }, { f: 212 }, { f: 224, base: 'stand', face: 'grin', x: -0.6, p: { hnod: -22, lx: 0.4, ly: 1.2, rx: 0.2, ry: 0.8, rp: -40 } }, { f: 236, face: 'shock', p: { hnod: -8, lean: -8 } }, { f: 250, face: 'smug', p: { hturn: 50, lean: 0, hnod: 0 } },
  ],
  d: [
    { f: 0, face: 'shock', p: { hnod: -22, lean: -8, lx: 0.3, ly: 1.4, rx: 0.2, ry: 1.4 } }, { f: 64 }, { f: 66, e: 'cut', face: 'ko', p: { crouch: 0.8, hsq: 0.3, hnod: 0 } }, { f: 71, p: { crouch: 0.3 } },
    { f: 72, e: 'cut', base: 'stand', face: 'shock', p: { twist: -70, lean: 2, hx: 0.2, hz: 0.34, hturn: 52, hnod: 4, lx: 0.78, ly: 0.92, lz: 0.1, lp: 10, rx: -0.74, ry: 0.96, rz: 0.2, rp: 170 } }, { f: 92, p: { htilt: 12, hturn: 30 } }, { f: 114, p: { htilt: -10, hturn: 60 } },
    { f: 126, e: 'cut', face: 'ko', p: { htilt: 0, hy: 0.04 } }, ...Array.from({ length: 12 }, (_, i): ActorKey => ({ f: 128 + i * 2, e: 'cut', p: { htilt: i % 2 ? 16 : -16, hy: i % 2 ? 0.06 : 0, ly: i % 2 ? 1.1 : 0.86, ry: i % 2 ? 0.84 : 1.12 } })), { f: 153, face: 'dizzy', p: { htilt: 8, hy: 0, ly: 0.8, ry: 0.8 } }, { f: 199, p: { htilt: -8 } },
    { f: 200, e: 'cut', base: 'air', face: 'shock', p: { lx: 0.1, ly: 1.9, rx: 0.1, ry: 1.9 } }, { f: 210, e: 'out', y: 4.6, p: { spin: 360 } }, { f: 211, e: 'cut', scale: 0.46, base: 'stand', face: 'ko', p: { spin: 0, twist: -90, lean: 0, hturn: 88, lx: 0.66, ly: 1.5, lz: 0, lp: 60, rx: -0.66, ry: 1.5, rz: 0, rp: 120 } }, { f: 219, e: 'in', y: H - 0.12 }, { f: 222, p: { bsq: 0.2 } }, { f: 226, face: 'dizzy', p: { bsq: 0 } }, { f: 250 },
  ],
  setup(k) {
    const tree = new THREE.Group(), tiers = 6;
    for (let i = 0; i < tiers; i++) {
      const y = 0.16 + (i * (H - 0.45)) / tiers, r = wide(y) * 1.06, h = 0.72 - i * 0.045, g = turn([[0.02, y + h], [r * 0.5, y + h * 0.42], [r * 0.82, y + 0.12], [r, y], [r * 0.6, y + 0.05], [0.04, y + 0.12]], 26), p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color();
      for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j), q = Math.hypot(x, z), a = Math.round((Math.atan2(z, x) / (Math.PI * 2)) * 26), tip = (a + 26) % 2 ? 0.74 : 1.06, w = Math.min(1, q / r), f = 1 + (tip - 1) * w; p.setXYZ(j, x * f, p.getY(j) - (tip > 1 ? 0.07 : 0) * w, z * f); c.set(0x0c3a20).lerp(new THREE.Color(tip > 1 && w > 0.9 ? 0xdff2ff : 0x2f9a4e), w * w); col.set([c.r, c.g, c.b], j * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = mesh(k, g, { vertexColors: true, rough: 0.9, side: THREE.DoubleSide }); m.rotation.y = i * 1.7; tree.add(m);
    }
    const colors = [0xff2a3d, 0xffc93c, 0x19c8ff, 0xff5fb8]; k.data.balls = spots.map(([y, a], i) => { const r = wide(y) * 0.98 + 0.03, b = mesh(k, ball(0.075), { color: colors[i % 4], rough: 0.12, metal: 0.4 }, Math.cos(a) * r, y, -Math.sin(a) * r); b.visible = false; tree.add(b); return b; });
    const coil: [number, number, number][] = Array.from({ length: 90 }, (_, i) => { const u = i / 89, y = 0.3 + u * (H - 0.5), a = u * Math.PI * 9, r = wide(y) * 1.02; return [Math.cos(a) * r, y - 0.02 + Math.sin(i * 1.3) * 0.015, Math.sin(a) * r]; });
    const wire = mesh(k, pipe(coil, 0.008, 260, 4), { color: 0x0e1a14, rough: 0.6 }); wire.visible = false; tree.add(wire); k.data.wire = wire;
    k.data.bulbs = [0xff3b2e, 0xffc021, 0x35d0ff, 0x4dff6a].map((c, n) => { const at = coil.filter((_, i) => i % 4 === n), m = new THREE.InstancedMesh(ball(0.032, 8, 6), light(c, 0.25), at.length); at.forEach((p, i) => { D.position.set(p[0] * 1.03, p[1] - 0.02, p[2] * 1.03); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.frustumCulled = false; m.visible = false; m.userData.c = new THREE.Color(c); tree.add(m); return m; });
    const gold = { color: 0xffd257, metal: 0.8, rough: 0.22, emissive: 0xffa500, glow: 0.9 }, big = mesh(k, cut(star(5, 0.62, 0.27), 0.06, 0.02), gold, 0, H + 0.36, -0.16); big.visible = false; k.data.star = big; tree.add(big);
    tree.visible = false; k.data.tree = k.add(tree, TX, 0, 0);
    // socket and plug
    const outlet = group(mesh(k, box(0.3, 0.34, 0.1), { color: 0xf2f2f2, rough: 0.5 }), mesh(k, ball(0.018, 8, 6), { color: 0x15161c }, -0.05, 0.03, 0.055), mesh(k, ball(0.018, 8, 6), { color: 0x15161c }, 0.05, 0.03, 0.055), mesh(k, cut([[0, 0.05], [0.03, 0.005], [0.008, 0.005], [0.02, -0.045], [-0.028, 0.01], [-0.004, 0.01]], 0.006, 0), light(0xffb400, 1.2), 0, -0.09, 0.055)); outlet.rotation.y = -1.1; outlet.visible = false; k.data.outlet = k.add(outlet, -0.16, 0.3, 0.34);
    const plug = group(mesh(k, box(0.14, 0.1, 0.1), { color: 0x222733, rough: 0.5 }), mesh(k, box(0.07, 0.018, 0.018), { color: 0xd8dde6, metal: 1, rough: 0.25 }, 0.1, 0, 0.026), mesh(k, box(0.07, 0.018, 0.018), { color: 0xd8dde6, metal: 1, rough: 0.25 }, 0.1, 0, -0.026), mesh(k, pipe([[-0.06, 0, 0], [-0.3, -0.06, 0.06], [-0.6, -0.26, 0.2], [-1.2, -0.28, 0.5]], 0.014, 24, 6), { color: 0x222733, rough: 0.6 })); plug.visible = false; k.data.plug = k.add(plug);
  },
  fx(k) {
    const d = k.data as unknown as { tree: THREE.Group; balls: THREE.Mesh[]; wire: THREE.Mesh; bulbs: THREE.InstancedMesh[]; star: THREE.Mesh; outlet: THREE.Group; plug: THREE.Group }, A = k.attacker, V = k.victim, tool = A.parts.armR?.object;
    k.on(0, () => k.dark(0.35)); if (tool) k.size(tool, 1.25); k.on(58, () => k.sfx('whoosh_huge'));
    k.on(66, () => { if (tool) k.hide(tool); d.tree.visible = true; k.dark(0); k.sfx('hit_tree'); k.sfx('ground_bounce'); k.vfx('super_hit', TX, 1, { scale: 1.3 }); k.vfx('snow_land', TX, 0.05, { scale: 1.8 }); k.word('PLANTED!', 0.4, 2.3, 1.2); });
    d.balls.forEach((b, i) => { const f = 75 + i * 4; if (k.t < f) return; pop(k, b, f, 6); k.on(f, () => k.sfx('ui_tick', { pitch: 0.8 + i * 0.08 })); }); k.on(96, () => { d.wire.visible = true; d.bulbs.forEach((b) => (b.visible = true)); k.sfx('scarf_copter', { gain: 0.5 }); });
    d.outlet.visible = d.plug.visible = k.t >= 115 && k.t < 128; d.plug.position.set(-0.62 + 0.24 * k.span(116, 126) ** 2, 0.33, 0.42);
    k.on(126, () => { k.sfx('tesla_zap'); k.sfx('hit_electric'); k.vfx('hit_electric', -0.2, 0.32, { scale: 0.8 }); }); k.on(128, () => { k.vfx('electric_aura', TX, 1, { scale: 1.5 }); k.sfx('tesla_zap', { pitch: 0.8 }); k.say('d', 'hurt_heavy'); }); k.on(139, () => { k.vfx('electric_aura', TX, 1.2, { scale: 1.3 }); k.sfx('tesla_charge', { gain: 0.6 }); });
    const on = k.t >= 126; d.bulbs.forEach((b, n) => (b.material as THREE.MeshBasicMaterial).color.copy(b.userData.c).multiplyScalar(!on ? 0.25 : k.t < 152 ? (Math.floor(k.t / 3 + n) % 2 ? 4 : 1) : Math.floor(k.t / 14 + n) % 2 ? 2.6 : 0.9));
    if (k.t >= 126 && k.t < 152) V.flashNow(Math.floor(k.t / 2) % 2 ? 0x06070c : 0xd8f4ff, 1.15);
    k.on(156, () => k.word('HMM.', -0.3, 2.2, 1)); k.on(166, () => { k.sfx('bell', { pitch: 1.5 }); k.vfx('flash_photo', -0.5, 2, { scale: 0.5 }); }); k.on(175, () => k.word('STAR MISSING', TX, 2.9, 0.9));
    k.on(195, () => k.sfx('whoosh_huge')); k.on(200, () => { k.sfx('super_hit'); k.sfx('firework_launch'); k.vfx('super_hit', 0.5, 1, { scale: 1.6 }); k.vfx('rocket_boost', TX, 1.6); k.shake(0.9); });
    k.on(219, () => { k.sfx('ui_unlock'); k.sfx('sleigh_bells'); k.vfx('confetti', TX, 2.9); k.word('PERFECT.', -0.4, 2.9, 1); }); if (k.t >= 214) { pop(k, d.star, 216, 8); if (k.t > 219) V.flashNow(0xffd070, 0.62); }
    // timber
    const u = k.span(231, 246), fall = (u * u * 88 - Math.sin(k.span(246, 250) * Math.PI) * 5) * (Math.PI / 180); d.tree.rotation.z = -fall; k.on(231, () => { k.sfx('glue_stretch', { pitch: 0.5 }); k.word('TIMBER!', -0.2, 2.6, 1.2); });
    if (k.t > 230 && V.override) { const y = H - 0.12; V.override.x = k.wx(TX + Math.sin(fall) * y); V.override.y = Math.max(0.25, Math.cos(fall) * y); V.override.pose = { ...V.override.pose, flip: -fall * 57.3 }; }
    k.on(246, () => { k.sfx('knockdown'); k.sfx('hit_tree'); k.shake(0.8); k.vfx('snow_land', 2.4, 0.1, { scale: 1.8 }); });
  },
};
const D = new THREE.Object3D();
export default s;
