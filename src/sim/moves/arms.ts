// Weapons. Every weapon works on both sides:
//   left arm  = quick attacks, same three animations for all weapons, different numbers
//   right arm = its own set with fixed roles, so that muscle memory carries over:
//     stand: main poke, cancels into specials      down: launcher and anti-air, jump cancel on hit
//     forward: the slow one that hurts             air: jump-in, spikes opponents that are in the air
//     forward + special: signature move            level 3 Rage: cinematic
//
// Balance idea: reach and damage are paid with startup, recovery and the frame disadvantage on block.
//   twig     honest all-rounder, fastest jab, shortest reach
//   bat      knock-back, wall bounce, beats projectiles
//   chainsaw wins by pressure: chip damage and guard drain, little reach
//   sword    owns the mid range, sweet spot at the tip, weak up close and when blocked
//   pan      counter stance, big reward on counter hit, short
//   fish     plus on block, target combo, low damage
//   cane     pulls people in, ranged command grab, slow normals
//   tree     reach, damage, armour, and enough recovery to make a coffee
//   glove    longest reach, horrible when it misses
//   chicken  no damage, fills the Rage gauge absurdly fast
import { RELOAD } from '../consts.ts';
import type { ArmId } from '../../assets/contracts.ts';
import type { SfxName } from '../../audio/names.ts';
import type { VfxKind } from '../../assets/contracts.ts';
import type { HitDef, Move, ProjDef, Slot } from '../types.ts';
import { finalize, move, od, type H, type Spec } from './build.ts';

const LIGHT_CHAIN: Slot[] = ['stL', 'crL', 'stB', 'stH', 'crH', 'crB'];

interface LightStats {
  f: [number, number, number]; dmg: number; reach: number; adv: [number, number]; dis?: number;
  fx?: VfxKind; sfx?: SfxName; hit?: Partial<HitDef>; two?: boolean; whoosh?: SfxName;
  names: [string, string, string];
}
export const LIGHT: Record<ArmId, LightStats> = {
  twig: { f: [4, 3, 8], dmg: 300, reach: 0.98, adv: [4, -1], names: ['Twig Jab', 'Shin Poke', 'Air Twig'] },
  bat: { f: [6, 3, 9], dmg: 390, reach: 1.22, adv: [3, -2], sfx: 'hit_bat', names: ['Bunt', 'Low Bunt', 'Pop Fly'] },
  chainsaw: { f: [7, 4, 11], dmg: 210, reach: 1.2, adv: [3, -1], fx: 'hit_saw', sfx: 'hit_saw', two: true, hit: { chip: 35, guard: 110 }, names: ['Small Trim', 'Edge Trim', 'Hedge Trim'] },
  sword: { f: [6, 2, 12], dmg: 340, reach: 1.42, adv: [2, -4], dis: 0.34, fx: 'hit_slash', sfx: 'hit_slice', whoosh: 'whoosh_blade', names: ['Paper Cut', 'Ankle Cut', 'Air Cut'] },
  pan: { f: [6, 3, 9], dmg: 440, reach: 1.06, adv: [5, -1], fx: 'hit_bonk', sfx: 'hit_bonk', names: ['Bonk', 'Low Bonk', 'Sky Bonk'] },
  fish: { f: [5, 3, 9], dmg: 240, reach: 1.06, adv: [4, 0], fx: 'hit_slap', sfx: 'hit_slap', names: ['Slap', 'Low Slap', 'Flying Fish'] },
  cane: { f: [6, 3, 11], dmg: 320, reach: 1.3, adv: [3, -3], hit: { push: [0.12, 0.34] }, names: ['Candy Poke', 'Candy Hook', 'Candy Drop'] },
  tree: { f: [9, 4, 14], dmg: 560, reach: 1.68, adv: [2, -6], dis: 0.42, fx: 'hit_prickle', sfx: 'hit_tree', whoosh: 'whoosh_heavy', names: ['Needle Poke', 'Trunk Poke', 'Falling Tree'] },
  glove: { f: [7, 3, 15], dmg: 330, reach: 1.92, adv: [0, -6], dis: 0.62, sfx: 'hit_boing', names: ['Long Jab', 'Long Low', 'Long Drop'] },
  chicken: { f: [4, 3, 8], dmg: 100, reach: 0.96, adv: [4, 0], fx: 'hit_squeak', sfx: 'hit_squeak', hit: { rageMul: 3.8 }, names: ['Squeak', 'Low Squeak', 'Air Squeak'] },
};

export function leftMoves(id: ArmId): Partial<Record<Slot, Move>> {
  const s = LIGHT[id], [st, ac, rec] = s.f;
  const base: Partial<H> = { str: 1, fx: s.fx, sfx: s.sfx, ...s.hit };
  const mk = (slot: Slot, i: number, box: H['box'], o: Partial<H>, x: Partial<Spec>, dm = 1): Move => {
    const h: H = { ...base, ...o, box, dmg: Math.round((s.dmg * dm) / 10) * 10 } as H;
    const hits: H[] = s.two ? [{ ...h, at: [st, st + 1], stun: [13, 11], push: [0.12, 0.12] }, { ...h, at: [st + 2, st + 3] }] : [h];
    return move(slot, `l.${id}.${slot === 'stL' ? 'st' : slot === 'crL' ? 'cr' : 'air'}`, s.names[i], { f: s.f, hits, dis: s.dis, part: 'armL', whoosh: s.whoosh, ...x });
  };
  const r = s.reach, ground = { chain: LIGHT_CHAIN, special: 'contact', super: 'contact', rush: 'contact' } as const;
  return {
    stL: mk('stL', 0, [0.15, 0.96, r, 1.36], { adv: s.adv }, { cancel: { ...ground, chain: [...LIGHT_CHAIN] } }),
    crL: mk('crL', 1, [0.15, 0.12, r * 0.96, 0.5], { adv: [s.adv[0] - 2, s.adv[1] - 2], level: 'low' }, { stance: 'crouch', cancel: { ...ground, chain: [...LIGHT_CHAIN] } }, 0.85),
    airL: mk('airL', 2, [0.0, 0.15, r * 0.92, 1.05], { level: 'over', stun: [15, 11], float: true, air: [0.024, 0.062] },
      { f: [Math.max(4, st - 1), 8, rec], stance: 'air', cancel: { chain: ['airL', 'airB', 'airH'], chainOn: 'contact', super: 'hit' } }, 1.1),
  };
}
void ({} as { ac: number });

// ------------------------------------------------------------------------------------------------ right arm

type Set = { st: Spec; cr: Spec; fw: Spec; air: Spec; sp: Move[]; names: [string, string, string, string]; extra?: Move[] };
const HEAVY = { special: 'contact', super: 'contact', rush: 'contact' } as const;
const LAUNCH = { jump: 'hit', special: 'hit', super: 'contact' } as const;
const SP = { super: 'contact' } as const;

const ball = (o: Partial<ProjDef> = {}): ProjDef => ({
  id: 'snowball_bat', model: 'snowball', kind: 'linear', x: 0.9, y: 1.1, vx: 0.2, w: 0.16, h: 0.16, life: 70, snow: 100, onEnd: 'splash', scale: 0.8,
  hit: { dmg: 950, level: 'mid', str: 3, stun: [24, 17], push: [1.1, 1.0], fx: 'snowball_hit', sfx: 'snowball_hit', launch: [0.08, 0.1], kd: 'soft', jug: [1, 1, 3] }, ...o,
});

function twig(): Set {
  const flurry: H[] = [];
  for (let i = 0; i < 5; i++) flurry.push({ at: [10 + i * 4, 11 + i * 4], box: [0.25, 0.75, 1.28, 1.5], dmg: 150, str: 2, stun: [17, 13], push: [0.1, 0.16], stop: 5, guard: 90, jug: [1, 0, 3], sfx: 'hit_slap' });
  flurry.push({ at: [33, 35], box: [0.25, 0.6, 1.45, 1.5], dmg: 450, str: 4, adv: [0, -6], launch: [0.075, 0.1], jug: [1, 1, 3], kd: 'soft' });
  const sp = move('spF', 'r.twig.sp', 'Hundred Twig Slap', { f: [10, 26, 21], hits: flurry, motion: [[6, 33, 1.1]], cancel: SP, part: 'armR', info: 'Rapid slaps, ends with a knockdown' });
  return {
    names: ['Haymaker', 'Uppercut', 'Two-Branch Slap', 'Flying Branch'],
    st: { f: [9, 4, 17], hit: { box: [0.2, 0.95, 1.32, 1.42], dmg: 800, str: 3, adv: [3, -4] } },
    cr: { f: [8, 5, 22], inv: [[4, 10, 'air']], hit: { box: [0.05, 0.75, 0.9, 2.15], dmg: 850, str: 3, adv: [0, -12], launch: [0.016, 0.19], jug: [1, 1, 1] } },
    fw: { f: [20, 3, 18], motion: [[8, 20, 0.45]], hit: { box: [0.15, 0.4, 1.25, 1.7], dmg: 750, str: 3, level: 'over', adv: [3, -3] } },
    air: { f: [8, 6, 14], hit: { box: [0.05, -0.05, 1.05, 0.95], dmg: 800, str: 3 } },
    sp: [sp, od(sp, 'spF+', 'Thousand Twig Slap', { motion: [[4, 33, 1.7]], inv: [[1, 8, 'throw']] }, (h, i) => ({ ...h, dmg: i === 5 ? 800 : 190, launch: i === 5 ? [0.07, 0.15] : undefined, effect: i === 5 ? 'wallbounce' : undefined }))],
  };
}
function bat(): Set {
  const sp = move('spF', 'r.bat.sp', 'Batter Up', {
    f: [20, 3, 28], part: 'armR', cancel: SP, whoosh: 'whoosh_huge', proj: [[20, ball()]], cost: { hp: 100 },
    hit: { box: [0.2, 0.7, 1.35, 1.5], dmg: 500, str: 3, adv: [-4, -10], sfx: 'hit_bat', jug: [1, 0, 3] }, cues: [{ f: 5, sfx: 'snowball_throw' }], info: 'Bats a snowball across the arena',
  });
  return {
    names: ['Line Drive', 'Golf Swing', 'Home Run', 'Pop Fly Smash'],
    st: { f: [12, 3, 21], dis: 0.3, hit: { box: [0.2, 0.85, 1.58, 1.4], dmg: 1000, str: 3, adv: [2, -6], sfx: 'hit_bat', pc: { launch: [0.1, 0.12], effect: 'wallbounce' } } },
    cr: { f: [10, 4, 24], inv: [[5, 11, 'air']], dis: 0.25, hit: { box: [0.05, 0.4, 1.1, 2.2], dmg: 950, str: 3, adv: [0, -13], launch: [0.026, 0.212], jug: [1, 1, 1], sfx: 'hit_bat', word: 'FORE!' } },
    fw: {
      f: [22, 3, 26], dis: 0.3, reflect: [15, 26], charge: { btn: 'RA', at: 13, max: 28, levels: [0, 16] }, motion: [[14, 22, 0.4]], whoosh: 'whoosh_huge',
      hit: { box: [0.2, 0.65, 1.66, 1.6], dmg: 1300, str: 4, adv: [0, -9], launch: [0.13, 0.115], effect: 'wallbounce', kd: 'hard', sfx: 'hit_bat', word: 'HOME RUN!', guard: 800 }, info: 'Hold to charge. Sends projectiles back',
    },
    air: { f: [10, 5, 15], dis: 0.25, hit: { box: [0.05, -0.1, 1.28, 0.95], dmg: 900, str: 3, sfx: 'hit_bat' } },
    sp: [sp, od(sp, 'spF+', 'Grand Slam', { proj: [[20, ball({ vx: 0.28, hp: 3, scale: 1.1, hit: { dmg: 1300, level: 'mid', str: 4, stun: [28, 20], push: [1.2, 1.1], fx: 'snowball_hit', sfx: 'snowball_hit', launch: [0.13, 0.11], effect: 'wallbounce', kd: 'hard', jug: [1, 1, 4] } })]], inv: [[1, 12, 'proj']] }, (h) => ({ ...h, dmg: 600 }))],
  };
}
function chainsaw(): Set {
  const saw = { fx: 'hit_saw', sfx: 'hit_saw', chip: 50, guard: 190 } as const;
  const hits: H[] = [13, 19, 25, 31].map((f) => ({ at: [f, f + 2], box: [0.2, 0.6, 1.42, 1.4], dmg: 215, str: 2, stun: [17, 15], push: [0.12, 0.14], stop: 6, jug: [1, 0, 3], ...saw }));
  hits.push({ at: [40, 42], box: [0.2, 0.4, 1.55, 1.7], dmg: 700, str: 4, adv: [0, -9], launch: [0.07, 0.12], kd: 'soft', jug: [1, 1, 3], ...saw, guard: 300 });
  const sp = move('spF', 'r.chainsaw.sp', 'Lumberjack', {
    f: [13, 30, 24], hits, motion: [[8, 38, 1.5]], loop: { btn: 'SP', from: 25, to: 37, n: 2 }, part: 'armR', cancel: SP, whoosh: null, cues: [{ f: 2, sfx: 'saw_rev' }], info: 'Hold to keep sawing. Eats through the guard',
  });
  return {
    names: ['Rev Slash', 'Pull Cord', 'Tree Feller', 'Falling Saw'],
    st: { f: [10, 9, 18], whoosh: null, cues: [{ f: 2, sfx: 'saw_rev' }], hits: [10, 13, 16].map((f, i) => ({ at: [f, f + 2], box: [0.2, 0.8, 1.56, 1.42], dmg: 365, str: i === 2 ? 3 : 2, stop: i === 2 ? 10 : 5, ...(i === 2 ? { adv: [3, -2] } : { stun: [15, 13], push: [0.05, 0.08] }), jug: [1, 0, 1], ...saw } as H)) },
    cr: { f: [11, 6, 24], inv: [[6, 12, 'air']], whoosh: null, cues: [{ f: 4, sfx: 'saw_rev' }], hits: [{ at: [11, 12], box: [0.05, 0.4, 1.05, 1.5], dmg: 400, str: 2, stun: [18, 14], push: [0, 0.05], stop: 5, ...saw }, { at: [14, 16], box: [0.05, 0.8, 1.05, 2.2], dmg: 620, str: 3, adv: [0, -13], launch: [0.014, 0.182], jug: [1, 1, 1], ...saw }] },
    fw: { f: [24, 4, 19], motion: [[10, 24, 0.5]], whoosh: null, cues: [{ f: 6, sfx: 'saw_rev' }], hit: { box: [0.1, 0.2, 1.48, 1.9], dmg: 1000, str: 3, level: 'over', adv: [4, -4], ...saw, pc: { launch: [0.03, 0.1], effect: 'groundbounce' } } },
    air: { f: [9, 8, 15], whoosh: null, cues: [{ f: 2, sfx: 'saw_rev' }], hits: [{ at: [9, 12], box: [0.05, -0.1, 1.2, 0.95], dmg: 460, str: 2, stun: [17, 13], ...saw }, { at: [13, 16], box: [0.05, -0.1, 1.2, 0.95], dmg: 460, str: 3, ...saw }] },
    sp: [sp, od(sp, 'spF+', 'Deforestation', { motion: [[5, 38, 2.4]], armor: [3, 14, 1] }, (h, i) => ({ ...h, dmg: i === 4 ? 1000 : 270, chip: 80, guard: 320 }))],
  };
}
function sword(): Set {
  const ice = { fx: 'hit_slash', sfx: 'hit_slice' } as const;
  const sp = move('spF', 'r.sword.sp', 'Delayed Cut', {
    f: [19, 3, 25], script: 'pass', motion: [[9, 16, 2.6]], part: 'armR', cancel: SP, whoosh: 'whoosh_blade', dis: 2,
    hit: { box: [-2.5, 0.4, 0.85, 1.6], dmg: 1200, str: 4, adv: [0, -14], launch: [-0.01, 0.12], kd: 'soft', stop: 16, jug: [1, 1, 3], ...ice }, info: 'Dashes through the enemy. The cut notices later',
  });
  return {
    names: ['Long Cut', 'Rising Icicle', 'Step Thrust', 'Hailstorm'],
    st: { f: [11, 3, 22], dis: 0.36, whoosh: 'whoosh_blade', hit: { box: [0.35, 0.85, 1.88, 1.4], dmg: 720, str: 3, adv: [0, -9], tip: { from: 1.55, dmg: 200 }, ...ice } },
    cr: { f: [10, 5, 25], inv: [[6, 11, 'air']], dis: 0.36, whoosh: 'whoosh_blade', hit: { box: [0.1, 0.8, 1.2, 2.5], dmg: 800, str: 3, adv: [0, -14], launch: [0.018, 0.186], jug: [1, 1, 1], ...ice } },
    fw: { f: [16, 3, 22], dis: 0.36, motion: [[5, 16, 0.5]], whoosh: 'whoosh_blade', hit: { box: [0.3, 0.9, 1.9, 1.3], dmg: 760, str: 3, adv: [0, -8], chip: 60, ...ice, sfx: 'hit_stab', tip: { from: 1.52, dmg: 170 } } },
    air: { f: [9, 4, 16], dis: 0.3, whoosh: 'whoosh_blade', hit: { box: [0.1, -0.2, 1.45, 1.0], dmg: 850, str: 3, ...ice } },
    sp: [sp, od(sp, 'spF+', 'Very Delayed Cut', { motion: [[6, 13, 3.6]], inv: [[1, 16, 'proj']] }, (h) => ({ ...h, from: 16, to: 18, box: [-3.5, 0.4, 0.85, 1.6], dmg: 1650, launch: [-0.005, 0.15], effect: 'freeze' }))],
  };
}
function pan(): Set {
  const b = { fx: 'hit_bonk', sfx: 'hit_bonk' } as const;
  const x1 = move('x1', 'r.pan.x1', 'Served Hot', { f: [4, 4, 22], part: 'armR', inv: [[1, 12, 'all']], cancel: { super: 'hit' }, motion: [[1, 4, 0.5]], hit: { box: [-0.3, 0.3, 1.5, 2.2], dmg: 1400, str: 4, adv: [0, -10], effect: 'crumple', word: 'BONNNG!', jug: [1, 1, 5], stop: 20, ...b }, cues: [{ f: 1, sfx: 'pan_counter' }] });
  const spec = (to: number, total: number): Move => finalize({ id: 'r.pan.sp', name: 'Return to Sender', slot: 'spF', stance: 'stand', part: 'armR', total, hits: [], counter: { from: 4, to, into: 'x1', reflect: true }, cues: [{ f: 2, sfx: 'pan_stance' }], cancel: { super: 'contact' }, info: 'Counter stance: catches strikes and returns projectiles' });
  const sp = spec(28, 50);
  return {
    names: ['BONK', 'Pancake Flip', 'Double Bonk', 'Skydive Skillet'],
    st: { f: [10, 3, 20], hit: { box: [0.15, 0.9, 1.34, 1.65], dmg: 940, str: 3, adv: [5, -3], word: 'BONK!', ...b, ch: { effect: 'dizzy' }, pc: { effect: 'crumple' } } },
    cr: { f: [9, 4, 24], inv: [[5, 10, 'air']], hit: { box: [0.05, 0.5, 0.96, 2.1], dmg: 800, str: 3, adv: [0, -12], launch: [0.004, 0.222], jug: [1, 1, 1], word: 'FLIP!', ...b } },
    fw: { f: [18, 11, 18], motion: [[6, 26, 0.6]], hits: [{ at: [18, 19], box: [0.15, 0.4, 1.2, 1.9], dmg: 450, str: 3, level: 'over', stun: [20, 16], push: [0.1, 0.15], stop: 8, word: 'BONK!', ...b }, { at: [26, 28], box: [0.15, 0.4, 1.25, 1.9], dmg: 700, str: 3, adv: [4, -5], word: 'BONK!!', ...b }] },
    air: { f: [8, 6, 14], hit: { box: [0.0, -0.1, 1.0, 1.0], dmg: 850, str: 3, ...b } },
    sp: [sp, od(sp, 'spF+', 'Return to Sender Express', { counter: { from: 1, to: 34, into: 'x1', reflect: true }, total: 48 })],
    extra: [x1],
  };
}
function fish(): Set {
  const s = { fx: 'hit_slap', sfx: 'hit_slap' } as const;
  const sp = move('spF', 'r.fish.sp', 'Fish-Slapping Dance', {
    f: [12, 24, 22], motion: [[6, 30, 1.4]], part: 'armR', cancel: SP, info: 'Left, right, left, regret',
    hits: [...[12, 18, 24].map((f): H => ({ at: [f, f + 1], box: [0.15, 0.7, 1.25, 1.55], dmg: 260, str: 2, stun: [18, 14], push: [0.1, 0.16], stop: 6, guard: 120, jug: [1, 0, 3], ...s })), { at: [33, 35], box: [0.15, 0.5, 1.4, 1.6], dmg: 600, str: 4, adv: [0, -7], launch: [0.085, 0.11], effect: 'spin', jug: [1, 1, 3], word: 'SLAP!', ...s }],
  });
  return {
    names: ['Backhand Trout', 'Jumping Salmon', 'Slap of Shame', 'Belly Flop Fish'],
    st: { f: [8, 3, 15], hit: { box: [0.15, 0.95, 1.34, 1.5], dmg: 700, str: 3, adv: [5, -1], stop: 11, ...s }, cancel: { ...HEAVY, chain: ['stH2'] } },
    cr: { f: [8, 4, 21], inv: [[4, 9, 'air']], hit: { box: [0.05, 0.7, 0.96, 2.1], dmg: 650, str: 3, adv: [0, -10], launch: [0.011, 0.18], jug: [1, 1, 1], ...s } },
    fw: { f: [16, 3, 17], motion: [[6, 16, 0.4]], hit: { box: [0.15, 0.9, 1.4, 1.65], dmg: 860, str: 3, adv: [9, -4], effect: 'spin', word: 'SLAP!', ...s } },
    air: { f: [7, 7, 13], hit: { box: [0.0, 0.0, 1.1, 1.0], dmg: 780, str: 3, ...s } },
    sp: [sp, od(sp, 'spF+', 'Fish Rave', { motion: [[4, 30, 2.1]] }, (h, i) => ({ ...h, dmg: i === 3 ? 850 : 300, launch: i === 3 ? [0.04, 0.17] : undefined }))],
    extra: [
      move('stH2', 'r.fish.st2', 'Forehand Trout', { f: [7, 3, 17], part: 'armR', motion: [[2, 7, 0.3]], hit: { box: [0.15, 0.9, 1.32, 1.5], dmg: 480, str: 3, adv: [3, -4], stop: 11, ...s }, cancel: { ...HEAVY, chain: ['stH3'] } }),
      move('stH3', 'r.fish.st3', 'Full Trout', { f: [11, 3, 24], part: 'armR', motion: [[3, 11, 0.4]], whoosh: 'whoosh_huge', hit: { box: [0.15, 0.6, 1.5, 1.7], dmg: 700, str: 3, adv: [0, -11], launch: [0.09, 0.12], effect: 'spin', word: 'SLAP!!', ...s }, cancel: { super: 'contact', special: 'hit' } }),
    ],
  };
}
function cane(): Set {
  const grab = (slot: Slot, name: string, range: number, dmg: number, from: number): Move => finalize({
    id: 'r.cane.sp', name, slot, stance: 'stand', part: 'armR', total: 54, hits: [], grab: { from, to: from + 2, range, dmg, id: 'cane' }, hurt: [[from - 2, from + 12, [0.1, 1.0, range - 0.5, 1.35]]],
    cues: [{ f: from - 3, sfx: 'cane_hook' }, { f: from - 4, voice: 'effort_heavy' }], info: 'Ranged grab: cannot be blocked, can be ducked and jumped', script: 'hookhigh',
  });
  const sp = grab('spF', 'Come Here, Sweetie', 2.15, 1250, 19);
  return {
    names: ['Hook Swing', 'Sweet Lift', 'Sharp End', 'Candy Crush'],
    st: { f: [11, 3, 21], dis: 0.3, hit: { box: [0.25, 0.9, 1.7, 1.4], dmg: 760, str: 3, adv: [3, -6], effect: 'pull' } },
    cr: { f: [10, 4, 24], inv: [[5, 11, 'air']], dis: 0.25, hit: { box: [0.05, 0.6, 1.15, 2.25], dmg: 800, str: 3, adv: [0, -12], launch: [-0.012, 0.19], jug: [1, 1, 1] } },
    fw: { f: [14, 3, 21], dis: 0.34, motion: [[6, 14, 0.35]], hit: { box: [0.3, 0.85, 1.75, 1.25], dmg: 830, str: 3, adv: [0, -8], sfx: 'hit_stab', chip: 50 } },
    air: { f: [10, 5, 15], dis: 0.25, hit: { box: [0.05, -0.1, 1.3, 1.0], dmg: 850, str: 3 } },
    sp: [sp, { ...grab('spF+', 'Come HERE, Sweetie!', 3.2, 1800, 15), id: 'r.cane.sp+', clip: 'r.cane.sp', cost: { frost: 2000 } }],
  };
}
function tree(): Set {
  const t = { fx: 'hit_prickle', sfx: 'hit_tree' } as const;
  const sp = move('spF', 'r.tree.sp', 'O Tannenbaum', {
    f: [20, 24, 26], motion: [[12, 42, 1.4]], armor: [6, 40, 2], reflect: [18, 44], part: 'armR', cancel: SP, whoosh: 'whoosh_huge', dis: 0.45, info: 'Spins with the whole tree. Armoured, swats projectiles',
    hits: [20, 30, 40].map((f, i): H => ({ at: [f, f + 3], box: [-1.2, 0.5, 1.75, 1.7], dmg: i === 2 ? 750 : 420, str: i === 2 ? 4 : 3, jug: [1, i === 2 ? 1 : 0, 3], ...(i === 2 ? { adv: [0, -11] as [number, number], launch: [0.1, 0.12] as [number, number] } : { stun: [24, 18] as [number, number], push: [0.1, 0.2] as [number, number], stop: 8 }), ...t })),
  });
  return {
    names: ['Timber!', 'Tree Topper', 'Tree-buchet', 'Falling Forest'],
    st: { f: [17, 4, 26], dis: 0.5, armor: [7, 18, 1], whoosh: 'whoosh_huge', hit: { box: [0.2, 0.6, 2.25, 1.6], dmg: 1230, str: 4, adv: [0, -10], launch: [0.08, 0.1], kd: 'soft', word: 'TIMBER!', ...t } },
    cr: { f: [14, 5, 28], dis: 0.45, inv: [[8, 15, 'air']], whoosh: 'whoosh_huge', hit: { box: [0.05, 0.6, 1.5, 2.7], dmg: 1150, str: 3, adv: [0, -14], launch: [0.026, 0.2], jug: [1, 1, 1], ...t } },
    fw: { f: [30, 4, 27], dis: 0.5, armor: [10, 30, 1], motion: [[14, 30, 0.6]], whoosh: 'whoosh_huge', hit: { box: [0.2, 0.0, 2.1, 2.2], dmg: 1550, str: 4, level: 'over', adv: [0, -6], launch: [0.035, 0.1], effect: 'groundbounce', kd: 'hard', guard: 900, word: 'CRUNCH!', ...t } },
    air: { f: [13, 6, 18], dis: 0.4, whoosh: 'whoosh_huge', hit: { box: [0.0, -0.3, 1.6, 1.1], dmg: 1150, str: 3, ...t } },
    sp: [sp, od(sp, 'spF+', 'O TANNENBAUM!', { armor: [1, 40, 4], motion: [[10, 42, 2.2]] }, (h, i) => ({ ...h, dmg: i === 2 ? 1050 : 520 }))],
  };
}
function glove(): Set {
  const g = { sfx: 'hit_boing' } as const;
  const sp = move('spF', 'r.glove.sp', 'Extendo-Knuckle', { f: [15, 4, 36], reload: RELOAD, part: 'armR', cancel: SP, dis: 1.4, hit: { box: [0.3, 0.92, 4.1, 1.32], dmg: 860, str: 4, adv: [0, -14], launch: [0.11, 0.09], jug: [1, 1, 3], word: 'BOING!', ...g }, info: 'Reaches across half the arena. Do not miss' });
  return {
    names: ['Spring Punch', 'Jack in the Box', 'From Above', 'Drop Punch'],
    st: { f: [13, 4, 31], dis: 0.8, hit: { box: [0.3, 0.92, 2.5, 1.32], dmg: 770, str: 3, adv: [-1, -10], push: [1.2, 0.8], ...g } },
    cr: { f: [11, 4, 25], dis: 0.6, inv: [[7, 12, 'air']], hit: { box: [0.05, 0.8, 1.05, 2.7], dmg: 800, str: 3, adv: [0, -13], launch: [0.02, 0.2], jug: [1, 1, 1], ...g } },
    fw: { f: [18, 3, 22], dis: 0.6, hit: { box: [0.7, 0.3, 1.9, 2.0], dmg: 940, str: 3, level: 'over', adv: [2, -6], pc: { effect: 'crumple' }, ...g } },
    air: { f: [10, 5, 16], dis: 0.6, hit: { box: [0.1, -0.4, 1.6, 0.7], dmg: 720, str: 3, ...g } },
    sp: [sp, od(sp, 'spF+', 'Extendo-Maximum', { inv: [[1, 14, 'proj']] }, (h) => ({ ...h, box: [0.3, 0.6, 6.4, 1.5], dmg: 1200, effect: 'wallbounce', launch: [0.14, 0.1] }))],
  };
}
function chicken(): Set {
  const q = { fx: 'hit_squeak', sfx: 'hit_squeak', rageMul: 7 } as const;
  const throwIt = (dmg: number, hits: number): ProjDef => ({ id: 'chicken', model: 'none', kind: 'boomerang', x: 0.8, y: 1.1, vx: 0.15, g: 0.0042, w: 0.2, h: 0.2, life: 90, hits, gap: 12, hp: 2, hit: { dmg, level: 'mid', str: 2, stun: [20, 15], push: [0.3, 0.4], jug: [1, 0, 3], ...q } });
  const sp = move('spF', 'r.chicken.sp', 'Boomerang of Shame', { f: [14, 1, 26], part: 'armR', cancel: SP, proj: [[14, throwIt(260, 3)]], cues: [{ f: 10, sfx: 'whoosh_heavy' }, { f: 12, sfx: 'hit_squeak' }], info: 'It comes back. The shame stays' });
  return {
    names: ['Insult', 'Poultry in Motion', 'Chicken Dance', 'Free-Range Drop'],
    st: { f: [8, 3, 14], hit: { box: [0.15, 0.95, 1.3, 1.45], dmg: 460, str: 3, adv: [6, 0], stop: 9, ...q } },
    cr: { f: [8, 4, 19], inv: [[4, 9, 'air']], hit: { box: [0.05, 0.75, 0.9, 2.1], dmg: 420, str: 3, adv: [0, -8], launch: [0.01, 0.186], jug: [1, 1, 1], ...q } },
    fw: { f: [17, 15, 16], motion: [[6, 30, 0.8]], hits: [17, 23, 29].map((f, i): H => ({ at: [f, f + 2], box: [0.1, 0.7, 1.2, 1.6], dmg: 160, str: 2, ...(i === 2 ? { adv: [8, 1] as [number, number] } : { stun: [18, 15] as [number, number], push: [0.1, 0.12] as [number, number], stop: 6 }), ...q })) },
    air: { f: [7, 8, 12], hit: { box: [0.0, 0.0, 1.0, 1.0], dmg: 330, str: 3, ...q } },
    sp: [sp, od(sp, 'spF+', 'Murder of One Chicken', { proj: [[10, throwIt(230, 5)], [18, { ...throwIt(230, 5), y: 0.6 }]] })],
  };
}

const SETS: Record<ArmId, () => Set> = { twig, bat, chainsaw, sword, pan, fish, cane, tree, glove, chicken };
export const RAGE3_NAMES: Record<ArmId, string> = {
  twig: 'I Came Unarmed', bat: 'Out of the Park', chainsaw: 'Silent Night', sword: 'On the Rocks', pan: 'Full English Breakfast',
  fish: 'Catch of the Day', cane: 'Sugar Crash', tree: 'Oh Christmas Tree', glove: 'Knock Knock', chicken: 'The Chicken',
};

export function rightMoves(id: ArmId): Partial<Record<Slot, Move>> {
  const s = SETS[id]();
  const out: Partial<Record<Slot, Move>> = {
    stH: move('stH', `r.${id}.st`, s.names[0], { part: 'armR', cancel: HEAVY, ...s.st }),
    crH: move('crH', `r.${id}.cr`, s.names[1], { part: 'armR', stance: 'crouch', cancel: LAUNCH, ...s.cr }),
    fwH: move('fwH', `r.${id}.fw`, s.names[2], { part: 'armR', cancel: { super: 'contact', rush: 'hit' }, ...s.fw }),
  };
  const a = s.air;
  const air = (h: H): H => ({ level: 'over', stun: [21, 15], air: [0.03, -0.17], effect: 'groundbounce', kd: 'soft', ...h });
  out.airH = move('airH', `r.${id}.air`, s.names[3], { part: 'armR', stance: 'air', cancel: { super: 'hit' }, ...a, hit: a.hit ? air(a.hit) : undefined, hits: a.hits?.map(air) });
  for (const m of [...s.sp, ...(s.extra ?? [])]) out[m.slot] = m;
  const reach = Math.min(1.9, Math.max(1.25, (out.stH!.reach ?? 1.3)));
  out.rage3 = finalize({
    id: `u.rage3.${id}`, clip: 'u.rage3', name: RAGE3_NAMES[id], slot: 'rage3', stance: 'stand', part: 'armR', total: 64, flash: 58, cost: { rage: 3000 },
    inv: [[1, 13, 'all']], motion: [[2, 9, 0.8]], cues: [{ f: 1, voice: 'super' }, { f: 5, sfx: 'whoosh_huge' }],
    hits: [{ from: 8, to: 12, box: [-0.1, 0.1, reach, 2.0], dmg: 600, level: 'mid', str: 4, adv: [0, -32], jug: [1, 1, 99], minScale: 0.5, cine: id, guard: 800, stop: 18, launch: [0.05, 0.1], kd: 'hard' }],
    info: 'Level 3',
  });
  return out;
}
