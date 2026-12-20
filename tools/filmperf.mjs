#!/usr/bin/env node
// Does the picture stutter when a finishing film starts or ends? Longest frames around each of the ten films.
// Run it alone, anything else on the computer spoils the numbers:   node tools/filmperf.mjs [weapon,weapon]
import { chromium } from 'playwright-core'; import { mkdirSync, rmdirSync } from 'node:fs';
const list = (process.argv[2] ?? 'twig,bat,chainsaw,sword,pan,fish,cane,tree,glove,chicken').split(','); let lock = '';
while (!lock) { for (const l of ['.work/shot.lock0', '.work/shot.lock1']) { try { mkdirSync(l); lock = l; break; } catch { /* taken */ } } if (!lock) await new Promise((r) => setTimeout(r, 300)); }
process.on('exit', () => { try { rmdirSync(lock); } catch { /* gone */ } });
const b = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
try {
  for (const weapon of list) {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.goto(`${process.env.BASE ?? 'http://127.0.0.1:5199'}/dev/fight.html?a=armR:${weapon},armL:pan&b=base:wheels&rage=3000&sa=90:RG&sb=0:LA*0&stage=yard&dist=1.2`); await p.waitForFunction(() => globalThis.__ready === true, null, { timeout: 120000 });
    const r = await p.evaluate(() => new Promise((done) => {
      const w = globalThis.__world, seen = { before: [], flash: [], start: [], film: [], end: [] }; let last = performance.now(), phase = 'before', n = 0, late = 0; const t0 = last;
      const f = (now) => {
        const ms = now - last; last = now; seen[phase].push(ms);
        if (phase === 'before' && w.freeze > 0) phase = 'flash'; else if ((phase === 'before' || phase === 'flash') && w.cine) { phase = 'start'; n = 0; } else if (phase === 'start' && ++n > 12) phase = 'film'; else if ((phase === 'film' || phase === 'start') && !w.cine) { phase = 'end'; n = 0; } else if (phase === 'end' && ++late > 90) return finish();
        if (now - t0 > 40000) return finish(); requestAnimationFrame(f);
      };
      const finish = () => done(Object.fromEntries(Object.entries(seen).map(([k, v]) => { const s = [...v].sort((x, y) => y - x), at = s.length ? v.indexOf(s[0]) : -1; return [k, s.length ? `${s[0].toFixed(0)} ms (frame ${at} of ${v.length}), 2nd ${(s[1] ?? 0).toFixed(0)}, median ${s[Math.floor(s.length / 2)].toFixed(1)}` : 'never']; })));
      requestAnimationFrame(f);
    }));
    console.log(weapon.padEnd(9), JSON.stringify(r)); await p.close();
  }
} finally { await b.close(); }
process.exit(0);
