// Preview of the stages factory, summit, basement and shop with the game's renderer.
// URL: stage=factory|summit|basement|shop, camera as in viewer.ts (tx ty tz dist yaw pitch fov, t = freeze time),
// ev=heavy (StageEvent fired `evt` seconds before the freeze time, default 0.25) evx=0, heat=0..1, fighters=0,
// focus=x (where the key light looks), env=0.55 (environment intensity)
import * as THREE from 'three';
import { createViewer, params, num } from './viewer.ts';
import { placeholderBody } from './placeholder.ts';
import { applyPose } from '../render/rig.ts';
import { BASES } from '../render/pose.ts';
import type { StageEvent, StageModel } from '../assets/contracts.ts';

const mods = import.meta.glob('../assets/stages/{factory,summit,basement,shop}.ts') as Record<string, () => Promise<{ build(r: THREE.WebGLRenderer): StageModel }>>;
const name = params.get('stage') ?? 'factory';
const isShop = name === 'shop';
const v = createViewer({ lights: false, floor: false, dist: isShop ? 4.61 : 6.5, ty: isShop ? 1.0 : 1.1 });
if (isShop && !params.has('tx')) { v.camera.position.set(0.6, 1.3, 4.6); v.camera.lookAt(0.6, 1.0, 0); }

const mod = await mods[`../assets/stages/${name}.ts`]();
const t0 = performance.now();
const stage = mod.build(v.pipeline.renderer);
const buildMs = Math.round(performance.now() - t0);
console.log(`build ${name}: ${buildMs} ms`);

v.scene.add(stage.group);
v.scene.background = stage.background;
if (stage.fog) v.scene.fog = new THREE.Fog(stage.fog.color, stage.fog.near, stage.fog.far);
v.scene.environmentIntensity = num('env', 0.55);
const g = stage.grade ?? {};
if (g.exposure !== undefined) v.pipeline.grade.exposure = g.exposure;
if (g.saturation !== undefined) v.pipeline.grade.saturation = g.saturation;
if (g.bloom !== undefined) v.pipeline.grade.bloom = g.bloom;
if (g.shadows !== undefined) v.pipeline.grade.shadows.setHex(g.shadows);
if (g.highlights !== undefined) v.pipeline.grade.highlights.setHex(g.highlights);
v.ctx.fx.rimColor.value.setHex(stage.rim);

// the game moves the key light along with the fighters
const focus = num('focus', num('tx', 0));
const keyBase = stage.key.position.clone();
stage.key.position.x = keyBase.x + focus; stage.key.target.position.x = focus;

if (params.get('fighters') !== '0') {
  if (isShop) {
    const b = placeholderBody(v.ctx, 0); v.scene.add(b.root);
    applyPose(b, BASES.stand, { x: 0, y: 0, facing: 1, lift: 0, rolling: 0 });
    const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 1.5, 6, 14), new THREE.MeshStandardMaterial({ color: 0x1a1820, roughness: 0.8 }));
    r.position.set(1.9, 1.1, -1.3); r.castShadow = true; v.scene.add(r);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x9a9aa0 }));
    beard.position.set(1.9, 1.62, -1.05); beard.rotation.x = Math.PI; v.scene.add(beard);
  } else {
    const a = placeholderBody(v.ctx), b = placeholderBody(v.ctx);
    v.scene.add(a.root, b.root);
    applyPose(a, BASES.stand, { x: focus - 1.1, y: 0, facing: 1, lift: 0, rolling: 0 });
    applyPose(b, BASES.stand, { x: focus + 1.1, y: 0, facing: -1, lift: 0, rolling: 0 });
  }
}

const ev = params.get('ev') as StageEvent | null, evx = num('evx', focus), evAt = num('t', 0) - num('evt', 0.25);
let fired = false;
if (params.has('heat')) stage.setHeat?.(num('heat', 0));
v.run((dt, time) => {
  if (ev && !fired && time >= evAt) { fired = true; stage.react(ev, evx); }
  if (stage.fog && v.scene.fog) { const f = v.scene.fog as THREE.Fog; f.color.setHex(stage.fog.color); f.near = stage.fog.near; f.far = stage.fog.far; }
  stage.update(dt, time);
});
const info = (window as unknown as { __info: () => Record<string, unknown> }).__info;
(window as unknown as { __info: () => unknown }).__info = () => ({ ...info(), buildMs, textures: v.pipeline.renderer.info.memory.textures, geometries: v.pipeline.renderer.info.memory.geometries });
(window as unknown as { __stage: StageModel }).__stage = stage;
