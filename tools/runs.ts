// Whole arena runs played by the computer: how far does a player of a certain level get, what does it pay, who ends the run?
//   node tools/runs.ts [level=0.45]
import { newRun, aiLevel, foePower, currentDef, playerDef, rewards, advance, offers, takePerk, addLoop, startRage } from '../src/game/run.ts';
import { defaults } from '../src/game/save.ts'; import { Cpu, STYLES } from '../src/game/ai.ts'; import { currentFoe } from '../src/game/run.ts'; import { step } from '../src/sim/step.ts'; import { createWorld } from '../src/sim/world.ts';
for (const lv of (process.argv.find((a) => a.startsWith('level='))?.slice(6) ?? '0.2,0.45,0.7,0.95').split(',').map(Number)) {
  const reach: number[] = [], coal: number[] = []; let mins = 0; const by: Record<string, number> = {};
  for (let i = 0; i < 30; i++) {
    const s = defaults(); s.runs = 5; s.settings.difficulty = 1; s.loadout.armR = 'bat'; const r = newRun(s);
    for (;;) {
      const a = playerDef(s, r), b = currentDef(r), w = createWorld([a, b], { time: 99 }, i * 91 + r.at, [{ hp: a.maxHp * r.mass, rage: startRage(r) }, {}]);
      const A = new Cpu(0, lv, STYLES.balanced, i), B = new Cpu(1, aiLevel(r), currentFoe(r).style, i + 9);
      while (w.phase !== 'over') step(w, A.next(w), B.next(w));
      if (w.winner !== 0) { by[r.nodes[r.at].foe] = (by[r.nodes[r.at].foe] ?? 0) + 1; mins += w.frame / 3600; break; }
      advance(r, w, rewards(r, w).reduce((x, y) => x + y.coal, 0)); const o = offers(r); takePerk(r, o[0], s);
      if (r.at >= r.nodes.length) { by.WON = (by.WON ?? 0) + 1; break; }
    }
    reach.push(r.at); coal.push(r.coal); mins += r.time / 60;
  }
  const avg = (a: number[]) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  console.log(`player level ${lv}: fights won ${avg(reach)} (max ${Math.max(...reach)}), coal ${avg(coal)}, ${(mins / 30).toFixed(1)} min, ended by ${JSON.stringify(by)}`);
}
