// Logo and mark as self-contained SVG strings: outlined paths only, no fonts, no filters, no external references.
import { ANTON, BARLOW, TITAN, type Glyph } from './logo_glyphs.ts';

const K = '#15161c';
let uid = 0;

type Mat = [number, number, number, number, number, number];
const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const T = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
const S = (x: number, y = x): Mat => [x, 0, 0, y, 0, 0];
const R = (deg: number): Mat => { const a = (deg * Math.PI) / 180; return [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]; };
const SK = (deg: number): Mat => [1, 0, Math.tan((deg * Math.PI) / 180), 1, 0, 0];
const chain = (...ms: Mat[]): Mat => ms.reduce(mul);
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Apply an affine matrix to path data that only uses absolute M, L, Q, Z. */
function tx(d: string, m: Mat): string {
  return d.replace(/([MLQ])([^MLQZ]*)/g, (_, c: string, nums: string) => {
    const v = nums.trim().split(/[\s,]+/).map(Number);
    const o: number[] = [];
    for (let i = 0; i < v.length; i += 2) o.push(r1(m[0] * v[i] + m[2] * v[i + 1] + m[4]), r1(m[1] * v[i] + m[3] * v[i + 1] + m[5]));
    return c + o.join(' ');
  });
}
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pts = (p: number[][]) => p.map((q, i) => (i ? 'L' : 'M') + r1(q[0]) + ' ' + r1(q[1])).join('');

// ---------------------------------------------------------------------------------------------- the face

/**
 * Angry snowman face on a 64 x 64 grid (centre 32,33, radius 26). Used as mark, favicon and as the O of SNOWMAN.
 */
function face(): string {
  return (
    `<circle cx="32" cy="33" r="26" fill="#f6fcff" stroke="${K}" stroke-width="4.5"/>` +
    `<path d="M8.6 43.5A25 25 0 0 0 54 46.5A31 31 0 0 1 8.6 43.5Z" fill="#b4dcf5"/>` +
    // crack with glow
    `<g fill="none" stroke-linejoin="miter" stroke-linecap="round"><path d="M37 8.5L31.5 14.5L36 17.5L32 23.5" stroke="#ff2a3d" stroke-width="5"/>` +
    `<path d="M37 8.5L31.5 14.5L36 17.5L32 23.5" stroke="#ffb02e" stroke-width="2"/></g>` +
    // eyes: coal with a glowing core
    `<circle cx="21" cy="32" r="5.4" fill="${K}"/><circle cx="43" cy="32" r="5.4" fill="${K}"/>` +
    `<circle cx="22" cy="33" r="2.1" fill="#ff5a1f"/><circle cx="42" cy="33" r="2.1" fill="#ff5a1f"/>` +
    // brows
    `<path d="M9.5 21.5L12.5 14.5L30 24.5L28 30.5Z" fill="${K}"/><path d="M54.5 21.5L51.5 14.5L34 24.5L36 30.5Z" fill="${K}"/>` +
    // gritted coal mouth
    `<path d="M19 52.5Q32 43 45 52.5" fill="none" stroke="${K}" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="0.1 6.4"/>` +
    // carrot
    `<path d="M27 35.5L31 42.5L47.5 42Z" fill="#ff8a1e" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`
  );
}

export interface MarkOpts {
  /** dark square plate behind the face (app icon look). Default false: transparent with a white sticker edge. */
  plate?: boolean;
  /** CSS size attribute, e.g. 64 or '100%'. Default: none (size it with CSS) */
  size?: number | string;
}
/** Compact square mark: the angry snowman face. viewBox 0 0 64 64. */
export function markSvg(o: MarkOpts = {}): string {
  const size = o.size !== undefined ? ` width="${o.size}" height="${o.size}"` : '';
  const back = o.plate
    ? `<path d="M0 0H64V64H0Z" fill="#0b1430"/><path d="M0 46L64 14V40L0 64Z" fill="#ff5a1f"/><path d="M0 52L64 26V32L0 60Z" fill="#ff2a3d"/>` +
      `<circle cx="32" cy="33" r="29" fill="${K}"/>`
    : `<circle cx="32" cy="33" r="29.6" fill="#fff"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${size} role="img" aria-label="Rage of the Snowman">${back}${face()}</svg>`;
}
/** The mark as data URI, e.g. for `<link rel="icon">`. */
export function markDataUri(o: MarkOpts = {}): string {
  return 'data:image/svg+xml,' + encodeURIComponent(markSvg(o));
}

// ---------------------------------------------------------------------------------------------- the logo

interface Placed { d: string; x0: number; x1: number }
/** Lay out a word. Each letter gets its own jolt (dy, rotation). Returns one path per letter in final units. */
function word(font: Record<string, Glyph>, text: string, x: number, base: number, sx: number, sy: number, skew: number, track: number, jolt: number[][]): Placed[] {
  const out: Placed[] = [];
  let cx = x;
  [...text].forEach((ch, i) => {
    const g = font[ch];
    const w = g.a * sx;
    const [dy, rot] = jolt[i % jolt.length];
    // rotate around the centre of the letter's foot
    const m = chain(T(cx + w / 2, base + dy), R(rot), SK(skew), T(-w / 2, 0), S(sx, sy));
    out.push({ d: tx(g.d, m), x0: cx, x1: cx + w });
    cx += w + track;
  });
  return out;
}

/** Jagged cracks that radiate from (x, y). Deterministic. Returns [trunks, twigs] path data. */
function cracks(x: number, y: number, seed: number, rays: number, reach: number): [string, string] {
  const rnd = rng(seed);
  let trunk = '', twig = '';
  for (let i = 0; i < rays; i++) {
    let a = (i / rays) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
    let px = x, py = y;
    const p: number[][] = [[px, py]];
    const len = reach * (0.55 + rnd() * 0.45);
    let run = 0;
    while (run < len) {
      const step = 38 + rnd() * 50;
      a += (rnd() - 0.5) * 1.1;
      px += Math.cos(a) * step; py += Math.sin(a) * step * 0.8; run += step;
      p.push([px, py]);
      if (rnd() < 0.3) {
        const b = a + (rnd() < 0.5 ? 1 : -1) * (0.7 + rnd() * 0.6), l = 22 + rnd() * 40;
        const mx = px + Math.cos(b) * l, my = py + Math.sin(b) * l;
        twig += pts([[px, py], [mx, my], [mx + Math.cos(b + 0.8) * l * 0.5, my + Math.sin(b + 0.8) * l * 0.5]]);
      }
    }
    trunk += pts(p);
  }
  return [trunk, twig];
}

/** Row of irregular crystal spikes growing from `from` towards `tipMin..tipMax` (viewBox units), closed at `edge`. */
function spikes(from: number, tipMin: number, tipMax: number, edge: number, seed: number): string {
  const rnd = rng(seed);
  const p: number[][] = [[0, edge], [0, from]];
  let x = 0;
  while (x < 1000) {
    const w = 26 + rnd() * 44;
    const tip = tipMin + (tipMax - tipMin) * rnd() * rnd();
    p.push([x + w * (0.3 + rnd() * 0.4), tip], [x + w, from + (rnd() - 0.5) * 14]);
    x += w;
  }
  p.push([1000, edge]);
  return pts(p) + 'Z';
}

export interface LogoOpts {
  /** white sticker edge around everything (default true). Without it the logo needs a calm background. */
  sticker?: boolean;
  /** CSS width attribute; height follows the viewBox. Default: none (size it with CSS) */
  width?: number | string;
}
export const LOGO_VIEWBOX = [0, 0, 1000, 640] as const;

/** "RAGE OF THE SNOWMAN". viewBox 0 0 1000 640. Works from about 220 px width upwards, on dark and light. */
export function logoSvg(o: LogoOpts = {}): string {
  const id = `rsl${uid++}`;
  const sticker = o.sticker !== false;
  const width = o.width !== undefined ? ` width="${o.width}"` : '';

  // ---- RAGE: slabs of cracked ice
  const rage = word(ANTON, 'RAGE', 112, 418, 0.415, 0.39, -9, 12, [[0, -3], [-16, 2.5], [8, -2], [-10, 3.5]]);
  const rageD = rage.map((l) => l.d).join('');
  const ext = (dx: number, dy: number) => tx(rageD, T(dx, dy));
  const [trunk, twig] = cracks(468, 262, 5, 7, 460);
  const shard = `M96 62L140 40L122 92Z M52 150L80 138L72 176Z M908 30L948 52L912 78Z M958 120L982 150L946 148Z`;
  const rageLayer =
    (sticker ? `<path d="${rageD}${ext(14, 16)}${shard}" fill="#fff" stroke="#fff" stroke-width="44" stroke-linejoin="round"/>` : '') +
    `<path d="${rageD}${ext(14, 16)}" fill="${K}" stroke="${K}" stroke-width="22" stroke-linejoin="miter" stroke-miterlimit="3"/>` +
    `<path d="${shard}" fill="#8fe3ff" stroke="${K}" stroke-width="7" stroke-linejoin="miter" paint-order="stroke"/>` +
    `<path d="${ext(14, 16)}${ext(9, 10.5)}${ext(4.5, 5)}" fill="#1a3f93" stroke="#1a3f93" stroke-width="2"/>` +
    `<path d="${rageD}" fill="#8fe3ff" stroke="${K}" stroke-width="7" stroke-linejoin="miter" stroke-miterlimit="3" paint-order="stroke"/>` +
    `<clipPath id="${id}a"><path d="${rageD}"/></clipPath>` +
    `<g clip-path="url(#${id}a)">` +
    // hard-edged crystals: frost hanging from the top, deep ice growing from below, two glints
    `<path d="${spikes(150, 190, 300, 0, 3)}" fill="#eefaff"/>` +
    `<path d="${spikes(352, 316, 210, 640, 8)}" fill="#3aa5f0"/>` +
    `<path d="${spikes(398, 372, 300, 640, 21)}" fill="#1f6fd6"/>` +
    `<path d="M262 0L322 0L150 470L90 470Z M660 0L688 0L516 470L488 470Z" fill="#fff" opacity=".45"/>` +
    `<g fill="none" stroke-linejoin="miter" stroke-linecap="butt">` +
    `<path d="${trunk}${twig}" stroke="#ff2a3d" stroke-width="19" opacity=".45"/>` +
    `<path d="${trunk}" stroke="#ff3a1a" stroke-width="11"/><path d="${twig}" stroke="#ff3a1a" stroke-width="6.5"/>` +
    `<path d="${trunk}" stroke="#ffd36b" stroke-width="4.4"/><path d="${twig}" stroke="#ffd36b" stroke-width="2.2"/>` +
    `</g></g>`;

  // ---- SNOWMAN: packed snow, the O is the angry face, a bite is missing from the last N
  const sx = 0.158, sy = 0.215, base = 600, orad = 80;
  const jolt = [[0, -2], [-5, 1.5], [0, 0], [4, -1.5], [-4, 1], [3, -2], [-3, 2]];
  let cx = 50, ocx = 0, lastX1 = 0, letters = '';
  [...'SNOWMAN'].forEach((ch, i) => {
    if (ch === 'O') { ocx = cx + orad * 0.93; cx += orad * 1.86; return; }
    const w = TITAN[ch].a * sx;
    letters += tx(TITAN[ch].d, chain(T(cx + w / 2, base + jolt[i][0]), R(jolt[i][1]), SK(-4), T(-w / 2, 0), S(sx, sy)));
    cx += w - 2; lastX1 = cx;
  });
  const ocy = base - 80;
  const ball = `M${r1(ocx - orad)} ${ocy}a${orad} ${orad} 0 1 0 ${orad * 2} 0a${orad} ${orad} 0 1 0 ${-orad * 2} 0Z`;
  const bx = lastX1 - 8, by = base - 710 * sy;
  const bite = (grow: number, fill: string) =>
    [[-58, -8, 27], [-18, 6, 31], [8, 44, 27]].map(([dx, dy, r]) => `<circle cx="${r1(bx + dx)}" cy="${r1(by + dy)}" r="${r + grow}" fill="${fill}"/>`).join('');
  const mask = (n: string, grow: number) => `<mask id="${id}${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="640"><path d="M0 0H1000V640H0Z" fill="#fff"/>${bite(grow, '#000')}</mask>`;
  const sd = letters + ball;
  const sExt = tx(letters, T(9, 11));
  const crumbs = `M${r1(bx + 22)} ${r1(by - 30)}l15 -5l5 13l-13 8Z M${r1(bx + 46)} ${r1(by + 2)}l9 -1l1 9l-9 2Z M${r1(bx - 6)} ${r1(by - 44)}l8 -6l6 8l-8 5Z`;
  const snowLayer =
    mask('m0', 0) + mask('m1', -9) + mask('m2', -19) +
    (sticker ? `<path d="${sd}${sExt}" fill="#fff" stroke="#fff" stroke-width="40" stroke-linejoin="round" mask="url(#${id}m2)"/><path d="${crumbs}" stroke="#fff" stroke-width="26" stroke-linejoin="round"/>` : '') +
    `<path d="${sd}${sExt}" fill="${K}" stroke="${K}" stroke-width="20" stroke-linejoin="round" mask="url(#${id}m1)"/>` +
    `<g mask="url(#${id}m0)">` +
    `<path d="${sExt}${tx(letters, T(4.5, 5.5))}" fill="#4f7fd0" stroke="#4f7fd0" stroke-width="2"/>` +
    `<path d="${letters}" fill="#fbfeff" stroke="${K}" stroke-width="6" stroke-linejoin="round" paint-order="stroke"/>` +
    `<clipPath id="${id}b"><path d="${letters}"/></clipPath>` +
    // lumpy shade in the lower part and a few packed-snow dimples
    `<g clip-path="url(#${id}b)"><path d="M0 564Q40 544 80 560T170 556T260 564T350 552T440 562T530 550T620 562T710 552T800 562T890 550T1000 560V640H0Z" fill="#bfe0f8"/>` +
    `<path d="M84 482q10-9 20 0M214 496q10-9 20 0M470 486q10-9 20 0M640 506q10-9 20 0M752 488q10-9 20 0M878 514q10-9 20 0" fill="none" stroke="#a9d0f0" stroke-width="5" stroke-linecap="round"/></g>` +
    `</g>` +
    `<path d="${crumbs}" fill="#fbfeff" stroke="${K}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>` +
    `<g transform="translate(${r1(ocx - (orad / 26) * 32)} ${r1(ocy - (orad / 26) * 33)}) scale(${r1((orad / 26) * 100) / 100})">${face()}</g>`;

  // ---- "of the": a price sticker slapped on
  let ox = 0;
  const of = [...'of the'].map((ch) => {
    if (ch === ' ') { ox += 190; return ''; }
    const g = BARLOW[ch];
    const d = tx(g.d, T(ox, 0));
    ox += g.a + 8;
    return d;
  }).join('');
  const tag =
    `<g transform="translate(40 372) rotate(-9)">` +
    (sticker ? `<path d="M-14 -12H206V72H-14Z" fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round"/>` : '') +
    `<path d="M-14 -12H206L196 2L206 16L196 30L206 44L196 58L206 72H-14L-4 58L-14 44L-4 30L-14 16L-4 2Z" fill="#ffe100" stroke="${K}" stroke-width="7" stroke-linejoin="round"/>` +
    `<path d="M2 -4H190V8H2Z" fill="#e3000f"/><path d="${tx(of, chain(T(12, 62), S(0.098)))}" fill="${K}"/></g>`;

  const body = `<g transform="rotate(-3.5 500 320)">${rageLayer}${snowLayer}${tag}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX.join(' ')}"${width} role="img" aria-label="Rage of the Snowman">${body}</svg>`;
}
