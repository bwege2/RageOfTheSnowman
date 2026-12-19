// Timing of the cinematic finishers (level 3 Rage). The pictures are in src/render/cine, both sides use these numbers.
//   at = frames on which damage is dealt, share = how the damage is split (sum 1)
export interface CineTiming { len: number; dmg: number; at: number[]; share: number[] }
export const CINES: Record<string, CineTiming> = {
  default: { len: 170, dmg: 4000, at: [40, 70, 100, 140], share: [0.15, 0.15, 0.2, 0.5] },
  // tears off his own arm and beats him up with it
  twig: { len: 236, dmg: 4000, at: [84, 98, 112, 126, 182], share: [0.08, 0.08, 0.1, 0.12, 0.62] },
  // the head is the ball
  bat: { len: 250, dmg: 4100, at: [58, 146], share: [0.2, 0.8] },
  // lights out, shadow theatre
  chainsaw: { len: 252, dmg: 4200, at: [72, 92, 112, 132, 196], share: [0.1, 0.12, 0.14, 0.16, 0.48] },
  // one cut, long silence, ice cubes
  sword: { len: 240, dmg: 4200, at: [64, 172], share: [0.25, 0.75] },
  // flipped like a pancake
  pan: { len: 240, dmg: 4100, at: [62, 106, 150, 196], share: [0.1, 0.12, 0.18, 0.6] },
  // the fish gets bigger
  fish: { len: 240, dmg: 4000, at: [48, 58, 68, 78, 90, 102, 180], share: [0.04, 0.04, 0.05, 0.05, 0.06, 0.08, 0.68] },
  // spun into candy floss
  cane: { len: 240, dmg: 4100, at: [56, 116, 186], share: [0.12, 0.23, 0.65] },
  // the opponent becomes the star on the tree
  tree: { len: 250, dmg: 4400, at: [66, 126, 200], share: [0.2, 0.25, 0.55] },
  // knock knock
  glove: { len: 244, dmg: 4100, at: [74, 178], share: [0.05, 0.95] },
  // the only time the chicken does real damage
  chicken: { len: 250, dmg: 4600, at: [70, 188], share: [0.01, 0.99] },
};
