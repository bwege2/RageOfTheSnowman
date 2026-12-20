// Laser: thick twin beam with a white core, dark outline and a flowing pattern. One quad per beam.
import * as THREE from 'three';

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uLen, uTime, uPower; uniform vec3 uCol, uDark;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  float x = vUv.x * uLen, y = (vUv.y - 0.5) * 2.0;
  float aa = fwidth(y) * 1.2;
  // the two strands swing around each other close to the muzzle and merge further out
  float sw = 0.30 * exp(-x * 0.55) * sin(x * 7.0 - uTime * 38.0);
  float flick = 0.86 + 0.14 * step(0.5, fract(uTime * 30.0));
  float w = (0.34 + 0.05 * sin(x * 3.0 - uTime * 50.0)) * flick * uPower;
  // pointed start, blunt end
  float cap = clamp(x / 0.25, 0.0, 1.0) * clamp((uLen - x) / 0.08, 0.0, 1.0);
  w *= mix(0.45, 1.0, cap);
  float d = min(abs(y - sw), abs(y + sw));
  // chunks of flow that run along the beam
  float seg = floor(x * 2.2 - uTime * 26.0);
  float bump = (hash(seg) - 0.5) * 0.16 * step(0.5, fract(x * 2.2 - uTime * 26.0) + 0.2);
  w += bump * uPower;
  float cOut = 1.0 - smoothstep(w + 0.2 - aa, w + 0.2 + aa, d);
  float cCol = 1.0 - smoothstep(w - aa, w + aa, d);
  float cCore = 1.0 - smoothstep(w * 0.45 - aa, w * 0.45 + aa, d);
  if (cOut < 0.004) discard;
  vec3 col = mix(uDark, uCol, cCol);
  col = mix(col, vec3(3.2, 3.0, 2.8), cCore);
  gl_FragColor = vec4(col * cOut, cOut);
}`;

export class Beam {
  readonly mesh: THREE.Mesh;
  used = false;
  private u = { uLen: { value: 1 }, uTime: { value: 0 }, uPower: { value: 1 }, uCol: { value: new THREE.Vector3(1.6, 0.12, 0.2) }, uDark: { value: new THREE.Vector3(0.12, 0.0, 0.03) } };
  constructor(geo: THREE.BufferGeometry) {
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, transparent: true, depthWrite: false,
      premultipliedAlpha: true, side: THREE.DoubleSide, toneMapped: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.visible = false;
  }
  set(x: number, y: number, z: number, dir: number, power: number, len: number, time: number): void {
    const h = 0.34;
    this.mesh.position.set(x + dir * len / 2, y, z); this.mesh.scale.set(len * dir, h, 1);
    this.u.uLen.value = len; this.u.uTime.value = time; this.u.uPower.value = Math.max(0.2, Math.min(power, 1.6));
    this.mesh.visible = len > 0.02;
  }
  static geometry(): THREE.BufferGeometry { return new THREE.PlaneGeometry(1, 1); }
  dispose(): void { (this.mesh.material as THREE.Material).dispose(); }
}
