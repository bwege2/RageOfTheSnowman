// Preview of the twelve boss weapons side by side. ids=steve.L,... active= speed= gap=
import * as THREE from 'three';
import { createViewer, num, params } from './viewer.ts';
import { makeCtx, PAL } from '../assets/mat.ts';
import { buildBossArm } from '../assets/bosses/index.ts';
import type { BossId } from '../assets/contracts.ts';

const v = createViewer({ ty: 0.45 }), all = (['steve', 'guenther', 'bunny', 'santa', 'sun', 'ruprecht'] as BossId[]).flatMap((b) => [`${b}.L`, `${b}.R`]), ids = (params.get('ids') ?? all.join(',')).split(','), gap = num('gap', 0.6);
const items = ids.map((id, i) => { const [b, s] = id.split('.'), ctx = makeCtx(PAL.p2), part = buildBossArm(ctx, b as BossId, s as 'L' | 'R')!, g = new THREE.Group(); g.position.set((i - (ids.length - 1) / 2) * gap, 0.2, 0); g.rotation.y = num('turn', 0) * Math.PI / 180; g.add(part.object); v.scene.add(g); return { id, ctx, part }; });
const st = { dt: 0, time: 0, active: num('active', 0), speed: num('speed', 0), airborne: false, rage: 0 };
v.run((dt, time) => { st.dt = dt; st.time = time; for (const it of items) { it.ctx.fx.time.value = time; it.part.update?.(st); } });
(window as unknown as { __stats: () => unknown }).__stats = () => items.map((it) => { let calls = 0, tris = 0; it.part.object.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; calls++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return `${it.id} ${calls}/${Math.round(tris)}`; }).join(' ');
