// The roguelite part: four acts, presents after every victory, coal at the end.
import type { FighterDef, Mods, World } from '../sim/types.ts';
import { HP } from '../sim/consts.ts';
import { buildDef } from '../sim/loadout.ts';
import { ACTS, foeDef, opponent, type Act, type Opponent } from './opponents.ts';
import { PERKS, perkOf, type Perk } from './perks.ts';
import { tr, type T } from './lang.ts';
import type { Save } from './save.ts';
import type { MusicName } from '../audio/names.ts';
import type { StageId } from '../assets/contracts.ts';

export interface Node { foe: string; stage: StageId; music: MusicName; act: number; boss: boolean; ambush?: boolean }
export interface Run {
  nodes: Node[]; at: number; loop: number;
  /** share of maximum mass that is left, and Rage carried over */
  mass: number; rage: number;
  perks: string[]; coal: number; kos: number; time: number; difficulty: 0 | 1 | 2; seed: number; finished: boolean;
  best: { combo: number; dmg: number }; bonus: number;
}
export interface Reward { label: T; coal: number }

const shuffle = <X>(a: X[], rnd: () => number): X[] => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function newRun(save: Save, rnd: () => number = Math.random): Run {
  const r: Run = { nodes: [], at: 0, loop: 0, mass: 1, rage: 0, perks: [], coal: 0, kos: 0, time: 0, difficulty: save.settings.difficulty, seed: Math.floor(rnd() * 1e9), finished: false, best: { combo: 0, dmg: 0 }, bonus: 0 };
  addLoop(r, save, rnd);
  return r;
}
/** twelve fights; from act two on somebody may jump out of a bush */
export function addLoop(r: Run, save: Save, rnd: () => number = Math.random): void {
  const used = new Set<string>(), start = r.nodes.length;
  for (const a of ACTS) {
    const foes = shuffle(a.foes.filter((f) => !used.has(f) && !(f === 'paul' && (r.loop > 0 || save.runs > 2))), rnd).slice(0, 2);
    if (a.id === 1 && r.loop === 0 && save.runs === 0) foes[0] = 'dennis';
    for (const f of foes) { used.add(f); r.nodes.push(node(a, f, false)); }
    r.nodes.push(node(a, a.boss, true));
  }
  // Harald ambushes you somewhere between act two and four
  const spot = start + 4 + Math.floor(rnd() * 5), b = r.nodes[spot];
  r.nodes.splice(spot, 0, { ...b, foe: 'bunny', boss: true, ambush: true, music: 'boss' });
  // the first time somebody reaches the end there is an unpaid bill
  if (r.loop > 0 || save.wins > 0 || save.beaten.includes('sun')) r.nodes.push({ foe: 'ruprecht', stage: 'basement', music: 'ruprecht', act: 5, boss: true });
}
const node = (a: Act, foe: string, boss: boolean): Node => ({ foe, boss, stage: a.stage, act: a.id, music: boss ? (opponent(foe).music ?? 'boss') : a.music });

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const RANGE = [[0.05, 0.5], [0.16, 0.78], [0.38, 1]] as const;
/** how well the computer plays at this point of the run */
export function aiLevel(r: Run): number {
  const n = r.nodes[r.at], p = (n.act - 1 + (n.boss ? 0.8 : (r.at % 4) * 0.2)) / 4.2, [lo, hi] = RANGE[r.difficulty];
  return Math.min(1, lerp(lo, hi, p) + r.loop * 0.12);
}
export function foePower(r: Run): number {
  const n = r.nodes[r.at];
  return (n.act === 1 ? 0.8 : n.act === 2 ? 0.92 : 1) * [0.85, 1, 1.12][r.difficulty] * (1 + r.loop * 0.22);
}
export const currentFoe = (r: Run): Opponent => opponent(r.nodes[r.at].foe);
export const currentDef = (r: Run): FighterDef => foeDef(currentFoe(r), foePower(r));

export function playerDef(save: Save, r: Run | null): FighterDef {
  const mods: Partial<Mods> = {}; let hp = 0, mul = 1;
  for (const id of r?.perks ?? []) {
    const p = perkOf(id); hp += p.hp ?? 0; mul *= p.hpMul ?? 1;
    for (const k of Object.keys(p.mods ?? {}) as (keyof Mods)[]) mods[k] = k in mods ? (p.mods![k]! >= 0.5 && MULT.has(k) ? mods[k]! * p.mods![k]! : mods[k]! + p.mods![k]!) : p.mods![k]!;
  }
  const d = buildDef('you', 'You', save.loadout, { mods, hp });
  d.maxHp = Math.round(d.maxHp * mul);
  return d;
}
const MULT = new Set<keyof Mods>(['dmg', 'def', 'walk', 'dash', 'jump', 'push', 'frostRegen', 'rageGain', 'frostCost', 'pile', 'pileSteal', 'throwDmg', 'superDmg', 'chipTaken']);

// ------------------------------------------------------------------------------------------------ presents

export function offers(r: Run, rnd: () => number = Math.random): Perk[] {
  const count = (id: string) => r.perks.filter((p) => p === id).length;
  const pool = PERKS.filter((p) => count(p.id) < (p.stack ?? 1)), out: Perk[] = [];
  const boss = r.nodes[Math.max(0, r.at - 1)]?.boss;
  while (out.length < 3 && pool.length) {
    const w = pool.map((p) => [10, boss ? 8 : 5, boss ? 5 : 1.6][p.rarity]), sum = w.reduce((a, b) => a + b, 0);
    let x = rnd() * sum, i = 0; while ((x -= w[i]) > 0 && i < pool.length - 1) i++;
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
export function takePerk(r: Run, p: Perk, save: Save): void {
  const before = playerDef(save, r).maxHp; r.perks.push(p.id); if (p.coal) r.coal += p.coal;
  const after = playerDef(save, r).maxHp;
  // new mass comes filled, lost mass does not hurt twice
  r.mass = Math.min(1, (r.mass * before + (p.heal ?? 0)) / after);
}
export const coalMul = (r: Run): number => r.perks.reduce((m, id) => m * (perkOf(id).coalMul ?? 1), 1) * [0.8, 1, 1.35][r.difficulty];
export const startRage = (r: Run): number => Math.min(3000, r.rage + r.perks.reduce((m, id) => m + (perkOf(id).startRage ?? 0), 0));

// ------------------------------------------------------------------------------------------------ after a fight

export function rewards(r: Run, w: World): Reward[] {
  const n = r.nodes[r.at], s = w.f[0].stats, me = w.f[0], out: Reward[] = [], p = n.act - 1 + r.loop * 4;
  const add = (en: string, de: string, c: number) => out.push({ label: tr(en, de), coal: Math.round(c * coalMul(r)) });
  add(n.boss ? 'Boss bounty' : 'Prize money', n.boss ? 'Kopfgeld' : 'Preisgeld', n.boss ? 55 + p * 22 : 18 + p * 8);
  if (s.taken < 60) add('Not a scratch', 'Kein Kratzer', 30);
  else if (me.hp < w.defs[0].maxHp * 0.06) add('One snowflake left', 'Eine Flocke übrig', 15);
  if (w.frame < 22 * 60 && w.timer > 0) add('In a hurry', 'Hatte noch was vor', 10);
  if (s.maxCombo >= 5) add(`${s.maxCombo} hit combo`, `${s.maxCombo}-Treffer-Combo`, Math.min(20, s.maxCombo * 1.5));
  if (s.perfects) add(s.perfects > 2 ? 'Perfect parries, show-off' : 'Perfect parry', s.perfects > 2 ? 'Perfekte Paraden, Angeber' : 'Perfekte Parade', Math.min(24, s.perfects * 6));
  if (s.punishes >= 2) add('Right in the recovery', 'Genau in die Erholung', Math.min(12, s.punishes * 3));
  if (s.throws >= 2) add('Very cuddly', 'Sehr kuschelig', 6);
  if (s.taunts) add('Emotional damage', 'Emotionaler Schaden', Math.min(15, s.taunts * 5));
  if (s.supers) add('Subtle as ever', 'Dezent wie immer', 8);
  if (s.snow > 2500) add('Ate snow off the floor', 'Schnee vom Boden gegessen', 6);
  if (w.timer <= 0) add('Boring', 'Langweilig', -8);
  return out;
}
/** call after a victory */
export function advance(r: Run, w: World, got: number): void {
  const n = r.nodes[r.at], me = w.f[0], max = w.defs[0].maxHp;
  r.kos++; r.coal += got; r.time += w.frame / 60; r.rage = me.rage;
  r.best.combo = Math.max(r.best.combo, me.stats.maxCombo); r.best.dmg = Math.max(r.best.dmg, Math.round(me.stats.maxComboDmg));
  r.mass = Math.min(1, me.hp / max + (n.boss && !n.ambush ? 1 : 0.3));
  r.at++;
}
/** money for the family */
export const condolence = (r: Run): number => Math.round((12 + r.at * 6) * [0.8, 1, 1.35][r.difficulty]);
export const massKg = (hp: number): string => `${Math.round((hp / HP) * 184)} kg`;

/** writes a finished run into the save game; returns what was earned */
export function settle(save: Save, r: Run, won: boolean): number {
  const c = won ? 0 : condolence(r), total = Math.max(0, r.coal + c);
  save.coal += total; save.runs++; save.kos += r.kos; save.best = Math.max(save.best, r.at); save.bestLoop = Math.max(save.bestLoop, r.loop);
  save.records.combo = Math.max(save.records.combo, r.best.combo); save.records.comboDmg = Math.max(save.records.comboDmg, r.best.dmg);
  r.finished = true;
  return total;
}
