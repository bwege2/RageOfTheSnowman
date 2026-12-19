// Simple stand-in body so that game code and animation do not have to wait for the final models.
import * as THREE from 'three';
import { SNOWMAN_DIMS, type ArmModel, type BodyModel, type BuildCtx } from '../assets/contracts.ts';
import { mat, PAL } from '../assets/mat.ts';

export function placeholderBody(ctx: BuildCtx, weapon = 0.8): BodyModel {
  const dims = { ...SNOWMAN_DIMS };
  const root = new THREE.Group();
  const snow = mat(ctx, { color: 0xe9f3ff, rough: 0.85 }), coal = mat(ctx, { color: PAL.coal, rough: 0.5 }), wood = mat(ctx, { color: PAL.wood });
  const ball = (r: number) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), snow); m.castShadow = true; m.receiveShadow = true; g.add(m); root.add(g); return g; };
  const base = ball(dims.baseR), mid = ball(dims.midR), head = ball(dims.headR);
  const dot = (parent: THREE.Object3D, x: number, y: number, z: number, r: number, m = coal) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), m); o.position.set(x, y, z); parent.add(o); };
  for (const y of [-0.12, 0, 0.12]) dot(mid, Math.sqrt(dims.midR ** 2 - y * y), y, 0, 0.035);
  dot(head, 0.22, 0.07, 0.09, 0.035); dot(head, 0.22, 0.07, -0.09, 0.035);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 12).rotateZ(-Math.PI / 2).translate(0.36, 0, 0), mat(ctx, { color: PAL.carrot })); head.add(nose);
  const arm = (): ArmModel => {
    const seg = (l: number, r: number) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, l, 8).translate(0, l / 2, 0), wood)); root.add(g); return g; };
    const upper = seg(dims.upperArm, 0.035), fore = seg(dims.foreArm, 0.028), hand = new THREE.Group(); root.add(hand);
    if (weapon) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.07, weapon, 0.03).translate(0, weapon / 2, 0), mat(ctx, { color: PAL.steel, metal: 0.8, rough: 0.3 })); hand.add(w); }
    return { upper, fore, hand };
  };
  const armL = arm(), armR = arm();
  const sock = (p: THREE.Object3D, y = 0) => { const o = new THREE.Object3D(); o.position.y = y; p.add(o); return o; };
  return {
    root, dims, base, mid, head, armL, armR, hatSocket: sock(head, dims.headR), backSocket: sock(mid), headSocket: sock(head), baseSocket: sock(base, -dims.baseY),
    setFace() {}, dent() {}, heal() {}, setNoseVisible(v) { nose.visible = v; }, update() {}, dispose() {},
    setMass(m) { const s = 0.8 + 0.2 * Math.min(m, 1.2); base.children[0].scale.setScalar(s); mid.children[0].scale.setScalar(s); head.children[0].scale.setScalar(s); dims.baseY = SNOWMAN_DIMS.baseY * s; dims.midY = SNOWMAN_DIMS.midY * s; dims.headY = SNOWMAN_DIMS.headY * s; },
  };
}
