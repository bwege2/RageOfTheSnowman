// Preview of the skin's own pictures. /dev/ui.html?v=logo | icons
import { logoSvg, markSvg } from '../ui/skin/logo.ts';
import { icon, ICON_NAMES } from '../ui/skin/icons.ts';

const q = new URLSearchParams(location.search);
const view = q.get('v') || 'icons';
document.body.style.cssText = 'margin:0;background:#20242e;color:#fff;font:11px sans-serif';
if (view === 'logo') {
  const cell = (bg: string, w: number, html: string) => `<div style="background:${bg};padding:16px;display:inline-block;vertical-align:top"><div style="width:${w}px">${html}</div></div>`;
  document.body.innerHTML = cell('#0b1430', 900, logoSvg()) + cell('#eefaff', 250, logoSvg()) + [64, 32, 16].map((s) => cell('#0b1430', s, markSvg())).join('');
} else {
  const from = Number(q.get('from') || 0), to = Number(q.get('to') || 999);
  const names = ICON_NAMES.slice(from, to);
  const big = (bg: string, fg: string) => `<div style="background:${bg};color:${fg};padding:6px;display:flex;flex-wrap:wrap;gap:4px">` +
    names.map((n) => `<div style="width:76px;text-align:center"><div style="width:72px;height:72px;margin:auto">${icon(n)}</div>${n}</div>`).join('') + '</div>';
  const small = (bg: string) => `<div style="background:${bg};padding:6px;display:flex;flex-wrap:wrap;gap:6px">` +
    names.map((n) => `<div style="width:28px;height:28px">${icon(n)}</div>`).join('') + '</div>';
  document.body.innerHTML = big('#0d1330', '#fff') + big('#ffffff', '#000') + small('#0d1330') + small('#ffe100') + small('#ffffff');
}
(window as unknown as { __ready: boolean }).__ready = true;
