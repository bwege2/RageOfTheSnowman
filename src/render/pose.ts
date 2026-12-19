// A pose is a flat list of channels. Animation clips are keyframes over some of these channels.
//
// Body space: the character faces +X, +Y up, +Z to the camera. Metres and DEGREES. Everything is written for the
// default snowman (1.75 m); bigger bodies scale it.
//
//   x y          offset of the whole body (visual only, the simulation moves the fighter)
//   spin         turn of the whole body around the vertical axis, + = right shoulder goes forward
//   flip         rotation of the whole body in the fight plane around its centre, + = forward somersault
//   roll         whole body tips sideways, + = top towards the camera
//   lean         upper body bends around the lower ball, + = forward (towards the enemy)
//   twist        chest turn, + = right shoulder forward, - = left shoulder forward (chest shows to the camera)
//   crouch       0..1 whole stack sinks and squashes
//   bx by bz bsq broll        lower ball: offset, squash (+ = flat and wide, - = tall and thin), extra rolling angle
//   mx my mz msq              middle ball
//   hx hy hz hsq hturn hnod htilt   head: offset (it may come off!), squash, + turn to camera, + chin down, + tilt to camera
//   lx ly lz lp lw lr         LEFT hand position, weapon pitch (0 = points forward, 90 = up, 180 = back, -90 = down),
//                             weapon yaw (+ = towards the camera), weapon roll around its own axis
//   rx ry rz rp rw rr         RIGHT hand, same
//
// The left arm is on the far side (z < 0) and is the leading arm, the right arm is on the camera side (z > 0).
// Arms are 0.68 m long from the shoulder; targets further away stretch them like rubber (up to 1.7x), which is
// wanted in the active frames of punches.
export const CHANNELS = [
  'x', 'y', 'spin', 'flip', 'roll', 'lean', 'twist', 'crouch',
  'bx', 'by', 'bz', 'bsq', 'broll', 'mx', 'my', 'mz', 'msq',
  'hx', 'hy', 'hz', 'hsq', 'hturn', 'hnod', 'htilt',
  'lx', 'ly', 'lz', 'lp', 'lw', 'lr', 'rx', 'ry', 'rz', 'rp', 'rw', 'rr',
] as const;
export type Channel = (typeof CHANNELS)[number];
export type Pose = Record<Channel, number>;
export type PartialPose = Partial<Pose>;

const ZERO = Object.fromEntries(CHANNELS.map((c) => [c, 0])) as Pose;
export const pose = (p: PartialPose, from: Pose = ZERO): Pose => ({ ...from, ...p });

/** Fighting stance: chest towards the camera, left hand leads, right hand cocked back. */
export const STAND: Pose = pose({
  lean: 7, twist: -34, crouch: 0.1, hturn: 22, hnod: 2,
  lx: 0.5, ly: 1.12, lz: -0.2, lp: 62, lw: 8,
  rx: 0.12, ry: 0.98, rz: 0.5, rp: 74, rw: 14,
});
export const CROUCH: Pose = pose({
  lean: 14, twist: -30, crouch: 1, hturn: 18, hnod: 0,
  lx: 0.5, ly: 0.72, lz: -0.22, lp: 55, lw: 8,
  rx: 0.1, ry: 0.6, rz: 0.52, rp: 70, rw: 16,
});
export const AIR: Pose = pose({
  lean: 10, twist: -26, crouch: 0.35, by: 0.06, hturn: 18, hnod: 8, y: 0,
  lx: 0.46, ly: 1.2, lz: -0.28, lp: 70, lw: 5,
  rx: 0.0, ry: 1.1, rz: 0.55, rp: 100, rw: 20,
});
export const BASES = { stand: STAND, crouch: CROUCH, air: AIR } as const;

export function copyPose(to: Pose, from: Pose): Pose {
  for (const c of CHANNELS) to[c] = from[c];
  return to;
}
export function lerpPose(to: Pose, a: Pose, b: Pose, t: number): Pose {
  for (const c of CHANNELS) to[c] = a[c] + (b[c] - a[c]) * t;
  return to;
}
