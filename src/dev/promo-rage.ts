// "Rage, My Little Snowman": the game, 30 seconds. 150 beats per minute = 24 pictures per beat.
import { actor, black, ease, foe, logo, me, mix, pose, slam, text, type Cam, type Film, type Live, type Shot } from './promo-kit.ts';

const T = 0.4, YEL = '#ffe100';
const plain = (o = {}) => me({ hat: 'none', ...o });
const line = (s: string, p: number) => text(s, { y: 87, size: 7.5, rot: 0, scale: Math.min(1, slam(p, 5)) });
const face = (l: Live, f: 'neutral' | 'smug' | 'angry' | 'shock' | 'grin', p = {}) => { l.scene.views[1].override = { visible: false }; actor(l.scene.views[0], { x: 0, z: 0, facing: 1, face: f, pose: pose({ twist: -58, hturn: 42, ...p }) }); };
/** one blow, right on the beat */
const hit = (at: number, n: number, o: Partial<Shot>, cap?: string, box?: string): Shot => ({ stage: 'yard', who: [plain(), foe('paul')], dist: 1.3, beat: { e: 'hit', lead: 10 }, over: cap ? (p) => text(cap, { x: 30, y: 86, size: 9.5, box: box ?? '#ff5a1f', scale: slam(p, 7) }) : undefined, ...o, at, to: at + n * T });
const film = (lead = 22): Partial<Shot> => ({ rage: 3000, a: '40:RG', beat: { e: 'cineHit', last: true, lead } });

export function filmRage(): Film {
  const D = 12.8; // the drop
  const shots: Shot[] = [
    { at: 0, to: 2.4, stage: 'yard', still: true, who: [plain(), foe('paul')],
      pose: (l) => { const a = l.f - 62, v = l.scene.views[0], s = a < 0 ? 0 : Math.exp(-a / 8) * Math.cos(a / 2.4); const h = v.parts.head; if (h) { h.object.visible = a >= 0; h.object.scale.setScalar(a < 0 ? 0.01 : 1 + s * 0.5); } if (a === 0) l.scene.vfx.spawn('snow_puff', { x: v.headPos.x + 0.35, y: v.headPos.y, z: 0.3, dir: 1, scale: 0.8 }); face(l, a < 0 ? 'neutral' : a < 34 ? 'shock' : 'neutral', { hsq: 0.1 * s, hnod: 4 * s, ly: 0.8, ry: 0.78, lp: -30, rp: -30 }); },
      cam: (l): Cam => ({ x: 0.05, y: 1.55, dist: mix(2.7, 2.3, l.f / l.n), yaw: 6, pitch: 1, fov: 28 }), over: (p) => black(1 - p / 24) + (p > 10 ? line('They gave me a carrot.', p - 10) : '') },
    { at: 2.4, to: 4.8, stage: 'yard', who: [plain({ back: 'scarf' }), foe('paul')], a: '70:SP+D', dist: 1.1, beat: { e: 'hit', lead: 62 }, over: (p) => line('They gave me a scarf.', p - 2) },
    { at: 4.8, to: 7.9, stage: 'basement', still: true, who: [plain(), foe('paul')], pose: (l) => face(l, 'neutral', { hnod: 9 - 12 * ease((l.f - 70) / 50), ly: 0.8, ry: 0.78, lp: -30, rp: -30 }), cam: (l) => ({ x: 0, y: 1.3, dist: mix(4.4, 3.1, ease(l.f / l.n)), yaw: mix(-22, 4, l.f / l.n), pitch: 2, fov: 30 }), over: (p) => line('Then somebody …', p - 14) },
    { at: 7.9, to: 9.6, stage: 'basement', still: true, who: [plain({ armR: 'chainsaw' }), foe('paul')], pose: (l) => { face(l, 'angry', { lean: 6, hnod: 4, rx: 0.5, ry: 1.12 + Math.sin(l.f * 2.1) * 0.012, rz: 0.55, rp: 34, rw: 0, crouch: 0.15, ly: 0.8, lp: -30 }); l.scene.views[0].override!.active = 1; if (l.f % 16 === 0) l.scene.camera.shake(0.35); },
      cam: (l) => ({ x: 0.42, y: 1.4, dist: mix(2.9, 3.25, l.f / l.n), yaw: -6, pitch: -5, fov: 34, roll: -3 }), over: (p) => line('gave me a <span style="color:#ff3d2e">chainsaw.</span>', p) },
    { at: 9.6, to: 11.2, stage: 'yard', still: true, who: [plain({ armR: 'chainsaw' }), foe('paul')], pose: (l) => face(l, l.f < 50 ? 'neutral' : 'grin', { hturn: 62, hnod: 2, ly: 0.8, ry: 0.72, rx: 0.5, rp: 30 }), cam: (l) => ({ x: 0.05, y: 1.62, dist: mix(2.1, 1.75, l.f / l.n), yaw: 2, pitch: 0, fov: 26 }), over: (p) => line('Merry Christmas.', p - 6) },
    { at: 11.2, to: D, stage: 'yard', still: true, who: [plain({ armR: 'chainsaw' }), foe('santa')],
      pose: (l) => { const t = l.f / l.n; actor(l.scene.views[0], { x: -1.5 + 0.5 * t ** 3, z: 0, facing: 1, face: 'angry', active: 1, pose: pose({ lean: mix(2, 22, t), crouch: 0.35 * t, rx: mix(0.1, -0.5, t), ry: 1.5, rz: 0.4, rp: 110, hturn: 20 }) }); actor(l.scene.views[1], { x: 1.4, z: 0, facing: -1, face: 'angry', pose: pose({ lean: mix(0, 14, t) }) }); },
      cam: (l) => ({ x: 0, y: 1.1, dist: mix(6.4, 4.2, (l.f / l.n) ** 2), yaw: mix(16, 0, l.f / l.n), pitch: 2, fov: 32, roll: mix(0, -4, l.f / l.n) }),
      over: (p, n) => { const k = Math.floor(p / 24); return text(['3', '2', '1', 'Rage!'][Math.min(3, k)], { y: 40, size: 34, rot: 0, scale: slam(p % 24, 6), color: k > 2 ? '#ff3d2e' : '#fff' }) + (p > n - 3 ? '<div style="position:absolute;inset:0;background:#fff;opacity:.8"></div>' : ''); } },
    // drop
    hit(D, 2, { who: [plain({ armR: 'chainsaw' }), foe('santa')], stage: 'factory', a: '40:SP+PA+R', dist: 1.3, beat: { e: 'hit', lead: 2 }, cam: (l) => ({ x: 0.1, y: 1.15, dist: mix(3.1, 4.3, l.f / l.n), yaw: 10, pitch: 2, fov: 34, roll: -3 }) }),
    hit(D + 2 * T, 2, { who: [plain({ armR: 'chainsaw' }), foe('santa')], stage: 'factory', ...film(34) }),
    hit(D + 4 * T, 2, { who: [plain({ armR: 'bat', armL: 'pan' }), foe('karen')], stage: 'market', a: '40:BA;56:RA;74:SP+R', beat: { e: 'hit', n: 2, lead: 10 }, dist: 1.1, hud: true }),
    hit(D + 6 * T, 2, { who: [plain({ head: 'laser', hat: 'tophat' }), foe('chad')], stage: 'summit', a: '40:SP+PA', dist: 3.4 }, '10 weapons'),
    hit(D + 8 * T, 2, { who: [plain({ armR: 'tree' }), foe('nils')], a: '40:RA', dist: 1.6 }),
    hit(D + 10 * T, 2, { who: [plain({ armR: 'pan' }), foe('dennis', { armR: 'bat' })], stage: 'market', a: '46:PA*20', b: '40:SP+L', dist: 1.4, beat: { e: 'parry', lead: 8 }, hud: true }, 'Perfect parries', '#2f8fe8'),
    hit(D + 12 * T, 4, { who: [plain({ armR: 'fish', hat: 'viking' }), foe('harry')], stage: 'market', dist: 1.2, ...film(72) }),
    hit(D + 16 * T, 2, { who: [plain({ armR: 'glove', base: 'wheels' }), foe('bunny')], stage: 'summit', a: '40:SP+R', dist: 2.8 }, '6 bosses', '#ff2a3d'),
    hit(D + 18 * T, 2, { who: [plain({ head: 'chili', armR: 'sword' }), foe('ruprecht')], stage: 'basement', a: '40:SP+PA', dist: 1.7 }),
    hit(D + 20 * T, 2, { who: [plain({ back: 'fireworks', base: 'spring' }), foe('guenther')], stage: 'yard', a: '40:SP+PA+D', dist: 2.6 }),
    hit(D + 22 * T, 2, { who: [plain({ armR: 'cane', back: 'rocket' }), foe('steve')], stage: 'basement', a: '40:RG+D', rage: 3000, dist: 1.6, beat: { e: 'hit', lead: 20 }, cam: (l) => ({ x: mix(0, 1.2, l.f / l.n), y: 1.25, dist: 6.6, yaw: 0, pitch: 2, fov: 34 }) }, 'Snowball effect', '#2f8fe8'),
    hit(D + 24 * T, 4, { who: [plain({ armR: 'chicken', hat: 'chef' }), foe('frostine')], stage: 'market', dist: 1.2, ...film(72) }),
    hit(D + 28 * T, 2, { who: [me({ armR: 'bat' }), foe('bernd')], stage: 'yard', a: '40:IM', dist: 1.8, hud: true }, 'Online 1 on 1', '#4b2a91'),
    hit(D + 30 * T, 2, { who: [plain({ armR: 'sword', base: 'tracks' }), foe('klaus')], stage: 'factory', a: '40:RA+R', dist: 1.5 }),
    hit(D + 32 * T, 4, { who: [plain({ armR: 'tree', hat: 'crown' }), foe('sun')], stage: 'yard', heat: 0.5, dist: 1.5, ...film(72) }),
    { at: D + 36 * T, to: 29.95, stage: 'yard', still: true, who: [plain({ armR: 'chainsaw', armL: 'fish' }), foe('paul')],
      pose: (l) => { face(l, 'smug', { twist: -60, hturn: 46, rx: 0.2, ry: 1.75, rz: 0.55, rp: 85, lx: 0.2, ly: 1.5, lz: -0.6, lp: 80 }); l.scene.views[0].override!.active = 1; }, cam: (l) => ({ x: 0, y: 1.15, dist: mix(4.4, 4, l.f / l.n), yaw: 6, pitch: -2, fov: 34 }),
      over: (p, n) => black(0.42) + logo({ y: 40, w: 98, scale: slam(p, 8) }) + (p > 18 ? text('Play it in your browser', { y: 80, size: 7.5, rot: 0, color: YEL, scale: Math.min(1, slam(p - 18)) }) : '') + (p > 40 ? text('Winter GenJam 2026', { y: 90, size: 5, rot: 0 }) : '') + black((p - n + 12) / 12) },
  ];
  return { len: 29.95, shots };
}
