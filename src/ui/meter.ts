// Frame meter for the training mode: one cell per tick for both fighters, like the one in modern fighting games.
import type { Fighter, World } from '../sim/types.ts';
import { div, h } from './dom.ts';

export type CellKind = 'idle' | 'startup' | 'active' | 'recovery' | 'hitstun' | 'blockstun' | 'invul' | 'armor' | 'air' | 'parry';
const FREE = new Set(['idle', 'walkF', 'walkB', 'crouch', 'guard', 'air', 'prejump']);
function kind(f: Fighter, w: World): CellKind {
  const mv = f.state === 'attack' ? w.defs[f.id].moves[f.slot!] : null;
  if (mv) {
    const inv = mv.inv?.some(([a, b, k]) => k === 'all' && f.mt >= a && f.mt <= b); if (inv) return 'invul';
    if (mv.armor && f.mt >= mv.armor[0] && f.mt <= mv.armor[1] && f.armor > 0) return 'armor';
    if (mv.hits.some((x) => f.mt >= x.from && f.mt <= x.to) || (mv.grab && f.mt >= mv.grab.from && f.mt <= mv.grab.to)) return 'active';
    return f.mt < mv.first ? 'startup' : 'recovery';
  }
  switch (f.state) {
    case 'hit': case 'airhit': case 'down': case 'getup': case 'crumple': case 'wallsplat': case 'dizzy': case 'thrown': return 'hitstun';
    case 'block': return 'blockstun'; case 'parry': case 'parryhit': return 'parry'; case 'land': case 'parryend': case 'special': case 'dashB': case 'dashF': case 'throwing': return 'recovery';
    case 'air': return 'air'; default: return 'idle';
  }
}
const N = 78;
export class FrameMeter {
  readonly el: HTMLElement; private cells: HTMLElement[][]; private rows: CellKind[][] = [[], []]; private idle = 0; private info = [div('fm-i'), div('fm-i')];
  private startFrame = -1; private free = [-1, -1]; private last: string[] = ['', ''];
  constructor() {
    this.cells = [0, 1].map(() => Array.from({ length: N }, () => h('i')));
    this.el = div('meter', div('fm-r', ...this.cells[0]), div('fm-r', ...this.cells[1]), div('fm-t', this.info[0], this.info[1]));
  }
  tick(w: World): void {
    if (w.freeze > 0) return; const k = w.f.map((f) => kind(f, w)) as CellKind[];
    // hit-stop does not count
    if (w.f[0].hitstop > 0 && w.f[1].hitstop > 0) return;
    const busy = k.map((x) => x !== 'idle' && x !== 'air');
    if (busy[0] || busy[1]) {
      if (this.idle > 24 || !this.rows[0].length) { this.rows = [[], []]; this.startFrame = w.frame; this.free = [-1, -1]; this.info.forEach((e) => { e.textContent = ''; }); }
      this.idle = 0;
    } else this.idle++;
    if (this.idle > 24) return;
    for (const i of [0, 1] as const) {
      this.rows[i].push(k[i]); if (this.rows[i].length > N) this.rows[i] = this.rows[i].slice(-N);
      if (!busy[i] && this.free[i] < 0 && this.rows[i].some((x) => x !== 'idle')) this.free[i] = w.frame; if (busy[i]) this.free[i] = -1;
      const f = w.f[i], mv = f.state === 'attack' ? w.defs[i].moves[f.slot!] : null;
      if (mv && mv.id !== this.last[i]) { this.last[i] = mv.id; const a = mv.hits.length ? `${mv.first}/${mv.last - mv.first + 1}/${mv.total - mv.last}` : `${mv.total}`; this.info[i].textContent = `${mv.name}  ${a}`; } else if (!mv) this.last[i] = '';
    }
    if (this.free[0] >= 0 && this.free[1] >= 0 && this.idle === 1) { const adv = this.free[1] - this.free[0]; this.info[0].textContent += `   ${adv > 0 ? '+' : ''}${adv}`; this.info[0].className = `fm-i ${adv > 0 ? 'good' : adv < 0 ? 'bad' : ''}`; }
    this.draw();
  }
  private draw(): void { for (const i of [0, 1]) for (let c = 0; c < N; c++) { const x = this.rows[i][c] ?? 'idle', e = this.cells[i][c]; if (e.dataset.k !== x) { e.dataset.k = x; e.className = `is-${x}`; } } void FREE; }
}
