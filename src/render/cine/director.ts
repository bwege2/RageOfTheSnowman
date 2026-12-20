// Plays the cinematic finishers. A script is a list of keys for the camera and both actors plus a function for effects.
// All positions are relative to the stage: x = 0 is the point between both fighters, + = direction in which the attacker
// looks. Mirroring for the other side happens here, scripts only know "attacker left, victim right".
import * as THREE from 'three';
import type { Face } from '../../assets/contracts.ts';
import { audio } from '../../audio/engine.ts';
import type { Cine, World } from '../../sim/types.ts';
import type { VoiceLine } from '../../audio/names.ts';
import { makeCtx } from '../../assets/mat.ts';
import { CINES } from '../../sim/cines.ts';
import { freeTree, type FighterView } from '../fighterView.ts';
import { BASES, CHANNELS, type PartialPose, type Pose } from '../pose.ts';
import type { FightScene } from '../fightScene.ts';

export type CineEase = 'io' | 'in' | 'out' | 'lin' | 'cut' | 'back';
// Keys inherit: what a key does not say stays as it was in the key before. Poses too, unless `base` starts a new one.
/** camera: looks at x,y,z from dist metres; yaw 0 = from the side like in the fight, + = turns towards the victim's side */
export interface CamKey { f: number; x?: number; y?: number; z?: number; dist?: number; yaw?: number; pitch?: number; roll?: number; fov?: number; e?: CineEase }
export interface ActorKey {
  f: number; e?: CineEase;
  x?: number; y?: number; z?: number; scale?: number; visible?: boolean; face?: Face;
  /** 1 = looks at the opponent (default), -1 = away */
  look?: 1 | -1;
  /** changes of the pose, see src/render/pose.ts. With `base` it starts again from that stance */
  p?: PartialPose; base?: keyof typeof BASES;
  /** from this key to the next one: the weapons run (0..1), the hands draw a trail */
  active?: number; trail?: 'L' | 'R' | 'LR';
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
  readonly scene: FightScene; readonly w: World; readonly cine: Cine; readonly dir: 1 | -1; cx = 0;
  /** free storage for scripts */
  readonly data: Record<string, unknown> = {};
  dt = 0; time = 0;
  /** for the materials of props */
  readonly ctx = makeCtx(0xffffff);
  private undos: (() => void)[] = []; private ghosts: THREE.Object3D[] = [];
  constructor(scene: FightScene, w: World, c: Cine) {
    this.scene = scene; this.w = w; this.cine = c; this.dir = w.f[c.by].facing; this.stage.scale.x = this.dir; this.place(w);
  }
  place(w: World): void { this.cx = (w.f[0].x + w.f[1].x) / 2; this.stage.position.x = this.cx; }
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
  /** the camera of this film, filled in by the director */
  film: CamKey[] = [];
  private said: { text: string; x: number; y: number; z: number; w: number; h: number; s: number; t: number }[] = [];
  /** what the camera shows at tick t on the plane z: centre and half size */
  private frame(t: number, z: number): { x: number; y: number; w: number; h: number } {
    const v = lens(this.film, t), h = Math.tan((v.fov * Math.PI) / 360) * Math.max(0.6, v.dist - z + v.z);
    return { x: v.x + Math.tan((v.yaw * Math.PI) / 180) * (z - v.z), y: v.y + Math.tan((v.pitch * Math.PI) / 180) * (z - v.z), w: (h * 16) / 9, h };
  }
  /** comic word; moves by itself so that it is not cut off (also not by a camera that comes closer) and does not cover the word before it */
  word(text: string, x: number, y: number, scale = 1, z = 0.6): void { this.put(text, x, y, z, scale * this.frame(this.t, z).h * 0.85, this.t); }
  private put(text: string, x: number, y: number, z: number, size: number, since: number): void {
    const cut = this.film.find((c) => c.f > this.t && c.e === 'cut')?.f ?? Infinity; let L = -99, R = 99, B = -99, T = 99, H = 99;
    for (const d of [0, 8, 16, 24, 32]) {
      if (d && this.t + d >= cut) break;
      // a word rises by 0.1 m while it can be read, and it stands a little crooked
      const v = this.frame(this.t + d, z); L = Math.max(L, v.x - v.w * 0.95); R = Math.min(R, v.x + v.w * 0.95); B = Math.max(B, v.y - v.h * 0.95); T = Math.min(T, v.y + v.h * 0.93 - 0.1); H = Math.min(H, v.h);
    }
    const q = this.scene.vfx.wordSize?.(text) ?? { w: 0.55, h: 0.2 }, s = Math.min((size * H) / this.frame(this.t, z).h, ((R - L) * 0.47) / q.w, ((T - B) * 0.4) / q.h), w = q.w * s * 1.04, h = q.h * s + q.w * s * 0.1;
    const into = (p: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, p)));
    x = into(x, L + w, R - w); y = into(y, B + h, T - h);
    this.said = this.said.filter((o) => this.t - o.t < 40 && this.t >= o.t);
    for (const o of this.said) if (Math.abs(o.x - x) < o.w + w && Math.abs(o.y - y) < o.h + h) {
      const below = o.y - o.h - h, above = o.y + o.h + h;
      if (below >= B + h) y = below; else if (above <= T - h) y = above; else { this.scene.vfx.hush?.(); this.said = []; break; }
    }
    this.said.push({ text, x, y, z, w, h, s, t: since }); this.scene.vfx.word(text, { x: this.wx(x), y, z, dir: 1, scale: s, age: (this.t - since) / 60 });
  }
  /** camera cut at tick `at`: words that have just appeared stay where they are in the picture, like a subtitle; the others go */
  carry(at: number): void {
    const old = this.said.filter((o) => this.t - o.t < 26 && this.t >= o.t); this.said = []; this.scene.vfx.hush?.();
    for (const o of old) { const a = this.frame(at - 0.01, o.z), b = this.frame(this.t, o.z), k = b.h / a.h; this.put(o.text, b.x + (o.x - a.x) * k, b.y + (o.y - a.y) * k, o.z, o.s * k, o.t); }
  }
  /** where a fighter stands right now, in script coordinates */
  at(v: FighterView): { x: number; y: number; z: number } { const o = v.override; return { x: ((o?.x ?? this.cx) - this.cx) * this.dir, y: o?.y ?? 0, z: o?.z ?? 0 }; }
  sfx(name: Parameters<typeof audio.sfx>[0], o?: Parameters<typeof audio.sfx>[1]): void { audio.sfx(name, o); }
  shake(v: number): void { this.scene.camera.shake(v, this.dir); }
  flash(v = 1): void { this.scene.flash(v); }
  /** 0 = normal light, 1 = almost black (only the characters' rim light stays) */
  dark(v: number): void { this.scene.darken(v); }
  say(who: 'a' | 'd', line: VoiceLine): void { this.scene.say(who === 'a' ? this.cine.by : ((1 - this.cine.by) as 0 | 1), line); }

  /** runs when the film ends or is cut off: everything that changes a fighter must be undone here */
  undo(fn: () => void): void { this.undos.push(fn); }
  add<T extends THREE.Object3D>(o: T, x = o.position.x, y = o.position.y, z = o.position.z): T { o.position.set(x, y, z); this.stage.add(o); return o; }
  /** hides a piece of a fighter until show() or the end of the film */
  hide(...list: (THREE.Object3D | undefined)[]): void { for (const o of list) if (o?.visible) { o.visible = false; this.undo(() => { o.visible = true; }); } }
  show(...list: (THREE.Object3D | undefined)[]): void { for (const o of list) if (o) o.visible = true; }
  /** hangs a prop on a fighter (hand, head ...) */
  attach<T extends THREE.Object3D>(parent: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T { o.position.set(x, y, z); parent.add(o); this.hung.add(o); this.undo(() => o.removeFromParent()); return o; }
  private hung = new Set<THREE.Object3D>();
  /** resizes a piece of a fighter */
  size(o: THREE.Object3D | undefined, s: number): void { if (!o) return; if (!this.sized.has(o)) { this.sized.add(o); this.undo(() => o.scale.set(1, 1, 1)); } o.scale.setScalar(s); }
  private sized = new Set<THREE.Object3D>();
  private copy(o: THREE.Object3D): THREE.Object3D { const keep: [THREE.Object3D, Record<string, unknown>][] = []; o.traverse((c) => { keep.push([c, c.userData]); c.userData = {}; }); const r = o.clone(true); for (const [c, u] of keep) c.userData = u; r.visible = true; return r; }
  /** copy of a weapon, centred on its grip, length along +Y */
  ghost(o: THREE.Object3D): THREE.Group { const g = new THREE.Group(), c = this.copy(o); c.position.set(0, 0, 0); c.quaternion.identity(); c.scale.set(1, 1, 1); g.add(c); this.ghosts.push(g); return g; }
  /** leaves a copy of a weapon where it is right now and takes the original away */
  leave(o: THREE.Object3D): THREE.Group {
    o.updateWorldMatrix(true, false); this.stage.updateWorldMatrix(true, false); const g = this.ghost(o);
    new THREE.Matrix4().copy(this.stage.matrixWorld).invert().multiply(o.matrixWorld).decompose(g.position, g.quaternion, g.scale); this.stage.add(g); this.hide(o); return g;
  }
  /** copy of a head with everything on it, centred, looks into the camera */
  head(v: FighterView): THREE.Group { const g = this.ghost(v.body.head); g.children[0].rotation.y = -Math.PI / 2; return g; }
  /** copy of an arm with its weapon, starts at the shoulder, goes along +Y */
  limb(v: FighterView, side: 'L' | 'R'): THREE.Group {
    const a = side === 'L' ? v.body.armL : v.body.armR, g = new THREE.Group(); let y = 0;
    for (const [o, len] of [[a.upper, v.body.dims.upperArm], [a.fore, v.body.dims.foreArm], [a.hand, 0]] as const) { const c = this.copy(o); c.position.set(0, y, 0); c.quaternion.identity(); c.scale.set(1, 1, 1); g.add(c); y += len; }
    this.ghosts.push(g); return g;
  }
  finish(): void {
    for (const f of this.undos.reverse()) f(); this.undos = [];
    for (const g of this.ghosts) g.removeFromParent(); // shares its geometry with the fighter
    this.stage.removeFromParent(); freeTree(this.stage);
    for (const o of this.hung) if (!this.ghosts.includes(o as THREE.Group)) freeTree(o);
  }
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

/** where the camera of a film is at tick t */
const lens = (keys: CamKey[], t: number) => {
  const [a, b, u] = at(keys, t);
  return { x: num(a.x, b.x, 0, u), y: num(a.y, b.y, 1.1, u), z: num(a.z, b.z, 0, u), dist: num(a.dist, b.dist, 4.6, u), yaw: num(a.yaw, b.yaw, 0, u), pitch: num(a.pitch, b.pitch, 2, u), roll: num(a.roll, b.roll, 0, u), fov: num(a.fov, b.fov, 32, u), cut: a.e === 'cut' ? a.f : -1 };
};

function fill(s: CineScript): CineScript {
  let c: CamKey = { f: 0, x: 0, y: 1.1, z: 0, dist: 4.6, yaw: 0, pitch: 2, roll: 0, fov: 32 };
  const actor = (keys: ActorKey[], home: number): ActorKey[] => {
    let a: ActorKey = { f: 0, x: home, y: 0, z: 0, scale: 1, visible: true, look: 1, p: BASES.stand };
    return keys.map((k) => (a = { ...a, e: undefined, active: undefined, trail: undefined, ...k, p: { ...(k.base ? BASES[k.base] : a.p), ...k.p } }));
  };
  return { ...s, cam: s.cam.map((k) => (c = { ...c, e: undefined, ...k })), a: actor(s.a, -0.62), d: actor(s.d, 0.62) };
}
const scripts = new Map<string, CineScript>();
export const addCines = (list: CineScript[]): void => { for (const s of list) scripts.set(s.id, fill(s)); };
const files = import.meta.glob<{ default: CineScript[] | CineScript }>('./scripts/*.ts', { eager: true });
for (const f of Object.values(files)) addCines(Array.isArray(f.default) ? f.default : [f.default]);

export class Director {
  private k: CineKit | null = null; private s: CineScript | null = null; private sc: FightScene;
  private shown = 0;
  constructor(scene: FightScene) { this.sc = scene; }
  get running(): boolean { return this.k !== null; }

  private ready: { id: string; by: 0 | 1; k: CineKit } | null = null;
  /** builds props and shaders while the picture stands still before the attack, so that the film starts without a hitch */
  prepare(w: World, by: 0 | 1, id: string): void {
    this.drop(); const s = scripts.get(id) ?? scripts.get('default')!, k = new CineKit(this.sc, w, { id, by, t: 0 } as Cine); s.setup?.(k);
    const loose = new THREE.Group(); k.stage.add(loose);
    for (const o of Object.values(k.data).flat()) if (o instanceof THREE.Object3D && !o.parent) loose.add(o);
    const seen: THREE.Object3D[] = []; k.stage.traverse((o) => { if (!o.visible) { o.visible = true; seen.push(o); } });
    this.warming = this.sc.warmProps(k.stage); for (const o of seen) o.visible = false; for (const o of [...loose.children]) loose.remove(o); loose.removeFromParent();
    this.ready = { id, by, k };
  }
  private drop(): void { this.ready?.k.finish(); this.ready = null; }
  private warming: Promise<unknown> = Promise.resolve(); private kept: CineKit[] = [];
  /** behind the curtain: translates the shaders of both finishing films, otherwise the picture stops for a moment when the
   *  first one is announced. These props are never shown, they only keep the shaders alive until the fight is left */
  async warm(w: World): Promise<void> {
    const all: Promise<unknown>[] = [];
    for (const by of [0, 1] as const) { const id = w.defs[by].moves.rage3?.hits[0]?.cine; if (!id) continue; this.prepare(w, by, id); all.push(this.warming); if (this.ready) this.kept.push(this.ready.k); this.ready = null; }
    await Promise.race([Promise.all(all), new Promise((ok) => setTimeout(ok, 4000))]);
  }

  /** call every frame before the scene is updated; alpha = part of a tick for smooth slow motion */
  update(w: World, dt: number, time: number): void {
    const c = w.cine;
    if (!c) { if (this.k) this.end(); return; }
    if (!this.k) {
      const r = this.ready, use = r && r.id === c.id && r.by === c.by && r.k.dir === w.f[c.by].facing ? r.k : null; if (use) this.ready = null; else this.drop();
      this.k = use ?? new CineKit(this.sc, w, c); this.k.place(w); this.s = scripts.get(c.id) ?? scripts.get('default')!; this.sc.scene.add(this.k.stage); this.sc.inCine = true; this.shown = 0;
      // empty hands: weapons in front of the faces would spoil every joke
      this.k.hide(this.k.victim.parts.armL?.object, this.k.victim.parts.armR?.object, this.k.attacker.parts.armL?.object);
      this.sc.darken(0); this.sc.camera.look(null, 100); if (!use) this.s.setup?.(this.k);
    }
    const k = this.k, s = this.s!;
    this.shown = Math.max(c.t, 0); k.next(this.shown, dt, time);
    const c0 = lens(s.cam, k.t); k.film = s.cam;
    if (c0.cut > 0 && k.hit(c0.cut)) k.carry(c0.cut); else if (!k.t) this.sc.vfx.hush?.();
    this.sc.camera.hold({ x: k.wx(c0.x), y: c0.y, z: c0.z, dist: c0.dist, yaw: c0.yaw * k.dir, pitch: c0.pitch, roll: c0.roll * k.dir, fov: c0.fov });
    this.actor(k, s.a, -0.62, k.attacker, 1); this.actor(k, s.d, 0.62, k.victim, -1);
    s.fx?.(k);
  }
  private actor(k: CineKit, keys: ActorKey[], home: number, v: FightScene['views'][0], side: 1 | -1): void {
    const [a, b, u] = at(keys, k.t), pa = a.p as Pose, pb = b.p as Pose, pose: Partial<Pose> = {};
    for (const c of CHANNELS) pose[c] = pa[c] + (pb[c] - pa[c]) * u;
    v.override = { x: k.wx(num(a.x, b.x, home, u)), y: num(a.y, b.y, 0, u), z: num(a.z, b.z, 0, u), scale: num(a.scale, b.scale, 1, u), visible: a.visible ?? true, face: a.face, facing: (side * (a.look ?? 1) * k.dir) as 1 | -1, pose, active: a.active, trail: a.trail };
  }
  /** gives everything back when the fight is left */
  dispose(): void { this.end(); this.drop(); for (const k of this.kept) k.finish(); this.kept = []; }
  end(): void {
    if (!this.k) return;
    this.k.finish(); this.k.attacker.override = null; this.k.victim.override = null;
    this.sc.camera.hold(null); this.sc.camera.cut(); this.sc.darken(0); this.sc.inCine = false; this.k = null; this.s = null;
  }
}
export const cineLength = (id: string): number => (CINES[id] ?? CINES.default).len;
