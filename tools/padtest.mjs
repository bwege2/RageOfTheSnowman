// A simulated gamepad plays from the title to the pause menu and tries every button:
//   node tools/shot.mjs --url '/?lang=en' --steps tools/padtest.mjs --out .work/x.png
export default async ({ page, shot, wait, log }) => {
  let bad = 0; const check = (n, ok, x = '') => { if (!ok) bad++; log(`${ok ? 'ok  ' : 'FAIL'} ${n} ${x}`); };
  await page.addInitScript(() => {
    const mk = () => ({ id: 'simulated', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: { playEffect: async () => { globalThis.__shook = (globalThis.__shook ?? 0) + 1; return 'complete'; } } });
    globalThis.__pad = mk(); navigator.getGamepads = () => [globalThis.__pad, null, null, null];
  });
  const base = new URL(page.url()).origin, set = (f, v) => page.evaluate(([f, v]) => { const p = globalThis.__pad; if (Array.isArray(v)) { p.axes[0] = v[0]; p.axes[1] = v[1]; } else { p.buttons[f].value = v; p.buttons[f].pressed = v >= 0.5; } }, [f, v]);
  const press = async (b, ms = 90, v = 1) => { await set(b, v); await wait(ms); await set(b, 0); await wait(60); }, push = async (x, y, ms = 90) => { await set(0, [x, y]); await wait(ms); await set(0, [0, 0]); await wait(60); };
  const scr = () => page.evaluate(() => [...document.querySelectorAll('.scr')].map((e) => e.className.replace('scr ', '')).join(' > ')), focus = () => page.evaluate(() => (document.querySelector('.is-focus')?.textContent ?? '').trim().slice(0, 40));
  const until = (f, a, ms = 15000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);

  // title, first start, main menu
  await page.goto(`${base}/?lang=en`, { waitUntil: 'load' }); await page.waitForSelector('.scr', { timeout: 60000 }); await wait(1500);
  const a = await scr(); await press(0); check('title: A goes on', await until((s) => ![...document.querySelectorAll('.scr')].map((e) => e.className.replace('scr ', '')).join(' > ').includes(s), 'title'), `${a} -> ${await scr()}`);
  await wait(1200); const f0 = await focus(); await push(0, 1); const f1 = await focus(); check('first start: the stick moves the choice', f0 !== f1, `"${f0}" -> "${f1}"`);

  // training room: what does every button do?
  await page.goto(`${base}/?go=training&lang=en`, { waitUntil: 'load' }); await until(() => globalThis.app?.mode?.w?.phase === 'fight' && !globalThis.app.busy, null, 60000); await wait(600);
  // everything the own fighter does within the next half second
  const watch = async (act) => {
    await page.evaluate(() => { const r = app.mode.run; globalThis.__seen = []; globalThis.__old ??= r.onTick; r.onTick = (w) => { globalThis.__old?.(w); const f = w.f[0], s = `${f.state}${f.slot && f.state === 'attack' ? `:${f.slot}` : ''}`; if (!globalThis.__seen.includes(s)) globalThis.__seen.push(s); }; });
    await act(); await wait(250); const s = await page.evaluate(() => globalThis.__seen); await until(() => ['idle', 'walkF', 'walkB'].includes(app.mode.w.f[0].state), null, 6000); await wait(150); return s.join(' ');
  };
  for (const [n, b, re, v] of [['X = left arm', 2, /stL/], ['Y = right arm', 3, /stH/], ['A = lower body', 0, /stB/], ['B = special', 1, /sp[A-Z]/], ['LB = throw', 4, /throw/i], ['RB = Snow Impact', 5, /impact/i], ['LT half pressed = parry', 6, /parry/i, 0.45], ['L3 = dash', 10, /dash/i], ['Back = taunt', 8, /taunt/i]]) { const s = await watch(() => press(b, 90, v ?? 1)); check(n, re.test(s), s); }
  for (const [n, x, y, re] of [['stick right = walk', 0.8, 0, /walkF/], ['stick left = walk back', -0.8, 0, /walkB/], ['stick down = crouch', 0, 0.9, /crouch/i], ['stick up = jump', 0, -0.9, /jump|air/i]]) { const s = await watch(() => push(x, y, 220)); check(n, re.test(s), s); }
  const cr = await watch(async () => { await set(0, [0, 0.9]); await wait(120); await press(3); await set(0, [0, 0]); }); check('down + Y = uppercut', /crH/.test(cr), cr);

  // pause and back: the button that closes the menu must not attack
  await press(9); check('Start opens the pause menu', await until(() => app.mode.paused && document.querySelectorAll('.scr').length > 1), await scr()); await wait(400); await shot('pad_pause');
  // the same with the keyboard: choose "continue" with J (left arm), after walking through the menu with W and S
  const s = await watch(async () => { await press(1); await until(() => !app.mode.paused, null, 3000); await wait(200); }); check('B closes it', await page.evaluate(() => !app.mode.paused), await scr()); check('... without an attack', !/attack/.test(s), s);
  await press(9); await until(() => app.mode.paused, null, 3000); await wait(350); const k = await watch(async () => { for (const c of ['KeyS', 'KeyW', 'KeyJ']) await page.keyboard.press(c, { delay: 70 }); await until(() => !app.mode.paused, null, 3000); await wait(250); });
  check('keyboard: J on "continue" does not attack or jump', await page.evaluate(() => !app.mode.paused) && !/attack|jump|air/.test(k), k); const k2 = await watch(() => page.keyboard.press('KeyJ', { delay: 70 })); check('keyboard: the next J does', /stL/.test(k2), k2);

  // a pad without the standard layout: directional pad as axes 6 and 7
  await page.evaluate(() => { const p = globalThis.__pad; p.mapping = ''; p.axes = [0, 0, -1, 0, 0, -1, 0, 0]; p.axes[6] = 1; }); await wait(250); const d = await page.evaluate(() => app.mode.w.f[0].state); await page.evaluate(() => { globalThis.__pad.axes[6] = 0; }); check('simple pad: directional pad walks', /walkF/.test(d), d);
  log(bad ? `${bad} problems` : 'gamepad ok');
};
