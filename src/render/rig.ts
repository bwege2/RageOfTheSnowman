// Turns a Pose into transforms of a BodyModel (two-bone IK for the arms, stacked balls for the body).
import * as THREE from 'three';
import type { BodyModel, PartModel } from '../assets/contracts.ts';
import type { Pose } from './pose.ts';

const D = Math.PI / 180;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
const B = new THREE.Vector3(), M = new THREE.Vector3(), H = new THREE.Vector3(), S = new THREE.Vector3(), T = new THREE.Vector3();
const E = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), pole = new THREE.Vector3();

export interface RigInput {
  /** world position of the feet */
  x: number; y: number; z?: number;
  facing: 1 | -1;
  /** height the base part adds below the body */
  lift: number;
  /** rolling angle of the lower ball in radians (from distance travelled) */
  rolling: number;
  /** overall scale */
  scale?: number;
  /** how far the lower part reaches to the front and to the back: a lying body rests on that */
  lay?: readonly [number, number];
}
const BALL = 0.42, lays = new WeakMap<object, readonly [number, number]>(), box = new THREE.Box3();
/** front and back of a lower part, measured once. Thin handles and aerials may sink into the snow */
export function layOf(part: { object: THREE.Object3D } | null | undefined): readonly [number, number] | undefined {
  if (!part) return undefined; let l = lays.get(part);
  if (!l) {
    const o = part.object, p = o.parent, at = o.position.clone(), q = o.quaternion.clone(), s = o.scale.clone(); o.removeFromParent(); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); o.updateMatrixWorld(true); box.setFromObject(o);
    p?.add(o); o.position.copy(at); o.quaternion.copy(q); o.scale.copy(s); o.updateMatrixWorld(true);
    const c = (v: number) => Math.min(0.56, Math.max(BALL, v)); l = [c(box.max.x), c(-box.min.x)]; lays.set(part, l);
  }
  return l;
}

export function applyPose(body: BodyModel, p: Pose, i: RigInput): void {
  const d = body.dims;
  const k = d.headY / 1.5; // scale of hand targets and offsets for bigger or smaller bodies
  const lean = p.lean * D, lift = i.lift;

  B.set(p.bx * k, d.baseY + lift + (p.by - p.crouch * 0.1) * k, p.bz * k);
  q1.setFromAxisAngle(Z, -lean);
  v1.set(0, d.midY - d.baseY - p.crouch * 0.2 * k, 0).applyQuaternion(q1);
  M.copy(B).add(v1); M.x += p.mx * k; M.y += p.my * k; M.z += p.mz * k;
  q2.setFromAxisAngle(Z, -lean * 1.25);
  v1.set(0, d.headY - d.midY - p.crouch * 0.1 * k, 0).applyQuaternion(q2);
  H.copy(M).add(v1); H.x += p.hx * k; H.y += p.hy * k; H.z += p.hz * k;

  const squash = (o: THREE.Object3D, s: number) => o.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
  body.base.position.copy(B);
  squash(body.base, p.bsq + p.crouch * 0.14);
  body.base.quaternion.setFromAxisAngle(Z, -i.rolling - p.broll * D);
  body.mid.position.copy(M);
  squash(body.mid, p.msq + p.crouch * 0.08);
  body.mid.quaternion.copy(q1).multiply(q3.setFromAxisAngle(Y, p.twist * D));
  body.head.position.copy(H);
  squash(body.head, p.hsq);
  body.head.quaternion.setFromAxisAngle(Z, -lean * 0.45 - p.hnod * D)
    .multiply(q3.setFromAxisAngle(Y, -p.hturn * D)).multiply(q3.setFromAxisAngle(X, p.htilt * D));

  arm(body, 'L', p.lx, p.ly, p.lz, p.lp, p.lw, p.lr, k, lift);
  arm(body, 'R', p.rx, p.ry, p.rz, p.rp, p.rw, p.rr, k, lift);

  // whole body rotation around its centre, mirrored by facing
  const r = body.root, pivot = (d.midY * 0.85 + lift);
  const sc = i.scale ?? 1;
  q1.setFromAxisAngle(Z, -p.flip * D).multiply(q2.setFromAxisAngle(Y, p.spin * D)).multiply(q3.setFromAxisAngle(X, p.roll * D));
  v1.set(0, pivot, 0); v2.copy(v1).applyQuaternion(q1); v1.sub(v2);
  v1.x += p.x * k; v1.y += p.y * k;
  // clips are made for the snowball: somebody who lies down leaves the height of wheels and springs behind and rests on their edge
  const s = Math.sin(p.flip * D); v1.y += Math.max(0, (i.lay?.[s > 0 ? 0 : 1] ?? BALL) - BALL) * Math.abs(s) - lift * Math.min(1, 1 - Math.cos(p.flip * D));
  r.position.set(i.x + v1.x * i.facing * sc, i.y + v1.y * sc, (i.z ?? 0) + v1.z * sc);
  r.quaternion.set(q1.x, q1.y * i.facing, q1.z * i.facing, q1.w);
  r.scale.set(i.facing * sc, sc, sc);
}

function arm(body: BodyModel, side: 'L' | 'R', tx: number, ty: number, tz: number, pitch: number, yaw: number, roll: number, k: number, lift: number) {
  const a = side === 'L' ? body.armL : body.armR;
  const sh = side === 'L' ? body.dims.shoulderL : body.dims.shoulderR;
  const la = body.dims.upperArm, lb = body.dims.foreArm, out = side === 'L' ? -1 : 1;
  S.set(sh[0], sh[1], sh[2]).multiply(body.mid.scale).applyQuaternion(body.mid.quaternion).add(body.mid.position);
  T.set(tx * k, ty * k + lift, tz * k);
  v1.copy(T).sub(S);
  let dist = Math.max(v1.length(), 0.05);
  const reach = (la + lb) * 0.995;
  let st = 1;
  if (dist > reach) { st = Math.min(dist / reach, 1.7); if (dist > reach * 1.7) { v1.multiplyScalar((reach * 1.7) / dist); dist = reach * 1.7; T.copy(S).add(v1); } }
  const A = la * st, C = lb * st;
  v1.normalize();
  const along = Math.min((A * A - C * C + dist * dist) / (2 * dist), A);
  const h = Math.sqrt(Math.max(A * A - along * along, 0));
  // elbows point down, outwards and a little back
  pole.set(-0.45, -0.8, out * 0.55);
  pole.addScaledVector(v1, -pole.dot(v1));
  if (pole.lengthSq() < 1e-6) pole.set(0, 0, out);
  pole.normalize();
  E.copy(S).addScaledVector(v1, along).addScaledVector(pole, h);
  a.upper.position.copy(S);
  a.upper.quaternion.setFromUnitVectors(Y, v2.copy(E).sub(S).normalize());
  a.upper.scale.set(1, st, 1);
  a.fore.position.copy(E);
  a.fore.quaternion.setFromUnitVectors(Y, v2.copy(T).sub(E).normalize());
  a.fore.scale.set(1, st, 1);
  a.hand.position.copy(T);
  a.hand.quaternion.setFromAxisAngle(Y, -yaw * D).multiply(q1.setFromAxisAngle(Z, (pitch - 90) * D)).multiply(q2.setFromAxisAngle(Y, roll * D));
}

export type Slot = 'armL' | 'armR' | 'head' | 'base' | 'back' | 'hat';
/** Bolt a part onto a body. Returns a function that takes it off again. */
export function attachPart(body: BodyModel, slot: Slot, part: PartModel): () => void {
  const socket = slot === 'armL' ? body.armL.hand : slot === 'armR' ? body.armR.hand : slot === 'head' ? body.headSocket
    : slot === 'back' ? body.backSocket : slot === 'hat' ? body.hatSocket : body.root;
  socket.add(part.object);
  if (part.hidesNose) body.setNoseVisible(false);
  return () => { socket.remove(part.object); if (part.hidesNose) body.setNoseVisible(true); };
}
