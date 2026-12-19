// Preview of the UI skin. /dev/ui.html?v=logo | icons | hud | ...   (&bg=dark|bright)
import { logoSvg, markSvg } from '../ui/skin/logo.ts';

const q = new URLSearchParams(location.search);
const view = q.get('v') || 'logo';
document.body.style.cssText = 'margin:0;background:#20242e;color:#fff;font:14px sans-serif';

if (view === 'logo') {
  const cell = (bg: string, w: number, html: string) => `<div style="background:${bg};padding:16px;display:inline-block;vertical-align:top"><div style="width:${w}px">${html}</div></div>`;
  document.body.innerHTML =
    cell('#0b1430', 900, logoSvg()) + cell('#eefaff', 900, logoSvg()) +
    cell('#0b1430', 250, logoSvg()) + cell('#eefaff', 250, logoSvg()) + cell('#ffe100', 250, logoSvg()) + cell('linear-gradient(135deg,#ff5a1f,#2a2158)', 250, logoSvg({ sticker: false })) +
    [128, 64, 32, 16].map((s) => cell('#0b1430', s, markSvg()) + cell('#eefaff', s, markSvg()) + cell('#888', s, markSvg({ plate: true }))).join('');
}
(window as unknown as { __ready: boolean }).__ready = true;
