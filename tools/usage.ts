// What does every attack of a part really achieve? Two computer players of the same level, the part against random loadouts.
//   node tools/usage.ts slot=armR id=chainsaw [n=80] [level=0.75]
// hit / block / whiff in percent of all uses, dmg = damage of the whole combo that starts with it, punished = the other one
// hits back before the attacker can move again (or right after).
import { Cpu, STYLES } from '../src/game/ai.ts';
import { ARMS, BACKS, BASES, HEADS, buildDef, STARTER } from '../src/sim/loadout.ts';
import { step } from '../src/sim/step.ts';
import type { Loadout, Slot } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d;
const slot = arg('slot', 'armR') as keyof Loadout, ids = (arg('id', '') || (slot === 'head' ? HEADS : slot === 'base' ? BASES : slot === 'back' ? BACKS : ARMS).join()).split(','), n = Number(arg('n', '80')), level = Number(arg('level', '0.75'));
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
const any = (): Loadout => ({ armL: pick(ARMS), armR: pick(ARMS), head: pick(HEADS), base: pick(BASES), back: pick(BACKS), hat: 'none' });
interface Row { uses: number; hit: number; block: number; dmg: number; pun: number }
for (const id of ids) {
  seed = 77; const rows = new Map<Slot, Row>(); let wins = 0, games = 0;
  for (let g = 0; g < n; g++) {
    const a = buildDef('a', 'A', { ...any(), [slot]: id } as Loadout), b = buildDef('b', 'B', { ...any(), ...(slot === 'armL' || slot === 'armR' ? {} : {}) }), flip = g % 2 as 0 | 1;
    const w = createWorld(flip ? [b, a] : [a, b], { time: 99 }, g * 31 + 7), me = flip, cp = [new Cpu(0, level, STYLES.balanced, g * 3 + 1), new Cpu(1, level, STYLES.balanced, g * 5 + 2)];
    let cur: { slot: Slot; res: 0 | 1 | 2; end: number } | null = null, combo: { slot: Slot } | null = null, was = 0;
    const own = new Set(Object.keys((flip ? b : a).moves).length ? [] : []); void own;
    const close = () => { if (!cur) return; const r = rows.get(cur.slot) ?? { uses: 0, hit: 0, block: 0, dmg: 0, pun: 0 }; r.uses++; if (cur.res === 2) r.hit++; else if (cur.res === 1) r.block++; rows.set(cur.slot, r); cur = null; };
    let last: { slot: Slot; at: number } | null = null; let pm = 0, ps: Slot | null = null;
    while (w.phase !== 'over') {
      step(w, cp[0].next(w), cp[1].next(w)); const f = w.f[me], o = w.f[(1 - me) as 0 | 1];
      for (const e of w.events) {
        if (e.e === 'hit' && e.who === o.id && cur) { if (o.combo <= 1 || !combo) combo = { slot: cur.slot }; cur.res = 2; }
        if (e.e === 'block' && e.who === o.id && cur && cur.res < 2) cur.res = 1;
        if (e.e === 'hit' && e.who === f.id) { if (cur && cur.res < 2) { const r = rows.get(cur.slot) ?? { uses: 0, hit: 0, block: 0, dmg: 0, pun: 0 }; r.pun++; rows.set(cur.slot, r); } else if (!cur && last && w.frame - last.at < 14) { const r = rows.get(last.slot)!; if (r) r.pun++; } last = null; }
      }
      if (o.combo === 0 && was > 0 && combo) { const r = rows.get(combo.slot); if (r) r.dmg += was; combo = null; } was = o.combo > 0 ? o.comboDmg : 0;
      // mt stays 1 while the picture is frozen (super flash): count only the step onto the first frame
      const fresh = f.state === 'attack' && f.mt === 1 && !!f.slot && !(pm === 1 && ps === f.slot); pm = f.state === 'attack' ? f.mt : 0; ps = f.slot;
      if (fresh && f.slot) { close(); cur = { slot: f.slot, res: 0, end: 0 }; } else if (cur && f.state !== 'attack' && f.hitstop === 0) { last = cur.res < 2 ? { slot: cur.slot, at: w.frame } : null; close(); }
    }
    close(); games++; if (w.winner === me) wins++;
  }
  const d = buildDef('x', 'X', { ...STARTER, [slot]: id } as Loadout), base = buildDef('x', 'X', STARTER), mine = (Object.keys(d.moves) as Slot[]).filter((k) => d.moves[k]!.id !== base.moves[k]?.id || id === STARTER[slot]);
  console.log(`\n${id}: wins ${Math.round((100 * wins) / games)} % of ${games}`);
  for (const k of mine) { const r = rows.get(k); if (!r || r.uses < 5) continue; const p = (v: number) => `${Math.round((100 * v) / r.uses)}`.padStart(3); console.log(`  ${k.padEnd(6)} ${d.moves[k]!.name.slice(0, 24).padEnd(25)} ${(r.uses / games).toFixed(1).padStart(5)}/fight  hit ${p(r.hit)} %  block ${p(r.block)} %  whiff ${p(r.uses - r.hit - r.block)} %  punished ${p(r.pun)} %  ${String(Math.round(r.dmg / Math.max(1, r.hit))).padStart(5)} dmg per hit  ${String(Math.round(r.dmg / r.uses)).padStart(5)} per use`); }
}
