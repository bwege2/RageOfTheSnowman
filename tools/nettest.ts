// Two rollback sessions over a bad line, in virtual time: same result on both sides and in a replay without any network?
//   node tools/nettest.ts
import { Cpu, STYLES } from '../src/game/ai.ts';
import { Rollback, hashWorld, type Packet } from '../src/net/rollback.ts';
import { ARMS, BACKS, BASES, buildDef, HEADS } from '../src/sim/loadout.ts';
import { step } from '../src/sim/step.ts';
import type { FighterDef, Loadout } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';

let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, pick = <X>(a: readonly X[]): X => a[Math.floor(rnd() * a.length)];
let bad = 0;
function run(name: string, lat: number, jit: number, drift: number, hiccup: number): void {
  const load = (): Loadout => ({ armL: pick(ARMS), armR: pick(ARMS), head: pick(HEADS), base: pick(BASES), back: pick(BACKS), hat: 'none' });
  const defs: [FighterDef, FighterDef] = [buildDef('a', 'a', load()), buildDef('b', 'b', load())];
  let now = 0; const wires: { at: number; to: 0 | 1; p: string }[] = [], S: Rollback[] = [], logs: number[][] = [[], []]; let desync = 0, sent = 0, bytes = 0;
  const W = [createWorld(defs, { time: 99, intro: 30 }, 7), createWorld(defs, { time: 99, intro: 30 }, 7)], cpu = [new Cpu(0, 0.8, STYLES.balanced, 3), new Cpu(1, 0.8, STYLES.balanced, 4)], events = [0, 0];
  for (const i of [0, 1] as const) { S[i] = new Rollback(i, 1, (p) => { const s = JSON.stringify(p); sent++; bytes += s.length; wires.push({ at: now + lat + rnd() * jit + (rnd() < hiccup ? 120 : 0), to: (1 - i) as 0 | 1, p: s }); }, () => now); S[i].onDesync = () => desync++; }
  const next = [0, 7]; let ended = 0;
  while (ended < 240 && now < 130000) {
    now += 1;
    for (let i = wires.length - 1; i >= 0; i--) if (wires[i].at <= now) { const x = wires.splice(i, 1)[0]; S[x.to].receive(JSON.parse(x.p) as Packet); }
    for (const i of [0, 1] as const) if (now >= next[i]) { next[i] += 1000 / 60 * (i ? 1 + drift : 1); S[i].tick(W[i], () => { const v = cpu[i].next(W[i]); logs[i].push(v); return v; }); events[i] += W[i].events.length; if (W[0].phase === 'over' && W[1].phase === 'over') ended++; }
  }
  // replay from the recorded buttons
  const n = Math.min(S[0].cur, S[1].cur) - 20, R = createWorld(defs, { time: 99, intro: 30 }, 7); let ev = 0;
  for (let f = 0; f < n; f++) { step(R, f < 2 ? 0 : logs[0][f - 2], f < 2 ? 0 : logs[1][f - 2]); ev += R.events.length; }
  const same = W[0].winner === W[1].winner && W[0].winner === R.winner && Math.abs(W[0].f[0].hp - R.f[0].hp) < 1e-9 && Math.abs(W[1].f[1].hp - R.f[1].hp) < 1e-9; if (!same || desync) bad++;
  console.log(`${same && !desync ? 'ok  ' : 'FAIL'} ${name.padEnd(22)} ticks ${S[0].cur}/${S[1].cur}  ahead ${S[0].ahead.toFixed(1)}/${S[1].ahead.toFixed(1)}  rollbacks ${S[0].rollbacks}/${S[1].rollbacks}  deepest ${S[0].maxBack}/${S[1].maxBack}  stalls ${S[0].stalls}/${S[1].stalls}  rtt ${S[0].rtt.toFixed(0)}  desync ${desync}  events ${events[0]}/${events[1]} (replay ${ev})  ${(bytes / sent).toFixed(0)} B/packet  winner ${W[0].winner}`);
  void hashWorld;
}
run('same room', 2, 2, 0, 0); run('same country', 18, 8, 0, 0.002); run('europe', 35, 15, 0.002, 0.004); run('across the ocean', 70, 25, -0.003, 0.004); run('satellite in a storm', 110, 60, 0.004, 0.02);
for (let i = 0; i < 12; i++) run(`random ${i}`, rnd() * 70, rnd() * 40, (rnd() - 0.5) * 0.01, 0.006);
if (bad) { console.log(`${bad} problems`); process.exit(1); } console.log('both sides always agree');
