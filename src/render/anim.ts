// Clips: keyframed poses. Attack clips are timed in PHASE units, so that they always fit the frame data:
//   t 0..1 startup   t = 1 first active frame (contact pose, this is where hit-stop freezes)   1..2 active   2..3 recovery
// Use `f` instead of `t` for an exact frame of the move (multi-hit moves). All other clips run from t = 0 to 1.
import type { Face } from '../assets/contracts.ts';
import type { Move } from '../sim/types.ts';
import { BASES, CHANNELS, pose, type PartialPose, type Pose } from './pose.ts';

/** how the pose ARRIVES at this key: auto = smooth curve through the keys, in = accelerates into it (hits),
 *  out = brakes into it (follow-through), io = slow-fast-slow, lin, hold = jumps at this key, back = overshoots a little */
export type Ease = 'auto' | 'in' | 'out' | 'io' | 'lin' | 'hold' | 'back';
export interface Key { t?: number; f?: number; p: PartialPose; e?: Ease }
export interface Clip {
  id: string;
  /** Every key is a complete pose: channels that are not listed have the value of `base`. */
  keys: Key[];
  base?: keyof typeof BASES;
  loop?: boolean;
  /** frames for one loop (loops) */
  len?: number;
  /** frames to blend into this clip (default 5, attacks 3, hits 2) */
  blend?: number;
  face?: Face | [number, Face][];
}

const N = CHANNELS.length;
export interface Baked { clip: Clip; at: Float32Array; v: Float32Array[]; m: Float32Array[]; e: Ease[]; end: number; faces: [number, Face][] }

const toArray = (p: Pose): Float32Array => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = p[CHANNELS[i]]; return a; };

/** phase units -> frames of a move (1-based) */
export function phaseToFrame(t: number, m: { first: number; last: number; total: number }): number {
  const a = Math.max(1, m.first), b = Math.max(a, m.last);
  if (t <= 1) return 1 + (a - 1) * t;
  if (t <= 2) return a + (b - a + 1) * (t - 1);
  return b + 1 + (m.total - b) * (t - 2);
}

export function bake(clip: Clip, move?: Move): Baked {
  const base = BASES[clip.base ?? 'stand'];
  const conv = (k: { t?: number; f?: number }) => (move ? (k.f !== undefined ? k.f : phaseToFrame(k.t ?? 0, move)) : (k.t ?? k.f ?? 0));
  const ks = clip.keys.map((k) => ({ at: conv(k), v: toArray(pose(k.p, base)), e: k.e ?? 'auto' as Ease })).sort((x, y) => x.at - y.at);
  if (!ks.length) ks.push({ at: 0, v: toArray(base), e: 'auto' });
  const end = move ? move.total + 1 : 1;
  if (clip.loop && ks[ks.length - 1].at < 1) ks.push({ at: 1, v: ks[0].v, e: ks[0].e });
  const n = ks.length, at = new Float32Array(ks.map((k) => k.at)), v = ks.map((k) => k.v);
  // tangents: monotone cubic, so that curves never overshoot unless a key asks for it
  const m = ks.map(() => new Float32Array(N));
  for (let c = 0; c < N; c++) {
    const d: number[] = [];
    for (let i = 0; i < n - 1; i++) d.push((v[i + 1][c] - v[i][c]) / Math.max(at[i + 1] - at[i], 1e-4));
    for (let i = 0; i < n; i++) {
      const a = i > 0 ? d[i - 1] : clip.loop && n > 1 ? d[n - 2] : 0, b = i < n - 1 ? d[i] : clip.loop && n > 1 ? d[0] : 0;
      m[i][c] = a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    }
  }
  const faces: [number, Face][] = !clip.face ? [] : typeof clip.face === 'string' ? [[-1, clip.face]] : clip.face.map(([t, f]) => [conv({ t }), f]);
  return { clip, at, v, m, e: ks.map((k) => k.e), end, faces };
}

export function sample(b: Baked, t: number, out: Float32Array): void {
  const { at, v, m, e } = b, n = at.length;
  if (b.clip.loop) { t -= Math.floor(t); }
  if (t <= at[0] || n === 1) { out.set(v[0]); return; }
  if (t >= at[n - 1]) { out.set(v[n - 1]); return; }
  let i = 0; while (i < n - 2 && t >= at[i + 1]) i++;
  const h = Math.max(at[i + 1] - at[i], 1e-4), u = (t - at[i]) / h, a = v[i], z = v[i + 1];
  const ease = e[i + 1];
  if (ease === 'auto') {
    const u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2, ma = m[i], mz = m[i + 1];
    for (let c = 0; c < N; c++) out[c] = h00 * a[c] + h10 * h * ma[c] + h01 * z[c] + h11 * h * mz[c];
    return;
  }
  let k: number;
  switch (ease) {
    case 'in': k = u * u * u; break;
    case 'out': k = 1 - (1 - u) ** 3; break;
    case 'io': k = u * u * (3 - 2 * u); break;
    case 'hold': k = 0; break;
    case 'back': { const s = 1.9, w = u - 1; k = 1 + (s + 1) * w * w * w + s * w * w; break; }
    default: k = u;
  }
  for (let c = 0; c < N; c++) out[c] = a[c] + (z[c] - a[c]) * k;
}
export function faceAt(b: Baked, t: number): Face | null {
  let r: Face | null = null;
  for (const [at, f] of b.faces) if (t >= at) r = f;
  return r;
}

// ------------------------------------------------------------------------------------------------ library

const clips = new Map<string, Clip>();
const cache = new Map<string, Baked>();
export function addClips(list: Clip[]): void { for (const c of list) { clips.set(c.id, c); } cache.clear(); }
export const hasClip = (id: string): boolean => clips.has(id);
export const allClips = (): string[] => [...clips.keys()];

/** ids to try, most specific first: r.bat.st -> r.*.st */
function candidates(id: string): string[] {
  const p = id.split('.');
  const r = [id];
  if (p.length >= 3) r.push([p[0], '*', ...p.slice(2)].join('.'));
  for (let n = p.length - 1; n >= 1; n--) r.push(p.slice(0, n).join('.'));
  return r;
}
export function findClip(...ids: string[]): Clip | null {
  for (const id of ids) for (const c of candidates(id)) { const k = clips.get(c); if (k) return k; }
  return null;
}
/** whose swings a boss borrows: [weapon, lower body] */
const LOAN: Record<string, [string, string]> = { steve: ['bat', 'chair'], guenther: ['fish', 'ball'], bunny: ['cane', 'spring'], santa: ['tree', 'ball'], sun: ['sword', 'robovac'], ruprecht: ['pan', 'ball'] };
export function moveClip(m: Move): Baked {
  const key = `${m.id}|${m.total}|${m.first}|${m.last}`;
  let b = cache.get(key);
  if (!b) {
    const id = (m.clip ?? m.id).replace(/\+$/, ''), boss = /^(steve|guenther|bunny|santa|sun|ruprecht)\.(.+)$/.exec(id);
    // a boss without a clip of his own borrows one that fits his weapon: steve.r.st -> r.bat.st, steve.b.st -> b.chair.st
    const own = clips.get(id) ?? (boss ? null : findClip(id)), g = boss?.[2].split('.');
    const like = boss ? LOAN[boss[1]] : null, loan = g && g.length === 2 ? clips.get(`${g[0]}.${g[0] === 'b' ? like![1] : like![0]}.${g[1]}`) ?? clips.get(`${g[0]}.${g[0] === 'b' ? 'ball' : 'bat'}.${g[1]}`) : null;
    let c = own ?? loan ?? autoClip(m);
    // borrowed clips start and end in the stance of the boss
    const rest = boss && !own ? clips.get(`stance.${boss[1]}.${c.base ?? 'stand'}`)?.keys[0].p : null;
    if (rest) c = { ...c, keys: c.keys.map((k) => (Object.keys(k.p).length ? k : { ...k, p: rest })) };
    b = bake(c, m); cache.set(key, b);
  }
  return b;
}
export function stateClip(...ids: string[]): Baked {
  const key = ids.join('|');
  let b = cache.get(key);
  if (!b) { b = bake(findClip(...ids) ?? { id: 'none', keys: [{ t: 0, p: {} }] }); cache.set(key, b); }
  return b;
}

// ------------------------------------------------------------------------------------------------ fallback

/** A plain but readable animation for moves that have no clip of their own, made from the move's boxes. */
export function autoClip(m: Move): Clip {
  const h = m.hits[0], b = h ? ((typeof h.box[0] === 'number' ? [h.box] : h.box) as number[][])[0] : [0.2, 0.9, 1.2, 1.3];
  const base = m.stance, y = (b[1] + b[3]) / 2, x = b[2], up = b[3] > 1.9;
  const armY = Math.min(Math.max(y, 0.35), 1.6);
  switch (m.part) {
    case 'armL': return { id: 'auto', base, keys: [
      { t: 0, p: {} }, { t: 0.45, p: { lx: 0.2, ly: armY, twist: -20, lean: 2, lp: 80 } },
      { t: 1, p: { lx: Math.min(0.95, x - 0.2), ly: armY, lz: -0.1, lp: 0, twist: -62, lean: 14, x: 0.06 }, e: 'in' },
      { t: 2, p: { lx: Math.min(0.9, x - 0.25), ly: armY, lz: -0.1, lp: -6, twist: -58, lean: 13, x: 0.06 } }, { t: 3, p: {} }] };
    case 'armR': return up
      ? { id: 'auto', base, keys: [{ t: 0, p: {} }, { t: 0.6, p: { crouch: 1, rx: -0.1, ry: 0.35, rz: 0.5, rp: -60, twist: -60, lean: 20 } }, { t: 1, p: { rx: 0.6, ry: 1.3, rz: 0.2, rp: 70, twist: 40, lean: -4, crouch: 0 }, e: 'in' }, { t: 1.8, p: { rx: 0.3, ry: 1.9, rz: 0.2, rp: 115, twist: 55, lean: -12, crouch: -0.2 } }, { t: 3, p: {} }] }
      : { id: 'auto', base, keys: [{ t: 0, p: {} }, { t: 0.6, p: { rx: -0.35, ry: armY + 0.1, rz: 0.5, rp: 150, twist: -75, lean: -6, x: -0.05 } }, { t: 1, p: { rx: Math.min(0.85, x - 0.3), ry: armY, rz: 0.15, rp: 0, twist: 45, lean: 18, x: 0.12 }, e: 'in' }, { t: 2, p: { rx: 0.5, ry: armY - 0.1, rz: -0.25, rp: -30, rw: -50, twist: 70, lean: 16, x: 0.1 } }, { t: 3, p: {} }] };
    case 'head': return { id: 'auto', base, keys: [{ t: 0, p: {} }, { t: 0.6, p: { lean: -18, hx: -0.12, hnod: -10 } }, { t: 1, p: { lean: 42, hx: 0.3, hnod: 5, x: 0.1 }, e: 'in' }, { t: 2, p: { lean: 36, hx: 0.22, x: 0.1 } }, { t: 3, p: {} }] };
    case 'base': return { id: 'auto', base, keys: [{ t: 0, p: {} }, { t: 0.5, p: { bx: -0.15, lean: -8 } }, { t: 1, p: { bx: 0.32, bsq: -0.15, lean: -22, twist: -10 }, e: 'in' }, { t: 2, p: { bx: 0.25, lean: -16 } }, { t: 3, p: {} }] };
    case 'back': return { id: 'auto', base, keys: [{ t: 0, p: {} }, { t: 0.6, p: { crouch: 0.9, lean: 22 } }, { t: 1, p: { crouch: -0.2, lean: -6, rx: 0.2, ry: 1.7, rz: 0.4, lx: 0.2, ly: 1.7, lz: -0.4 }, e: 'in' }, { t: 2, p: { lean: 0, rx: 0.2, ry: 1.6, rz: 0.5 } }, { t: 3, p: {} }] };
    default: return { id: 'auto', base, keys: [{ t: 0, p: {} }, { t: 0.7, p: { lean: -16, rx: -0.3, ry: 1.1, rz: 0.5 } }, { t: 1, p: { lean: 26, rx: 0.7, ry: 1.05, rz: 0.2, lx: 0.7, ly: 1.05, lz: -0.2, x: 0.1 }, e: 'in' }, { t: 2, p: { lean: 20, rx: 0.6, ry: 1 } }, { t: 3, p: {} }] };
  }
}
/** stand-ins for all states, replaced by the animator's clips */
addClips([
  { id: 'idle', loop: true, len: 64, keys: [{ t: 0, p: {} }, { t: 0.5, p: { crouch: 0.28, ly: 1.08, ry: 0.93, hy: -0.01, lean: 9 } }] },
  { id: 'walkF', loop: true, len: 30, keys: [{ t: 0, p: { lean: 13 } }, { t: 0.5, p: { lean: 15, by: 0.04, crouch: 0.2 } }] },
  { id: 'walkB', loop: true, len: 30, keys: [{ t: 0, p: { lean: -2 } }, { t: 0.5, p: { lean: 0, by: 0.03, crouch: 0.2 } }] },
  { id: 'crouch', base: 'crouch', loop: true, len: 70, keys: [{ t: 0, p: {} }, { t: 0.5, p: { ly: 0.7, ry: 0.58 } }] },
  { id: 'guard', keys: [{ t: 0, p: { lean: -6, lx: 0.36, ly: 1.25, lz: 0, lp: 100, rx: 0.32, ry: 1.12, rz: 0.25, rp: 95 } }] },
  { id: 'guard.low', base: 'crouch', keys: [{ t: 0, p: { lean: 2, lx: 0.38, ly: 0.75, lz: 0, lp: 100, rx: 0.34, ry: 0.62, rz: 0.25, rp: 95 } }] },
  { id: 'block', blend: 1, keys: [{ t: 0, p: { lean: -16, lx: 0.3, ly: 1.25, lz: 0, lp: 110, rx: 0.26, ry: 1.12, rz: 0.25, rp: 100, x: -0.06 } }, { t: 1, p: { lean: -6, lx: 0.36, ly: 1.25, lz: 0, lp: 100, rx: 0.32, ry: 1.12, rz: 0.25, rp: 95 }, e: 'out' }] },
  { id: 'block.low', base: 'crouch', blend: 1, keys: [{ t: 0, p: { lean: -8, lx: 0.32, ly: 0.75, lz: 0, lp: 110, rx: 0.28, ry: 0.62, rz: 0.25, rp: 100, x: -0.06 } }, { t: 1, p: { lean: 2, lx: 0.38, ly: 0.75, lz: 0, lp: 100, rx: 0.34, ry: 0.62, rz: 0.25, rp: 95 }, e: 'out' }] },
  { id: 'prejump', blend: 2, keys: [{ t: 0, p: { crouch: 0.6 } }, { t: 1, p: { crouch: 1.1, bsq: 0.1 } }] },
  { id: 'air', base: 'air', keys: [{ t: 0, p: { crouch: -0.2, bsq: -0.12 } }, { t: 0.5, p: { crouch: 0.5 } }, { t: 1, p: { crouch: 0.1, lean: 4 } }] },
  { id: 'land', blend: 1, keys: [{ t: 0, p: { crouch: 1, bsq: 0.12 } }, { t: 1, p: { crouch: 0.3 } }] },
  { id: 'dashF', blend: 2, keys: [{ t: 0, p: { lean: 20, crouch: 0.4 } }, { t: 0.4, p: { lean: 28, crouch: 0.3 } }, { t: 1, p: {} }] },
  { id: 'dashB', blend: 2, keys: [{ t: 0, p: { lean: -12, crouch: 0.4 } }, { t: 0.4, p: { lean: -16, by: 0.1 } }, { t: 1, p: {} }] },
  { id: 'rush', blend: 2, keys: [{ t: 0, p: { lean: 32, crouch: 0.6, rx: -0.4, rp: 170, lx: 0.2 } }, { t: 1, p: { lean: 26, crouch: 0.4 } }] },
  { id: 'hit', blend: 1, face: 'pain', keys: [{ t: 0, p: { lean: -26, hnod: -24, hx: -0.06, lx: 0.5, ly: 1.4, rx: 0.2, ry: 1.3, x: -0.05 } }, { t: 1, p: {}, e: 'out' }] },
  { id: 'hit.low', blend: 1, face: 'pain', keys: [{ t: 0, p: { lean: 34, hnod: 18, bx: -0.14, lx: 0.4, ly: 0.8, rx: 0.3, ry: 0.7 } }, { t: 1, p: {}, e: 'out' }] },
  { id: 'hit.crouch', base: 'crouch', blend: 1, face: 'pain', keys: [{ t: 0, p: { lean: -14, hnod: -18 } }, { t: 1, p: {}, e: 'out' }] },
  { id: 'airhit', base: 'air', blend: 2, face: 'pain', keys: [{ t: 0, p: { flip: -30, lean: -24, rx: 0.5, ry: 1.5, lx: 0.5, ly: 1.4 } }, { t: 1, p: { flip: -105, lean: -10, rx: 0.3, ry: 1.6 } }] },
  { id: 'down', blend: 2, face: 'pain', keys: [{ t: 0, p: { flip: -88, y: -0.55, lean: -6, rx: 0.1, ry: 1.5, rz: 0.6, lx: 0.1, ly: 1.5, lz: -0.6 } }] },
  { id: 'getup', keys: [{ t: 0, p: { flip: -88, y: -0.55, lean: -6 } }, { t: 0.5, p: { flip: -30, y: -0.2, crouch: 1, lean: 30 } }, { t: 1, p: { crouch: 0.3 } }] },
  { id: 'crumple', blend: 2, face: 'pain', keys: [{ t: 0, p: { lean: 30, crouch: 0.4 } }, { t: 0.5, p: { lean: 40, crouch: 1 } }, { t: 1, p: { flip: 80, y: -0.5 } }] },
  { id: 'wallsplat', blend: 1, face: 'shock', keys: [{ t: 0, p: { lean: -14, msq: -0.1, rx: 0, ry: 1.6, rz: 0.6, lx: 0, ly: 1.6, lz: -0.6 } }, { t: 0.6, p: { lean: 8, crouch: 0.5 } }, { t: 1, p: { flip: 70, y: -0.5 } }] },
  { id: 'dizzy', loop: true, len: 50, face: 'dizzy', keys: [{ t: 0, p: { lean: -8, roll: 8, lx: 0.3, ly: 0.8, rx: 0.2, ry: 0.75 } }, { t: 0.5, p: { lean: 10, roll: -8, lx: 0.3, ly: 0.8, rx: 0.2, ry: 0.75 } }] },
  { id: 'throwing', keys: [{ t: 0, p: { rx: 0.7, ry: 1.1, rz: 0.2, lx: 0.7, ly: 1.1, lz: -0.2, lean: 12 } }, { t: 0.5, p: { rx: 0.3, ry: 1.8, lx: 0.3, ly: 1.8, lean: -14 } }, { t: 1, p: { rx: 0.7, ry: 0.5, lx: 0.7, ly: 0.5, lean: 30 }, e: 'in' }] },
  { id: 'thrown', blend: 2, face: 'shock', keys: [{ t: 0, p: { lean: -10 } }, { t: 0.5, p: { flip: -120 } }, { t: 1, p: { flip: -250 } }] },
  { id: 'parry', blend: 2, face: 'smug', keys: [{ t: 0, p: { lean: 4, lx: 0.55, ly: 1.2, lz: 0.05, lp: 90, rx: 0.45, ry: 1.1, rz: 0.2, rp: 90 } }] },
  { id: 'special', keys: [{ t: 0, p: {} }] },
  { id: 'ko', blend: 2, face: 'ko', keys: [{ t: 0, p: { flip: -88, y: -0.55, lean: -6, rx: 0.1, ry: 1.5, rz: 0.6 } }] },
  { id: 'win', loop: true, len: 46, face: 'grin', keys: [{ t: 0, p: { rx: 0.2, ry: 1.7, rz: 0.4, rp: 90, crouch: 0.4 } }, { t: 0.5, p: { rx: 0.2, ry: 1.9, rz: 0.4, rp: 90, by: 0.12 } }] },
  { id: 'intro', loop: true, len: 64, keys: [{ t: 0, p: {} }, { t: 0.5, p: { crouch: 0.28, ly: 1.08, ry: 0.93, lean: 9 } }] },
  { id: 'cine', keys: [{ t: 0, p: {} }] },
]);
