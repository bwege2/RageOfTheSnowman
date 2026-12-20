// Encodes the WAV masters to MP3 (parallel ffmpeg) and merges the partial manifests into public/audio/sfx.json.
// usage: node encode.js [--all]   (default: only masters that are newer than their MP3)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync, unlinkSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const WORK = join(ROOT, '.work/sfx'), OUT = join(ROOT, 'public/audio');
const all = process.argv.includes('--all');
const ORDER = ['hits', 'air_snow', 'system', 'announcer', 'voices', 'parts', 'move', 'crowd', 'comedy', 'ui'];

const manifest = { sfx: {}, voices: {}, announcer: {} };
const mans = readdirSync(join(WORK, 'man')).filter((f) => f.endsWith('.json'));
mans.sort((a, b) => ORDER.indexOf(a.replace('.json', '')) - ORDER.indexOf(b.replace('.json', '')));
for (const f of mans) {
  const m = JSON.parse(readFileSync(join(WORK, 'man', f), 'utf8'));
  for (const [name, e] of Object.entries(m.entries)) {
    if (m.kind === 'sfx') manifest.sfx[name] = e;
    else if (m.kind === 'ann') manifest.announcer[name] = e;
    else { const [set, line] = name.split('/'); (manifest.voices[set] ??= {})[line] = e; }
  }
}
const wanted = new Set();
for (const e of Object.values(manifest.sfx)) e.files.forEach((f) => wanted.add(f));
for (const e of Object.values(manifest.announcer)) e.files.forEach((f) => wanted.add(f));
for (const v of Object.values(manifest.voices)) for (const e of Object.values(v)) e.files.forEach((f) => wanted.add(f));

const jobs = [];
for (const f of wanted) {
  const wav = join(WORK, 'wav', f.replace(/\.mp3$/, '.wav')), mp3 = join(OUT, f);
  if (!existsSync(wav)) { console.error('missing master', wav); process.exitCode = 1; continue; }
  if (all || !existsSync(mp3) || statSync(mp3).mtimeMs < statSync(wav).mtimeMs) jobs.push([wav, mp3]);
}
for (const d of ['sfx', 'voice', 'ann']) {
  mkdirSync(join(OUT, d), { recursive: true });
  for (const f of readdirSync(join(OUT, d))) if (!wanted.has(`${d}/${f}`)) unlinkSync(join(OUT, d, f));
}
const run = ([wav, mp3]) => new Promise((res) => {
  const p = spawn('nice', ['-n', '5', 'ffmpeg', '-y', '-v', 'error', '-i', wav, '-c:a', 'libmp3lame', '-q:a', '4', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', mp3], { stdio: 'inherit' });
  p.on('exit', (c) => { if (c) { console.error('ffmpeg failed', wav); process.exitCode = 1; } res(); });
});
let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => { while (i < jobs.length) await run(jobs[i++]); }));
writeFileSync(join(OUT, 'sfx.json'), JSON.stringify(manifest));
let bytes = 0; for (const f of wanted) if (existsSync(join(OUT, f))) bytes += statSync(join(OUT, f)).size;
console.log(`encoded ${jobs.length}, manifest: ${Object.keys(manifest.sfx).length} sfx, ${Object.keys(manifest.voices).length} voice sets, ${Object.keys(manifest.announcer).length} announcer, ${wanted.size} files, ${(bytes / 1e6).toFixed(2)} MB`);
