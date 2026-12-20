// Contact sheet of spectrograms (log frequency). usage: node sheet.js out.png <seconds per tile> file-regex [cols]
import { readdirSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const WAV = join(ROOT, '.work/sfx/wav'), TMP = join(ROOT, '.work/sfx/tiles');
const [out, secs, pattern, colsArg] = process.argv.slice(2);
const re = new RegExp(pattern), files = [];
for (const d of ['sfx', 'voice', 'ann']) { try { for (const f of readdirSync(join(WAV, d)).sort()) if (re.test(`${d}/${f}`)) files.push([d, f]); } catch { /* */ } }
rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true });
const font = '/usr/share/fonts/liberation-sans-fonts/LiberationSans-Bold.ttf';
const W = 300, H = 170;
files.forEach(([d, f], i) => {
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(WAV, d, f), '-filter_complex',
    `[0:a]aformat=channel_layouts=mono,apad=whole_dur=${secs},atrim=0:${secs},showspectrumpic=s=${W}x${H}:legend=0:scale=log:fscale=log:drange=80:color=magma,drawtext=fontfile=${font}:text='${f.replace('.wav', '')}':fontcolor=white:fontsize=13:x=4:y=4:box=1:boxcolor=black@0.5`,
    '-frames:v', '1', join(TMP, `t${String(i).padStart(3, '0')}.png`)]);
});
const cols = +(colsArg ?? 6), rows = Math.ceil(files.length / cols);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(TMP, 't%03d.png'), '-vf', `tile=${cols}x${rows}:padding=3:color=white`, '-frames:v', '1', resolve(out)]);
console.log(`${files.length} tiles -> ${out}`);
