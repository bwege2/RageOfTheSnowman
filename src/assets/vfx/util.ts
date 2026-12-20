// Small helpers shared by all effect files: fast random numbers and linear HDR colours.
import * as THREE from 'three';

let seed = 0x2f6e2b1;
/** 0..1, deterministic sequence (effects look the same in replays) */
export function R(): number {
  seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0;
  return seed / 4294967296;
}
export const rr = (a: number, b: number) => a + (b - a) * R();
/** -1..1 */
export const rs = () => R() * 2 - 1;
export function reseed(s: number): void { seed = (s * 2654435761) >>> 0 || 1; }

export type Col = Float32Array;
const tmp = new THREE.Color();
/** sRGB hex -> linear rgb, multiplied by gain (values above 1 bloom) */
export function hx(hex: number, gain = 1): Col {
  tmp.setHex(hex);
  return new Float32Array([tmp.r * gain, tmp.g * gain, tmp.b * gain]);
}
/** same, into an existing array (no allocation) */
export function hxTo(out: Col, hex: number, gain = 1): Col {
  tmp.setHex(hex); out[0] = tmp.r * gain; out[1] = tmp.g * gain; out[2] = tmp.b * gain;
  return out;
}

export const PALETTE = {
  white: hx(0xffffff), frost: hx(0xeefaff), ice: hx(0x8fe3ff), cyan: hx(0x19c8ff), blue: hx(0x2a6cff), deep: hx(0x1b2f9a),
  navy: hx(0x070b24), ink: hx(0x131c52), violet: hx(0x2a2158), steel: hx(0xa9c4e6), grey: hx(0x6c7896), smoke: hx(0x2b2d3f), black: hx(0x05060c),
  orange: hx(0xff5a1f), red: hx(0xff2a3d), crimson: hx(0x8a0a1e), magenta: hx(0xff2a9a), pink: hx(0xff7ab8), purple: hx(0x6a1fb0),
  yellow: hx(0xffe100), gold: hx(0xffc93c), amber: hx(0xff9d1a), brown: hx(0x5a2a08), carrot: hx(0xff8a1e),
  green: hx(0x35d45a), lime: hx(0xa8ff3c), forest: hx(0x0d5a2a), wine: hx(0x8c1244), wineDark: hx(0x3a0420), glue: hx(0xf4f0d0),
  p1: hx(0x19c8ff), p2: hx(0xff3d6e),
} as const;
