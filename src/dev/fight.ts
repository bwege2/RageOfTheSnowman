// Test page: two computer players, or scripted inputs. ?frame=300 runs to that tick and stops there (repeatable screenshots).
//   a=armR:bat,base:wheels  b=...  stage=yard  level=0.7  seed=1  frame=N  script=a0:stH;12:SP (see below)  slow=0.2
import { loadCore } from '../assets/registry.ts';
import '../assets/anim/index.ts';
import type { BossId, CostumeId, StageId } from '../assets/contracts.ts';
import { Cpu, STYLES } from '../game/ai.ts';
import { FightRunner, type Source } from '../game/fight.ts';
import { FightScene } from '../render/fightScene.ts';
import { Pipeline } from '../render/pipeline.ts';
import { buildDef, STARTER } from '../sim/loadout.ts';
import { IN, type Btn, type Loadout, type World } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { num, params } from './viewer.ts';

const parse = (s: string | null): Partial<Loadout> & { costume?: string; boss?: string; hp?: string } => Object.fromEntries((s ?? '').split(',').filter(Boolean).map((x) => x.split(':')));
const def = (s: string | null, name: string) => { const o = parse(s), d = buildDef(name, name, { ...STARTER, ...o } as Loadout, { extra: { costume: (o.costume as CostumeId) ?? null, boss: (o.boss as BossId) ?? null } }); return { d, hp: o.hp ? Number(o.hp) : undefined }; };
/** "0:RA;20:SP+D*10" -> press RA at tick 0, SP and down at tick 20 for 10 ticks */
class Script implements Source {
  private ev: { at: number; bits: number; n: number }[]; private t = 0;
  constructor(s: string) { this.ev = s.split(';').filter(Boolean).map((x) => { const [at, r] = x.split(':'), [b, n] = r.split('*'); return { at: Number(at), n: Number(n ?? 1), bits: b.split('+').reduce((v, k) => v | (IN[k as Btn] ?? 0), 0) }; }); }
  next(_w: World) { const t = this.t++; return this.ev.reduce((v, e) => (t >= e.at && t < e.at + e.n ? v | e.bits : v), 0); }
}
document.body.style.cssText = 'margin:0;overflow:hidden;background:#000';
const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(canvas);
const pipeline = new Pipeline(canvas, 'high'), scene = new FightScene(pipeline);
const a = def(params.get('a'), 'A'), b = def(params.get('b'), 'B'), seed = num('seed', 1);
await loadCore();
await scene.load([a.d, b.d], { stage: (params.get('stage') ?? 'training') as StageId });
const w = createWorld([a.d, b.d], { intro: 0 }, seed, [{ hp: a.hp, rage: num('rage', 0) }, { hp: b.hp }]);
if (params.has('dist')) { w.f[0].x = -num('dist', 2) / 2; w.f[1].x = num('dist', 2) / 2; }
const src = (k: string, i: 0 | 1): Source => (params.has(k) ? new Script(params.get(k)!) : new Cpu(i, num('level', 0.7), STYLES[params.get('style') ?? 'balanced'], seed + i));
const run = new FightRunner(w, scene, [src('sa', 0), src('sb', 1)]);
const size = () => { pipeline.resize(innerWidth, innerHeight); scene.camera.resize(innerWidth / innerHeight); }; addEventListener('resize', size); size();
const stopAt = num('frame', -1); run.speed = num('slow', 1);
const g = globalThis as unknown as Record<string, unknown>;
g.__world = w; g.__run = run;
if (stopAt >= 0) { for (let i = 0; i < stopAt; i++) run.frame(1 / 60); run.paused = true; }
let last = performance.now(), n = 0; const ms: number[] = [];
const loop = (now: number) => { const dt = (now - last) / 1000; last = now; const t0 = performance.now(); run.frame(Math.max(dt, 0.001)); ms.push(performance.now() - t0); if (++n === 4) g.__ready = true; requestAnimationFrame(loop); };
requestAnimationFrame(loop);
g.__info = () => ({ calls: pipeline.renderer.info.render.calls, tris: pipeline.renderer.info.render.triangles, cpu: ms.slice(-60).reduce((x, y) => x + y, 0) / 60, state: w.f.map((f) => `${f.state} ${f.slot ?? ''} ${Math.round(f.hp)}`) });
