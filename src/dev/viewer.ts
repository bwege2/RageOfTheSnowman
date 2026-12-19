// Neutral studio for looking at assets with the same renderer, tone mapping and lights as the game.
// URL parameters: yaw pitch dist tx ty tz fov (camera), t (freeze time in seconds), bg (hex), grid=0, floor=0
import * as THREE from 'three';
import { Pipeline } from '../render/pipeline.ts';
import { makeEnvironment } from '../render/env.ts';
import { makeCtx } from '../assets/mat.ts';
import type { BuildCtx } from '../assets/contracts.ts';

export const params = new URLSearchParams(location.search);
export const num = (k: string, d: number) => (params.has(k) ? Number(params.get(k)) : d);

export interface Viewer {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; ctx: BuildCtx; pipeline: Pipeline; key: THREE.DirectionalLight;
  /** called every frame; with ?t=1.5 time runs to 1.5 s in 1/60 s steps and then stays there (repeatable shots) */
  run(update: (dt: number, time: number) => void): void;
}

export function createViewer(o: { dist?: number; ty?: number; lights?: boolean; floor?: boolean } = {}): Viewer {
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#000';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;display:block';
  document.body.append(canvas);
  const pipeline = new Pipeline(canvas, 'high');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(params.has('bg') ? `#${params.get('bg')}` : '#141c3a');
  scene.environment = makeEnvironment(pipeline.renderer);
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(num('fov', 30), 1, 0.05, 300);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.6);
  if (o.lights !== false) {
    key.position.set(-3.5, 6, 5); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -2, near: 0.5, far: 20 });
    scene.add(key, new THREE.HemisphereLight(0x8fb4ff, 0x2a2148, 0.75));
  }
  if (o.floor !== false && params.get('floor') !== '0') {
    const f = new THREE.Mesh(new THREE.CircleGeometry(14, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5c6ea8, roughness: 0.95 }));
    f.receiveShadow = true; scene.add(f);
    if (params.get('grid') !== '0') { const g = new THREE.GridHelper(20, 40, 0x9fb4ff, 0x46568f); g.position.y = 0.002; scene.add(g); }
  }
  const yaw = num('yaw', 0) * Math.PI / 180, pitch = num('pitch', 6) * Math.PI / 180, dist = num('dist', o.dist ?? 4.5);
  const target = new THREE.Vector3(num('tx', 0), num('ty', o.ty ?? 0.9), num('tz', 0));
  // yaw 0 = game camera (looking along -z), yaw 90 = from the front of a character that faces +x
  camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  camera.lookAt(target);
  const size = () => { pipeline.resize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', size); size();
  const ctx = makeCtx();
  return {
    scene, camera, ctx, pipeline, key,
    run(update) {
      const freeze = params.has('t') ? num('t', 0) : -1;
      let time = 0, last = performance.now(), frames = 0;
      if (freeze >= 0) while (time < freeze) { const dt = Math.min(1 / 60, freeze - time); time += dt; ctx.fx.time.value = time; update(dt, time); if (dt < 1e-4) break; }
      const loop = (now: number) => {
        const dt = freeze >= 0 ? 0 : Math.min((now - last) / 1000, 0.05); last = now; time += dt; ctx.fx.time.value = time;
        if (freeze < 0) update(dt, time);
        pipeline.render(scene, camera, time);
        if (++frames === 3) (window as unknown as { __ready: boolean }).__ready = true;
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      (window as unknown as { __info: () => unknown }).__info = () => ({ calls: pipeline.renderer.info.render.calls, tris: pipeline.renderer.info.render.triangles, programs: pipeline.renderer.info.programs?.length });
    },
  };
}

/** Lay several objects out in a row, e.g. for an overview of all weapons. */
export function row(scene: THREE.Scene, objects: THREE.Object3D[], gap = 1.2): void {
  objects.forEach((o, i) => { const g = new THREE.Group(); g.position.x = (i - (objects.length - 1) / 2) * gap; g.add(o); scene.add(g); });
}
