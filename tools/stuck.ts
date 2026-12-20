// Random fights with all parts and bosses, looking for fighters that never come free again.
//   node tools/stuck.ts [fights = 600] [first seed = 1]
// Reports a fighter that is held by nobody, hangs in the air, or stays in one helpless state for five seconds.
import { BOSSES, FOES, foeDef } from '../src/game/opponents.ts';
import { ARMS, BACKS, BASES, buildDef, HEADS } from '../src/sim/loadout.ts';
import { step } from '../src/sim/step.ts';
import { IN, type FighterDef, type World } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';

const FREE = new Set(['idle', 'walkF', 'walkB', 'crouch', 'guard', 'parry', 'win', 'ko', 'intro']);
const BTN = [IN.TH, IN.TH, IN.TH, IN.SP, IN.SP, IN.SP, IN.SP | IN.PA, IN.LA, IN.RA, IN.BA, IN.IM, IN.PA, IN.RG, IN.DASH, 0, 0, 0];
const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** presses anything, but likes to walk towards the other one and to throw */
function monkey(r: () => number, id: 0 | 1) {
  let dir = 0, btn = 0, n = 0;
  return (w: World): number => {
    if (n-- <= 0) {
      const me = w.f[id], you = w.f[1 - id], fwd = you.x > me.x ? IN.R : IN.L, back = fwd === IN.R ? IN.L : IN.R, x = r();
      dir = x < 0.45 ? fwd : x < 0.58 ? back : x < 0.7 ? IN.U | (r() < 0.6 ? fwd : 0) : x < 0.82 ? IN.D : 0; btn = BTN[Math.floor(r() * BTN.length)]; n = 2 + Math.floor(r() * 12);
      return dir;
    }
    return dir | btn;
  };
}
export function hunt(fights: number, first = 1): Map<string, { n: number; seed: number; frame: number }> {
  const found = new Map<string, { n: number; seed: number; frame: number }>();
  for (let s = first; s < first + fights; s++) {
    const r = rng(s * 7919), any = <T>(l: readonly T[]) => l[Math.floor(r() * l.length)], foes = [...Object.values(FOES), ...Object.values(BOSSES)];
    const own = (): FighterDef => buildDef('own', 'own', { armL: any(ARMS), armR: any(ARMS), head: any(HEADS), base: any(BASES), back: any(BACKS), hat: 'none' });
    const w = createWorld([own(), r() < 0.5 ? own() : foeDef(any(foes), 1, r)], { time: 60 }, s), A = monkey(r, 0), B = monkey(r, 1);
    const same = [0, 0], air = [0, 0], was = ['', ''], y = [0, 0]; let before = ['', ''];
    for (let i = 0; i < 4200 && w.phase !== 'over'; i++) {
      before = w.f.map((f) => f.state); step(w, A(w), B(w));
      let bad = '';
      for (const f of w.f) {
        const o = w.f[1 - f.id]; if (w.freeze > 0 || w.cine || f.hitstop > 0) continue;
        same[f.id] = f.state === was[f.id] && f.t > 1 ? same[f.id] + 1 : 0; was[f.id] = f.state; air[f.id] = f.y > 0 && f.y === y[f.id] ? air[f.id] + 1 : 0; y[f.id] = f.y;
        if (f.state === 'thrown' && o.state !== 'throwing') { const e = w.events.find((x) => x.e === 'hit' && x.who === o.id) as { proj?: boolean; move?: string } | undefined; bad = `thrown, but the thrower went from ${before[o.id]} to ${o.state}${e ? ` (${e.proj ? 'projectile' : 'blow'} ${e.move})` : ''}`; }
        else if (air[f.id] > 120) bad = `hangs in the air: ${f.state}`; else if (w.phase === 'fight' && same[f.id] > 300 && !FREE.has(f.state)) bad = `stuck: ${f.state}`;
      }
      if (bad) { const k = found.get(bad); if (k) k.n++; else found.set(bad, { n: 1, seed: s, frame: i }); break; }
    }
  }
  return found;
}
if (process.argv[1]?.endsWith('stuck.ts')) {
  const n = Number(process.argv[2] ?? 600), l = [...hunt(n, Number(process.argv[3] ?? 1))].sort((a, b) => b[1].n - a[1].n);
  for (const [k, v] of l) console.log(`${String(v.n).padStart(4)} x ${k}   first: seed ${v.seed}, frame ${v.frame}`);
  console.log(`${n} fights, ${l.reduce((s, [, v]) => s + v.n, 0)} of them with somebody stuck`); process.exitCode = l.length ? 1 : 0;
}
