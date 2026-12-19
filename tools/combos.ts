// Combo search: finds the strongest true combos of a loadout (beam search in the real simulation) and warns about infinites.
//   node tools/combos.ts [armR=bat armL=twig base=ball head=carrot back=scarf] [frost=0..6] [rage=0..3] [wall] [start=stL] [n=5] [all]
import { arena, D, IN, PRESS } from './lab.ts';
import { ARMS, BACKS, BASES, HEADS } from '../src/sim/loadout.ts';
import { inNeutral, step } from '../src/sim/step.ts';
import type { FighterDef, Loadout, Slot, World } from '../src/sim/types.ts';
import { cloneWorld } from '../src/sim/world.ts';

type Act = Slot | 'jc' | 'rush' | 'dash' | 'jump';
interface Node { w: World; seq: string[]; dmg: number; hits: number; last: string; frames: number }
const fwd = (w: World) => (w.f[0].facing === 1 ? IN.R : IN.L);
const flip = (bits: number) => (bits & ~3) | (bits & 1 ? 2 : 0) | (bits & 2 ? 1 : 0);

/** presses the buttons of an action until it starts; returns null if it never does or the combo drops first */
function perform(n: Node, act: Act): Node | null {
  const w = cloneWorld(n.w), a = w.f[0], b = w.f[1];
  const air = a.y > 0;
  let bits: number;
  if (act === 'jc') { if (a.slot !== 'crH' && a.slot !== 'stB') return null; bits = IN.U; }
  else if (act === 'rush') { if (a.state !== 'attack') return null; bits = IN.DASH | fwd(w); }
  else if (act === 'dash') { if (a.state === 'dashF' || a.state === 'rush') return null; bits = IN.DASH | fwd(w); }
  else if (act === 'jump') bits = IN.U | fwd(w);
  else if (act === 'airL' || act === 'airB' || act === 'airH') { if (!air) return null; bits = act === 'airL' ? IN.LA : act === 'airB' ? IN.BA : IN.RA; }
  else { if (air) return null; bits = PRESS[act] ?? 0; if (a.facing === -1) bits = flip(bits); }
  const old = a.slot, oldState = a.state;
  const hold = bits & 15, btn = bits & ~15;
  let started = false;
  for (let i = 0; i < 75; i++) {
    // tap the button every fourth frame: the engine's own buffer does the timing
    step(w, i % 4 === 0 || act === 'jc' || act === 'jump' ? hold | btn : hold, 0);
    if (w.cine) break;
    if (b.combo === 0 || inNeutral(b)) return null;
    const now = act === 'jc' || act === 'jump' ? a.state === 'air' && oldState !== 'air' : act === 'rush' ? a.state === 'rush' : act === 'dash' ? a.state === 'dashF'
      : a.state === 'attack' && a.slot !== null && a.slot.replace('+', '') === act.replace('+', '') && a.mt === 1;
    if (now) { started = true; break; }
    if (a.state === 'attack' && a.slot !== old) return null;
  }
  if (!started && !w.cine) return null;
  // run until it touches something (or until a movement is under way)
  const hits0 = b.combo;
  let frames = 0;
  if (act !== 'jc' && act !== 'rush' && act !== 'dash' && act !== 'jump') {
    for (; frames < 140; frames++) {
      if (w.cine || w.freeze) { step(w, 0, 0); if (!w.cine && !w.freeze && b.combo > hits0 && act === 'rage3') break; continue; }
      const mv = w.defs[0].moves[a.slot!];
      if (b.combo > hits0 && a.hitstop > 0 && (!mv || a.mt >= mv.last || (mv.hits.length > 1 ? (a.done & (1 << (mv.hits.length - 1))) !== 0 : true))) break;
      step(w, 0, 0);
      if (b.combo === 0 || inNeutral(b)) return null;
      if (a.state !== 'attack' && a.state !== 'cine') break;
    }
    if (b.combo <= hits0) return null;
  }
  return { w, seq: [...n.seq, act], dmg: b.comboDmg, hits: b.combo, last: act, frames: n.frames + frames };
}

const ACTS: Act[] = ['stL', 'crL', 'stB', 'stH', 'crH', 'fwH', 'crB', 'stH2', 'stH3', 'spN', 'spF', 'spD', 'spB', 'spN+', 'spF+', 'spD+', 'impact', 'jc', 'airL', 'airB', 'airH', 'rush', 'dash', 'jump', 'rage1', 'rage3'];

export function search(d: FighterDef, o: { frost?: number; rage?: number; wall?: boolean; starts?: Slot[]; beam?: number; depth?: number; dist?: number; enemy?: FighterDef } = {}) {
  const best: Node[] = [];
  let layer: Node[] = [];
  for (const s of o.starts ?? (['stL', 'crL', 'stB', 'stH', 'crH', 'fwH', 'crB', 'airH', 'spF', 'spN', 'spD'] as Slot[])) {
    const w = arena(d, o.enemy ?? D(), o.dist ?? 0.85, {}, o.wall ? 5.9 : 0);
    w.f[0].frost = (o.frost ?? 0) * 1000 + 1; w.f[0].rage = (o.rage ?? 0) * 1000; w.f[0].frostWait = 99999; w.f[1].hp = 1e6; w.defs[1].maxHp = 1e6;
    if (s === 'airH') { w.f[0].state = 'air'; w.f[0].y = 0.75; w.f[0].vy = -0.05; w.f[0].vx = 0.02; w.f[0].g = 0.0107; step(w, IN.RA, 0); } else step(w, PRESS[s]!, 0);
    if (w.f[0].slot?.replace('+', '') !== s) continue;
    const b = w.f[1], a = w.f[0]; let i = 0;
    for (; i < 60; i++) { const mv = w.defs[0].moves[a.slot!]; if (b.combo > 0 && a.hitstop > 0 && (mv!.hits.length < 2 || a.done & (1 << (mv!.hits.length - 1)))) break; step(w, 0, 0); if (a.state !== 'attack') break; }
    if (b.combo > 0) layer.push({ w, seq: [s], dmg: b.comboDmg, hits: b.combo, last: s, frames: i });
  }
  best.push(...layer);
  for (let depth = 0; depth < (o.depth ?? 14) && layer.length; depth++) {
    const next: Node[] = [];
    for (const n of layer) for (const act of ACTS) {
      if (act.startsWith('rage') && !(o.rage)) continue;
      if ((act.endsWith('+') || act === 'impact' || act === 'rush') && !(o.frost)) continue;
      const r = perform(n, act); if (r) next.push(r);
    }
    // keep the best, but with variety: not more than a few with the same last two moves
    next.sort((x, y) => y.dmg + (y.w.f[0].frost + y.w.f[0].rage) * 0.02 - x.dmg - (x.w.f[0].frost + x.w.f[0].rage) * 0.02);
    const seen = new Map<string, number>();
    layer = next.filter((n) => { const k = n.seq.slice(-2).join(); const c = seen.get(k) ?? 0; seen.set(k, c + 1); return c < 4; }).slice(0, o.beam ?? 90);
    best.push(...layer);
  }
  return best.filter((n) => !['jc', 'rush', 'dash', 'jump'].includes(n.last)).sort((x, y) => y.dmg - x.dmg);
}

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
