// Helpers that keep the move tables short. Frame data is written the way fighting game players read it:
// f: [startup, active, recovery], the first active frame is frame `startup`.
import type { Box, HitDef, Move, MoveSpec, Slot } from '../types.ts';
import { RELOAD } from '../consts.ts';
import type { SfxName } from '../../audio/names.ts';

export type H = Partial<HitDef> & { box: Box | Box[]; dmg: number; at?: [number, number] };
export type Spec = Partial<Omit<MoveSpec, 'id' | 'name' | 'slot' | 'hits' | 'hurt'>> & {
  f: [number, number, number];
  hit?: H; hits?: H[];
  /** how much shorter the vulnerable part of the limb is than the attack box (weapon sticks out) */
  dis?: number;
  hurt?: [number, number, Box][];
  whoosh?: SfxName | null;
  voice?: boolean;
};

export function move(slot: Slot, id: string, name: string, s: Spec): Move {
  const [st, ac, rec] = s.f;
  const total = st - 1 + ac + rec;
  const list = s.hits ?? (s.hit ? [s.hit] : []);
  const hits: HitDef[] = list.map((h) => {
    const { at, ...r } = h;
    return { level: 'mid', str: 2, ...r, from: at?.[0] ?? st, to: at?.[1] ?? st + ac - 1 };
  });
  const dis = s.dis ?? 0.14;
  const hurt: [number, number, Box][] = [...(s.hurt ?? [])];
  for (const h of hits) {
    const boxes = (typeof h.box[0] === 'number' ? [h.box] : h.box) as Box[];
    for (const b of boxes) if (b[2] - dis > 0.4) hurt.push([Math.max(1, h.from - 2), h.to + 7, [0.1, b[1] + 0.05, b[2] - dis, b[3] - 0.05]]);
  }
  const { f: _f, hit: _h, hits: _hs, dis: _d, hurt: _hu, whoosh, voice, ...rest } = s;
  const cues = [...(s.cues ?? [])];
  const str = Math.max(0, ...hits.map((h) => h.str));
  if (hits.length && whoosh !== null) cues.push({ f: Math.max(1, hits[0].from - 3), sfx: whoosh ?? (str >= 3 ? 'whoosh_heavy' : 'whoosh_light') });
  if (hits.length && voice !== false) cues.push({ f: Math.max(1, hits[0].from - 4), voice: str >= 3 ? 'effort_heavy' : 'effort_light' });
  return finalize({ stance: 'stand', ...rest, id, name, slot, total, hits, hurt, cues });
}

export function finalize(m: MoveSpec): Move {
  let first = 0, last = 0, reach = 0, top = 0;
  for (const h of m.hits) {
    first = first ? Math.min(first, h.from) : h.from; last = Math.max(last, h.to);
    const boxes = (typeof h.box[0] === 'number' ? [h.box] : h.box) as Box[];
    for (const b of boxes) { reach = Math.max(reach, b[2]); top = Math.max(top, b[3]); }
  }
  if (m.motion && first) for (const [a, b, d] of m.motion) if (a < first) reach += d * Math.min(1, (first - a) / (b - a + 1));
  if (m.grab) { first = m.grab.from; last = m.grab.to; reach = Math.max(reach, m.grab.range); }
  if (m.proj?.length) { const p = m.proj[0]; first = first || p[0]; last = Math.max(last, m.proj[m.proj.length - 1][0]); reach = Math.max(reach, p[1] === 'random' ? 3 : p[1].kind === 'beam' ? 8 : 4.5); }
  const reload = m.reload ?? (m.proj?.length && m.slot.startsWith('sp') ? RELOAD : undefined);
  return { ...m, ...(reload ? { reload } : {}), first, last, reach, top };
}

/** Overdrive version: same move with changes */
export function od(base: Move, slot: Slot, name: string, change: Partial<MoveSpec>, hit?: (h: HitDef, i: number) => HitDef): Move {
  const m: MoveSpec = { ...base, ...change, slot, name, id: `${base.id}+`, clip: change.clip ?? base.clip ?? base.id, cost: { ...base.cost, frost: 2000 }, hits: change.hits ?? (hit ? base.hits.map(hit) : base.hits) };
  m.cues = [...(change.cues ?? base.cues ?? []), { f: 1, sfx: 'ex', vfx: 'ex', y: 1 }];
  return finalize(m);
}
