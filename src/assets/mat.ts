// Shared material factory. All character and part materials go through here, so that hit flash, rim light and
// rage glow work on a whole fighter by changing a few uniforms.
import * as THREE from 'three';
import type { BuildCtx, FxUniforms } from './contracts.ts';

export const PAL = {
  night: 0x0b1430, violet: 0x2a2158, ice: 0x8fe3ff, frost: 0xeefaff, rage: 0xff5a1f, rageRed: 0xff2a3d,
  coal: 0x15161c, carrot: 0xff8a1e, p1: 0x19c8ff, p2: 0xff3d6e, gold: 0xffc93c,
  wood: 0x6b4128, woodLight: 0xb27a45, steel: 0xb9c4d2, darkSteel: 0x4a5260, rubber: 0x1b1c22, red: 0xe02030,
  green: 0x1f7a3d, leaf: 0x2f9e4f, cream: 0xfff1d6,
} as const;

export function makeFx(): FxUniforms {
  return {
    flashColor: { value: new THREE.Color(1, 1, 1) }, flashAmount: { value: 0 },
    rimColor: { value: new THREE.Color(0x7fd8ff) }, rimStrength: { value: 1 },
    rage: { value: 0 }, time: { value: 0 },
  };
}
export function makeCtx(accent: number = PAL.p1): BuildCtx {
  return { fx: makeFx(), accent: new THREE.Color(accent) };
}

export interface MatOpts {
  color?: THREE.ColorRepresentation;
  rough?: number;
  metal?: number;
  emissive?: THREE.ColorRepresentation;
  glow?: number;
  map?: THREE.Texture | null;
  normalMap?: THREE.Texture | null;
  roughnessMap?: THREE.Texture | null;
  emissiveMap?: THREE.Texture | null;
  flat?: boolean;
  vertexColors?: boolean;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  /** 0..n, how strongly the rim light hits this material (1 = normal) */
  rim?: number;
  /** keep text on `map` readable when the fighter is mirrored, see mirrorText() */
  mirrorText?: 'flip' | 'attr';
}

/** Add rim light + hit flash to any MeshStandard/MeshPhysical material. */
export function patchFx<T extends THREE.MeshStandardMaterial>(m: T, fx: FxUniforms, rim = 1, extra?: (shader: THREE.WebGLProgramParametersWithUniforms) => void, key = ''): T {
  m.onBeforeCompile = (s) => {
    s.uniforms.uFlashColor = fx.flashColor; s.uniforms.uFlashAmount = fx.flashAmount;
    s.uniforms.uRimColor = fx.rimColor; s.uniforms.uRimStrength = fx.rimStrength;
    s.uniforms.uRage = fx.rage; s.uniforms.uTime = fx.time;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uFlashColor; uniform float uFlashAmount; uniform vec3 uRimColor; uniform float uRimStrength; uniform float uRage; uniform float uTime;`)
      .replace('#include <opaque_fragment>', `{
  vec3 rimV = normalize(vViewPosition);
  float rimF = pow(1.0 - saturate(dot(normal, rimV)), 2.6);
  // comes from behind and above: strong on the upper and side edges, weak below
  float rimM = smoothstep(-0.55, 0.65, normal.y + abs(normal.x) * 0.45);
  outgoingLight += uRimColor * rimF * rimM * uRimStrength * ${rim.toFixed(3)};
  outgoingLight = mix(outgoingLight, uFlashColor, uFlashAmount);
}
#include <opaque_fragment>`);
    extra?.(s);
  };
  m.customProgramCacheKey = () => `fx${rim.toFixed(3)}|${key}`;
  return m;
}

/**
 * Keeps text readable on a fighter that looks left (the body is mirrored with scale x = -1): the vertex shader swaps
 * to mirrored texture coordinates when the model matrix flips handedness. 'flip' mirrors the whole texture (one label
 * per texture). 'attr' reads them from the vertex attribute `uvFlip` (atlases: u mirrored inside the rectangle of the
 * label, same as uv where there is no text). Use MatOpts.mirrorText, or call it from an `extra` hook of patchFx.
 */
export function mirrorText(s: THREE.WebGLProgramParametersWithUniforms, mode: 'flip' | 'attr'): void {
  const src = mode === 'attr' ? 'uvFlip' : 'vec2(1.0 - uv.x, uv.y)';
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>${mode === 'attr' ? '\nattribute vec2 uvFlip;' : ''}`)
    .replace('#include <uv_vertex>', `#include <uv_vertex>
if (determinant(mat3(modelMatrix)) < 0.0) {
#ifdef USE_MAP
  vMapUv = (mapTransform * vec3(${src}, 1.0)).xy;
#endif
#ifdef USE_EMISSIVEMAP
  vEmissiveMapUv = (emissiveMapTransform * vec3(${src}, 1.0)).xy;
#endif
}`);
}

export function mat(ctx: BuildCtx, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? 0xffffff, roughness: o.rough ?? 0.65, metalness: o.metal ?? 0,
    emissive: o.emissive ?? 0x000000, emissiveIntensity: o.glow ?? (o.emissive !== undefined ? 1 : 0),
    flatShading: o.flat ?? false, vertexColors: o.vertexColors ?? false,
    transparent: o.transparent ?? false, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide,
  });
  if (o.map) m.map = o.map;
  if (o.normalMap) m.normalMap = o.normalMap;
  if (o.roughnessMap) m.roughnessMap = o.roughnessMap;
  if (o.emissiveMap) m.emissiveMap = o.emissiveMap;
  const mt = o.mirrorText;
  return patchFx(m, ctx.fx, o.rim ?? 1, mt ? (s) => mirrorText(s, mt) : undefined, mt ?? '');
}

/** Canvas texture helper for labels, signs, screens. */
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Small deterministic random generator for asset variation (never use it in src/sim). */
export function rng(seed = 1): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
