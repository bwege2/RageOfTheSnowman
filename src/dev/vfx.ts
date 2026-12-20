// Effect preview. Contact sheets: rows = effects, columns = frames after the spawn, each tile rendered with the game
// pipeline.   /dev/vfx.html?kinds=hit_light,hit_medium,hit_heavy+snow_burst&frames=1,2,4,8,12,20
//   kinds   comma list, "+" combines effects in one tile        loops=laser,flame   trails=plain,fire   words=BONK!,K.O.
//   frames  comma list of frame numbers                         scale dir angle y   parameters of the spawn
//   cols    tiles per row when only one kind/frame list         bg=hex, dist, tx, ty, grid=0 as in viewer.ts
//   atlas=1 shows the shape atlas                               live=1 plays the first kind in a loop
import * as THREE from 'three';
import { createViewer, params, num } from './viewer.ts';
import { placeholderBody } from './placeholder.ts';
import { applyPose } from '../render/rig.ts';
import { STAND, pose } from '../render/pose.ts';
import { createVfx, createTrail, KINDS } from '../assets/vfx/index.ts';
import { getAtlas } from '../assets/vfx/atlas.ts';
import { reseed } from '../assets/vfx/util.ts';
import type { LoopKind, VfxKind } from '../assets/contracts.ts';

const list = (k: string, d = '') => (params.get(k) ?? d).split(',').filter(Boolean);
const W = window as unknown as { __ready: boolean };

if (params.get('atlas')) {
  const a = getAtlas(), c = document.createElement('canvas'); c.width = a.w; c.height = a.h; c.style.cssText = 'width:100vw;background:#223';
  document.body.style.margin = '0'; document.body.append(c);
  const g = c.getContext('2d')!, im = g.createImageData(a.w, a.h);
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const i = (y * a.w + x) * 4, o = ((a.h - 1 - y) * a.w + x) * 4, edge = a.data[i] > 127, out = a.data[i] > 40, shade = a.data[i + 2] > 127, core = a.data[i + 1] > 115;
    const v = edge ? (core ? [255, 255, 255] : shade ? [70, 130, 190] : [120, 220, 255]) : out ? [10, 14, 50] : [40, 44, 70];
    im.data[o] = v[0]; im.data[o + 1] = v[1]; im.data[o + 2] = v[2]; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); W.__ready = true;
} else if (params.get('fight')) void fight();
else main();

/** Real fight (same parameters as fight.html: a, b, sa, sb, seed, dist, rage, stage) filmed as a contact sheet:
 *  film=20-60/4 or film=hit (the frames after the first hits; `after=1,3,6,12`), cols, cell. Events are logged. */
async function fight() {
  const [{ loadCore }, , { Cpu, STYLES }, { FightRunner }, { FightScene }, { Pipeline }, { buildDef, STARTER }, { IN }, { createWorld }] = await Promise.all([
    import('../assets/registry.ts'), import('../assets/anim/index.ts'), import('../game/ai.ts'), import('../game/fight.ts'), import('../render/fightScene.ts'), import('../render/pipeline.ts'),
    import('../sim/loadout.ts'), import('../sim/types.ts'), import('../sim/world.ts')]);
  type Any = any; // eslint-disable-line
  const parse = (t: string | null) => Object.fromEntries((t ?? '').split(',').filter(Boolean).map((x) => x.split(':')));
  const def = (t: string | null, name: string) => { const o = parse(t); return { d: buildDef(name, name, { ...STARTER, ...o } as Any, { extra: { costume: o.costume ?? null, boss: o.boss ?? null } } as Any), hp: o.hp ? Number(o.hp) : undefined }; };
  const script = (t: string) => { const ev = t.split(';').filter(Boolean).map((x) => { const [at, r] = x.split(':'), [b, n] = r.split('*'); return { at: Number(at), n: Number(n ?? 1), bits: b.split('+').reduce((v, k) => v | ((IN as Any)[k] ?? 0), 0) }; }); let tick = 0;
    return { next() { const q = tick++; return ev.reduce((v, e) => (q >= e.at && q < e.at + e.n ? v | e.bits : v), 0); } }; };
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#000';
  const canvas = document.createElement('canvas'); document.body.append(canvas);
  await loadCore();
  const pipeline = new Pipeline(canvas, 'high'), scene = new FightScene(pipeline);
  const a = def(params.get('a'), 'A'), b = def(params.get('b'), 'B'), seed = num('seed', 1);
  await scene.load([a.d, b.d], { stage: (params.get('stage') ?? 'training') as Any });
  const w = createWorld([a.d, b.d], { intro: 0 } as Any, seed, [{ hp: a.hp, rage: num('rage', 0) }, { hp: b.hp }] as Any);
  if (params.has('dist')) { w.f[0].x = -num('dist', 2) / 2; w.f[1].x = num('dist', 2) / 2; }
  const src = (k: string, i: 0 | 1) => (params.has(k) ? script(params.get(k)!) : new Cpu(i, num('level', 0.7), (STYLES as Any)[params.get('style') ?? 'balanced'], seed + i));
  const run = new FightRunner(w, scene, [src('sa', 0), src('sb', 1)] as Any);
  let tick = 0; const log: string[] = [], marks: number[] = [], want = (params.get('on') ?? 'hit').split(',');
  const ev = scene.event.bind(scene);
  scene.event = (e: Any, ww: Any) => { const name = `${e.e}${e.fx ? ':' + e.fx : ''}${e.s ? ':' + e.s : ''}${e.cue?.vfx ? ':' + e.cue.vfx : ''}${e.counter ? ':counter' + e.counter : ''}${e.perfect ? ':perfect' : ''}`; log.push(`${tick} ${name}`); if (want.some((k) => name.includes(k))) marks.push(tick); ev(e, ww); };
  const cols = num('cols', 4), cw = num('cell', 480), ch = Math.round((cw * 9) / 16);
  let film = (params.get('film') ?? 'hit').split(',').filter(Boolean).flatMap((x) => { const m = /^(\d+)-(\d+)\/(\d+)$/.exec(x); return m ? Array.from({ length: Math.floor((+m[2] - +m[1]) / +m[3]) + 1 }, (_, i) => +m[1] + i * +m[3]) : [Number(x)]; });
  const auto = params.get('film') === 'hit' || !params.has('film'), after = list('after', '1,3,6,12').map(Number), rows = num('rows', 4), skip = num('skip', 0);
  const sheet = document.createElement('canvas'); sheet.width = cols * cw; sheet.height = (auto ? rows : Math.ceil(film.length / cols)) * ch; sheet.style.cssText = 'position:fixed;left:0;top:0;z-index:9'; document.body.append(sheet);
  const c = sheet.getContext('2d')!; pipeline.resize(cw, ch); scene.camera.resize(16 / 9);
  const snap = (i: number, label: string) => { c.drawImage(canvas, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch); c.font = 'bold 13px sans-serif'; c.fillStyle = '#000a'; c.fillRect((i % cols) * cw, Math.floor(i / cols) * ch, c.measureText(label).width + 10, 18); c.fillStyle = '#fff'; c.fillText(label, (i % cols) * cw + 5, Math.floor(i / cols) * ch + 14); };
  let worst = 0, calls = 0;
  const step = () => { const t0 = performance.now(); run.frame(1 / 60); worst = Math.max(worst, performance.now() - t0); tick++; calls = Math.max(calls, pipeline.renderer.info.render.calls); };
  if (auto) {
    // film the frames after each marked event
    let i = 0, seen = 0, last = -99;
    while (i < rows * cols && tick < num('max', 3000)) {
      const n = marks.length; step();
      if (marks.length > n && tick - last > after[after.length - 1] + 2 && seen++ >= skip) { last = tick; const what = log[log.length - 1]; let k = 0; for (const f of after.slice(0, cols)) { while (k < f) { step(); k++; } snap(i++, `${what} +${f}`); } }
    }
  } else { film = film.sort((x, y) => x - y); for (const [i, f] of film.entries()) { while (tick < f) step(); snap(i, `${f}`); } }
  console.log(`fight: worst frame ${worst.toFixed(1)} ms, max draw calls ${calls}; events: ${log.slice(0, 60).join(', ')}`);
  run.paused = true; W.__ready = true;
}

function main() {
  const v = createViewer({ dist: 6.5, ty: 1.05 });
  const gl = v.pipeline.renderer.domElement;
  const A = placeholderBody(v.ctx), B = placeholderBody(v.ctx);
  v.scene.add(A.root, B.root);
  applyPose(A, pose({ lx: 0.98, ly: 1.12, lz: -0.05, lp: 5, twist: -50, lean: 16 }, STAND), { x: -0.75, y: 0, facing: 1, lift: 0, rolling: 0 });
  applyPose(B, pose({ lean: -14, hnod: -10, mx: -0.05 }, STAND), { x: 0.62, y: 0, facing: -1, lift: 0, rolling: 0 });
  const vfx = createVfx();
  v.scene.add(vfx.group);
  const trails = [createTrail(), createTrail()];
  for (const t of trails) v.scene.add(t.object);

  const kinds = list('kinds', params.get('kind') ?? ''), loops = list('loops'), trailStyles = list('trails'), wordList = list('words');
  const frames = list('frames', loops.length ? '10,20,30,31,45' : trailStyles.length ? '3,5,7,9,12' : wordList.length ? '1,2,4,8,20,36' : '1,2,4,8,12,20').map(Number);
  const o = { x: num('x', 0.2), y: num('y', 1.1), z: num('z', 0.35), dir: num('dir', 1), angle: num('angle', 0), scale: num('scale', 1) };
  type Row = { label: string; start(): void; step(f: number): void };
  const rows: Row[] = [];
  for (const k of kinds) rows.push({ label: k, start() { for (const p of k.split('+')) vfx.spawn(p as VfxKind, o); }, step() {} });
  for (const k of loops) {
    let l = vfx.loop(k as LoopKind);
    rows.push({ label: `loop ${k}`, start() { l = vfx.loop(k as LoopKind); }, step(f) {
      const body = k === 'dizzy' ? [-0.62, 1.78] : k === 'laser' || k === 'flame' ? [-0.3, 1.5] : k === 'parry_shield' ? [-0.25, 1.1] : k === 'burnout_steam' ? [-0.75, 1.7] : k === 'sparks' ? [0.2, 1.1] : [-0.75, 1.0];
      l.set(body[0], body[1], 1, Math.min(1, f / 14 + 0.3), k === 'laser' ? 0.9 + (f % 3) * 0.05 : undefined);
    } });
  }
  const hilt = new THREE.Vector3(), tip = new THREE.Vector3();
  for (const k of trailStyles) rows.push({ label: `trail ${k}`, start() { trails[0].clear(); trails[0].setStyle(k as 'plain'); }, step(f) {
    // a swing of about 250 degrees in 7 frames, then the weapon rests
    const a = 2.4 - Math.min(f, 7) / 7 * 4.4; hilt.set(-0.35 + Math.min(f, 7) * 0.05, 1.15, 0.35); tip.set(hilt.x + Math.cos(a) * 0.95, hilt.y + Math.sin(a) * 0.95, 0.35);
    trails[0].push(hilt, tip, f < 8, 1 / 60);
  } });
  for (const k of wordList) rows.push({ label: `word ${k}`, start() { vfx.word(k, { ...o, y: o.y + 0.45, z: 0.6 }); }, step() {} });
  if (!rows.length) rows.push({ label: 'hit_heavy', start() { vfx.spawn('hit_heavy', o); }, step() {} });

  const DT = 1 / 60;
  if (params.get('live')) {
    let n = 0;
    v.run((dt) => { if (n++ % 70 === 0) rows[0].start(); rows[0].step(n % 70); vfx.update(dt, v.camera); });
    return;
  }
  // one frame of warm-up so that shaders are compiled, then render every tile and copy it to a 2D canvas
  const cols = rows.length === 1 && frames.length > 4 ? Math.min(frames.length, num('cols', 3)) : frames.length;
  const tiles = rows.length === 1 ? frames.length : rows.length * frames.length, nrows = Math.ceil(tiles / cols);
  const tw = Math.floor(innerWidth / cols), th = Math.floor(innerHeight / nrows);
  const sheet = document.createElement('canvas'); sheet.width = innerWidth; sheet.height = innerHeight; sheet.style.cssText = 'position:fixed;inset:0;z-index:5';
  document.body.append(sheet);
  const g = sheet.getContext('2d')!;
  gl.style.width = `${tw}px`; gl.style.height = `${th}px`;
  v.pipeline.resize(tw, th); v.camera.aspect = tw / th; v.camera.updateProjectionMatrix();
  vfx.update(0, v.camera); v.pipeline.render(v.scene, v.camera, 0); vfx.update(0, v.camera); v.pipeline.render(v.scene, v.camera, 0);
  let worst = 0, calls = 0, i = 0;
  for (const r of rows) for (const f of frames) {
    vfx.clear(); for (const t of trails) t.clear(); reseed(7 + rows.indexOf(r));
    r.start();
    for (let k = 0; k <= f; k++) { r.step(k); const t0 = performance.now(); vfx.update(k === 0 ? 0 : DT, v.camera); worst = Math.max(worst, performance.now() - t0); }
    v.pipeline.render(v.scene, v.camera, f * DT);
    let mine = 0; vfx.group.traverse((m) => { if ((m as THREE.Mesh).isMesh && m.visible && (m as THREE.InstancedMesh).count !== 0) mine++; }); for (const t of trails) if (t.object.visible) mine++;
    calls = Math.max(calls, mine);
    const x = (i % cols) * tw, y = Math.floor(i / cols) * th; i++;
    g.drawImage(gl, 0, 0, gl.width, gl.height, x, y, tw, th);
    g.font = 'bold 13px sans-serif'; g.fillStyle = '#000a'; g.fillRect(x, y, g.measureText(`${r.label} f${f}`).width + 10, 18);
    g.fillStyle = '#fff'; g.fillText(`${r.label} f${f}`, x + 5, y + 13);
    g.strokeStyle = '#000'; g.strokeRect(x + 0.5, y + 0.5, tw, th);
  }
  console.log(`vfx: worst update ${worst.toFixed(2)} ms, draw calls of the effects at most ${calls}, ${KINDS.length} kinds`);
  W.__ready = true;
}
