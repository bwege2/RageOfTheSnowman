// Medals: toast when one is won, and a wall to look at them.
import { checkMedals, MEDALS, type Moment } from '../game/achievements.ts';
import { t, tr } from '../game/lang.ts';
import { save } from '../game/save.ts';
import { app, type Screen } from './app.ts';
import { div, h, span } from './dom.ts';
import { icon } from './icon.ts';

export function award(m: Moment): void { const got = checkMedals(m); if (got.length) document.querySelectorAll('.purse b').forEach((b) => { b.textContent = String(save.coal); }); got.forEach((x, i) => setTimeout(() => app.toast(x.icon, t(x.name), `${t(x.text)} · +${x.coal} ${t(tr('coal', 'Kohle'))}`), i * 900)); }

app.onSecret = () => award({ event: 'code' });

export function medalScreen(): Screen {
  const n = save.achievements.length;
  const s: Screen = {
    el: div('scr medals', div('panel big', h('h2', null, t(tr('TROPHIES', 'TROPHÄEN')), ' ', h('small', null, `${n}/${MEDALS.length}`)), div('medal-grid', ...MEDALS.map((x) => {
      const got = save.achievements.includes(x.id), hide = !got && x.secret;
      return div(`medal${got ? ' got' : ''}${hide ? ' secret' : ''}`, h('i', { class: 'ic', html: icon(got ? x.icon : 'lock') }), div('medal-t', h('b', null, hide ? '???' : t(x.name)), h('small', null, hide ? t(tr('You will find out. Painfully.', 'Findest du noch raus. Schmerzhaft.')) : t(x.text))), span('medal-c', `+${x.coal}`));
    })))),
    back: () => app.close(s), nav: (k) => { const g = s.el.querySelector('.medal-grid')!; if (k === 'up' || k === 'down') { g.scrollBy({ top: (k === 'down' ? 1 : -1) * g.clientHeight * 0.4, behavior: 'smooth' }); return true; } if (k === 'ok') { app.close(s); return true; } return false; },
  };
  return s;
}
