// Turns a set of bolted-on parts into a fighter: move list, speeds, weight.
import type { ArmId, BackId, BaseId, HeadId } from '../assets/contracts.ts';
import { HP } from './consts.ts';
import { leftMoves, rightMoves } from './moves/arms.ts';
import { BACK_MOVES, BASE_MOVES, HEAD_MOVES, universalMoves } from './moves/parts.ts';
import type { FighterDef, Loadout, Mods, Move, Slot } from './types.ts';

export const STARTER: Loadout = { armL: 'twig', armR: 'twig', head: 'carrot', base: 'ball', back: 'scarf', hat: 'none' };

export function baseMods(): Mods {
  return {
    dmg: 1, def: 1, walk: 1, dash: 1, jump: 1, push: 1, frostRegen: 1, rageGain: 1, frostCost: 1, pile: 1, pileSteal: 1, snowballs: 0,
    poisonSnow: 0, freezeSnow: 0, lifesteal: 0, thorns: 0, counterDmg: 0, throwDmg: 1, comboDmg: 0, lowHpDmg: 0, parryHeal: 0, parryRage: 0,
    revive: 0, impactFree: 0, slowOnHeavy: 0, zap: 0, elfHelper: 0, regen: 0, superDmg: 1, chipTaken: 1, firstHit: 0, coffee: 0,
  };
}

interface BaseStats { walkF: number; walkB: number; dashF: FighterDef['dashF']; dashB: FighterDef['dashB']; jumpV: number; jumpG: number; jumpX: number; airJumps: number; mods?: Partial<Mods>; hp?: number }
/** jump: height = v² / 2g, time in the air = 2v / g */
export const BASE_STATS: Record<BaseId, BaseStats> = {
  ball: { walkF: 0.049, walkB: 0.036, dashF: { dur: 19, dist: 1.4 }, dashB: { dur: 23, dist: 1.05, inv: 14 }, jumpV: 0.208, jumpG: 0.0107, jumpX: 0.056, airJumps: 0 },
  wheels: { walkF: 0.058, walkB: 0.04, dashF: { dur: 18, dist: 1.95 }, dashB: { dur: 25, dist: 1.3, inv: 12 }, jumpV: 0.2, jumpG: 0.0107, jumpX: 0.062, airJumps: 0, hp: -300 },
  tracks: { walkF: 0.041, walkB: 0.031, dashF: { dur: 24, dist: 1.5, armor: 1 }, dashB: { dur: 26, dist: 0.9, inv: 12 }, jumpV: 0.194, jumpG: 0.0112, jumpX: 0.046, airJumps: 0, mods: { push: 0.82 }, hp: 700 },
  spring: { walkF: 0.046, walkB: 0.036, dashF: { dur: 19, dist: 1.45 }, dashB: { dur: 22, dist: 1.15, inv: 14 }, jumpV: 0.228, jumpG: 0.0107, jumpX: 0.06, airJumps: 1, hp: -300 },
  chair: { walkF: 0.05, walkB: 0.043, dashF: { dur: 18, dist: 1.5 }, dashB: { dur: 21, dist: 1.5, inv: 16 }, jumpV: 0.198, jumpG: 0.0107, jumpX: 0.054, airJumps: 0 },
  robovac: { walkF: 0.051, walkB: 0.041, dashF: { dur: 20, dist: 1.45 }, dashB: { dur: 23, dist: 1.1, inv: 14 }, jumpV: 0.196, jumpG: 0.0107, jumpX: 0.052, airJumps: 0, mods: { pile: 1.1 } },
};
/** carrying a tree is exercise */
const ARM_WEIGHT: Partial<Record<ArmId, number>> = { tree: 0.95, chainsaw: 0.98, bat: 0.99, glove: 0.98, chicken: 1.03, twig: 1.015, fish: 1.01 };
const HEAD_MODS: Partial<Record<HeadId, Partial<Mods>>> = { pot: { def: 0.95 } };

export function movesFor(l: Loadout): Partial<Record<Slot, Move>> {
  const m: Partial<Record<Slot, Move>> = { ...universalMoves(), ...leftMoves(l.armL), ...rightMoves(l.armR), ...BASE_MOVES[l.base]() };
  for (const x of [...HEAD_MOVES[l.head](), ...BACK_MOVES[l.back]()]) m[x.slot] = x;
  return m;
}

export function buildDef(key: string, name: string, l: Loadout, o: { mods?: Partial<Mods>; hp?: number; extra?: Partial<FighterDef> } = {}): FighterDef {
  const b = BASE_STATS[l.base];
  const mods = { ...baseMods(), ...b.mods, ...HEAD_MODS[l.head] };
  if (o.mods) for (const k of Object.keys(o.mods) as (keyof Mods)[]) mods[k] = MUL.has(k) ? mods[k] * o.mods[k]! : mods[k] + o.mods[k]!;
  const weight = (ARM_WEIGHT[l.armL] ?? 1) * (ARM_WEIGHT[l.armR] ?? 1);
  return {
    key, name, loadout: { ...l }, moves: movesFor(l), maxHp: Math.round(HP + (b.hp ?? 0) + (o.hp ?? 0)),
    walkF: b.walkF * weight, walkB: b.walkB * weight, dashF: { ...b.dashF }, dashB: { ...b.dashB }, jumpV: b.jumpV, jumpG: b.jumpG, jumpX: b.jumpX, airJumps: b.airJumps,
    half: 0.34, tall: 1.72, mods, traits: [], ...o.extra,
  };
}
/** these multiply, all other modifiers add up */
export const MUL: ReadonlySet<keyof Mods> = new Set<keyof Mods>(['dmg', 'def', 'walk', 'dash', 'jump', 'push', 'frostRegen', 'rageGain', 'frostCost', 'pile', 'pileSteal', 'throwDmg', 'superDmg', 'chipTaken']);

export const ARMS: ArmId[] = ['twig', 'bat', 'chainsaw', 'sword', 'pan', 'fish', 'cane', 'tree', 'glove', 'chicken'];
export const HEADS: HeadId[] = ['carrot', 'laser', 'chili', 'pot', 'gatling'];
export const BASES: BaseId[] = ['ball', 'wheels', 'tracks', 'spring', 'chair', 'robovac'];
export const BACKS: BackId[] = ['scarf', 'rocket', 'tesla', 'fireworks', 'sack', 'elf'];
