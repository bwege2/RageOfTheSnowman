// Placeholder body: shows the rig without any finished art.
import * as THREE from 'three';
import { createViewer, params } from './viewer.ts';
import { placeholderBody } from './placeholder.ts';
import { applyPose } from '../render/rig.ts';
import { BASES } from '../render/pose.ts';

const v = createViewer();
const b = placeholderBody(v.ctx);
v.scene.add(b.root);
const p = BASES[(params.get('pose') as keyof typeof BASES) ?? 'stand'] ?? BASES.stand;
v.run(() => applyPose(b, p, { x: 0, y: 0, facing: params.get('facing') === '-1' ? -1 : 1, lift: 0, rolling: 0 }));
void THREE;
