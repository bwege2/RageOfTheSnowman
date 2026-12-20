// Preview of the six bosses. ids=steve,guenther,...  pose=stand|crouch  face= mass= dents= facing= arms=0 phase=1..3 drunk= green= active= gap=
import * as THREE from 'three';
import { createViewer, num, params } from './viewer.ts';
import { makeCtx, PAL, rng } from '../assets/mat.ts';
import { applyPose, attachPart } from '../render/rig.ts';
import { BASES, pose as mkPose } from '../render/pose.ts';
import { buildBoss, buildBossArm } from '../assets/bosses/index.ts';
import type { BossId, Face, PartModel, Segment } from '../assets/contracts.ts';

const v = createViewer(), ids = (params.get('ids') ?? 'steve,guenther,bunny,santa,sun,ruprecht').split(',') as BossId[], gap = num('gap', 1.9), facing = params.get('facing') === '-1' ? -1 : 1;
const base = BASES[(params.get('pose') as keyof typeof BASES) ?? 'stand'] ?? BASES.stand, pose = params.has('hturn') ? mkPose({ hturn: num('hturn', 22) }, base) : base;
const items = ids.map((id, i) => {
  const ctx = makeCtx(PAL.p2), body = buildBoss(ctx, id), parts: PartModel[] = [];
  body.setMass(num('mass', 1)); body.setFace((params.get('face') as Face) ?? 'neutral'); ctx.fx.rage.value = num('rage', 0);
  if (params.get('arms') !== '0') for (const s of ['L', 'R'] as const) { const p = buildBossArm(ctx, id, s); if (p) { attachPart(body, s === 'L' ? 'armL' : 'armR', p); parts.push(p); } }
  const u = body.root.userData as Record<string, ((n: number) => void) | undefined>;
  if (params.has('phase')) u.setPhase?.(num('phase', 1)); if (params.has('drunk')) u.setDrunk?.(num('drunk', 0)); if (params.has('green')) u.setGreen?.(num('green', 0));
  const r = rng(77), dir = new THREE.Vector3(); for (let n = 0; n < num('dents', 0); n++) { dir.set(0.3 + r() * 0.9, r() * 1.4 - 0.5, r() * 1.6 - 0.5).normalize(); body.dent((['mid', 'base', 'head'] as Segment[])[n % 3], dir, 0.35 + r() * 0.65); }
  v.scene.add(body.root); return { id, body, ctx, parts, x: (i - (ids.length - 1) / 2) * gap };
});
const st = { dt: 0, time: 0, active: num('active', 0), speed: num('speed', 0), airborne: false, rage: num('rage', 0) };
v.run((dt, time) => { for (const it of items) { it.ctx.fx.time.value = time; applyPose(it.body, pose, { x: it.x, y: 0, facing, lift: 0, rolling: num('roll', 0) }); it.body.update(dt, time); st.dt = dt; st.time = time; for (const p of it.parts) p.update?.(st); } });
(window as unknown as { __stats: () => unknown }).__stats = () => items.map((it) => { let calls = 0, tris = 0; it.body.root.traverseVisible((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry; calls++; tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * ((m as unknown as THREE.InstancedMesh).count ?? 1); }); return `${it.id}: ${calls} calls, ${Math.round(tris)} tris, ${(it.body.dims.headY + it.body.dims.headR).toFixed(2)} m`; });
