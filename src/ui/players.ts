// Who controls a fighter: devices of player one and two.
import type { Source } from '../game/fight.ts';
import { input, type Device } from '../game/input.ts';
import { save } from '../game/save.ts';

/** single player: first keyboard set and every gamepad; two players: one set and one pad each */
export function devices(player: 0 | 1, two: boolean): Device[] {
  const s = save.settings, pads = input.pads(), keys: Device = { kind: 'keys', map: player ? s.keys2 : s.keys1 };
  if (!two) return [keys, ...pads.map((p): Device => ({ kind: 'pad', index: p.index, map: s.pad }))];
  // with a single pad player two gets it: player one sits at the keyboard
  const p = pads.length >= 2 ? pads[player] : player === 1 ? pads[0] : undefined;
  return p ? [keys, { kind: 'pad', index: p.index, map: s.pad }] : [keys];
}
export class Human implements Source {
  private dev: Device[] = []; private n = 0; private player: 0 | 1; private two: boolean;
  constructor(player: 0 | 1 = 0, two = false) { this.player = player; this.two = two; }
  next(): number { if (this.n++ % 60 === 0) this.dev = devices(this.player, this.two); return input.read(this.dev); }
}
export const dummy: Source = { next: () => 0 };
