// Packed snow: an extension of patchFx (mat.ts). Grain and clumps in the shading normal, wrapped light with a cool
// blue bleed in the shadows, glints that change with the view angle, dirt that grows with lost mass, craters that
// show compacted blue snow, and cracks that glow with the shared rage uniform.
import * as THREE from 'three';
import type { BuildCtx } from '../contracts.ts';
import { patchFx } from '../mat.ts';

export interface SnowUniforms {
  /** 0 = fresh, 1 = filthy slush */
  dirt: { value: number };
  /** 0 = intact, 1 = cracked all over (cracks are dark until rage lights them) */
  wear: { value: number };
  /** offset of the noise domain, so that no two balls look alike */
  seed: { value: THREE.Vector3 };
  /** crack cells per metre (set from the ball radius) */
  crack: { value: number };
  /** 0 = snow, 1 = suspiciously smooth plastic (SLOPPY) */
  gloss: { value: number };
  dirtColor: { value: THREE.Color };
}

export function snowUniforms(radius: number, seed: number): SnowUniforms {
  return {
    dirt: { value: 0 }, wear: { value: 0 },
    seed: { value: new THREE.Vector3(seed * 1.37 % 17, seed * 2.11 % 13, seed * 0.73 % 19) },
    crack: { value: 1.75 / radius }, gloss: { value: 0 },
    dirtColor: { value: new THREE.Color(0x6e553c) },
  };
}

const PARS_V = /* glsl */ `
attribute float aDent;
varying vec3 vSnowPos; varying float vDent;`;

const PARS_F = /* glsl */ `
#ifndef USE_NORMALMAP_OBJECTSPACE
uniform mat3 normalMatrix;
#endif
varying vec3 vSnowPos; varying float vDent;
uniform float uSnowDirt, uSnowWear, uSnowCrack, uSnowGloss;
uniform vec3 uSnowSeed, uSnowDirtCol;
float snHash(vec3 p) { p = fract(p * 0.3183099 + vec3(0.1, 0.17, 0.23)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 snHash3(vec3 p) {
  return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
}
// value noise, x = value 0..1, yzw = gradient
vec4 snNoise(vec3 x) {
  vec3 i = floor(x), w = fract(x);
  vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0), du = 30.0 * w * w * (w * (w - 2.0) + 1.0);
  float a = snHash(i), b = snHash(i + vec3(1, 0, 0)), c = snHash(i + vec3(0, 1, 0)), d = snHash(i + vec3(1, 1, 0));
  float e = snHash(i + vec3(0, 0, 1)), f = snHash(i + vec3(1, 0, 1)), g = snHash(i + vec3(0, 1, 1)), h = snHash(i + vec3(1, 1, 1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h;
  return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y));
}
// distance to the nearest cell border of a 3D voronoi pattern
float snCrack(vec3 x) {
  vec3 p = floor(x), f = fract(x);
  float f1 = 8.0, f2 = 8.0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 g = vec3(float(i), float(j), float(k));
    vec3 r = g + snHash3(p + g) - f;
    float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return sqrt(f2) - sqrt(f1);
}
// one layer of glints: x = brightness of the facet at this pixel, yzw = facet normal offset (object space)
vec4 snGlint(vec3 p, float density) {
  vec3 c = floor(p), h = snHash3(c);
  vec3 f = fract(p) - 0.5 - (h - 0.5) * 0.55;
  float m = (1.0 - smoothstep(0.04, 0.22, length(f))) * step(1.0 - density, h.x * 0.5 + h.z * 0.5);
  return vec4(m, snHash3(c + 31.7) * 2.0 - 1.0);
}`;

const COLOR_F = /* glsl */ `
vec3 snP = vSnowPos + uSnowSeed;
float snPx = length(fwidth(vSnowPos)) + 1e-6;
float snFade2 = 1.0 - smoothstep(0.004, 0.013, snPx), snFade3 = 1.0 - smoothstep(0.0011, 0.0036, snPx);
vec4 snN0 = snNoise(snP * 7.0);
vec4 snN1 = snNoise(snP * 24.0 + snN0.x * 2.0);
vec4 snN2 = snNoise(snP * 88.0 + 7.3);
vec4 snN3 = snFade3 > 0.0 ? snNoise(snP * 300.0) : vec4(0.5, 0.0, 0.0, 0.0);
float snSoft = 1.0 - uSnowGloss;
float snDent = clamp(vDent, 0.0, 1.0);
// cavities between the clumps are a little darker and bluer, compacted snow in craters even more
float snCav = (1.0 - snN1.x) * 0.5 + (1.0 - snN2.x) * 0.3 * snFade2;
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.80, 0.88, 0.98), snCav * snSoft * 0.85);
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.66, 0.93), snDent * 0.85);
// dirt: brown slush stains in patches first, then everywhere; craters and cavities catch it first
float snDirtN = snN0.x * 0.58 + snN1.x * 0.3 + snN2.x * 0.12 * snFade2;
float snDirt = smoothstep(1.0 - uSnowDirt * 0.95, 1.2 - uSnowDirt * 0.95, snDirtN + snDent * 0.35 * uSnowDirt + snCav * 0.12);
vec3 snStain = mix(uSnowDirtCol * 1.25, uSnowDirtCol * vec3(0.7, 0.7, 0.78), snN1.x);
diffuseColor.rgb = mix(diffuseColor.rgb, snStain * (0.9 + snN2.x * 0.4), snDirt * (0.34 + 0.34 * uSnowDirt));
diffuseColor.rgb *= 1.0 - uSnowDirt * 0.12;
// grit: a few dark bits of gravel and coal dust, irregular, mostly inside the stains
vec3 snGc = floor(snP * 120.0), snGh = snHash3(snGc);
float snGrit = (1.0 - smoothstep(0.12, 0.34, length(fract(snP * 120.0) - 0.5 - (snGh - 0.5) * 0.5) / (0.4 + snGh.y)))
  * step(1.0 - 0.006 - 0.05 * uSnowDirt * (0.3 + snDirt), snGh.x) * snFade2 * smoothstep(0.02, 0.2, uSnowDirt + snDent);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.055, 0.05), snGrit * 0.85);
// cracks
float snCrackLine = 0.0, snCrackHalo = 0.0;
float snCrackAmt = max(uSnowWear, uRage);
if (snCrackAmt > 0.003) {
  float cd = snCrack(snP * uSnowCrack + snN0.yzw * 0.12 + snN1.yzw * 0.04);
  // only part of the surface cracks, craters first; the lines break up and change width like real fractures
  float brk = smoothstep(0.25, 0.6, snNoise(snP * 13.0 + 3.0).x);
  float area = smoothstep(0.80 - snCrackAmt * 0.42, 0.92 - snCrackAmt * 0.42, snNoise(snP * 2.6 + 11.0).x * 0.75 + snN0.x * 0.25 + snDent * 0.45);
  float wid = (0.012 + 0.03 * snCrackAmt) * (0.45 + brk);
  snCrackLine = (1.0 - smoothstep(wid * 0.35, wid, cd)) * area * (0.2 + 0.8 * brk);
  snCrackHalo = (1.0 - smoothstep(0.0, 0.3, cd)) * area * (0.4 + 0.6 * brk);
  diffuseColor.rgb *= 1.0 - snCrackLine * 0.72 * (1.0 - uRage);
}`;

const NORMAL_F = /* glsl */ `
vec3 snGeoN = normal;
{
  vec3 g = snN1.yzw * (24.0 * 0.0040) + snN2.yzw * (88.0 * 0.0011) * snFade2 + snN3.yzw * (300.0 * 0.00028) * snFade3;
  g += snN0.yzw * (7.0 * 0.004);
  g *= snSoft * (1.0 - snDent * 0.45);
  vec3 gv = normalMatrix * g;
  gv -= normal * dot(normal, gv);
  normal = normalize(normal - gv);
}`;

const ROUGH_F = /* glsl */ `
roughnessFactor = mix(clamp(roughnessFactor - snDent * 0.28 + snDirt * 0.05, 0.3, 1.0), 0.24, uSnowGloss);`;

const EMISSIVE_F = /* glsl */ `
if (uRage > 0.003) {
  float pulse = 0.72 + 0.28 * sin(uTime * 5.5 + snP.y * 9.0 + snN0.x * 6.0);
  vec3 core = mix(vec3(1.0, 0.16, 0.05), vec3(1.0, 0.78, 0.32), snCrackLine * snCrackLine);
  totalEmissiveRadiance += core * snCrackLine * uRage * 4.2 * pulse;
  totalEmissiveRadiance += vec3(1.0, 0.13, 0.06) * snCrackHalo * snCrackHalo * uRage * 0.55 * pulse;
}`;

const LIGHT_F = /* glsl */ `
{
  // light bleeds around the terminator and comes out cool blue (snow scatters red away first)
  vec3 snSss = vec3(0.0), snSpark = vec3(0.0);
  vec3 snV = geometryViewDir;
  vec4 g1 = snGlint(snP * 46.0, 0.5);
  vec4 g2 = snFade2 > 0.0 ? snGlint(snP * 150.0, 0.4) : vec4(0.0);
  vec3 f1 = normalize(snGeoN + normalMatrix * g1.yzw * 0.75), f2 = normalize(snGeoN + normalMatrix * g2.yzw * 0.75);
  IncidentLight snL;
  #if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
    getDirectionalLightInfo(directionalLights[i], snL);
    float ndl = dot(snGeoN, snL.direction);
    float wrap = clamp((ndl + 0.6) / 1.6, 0.0, 1.0);
    snSss += snL.color * max(wrap * wrap - clamp(ndl, 0.0, 1.0), 0.0);
    vec3 hv = normalize(snL.direction + snV);
    float lit = clamp(ndl * 3.0 + 0.4, 0.0, 1.0);
    snSpark += snL.color * lit * (g1.x * pow(clamp(dot(f1, hv), 0.0, 1.0), 70.0) + g2.x * snFade2 * pow(clamp(dot(f2, hv), 0.0, 1.0), 70.0));
  }
  #endif
  #if NUM_POINT_LIGHTS > 0
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
    getPointLightInfo(pointLights[i], geometryPosition, snL);
    float ndl = dot(snGeoN, snL.direction);
    float wrap = clamp((ndl + 0.6) / 1.6, 0.0, 1.0);
    snSss += snL.color * max(wrap * wrap - clamp(ndl, 0.0, 1.0), 0.0);
    vec3 hv = normalize(snL.direction + snV);
    float lit = clamp(ndl * 3.0 + 0.4, 0.0, 1.0);
    snSpark += snL.color * lit * (g1.x * pow(clamp(dot(f1, hv), 0.0, 1.0), 70.0) + g2.x * snFade2 * pow(clamp(dot(f2, hv), 0.0, 1.0), 70.0));
  }
  #endif
  vec3 snBlue = mix(vec3(0.34, 0.62, 1.0), vec3(1.0), uSnowGloss * 0.7);
  reflectedLight.directDiffuse += snSss * snBlue * material.diffuseContribution * RECIPROCAL_PI * 0.9;
  // the shadow side keeps colour: ambient light is pushed towards blue instead of grey
  reflectedLight.indirectDiffuse *= mix(vec3(0.80, 0.95, 1.22), vec3(1.0), uSnowGloss);
  // facets that face the viewer catch the sky as well, so that there is some glitter in the shade
  float snAmb = (g1.x * pow(clamp(dot(f1, snV), 0.0, 1.0), 40.0) + g2.x * snFade2 * pow(clamp(dot(f2, snV), 0.0, 1.0), 40.0));
  reflectedLight.directSpecular += (snSpark * 2.6 + reflectedLight.indirectDiffuse * snAmb * 2.2) * snSoft * (1.0 - snDirt * 0.8);
}`;

/** Snow material for one ball. Shares its program with all other snow materials. */
export function snowMat(ctx: BuildCtx, u: SnowUniforms, color: THREE.ColorRepresentation = 0xdbe8f7): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0 });
  return patchFx(m, ctx.fx, 1.15, (s) => {
    s.uniforms.uSnowDirt = u.dirt; s.uniforms.uSnowWear = u.wear; s.uniforms.uSnowSeed = u.seed;
    s.uniforms.uSnowCrack = u.crack; s.uniforms.uSnowGloss = u.gloss; s.uniforms.uSnowDirtCol = u.dirtColor;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>${PARS_V}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnowPos = position; vDent = aDent;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>${PARS_F}`)
      .replace('#include <color_fragment>', `#include <color_fragment>${COLOR_F}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${ROUGH_F}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${NORMAL_F}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${EMISSIVE_F}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${LIGHT_F}`);
  }, 'snow');
}
