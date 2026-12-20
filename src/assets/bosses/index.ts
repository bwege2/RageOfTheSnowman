// The six bosses: bodies (dressed on the snowman rig) and their weapons.
import type { BodyModel, BossId, BuildCtx, PartModel } from '../contracts.ts';
import { buildSnowman } from '../snowman.ts';
import { bossArm } from './arms.ts';
import { Bag, type BossDef } from './common.ts';
import { bunny, guenther, steve } from './bodies.ts';
import { ruprecht, santa, sun } from './bodies2.ts';

const BODY: Record<BossId, BossDef> = { steve, guenther, bunny, santa, sun, ruprecht };
export function buildBoss(ctx: BuildCtx, id: BossId): BodyModel {
  const b = new Bag(ctx);
  return b.finish(buildSnowman(ctx, { def: BODY[id](b), seed: 3 }));
}
export const buildBossArm = (ctx: BuildCtx, id: BossId, side: 'L' | 'R'): PartModel | null => bossArm(ctx, id, side);
