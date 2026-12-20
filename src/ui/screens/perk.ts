// After a victory: what it paid, and three presents to choose from.
import { audio } from '../../audio/engine.ts';
import { pickOne, t, tr } from '../../game/lang.ts';
import type { Perk } from '../../game/perks.ts';
import type { Reward, Run } from '../../game/run.ts';
import { app, type Screen } from '../app.ts';
import { div, h, span } from '../dom.ts';
import { icon } from '../icon.ts';
import { PHOTOS } from '../texts.ts';

const RARITY = [tr('COMMON', 'GEWÖHNLICH'), tr('RARE', 'SELTEN'), tr('ILLEGAL', 'ILLEGAL')];
export function rewardList(list: Reward[], total: number): HTMLElement {
  return div('rewards', ...list.map((x, i) => div('reward', h('span', { style: `--i:${i}` }, t(x.label)), h('b', { style: `--i:${i}` }, `${x.coal >= 0 ? '+' : ''}${x.coal}`))), div('reward sum', span('', t(tr('Coal', 'Kohle'))), h('b', null, h('i', { class: 'ic', html: icon('coal') }), String(total))));
}
/** the press photo of the knock-out, with a comment in felt-tip pen */
export const polaroid = (photo: HTMLCanvasElement | null | undefined, lost = false): HTMLElement | null => (photo ? div('polaroid', photo, span('', t(pickOne(PHOTOS[lost ? 1 : 0])))) : null);
export function perkScreen(list: Reward[], got: number, offer: Perk[], r: Run, take: (p: Perk) => void, photo?: HTMLCanvasElement | null): Screen {
  let done = false;
  const card = (p: Perk, i: number) => h('button', { class: `card-perk r${p.rarity}${i === 1 ? ' is-first' : ''}`, style: `--i:${i}`, click: () => { if (done) return; done = true; audio.sfx('ui_perk'); cards[i].classList.add('taken'); cards.forEach((c, k) => { if (k !== i) c.classList.add('gone'); }); setTimeout(() => { app.close(s); take(p); }, 620); } },
    span('rar', t(RARITY[p.rarity])), h('i', { class: 'ic', html: icon(p.icon) }), h('b', null, t(p.name)), h('p', null, t(p.text)), h('em', null, `»${t(p.joke)}«`), p.stack && r.perks.includes(p.id) ? span('have', `×${r.perks.filter((x) => x === p.id).length}`) : null);
  const cards = offer.map(card), next = r.nodes[r.at];
  const s: Screen = {
    el: div('scr perk', div('perk-head', h('h1', null, t(tr('PRESENTS!', 'BESCHERUNG!'))), h('p', null, t(tr('Take one. The others are for somebody who was good.', 'Nimm eins. Die anderen sind für jemanden, der brav war.')))), div('perk-row', ...cards), div('perk-foot', rewardList(list, got), polaroid(photo),
      div('perk-mass', span('', t(tr('Your mass', 'Deine Masse'))), div('massbar', h('i', { style: `transform:scaleX(${r.mass})` })), h('b', null, `${Math.round(r.mass * 100)} %`), next?.boss ? span('warn', t(tr('A boss is next.', 'Als Nächstes kommt ein Boss.'))) : null))),
    first: cards[1] ?? cards[0], shown: () => audio.sfx('gift_open'),
  };
  return s;
}
