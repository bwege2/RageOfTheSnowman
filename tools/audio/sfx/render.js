// Renders one block of sounds to WAV masters in .work/sfx/wav and writes a partial manifest.
// usage: node render.js <block> [regex]
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, rng, peak, gain, db, trim, concat, fadeIn, fadeOut, isStereo, limit } from './lib/dsp.js';
import { setRms150 } from './lib/kit.js';
import { writeWav } from './lib/wav.js';

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(HERE, '../../..');
export const WORK = join(ROOT, '.work/sfx');
export const PRE = 0.15; // seconds of loop material repeated before and after a loop

const [blockName, filter] = process.argv.slice(2);
if (!blockName) { console.error('usage: node render.js <block> [regex]'); process.exit(1); }
const block = await import(`./blocks/${blockName}.js`);
const kind = block.kind ?? 'sfx';
const dir = kind === 'sfx' ? 'sfx' : kind === 'voice' ? 'voice' : 'ann';
mkdirSync(join(WORK, 'wav', dir), { recursive: true });
mkdirSync(join(WORK, 'man'), { recursive: true });
const manPath = join(WORK, 'man', blockName + '.json');
const man = filter && existsSync(manPath) ? JSON.parse(readFileSync(manPath, 'utf8')) : { kind, entries: {} };
const re = filter ? new RegExp(filter) : null;
const t0 = Date.now();

const both = (x, fn) => (isStereo(x) ? { l: fn(x.l), r: fn(x.r) } : fn(x));
const pk = (x) => (isStereo(x) ? Math.max(peak(x.l), peak(x.r)) : peak(x));

for (const [name, s] of Object.entries(block.sounds)) {
  if (re && !re.test(name)) continue;
  const n = s.n ?? 1, files = [], base = name.replace('/', '_');
  let loopLen = 0;
  for (let v = 0; v < n; v++) {
    let x = s.make(rng(`${name}#${v}`), v);
    if (s.loop) {
      // x is a seamless loop body: [tail][loop][head]
      const body = isStereo(x) ? x : { l: x, r: null };
      const wrap = (a) => { const p = Math.round(PRE * SR); return concat(a.slice(a.length - p), a, a.slice(0, p)); };
      loopLen = body.l.length / SR;
      x = body.r ? { l: wrap(body.l), r: wrap(body.r) } : wrap(body.l);
      const g = db(s.peak ?? -6) / (pk(x) || 1);
      x = both(x, (a) => gain(a, g));
    } else {
      if (isStereo(x)) {
        // trim both channels identically
        const m = new Float32Array(Math.max(x.l.length, x.r.length));
        for (let i = 0; i < m.length; i++) m[i] = Math.max(Math.abs(x.l[i] ?? 0), Math.abs(x.r[i] ?? 0));
        let a = 0, b = m.length; const p = peak(m);
        while (b > 1 && m[b - 1] < db(-60)) b--;
        while (a < b - 1 && m[a] < p * db(-42)) a++;
        x = { l: fadeOut(x.l.slice(a, b), 0.006), r: fadeOut(x.r.slice(a, b), 0.006) };
      } else if (s.trim !== false) x = trim(x, { maxLen: s.maxLen ?? 0, headDb: s.headDb ?? -42 });
      if (s.rms150 !== undefined && !isStereo(x)) x = setRms150(x, s.rms150, s.ceil ?? -1.5);
      else if (s.rms150 !== undefined) {
        const mono = new Float32Array(x.l.length); for (let i = 0; i < mono.length; i++) mono[i] = (x.l[i] + x.r[i]) / 2;
        // same gain on both channels, then limit each
        let g = 1;
        for (let k = 0; k < 8; k++) {
          const cur = setRmsProbe(both(x, (a) => limit(gain(a, g), s.ceil ?? -1.5, 30)));
          const d = s.rms150 - cur; if (Math.abs(d) < 0.25) break; g *= db(d);
        }
        x = both(x, (a) => limit(gain(a, g), s.ceil ?? -1.5, 30));
      } else if (s.peak !== undefined) { const g = db(s.peak) / (pk(x) || 1); x = both(x, (a) => gain(a, g)); }
      else if (pk(x) > db(-1.5)) { const g = db(-1.5) / pk(x); x = both(x, (a) => gain(a, g)); }
      if (s.softStart) x = both(x, (a) => fadeIn(a, s.softStart));
    }
    const fname = `${base}${n > 1 ? '_' + (v + 1) : ''}`;
    writeWav(join(WORK, 'wav', dir, fname + '.wav'), isStereo(x) ? [x.l, x.r] : [x]);
    files.push(`${dir}/${fname}.mp3`);
  }
  const e = { files };
  if (s.gain !== undefined) e.gain = s.gain;
  if (s.pitch !== undefined && kind !== 'ann') e.pitch = s.pitch;
  if (s.loop) { e.loop = true; e.loopStart = PRE; e.loopEnd = +(PRE + loopLen).toFixed(5); }
  man.entries[name] = e;
}
writeFileSync(manPath, JSON.stringify(man, null, 1));
console.log(`${blockName}: ${Object.keys(man.entries).length} entries, ${((Date.now() - t0) / 1000).toFixed(1)} s`);

function setRmsProbe(x) {
  const n = Math.round(0.15 * SR); let s = 0;
  for (let i = 0; i < Math.min(n, x.l.length); i++) { const v = (x.l[i] + x.r[i]) / 2; s += v * v; }
  return 20 * Math.log10(Math.sqrt(s / n) + 1e-9);
}
