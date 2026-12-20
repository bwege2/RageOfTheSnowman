// Direct jumps to a screen: /?go=menu|shop|arena|tutorial|training|versus|cpu|perk|result|options|controls|moves|title&lang=de&coal=500
import { app } from '../ui/app.ts';
import { Arena } from '../ui/arena.ts';
import { save } from '../game/save.ts';
import { newRun, offers } from '../game/run.ts';
import { FOES } from '../game/opponents.ts';
import { buildDef } from '../sim/loadout.ts';
import { menuScreen, titleScreen } from '../ui/screens/menu.ts';
import { controlsScreen, optionsScreen } from '../ui/screens/options.ts';
import { moveScreen } from '../ui/screens/moves.ts';
import { perkScreen } from '../ui/screens/perk.ts';
import { resultScreen } from '../ui/screens/result.ts';
import { shopScreen } from '../ui/screens/shop.ts';
import { duel, versusSetup } from '../ui/screens/versus.ts';
import { trainingRoom } from '../ui/training.ts';
import { startTutorial } from '../ui/tutorial.ts';
import { creditsScreen } from '../ui/screens/credits.ts';
import { MEDALS } from '../game/achievements.ts';
import { medalScreen } from '../ui/medals.ts';
import { onlineScreen } from '../ui/screens/online.ts';
import { wait } from '../ui/dom.ts';
import { auto } from '../ui/players.ts';
import { FightMode } from '../ui/fightMode.ts';

export async function jump(go: string, q: URLSearchParams): Promise<void> {
  Object.assign(globalThis, { auto });
  if (q.has('lang')) save.settings.lang = q.get('lang') as 'en' | 'de'; if (q.has('coal')) save.coal = Number(q.get('coal')); if (q.has('free')) save.firstFree = true; if (q.has('beaten')) save.beaten = q.get('beaten')!.split(',');
  for (const kv of (q.get('wear') ?? '').split(',').filter(Boolean)) { const [k, v] = kv.split(':'); (save.loadout as unknown as Record<string, string>)[k] = v; }
  // soak test: ?go=arena&auto=0.9&speed=6 plays and clicks through everything by itself
  if (q.has('auto')) {
    auto.level = Number(q.get('auto')); auto.speed = Number(q.get('speed') ?? 1); let n = 0; const log: string[] = []; (globalThis as unknown as { __log: string[] }).__log = log;
    setInterval(() => { if (app.busy) return; const m = app.mode; if (m instanceof FightMode) { if (m.run.speed !== auto.speed) m.run.speed = auto.speed; if (app.top === m.screen && m.w.phase === 'fight') return; } if (++n % 3 === 0) { log.push(`${app.top?.el.className} ${document.querySelector('.is-focus')?.textContent?.slice(0, 40) ?? ''}`); app.nav('ok'); } }, 250);
  }
  const sub = async (f: () => void) => { await app.go(() => menuScreen()); await wait(100); f(); };
  switch (go) {
    case 'title': await app.go(() => titleScreen()); break; case 'menu': await app.go(() => menuScreen()); break; case 'shop': await app.go(() => shopScreen()); break;
    case 'arena': { const a = new Arena(); if (q.has('at')) a.run.at = Number(q.get('at')); if (q.has('foe')) a.run.nodes[a.run.at].foe = q.get('foe')!; if (q.has('perks')) a.run.perks = q.get('perks')!.split(','); await a.next(); break; }
    case 'tutorial': startTutorial(); await wait(3000); break; case 'training': await trainingRoom(); break; case 'school': await trainingRoom(undefined, true); break; case 'versus': await app.go(() => versusSetup(false)); break; case 'cpu': await app.go(() => versusSetup(true)); break;
    case 'duel': await duel({ picks: [{ who: q.get('a') ?? 'chad', load: save.loadout }, { who: q.get('b') ?? 'karen', load: save.loadout }], cpu: 0.5, stage: Number(q.get('stage') ?? 0), best: 2, wins: [0, 0] }); break;
    case 'perk': await sub(() => { const r = newRun(save); r.at = 2; app.open(perkScreen([{ label: { en: 'Prize money', de: 'Preisgeld' }, coal: 26 }, { label: { en: 'Perfect parries, show-off', de: 'Perfekte Paraden, Angeber' }, coal: 18 }], 44, offers(r), r, () => {})); }); break;
    case 'result': { const r = newRun(save); r.at = 5; r.kos = 5; r.perks = ['antifreeze', 'extra_scoop', 'yellow_snow']; r.time = 422; r.best = { combo: 9, dmg: 4210 }; await app.go(() => resultScreen(r, 231, { foe: FOES.karen, gaveUp: false }, { again() {}, shop() {}, menu() {} })); break; }
    case 'online': await app.go(() => onlineScreen()); break;
    case 'options': await sub(() => app.push(optionsScreen())); break; case 'controls': await sub(() => app.push(controlsScreen())); break; case 'credits': await sub(() => app.push(creditsScreen())); break;
    case 'medals': save.achievements = MEDALS.filter((_, i) => i % 3 === 0).map((m) => m.id); await sub(() => app.push(medalScreen())); break;
    case 'moves': await sub(() => app.push(moveScreen(buildDef('you', 'You', save.loadout), { tab: Number(q.get('tab') ?? 1) }))); break;
  }
  await wait(Number(q.get('wait') ?? 500));
}
