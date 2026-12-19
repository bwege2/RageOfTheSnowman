// Small laboratory around the simulation: scripted inputs, measurements. Used by the tests and the balancing tools.
import { buildDef, STARTER } from '../src/sim/loadout.ts';
import { inNeutral, step } from '../src/sim/step.ts';
import { IN } from '../src/sim/types.ts';
import type { Fighter, FighterDef, Loadout, Slot, World, WorldOpts } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';

export { IN };
export const L = (o: Partial<Loadout> = {}): Loadout => ({ ...STARTER, ...o });
export const D = (o: Partial<Loadout> = {}, x: Parameters<typeof buildDef>[3] = {}): FighterDef => buildDef('p', 'P', L(o), x);

/** fight that is already running; A stands left and faces right */
export function arena(a: FighterDef, b: FighterDef, dist = 1, opts: Partial<WorldOpts> = {}, center = 0): World {
  const w = createWorld([a, b], { noPiles: true, time: 0, ...opts }, 4711);
  w.phase = 'fight';
  for (const f of w.f) f.state = 'idle';
  w.f[0].x = center - dist / 2; w.f[1].x = center + dist / 2;
  step(w, 0, 0);
  return w;
}
/** buttons for a slot, for a fighter that looks to the right */
export const PRESS: Partial<Record<Slot, number>> = {
  stL: IN.LA, crL: IN.LA | IN.D, stH: IN.RA, crH: IN.RA | IN.D, fwH: IN.RA | IN.R, stB: IN.BA, crB: IN.BA | IN.D,
  spN: IN.SP, spF: IN.SP | IN.R, spD: IN.SP | IN.D, spB: IN.SP | IN.L, 'spN+': IN.SP | IN.PA, 'spF+': IN.SP | IN.PA | IN.R, 'spD+': IN.SP | IN.PA | IN.D, 'spB+': IN.SP | IN.PA | IN.L,
  impact: IN.IM, throw: IN.TH, rage1: IN.RG | IN.D, rage3: IN.RG, taunt: IN.TAUNT, stH2: IN.RA, stH3: IN.RA,
};
export const free = (f: Fighter) => inNeutral(f);

/** A does the move once, B holds `guard`. Returns the frame advantage for A, what happened and on which frame it connected. */
export function measure(a: FighterDef, b: FighterDef, slot: Slot, dist: number, guard: number, opts: Partial<WorldOpts> = {}) {
  const w = arena(a, b, dist, opts);
  let freeA = -1, freeB = -1, res = 'whiff', at = -1, dmg = 0, knocked = false;
  const hp = w.f[1].hp;
  let was = false;
  for (let i = 0; i < 260; i++) {
    const inA = i === 0 ? PRESS[slot]! : 0;
    step(w, inA, guard);
    for (const e of w.events) {
      if (e.e === 'hit' && e.who === 1) { res = 'hit'; if (at < 0) at = i + 1; knocked ||= e.launch; was = true; }
      if (e.e === 'block' && e.who === 1) { res = 'block'; if (at < 0) at = i + 1; was = true; }
    }
    if (freeA < 0 && i > 0 && free(w.f[0])) freeA = i;
    if (freeB >= 0 && w.f[1].state !== 'guard' && !free(w.f[1])) freeB = -1;
    if (was && freeB < 0 && free(w.f[1])) freeB = i;
    if (freeA >= 0 && freeB >= 0 && i > freeA + 60) break;
  }
  dmg = hp - w.f[1].hp;
  return { res, adv: freeB - freeA, at, dmg: Math.round(dmg), knocked, total: freeA, w };
}
