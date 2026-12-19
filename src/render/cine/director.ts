// Plays the cinematic finishers. A script is a list of keys for the camera and both actors plus a function for effects.
// All positions are relative to the stage: x = 0 is the point between both fighters, + = direction in which the attacker
// looks. Mirroring for the other side happens here, scripts only know "attacker left, victim right".
import * as THREE from 'three';
import type { Face } from '../../assets/contracts.ts';
import { audio } from '../../audio/engine.ts';
import type { Cine, World } from '../../sim/types.ts';
import { CINES } from '../../sim/cines.ts';
import { BASES, CHANNELS, type PartialPose, type Pose } from '../pose.ts';
import type { FightScene } from '../fightScene.ts';

export type CineEase = 'io' | 'in' | 'out' | 'lin' | 'cut' | 'back';
/** camera: looks at x,y,z from dist metres; yaw 0 = from the side like in the fight, + = turns towards the victim's side */
export interface CamKey { f: number; x?: number; y?: number; z?: number; dist?: number; yaw?: number; pitch?: number; roll?: number; fov?: number; e?: CineEase }
export interface ActorKey {
  f: number; e?: CineEase;
  x?: number; y?: number; z?: number; scale?: number; visible?: boolean; face?: Face;
  /** 1 = looks at the opponent (default), -1 = away */
  look?: 1 | -1;
  /** complete pose on top of `base` (default stand); see src/render/pose.ts */
  p?: PartialPose; base?: keyof typeof BASES;
}
export interface CineScript {
  id: string;
  cam: CamKey[]; a: ActorKey[]; d: ActorKey[];
  /** called once when it starts: build props here and add them to k.stage */
  setup?(k: CineKit): void;
  /** called every frame; use k.on(frame, () => ...) for things that happen once */
  fx?(k: CineKit): void;
}

export class CineKit {
  t = 0; private prev = -1;
  /** group for props, positioned between the fighters and mirrored; removed at the end */
  readonly stage = new THREE.Group();
  readonly scene: FightScene; readonly w: World; readonly cine: Cine; readonly dir: 1 | -1; readonly cx: number;
  /** free storage for scripts */
  readonly data: Record<string, unknown> = {};
  dt = 0; time = 0;
  constructor(scene: FightScene, w: World, c: Cine) {
    this.scene = scene; this.w = w; this.cine = c; const a = w.f[c.by], d = w.f[(1 - c.by) as 0 | 1];
    this.dir = a.facing; this.cx = (a.x + d.x) / 2; this.stage.position.x = this.cx; this.stage.scale.x = this.dir;
  }
  get attacker() { return this.scene.views[this.cine.by]; }
  get victim() { return this.scene.views[(1 - this.cine.by) as 0 | 1]; }
  next(t: number, dt: number, time: number) { this.prev = this.t; this.t = t; this.dt = dt; this.time = time; }
  /** true exactly once, when time passes this frame */
  hit(f: number): boolean { return (this.prev < f || (this.prev === f && f === 0)) && this.t >= f; }
  on(f: number, fn: () => void): void { if (this.hit(f)) fn(); }
  /** 0..1 between two frames */
  span(a: number, b: number): number { return Math.min(1, Math.max(0, (this.t - a) / (b - a))); }
  /** script x -> world x */
  wx(x: number): number { return this.cx + x * this.dir; }
  vfx(kind: Parameters<FightScene['vfx']['spawn']>[0], x: number, y: number, o: { z?: number; scale?: number; dir?: number; angle?: number } = {}): void { this.scene.vfx.spawn(kind, { x: this.wx(x), y, z: o.z ?? 0.4, dir: (o.dir ?? 1) * this.dir, scale: o.scale, angle: o.angle }); }
  word(text: string, x: number, y: number, scale = 1, z = 0.6): void { this.scene.vfx.word(text, { x: this.wx(x), y, z, dir: 1, scale }); }
  sfx(name: Parameters<typeof audio.sfx>[0], o?: Parameters<typeof audio.sfx>[1]): void { audio.sfx(name, o); }
  shake(v: number): void { this.scene.camera.shake(v, this.dir); }
  flash(v = 1): void { this.scene.flash(v); }
  /** 0 = normal light, 1 = almost black (only the characters' rim light stays) */
  dark(v: number): void { this.scene.darken(v); }
}

const ease = (e: CineEase | undefined, u: number): number => {
  switch (e) { case 'in': return u * u * u; case 'out': return 1 - (1 - u) ** 3; case 'lin': return u; case 'cut': return 0; case 'back': { const s = 1.7, w = u - 1; return 1 + (s + 1) * w ** 3 + s * w * w; } default: return u * u * (3 - 2 * u); }
};
function at<K extends { f: number; e?: CineEase }>(keys: K[], t: number): [K, K, number] {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1].f) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  return [a, b, a === b ? 0 : ease(b.e, Math.min(1, Math.max(0, (t - a.f) / Math.max(1, b.f - a.f))))];
}
const num = (a: number | undefined, b: number | undefined, d: number, u: number) => { const x = a ?? d, y = b ?? d; return x + (y - x) * u; };

const scripts = new Map<string, CineScript>();
export const addCines = (list: CineScript[]): void => { for (const s of list) scripts.set(s.id, s); };
const files = import.meta.glob<{ default: CineScript[] | CineScript }>('./scripts/*.ts', { eager: true });
for (const f of Object.values(files)) addCines(Array.isArray(f.default) ? f.default : [f.default]);

export class Director {
  private k: CineKit | null = null; private s: CineScript | null = null; private sc: FightScene;
  private shown = 0;
  constructor(scene: FightScene) { this.sc = scene; }
  get running(): boolean { return this.k !== null; }

  /** call every frame before the scene is updated; alpha = part of a tick for smooth slow motion */
  update(w: World, dt: number, time: number): void {
    const c = w.cine;
    if (!c) { if (this.k) this.end(); return; }
    if (!this.k) {
      this.k = new CineKit(this.sc, w, c); this.s = scripts.get(c.id) ?? scripts.get('default')!; this.sc.scene.add(this.k.stage); this.sc.inCine = true; this.shown = 0;
      this.sc.darken(0); this.sc.camera.look(null, 100); this.s.setup?.(this.k);
    }
    const k = this.k, s = this.s!;
    this.shown = Math.max(c.t, 0); k.next(this.shown, dt, time);
    const [a, b, u] = at(s.cam, k.t), d = { x: 0, y: 1.1, z: 0, dist: 4.6, yaw: 0, pitch: 2, roll: 0, fov: 32 };
    const yaw = num(a.yaw, b.yaw, d.yaw, u);
    this.sc.camera.hold({ x: k.wx(num(a.x, b.x, d.x, u)), y: num(a.y, b.y, d.y, u), z: num(a.z, b.z, d.z, u), dist: num(a.dist, b.dist, d.dist, u), yaw: yaw * k.dir, pitch: num(a.pitch, b.pitch, d.pitch, u), roll: num(a.roll, b.roll, d.roll, u) * k.dir, fov: num(a.fov, b.fov, d.fov, u) });
    this.actor(k, s.a, -0.62, k.attacker, 1); this.actor(k, s.d, 0.62, k.victim, -1);
    s.fx?.(k);
  }
  private actor(k: CineKit, keys: ActorKey[], home: number, v: FightScene['views'][0], side: 1 | -1): void {
    const [a, b, u] = at(keys, k.t), pa = { ...BASES[a.base ?? 'stand'], ...a.p } as Pose, pb = { ...BASES[b.base ?? 'stand'], ...b.p } as Pose, pose: Partial<Pose> = {};
    for (const c of CHANNELS) pose[c] = pa[c] + (pb[c] - pa[c]) * u;
    v.override = { x: k.wx(num(a.x, b.x, home, u)), y: num(a.y, b.y, 0, u), z: num(a.z, b.z, 0, u), scale: num(a.scale, b.scale, 1, u), visible: a.visible ?? true, face: a.face, facing: (side * (a.look ?? 1) * k.dir) as 1 | -1, pose };
  }
  end(): void {
    if (!this.k) return;
    this.k.stage.removeFromParent(); this.k.attacker.override = null; this.k.victim.override = null;
    this.sc.camera.hold(null); this.sc.camera.cut(); this.sc.darken(0); this.sc.inCine = false; this.k = null; this.s = null;
  }
}
export const cineLength = (id: string): number => (CINES[id] ?? CINES.default).len;
