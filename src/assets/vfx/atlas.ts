// Shape atlas for all sprite effects. Every cell is a hand-designed hard-edged shape, drawn with canvas paths at
// start-up and stored as distance fields so that the shader can draw crisp edges, outlines and paint-like erosion:
//   R = signed distance to the edge (0.5 = edge, +-1/16 of the cell), G = depth inside the shape (in half cells),
//   B = signed distance of the second-tone ("shade") mask.
import * as THREE from 'three';
import { rng } from '../mat.ts';

type G = CanvasRenderingContext2D;
type Rnd = () => number;
const TAU = Math.PI * 2;

function poly(g: G, p: number[]) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }
function smooth(g: G, p: number[]) {
  const n = p.length / 2;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const x0 = p[i * 2], y0 = p[i * 2 + 1], x1 = p[((i + 1) % n) * 2], y1 = p[((i + 1) % n) * 2 + 1];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (i === 0) g.moveTo((p[(n - 1) * 2] + x0) / 2, (p[(n - 1) * 2 + 1] + y0) / 2);
    g.quadraticCurveTo(x0, y0, mx, my);
  }
  g.closePath(); g.fill();
}
function circle(g: G, x: number, y: number, r: number) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function ngon(g: G, n: number, r: number, rot = 0, x = 0, y = 0) { const p: number[] = []; for (let i = 0; i < n; i++) p.push(x + Math.cos(rot + i / n * TAU) * r, y + Math.sin(rot + i / n * TAU) * r); poly(g, p); }
function ngonStroke(g: G, n: number, r: number, w: number, rot = 0, x = 0, y = 0) {
  g.beginPath();
  for (let i = 0; i <= n; i++) g.lineTo(x + Math.cos(rot + i / n * TAU) * r, y + Math.sin(rot + i / n * TAU) * r);
  g.closePath(); g.lineWidth = w; g.lineJoin = 'miter'; g.stroke();
}
function spikes(g: G, r: Rnd, n: number, inner: number, lo: number, hi: number, jit = 0.3, sy = 1) {
  const p: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i + (r() - 0.5) * jit) / n * TAU, b = (i + 0.5) / n * TAU;
    const ro = i % 3 === 0 ? hi : lo + r() * (hi - lo), ri = inner * (0.85 + r() * 0.3);
    p.push(Math.cos(a) * ro, Math.sin(a) * ro * sy, Math.cos(b) * ri, Math.sin(b) * ri * sy);
  }
  poly(g, p);
}
/** tapered paint finger with a round bulb at its end */
function finger(g: G, x: number, y: number, a: number, len: number, w0: number, w1: number) {
  const c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c, bx = x + c * len, by = y + s * len, mx = x + c * len * 0.45, my = y + s * len * 0.45;
  g.beginPath(); g.moveTo(x + nx * w0, y + ny * w0);
  g.quadraticCurveTo(mx + nx * w1 * 0.4, my + ny * w1 * 0.4, bx + nx * w1 * 0.7, by + ny * w1 * 0.7);
  g.lineTo(bx - nx * w1 * 0.7, by - ny * w1 * 0.7);
  g.quadraticCurveTo(mx - nx * w1 * 0.4, my - ny * w1 * 0.4, x - nx * w0, y - ny * w0);
  g.closePath(); g.fill(); circle(g, bx, by, w1 * 1.25);
}
function lump(g: G, r: Rnd, x: number, y: number, rad: number, n = 9, wob = 0.3, sx = 1) {
  const p: number[] = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, q = rad * (1 - wob / 2 + r() * wob); p.push(x + Math.cos(a) * q * sx, y + Math.sin(a) * q); }
  smooth(g, p);
}
function splat(g: G, r: Rnd, r0: number, arms: number, reach: number, drops: number) {
  lump(g, r, 0, 0, r0, 10, 0.35);
  for (let i = 0; i < arms; i++) {
    const a = (i + r() * 0.8) / arms * TAU, len = reach * (0.5 + r() * 0.5), w0 = r0 * (0.3 + r() * 0.22), w1 = w0 * (0.42 + r() * 0.3);
    finger(g, Math.cos(a) * r0 * 0.5, Math.sin(a) * r0 * 0.5, a, len - r0 * 0.5, w0, w1);
  }
  for (let i = 0; i < drops; i++) { const a = r() * TAU, d = reach * (0.75 + r() * 0.25); circle(g, Math.cos(a) * d, Math.sin(a) * d, 0.025 + r() * 0.035); }
}
function cloud(g: G, lobes: number[], dx = 0, dy = 0) { g.beginPath(); for (let i = 0; i < lobes.length; i += 3) { g.moveTo(lobes[i] + dx + lobes[i + 2], lobes[i + 1] + dy); g.arc(lobes[i] + dx, lobes[i + 1] + dy, lobes[i + 2], 0, TAU); } g.fill(); }
function cloudShade(g: G, lobes: number[]) { cloud(g, lobes); g.globalCompositeOperation = 'destination-out'; cloud(g, lobes, -0.1, 0.16); g.globalCompositeOperation = 'source-over'; }
function lens(g: G, x0: number, x1: number, up: number, down: number, peak = 0.5) {
  const mx = x0 + (x1 - x0) * peak;
  g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(mx, up * 2, x1, 0); g.quadraticCurveTo(mx, -down * 2, x0, 0); g.closePath(); g.fill();
}
function text(g: G, s: string, px: number, x = 0, y = 0, font = '900 %px "Anton", "Arial Black", "Impact", "DejaVu Sans", sans-serif') {
  g.save(); g.translate(x, y); g.scale(0.01, -0.01); g.font = font.replace('%', String(px)); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(s, 0, 0); g.restore();
}
function line(g: G, p: number[], w: number, join: CanvasLineJoin = 'miter', cap: CanvasLineCap = 'butt') {
  g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.lineWidth = w; g.lineJoin = join; g.lineCap = cap; g.miterLimit = 8; g.stroke();
}
const PUFF_A = [0, 0, 0.5, -0.5, 0.05, 0.3, 0.42, -0.2, 0.34, 0.15, 0.4, 0.4, -0.32, 0.38, 0.33, -0.1, -0.42, 0.36, 0.25, -0.38, 0.3];
const PUFF_B = [-0.15, -0.05, 0.46, 0.3, 0.1, 0.42, 0.05, 0.42, 0.3, -0.48, 0.25, 0.26, 0.5, -0.32, 0.26, -0.25, -0.45, 0.28];
const PUFF_1 = [0, -0.1, 0.5, -0.42, 0.1, 0.34, 0.4, 0.15, 0.36, 0.05, 0.42, 0.36];
const PUFF_2 = [-0.2, 0, 0.5, 0.3, -0.12, 0.46, 0.2, 0.42, 0.3];
const PUFF_3 = [-0.45, -0.1, 0.3, -0.05, 0.02, 0.42, 0.4, -0.08, 0.34, 0.66, -0.2, 0.18];

interface Shape { name: string; big?: boolean; draw(g: G, r: Rnd): void; shade?(g: G, r: Rnd): void }

const SHAPES: Shape[] = [
  // ---- big cells (256 px)
  { name: 'burst', big: true, draw: (g, r) => spikes(g, r, 15, 0.27, 0.48, 0.86, 0.5) },
  { name: 'pow', big: true, draw: (g, r) => spikes(g, r, 9, 0.47, 0.7, 0.86, 0.35) },
  { name: 'splatA', big: true, draw: (g, r) => splat(g, r, 0.36, 9, 0.8, 7) },
  { name: 'splatB', big: true, draw: (g, r) => { splat(g, r, 0.3, 6, 0.8, 8); lump(g, r, 0.2, -0.15, 0.24); } },
  { name: 'comet', big: true, draw: (g, r) => {
    lump(g, r, -0.45, 0, 0.33, 9, 0.3);
    for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 1.0 + (r() - 0.5) * 0.12, len = (0.6 + r() * 0.65) / Math.max(Math.cos(a), 0.6); finger(g, -0.45, 0, a, Math.min(len, 1.2), 0.13 + r() * 0.09, 0.045 + r() * 0.04); }
    for (let i = 0; i < 3; i++) finger(g, -0.45, 0, Math.PI + (i - 1) * 0.9 + (r() - 0.5) * 0.3, 0.36 + r() * 0.05, 0.09, 0.03);
    for (let i = 0; i < 7; i++) circle(g, 0.2 + r() * 0.62, (r() - 0.5) * 1.1 * (0.3 + r() * 0.7), 0.02 + r() * 0.03);
  } },
  { name: 'spray', big: true, draw: (g, r) => {
    for (let i = 0; i < 8; i++) { const a = (i / 7 - 0.5) * 0.86 + (r() - 0.5) * 0.06, len = (0.75 + r() * 0.85) / Math.cos(a); finger(g, -0.82, 0, a, Math.min(len, 1.6), 0.07 + r() * 0.03, 0.035 + r() * 0.03); }
    lump(g, r, -0.72, 0, 0.13, 7, 0.2);
    for (let i = 0; i < 9; i++) { const a = (r() - 0.5) * 0.9, d = 0.9 + r() * 0.72; circle(g, -0.82 + Math.cos(a) * d, Math.sin(a) * d, 0.018 + r() * 0.025); }
  } },
  { name: 'ring', big: true, draw: (g) => { g.beginPath(); g.arc(0, 0, 0.86, 0, TAU); g.arc(0, 0, 0.7, 0, TAU, true); g.fill('evenodd'); } },
  { name: 'honey', big: true, draw: (g) => {
    ngonStroke(g, 6, 0.27, 0.075, Math.PI / 6);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ngonStroke(g, 6, 0.27, 0.075, Math.PI / 6, Math.cos(a) * 0.535, Math.sin(a) * 0.535); }
  } },
  { name: 'hexring', big: true, draw: (g) => { ngonStroke(g, 6, 0.74, 0.17, Math.PI / 6); ngonStroke(g, 6, 0.4, 0.05, Math.PI / 6); },
    shade: (g) => { g.save(); g.beginPath(); g.rect(-1, -1, 2, 1); g.clip(); ngonStroke(g, 6, 0.74, 0.17, Math.PI / 6); g.restore(); } },
  { name: 'slash', big: true, draw: (g) => lens(g, -0.86, 0.86, 0.13, 0.015, 0.6) },
  { name: 'puffA', big: true, draw: (g) => cloud(g, PUFF_A), shade: (g) => cloudShade(g, PUFF_A) },
  { name: 'puffB', big: true, draw: (g) => cloud(g, PUFF_B), shade: (g) => cloudShade(g, PUFF_B) },
  { name: 'glint', big: true, draw: (g) => poly(g, [0.86, 0, 0.14, 0.2, 0, 0.6, -0.14, 0.2, -0.86, 0, -0.14, -0.2, 0, -0.6, 0.14, -0.2]) },
  { name: 'stamp', big: true, draw: (g, r) => {
    g.lineWidth = 0.075; g.lineJoin = 'round'; g.strokeRect(-0.8, -0.36, 1.6, 0.72); text(g, 'DENIED', 34, 0, -0.02);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) circle(g, (r() - 0.5) * 1.7, (r() - 0.5) * 0.8, 0.012 + r() * 0.02);
    g.globalCompositeOperation = 'source-over';
  } },
  { name: 'chart', big: true, draw: (g) => {
    line(g, [-0.82, -0.6, -0.45, -0.1, -0.18, -0.42, 0.22, 0.2, 0.36, 0.0, 0.56, 0.4], 0.13);
    poly(g, [0.84, 0.84, 0.3, 0.6, 0.72, 0.22]);
  } },
  { name: 'cracks', big: true, draw: (g, r) => {
    for (let i = 0; i < 8; i++) {
      let a = (i + r() * 0.6) / 8 * TAU, x = 0, y = 0; const len = 0.5 + r() * 0.36, p = [0, 0];
      for (let k = 1; k <= 4; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * len / 4; y += Math.sin(a) * len / 4; const m = Math.hypot(x, y); if (m > 0.85) { x *= 0.85 / m; y *= 0.85 / m; } p.push(x, y);
        if (k === 2 && r() < 0.7) { const b = a + (r() < 0.5 ? 0.8 : -0.8); line(g, [x, y, x + Math.cos(b) * 0.22, y + Math.sin(b) * 0.22], 0.03); } }
      line(g, p, 0.07 - i % 3 * 0.012); 
    }
    ngon(g, 7, 0.13, 0.3);
  } },
  // ---- small cells (128 px)
  { name: 'streak', draw: (g) => lens(g, -0.86, 0.86, 0.075, 0.075, 0.72) },
  { name: 'tear', draw: (g) => { circle(g, 0.5, 0, 0.3); poly(g, [0.5, 0.3, -0.86, 0, 0.5, -0.3]); } },
  { name: 'shardA', draw: (g) => poly(g, [-0.72, -0.5, 0.82, -0.12, -0.18, 0.78]), shade: (g) => poly(g, [-0.72, -0.5, 0.82, -0.12, 0, -0.02]) },
  { name: 'shardB', draw: (g) => poly(g, [-0.8, -0.2, -0.1, -0.7, 0.82, 0.1, 0.1, 0.72]), shade: (g) => poly(g, [-0.8, -0.2, -0.1, -0.7, 0.82, 0.1]) },
  { name: 'shardC', draw: (g) => poly(g, [-0.85, -0.18, 0.85, 0.02, -0.3, 0.34]), shade: (g) => poly(g, [-0.85, -0.18, 0.85, 0.02, -0.4, 0.05]) },
  { name: 'hex', draw: (g) => ngon(g, 6, 0.82, Math.PI / 6), shade: (g) => poly(g, [0, 0, 0.71, 0.41, 0.71, -0.41, 0, -0.82, -0.71, -0.41]) },
  { name: 'hexo', draw: (g) => ngonStroke(g, 6, 0.7, 0.24, Math.PI / 6) },
  { name: 'dot', draw: (g, r) => lump(g, r, 0, 0, 0.72, 8, 0.14) },
  { name: 'bean', draw: (g) => smooth(g, [-0.75, 0.1, -0.3, 0.55, 0.5, 0.45, 0.8, -0.05, 0.3, -0.45, -0.2, -0.2, -0.6, -0.4]) },
  { name: 'drop', draw: (g) => { circle(g, 0, -0.38, 0.42); poly(g, [-0.38, -0.2, 0, 0.86, 0.38, -0.2]); } },
  { name: 'star5', draw: (g) => { const p: number[] = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i / 10 * TAU, q = i % 2 ? 0.4 : 0.84; p.push(Math.cos(a) * q, Math.sin(a) * q); } g.lineJoin = 'round'; g.lineWidth = 0.1; poly(g, p); g.stroke(); } },
  { name: 'spark4', draw: (g) => poly(g, [0.86, 0, 0.13, 0.13, 0, 0.86, -0.13, 0.13, -0.86, 0, -0.13, -0.13, 0, -0.86, 0.13, -0.13]) },
  { name: 'puff1', draw: (g) => cloud(g, PUFF_1), shade: (g) => cloudShade(g, PUFF_1) },
  { name: 'puff2', draw: (g) => cloud(g, PUFF_2), shade: (g) => cloudShade(g, PUFF_2) },
  { name: 'puff3', draw: (g) => { g.save(); g.beginPath(); g.rect(-1, -0.42, 2, 2); g.clip(); cloud(g, PUFF_3); g.restore(); }, shade: (g) => { g.save(); g.beginPath(); g.rect(-1, -0.42, 2, 2); g.clip(); cloudShade(g, PUFF_3); g.restore(); } },
  { name: 'curl', draw: (g) => { circle(g, 0.2, 0.1, 0.5); line(g, [0, -0.3, -0.4, -0.6, -0.78, -0.42, -0.8, -0.1], 0.2, 'round', 'round'); } },
  { name: 'flameA', draw: (g) => smooth(g, [-0.8, 0, -0.55, 0.42, 0, 0.36, 0.4, 0.05, 0.86, 0.3, 0.86, 0.3, 0.5, -0.2, 0.1, -0.4, -0.5, -0.42]) },
  { name: 'flameB', draw: (g) => { smooth(g, [-0.8, 0, -0.5, 0.45, 0.1, 0.5, 0.84, 0.55, 0.84, 0.55, 0.25, 0.1, 0.25, 0.1, 0.84, -0.3, 0.84, -0.3, 0, -0.42, -0.55, -0.4]); } },
  { name: 'boltA', draw: (g) => poly(g, [-0.86, 0.3, -0.2, 0.42, -0.3, 0.08, 0.3, 0.2, 0.2, -0.1, 0.86, -0.34, 0.0, -0.2, 0.08, 0.02, -0.5, -0.1, -0.42, 0.2]) },
  { name: 'boltB', draw: (g) => { poly(g, [-0.86, 0.1, -0.3, 0.3, -0.36, 0.06, 0.2, 0.3, 0.14, 0.12, 0.86, 0.5, 0.26, -0.02, 0.3, 0.14, -0.26, -0.12, -0.2, 0.12]); poly(g, [-0.1, 0.0, 0.3, -0.3, 0.2, -0.36, 0.8, -0.6, 0.1, -0.5, 0.18, -0.4, -0.25, -0.1]); } },
  { name: 'arc', draw: (g) => { g.beginPath(); g.arc(-0.5, 0, 1.2, -0.72, 0.72); g.arc(-0.2, 0, 1.0, 0.9, -0.9, true); g.closePath(); g.fill(); } },
  { name: 'heart', draw: (g) => { g.beginPath(); g.moveTo(0, -0.8); g.bezierCurveTo(-1.35, 0.0, -0.6, 1.05, 0, 0.35); g.bezierCurveTo(0.6, 1.05, 1.35, 0.0, 0, -0.8); g.fill(); },
    shade: (g) => { g.save(); g.beginPath(); g.rect(0.12, -1, 1, 2); g.clip(); g.beginPath(); g.moveTo(0, -0.8); g.bezierCurveTo(-1.35, 0.0, -0.6, 1.05, 0, 0.35); g.bezierCurveTo(0.6, 1.05, 1.35, 0.0, 0, -0.8); g.fill(); g.restore(); } },
  { name: 'note', draw: (g) => { g.save(); g.translate(-0.3, -0.5); g.rotate(0.4); g.scale(1.3, 1); circle(g, 0, 0, 0.24); g.restore(); poly(g, [-0.1, -0.5, 0.04, -0.5, 0.04, 0.8, -0.1, 0.8]); poly(g, [0.04, 0.84, 0.7, 0.3, 0.6, 0.0, 0.04, 0.45]); } },
  { name: 'plus', draw: (g) => { g.lineJoin = 'round'; g.lineWidth = 0.12; const p = [-0.22, 0.72, 0.22, 0.72, 0.22, 0.22, 0.72, 0.22, 0.72, -0.22, 0.22, -0.22, 0.22, -0.72, -0.22, -0.72, -0.22, -0.22, -0.72, -0.22, -0.72, 0.22, -0.22, 0.22]; poly(g, p); g.stroke(); } },
  { name: 'coin', draw: (g) => circle(g, 0, 0, 0.82), shade: (g) => { g.beginPath(); g.arc(0, 0, 0.56, 0, TAU); g.lineWidth = 0.13; g.stroke(); poly(g, [-0.08, -0.3, 0.08, -0.3, 0.08, 0.3, -0.08, 0.3]); } },
  { name: 'carrot', draw: (g) => { smooth(g, [-0.5, 0.3, 0.1, 0.2, 0.86, 0.02, 0.86, -0.02, 0.1, -0.22, -0.5, -0.3, -0.62, 0]); for (let i = -1; i <= 1; i++) line(g, [-0.5, i * 0.1, -0.84, i * 0.34], 0.1, 'round', 'round'); },
    shade: (g) => { for (let i = 0; i < 4; i++) line(g, [-0.3 + i * 0.24, 0.3, -0.24 + i * 0.24, 0.02 - i * 0.02], 0.045); } },
  { name: 'rect', draw: (g) => poly(g, [-0.8, -0.5, 0.8, -0.5, 0.8, 0.5, -0.8, 0.5]), shade: (g) => poly(g, [-0.8, -0.5, 0.8, -0.5, 0.8, 0.5]) },
  { name: 'block', draw: (g) => poly(g, [-0.84, -0.84, 0.84, -0.84, 0.84, 0.84, -0.84, 0.84]), shade: (g) => { for (let i = 0; i < 5; i++) g.fillRect(-1, -0.84 + i * 0.36, 2, 0.16); } },
  { name: 'tri', draw: (g) => poly(g, [0, 0.84, 0.78, -0.6, -0.78, -0.6]) },
  { name: 'dollar', draw: (g) => text(g, '$', 150, 0, -0.04) },
  { name: 'flake', draw: (g) => { for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI, c = Math.cos(a), s = Math.sin(a); line(g, [-c * 0.84, -s * 0.84, c * 0.84, s * 0.84], 0.13);
    for (const k of [-1, 1]) for (const m of [-1, 1]) { const bx = c * 0.5 * k, by = s * 0.5 * k, b = a + m * 0.9 + (k < 0 ? Math.PI : 0); line(g, [bx, by, bx + Math.cos(b) * 0.28, by + Math.sin(b) * 0.28], 0.1); } } } },
  { name: 'splat1', draw: (g, r) => splat(g, r, 0.38, 6, 0.8, 4) },
  { name: 'splat2', draw: (g, r) => { lump(g, r, -0.1, 0, 0.5, 9, 0.4, 1.2); circle(g, 0.66, 0.3, 0.12); circle(g, 0.5, -0.5, 0.09); circle(g, -0.7, 0.55, 0.08); finger(g, 0, 0, 2.4, 0.74, 0.2, 0.06); } },
  { name: 'spiral', draw: (g) => { const p: number[] = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 1.75, q = 0.1 + i / 40 * 0.68; p.push(Math.cos(a) * q, Math.sin(a) * q); } line(g, p, 0.16, 'round', 'round'); } },
  { name: 'line', draw: (g) => poly(g, [-0.86, 0, 0.86, 0.1, 0.86, -0.1]) },
  { name: 'ringS', draw: (g) => { g.beginPath(); g.arc(0, 0, 0.82, 0, TAU); g.arc(0, 0, 0.52, 0, TAU, true); g.fill('evenodd'); } },
  { name: 'shell', draw: (g) => { g.beginPath(); g.arc(0, 0.15, 0.78, Math.PI, TAU, true); g.lineTo(0.78, 0.15); g.lineTo(0.5, 0.45); g.lineTo(0.3, 0.2); g.lineTo(0.05, 0.5); g.lineTo(-0.2, 0.2); g.lineTo(-0.5, 0.46); g.lineTo(-0.78, 0.15); g.closePath(); g.fill(); },
    shade: (g) => { g.beginPath(); g.arc(0.25, 0.15, 0.78, Math.PI * 1.5, TAU); g.lineTo(0.25, 0.15); g.fill(); } },
  { name: 'wave', draw: (g) => { const p: number[] = []; for (let i = 0; i <= 24; i++) p.push(-0.76 + i / 24 * 1.52, Math.sin(i / 24 * TAU * 1.5) * 0.3); line(g, p, 0.17, 'round', 'round'); } },
  { name: 'cres', draw: (g) => { g.beginPath(); g.arc(0, -0.7, 1.1, Math.PI * 0.22, Math.PI * 0.78); g.arc(0, -1.05, 1.36, Math.PI * 0.71, Math.PI * 0.29, true); g.closePath(); g.fill(); } },
  { name: 'pixels', draw: (g, r) => { for (let i = 0; i < 7; i++) { const x = Math.floor(r() * 5) - 2.5, y = Math.floor(r() * 5) - 2.5, w = 1 + Math.floor(r() * 2.2); g.fillRect(x * 0.32, y * 0.32, 0.32 * w, 0.32); } } },
  { name: 'percent', draw: (g) => text(g, '%', 140, 0, -0.04) },
  { name: 'twig', draw: (g) => { line(g, [-0.84, 0, 0.84, 0], 0.09, 'round', 'round'); for (let i = 0; i < 6; i++) for (const m of [-1, 1]) { const x = -0.6 + i * 0.25; line(g, [x, 0, x + 0.22, m * (0.42 - i * 0.04)], 0.075, 'round', 'round'); } } },
  { name: 'bubble', draw: (g) => { g.beginPath(); g.arc(0, 0, 0.82, 0, TAU); g.arc(0, 0, 0.66, 0, TAU, true); g.fill('evenodd'); circle(g, -0.3, 0.3, 0.13); } },
  { name: 'excl', draw: (g) => { poly(g, [-0.22, 0.86, 0.22, 0.86, 0.1, -0.2, -0.1, -0.2]); circle(g, 0, -0.6, 0.2); } },
  { name: 'feather', draw: (g) => { lens(g, -0.7, 0.86, 0.2, 0.2, 0.4); line(g, [-0.86, 0, -0.5, 0], 0.07, 'round', 'round'); g.globalCompositeOperation = 'destination-out'; poly(g, [0.1, 0.3, 0.3, 0.3, 0.12, 0.06]); poly(g, [0.3, -0.3, 0.5, -0.3, 0.34, -0.05]); g.globalCompositeOperation = 'source-over'; } },
  { name: 'wedge', draw: (g) => poly(g, [-0.86, 0, 0.86, 0.34, 0.86, -0.34]) },
  { name: 'zzz', draw: (g) => text(g, '?!', 120, 0, -0.04) },
];

export type CellName =
  | 'burst' | 'pow' | 'splatA' | 'splatB' | 'comet' | 'spray' | 'ring' | 'honey' | 'hexring' | 'slash' | 'puffA' | 'puffB' | 'glint'
  | 'stamp' | 'chart' | 'cracks' | 'streak' | 'tear' | 'shardA' | 'shardB' | 'shardC' | 'hex' | 'hexo' | 'dot' | 'bean' | 'drop' | 'star5'
  | 'spark4' | 'puff1' | 'puff2' | 'puff3' | 'curl' | 'flameA' | 'flameB' | 'boltA' | 'boltB' | 'arc' | 'heart' | 'note' | 'plus' | 'coin'
  | 'carrot' | 'rect' | 'block' | 'tri' | 'dollar' | 'flake' | 'splat1' | 'splat2' | 'spiral' | 'line' | 'ringS' | 'shell' | 'wave' | 'cres'
  | 'pixels' | 'percent' | 'twig' | 'bubble' | 'excl' | 'feather' | 'wedge' | 'zzz';

export interface Atlas { texture: THREE.DataTexture; /** u0, v0, width, height per cell */ rects: Float32Array; /** deepest point of each shape, in half cells */ depth: Float32Array; cell: Record<CellName, number>; data: Uint8Array; w: number; h: number }

const INF = 1e20;
function edt1d(grid: Float64Array, offset: number, stride: number, length: number, f: Float64Array, v: Uint16Array, z: Float64Array) {
  v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = grid[offset];
  for (let q = 1, k = 0, s = 0; q < length; q++) {
    f[q] = grid[offset + q * stride];
    const q2 = q * q;
    do { const r = v[k]; s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = INF;
  }
  for (let q = 0, k = 0; q < length; q++) { while (z[k + 1] < q) k++; const r = v[k], qr = q - r; grid[offset + q * stride] = f[r] + qr * qr; }
}
function edt(grid: Float64Array, n: number, f: Float64Array, v: Uint16Array, z: Float64Array) {
  for (let x = 0; x < n; x++) edt1d(grid, x, n, n, f, v, z);
  for (let y = 0; y < n; y++) edt1d(grid, y * n, 1, n, f, v, z);
}

let cached: Atlas | null = null;

export function getAtlas(): Atlas {
  if (cached) return cached;
  const W = 2048, H = 1024, BIG = 256, SMALL = 128;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true })!; };
  const gs = mk(), gh = mk();
  const rects = new Float32Array(SHAPES.length * 4), depth = new Float32Array(SHAPES.length), cell = {} as Record<CellName, number>;
  const pos: [number, number, number][] = [];
  let nb = 0, ns = 0;
  SHAPES.forEach((s, i) => {
    const size = s.big ? BIG : SMALL;
    const x = s.big ? (nb % 8) * BIG : (ns % 16) * SMALL, y = s.big ? Math.floor(nb / 8) * BIG : 512 + Math.floor(ns / 16) * SMALL;
    if (s.big) nb++; else ns++;
    pos.push([x, y, size]);
    cell[s.name as CellName] = i;
    rects[i * 4] = (x + 0.5) / W; rects[i * 4 + 1] = (y + 0.5) / H; rects[i * 4 + 2] = (size - 1) / W; rects[i * 4 + 3] = (size - 1) / H;
    for (const [g, fn] of [[gs, s.draw], [gh, s.shade]] as const) {
      if (!fn) continue;
      g.save(); g.beginPath(); g.rect(x, y, size, size); g.clip();
      // y up: canvas rows are stored bottom-up in the data texture
      g.setTransform(size / 2, 0, 0, size / 2, x + size / 2, y + size / 2);
      g.fillStyle = '#fff'; g.strokeStyle = '#fff';
      fn(g, rng(i * 7 + 3));
      g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
    }
  });
  const a = gs.getImageData(0, 0, W, H).data, b = gh.getImageData(0, 0, W, H).data;
  const data = new Uint8Array(W * H * 4);
  const outer = new Float64Array(BIG * BIG), inner = new Float64Array(BIG * BIG), f = new Float64Array(BIG), z = new Float64Array(BIG + 1), v = new Uint16Array(BIG);
  SHAPES.forEach((s, i) => {
    const [x0, y0, n] = pos[i], spread = n / 16;
    const bake = (src: Uint8ClampedArray) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const al = src[((y0 + y) * W + x0 + x) * 4 + 3] / 255, j = y * n + x;
        outer[j] = al >= 1 ? 0 : al <= 0 ? INF : Math.max(0, 0.5 - al) ** 2;
        inner[j] = al >= 1 ? INF : al <= 0 ? 0 : Math.max(0, al - 0.5) ** 2;
      }
      edt(outer, n, f, v, z); edt(inner, n, f, v, z);
    };
    bake(a);
    let max = 1e-3;
    for (let j = 0; j < n * n; j++) { const d = inner[j] > 1e19 ? 0 : Math.sqrt(inner[j]); if (d > max) max = d; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const j = y * n + x, o = ((y0 + y) * W + x0 + x) * 4;
      const din = Math.sqrt(Math.min(inner[j], 1e6)), d = Math.sqrt(Math.min(outer[j], 1e6)) - din;
      data[o] = Math.max(0, Math.min(255, Math.round((0.5 - d / (2 * spread)) * 255)));
      data[o + 1] = Math.min(255, Math.round(din / (n * 0.5) * 255));
      data[o + 3] = 255;
    }
    depth[i] = max / (n * 0.5);
    if (s.shade) {
      bake(b);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const j = y * n + x, d = Math.sqrt(Math.min(outer[j], 1e6)) - Math.sqrt(Math.min(inner[j], 1e6));
        data[((y0 + y) * W + x0 + x) * 4 + 2] = Math.max(0, Math.min(255, Math.round((0.5 - d / (2 * spread)) * 255)));
      }
    }
  });
  const texture = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.colorSpace = THREE.NoColorSpace; texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.anisotropy = 8; texture.needsUpdate = true;
  cached = { texture, rects, depth, cell, data, w: W, h: H };
  return cached;
}
