// Placeholder until the net code exists.
import { t, tr } from '../../game/lang.ts';
import { app, type Screen } from '../app.ts';
import { div, h } from '../dom.ts';
import { menuScreen } from './menu.ts';

export async function onlineScreen(): Promise<Screen> {
  const s: Screen = { el: div('scr online', div('panel dialog', h('h2', null, 'ONLINE'), h('p', null, t(tr('The cable is still frozen.', 'Das Kabel ist noch eingefroren.'))), h('button', { class: 'btn is-first', click: () => void app.go(() => menuScreen()) }, t(tr('Back', 'Zurück'))))), back: () => void app.go(() => menuScreen()) };
  return s;
}
