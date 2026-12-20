// "Look at My Pylon": the game and pylon, 66 seconds. Song from 1:04 on, 143.15 beats per minute.
import * as THREE from 'three';
import { PAL } from '../assets/mat.ts';
import { buildHat } from '../assets/registry.ts';
import { makeCtx } from '../assets/mat.ts';
import { actor, black, dance, ease, foe, logo, me, mix, pose, slam, text, type Cam, type Film, type Live, type Shot } from './promo-kit.ts';

const BAR = 240 / 143.15, B = (n: number) => 0.148 + BAR * n - 64, beat = BAR / 4;
const YEL = '#ffe100', ORA = '#ff7a1e', ICE = '#8fe3ff';
const hero = me({ armL: 'twig', armR: 'twig' }), gang = ['karen', 'chad', 'dennis', 'nils', 'harry', 'frostine', 'bernd', 'sloppy', 'klaus', 'paul'];
const hide = (l: Live) => l.scene.views.forEach((v) => { v.override = { visible: false }; });
const orbit = (o: Cam, d: Cam) => (l: Live): Cam => { const t = l.f / l.n; return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, (v as number) + ((d as Record<string, number>)[k] ?? 0) * t])) as Cam; };
const song = (s: string, p: number, n: number) => text(s, { y: 88, size: 7, rot: 0, scale: Math.min(1, slam(p, 5)), op: p > n - 3 ? 0.4 : 1 });
const term = (cmd: string, note: string, p: number) => { const typed = cmd.slice(0, Math.max(0, Math.floor(p / 1.6))), ok = p > cmd.length * 1.6 + 6; return `<div style="position:absolute;left:5%;top:9%;background:#0b0f1fee;border:.45vh solid #15161c;box-shadow:0 0 0 .4vh #eefaff,1.2vh 1.4vh 0 .4vh rgba(6,8,20,.7);padding:2.2vh 3.4vh;font:700 5.4vh/1.35 monospace;color:#eefaff;transform:rotate(-1.5deg)"><span style="color:${ORA}">$</span> ${typed}${ok ? '' : '<span style="background:#eefaff">&nbsp;</span>'}<div style="font:700 3.5vh/1.3 'Barlow Condensed';color:${ok ? '#4be07a' : 'transparent'}">✔ ${note}</div></div>`; };
/** a traffic cone that nobody wears */
const prop = (l: Live, s: number, x = 0, z = 0) => { const h = buildHat(makeCtx(PAL.p1), 'cone').object, g = new THREE.Group(); h.children[0].rotation.set(0, 0, 0); const b = new THREE.Box3().setFromObject(h); h.position.y -= b.min.y; g.add(h); g.scale.setScalar(s); g.position.set(x, 0, z); g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); l.scene.scene.add(g); l.props.cone = g; return g; };
/** everybody behind each other on the dance floor */
const party = (ids: string[], o: Partial<Shot> & { at: number; to: number }, cam: (l: Live) => Cam, d: { still?: boolean; from?: number } = {}): Shot => ({
  stage: 'yard', still: true, who: [hero, foe(ids[0])], extras: ids.slice(1).map((i) => ({ def: foe(i), cone: !d.still })), cones: !d.still, cam,
  pose: (l) => {
    const ph = (l.f / 60 + o.at - (d.from ?? o.at)) / beat, all = [l.scene.views[1], ...l.extras];
    actor(l.scene.views[0], { x: 0, z: 0.75, facing: 1, face: d.still ? 'sad' : 'grin', pose: d.still ? pose({ twist: -70, hturn: 30, hnod: 16, lean: 4, ly: 0.7, ry: 0.7, lp: -40, rp: -40 }) : dance(ph, 0, 0) });
    all.forEach((v, i) => { const row = i < 4 ? 0 : 1, k = row ? i - 4 : i, n = row ? all.length - 4 : Math.min(4, all.length), x = row ? (k - (n - 1) / 2) * 1.55 : [-2.5, -1.25, 1.25, 2.5][k]; actor(v, { x, z: row ? -1.5 : -0.25, facing: x > 0 ? -1 : 1, face: d.still ? 'sad' : 'grin', pose: d.still ? pose({ twist: -60, hturn: 30, hnod: 18, ly: 0.7, ry: 0.7, lp: -40, rp: -40 }) : dance(ph, i + 1) }); });
  }, ...o,
});
const PUSH: [number, number, Partial<Shot>][] = (() => {
  const A = (o: object, b: string, a: string, stage: string, x: Partial<Shot> = {}): Partial<Shot> => ({ who: [me(o as never), foe(b)], a, stage: stage as never, dist: 1.3, ...x });
  const list = [
    A({ armR: 'glove' }, 'karen', '40:SP+R', 'market', { dist: 3 }), A({ armR: 'tree' }, 'chad', '40:RA', 'yard'), A({ armR: 'bat' }, 'paul', '40:SP+R', 'summit'),
    A({ armR: 'fish' }, 'nils', '40:RA+R', 'market'), A({ armR: 'pan' }, 'harry', '40:RA+R', 'factory'), A({ armR: 'chicken' }, 'bernd', '40:RA', 'yard'), A({ armR: 'cane' }, 'frostine', '40:RA+R', 'summit'),
    A({ back: 'rocket' }, 'dennis', '40:SP+D', 'market'), A({ head: 'pot' }, 'klaus', '40:SP', 'summit'), A({ armR: 'sword' }, 'steve', '40:RA+R', 'basement'), A({ base: 'tracks' }, 'santa', '40:IM', 'factory', { dist: 1.8 }),
  ];
  const cuts = [B(53), B(54), B(54) + 2 * beat, B(55), B(55) + beat, B(55) + 2 * beat, B(55) + 3 * beat, B(56), B(56) + beat, B(56) + 2 * beat, B(56) + 3 * beat, B(57)];
  return list.map((s, i) => [cuts[i], cuts[i + 1], s]);
})();

export function filmPylon(): Film {
  const shots: Shot[] = [
    { // a lonely traffic cone
      at: 0, to: 4.35, stage: 'yard', still: true, who: [hero, foe('paul')], setup: (l) => { hide(l); prop(l, 2); },
      cam: orbit({ x: 0, y: 0.62, dist: 5.2, yaw: -14, pitch: 5, fov: 30 }, { dist: -2, yaw: 14, y: -0.05 }),
      over: (p) => black(1 - p / 30) + (p > 36 ? text('This is a pylon.', { y: 16, size: 10, rot: 0 }) : '') + (p > 138 ? text('Every game jam needs one.', { y: 27, size: 6, rot: 0, color: YEL }) : ''),
    },
    { // now he wears it on his head
      at: 4.35, to: 7.65, stage: 'yard', still: true, who: [me({ hat: 'none' }), foe('paul')], setup: (l) => { hide(l); prop(l, 1); },
      pose: (l) => {
        const land = 108, f = l.f, v = l.scene.views[0], sq = f < land ? 0 : Math.exp(-(f - land) / 9) * Math.cos((f - land) / 2.6);
        actor(v, { x: 0, z: 0, facing: 1, face: f < land ? 'neutral' : f < land + 28 ? 'shock' : 'smug', pose: pose({ twist: -64, hturn: 46, hnod: f < land ? -9 * ease((f - 60) / 20) : 4 * sq, hsq: 0.22 * sq, crouch: 0.1 + 0.4 * Math.max(0, sq), ly: 0.82, ry: 0.8, lp: -30, rp: -30, lx: 0.4, rx: 0.2 }) });
        const c = l.props.cone;
        if (f < land) { const t = Math.min(1, f / land); c.visible = f > 30; c.position.set(v.headPos.x, v.headPos.y + 0.16 + 5 * (1 - t * t), v.headPos.z); c.rotation.set(0.4 * (1 - t), f * 0.12, 0.5 * (1 - t)); }
        if (f === land) { c.removeFromParent(); v.equip(me()); l.scene.vfx.spawn('snow_burst', { x: v.headPos.x, y: v.headPos.y + 0.25, z: 0.3, dir: 1, angle: 1.5, scale: 1 }); }
      },
      cam: orbit({ x: 0, y: 1.35, dist: 3.5, yaw: 12, pitch: 3, fov: 30 }, { dist: -0.75, yaw: -20, y: 0.15 }), over: (p, n) => song('Now he wears it on his head', p - 4, n),
    },
    { // safety first
      at: 7.65, to: B(45), stage: 'market', who: [hero, foe('karen', { armR: 'glove' })], b: '190:SP+L', dist: 3.1, beat: { e: 'hit', lead: 146 },
      cam: (l) => { const t = ease(l.f / 130), hit = l.f > 144; return { x: mix(-1.1, -0.2, hit ? 1 : t), y: 1.2, dist: mix(4.1, 5.6, hit ? 1 : t * 0.5), yaw: 6, pitch: 2, fov: 32 }; },
      over: (p, n) => song('“It’s for safety,” so he said', p - 4, n) + (p > 60 ? text('Safety first', { x: 33, y: 20, size: 9, rot: p > 146 ? -38 : -6, box: ORA, scale: slam(p - 60), op: p > 190 ? 0 : 1 }) : ''),
    },
    party(['karen', 'chad', 'dennis', 'nils', 'harry', 'bernd', 'frostine'], { // the whole street waits
      at: B(45), to: B(47), stage: 'market', cones: false, extras: ['chad', 'dennis', 'nils', 'harry', 'bernd', 'frostine'].map((i) => ({ def: foe(i) })),
      pose: (l) => {
        const ph = l.f / 60 / beat, k = Math.abs(Math.sin(Math.PI * ph)); actor(l.scene.views[0], { x: -1.5, z: 0.2, facing: 1, face: 'smug', pose: pose({ twist: -50, hturn: 40, hnod: -4, ly: 0.82, ry: 0.8, lp: -30, rp: -30, crouch: 0.1 + 0.05 * k }) });
        [l.scene.views[1], ...l.extras].forEach((v, i) => actor(v, { x: 0.05 + i * 1.12, z: (i % 2 ? -0.55 : 0.1), facing: -1, face: 'angry', pose: pose({ lean: 12 + 9 * Math.abs(Math.sin(Math.PI * ph + i)), ly: i % 2 ? 1.75 : 1.1, ry: i % 2 ? 1.1 : 1.7, crouch: 0.25 * Math.abs(Math.cos(Math.PI * ph + i)) }) }));
        if (l.f % 25 === 2) l.scene.vfx.word(['HONK!', 'MOVE!', 'HEY!', 'HONK!'][Math.floor(l.f / 25) % 4], { x: 0.4 + (Math.floor(l.f / 25) * 1.7) % 4.2, y: 2.35, z: 0.7, dir: 1, scale: 0.8 });
      },
      over: (p, n) => song('Stands out there in snow and sleet', p - 4, n),
    }, orbit({ x: -0.9, y: 1.1, dist: 4.3, yaw: 18, pitch: 3, fov: 34 }, { x: 2.4, dist: 2.1, yaw: -14 })),
    { at: B(47), to: B(48), stage: 'market', who: [hero, foe('chad', { armR: 'chainsaw' })], a: '30:L*400', b: '60:SP+L*60', dist: 1.5, beat: { e: 'block', lead: 12 }, hud: true, over: (p, n) => song('He is blocking', p, n) },
    { at: B(48), to: B(49), stage: 'market', who: [hero, foe('nils', { armR: 'tree' })], a: '64:PA*20', b: '50:RA', dist: 1.5, beat: { e: 'parry', lead: 24 }, hud: true, over: (p, n) => song('the whole street', p, n) + (p > 26 ? text('Literally.', { x: 50, y: 30, size: 11, color: YEL, scale: slam(p - 26) }) : '') },
    // the three commands
    { at: B(49), to: B(50), stage: 'yard', who: [hero, foe('paul')], a: '40:LA;54:LA;68:BA;84:RA', dist: 1.1, beat: { e: 'hit', lead: 16 },
      over: (p) => { const c = (s: string) => `<div style="position:absolute;width:7vh;height:7vh;${s};border:solid #fff;border-width:0"></div>`; return c('left:3%;top:5%;border-width:.6vh 0 0 .6vh') + c('right:3%;top:5%;border-width:.6vh .6vh 0 0') + c('left:3%;bottom:5%;border-width:0 0 .6vh .6vh') + c('right:3%;bottom:5%;border-width:0 .6vh .6vh 0') + (p % 40 < 26 ? `<div style="position:absolute;right:6%;top:8%;font:800 5vh 'Barlow Condensed';color:#fff"><span style="color:#ff2a3d">●</span> REC</div>` : '') + term('pylon record', 'prompts and answers', p) + song('First I record it', p, 999); } },
    { at: B(50), to: B(51), stage: 'factory', who: [me({ armR: 'tree' }), foe('harry')], a: '40:RA', dist: 1.5, beat: { e: 'hit', lead: 50 }, over: (p) => term('pylon commit', 'the code and the chat behind it', p) + song('Then I commit', p, 999) },
    { at: B(51), to: 22.55, stage: 'summit', still: true, who: [hero, foe('paul')], setup: (l) => { hide(l); },
      pose: (l) => actor(l.scene.views[0], { x: 0, z: 0, facing: 1, face: l.f < 26 ? 'neutral' : 'smug', pose: pose({ twist: -60, hturn: 48 + ease((l.f - 22) / 8) * 26, hnod: 3, lx: 0.25, rx: 0.1 }) }),
      cam: orbit({ x: 0.04, y: 1.62, dist: 2.1, yaw: 4, pitch: 1, fov: 28 }, { dist: -0.35 }), over: (p) => song('And then …', p, 999) },
    { at: 22.55, to: B(53), stage: 'summit', who: [hero, foe('santa')], a: '40:IM', dist: 1.9, x: 3.2, beat: { e: 'hit', lead: 34 }, over: (p) => term('pylon push', 'off it goes', p) + song('I push it!', p, 999) },
    ...PUSH.map(([at, to, s], i): Shot => ({ stage: 'yard', who: [hero, foe('paul')], beat: { e: 'hit', lead: i < 3 ? 14 : 9 }, ...s, at, to, over: (p) => text('Push it!', { x: i % 2 ? 72 : 28, y: i % 3 ? 20 : 80, size: 11 + i * 0.7, rot: i % 2 ? 6 : -7, color: i % 2 ? YEL : '#fff', scale: slam(p, 5) }) })),
    { // holds its breath
      at: B(57), to: B(58), stage: 'yard', still: true, who: [hero, foe('paul')], setup: (l) => { hide(l); prop(l, 2.6); },
      cam: (l) => ({ x: 0, y: 0.66, dist: mix(4.6, 1.9, (l.f / l.n) ** 2), yaw: mix(-50, 10, l.f / l.n), pitch: 4, fov: 32 }), pose: (l) => { l.props.cone.rotation.y = (l.f / l.n) ** 2 * 9; },
      over: (p, n) => text('Look at my', { y: 16, size: 10, rot: 0, scale: Math.min(1, slam(p - 18)) , op: p > 18 ? 1 : 0 }) + (p > n - 5 ? `<div style="position:absolute;inset:0;background:#fff;opacity:${(p - n + 5) / 6}"></div>` : ''),
    },
    // chorus
    party(gang, { at: B(58), to: B(60), over: (p, n) => (p < 96 ? logo({ scale: slam(p, 10), w: 88, y: 44 }) : '') + (p >= 96 ? song('Look at my pylon!', p - 96, n) : '') }, orbit({ x: 0, y: 1.25, dist: 5.4, yaw: -10, pitch: 5, fov: 36 }, { dist: 1.4, yaw: 20 }), { from: B(58) }),
    { at: B(60), to: B(61), stage: 'market', who: [me({ armR: 'bat' }), foe('chad')], rage: 3000, a: '40:RG', dist: 1.2, beat: { e: 'cineHit', last: true, lead: 75 }, over: (p) => text('10 silly weapons', { x: 34, y: 86, size: 9, box: ORA, scale: slam(p) }) },
    party(['steve', 'guenther', 'bunny', 'santa', 'ruprecht'], { at: B(61), to: B(62), stage: 'summit', over: (p) => text('6 bosses', { x: 25, y: 86, size: 9, box: '#ff2a3d', scale: slam(p) }) }, orbit({ x: 0, y: 1.35, dist: 5.8, yaw: 12, pitch: 3, fov: 36 }, { dist: -0.9, yaw: -16 }), { from: B(58) }),
    { at: B(62), to: B(63), stage: 'yard', still: true, who: [hero, foe('sun')], cones: true, cam: orbit({ x: 0.2, y: 1.42, dist: 5.6, yaw: -8, pitch: 2, fov: 34 }, { dist: -0.7, yaw: 12 }),
      pose: (l) => { const ph = (l.f / 60 + B(62) - B(58)) / beat; actor(l.scene.views[0], { x: -0.95, z: 0.3, facing: 1, face: 'grin', pose: dance(ph, 0, 1) }); actor(l.scene.views[1], { x: 1.05, z: -0.2, facing: -1, face: 'smug', pose: dance(ph, 1, 2) }); }, over: (p) => text('Regulation size ✔', { x: 50, y: 87, size: 9, box: '#15161c', color: YEL, scale: slam(p) }) },
    { at: B(63), to: B(64), stage: 'factory', who: [me({ armR: 'chicken' }), foe('santa')], rage: 3000, a: '40:RG', dist: 1.3, beat: { e: 'cineHit', last: true, lead: 75 }, over: (p) => text('28 useless presents', { x: 35, y: 86, size: 9, box: '#2f8fe8', scale: slam(p) }) },
    { at: B(64), to: B(65), stage: 'yard', who: [me({ armR: 'fish' }), foe('karen')], rage: 3000, a: '40:RG', dist: 1.2, beat: { e: 'cineHit', last: true, lead: 75 }, over: (p) => text('1 on 1 online', { x: 30, y: 86, size: 9, box: '#4b2a91', scale: slam(p) }) },
    party(gang, { at: B(65), to: B(66), cones: false, over: (p) => text(p < 50 ? 'No pylon …' : '… no party.', { y: 20, size: 12, rot: 0, scale: Math.min(1, slam(p < 50 ? p : p - 50)) }), who: [me({ hat: 'none' }), foe('karen')] }, orbit({ x: 0, y: 1.3, dist: 6, yaw: 0, pitch: 4, fov: 36 }, { dist: -0.5 }), { still: true }),
    party([...gang].reverse(), { at: B(66), to: B(68), stage: 'market', over: (p, n) => song('Look at my pylon!', p, n) }, orbit({ x: -1, y: 1, dist: 4.4, yaw: 24, pitch: 2, fov: 40 }, { x: 2, dist: 1.4, yaw: -44 }), { from: B(66) }),
    { at: B(68), to: B(69), stage: 'summit', who: [me({ armR: 'tree' }), foe('sun')], rage: 3000, a: '40:RG', dist: 1.5, heat: 0.6, beat: { e: 'cineHit', last: true, lead: 75 } },
    { at: B(69), to: B(70), stage: 'basement', who: [me({ armR: 'chainsaw' }), foe('ruprecht')], rage: 3000, a: '40:RG', dist: 1.4, beat: { e: 'cineHit', last: true, lead: 75 } },
    party(gang, { at: B(70), to: B(73) + 0.1, over: (p) => black(0.5 * ease(p / 12)) + logo({ y: 33, w: 74, scale: slam(p, 10) }) + (p > 24 ? text('Winter GenJam 2026 · theme: snowball', { y: 69, size: 5.6, rot: 0, color: YEL }) : '') + (p > 74 ? text('Built with Claude · recorded with pylon · hypolayer.com', { y: 79, size: 4.6, rot: 0 }) : '') + (p > 124 ? text('github.com/bwege2/RageOfTheSnowman', { y: 88, size: 4.2, rot: 0, color: ICE }) : '') }, orbit({ x: 0, y: 1.25, dist: 6, yaw: 8, pitch: 4, fov: 36 }, { yaw: -16, dist: 0.6 }), { from: B(66) }),
    { // the truth
      at: B(73) + 0.1, to: 66, stage: 'yard', still: true, who: [hero, foe('paul')], setup: (l) => { hide(l); prop(l, 2); },
      pose: (l) => { const c = l.props.cone, f = l.f - 352; if (f === 0) { l.scene.vfx.spawn('snowball_hit', { x: -0.2, y: 0.6, z: 0.3, dir: 1, scale: 1.2 }); } if (f >= 0) { const t = Math.min(1, f / 20); c.rotation.z = -1.5 * t * t - (f > 20 ? 0.12 * Math.exp(-(f - 20) / 6) * Math.sin((f - 20) / 2) : 0); c.position.x = 0.35 * t; c.position.y = 0.25 * t * t; } },
      cam: orbit({ x: 0, y: 0.62, dist: 3.5, yaw: 0, pitch: 5, fov: 30 }, { dist: -0.35 }),
      over: (p, n) => (p > 225 && p < 346 ? text('It is a traffic cone.', { y: 18, size: 9, rot: 0 }) : '') + black((p - n + 22) / 20),
    },
  ];
  return { len: 66, shots };
}
