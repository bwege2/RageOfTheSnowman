// Combo search: finds the strongest true combos of a loadout (beam search in the real simulation) and warns about infinites.
//   node tools/combos.ts [armR=bat armL=twig base=ball head=carrot back=scarf] [frost=0..6] [rage=0..3] [wall] [start=stL] [n=5] [all]
import { search } from '../src/game/combolab.ts';
import { D } from './lab.ts';
import { ARMS, BACKS, BASES, HEADS } from '../src/sim/loadout.ts';
import type { Loadout, Slot } from '../src/sim/types.ts';

if (process.argv[1]?.endsWith('combos.ts')) {
  const arg = (k: string, d = '') => process.argv.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d;
  const has = (k: string) => process.argv.includes(k);
  const frost = Number(arg('frost', '0')), rage = Number(arg('rage', '0'));
  const lo: Partial<Loadout> = {};
  for (const k of ['armL', 'armR', 'base', 'head', 'back'] as const) if (arg(k)) (lo as Record<string, string>)[k] = arg(k);
  const starts = arg('start') ? (arg('start').split(',') as Slot[]) : undefined;
  if (has('all')) {
    const row = (name: string, l: Partial<Loadout>) => {
      const d = D(l), f = (o: Parameters<typeof search>[1]) => { const r = search(d, { beam: 60, ...o })[0]; return r ? `${String(Math.round(r.dmg)).padStart(5)} (${String(r.hits).padStart(2)}) ${r.seq.join(' ')}` : '-'; };
      console.log(`${name.padEnd(9)} 0 bars mid : ${f({})}`); console.log(`${''.padEnd(9)} 0 bars wall: ${f({ wall: true })}`); console.log(`${''.padEnd(9)} 3 bars mid : ${f({ frost: 3 })}`); console.log(`${''.padEnd(9)} 6 bars+R3  : ${f({ frost: 6, rage: 3 })}`);
    };
    for (const a of ARMS) row(a, { armL: a, armR: a });
    for (const b of BASES) row(b, { base: b }); for (const h of HEADS) row(h, { head: h }); for (const k of BACKS) row(k, { back: k });
  } else {
    const r = search(D(lo), { frost, rage, wall: has('wall'), starts });
    const seen = new Set<string>(); let n = 0;
    for (const x of r) { const k = x.seq.slice(0, 5).join(); if (seen.has(k)) continue; seen.add(k); console.log(`${String(Math.round(x.dmg)).padStart(5)}  ${String(x.hits).padStart(2)} hits  ${x.seq.join(' → ')}`); if (++n >= Number(arg('n', '8'))) break; }
  }
}
