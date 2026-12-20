// Preview of the snowman, costumes and hats.
//   view=one|faces|mass|costumes|hats   pose=stand|crouch|air   face= mass= dents= rage= costume= hat= seed= facing=
//   only=head (hide the body)   cols= gap= rowgap=   ids=a,b,c (subset for costumes / hats / faces)   p2=1 (pink side)
import * as THREE from 'three';
import { createViewer, num, params } from './viewer.ts';
import { buildSnowman } from '../assets/snowman.ts';
import { buildHat } from '../assets/hats.ts';
import { makeCtx, PAL, rng } from '../assets/mat.ts';
import { applyPose, attachPart } from '../render/rig.ts';
import { BASES, pose as mkPose, type Pose } from '../render/pose.ts';
import type { BodyModel, BuildCtx, CostumeId, Face, HatId, PartModel, Segment } from '../assets/contracts.ts';

const FACE_IDS: Face[] = ['neutral', 'angry', 'effort', 'pain', 'shock', 'dizzy', 'ko', 'grin', 'smug', 'sad'];
const COSTUME_IDS: CostumeId[] = ['paul', 'sloppy', 'klaus', 'karen', 'chad', 'harry', 'bernd', 'frostine', 'dennis', 'nils'];
const HAT_IDS: HatId[] = ['tophat', 'santa', 'cone', 'chef', 'ushanka', 'party', 'beer', 'crown', 'halo', 'viking', 'propeller', 'headset', 'bucket', 'duck', 'none'];

interface Opt { costume?: CostumeId | null; hat?: HatId; face?: Face; mass?: number; dents?: number; rage?: number; seed?: number; p2?: boolean }
interface Item { body: BodyModel; ctx: BuildCtx; hat: PartModel | null; x: number; y: number }

const v = createViewer();
const view = params.get('view') ?? 'one';
const basePose: Pose = BASES[(params.get('pose') as keyof typeof BASES) ?? 'stand'] ?? BASES.stand;
const usePose: Pose = params.has('hturn') ? mkPose({ hturn: num('hturn', 22) }, basePose) : basePose;
const facing = params.get('facing') === '-1' ? -1 : 1;
const items: Item[] = [];

function make(o: Opt, x: number, y: number): void {
  const ctx = makeCtx(o.p2 ?? params.get('p2') === '1' ? PAL.p2 : PAL.p1);
  const body = buildSnowman(ctx, { costume: o.costume ?? null, seed: o.seed ?? num('seed', 1) });
  body.setMass(o.mass ?? num('mass', 1));
  body.setFace(o.face ?? (params.get('face') as Face) ?? 'neutral');
  ctx.fx.rage.value = o.rage ?? num('rage', 0);
  const r = rng(77);
  const n = o.dents ?? num('dents', 0);
  const dir = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const s: Segment = (['mid', 'base', 'head'] as const)[i % 3];
    dir.set(0.3 + r() * 0.9, r() * 1.4 - 0.5, r() * 1.6 - 0.5).normalize();
    body.dent(s, dir, 0.35 + r() * 0.65);
  }
  let hat: PartModel | null = null;
  const hid = o.hat ?? (params.get('hat') as HatId | null);
  if (hid) { hat = buildHat(ctx, hid); attachPart(body, 'hat', hat); }
  if (params.get('only') === 'head') for (const c of body.root.children) if (c !== body.head) c.visible = false;
  if (params.get('nose') === '0') body.setNoseVisible(false);
  v.scene.add(body.root);
  items.push({ body, ctx, hat, x, y });
}

const pick = <T extends string>(all: T[]): T[] => (params.has('ids') ? (params.get('ids')!.split(',') as T[]) : all);
let list: Opt[] = [{}];
if (view === 'faces') list = pick(FACE_IDS).map((face) => ({ face }));
else if (view === 'mass') list = [{ mass: 1.2 }, { mass: 1 }, { mass: 0.5, dents: 9 }, { mass: 0.1, dents: 18, rage: 1 }];
else if (view === 'costumes') list = pick(COSTUME_IDS).map((costume, i) => ({ costume, p2: i % 2 === 1 }));
else if (view === 'hats') list = pick(HAT_IDS).map((hat) => ({ hat }));
if (params.has('costume')) for (const o of list) o.costume = params.get('costume') as CostumeId;
const cols = num('cols', view === 'faces' || view === 'hats' || view === 'costumes' ? 5 : list.length), gap = num('gap', 1.3), rowgap = num('rowgap', 2.1);
const rows = Math.ceil(list.length / cols);
list.forEach((o, i) => make(o, ((i % cols) - (Math.min(cols, list.length) - 1) / 2) * gap, (rows - 1 - Math.floor(i / cols)) * rowgap));

const part = { dt: 0, time: 0, active: num('active', 0), speed: num('speed', 0), airborne: false, rage: 0 };
v.run((dt, time) => {
  for (const it of items) {
    it.ctx.fx.time.value = time;
    applyPose(it.body, usePose, { x: it.x, y: it.y, facing, lift: 0, rolling: num('roll', 0) });
    it.body.update(dt, time);
    part.dt = dt; part.time = time;
    it.hat?.update?.(part);
  }
});

(window as unknown as { __stats: () => unknown }).__stats = () => items.slice(0, 12).map((it) => {
  let calls = 0, tris = 0;
  it.body.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.visible) return;
    const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3;
    calls++; tris += n * ((m as unknown as THREE.InstancedMesh).count ?? 1);
  });
  return `${calls} calls / ${Math.round(tris)} tris / h=${(it.body.dims.headY + it.body.dims.headR).toFixed(3)}`;
});
// debug: names of meshes whose positions contain NaN
(window as unknown as { __nan: () => unknown }).__nan = () => {
  const out: string[] = [];
  items.forEach((it, i) => it.body.root.traverse((o) => {
    const p = (o as THREE.Mesh).geometry?.attributes.position; if (!p) return;
    let n = 0; for (let k = 0; k < p.array.length; k++) if (Number.isNaN(p.array[k])) n++;
    if (n) { let path = o.name || o.type, q = o.parent; while (q && q !== it.body.root) { path = (q.name || q.type) + '/' + path; q = q.parent; } out.push(`${i}:${path}:${n}/${p.array.length}`); }
  }));
  return out;
};
