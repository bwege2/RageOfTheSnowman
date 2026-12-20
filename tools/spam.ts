// Can somebody win by pressing one button for ever? A player who only uses one ranged special, against every opponent.
//   node --experimental-strip-types tools/spam.ts [n=20] [level=0.6] [only=paul,sun] [mods=snowballs:1] [kit=ball,laser] [brain=dumb|smart]
// dumb: nothing but the button. smart: also hits whoever jumps or gets close, then goes on throwing.
import { D } from './lab.ts';
import { Cpu, STYLES } from '../src/game/ai.ts';
import { BOSSES, bossDef, foeDef, FOES } from '../src/game/opponents.ts';
import { inNeutral, step } from '../src/sim/step.ts';
import { IN, type FighterDef, type Loadout, type World } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';

const arg: Record<string, string> = {}; for (const a of process.argv.slice(2)) { const [k, v] = a.split('='); arg[k] = v; }
const N = Number(arg.n ?? 20), level = Number(arg.level ?? 0.6), only = arg.only?.split(','), kits = arg.kit?.split(','), brains = arg.brain ? [arg.brain] : ['dumb', 'smart'];
type How = 'B' | 'F' | 'N' | 'Do';
export const KITS: Record<string, [Partial<Loadout>, How]> = {
  ball: [{}, 'B'], bat: [{ armR: 'bat' }, 'F'], glove: [{ armR: 'glove' }, 'F'], chicken: [{ armR: 'chicken' }, 'F'], laser: [{ head: 'laser' }, 'N'], gatling: [{ head: 'gatling' }, 'N'],
  fireworks: [{ back: 'fireworks' }, 'Do'], sack: [{ back: 'sack' }, 'Do'], elf: [{ back: 'elf' }, 'Do'],
};
export function spammer(how: How, smart: boolean): (w: World) => number {
  let t = 0, q: number[] = [];
  return (w) => {
    const me = w.f[0], op = w.f[1], F = me.facing > 0 ? IN.R : IN.L, B = me.facing > 0 ? IN.L : IN.R, dist = Math.abs(op.x - me.x), dir = how === 'B' ? B : how === 'F' ? F : how === 'Do' ? IN.D : 0;
    t++; if (q.length) return q.shift()!;
    if (me.state === 'block' || me.state === 'hit') return B;
    if (smart && inNeutral(me)) {
      if (op.y > 0.4 && dist < 1.9 && op.vy < 0.05) { q = [IN.D | IN.RA, 0, 0]; return IN.D; }
      if (dist < 1.25) { q = t % 3 ? [IN.LA, 0, 0, 0, IN.LA, 0, 0, 0, IN.BA, 0, 0, 0] : [IN.TH, 0, 0]; return 0; }
    }
    return dir | (t % 4 < 2 ? IN.SP : 0);
  };
}
export function trial(me: FighterDef, foe: FighterDef, style: string, how: How, smart: boolean, lv: number, seed: number) {
  const w = createWorld([me, foe], { time: 99 }, seed), c = new Cpu(1, lv, STYLES[style], seed + 5), p = spammer(how, smart); let shots = 0;
  for (let i = 0; i < 99 * 60 + 900 && w.phase !== 'over'; i++) { const s = w.f[0].slot; step(w, p(w), c.next(w)); if (w.f[0].state === 'attack' && w.f[0].mt === 1 && w.f[0].slot?.startsWith('sp') && s !== null) shots++; }
  return { win: w.winner === 0 ? 1 : w.winner === 1 ? 0 : 0.5, sec: w.frame / 60, left: w.f[0].hp / me.maxHp, shots };
}
if (process.argv[1]?.endsWith('spam.ts')) {
  const foes = [...Object.values(FOES), ...Object.values(BOSSES)].filter((o) => !only || only.includes(o.id));
  console.log(`level ${level}, ${N} fights each, wins of the button in %`); console.log(''.padEnd(17), foes.map((o) => o.id.slice(0, 5).padStart(5)).join(' '), '  all');
  for (const [k, [load, how]] of Object.entries(KITS)) if (!kits || kits.includes(k)) for (const b of brains) {
    const me = D(load); for (const m of (arg.mods ?? '').split(',').filter(Boolean)) { const [x, v] = m.split(':'); (me.mods as unknown as Record<string, number>)[x] = Number(v); }
    const row = foes.map((o) => { STYLES.x = o.style; let s = 0; for (let i = 0; i < N; i++) s += trial(me, o.boss ? bossDef(o.id as never) : foeDef(o), 'x', how, b === 'smart', level, i * 7 + 3).win; return (100 * s) / N; });
    console.log(`${k} ${b}`.padEnd(17), row.map((x) => x.toFixed(0).padStart(5)).join(' '), (row.reduce((a, b) => a + b, 0) / row.length).toFixed(0).padStart(5));
  }
}
