// One draw call for every sprite effect. Particles are stateless: all motion, growth, colour change and erosion is a
// function of age and is evaluated in the vertex shader, so update() only advances a clock. Layers are ranges of the
// same instance buffer (drawn in order: back, mid, dyn, front).
import * as THREE from 'three';
import { getAtlas, type CellName } from './atlas.ts';
import { PALETTE, R, type Col } from './util.ts';

export const BACK = 0, MID = 1, DYN = 2, FRONT = 3;
const CAP = [320, 832, 128, 352];
const STRIDE = 48;

/** Parameters of one sprite. A single shared instance is filled in by the recipes and copied into the buffer. */
export class Sprite {
  cell = 0;
  x = 0; y = 0; z = 0; vx = 0; vy = 0; vz = 0;
  life = 0.3; delay = 0; drag = 0; grav = 0; rot = 0; spin = 0;
  /** size at birth and after the pop (metres) */
  w0 = 0.3; h0 = 0.3; w1 = 0.3; h1 = 0.3;
  /** how fast it grows from the first to the second size (1/s), size factor at the end of life */
  pop = 60; end = 1;
  /** 0 faces the camera, 1 lies on the floor, 2 points along its velocity, 3 same and gets shorter as it slows down */
  mode = 0;
  /** -0.5..0.5: point of the shape (along its x axis) that sits at the position */
  pivot = 0;
  /** erosion: start value, end value, when it starts (0..1 of life), how ragged */
  e0 = 0; e1 = 1; eAt = 0.3; noise = 0.5;
  a: Col = PALETTE.white; b: Col = PALETTE.white; o: Col = PALETTE.navy;
  /** outline width (0..0.9), additive 0..1, opacity */
  ow = 0.5; add = 0; alpha = 1;
  /** white core: depth at which it starts (above 1 = none), brightness; coreB = use colour b as core colour */
  core = 2; gain = 2.6; coreB = 0;
  /** seconds in which the whole shape is core-coloured */
  flash = 0;
  /** 0..1 of life when the fade-out starts (1 = none), flip speed (coins, confetti), sideways sway in metres */
  fade = 1; flip = 0; sway = 0;
}

const VERT = /* glsl */ `
attribute vec4 a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11;
uniform float uTime;
varying vec2 vUv; varying vec2 vLocal; varying vec3 vFill; varying vec3 vCore; varying vec4 vOut; varying vec4 vP; varying vec2 vQ;
void main() {
  float age = uTime - a0.w, life = a1.w;
  vUv = vec2(0.0); vLocal = vec2(0.0); vFill = vec3(0.0); vCore = vec3(0.0); vOut = vec4(0.0); vP = vec4(0.0); vQ = vec2(0.0);
  if (age < 0.0 || age >= life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float tn = age / life, seed = a10.w, drag = a2.x;
  float ek = exp(-drag * age);
  float k = drag > 0.001 ? (1.0 - ek) / drag : age;
  vec3 p = a0.xyz + a1.xyz * k;
  p.y -= 0.5 * a2.y * age * age;
  vec3 vel = a1.xyz * ek; vel.y -= a2.y * age;
  p.x += sin(age * 7.0 + seed * 40.0) * a11.z * min(age * 4.0, 1.0);
  float mode = a4.z;
  if (a2.y > 0.0 && p.y < 0.03) { p.y = 0.03; vel = vec3(a1.x, -0.01, 0.0); }
  vec2 size = mix(a3.xy, a3.zw, 1.0 - exp(-age * a4.x)) * mix(1.0, a4.y, tn * tn);
  float rot = a2.z + a2.w * age;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  if (mode > 1.5) {
    vec2 vv = vec2(dot(vel, right), dot(vel, up));
    rot = atan(vv.y, vv.x) + a2.z;
    if (mode > 2.5) size.x *= clamp(length(vel) / max(length(a1.xyz), 0.001), 0.15, 1.0);
  }
  if (a11.y != 0.0) size.x *= cos(age * a11.y + seed * 30.0);
  vec2 c = (position.xy - vec2(a4.w, 0.0)) * size;
  float cs = cos(rot), sn = sin(rot);
  c = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
  vec3 world = (mode > 0.5 && mode < 1.5) ? p + vec3(c.x, 0.0, -c.y) : p + right * c.x + up * c.y;
  vec4 vp = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * vp;
  // sprites in front of the fight plane get the depth of a point 0.8 m closer to the camera: a hit spark that
  // sits on a body must not be swallowed by it (sprites behind the plane and on the floor are occluded normally)
  if (a0.z >= 0.0 && !(mode > 0.5 && mode < 1.5)) {
    float zv = min(vp.z + 0.8, -0.1);
    gl_Position.z = (projectionMatrix[2][2] * zv + projectionMatrix[3][2]) / (-zv) * gl_Position.w;
  }
  vLocal = position.xy;
  vUv = a6.xy + (position.xy + 0.5) * a6.zw;
  vec3 fill = mix(a7.rgb, a8.rgb, smoothstep(0.1, 0.8, tn));
  vec3 core = a11.w > 0.5 ? a8.rgb * a10.y : mix(vec3(1.0), a7.rgb, 0.18) * a10.y;
  if (a11.w > 0.5) fill = a7.rgb;
  vFill = age < a10.z ? mix(vec3(1.0), a7.rgb, 0.18) * max(a10.y, 1.5) : fill;
  vCore = core;
  vOut = a9;
  float fade = 1.0 - clamp((tn - a11.x) / max(1.0 - a11.x, 0.001), 0.0, 1.0);
  vP = vec4(mix(a5.x, a5.y, smoothstep(a5.z, 1.0, tn)), a5.w, a10.x, a8.w * fade);
  vQ = vec2(a7.w, seed);
}`;

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv; varying vec2 vLocal; varying vec3 vFill; varying vec3 vCore; varying vec4 vOut; varying vec4 vP; varying vec2 vQ;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
void main() {
  vec4 t = texture2D(uAtlas, vUv, -0.6);
  // distance field units (1 = 1/16 of the sprite) per screen pixel
  float upx = max(length(dFdx(vLocal)), length(dFdy(vLocal))) * 16.0;
  float d = (t.r - 0.5) * 2.0;
  // erosion works on the depth inside the shape (G, in half cells = 8 distance units)
  float e = vP.x, f = t.g, dO = d + vOut.a;
  if (e > 0.0) {
    float n = vnoise(vLocal * 7.0 + vQ.y * 91.7) * 0.65 + vnoise(vLocal * 19.0 + vQ.y * 37.1) * 0.35 - 1.0;
    f = t.g + n * vP.y * min(e * 40.0, 1.0) - e;
    // the outline follows the retreating paint as a thin line (a thick one would leave thin parts as dark blobs)
    dO = min(dO, f * 8.0 + min(vOut.a, 0.28));
    d = min(d, f * 8.0);
  }
  float cOut = clamp(dO / upx + 0.5, 0.0, 1.0);
  float a = cOut * vP.w;
  if (a < 0.004) discard;
  float cFill = clamp(d / upx + 0.5, 0.0, 1.0);
  float cCore = clamp((f - vP.z) * 8.0 / upx + 0.5, 0.0, 1.0) * cFill;
  float cShade = clamp((t.b - 0.5) * 2.0 / upx + 0.5, 0.0, 1.0);
  vec3 col = mix(vFill, mix(vFill, vOut.rgb, 0.42), cShade);
  col = mix(vOut.rgb, col, cFill);
  col = mix(col, vCore, cCore);
  gl_FragColor = vec4(col * a, a * (1.0 - vQ.x));
}`;

export class SpriteBatch {
  readonly mesh: THREE.Mesh;
  readonly s = new Sprite();
  readonly cell: Record<CellName, number>;
  time = 0;
  private data: Float32Array;
  private ib: THREE.InstancedInterleavedBuffer;
  private rects: Float32Array;
  private depth: Float32Array;
  private start: number[] = [];
  private cur = [0, 0, 0, 0];
  private lo = [1e9, 1e9, 1e9, 1e9];
  private hi = [-1, -1, -1, -1];
  /** latest death time per layer: when everything is dead the ring starts at 0 again (stable draw order) */
  private until = [0, 0, 0, 0];
  private dynUsed = 0;
  private warm = 3;
  private mat: THREE.ShaderMaterial;
  private def = new Sprite();

  constructor() {
    const atlas = getAtlas();
    this.rects = atlas.rects; this.depth = atlas.depth; this.cell = atlas.cell;
    let total = 0;
    for (const c of CAP) { this.start.push(total); total += c; }
    this.data = new Float32Array(total * STRIDE);
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.ib = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1);
    this.ib.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 12; i++) geo.setAttribute(`a${i}`, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4));
    geo.instanceCount = total;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: { value: 0 }, uAtlas: { value: atlas.texture } },
      transparent: true, depthWrite: false, depthTest: true, premultipliedAlpha: true, blending: THREE.NormalBlending, side: THREE.DoubleSide, toneMapped: false,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 10;
  }

  /** reset the shared sprite to defaults and return it */
  at(cell: number, x: number, y: number, z: number): Sprite {
    const s = this.s; Object.assign(s, this.def);
    s.cell = cell; s.x = x; s.y = y; s.z = z;
    return s;
  }

  /** copy the shared sprite into a layer; `age` only for DYN sprites (they are rewritten every frame) */
  put(layer: number, age = 0): void {
    const s = this.s, t = this.time;
    let i: number;
    if (layer === DYN) { if (this.dynUsed >= CAP[DYN]) return; i = this.dynUsed++; }
    else {
      if (t > this.until[layer]) this.cur[layer] = 0;
      i = this.cur[layer]; this.cur[layer] = (i + 1) % CAP[layer];
      const end = t + s.delay + s.life; if (end > this.until[layer]) this.until[layer] = end;
    }
    if (i < this.lo[layer]) this.lo[layer] = i;
    if (i > this.hi[layer]) this.hi[layer] = i;
    const d = this.data, r = this.rects; let o = (this.start[layer] + i) * STRIDE; const c = s.cell * 4, md = this.depth[s.cell];
    d[o++] = s.x; d[o++] = s.y; d[o++] = s.z; d[o++] = layer === DYN ? t - age : t + s.delay;
    d[o++] = s.vx; d[o++] = s.vy; d[o++] = s.vz; d[o++] = s.life;
    d[o++] = s.drag; d[o++] = s.grav; d[o++] = s.rot; d[o++] = s.spin;
    d[o++] = s.w0; d[o++] = s.h0; d[o++] = s.w1; d[o++] = s.h1;
    d[o++] = s.pop; d[o++] = s.end; d[o++] = s.mode; d[o++] = s.pivot;
    d[o++] = s.e0 * md; d[o++] = s.e1 * md; d[o++] = s.eAt; d[o++] = s.noise * md;
    d[o++] = r[c]; d[o++] = r[c + 1]; d[o++] = r[c + 2]; d[o++] = r[c + 3];
    d[o++] = s.a[0]; d[o++] = s.a[1]; d[o++] = s.a[2]; d[o++] = s.add;
    d[o++] = s.b[0]; d[o++] = s.b[1]; d[o++] = s.b[2]; d[o++] = s.alpha;
    d[o++] = s.o[0]; d[o++] = s.o[1]; d[o++] = s.o[2]; d[o++] = s.ow;
    d[o++] = s.core * md; d[o++] = s.gain; d[o++] = s.flash; d[o++] = R();
    d[o++] = s.fade; d[o++] = s.flip; d[o++] = s.sway; d[o++] = s.coreB;
  }

  /** call before the loops write their DYN sprites of this frame */
  beginDyn(): void {
    const n = this.dynUsed, d = this.data, base = this.start[DYN];
    for (let i = 0; i < n; i++) d[(base + i) * STRIDE + 7] = 0;
    if (n > 0) { this.lo[DYN] = 0; if (n - 1 > this.hi[DYN]) this.hi[DYN] = n - 1; }
    this.dynUsed = 0;
  }

  update(dt: number): void {
    this.time += dt;
    this.mat.uniforms.uTime.value = this.time;
    let dirty = false;
    for (let l = 0; l < 4; l++) {
      if (this.hi[l] < 0) continue;
      this.ib.addUpdateRange((this.start[l] + this.lo[l]) * STRIDE, (this.hi[l] - this.lo[l] + 1) * STRIDE);
      this.lo[l] = 1e9; this.hi[l] = -1; dirty = true;
    }
    if (dirty) this.ib.needsUpdate = true;
    // nothing alive: no draw call (the first frames always draw, so that the shader is compiled before the first hit)
    if (this.warm > 0) this.warm--;
    else this.mesh.visible = this.dynUsed > 0 || this.time <= Math.max(this.until[0], this.until[1], this.until[3]);
  }

  clear(): void {
    this.data.fill(0); this.time = 0; this.dynUsed = 0;
    // everything has to be uploaded again
    for (let l = 0; l < 4; l++) { this.cur[l] = 0; this.until[l] = 0; this.lo[l] = 0; this.hi[l] = CAP[l] - 1; }
    this.mat.uniforms.uTime.value = 0;
  }

  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); }
}
