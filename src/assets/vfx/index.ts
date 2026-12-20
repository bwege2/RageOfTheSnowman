// Fight effects. createVfx() builds one system (all sprites in one draw call, snow lumps in a second one),
// createTrail() a weapon ribbon. See recipes.ts for what each effect is made of.
import * as THREE from 'three';
import type { LoopFx, LoopKind, VfxKind, VfxOpts, VfxSystem } from '../contracts.ts';
import { Beam } from './beam.ts';
import { Chunks } from './chunks.ts';
import { Loops } from './loops.ts';
import { bind, SCR, spawn } from './recipes.ts';
import { ScreenFx } from './screen.ts';
import { SpriteBatch } from './sprites.ts';
import { hxTo, PALETTE as P, type Col } from './util.ts';
import { Words } from './words.ts';

export { createTrail } from './trail.ts';
export { KINDS } from './recipes.ts';

export interface VfxSystemX extends VfxSystem {
  /** compile all shaders now (otherwise they are compiled in the first two rendered frames) */
  warmup(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void;
  dispose(): void;
}

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createVfx(): VfxSystemX {
  const group = new THREE.Group();
  const sprites = new SpriteBatch(), chunks = new Chunks(), words = new Words();
  const back = new ScreenFx(false), over = new ScreenFx(true);
  const beamGeo = Beam.geometry(), beams = [new Beam(beamGeo), new Beam(beamGeo), new Beam(beamGeo)];
  const loops = new Loops(sprites, chunks, beams);
  group.add(chunks.mesh, back.mesh, sprites.mesh, words.group, over.mesh);
  for (const b of beams) group.add(b.mesh);

  // screen-filling moments: one backdrop animation and one overlay flash at a time
  let sKind = 0, sAge = 0, sScale = 1, fAge = 0, fDur = 0, fAlpha = 0, fCol: Col = P.white;
  const screen = {
    play(kind: number, x: number, y: number, scale: number) { sKind = kind; sAge = 0; sScale = scale; back.wx = x; back.wy = y; back.mesh.visible = true; },
    flash(c: Col, alpha: number, dur: number) { fCol = c; fAlpha = alpha; fDur = dur; fAge = 0; over.mesh.visible = true; },
    glitch() {},
  };
  const backdrop = (dt: number, cam: THREE.Camera) => {
    if (!sKind) return;
    sAge += dt;
    const t = sAge, u = back.u, k = sKind;
    const D = k === SCR.super ? 0.6 + 0.18 * sScale : k === SCR.ko ? 0.95 : k === SCR.perfect ? 0.5 : k === SCR.rage ? 0.45 : 0.42;
    if (t >= D) { sKind = 0; back.mesh.visible = false; return; }
    const out = 1 - ss(D - 0.14, D, t), n = t / D;
    u.uSeed.value = Math.floor(t * 30) * 1.37;
    if (k === SCR.super) {
      back.bg(P.navy, 0.8 * ss(0, 0.05, t) * out); back.rgb(u.uLine, P.orange, 1.3); back.rgb(u.uInk, P.amber, 1.4); back.rgb(u.uInk2, P.magenta);
      u.uA.value.set(0.45 * out, 1.5 - 1.2 * ss(0, 0.3, t), (0.34 * (1 - Math.exp(-t * 40)) * (1 - 0.75 * ss(0.08, D, t))) * out, 0.16 * Math.exp(-t * 16));
    } else if (k === SCR.ko) {
      back.bg(t < 0.05 ? P.white : P.navy, (t < 0.05 ? 1 : 0.82) * out, t < 0.05 ? 1.5 : 1); back.rgb(u.uLine, P.white, 1.3); back.rgb(u.uInk, P.white, 1.6); back.rgb(u.uInk2, P.cyan);
      u.uA.value.set(0.6 * out, 0.25 + 1.4 * n, 0.6 * (1 - Math.exp(-t * 30)) * (1 - ss(0.12, 0.5, t)), 0);
    } else if (k === SCR.perfect) {
      back.bg(P.navy, 0.62 * out); back.rgb(u.uLine, P.cyan, 1.2); back.rgb(u.uInk, P.navy); back.rgb(u.uInk2, P.cyan, 1.1);
      u.uA.value.set(0.4 * out, 0.5 + 0.5 * n, 0.5 * (1 - Math.exp(-t * 26)) * out, 0);
    } else if (k === SCR.rage) {
      back.bg(P.crimson, 0.45 * out); back.rgb(u.uLine, P.amber, 1.3); back.rgb(u.uInk, P.orange); back.rgb(u.uInk2, P.crimson);
      u.uA.value.set(0.5 * out, 0.3 + 1.6 * n, 0, 0);
    } else {
      const sup = k === SCR.superhit;
      back.bg(P.black, 0.5 * out); back.rgb(u.uLine, P.white, 1.2); back.rgb(u.uInk, sup ? P.red : P.orange, 1.1); back.rgb(u.uInk2, sup ? P.crimson : P.magenta);
      u.uA.value.set(0.4 * out, 0.4 + 1.3 * n, (sup ? 0.62 : 0.5) * (1 - Math.exp(-t * 34)) * (1 - ss(0.14, D, t)), 0);
    }
    back.track(cam);
  };
  const overlay = (dt: number) => {
    if (fDur <= 0) return;
    fAge += dt;
    if (fAge >= fDur) { fDur = 0; over.mesh.visible = false; return; }
    const a = fAlpha * (1 - ss(fDur * 0.25, fDur, fAge));
    over.bg(fCol, a, 1.15); over.u.uA.value.set(0, 0, 0, 0);
  };

  bind(sprites, chunks, screen);
  let warm = 2;
  const setWarm = (on: boolean) => {
    words.warm(on);
    if (!sKind) { back.mesh.visible = on; back.u.uBg.value.set(0, 0, 0, 0); back.u.uA.value.set(0, 0, 0, 0); }
    if (fDur <= 0) { over.mesh.visible = on; over.u.uBg.value.set(0, 0, 0, 0); }
    for (const b of beams) if (!b.used) { b.mesh.visible = on; b.mesh.scale.setScalar(0.0001); }
  };
  setWarm(true);
  const tint = new Float32Array(3);

  return {
    group,
    spawn(kind: VfxKind, o: VfxOpts) {
      const dir = (o.dir ?? 1) < 0 ? -1 : 1, a = o.angle ?? 0, raw = o.scale ?? 1;
      // the game scales by strength on top of the tiers: compress, or heavy counters fill the whole screen
      const scale = raw > 1 ? 1 + (raw - 1) * 0.55 : raw;
      bind(sprites, chunks, screen);
      spawn(kind, o.x, o.y, o.z ?? 0.4, Math.atan2(Math.sin(a), dir * Math.cos(a)), scale, o.color === undefined ? null : hxTo(tint, o.color), dir);
    },
    hush() { words.hush(); },
    wordSize(text: string) { return words.size(text); },
    word(text: string, o: VfxOpts) { words.show(text, o.x, o.y, o.z ?? 0.6, o.dir ?? 1, o.scale ?? 1, o.color, o.age); },
    loop(kind: LoopKind): LoopFx { return loops.create(kind); },
    update(dt: number, camera: THREE.Camera) {
      if (warm > 0 && --warm === 0) setWarm(false);
      bind(sprites, chunks, screen);
      sprites.beginDyn();
      sprites.time += dt;
      loops.update(dt);
      sprites.update(0);
      chunks.update(dt);
      words.update(dt, camera);
      backdrop(dt, camera); overlay(dt);
    },
    clear() {
      loops.clear(); sprites.clear(); chunks.clear(); words.clear();
      sKind = 0; fDur = 0; back.mesh.visible = false; over.mesh.visible = false;
    },
    warmup(renderer, scene, camera) { setWarm(true); renderer.compile(group, camera, scene); setWarm(false); warm = 0; },
    dispose() { sprites.dispose(); chunks.dispose(); words.dispose(); back.dispose(); over.dispose(); beamGeo.dispose(); for (const b of beams) b.dispose(); },
  };
}
