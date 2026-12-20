// The end of a run: tombstone, wages, and the way back to the shop.
import { audio } from '../../audio/engine.ts';
import { t, tr } from '../../game/lang.ts';
import type { Opponent } from '../../game/opponents.ts';
import { perkOf } from '../../game/perks.ts';
import { condolence, type Reward, type Run } from '../../game/run.ts';
import { save } from '../../game/save.ts';
import { app, type Screen } from '../app.ts';
import { div, h, span } from '../dom.ts';
import { icon } from '../icon.ts';
import { obit } from '../texts.ts';
import { polaroid, rewardList } from './perk.ts';

function counter(to: number): HTMLElement {
  const e = h('b', { class: 'count' }, '0'); let v = 0; const step = Math.max(1, Math.round(to / 45));
  const id = setInterval(() => { v = Math.min(to, v + step); e.textContent = String(v); if (v % 3 === 0) audio.sfx('ui_coal', { gain: 0.35 }); if (v >= to) clearInterval(id); }, 30);
  return e;
}
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export function resultScreen(r: Run, got: number, lost: { foe: Opponent; gaveUp: boolean; photo?: HTMLCanvasElement | null } | null, o: { again: () => void; shop: () => void; menu: () => void }): Screen {
  app.setMode(null);
  const row = (a: string, b: string | number) => div('stat', span('', a), h('b', null, String(b)));
  const rec = r.at > 0 && r.at >= save.best;
  return {
    el: div(`scr result${lost ? ' lost' : ' won'}`,
      div('grave', h('h1', null, lost ? t(lost.gaveUp ? tr('YOU QUIT', 'AUFGEGEBEN') : tr('YOU HAVE MELTED', 'DU BIST GESCHMOLZEN')) : t(tr('RETIRED AT THE TOP', 'AUF DEM GIPFEL AUFGEHÖRT'))),
        h('p', { class: 'obit' }, lost ? (lost.gaveUp ? t(tr('He left the arena on his own feet. He has no feet.', 'Er verließ die Arena auf eigenen Beinen. Er hat keine Beine.')) : obit(t(lost.foe.name))) : t(tr('He saved the winter. Nobody thanked him.', 'Er hat den Winter gerettet. Keiner hat sich bedankt.')))),
      div('paper', polaroid(lost?.photo, true), div('panel stats', row(t(tr('Opponents flattened', 'Gegner plattgemacht')), r.kos), row(t(tr('Fights won', 'Gewonnene Kämpfe')), `${r.at}${rec ? ' ★' : ''}`), row(t(tr('Best combo', 'Beste Combo')), `${r.best.combo} ${t(tr('hits', 'Treffer'))} · ${r.best.dmg}`), row(t(tr('Working hours', 'Arbeitszeit')), clock(r.time)),
        lost && !lost.gaveUp ? row(t(tr('Condolence money', 'Trauergeld')), condolence(r)) : null, r.loop ? row(t(tr('Warming', 'Erwärmung')), `+${r.loop}°`) : null,
        div('perks', ...r.perks.map((p) => h('i', { class: 'ic', html: icon(perkOf(p).icon), title: t(perkOf(p).name) }))),
        div('total', h('i', { class: 'ic', html: icon('coal') }), counter(got), span('', t(tr('coal earned', 'Kohle verdient'))), h('small', null, `${t(tr('You now own', 'Du hast jetzt'))} ${save.coal}`)))),
      div('row', h('button', { class: 'btn big is-first', click: o.shop }, t(tr('To the shop', 'Zum Laden'))), h('button', { class: 'btn', click: o.again }, t(tr('Once more', 'Noch mal'))), h('button', { class: 'btn', click: o.menu }, t(tr('Menu', 'Menü'))))),
    back: o.menu,
  };
}
export function winScreen(list: Reward[], got: number, r: Run, o: { more: () => void; stop: () => void }): Screen {
  return {
    el: div('scr finish', h('h1', null, t(r.loop ? tr('AGAIN. SERIOUSLY?', 'SCHON WIEDER. IM ERNST?') : tr('THE WINTER IS SAVED', 'DER WINTER IST GERETTET'))),
      h('p', { class: 'obit' }, t(r.loop ? tr('It is getting warmer every time. Coincidence, says the sun.', 'Es wird jedes Mal wärmer. Zufall, sagt die Sonne.') : tr('Until March. Global warming lies on the floor and asks for its lawyer.', 'Bis März. Die Klimaerwärmung liegt am Boden und will ihren Anwalt sprechen.'))),
      rewardList(list, got), div('row', h('button', { class: 'btn big is-first', click: o.more }, `${t(tr('Continue', 'Weitermachen'))} (+${r.loop + 1}°)`), h('button', { class: 'btn', click: o.stop }, t(tr('Retire rich', 'Reich in Rente'))))),
    shown: () => audio.announce('you_win'),
  };
}
