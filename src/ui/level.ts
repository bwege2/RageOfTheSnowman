// Difficulty without words: a colour from green to red, and as many snowballs as it is going to hurt.
import { t, tr, type T } from '../game/lang.ts';
import { h } from './dom.ts';

const COLORS = ['#52e27d', '#b9e34b', '#ffd43a', '#ff8f2b', '#ff4a4a'];
export const DIFFICULTY: T[] = [tr('Powder (soft)', 'Pulverschnee (weich)'), tr('Packed snow', 'Pappschnee'), tr('Black ice', 'Blitzeis')];

/** n: 0 = easiest … of - 1 = hardest */
export const level = (n: number, of: number, name: T): HTMLElement =>
  h('b', { class: 'lvl', style: `--c:${COLORS[Math.round((n / (of - 1)) * (COLORS.length - 1))]}` }, t(name), h('i', { class: 'pips' }, ...Array.from({ length: of }, (_, i) => h('u', { class: i <= n ? 'on' : '' }))));
