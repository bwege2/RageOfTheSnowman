// What the six boss bodies share. They are dressed-up snowmen: the same three balls carry face, dents, mass and all
// animations, but most of the snow is hidden below glass, foil, cloth or wood.
import * as THREE from 'three';
import type { ArmModel, BodyModel, BuildCtx, Segment } from '../contracts.ts';
import type { CostumeDef, Kit } from '../snow/kit.ts';
import { blob, lathe, limb, merge, paint, tint, tr, warp, type Col, type G } from '../snow/geo.ts';

export const D = Math.PI / 180;
export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const sstep = (a: number, b: number, x: number): number => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/** things that have to be freed with the body, and work that needs the finished body */
export class Bag {
  private list: { dispose(): void }[] = [];
  private jobs: ((b: BodyModel) => void)[] = [];
  readonly ctx: BuildCtx;
  constructor(ctx: BuildCtx) { this.ctx = ctx; }
  own<T extends { dispose(): void }>(x: T): T { this.list.push(x); return x; }
  after(fn: (b: BodyModel) => void): void { this.jobs.push(fn); }
  finish(b: BodyModel): BodyModel {
    for (const j of this.jobs) j(b);
    const old = b.dispose;
    b.dispose = () => { old(); for (const x of this.list) x.dispose(); };
    return b;
  }
  /** a mesh with its own material, hung under `parent` */
  mesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, shadow = false): THREE.Mesh {
    const m = new THREE.Mesh(this.own(geo), this.own(mat)); m.castShadow = shadow; m.frustumCulled = false; parent.add(m); return m;
  }
  /** light that blooms: colour times power */
  lamp(color: number, power = 2): THREE.MeshBasicMaterial { const m = new THREE.MeshBasicMaterial({ color }); m.color.multiplyScalar(power); m.toneMapped = false; return m; }
}
/** builder of one boss */
export type BossDef = (b: Bag) => CostumeDef;

/** the group that shrinks with the mass (parent of everything the kit adds to a ball) */
export const inner = (k: Kit, s: Segment): THREE.Object3D => k.body[s].children[0];
/** hides the snow of a ball */
export const bare = (k: Kit, ...list: Segment[]): void => { for (const s of list) inner(k, s).children[0].visible = false; };
/** hides the twig arms; what the costume adds to them stays */
export function noTwigs(b: BodyModel, hands = true): void { for (const a of [b.armL, b.armR] as ArmModel[]) { a.upper.children[0].visible = a.fore.children[0].visible = false; if (hands) a.hand.children[0].visible = false; } }
/** the carrot stays away, whatever the game says */
export function noNose(b: BodyModel): void { b.setNoseVisible(false); b.setNoseVisible = () => {}; }

/** a round limb for upper arm or forearm, along +Y */
export function sleeve(len: number, r0: number, r1: number, color: Col, o: { rough?: number; folds?: number; seed?: number; over?: number; metal?: number; glow?: number } = {}): G {
  const pr: [number, number][] = [[0, -r0 * 0.75]], n = 9, f = o.folds ?? 0.06, over = o.over ?? 0.02;
  for (let i = 0; i <= n; i++) { const t = i / n, w = 1 + f * Math.sin(t * 17 + (o.seed ?? 0)) * (0.4 + t); pr.push([lerp(r0, r1, t) * w * (i === 0 ? 0.82 : 1), -r0 * 0.45 + (len + over + r0 * 0.45) * t]); }
  pr.push([r1 * 0.8, len + over + 0.004], [0, len + over]);
  return paint(lathe(pr, 14), color, { rough: o.rough ?? 0.8, metal: o.metal ?? 0, glow: o.glow ?? 0 });
}
/** a fist that holds whatever runs through it along +Y */
export function fist(color: Col, r = 0.074, o: { rough?: number; metal?: number; glow?: number; nails?: Col } = {}): G {
  const p = { rough: o.rough ?? 0.7, metal: o.metal ?? 0, glow: o.glow ?? 0 }, g: G[] = [paint(tr(blob(r, 3, 0.03, 4), 0, 0.045, 0, 0, 0, 0, 1, 0.95, 0.92), color, p)];
  for (let i = 0; i < 4; i++) g.push(paint(limb([[-r * 0.35, 0.002 + i * 0.03, r * 0.86], [r * 0.55, 0.002 + i * 0.03, r * 0.98], [r * 1.1, 0.0 + i * 0.03, r * 0.35], [r * 0.8, 0.0 + i * 0.03, -r * 0.2]], [0.016, 0.02, 0.02, 0.013], { radial: 6, steps: 7 }), color, p));
  g.push(paint(limb([[-r * 0.3, 0.06, -r * 0.8], [r * 0.5, 0.095, -r * 0.9], [r * 1.02, 0.1, -r * 0.2]], [0.021, 0.022, 0.015], { radial: 6, steps: 6 }), color, p));
  return merge(g);
}
/** fluffy trim: a ring of lumps around Y */
export function furRing(R: number, r: number, y = 0, color: Col = 0xf7f4ec, n = 16, seed = 1): G {
  return fleece(new THREE.TorusGeometry(R, r, 9, Math.round(n * 3.4)).rotateX(Math.PI / 2).translate(0, y, 0), r * 0.4, color, seed);
}
const hash = (x: number, y: number, z: number, k: number) => { const s = Math.sin(Math.round(x * 2e3) * 12.9898 + Math.round(y * 2e3) * 78.233 + Math.round(z * 2e3) * 37.719 + k * 19.7) * 43758.5453; return s - Math.floor(s); };
/** roughens a surface so that it reads as wool */
export function fleece(g: G, amp: number, color: Col, seed = 1): G {
  const w = warp(g, (p) => { const { x, y, z } = p; p.x += (hash(x, y, z, seed) - 0.5) * 2 * amp; p.y += (hash(x, y, z, seed + 1) - 0.5) * 2 * amp; p.z += (hash(x, y, z, seed + 2) - 0.5) * 2 * amp; });
  return tint(paint(w, color, { rough: 1 }), (x, y, z, c) => { c.multiplyScalar(0.84 + 0.2 * hash(x, y, z, seed + 5)); });
}
/** woolly tube along a path */
export const fluff = (pts: ReadonlyArray<readonly [number, number, number]>, r: number | number[], steps: number, color: Col = 0xf7f4ec, seed = 1): G => fleece(limb(pts, r, { radial: 8, steps }), (typeof r === 'number' ? r : Math.max(...r)) * 0.36, color, seed);
/** lock of hair: strand that tapers to a point */
export const lock = (pts: ReadonlyArray<readonly [number, number, number]>, r: number, color: Col, steps = 12): G => paint(limb(pts, [r * 0.7, r, r * 0.85, r * 0.45, r * 0.08], { radial: 6, steps }), color, { rough: 0.95 });
/** shades a geometry darker towards the bottom (cheap contact shadow) */
export const ground = (g: G, y0: number, y1: number, k = 0.45): G => tint(g, (_x, y, _z, c) => { c.multiplyScalar(lerp(k, 1, sstep(y0, y1, y))); });
