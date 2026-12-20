// Contact sheets of animation clips, rendered with the real models.
//   clips=r.bat.st,l.bat.st,idle   one row per clip: move ids (see docs/MOVES.md), slots (stH) or state clips
//   cols=8                         frames per row (spread over startup / active / recovery), or at=1,5,9,12 exact frames
//   a=armR:bat,armL:twig,base:ball loadout (boss:santa or costume:karen work too)
//   boxes=1 hit boxes (red) and hurt boxes (blue)   foe=1.0 opponent at that distance   tile=300   yaw=0   hp=1 (mass)
import * as THREE from 'three';
import type { BossId, CostumeId } from '../assets/contracts.ts';
import { loadCore } from '../assets/registry.ts';
import '../assets/anim/index.ts';
import { makeEnvironment } from '../render/env.ts';
import { FighterView } from '../render/fighterView.ts';
import { moveClip, sample, stateClip } from '../render/anim.ts';
import { CHANNELS, type Pose } from '../render/pose.ts';
import { Pipeline } from '../render/pipeline.ts';
import { buildDef, STARTER } from '../sim/loadout.ts';
import { hurtBoxes } from '../sim/step.ts';
import { bossDef } from '../game/opponents.ts';
import type { Loadout, Move, Slot } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { num, params } from './viewer.ts';

const tile = num('tile', 300), cols = params.has('at') ? params.get('at')!.split(',').length : num('cols', 8);
const rows = (params.get('clips') ?? 'idle').split(',');
const o = Object.fromEntries((params.get('a') ?? '').split(',').filter(Boolean).map((x) => x.split(':')));
const def = o.boss ? bossDef(o.boss as BossId) : buildDef('a', 'a', { ...STARTER, ...o } as Loadout, { extra: { costume: (o.costume as CostumeId) ?? null } });
const out = document.createElement('canvas'); out.width = cols * tile; out.height = rows.length * tile;
document.body.style.cssText = 'margin:0;background:#0b1030'; out.style.cssText = 'width:100vw;height:auto;display:block'; document.body.append(out);
const g2 = out.getContext('2d')!;
const gl = document.createElement('canvas'), pipeline = new Pipeline(gl, 'high'); pipeline.resize(tile, tile); pipeline.grade.vignette = 0; pipeline.grade.grain = 0;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1b2550); scene.environment = makeEnvironment(pipeline.renderer); scene.environmentIntensity = 0.6;
const key = new THREE.DirectionalLight(0xfff0dc, 2.8); key.position.set(-3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -2 });
scene.add(key, new THREE.HemisphereLight(0x8fb4ff, 0x2a2148, 0.8));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5c6ea8, roughness: 0.95 })); floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100), yaw = (num('yaw', 0) * Math.PI) / 180, cx = num('cx', 0.35), cy = num('cy', 1.05), dist = num('dist', 5.2);
cam.position.set(cx + Math.sin(yaw) * dist, cy + 0.2, Math.cos(yaw) * dist); cam.lookAt(cx, cy, 0);

await loadCore();
const w = createWorld([def, buildDef('b', 'b', STARTER)], { noPiles: true }, 1); w.phase = 'fight';
const view = new FighterView(def, 0, 0x19c8ff); await view.build(); scene.add(view.group);
const foe = new FighterView(w.defs[1], 1, 0xff3d6e); if (params.has('foe')) { await foe.build(); scene.add(foe.group); }
const lines = new THREE.Group(); scene.add(lines);
const rect = (b: number[], x: number, y: number, c: number) => { const p = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]], [b[0], b[1]]].map(([u, v]) => new THREE.Vector3(x + u, y + v, 0.6)); lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: c, depthTest: false, transparent: true }))); };
const byId = (id: string): Move | undefined => Object.values(def.moves).find((m) => m.id === id || m.slot === (id as Slot) || m.clip === id);
const buf = new Float32Array(CHANNELS.length);

for (let r = 0; r < rows.length; r++) {
  const mv = byId(rows[r]), b = mv ? moveClip(mv) : stateClip(rows[r]);
  for (let c = 0; c < cols; c++) {
    let t: number, label: string;
    if (mv) {
      const u = (c / (cols - 1)) * 3;
      t = params.has('at') ? Number(params.get('at')!.split(',')[c]) : Math.round(u <= 1.2 ? 1 + (mv.first - 1) * Math.min(1, u / 1.2) : u <= 1.75 ? mv.first + ((mv.last - mv.first) * (u - 1.2)) / 0.55 : mv.last + 1 + ((mv.total - mv.last - 1) * (u - 1.75)) / 1.25);
      label = `${t} ${t < mv.first ? 'startup' : t <= mv.last ? 'ACTIVE' : 'recovery'}`;
    } else { t = params.has('at') ? Number(params.get('at')!.split(',')[c]) : b.clip.loop ? c / cols : c / (cols - 1); label = t.toFixed(2); }
    const f = w.f[0]; f.x = 0; f.y = 0; f.facing = 1; f.hp = def.maxHp * num('hp', 1); f.state = mv ? 'attack' : 'idle'; f.slot = mv?.slot ?? null; f.mt = t; f.crouch = mv?.stance === 'crouch';
    if (mv) { let dx = 0; for (const [p, q, d] of mv.motion ?? []) dx += d * Math.min(1, Math.max(0, (t - p + 1) / (q - p + 1))); f.x = params.has('move') ? dx : 0; if (mv.stance === 'air') f.y = 0.75; if (mv.jump && t >= mv.jump.f) { const k = t - mv.jump.f; f.y = Math.max(0, mv.jump.vy * k - ((mv.jump.g ?? 0.011) * k * k) / 2); } }
    sample(b, t, buf);
    const pose: Partial<Pose> = {}; CHANNELS.forEach((ch, i) => { pose[ch] = buf[i]; });
    view.override = { pose, face: (Array.isArray(b.clip.face) ? b.faces.filter(([at]) => at <= t).pop()?.[1] : b.clip.face) ?? (mv ? 'effort' : 'neutral') };
    for (let i = 0; i < 12; i++) view.update(f, w, 1 / 60, 1 + c * 0.1 + i / 60, false);
    if (params.has('foe')) { w.f[1].x = num('foe', 1); w.f[1].facing = -1; w.f[1].state = 'idle'; foe.update(w.f[1], w, 1 / 60, 1, false); }
    lines.clear();
    if (params.get('boxes') === '1' && mv) {
      for (const h of mv.hits) if (t >= h.from && t <= h.to) for (const q of (typeof h.box[0] === 'number' ? [h.box] : h.box) as number[][]) rect(q, f.x, f.y, 0xff2040);
      for (const q of hurtBoxes(w, f)) rect(q, f.x, f.y, 0x40c8ff);
    }
    pipeline.render(scene, cam, 1);
    g2.drawImage(gl, c * tile, r * tile, tile, tile);
    g2.fillStyle = label.includes('ACTIVE') ? '#ff5a70' : '#cfe0ff'; g2.font = `${Math.round(tile * 0.055)}px sans-serif`; g2.fillText((c === 0 ? `${rows[r]}  ` : '') + label, c * tile + 6, r * tile + tile * 0.07);
    g2.strokeStyle = '#33407a'; g2.strokeRect(c * tile, r * tile, tile, tile);
  }
}
(globalThis as unknown as { __ready: boolean }).__ready = true;
