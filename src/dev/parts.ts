// Preview of bolt-on parts and projectiles, attached to the stand-in body.
//   slot=arm|head|base|back|proj   id=bat (or a comma list; default: all of the slot)   cols=5
//   body=0 (part alone at the origin)   arm=R|L|both   sil=1 (black silhouettes)   pose=stand|crouch|air
//   active=0..1  speed=m/s  air=1  rage=0..1  ext=metres (glove)   plus the camera parameters of viewer.ts
//   Without `id` the camera is far away with a long lens, so every cell is seen from the same angle.
import * as THREE from 'three';
import { createViewer, params, num } from './viewer.ts';
import { placeholderBody } from './placeholder.ts';
import { applyPose, attachPart } from '../render/rig.ts';
import { BASES } from '../render/pose.ts';
import { makeCtx, PAL } from '../assets/mat.ts';
import type { ArmId, BackId, BaseId, HeadId, PartModel, ProjectileId } from '../assets/contracts.ts';
import { buildArm, buildBack, buildBase, buildHeadPart } from '../assets/parts/index.ts';
import { buildProjectile } from '../assets/projectiles.ts';

const IDS = {
  arm: ['twig', 'bat', 'chainsaw', 'sword', 'pan', 'fish', 'cane', 'tree', 'glove', 'chicken'],
  head: ['carrot', 'laser', 'chili', 'pot', 'gatling'],
  base: ['ball', 'wheels', 'tracks', 'spring', 'chair', 'robovac'],
  back: ['scarf', 'rocket', 'tesla', 'fireworks', 'sack', 'elf'],
  proj: ['snowball', 'carrot', 'rocket', 'gift', 'elf', 'parcel', 'egg', 'salt', 'paper', 'bottle', 'flame', 'sunflare', 'jet', 'tool', 'coin', 'stamp', 'glue', 'heart', 'bomb', 'sock'],
} as const;
type SlotName = keyof typeof IDS;

const slot = (params.get('slot') ?? 'arm') as SlotName;
const ids = params.get('id') ? params.get('id')!.split(',') : [...IDS[slot]];
const withBody = params.get('body') !== '0' && slot !== 'proj';
const cols = num('cols', Math.min(ids.length, slot === 'proj' ? 5 : 5));
const rows = Math.ceil(ids.length / cols);
const single = ids.length === 1;
const cw = slot === 'proj' ? 0.9 : num('cw', 2.3), ch = slot === 'proj' ? 0.8 : num('ch', 2.6);

const v = createViewer({ floor: rows === 1, dist: single ? (withBody ? 5.5 : 1.6) : 40, ty: single ? (withBody ? 1.0 : 0.3) : 0 });
if (!single) {
  // long lens: every cell is seen from the same direction
  const yaw = num('yaw', 0) * Math.PI / 180, pitch = num('pitch', 6) * Math.PI / 180, dist = num('dist', 40);
  const height = rows * ch, width = cols * cw;
  const cy = num('cy', slot === 'proj' ? 0 : (rows === 1 ? 1.0 : -((rows - 1) * ch) / 2 + 1.05) - (withBody ? 0 : 0.55));
  v.camera.fov = num('fov', 2 * Math.atan(Math.max(height, width / (innerWidth / innerHeight)) / 2 / dist) * 180 / Math.PI * 1.02);
  v.camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, cy + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
  v.camera.lookAt(0, cy, 0);
  v.camera.updateProjectionMatrix();
}
if (params.get('sil') === '1') {
  v.scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
  v.scene.background = new THREE.Color(0x9aa0aa);
}

const state = { dt: 0, time: 0, active: num('active', 0), speed: num('speed', 0), airborne: params.get('air') === '1', rage: num('rage', 0) };
const pose = BASES[(params.get('pose') as keyof typeof BASES) ?? 'stand'] ?? BASES.stand;
const updaters: ((dt: number, time: number) => void)[] = [];
const report: string[] = [];
const count = (o: THREE.Object3D) => {
  let meshes = 0, tris = 0;
  o.traverse((m) => { const mesh = m as THREE.Mesh; if (!mesh.isMesh) return; meshes++; const g = mesh.geometry; const n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * ((mesh as unknown as THREE.InstancedMesh).isInstancedMesh ? (mesh as unknown as THREE.InstancedMesh).count : 1); });
  return `${meshes} calls ${Math.round(tris)} tris`;
};

ids.forEach((id, i) => {
  const cell = new THREE.Group();
  cell.position.set(((i % cols) - (cols - 1) / 2) * cw, -Math.floor(i / cols) * ch + (slot === 'proj' ? ((rows - 1) * ch) / 2 : 0), 0);
  v.scene.add(cell);
  const ctx = makeCtx(i % 2 ? PAL.p2 : PAL.p1);
  if (slot === 'proj') {
    const p = buildProjectile(ctx, id as ProjectileId);
    cell.add(p.object);
    updaters.push((dt, t) => p.update(dt, t));
    report.push(`${id}: ${count(p.object)}`);
    return;
  }
  const parts: PartModel[] = [];
  const make = (): PartModel => slot === 'arm' ? buildArm(ctx, id as ArmId) : slot === 'head' ? buildHeadPart(ctx, id as HeadId) : slot === 'base' ? buildBase(ctx, id as BaseId) : buildBack(ctx, id as BackId);
  if (!withBody) {
    const p = make(); parts.push(p); cell.add(p.object);
    report.push(`${id}: ${count(p.object)}${p.tip ? ` tip y=${p.tip.position.y.toFixed(3)}` : ''}${p.lift !== undefined ? ` lift=${p.lift}` : ''}`);
  } else {
    const body = placeholderBody(ctx, 0);
    cell.add(body.root);
    // stand-in fists, so that grips can be judged
    for (const a of [body.armL, body.armR]) {
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8).scale(1, 1.1, 1).translate(0, 0.06, 0), new THREE.MeshStandardMaterial({ color: 0x6b4128, roughness: 0.8 }));
      fist.visible = params.get('fist') !== '0'; a.hand.add(fist);
    }
    let lift = 0;
    const arm = params.get('arm') ?? 'R';
    const where = slot === 'arm' ? (arm === 'both' ? ['armR', 'armL'] : arm === 'L' ? ['armL'] : ['armR']) : [slot];
    for (const w of where) {
      const p = make(); parts.push(p);
      attachPart(body, w as 'armL' | 'armR' | 'head' | 'base' | 'back', p);
      if (p.lift) lift = p.lift;
      if (w === where[0]) report.push(`${id}: ${count(p.object)}${p.tip ? ` tip y=${p.tip.position.y.toFixed(3)}` : ''}${p.lift !== undefined ? ` lift=${p.lift}` : ''}`);
    }
    updaters.push(() => applyPose(body, pose, { x: 0, y: state.airborne ? 0.5 : 0, facing: params.get('facing') === '-1' ? -1 : 1, lift, rolling: 0 }));
  }
  if (params.has('ext')) for (const p of parts) (p.object.userData.extend as ((m: number) => void) | undefined)?.(num('ext', 0));
  if (params.get('marks') === '1') for (const p of parts) for (const e of [p.tip, p.hilt, p.muzzle]) if (e) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.02), new THREE.MeshBasicMaterial({ color: e === p.muzzle ? 0x00ff00 : 0xff00ff, depthTest: false })); m.renderOrder = 99; e.add(m); if (e === p.muzzle) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.008).translate(0.1, 0, 0), m.material); a.renderOrder = 99; e.add(a); } }
  updaters.push((dt, t) => { state.dt = dt; state.time = t; if (params.get('land') && t > num('land', 1)) state.airborne = false; for (const p of parts) p.update?.(state); });
});
console.log(report.join('\n'));
v.run((dt, t) => { for (const u of updaters) u(dt, t); });
