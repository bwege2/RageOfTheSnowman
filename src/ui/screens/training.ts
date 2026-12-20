import { audio } from '../../audio/engine.ts';
import { t, tr, type T } from '../../game/lang.ts';
import { buildDef } from '../../sim/loadout.ts';
import { save } from '../../game/save.ts';
import { app, type Screen } from '../app.ts';
import { div, h } from '../dom.ts';
import { icon } from '../icon.ts';
import { trainingRoom } from '../training.ts';
import { startTutorial } from '../tutorial.ts';
import { moveScreen } from './moves.ts';

export function trainingMenu(): Screen {
  const e = (n: T, sub: T, ic: string, f: () => void, first = false) => h('button', { class: `entry${first ? ' is-first' : ''}`, click: () => { audio.sfx('ui_select'); f(); } }, h('i', { class: 'ic', html: icon(ic) }), h('span', null, t(n)), h('small', null, t(sub)));
  const s: Screen = { el: div('scr sub', div('menu', h('h2', null, 'TRAINING'), e(tr('School of hard snow', 'Schule der harten Flocken'), tr('Learn to fight in three minutes', 'Kämpfen lernen in drei Minuten'), 'book', () => startTutorial(), true), e(tr('The freezer', 'Die Tiefkühltruhe'), tr('Practise on an intern', 'Üben am Praktikanten'), 'training', () => void trainingRoom()), e(tr('Combo school', 'Combo-Schule'), tr('The game finds combos for your parts and shows off', 'Das Spiel findet Combos für deine Teile und gibt damit an'), 'combo', () => void trainingRoom(undefined, true)), e(tr('Move list', 'Angriffe'), tr('Everything your parts can do', 'Alles, was deine Teile können'), 'fist_right', () => app.push(moveScreen(buildDef('you', 'You', save.loadout)))), e(tr('Back', 'Zurück'), tr('Knows everything already', 'Weiß schon alles'), 'arrow', () => app.close(s)))), back: () => app.close(s) };
  return s;
}
