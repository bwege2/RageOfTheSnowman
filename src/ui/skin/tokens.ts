// Design tokens that game code needs. The same values live as CSS variables in skin.css (the preview page
// dev/ui.html checks that both stay in sync).

export const COLOR = {
  night: '#0b1430',
  violet: '#2a2158',
  ice: '#8fe3ff',
  iceDeep: '#2f8fe8',
  frost: '#eefaff',
  rage: '#ff5a1f',
  rageRed: '#ff2a3d',
  coal: '#15161c',
  carrot: '#ff8a1e',
  p1: '#19c8ff',
  p2: '#ff3d6e',
  gold: '#ffc93c',
  flyerYellow: '#ffe100',
  flyerRed: '#e3000f',
  good: '#4be07a',
  bad: '#ff2a3d',
} as const;

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export const RARITY: Record<Rarity, { color: string; label: string }> = {
  common: { color: '#c3d2e6', label: 'COMMON' },
  rare: { color: '#19c8ff', label: 'RARE' },
  epic: { color: '#b56bff', label: 'EPIC' },
  legendary: { color: '#ffc93c', label: 'LEGENDARY' },
};

/** Colours of the frame-data strip (training mode). CSS classes: is-startup, is-active, is-recovery, ... */
export const FRAME = {
  startup: '#4be07a',
  active: '#ff2a3d',
  recovery: '#2f8fe8',
  hitstun: '#ffc93c',
  blockstun: '#c3d2e6',
  armor: '#b56bff',
  invul: '#eefaff',
  idle: '#2a3152',
} as const;

/** Durations in milliseconds. */
export const DUR = {
  /** the damage trail of a health bar waits this long, then shrinks for hpTrail */
  hpTrailDelay: 450,
  hpTrail: 500,
  hpHit: 260,
  comboPop: 200,
  /** life of a call-out (COUNTER, PUNISH ...) from pop to gone */
  callout: 1100,
  announceIn: 450,
  announceOut: 300,
  /** shards cover the screen / uncover it again */
  wipeIn: 520,
  wipeOut: 520,
  toastIn: 380,
  toast: 4200,
  count: 1400,
  presentOpen: 800,
  menuPunch: 220,
  bubbleIn: 220,
} as const;

/** UI slant in degrees (bars, plates, menu entries). */
export const SLANT = 14;

/**
 * The skin measures everything in `--u` = 1 % of the height of the 16:9 UI container.
 * Call once per resize with the container element.
 */
export function setUnit(el: HTMLElement, heightPx = el.clientHeight): void {
  el.style.setProperty('--u', `${heightPx / 100}px`);
}
