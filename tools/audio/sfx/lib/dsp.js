// Offline DSP toolbox for the sound effects. Plain JavaScript, Float32Array in, Float32Array out.
// Everything is rendered at 44.1 kHz; the writer may decimate to 22.05 kHz for band-limited material.

export const SR = 44100;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- random

export function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Deterministic random generator (mulberry32) with a few helpers. */
export function rng(seed) {
  let a = (typeof seed === 'string' ? hash(seed) : seed) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.bi = () => f() * 2 - 1;
  f.int = (lo, hi) => Math.floor(f.range(lo, hi + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.vary = (x, pct) => x * (1 + pct * f.bi());
  f.gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += f(); return (s - 3) / 0.7071; };
  f.fork = (label) => rng(hash(label + ':' + (a >>> 0)));
  return f;
}

// ---------------------------------------------------------------- basics

export const sec = (s) => Math.max(1, Math.round(s * SR));
export const buf = (s) => new Float32Array(sec(s));
export const db = (d) => Math.pow(10, d / 20);
export const toDb = (g) => 20 * Math.log10(Math.max(g, 1e-9));
export const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const st = (semi) => Math.pow(2, semi / 12);

/** Parameter accessor: number, per-sample array or function of time in seconds. */
export function P(p) {
  if (typeof p === 'number') return () => p;
  if (typeof p === 'function') return (i) => p(i / SR);
  const last = p.length - 1;
  return (i) => p[i < last ? i : last];
}

export function peak(x) { let m = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } return m; }
export function rms(x) { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, x.length)); }

export function gain(x, g) { const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = x[i] * g; return o; }
export function mul(x, e) { const E = P(e); const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = x[i] * E(i); return o; }

/** Sum of layers. Each layer is an array or [array, gain, offsetSeconds]. */
export function mix(...layers) {
  let n = 0;
  const L = layers.filter(Boolean).map((l) => (Array.isArray(l) ? l : [l, 1, 0]));
  for (const [a, , off = 0] of L) n = Math.max(n, a.length + Math.round(off * SR));
  const o = new Float32Array(n);
  for (const [a, g = 1, off = 0] of L) {
    const s = Math.round(off * SR);
    for (let i = 0; i < a.length; i++) o[i + s] += a[i] * g;
  }
  return o;
}

export function concat(...parts) {
  let n = 0; for (const p of parts) n += p.length;
  const o = new Float32Array(n); let k = 0;
  for (const p of parts) { o.set(p, k); k += p.length; }
  return o;
}
export const silence = (s) => new Float32Array(Math.round(s * SR));
export function slice(x, a, b) { return x.slice(Math.round(a * SR), b === undefined ? x.length : Math.round(b * SR)); }
export function pad(x, s) { const o = new Float32Array(x.length + Math.round(s * SR)); o.set(x); return o; }
export function reverse(x) { return Float32Array.from(x).reverse(); }

export function normalize(x, peakDb = -1) {
  const p = peak(x); if (p < 1e-9) return x;
  return gain(x, db(peakDb) / p);
}

export function fadeIn(x, s, curve = 1) {
  const n = Math.min(x.length, Math.round(s * SR)); const o = Float32Array.from(x);
  for (let i = 0; i < n; i++) o[i] *= Math.pow(i / n, curve);
  return o;
}
export function fadeOut(x, s, curve = 1) {
  const n = Math.min(x.length, Math.round(s * SR)); const o = Float32Array.from(x);
  for (let i = 0; i < n; i++) o[x.length - 1 - i] *= Math.pow(i / n, curve);
  return o;
}

/** Cut the tail below `tailDb` (dBFS), fade the last milliseconds, optionally cut a silent head. */
export function trim(x, { tailDb = -60, fade = 0.006, head = true, headDb = -42, maxLen = 0 } = {}) {
  let a = 0, b = x.length;
  const th = db(tailDb);
  while (b > 1 && Math.abs(x[b - 1]) < th) b--;
  b = Math.min(x.length, b + Math.round(fade * SR));
  if (head) {
    const p = peak(x), hth = p * db(headDb);
    while (a < b - 1 && Math.abs(x[a]) < hth) a++;
    // step back to the previous zero crossing so that the start is not a step for soft sounds
    let k = a; const lim = Math.max(0, a - 64);
    while (k > lim && Math.sign(x[k - 1]) === Math.sign(x[a]) && Math.abs(x[k - 1]) > 1e-5) k--;
    a = k;
  }
  if (maxLen && b - a > maxLen * SR) b = a + Math.round(maxLen * SR);
  return fadeOut(x.slice(a, b), Math.min(fade, (b - a) / SR / 2), 1);
}

// ---------------------------------------------------------------- envelopes

/** Piecewise envelope. pts: [[timeSec, value, curve?], ...]; curve shapes the segment that ends in this point. */
export function env(n, pts) {
  const o = new Float32Array(n);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    while (k < pts.length - 1 && t >= pts[k + 1][0]) k++;
    if (t <= pts[0][0]) { o[i] = pts[0][1]; continue; }
    if (k >= pts.length - 1) { o[i] = pts[pts.length - 1][1]; continue; }
    const [t0, v0] = pts[k], [t1, v1, c = 1] = pts[k + 1];
    let u = (t - t0) / Math.max(1e-9, t1 - t0);
    if (c !== 1) u = Math.pow(u, c);
    o[i] = v0 + (v1 - v0) * u;
  }
  return o;
}

/** Exponential decay with optional linear attack (seconds). */
export function decay(n, tau, attack = 0) {
  const o = new Float32Array(n), an = attack * SR;
  for (let i = 0; i < n; i++) o[i] = (i < an ? i / an : 1) * Math.exp(-(i / SR) / tau);
  return o;
}

/** Frequency curve that falls (or rises) exponentially from f0 to f1 with time constant tau. */
export function sweep(n, f0, f1, tau) {
  const o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = f1 + (f0 - f1) * Math.exp(-(i / SR) / tau);
  return o;
}

/** Geometric glide from f0 to f1 over the whole buffer. */
export function glide(n, f0, f1, curve = 1) {
  const o = new Float32Array(n), r = Math.log(f1 / f0);
  for (let i = 0; i < n; i++) o[i] = f0 * Math.exp(r * Math.pow(i / Math.max(1, n - 1), curve));
  return o;
}

/** Smoothed random walk in -1..1, `rate` changes per second. */
export function wander(n, rate, r) {
  const o = new Float32Array(n);
  const step = Math.max(1, Math.round(SR / rate));
  let a = r.bi(), b = r.bi();
  for (let i = 0; i < n; i++) {
    const k = i % step;
    if (k === 0 && i > 0) { a = b; b = r.bi(); }
    const u = k / step, s = u * u * (3 - 2 * u);
    o[i] = a + (b - a) * s;
  }
  return o;
}

// ---------------------------------------------------------------- sources

function blep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}

/** Oscillator with per-sample frequency. shapes: sine, tri, saw, square, pulse. */
export function osc(n, freq, shape = 'sine', ph0 = 0, pw = 0.5) {
  const f = P(freq), W = P(pw), o = new Float32Array(n);
  let ph = ph0 - Math.floor(ph0);
  for (let i = 0; i < n; i++) {
    const dt = Math.min(0.49, Math.max(0, f(i)) / SR);
    let v;
    switch (shape) {
      case 'sine': v = Math.sin(TAU * ph); break;
      case 'tri': v = 4 * Math.abs(ph - 0.5) - 1; break;
      case 'saw': v = 2 * ph - 1 - blep(ph, dt); break;
      case 'square':
      case 'pulse': {
        const w = shape === 'square' ? 0.5 : W(i);
        let p2 = ph + 1 - w; p2 -= Math.floor(p2);
        v = (ph < w ? 1 : -1) + blep(ph, dt) - blep(p2, dt);
        break;
      }
      default: v = 0;
    }
    o[i] = v;
    ph += dt; if (ph >= 1) ph -= 1;
  }
  return o;
}

/** Two-operator FM: carrier fc, modulator fm, index (all parameters). */
export function fm(n, fc, fmod, index, ph0 = 0) {
  const C = P(fc), M = P(fmod), I = P(index), o = new Float32Array(n);
  let pc = ph0, pm = 0;
  for (let i = 0; i < n; i++) {
    o[i] = Math.sin(TAU * pc + I(i) * Math.sin(TAU * pm));
    pc += C(i) / SR; pm += M(i) / SR;
    if (pc > 1e6) pc -= 1e6;
  }
  return o;
}

export function white(n, r) { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = r() * 2 - 1; return o; }

export function pink(n, r) {
  const o = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    o[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return o;
}

export function brown(n, r) {
  const o = new Float32Array(n); let y = 0;
  for (let i = 0; i < n; i++) { y = 0.995 * y + (r() * 2 - 1) * 0.07; o[i] = y; }
  return o;
}

/** Random impulses (Poisson). `rate` in events per second (parameter), amplitude random with given spread. */
export function dust(n, rate, r, { bipolar = true, pow = 2 } = {}) {
  const R = P(rate), o = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (r() < R(i) / SR) { const a = Math.pow(r(), pow); o[i] = bipolar ? (r() < 0.5 ? -a : a) : a; }
  }
  return o;
}

/** Sum of exponentially decaying sine partials: [{f, tau, a, ph}] with optional pitch factor curve. */
export function modal(n, modes, pitch = 1) {
  const o = new Float32Array(n), Pp = P(pitch), constPitch = typeof pitch === 'number';
  for (const m of modes) {
    const a = m.a ?? 1, tau = m.tau ?? 0.1;
    let ph = m.ph ?? 0;
    if (constPitch) {
      const w = TAU * m.f * pitch / SR, k = Math.exp(-1 / (tau * SR));
      let e = a;
      for (let i = 0; i < n; i++) { o[i] += e * Math.sin(ph); ph += w; e *= k; if (e < 1e-6) break; }
    } else {
      const k = Math.exp(-1 / (tau * SR)); let e = a;
      for (let i = 0; i < n; i++) { o[i] += e * Math.sin(ph); ph += TAU * m.f * Pp(i) / SR; e *= k; if (e < 1e-6) break; }
    }
  }
  return o;
}

// ---------------------------------------------------------------- filters

function coeffs(type, f, q, g) {
  const w = TAU * clamp(f, 5, SR * 0.49) / SR, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * q);
  const A = Math.pow(10, g / 40);
  let b0, b1, b2, a0, a1, a2;
  switch (type) {
    case 'lp': b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
    case 'hp': b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
    case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
    case 'notch': b0 = 1; b1 = -2 * cs; b2 = 1; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
    case 'ap': b0 = 1 - al; b1 = -2 * cs; b2 = 1 + al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
    case 'peak': b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; break;
    case 'ls': {
      const s = 2 * Math.sqrt(A) * al;
      b0 = A * (A + 1 - (A - 1) * cs + s); b1 = 2 * A * (A - 1 - (A + 1) * cs); b2 = A * (A + 1 - (A - 1) * cs - s);
      a0 = A + 1 + (A - 1) * cs + s; a1 = -2 * (A - 1 + (A + 1) * cs); a2 = A + 1 + (A - 1) * cs - s; break;
    }
    case 'hs': {
      const s = 2 * Math.sqrt(A) * al;
      b0 = A * (A + 1 + (A - 1) * cs + s); b1 = -2 * A * (A - 1 + (A + 1) * cs); b2 = A * (A + 1 + (A - 1) * cs - s);
      a0 = A + 1 - (A - 1) * cs + s; a1 = 2 * (A - 1 - (A + 1) * cs); a2 = A + 1 - (A - 1) * cs - s; break;
    }
    default: throw new Error('filter type ' + type);
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}

/** Static biquad (RBJ). types: lp hp bp notch ap peak ls hs. */
export function biquad(x, type, f, q = 0.7071, g = 0) {
  const [b0, b1, b2, a1, a2] = coeffs(type, f, q, g);
  const o = new Float32Array(x.length);
  let z1 = 0, z2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = b0 * v + z1;
    z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y;
    o[i] = y;
  }
  return o;
}
export const lp = (x, f, q = 0.7071) => biquad(x, 'lp', f, q);
export const hp = (x, f, q = 0.7071) => biquad(x, 'hp', f, q);
export const bp = (x, f, q = 1) => biquad(x, 'bp', f, q);
export const peakEq = (x, f, g, q = 1) => biquad(x, 'peak', f, q, g);
export const loShelf = (x, f, g) => biquad(x, 'ls', f, 0.7071, g);
export const hiShelf = (x, f, g) => biquad(x, 'hs', f, 0.7071, g);
export const lp4 = (x, f) => lp(lp(x, f, 0.541), f, 1.307);
export const hp4 = (x, f) => hp(hp(x, f, 0.541), f, 1.307);

/** Chain of EQ steps: [['hp', 80], ['peak', 200, 3, 1], ['hs', 6000, -2], ...] */
export function eq(x, steps) {
  let y = x;
  for (const s of steps) {
    const [t, f, a, b] = s;
    if (t === 'lp' || t === 'hp' || t === 'bp' || t === 'notch') y = biquad(y, t, f, a ?? 0.7071);
    else if (t === 'peak') y = biquad(y, 'peak', f, b ?? 1, a);
    else if (t === 'ls' || t === 'hs') y = biquad(y, t, f, 0.7071, a);
    else if (t === 'lp4') y = lp4(y, f);
    else if (t === 'hp4') y = hp4(y, f);
  }
  return y;
}

/** State variable filter (TPT) with per-sample cutoff and Q. modes: lp hp bp (unity peak) notch. */
export function svf(x, freq, q = 1, mode = 'bp') {
  const F = P(freq), Q = P(q), o = new Float32Array(x.length);
  let ic1 = 0, ic2 = 0, lastF = -1, lastQ = -1, g = 0, k = 1, a1 = 0, a2 = 0, a3 = 0;
  const m = mode === 'lp' ? 0 : mode === 'hp' ? 1 : mode === 'bp' ? 2 : 3;
  for (let i = 0; i < x.length; i++) {
    const f = F(i), qq = Q(i);
    if (f !== lastF || qq !== lastQ) {
      lastF = f; lastQ = qq;
      g = Math.tan(Math.PI * clamp(f, 10, SR * 0.46) / SR); k = 1 / Math.max(0.05, qq);
      a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
    }
    const v0 = x[i], v3 = v0 - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
    o[i] = m === 0 ? v2 : m === 1 ? v0 - k * v1 - v2 : m === 2 ? k * v1 : v0 - k * v1;
  }
  return o;
}

export function dcBlock(x, f = 20) {
  const o = new Float32Array(x.length), R = 1 - TAU * f / SR;
  let px = 0, py = 0;
  for (let i = 0; i < x.length; i++) { py = x[i] - px + R * py; px = x[i]; o[i] = py; }
  return o;
}

/** Feedback comb with damping in the loop (Karplus style). delay in seconds (parameter). */
export function comb(x, delay, fb, damp = 0.2, extra = 0) {
  const D = P(delay), n = x.length + Math.round(extra * SR), o = new Float32Array(n);
  const N = 1 << 16, line = new Float32Array(N); let w = 0, lpS = 0;
  for (let i = 0; i < n; i++) {
    const d = clamp(D(i) * SR, 1, N - 4), rp = w - d, i0 = Math.floor(rp), fr = rp - i0;
    const a = line[(i0 + N) & (N - 1)], b = line[(i0 + 1 + N) & (N - 1)];
    const dl = a + (b - a) * fr;
    lpS = dl + (lpS - dl) * damp;
    const v = (i < x.length ? x[i] : 0) + lpS * fb;
    line[w] = v; o[i] = v; w = (w + 1) & (N - 1);
  }
  return o;
}

/** Plain delay with feedback, mixed on top of the dry signal. */
export function echo(x, time, fb = 0.3, wet = 0.4, extra = 0.3, dampHz = 4000) {
  const d = Math.round(time * SR), n = x.length + Math.round(extra * SR), o = new Float32Array(n);
  const line = new Float32Array(n + d + 1); const c = Math.exp(-TAU * dampHz / SR); let s = 0;
  for (let i = 0; i < n; i++) {
    const dry = i < x.length ? x[i] : 0;
    const dl = i >= d ? line[i - d] : 0;
    s = dl + (s - dl) * c;
    line[i] = dry + s * fb;
    o[i] = dry + s * wet;
  }
  return o;
}

// ---------------------------------------------------------------- reverb

const COMBS = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], APS = [556, 441, 341, 225];

function verbCore(x, n, room, damp, spread, scale) {
  const o = new Float32Array(n);
  for (const c0 of COMBS) {
    const len = Math.round((c0 + spread) * scale), line = new Float32Array(len); let k = 0, s = 0;
    for (let i = 0; i < n; i++) {
      const y = line[k]; s = y * (1 - damp) + s * damp;
      line[k] = (i < x.length ? x[i] : 0) + s * room;
      o[i] += y; if (++k >= len) k = 0;
    }
  }
  for (const a0 of APS) {
    const len = Math.round((a0 + spread) * scale), line = new Float32Array(len); let k = 0;
    for (let i = 0; i < n; i++) {
      const b = line[k], v = o[i];
      o[i] = b - v; line[k] = v + b * 0.5; if (++k >= len) k = 0;
    }
  }
  return o;
}

/**
 * Freeverb style reverb. size 0..1 (decay), damp 0..1, wet/dry gains, pre-delay seconds, tail seconds added.
 * scale changes the room dimensions (0.4 = small box, 1 = hall). Returns mono, or {l, r} when stereo is set.
 */
export function reverb(x, { size = 0.5, damp = 0.5, wet = 0.2, dry = 1, pre = 0, tail = 0.5, scale = 1, lpHz = 0, hpHz = 0, stereo = false } = {}) {
  const n = x.length + Math.round((tail + pre) * SR);
  const room = 0.7 + 0.28 * size, pd = Math.round(pre * SR);
  let src = x;
  if (hpHz) src = hp(src, hpHz);
  if (lpHz) src = lp(src, lpHz);
  const input = new Float32Array(src.length + pd);
  for (let i = 0; i < src.length; i++) input[i + pd] = src[i] * 0.015;
  const run = (spread) => {
    const w = verbCore(input, n, room, damp * 0.4, spread, scale);
    const o = new Float32Array(n);
    for (let i = 0; i < n; i++) o[i] = (i < x.length ? x[i] * dry : 0) + w[i] * wet * 8;
    return o;
  };
  if (!stereo) return run(0);
  return { l: run(0), r: run(23) };
}

// ---------------------------------------------------------------- dynamics and distortion

/** tanh saturation. amount about 1 (gentle) .. 8 (heavy); output is level-compensated for small signals. */
export function sat(x, amount = 2, bias = 0) {
  const o = new Float32Array(x.length), nrm = 1 / Math.tanh(amount), b0 = Math.tanh(bias * amount);
  for (let i = 0; i < x.length; i++) o[i] = (Math.tanh((x[i] + bias) * amount) - b0) * nrm;
  return o;
}
export function hardclip(x, level = 0.5) { const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = clamp(x[i], -level, level) / level; return o; }
export function fold(x, amount = 2) { const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = Math.sin(x[i] * amount * Math.PI / 2); return o; }

export function bitcrush(x, bits = 8, hold = 1) {
  const o = new Float32Array(x.length), q = Math.pow(2, bits - 1); let h = 0;
  for (let i = 0; i < x.length; i++) { if (i % hold === 0) h = Math.round(x[i] * q) / q; o[i] = h; }
  return o;
}

/** Adds harmonics of the low band (below `split`) into `lo`..`hi` so that thumps read on small speakers. */
export function exciter(x, { split = 130, lo = 140, hi = 420, amount = 0.5, driveAmt = 6 } = {}) {
  const low = lp4(x, split), p = peak(low) || 1;
  const o = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const v = low[i] / p;
    o[i] = Math.tanh(v * driveAmt) + 0.5 * Math.abs(Math.tanh(v * driveAmt)); // odd and even harmonics
  }
  const h = lp(hp(hp(o, lo), lo), hi);
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = x[i] + h[i] * p * amount;
  return out;
}

/** Feed-forward compressor with peak detector. Times in seconds. */
export function compress(x, { thresh = -18, ratio = 4, att = 0.003, rel = 0.08, makeup = 0, knee = 6 } = {}) {
  const o = new Float32Array(x.length), ca = Math.exp(-1 / (att * SR)), cr = Math.exp(-1 / (rel * SR));
  let e = 0; const mk = db(makeup);
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    e = a > e ? a + (e - a) * ca : a + (e - a) * cr;
    const lv = toDb(e), over = lv - thresh;
    let gr = 0;
    if (over > knee / 2) gr = over * (1 - 1 / ratio);
    else if (over > -knee / 2) { const u = over + knee / 2; gr = (1 - 1 / ratio) * u * u / (2 * knee); }
    o[i] = x[i] * db(-gr) * mk;
  }
  return o;
}

/** Offline look-ahead limiter without latency. */
export function limit(x, ceilDb = -1, relMs = 40, laMs = 1.2) {
  const n = x.length, c = db(ceilDb), L = Math.max(1, Math.round(laMs * SR / 1000));
  const need = new Float32Array(n);
  let any = false;
  for (let i = 0; i < n; i++) { const a = Math.abs(x[i]); need[i] = a > c ? c / a : 1; if (a > c) any = true; }
  if (!any) return Float32Array.from(x);
  // minimum over [i, i + L]
  const mn = new Float32Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let m = need[i]; const e = Math.min(n - 1, i + L);
    for (let k = i + 1; k <= e; k++) if (need[k] < m) m = need[k];
    mn[i] = m;
  }
  // release
  const cr = Math.exp(-1 / (relMs * SR / 1000)); let g = mn[0];
  for (let i = 0; i < n; i++) { g = mn[i] < g ? mn[i] : mn[i] + (g - mn[i]) * cr; mn[i] = g; }
  // minimum again so that the smoothing below can never exceed the needed gain
  const o = new Float32Array(n);
  let acc = 0; const win = L;
  const sm = new Float32Array(n);
  for (let i = 0; i < n + win; i++) {
    acc += i < n ? mn[i] : mn[n - 1];
    if (i >= win) { acc -= mn[i - win]; }
    const idx = i - win + 1;
    if (idx >= 0 && idx < n) sm[idx] = acc / Math.min(win, i + 1);
  }
  for (let i = 0; i < n; i++) o[i] = clamp(x[i] * Math.min(sm[i], need[i]), -c, c);
  return o;
}

/** Glue for one-shots: saturate, add low harmonics, limit, normalise. */
export function master(x, { drive = 1.5, exc = 0, peakDb = -1, ceil = -1, pre = 1, hpHz = 28 } = {}) {
  let y = hpHz ? dcBlock(x, hpHz) : x;
  const p = peak(y) || 1;
  y = gain(y, pre / p);
  if (exc > 0) y = exciter(y, { amount: exc });
  if (drive > 0) y = sat(y, drive);
  y = limit(gain(y, 1 / (peak(y) || 1) * db(3)), ceil);
  return normalize(y, peakDb);
}

// ---------------------------------------------------------------- time and pitch

/** Read `x` at variable speed (parameter, 1 = original). Hermite interpolation. Output has n samples (or until the source ends). */
export function varispeed(x, speed, n = 0) {
  const S = P(speed), out = [];
  let pos = 0; const N = x.length;
  const max = n || N * 8;
  const at = (k) => (k < 0 ? x[0] : k >= N ? 0 : x[k]);
  for (let i = 0; i < max; i++) {
    if (pos >= N - 1 || pos < 0) break;
    const i0 = Math.floor(pos), fr = pos - i0;
    const xm = at(i0 - 1), x0 = at(i0), x1 = at(i0 + 1), x2 = at(i0 + 2);
    const c1 = 0.5 * (x1 - xm), c2 = xm - 2.5 * x0 + 2 * x1 - 0.5 * x2, c3 = 0.5 * (x2 - xm) + 1.5 * (x0 - x1);
    out.push(((c3 * fr + c2) * fr + c1) * fr + x0);
    pos += S(i);
  }
  return Float32Array.from(out);
}

/** Constant-speed resampling (speed > 1: shorter and higher). Band-limits before speeding up. */
export function resample(x, speed) {
  let src = x;
  if (speed > 1.02) src = lp4(lp4(x, 0.45 * SR / speed), 0.47 * SR / speed);
  const n = Math.floor((x.length - 1) / speed), o = new Float32Array(n), N = x.length;
  const at = (k) => (k < 0 ? src[0] : k >= N ? 0 : src[k]);
  for (let i = 0; i < n; i++) {
    const pos = i * speed, i0 = Math.floor(pos), fr = pos - i0;
    const xm = at(i0 - 1), x0 = at(i0), x1 = at(i0 + 1), x2 = at(i0 + 2);
    const c1 = 0.5 * (x1 - xm), c2 = xm - 2.5 * x0 + 2 * x1 - 0.5 * x2, c3 = 0.5 * (x2 - xm) + 1.5 * (x0 - x1);
    o[i] = ((c3 * fr + c2) * fr + c1) * fr + x0;
  }
  return o;
}

let HB = null;
function halfband() {
  if (HB) return HB;
  const M = 95, h = new Float64Array(M), c = (M - 1) / 2;
  for (let i = 0; i < M; i++) {
    const k = i - c, s = k === 0 ? 0.5 : Math.sin(Math.PI * k * 0.5) / (Math.PI * k);
    const w = 0.42 - 0.5 * Math.cos(TAU * i / (M - 1)) + 0.08 * Math.cos(2 * TAU * i / (M - 1));
    h[i] = s * w * 0.96; // cutoff slightly below a quarter of the rate
  }
  let sum = 0; for (const v of h) sum += v; for (let i = 0; i < M; i++) h[i] /= sum;
  HB = h; return h;
}
function fir(x, h) {
  const n = x.length, M = h.length, c = (M - 1) >> 1, o = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0; const a = Math.max(0, i + c - (n - 1)), b = Math.min(M - 1, i + c);
    for (let k = a; k <= b; k++) s += h[k] * x[i + c - k];
    o[i] = s;
  }
  return o;
}
/** Halve the sample rate (for 22.05 kHz files). */
export function decimate2(x) {
  const f = fir(x, halfband()), o = new Float32Array(Math.ceil(x.length / 2));
  for (let i = 0; i < o.length; i++) o[i] = f[i * 2];
  return o;
}
/** Double the sample rate (espeak delivers 22.05 kHz). */
export function upsample2(x) {
  const z = new Float32Array(x.length * 2);
  for (let i = 0; i < x.length; i++) z[i * 2] = x[i] * 2;
  return fir(z, halfband());
}

/**
 * WSOLA time stretch that keeps pitch and formants. `stretch` is a number or a function of the input time in
 * seconds (2 = twice as long).
 */
export function wsola(x, stretch, winSec = 0.028, seekSec = 0.011) {
  const N = Math.round(winSec * SR) & ~1, Hs = N >> 1, S = Math.round(seekSec * SR);
  const St = typeof stretch === 'function' ? stretch : () => stretch;
  const w = new Float32Array(N); for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(TAU * i / N);
  const out = []; const len = x.length;
  const at = (k) => (k >= 0 && k < len ? x[k] : 0);
  let apos = 0, last = -1, k = 0;
  const acc = new Float32Array(Math.ceil(len * 8) + N * 2); let outLen = 0;
  while (apos < len - 1 && k * Hs + N < acc.length) {
    let sel = Math.round(apos);
    if (last >= 0) {
      const tpl = last + Hs; let best = -Infinity, bd = 0;
      for (let d = -S; d <= S; d += 2) {
        let c = 0, e = 0; const b = sel + d;
        for (let j = 0; j < N; j += 3) { const v = at(b + j); c += v * at(tpl + j); e += v * v; }
        const score = c / Math.sqrt(e + 1e-6);
        if (score > best) { best = score; bd = d; }
      }
      sel += bd;
    }
    const o0 = k * Hs;
    for (let j = 0; j < N; j++) acc[o0 + j] += at(sel + j) * w[j];
    outLen = o0 + N; last = sel; k++;
    apos += Hs / Math.max(0.05, St(apos / SR));
  }
  void out;
  return acc.slice(0, outLen);
}

/** Pitch shift by `ratio` that keeps the duration (formants move with the pitch). */
export function pitchShift(x, ratio) {
  if (Math.abs(ratio - 1) < 1e-3) return Float32Array.from(x);
  const y = resample(wsola(x, ratio), ratio);
  const o = new Float32Array(x.length); o.set(y.subarray(0, Math.min(y.length, x.length)));
  return o;
}

/** Make a buffer loop seamlessly: the tail is crossfaded into the head (equal power). Result is shorter by xf. */
export function loopify(x, xf = 0.25, equalPower = true) {
  const m = Math.min(Math.round(xf * SR), x.length >> 1), n = x.length - m, o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = x[i];
  for (let i = 0; i < m; i++) {
    const u = i / m;
    const a = equalPower ? Math.sin(u * Math.PI / 2) : u, b = equalPower ? Math.cos(u * Math.PI / 2) : 1 - u;
    o[i] = x[i] * a + x[n + i] * b;
  }
  return o;
}

// ---------------------------------------------------------------- modulation effects

export function ringmod(x, freq, depth = 1) {
  const F = P(freq), o = new Float32Array(x.length); let ph = 0;
  for (let i = 0; i < x.length; i++) { o[i] = x[i] * (1 - depth + depth * Math.sin(TAU * ph)); ph += F(i) / SR; }
  return o;
}

export function tremolo(x, rate, depth = 0.5, ph0 = 0) {
  const F = P(rate), D = P(depth), o = new Float32Array(x.length); let ph = ph0;
  for (let i = 0; i < x.length; i++) { o[i] = x[i] * (1 - D(i) * (0.5 - 0.5 * Math.cos(TAU * ph))); ph += F(i) / SR; }
  return o;
}

/** Modulated delay mixed with the dry signal: chorus, doubler, flanger. Times in milliseconds. */
export function chorus(x, { delay = 18, depth = 3, rate = 0.8, wet = 0.5, dry = 1, fb = 0, ph = 0 } = {}) {
  const n = x.length, o = new Float32Array(n), N = 8192, line = new Float32Array(N); let w = 0;
  for (let i = 0; i < n; i++) {
    const d = (delay + depth * Math.sin(TAU * (rate * i / SR + ph))) * SR / 1000;
    const rp = w - Math.max(1, d), i0 = Math.floor(rp), fr = rp - i0;
    const a = line[(i0 + N) & (N - 1)], b = line[(i0 + 1 + N) & (N - 1)], dl = a + (b - a) * fr;
    line[w] = x[i] + dl * fb; w = (w + 1) & (N - 1);
    o[i] = x[i] * dry + dl * wet;
  }
  return o;
}

/** Repeats a slice (stutter / buffer glitch). */
export function stutter(x, at, len, times) {
  const a = Math.round(at * SR), l = Math.round(len * SR), piece = fadeOut(fadeIn(x.slice(a, a + l), 0.002), 0.002);
  const parts = [x.slice(0, a)];
  for (let i = 0; i < times; i++) parts.push(piece);
  parts.push(x.slice(a + l));
  return concat(...parts);
}

// ---------------------------------------------------------------- stereo

export const isStereo = (x) => x && !(x instanceof Float32Array) && x.l && x.r;
export function widen(x, r, { delayMs = 11, amount = 0.35 } = {}) {
  // decorrelated sides from two different all-pass delays, mono compatible
  const d1 = Math.round(delayMs * SR / 1000), d2 = Math.round(delayMs * 1.37 * SR / 1000);
  const l = new Float32Array(x.length), rr = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const a = i >= d1 ? x[i - d1] : 0, b = i >= d2 ? x[i - d2] : 0;
    l[i] = x[i] + amount * (a - b * 0.6); rr[i] = x[i] + amount * (b - a * 0.6);
  }
  void r;
  return { l, r: rr };
}
export function mapStereo(s, fn) { return { l: fn(s.l), r: fn(s.r) }; }
export function stereoPeak(s) { return Math.max(peak(s.l), peak(s.r)); }

// ---------------------------------------------------------------- FFT (analysis)

export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

/** Magnitude spectrum of a windowed frame of size n (power of two) starting at `start`. */
export function spectrum(x, start, n) {
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) { const k = start + i; re[i] = (k >= 0 && k < x.length ? x[k] : 0) * (0.5 - 0.5 * Math.cos(TAU * i / n)); }
  fft(re, im);
  const m = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) m[i] = Math.hypot(re[i], im[i]);
  return m;
}
