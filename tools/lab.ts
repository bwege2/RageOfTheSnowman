// Small laboratory around the simulation: scripted inputs, measurements. Used by the tests and the balancing tools.
import { buildDef, STARTER } from '../src/sim/loadout.ts';
import { inNeutral, step } from '../src/sim/step.ts';
import { IN } from '../src/sim/types.ts';
import type { Fighter, FighterDef, Loadout, Slot, World, WorldOpts } from '../src/sim/types.ts';

import { arena, PRESS } from '../src/game/combolab.ts';
export { IN };
export const L = (o: Partial<Loadout> = {}): Loadout => ({ ...STARTER, ...o });
export const D = (o: Partial<Loadout> = {}, x: Parameters<typeof buildDef>[3] = {}): FighterDef => buildDef('p', 'P', L(o), x);

export { arena, PRESS };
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
