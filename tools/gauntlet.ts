// How hard is every opponent? A computer player with different equipment against each of them.
//   node tools/gauntlet.ts [n=24] [level=0.7] [foe=0.7] [only=sun,klaus]
import { D } from './lab.ts';
import { duel } from './duel.ts';
import { STYLES } from '../src/game/ai.ts';
import { BOSSES, bossDef, foeDef, FOES } from '../src/game/opponents.ts';
import type { Loadout } from '../src/sim/types.ts';

const arg: Record<string, string> = {}; for (const a of process.argv.slice(2)) { const [k, v] = a.split('='); arg[k] = v; }
const N = Number(arg.n ?? 24), lv = Number(arg.level ?? 0.7), fl = Number(arg.foe ?? lv), only = arg.only?.split(',');
/** typical equipment: the starter, then what people buy first, then expensive things */
const KITS: Partial<Loadout>[] = [{ armR: 'twig' }, { armR: 'bat' }, { armR: 'sword', head: 'laser' }, { armR: 'chainsaw', base: 'wheels' }, { armR: 'glove', armL: 'pan', base: 'spring', back: 'rocket' }];
for (const o of [...Object.values(FOES), ...Object.values(BOSSES)]) {
  if (only && !only.includes(o.id)) continue;
  STYLES.x = o.style; let win = 0, fr = 0, dmg = 0, n = 0; const ev: Record<string, number> = {}, per: number[] = [];
  for (const [k, kit] of KITS.entries()) {
    let w = 0; for (let i = 0; i < N; i++) { const r = duel(D(kit), o.boss ? bossDef(o.id as never) : foeDef(o), lv, fl, i * 7 + 3 + k * 1000, 'balanced', 'x'); if (r.winner === 0) w++; fr += r.frames; dmg += r.w.f[1].stats.dealt; n++; for (const e in r.ev) ev[e] = (ev[e] ?? 0) + r.ev[e]; }
    per.push(Math.round((100 * w) / N)); win += w;
  }
  console.log(o.id.padEnd(9), `player wins ${((100 * win) / n).toFixed(0).padStart(3)} %  (${per.map((x) => String(x).padStart(3)).join(' ')})  ${(fr / n / 60).toFixed(0)} s  foe deals ${Math.round(dmg / n)}  projectiles ${((ev.proj ?? 0) / n).toFixed(0)}  taunts ${((ev.taunt ?? 0) / n).toFixed(1)}  trait ${((ev.trait ?? 0) / n).toFixed(1)}`);
}
