// Small medals for big stupidity. Checked after every fight and at a few special moments; each one pays some coal.
import type { World } from '../sim/types.ts';
import { HATS_ALL, ARMS_ALL } from './catalog.ts';
import { tr, type T } from './lang.ts';
import { persist, save, type Save } from './save.ts';

/** what just happened. `me` is the side of the player */
export interface Moment { w?: World; me?: 0 | 1; foe?: string; boss?: boolean; won?: boolean; mode?: 'arena' | 'versus' | 'online' | 'tutorial'; event?: 'giveup' | 'loop' | 'bought' | 'code' | 'school' }
export interface Medal { id: string; name: T; text: T; icon: string; coal: number; secret?: boolean; test(m: Moment, s: Save): boolean }
const F = (m: Moment) => m.w!.f[m.me ?? 0], O = (m: Moment) => m.w!.f[(1 - (m.me ?? 0)) as 0 | 1], fight = (m: Moment) => !!m.w && m.mode !== 'tutorial', won = (m: Moment) => fight(m) && !!m.won;
const beat = (id: string) => (m: Moment) => won(m) && m.mode === 'arena' && m.foe === id;

export const MEDALS: Medal[] = [
  { id: 'intern', name: tr('Workplace Bullying', 'Mobbing am Arbeitsplatz'), text: tr('Finish the tutorial', 'Das Tutorial abschließen'), icon: 'book', coal: 10, test: (m) => m.mode === 'tutorial' },
  { id: 'first', name: tr('Cold-Blooded Assault', 'Körperverletzung (kalt)'), text: tr('Win a fight', 'Einen Kampf gewinnen'), icon: 'fist_right', coal: 10, test: won },
  { id: 'clean', name: tr('Not a Drop Lost', 'Keinen Tropfen verloren'), text: tr('Win without losing any mass', 'Gewinnen, ohne Masse zu verlieren'), icon: 'shield', coal: 40, test: (m) => won(m) && F(m).stats.taken < 1 },
  { id: 'combo10', name: tr('Ten in One Blow', 'Zehn auf einen Streich'), text: tr('Land a ten-hit combo', 'Eine Combo mit zehn Treffern'), icon: 'combo', coal: 20, test: (m) => fight(m) && F(m).stats.maxCombo >= 10 },
  { id: 'combo4k', name: tr('Four Grand, Cash', 'Viertausend, bar auf die Kralle'), text: tr('4000 damage in one combo', '4000 Schaden in einer Combo'), icon: 'power', coal: 30, test: (m) => fight(m) && F(m).stats.maxComboDmg >= 4000 },
  { id: 'show', name: tr('Show-Off', 'Angeber'), text: tr('Three perfect parries in one fight', 'Drei perfekte Paraden in einem Kampf'), icon: 'parry', coal: 30, test: (m) => fight(m) && F(m).stats.perfects >= 3 },
  { id: 'taunt', name: tr('Character Development', 'Charakterbildung'), text: tr('Taunt three times in a fight and still win', 'Dreimal in einem Kampf verspotten und trotzdem gewinnen'), icon: 'rage', coal: 30, test: (m) => won(m) && F(m).stats.taunts >= 3 },
  { id: 'twig', name: tr('Low Budget', 'Low Budget'), text: tr('Beat a boss with two bare twigs', 'Einen Boss mit zwei nackten Zweigen besiegen'), icon: 'twig', coal: 60, test: (m) => won(m) && m.mode === 'arena' && !!m.boss && m.w!.defs[m.me ?? 0].loadout.armL === 'twig' && m.w!.defs[m.me ?? 0].loadout.armR === 'twig' },
  { id: 'chicken', name: tr('Poultry Damage', 'Geflügelschaden'), text: tr('Win with the rubber chicken in your right hand', 'Mit dem Gummihuhn in der rechten Hand gewinnen'), icon: 'chicken', coal: 30, test: (m) => won(m) && m.w!.defs[m.me ?? 0].loadout.armR === 'chicken' },
  { id: 'thin', name: tr('Remaining Snow', 'Restschnee'), text: tr('Win with less than 8 % of your mass', 'Mit weniger als 8 % Masse gewinnen'), icon: 'mass', coal: 30, test: (m) => won(m) && F(m).hp < m.w!.defs[m.me ?? 0].maxHp * 0.08 },
  { id: 'snow', name: tr('Never Eat Yellow Snow', 'Gelber Schnee ist auch Schnee'), text: tr('Regain a whole snowman\'s worth of mass in one fight', 'In einem Kampf einen halben Schneemann vom Boden aufsammeln'), icon: 'pile', coal: 30, test: (m) => fight(m) && F(m).stats.snow > 5000 },
  { id: 'tech', name: tr('Personal Space', 'Individualabstand'), text: tr('Escape two throws in one fight', 'Zweimal in einem Kampf aus einem Wurf befreien'), icon: 'throw', coal: 20, test: (m) => fight(m) && F(m).stats.techs >= 2 },
  { id: 'quick', name: tr('Well, That Was Quick', 'Das ging schnell'), text: tr('Lose in under fifteen seconds', 'In unter fünfzehn Sekunden verlieren'), icon: 'speed', coal: 15, secret: true, test: (m) => fight(m) && !m.won && O(m).hp > 0 && m.w!.frame < 15 * 60 + 400 && F(m).hp <= 0 },
  { id: 'both', name: tr('Peace Was Never an Option', 'Frieden war nie eine Option'), text: tr('Knock each other out at the same time', 'Sich gegenseitig gleichzeitig umhauen'), icon: 'versus', coal: 30, secret: true, test: (m) => fight(m) && F(m).hp <= 0 && O(m).hp <= 0 },
  { id: 'steve', name: tr('Reported', 'Gemeldet'), text: tr('Beat Salty Steve', 'Salzigen Steve besiegen'), icon: 'star', coal: 25, test: beat('steve') },
  { id: 'guenther', name: tr('Last Orders', 'Sperrstunde'), text: tr('Beat Mulled-Wine Günther', 'Glühwein-Günther besiegen'), icon: 'star', coal: 35, test: beat('guenther') },
  { id: 'bunny', name: tr('Cancel Easter', 'Ostern fällt aus'), text: tr('Beat Harald', 'Harald besiegen'), icon: 'star', coal: 35, test: beat('bunny') },
  { id: 'santa', name: tr('Unionised', 'Betriebsrat gegründet'), text: tr('Beat Santa', 'Santa besiegen'), icon: 'star', coal: 50, test: beat('santa') },
  { id: 'sun', name: tr('The 1.5 Degree Target', 'Das 1,5-Grad-Ziel'), text: tr('Beat Sunny. The planet says thanks and forgets about it', 'Sunny besiegen. Der Planet bedankt sich und vergisst es wieder'), icon: 'star', coal: 80, test: beat('sun') },
  { id: 'ruprecht', name: tr('Customer Service', 'Kundenservice'), text: tr('Beat Knecht Ruprecht in his own basement', 'Knecht Ruprecht im eigenen Keller besiegen'), icon: 'star', coal: 120, test: beat('ruprecht') },
  { id: 'loop', name: tr('Another Winter', 'Noch ein Winter'), text: tr('Keep going after the end', 'Nach dem Ende weitermachen'), icon: 'arena', coal: 40, test: (m) => m.event === 'loop' },
  { id: 'quit', name: tr('Rage Quit', 'Rage Quit'), text: tr('Give up', 'Aufgeben'), icon: 'back', coal: 1, secret: true, test: (m) => m.event === 'giveup' },
  { id: 'code', name: tr('Migraine', 'Migräne'), text: tr('Enter a very old code in the menu', 'Im Menü einen sehr alten Code eingeben'), icon: 'crown', coal: 30, secret: true, test: (m) => m.event === 'code' },
  { id: 'school', name: tr('Top of the Class', 'Klassenbester'), text: tr('Learn all four combos of one weapon', 'Alle vier Combos einer Waffe lernen'), icon: 'book', coal: 30, test: (_, s) => s.learned.some((k) => [0, 1, 2, 3].every((i) => s.learned.includes(`${k.split(':')[0]}:${i}`))) },
  { id: 'hats', name: tr('Hat Stand', 'Hutständer'), text: tr('Own six hats. You have one head', 'Sechs Hüte besitzen. Du hast einen Kopf'), icon: 'tophat', coal: 40, test: (_, s) => HATS_ALL.filter((k) => s.owned.includes(k)).length >= 6 },
  { id: 'arms', name: tr('Arms Race', 'Wettrüsten'), text: tr('Own every weapon', 'Alle Waffen besitzen'), icon: 'shop', coal: 150, test: (_, s) => ARMS_ALL.every((k) => s.owned.includes(k)) },
  { id: 'spender', name: tr('Coal Phase-Out Postponed', 'Kohleausstieg verschoben'), text: tr('Spend 1500 coal', '1500 Kohle ausgeben'), icon: 'coal', coal: 50, test: (_, s) => s.spent >= 1500 },
  { id: 'online', name: tr('Social Contact', 'Soziale Kontakte'), text: tr('Fight somebody online', 'Online gegen jemanden kämpfen'), icon: 'online', coal: 30, test: (m) => m.mode === 'online' && !!m.w },
];
/** returns the medals that were just won; the coal is already in the purse */
export function checkMedals(m: Moment): Medal[] {
  const got = MEDALS.filter((x) => !save.achievements.includes(x.id) && x.test(m, save));
  for (const x of got) { save.achievements.push(x.id); save.coal += x.coal; }
  if (got.length) persist(); return got;
}
