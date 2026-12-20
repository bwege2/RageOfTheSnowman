// Screen-filling moments. "Backdrop" is drawn in screen space but on world geometry behind the fighters (a wall at
// z = -1.6 and a sheet just above the floor), so fighters stay readable in front of it. "Overlay" covers everything
// and is only used for flashes of two or three frames.
import * as THREE from 'three';
import type { Col } from './util.ts';

const VERT = /* glsl */ `
uniform float uNdc;
varying vec4 vClip;
void main() {
  vec4 p = uNdc > 0.5 ? vec4(position.xy, 0.0, 1.0) : projectionMatrix * viewMatrix * vec4(position, 1.0);
  vClip = p; gl_Position = p;
}`;
const FRAG = /* glsl */ `
varying vec4 vClip;
uniform vec2 uCenter; uniform float uAspect, uSeed;
uniform vec4 uBg; uniform vec3 uLine, uInk, uInk2;
// x = line amount (0..1 share of rays), y = radius where rays start, z = ink blot radius, w = band half height
uniform vec4 uA;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  vec2 q = vClip.xy / vClip.w, d = q - uCenter; d.x *= uAspect;
  float r = length(d), a = atan(d.y, d.x);
  vec3 col = uBg.rgb; float al = uBg.a;
  // hard-edged rays that start as a point and widen outwards
  float fa = a / 6.2832 * 72.0, id = floor(fa), fr = abs(fract(fa) - 0.5);
  float h1 = hash(id + uSeed), h2 = hash(id * 1.7 + uSeed * 3.1 + 5.0);
  float start = uA.y * (0.5 + h2);
  float ray = step(1.0 - uA.x, h1) * step(fr, 0.46 * h2 * clamp((r - start) / (0.6 + h1), 0.0, 1.0)) * step(start, r);
  col = mix(col, uLine, ray); al = max(al, ray);
  // band through the centre (cut-in streak)
  float band = step(abs(d.y + d.x * 0.12), uA.w * (1.0 + 0.5 * hash(floor(q.x * 9.0) + uSeed)));
  col = mix(col, uInk2, band); al = max(al, band);
  // lumpy two-tone ink blot with a halftone rim
  float lump = 1.0 + 0.16 * sin(a * 5.0 + uSeed) + 0.09 * sin(a * 11.0 + uSeed * 2.3) + 0.06 * sin(a * 23.0 - uSeed);
  float rb = uA.z * lump;
  vec2 cell = fract(q * vec2(uAspect, 1.0) * 26.0) - 0.5;
  float dots = step(length(cell), 0.62 * clamp(1.0 - (r - rb * 1.25) / (rb * 0.75 + 0.001), 0.0, 1.0));
  float ink2 = max(step(r, rb * 1.3), dots) * step(0.001, uA.z);
  col = mix(col, uInk2, ink2); al = max(al, ink2);
  float ink = step(r, rb) * step(0.001, uA.z);
  col = mix(col, uInk, ink); al = max(al, ink);
  if (al < 0.004) discard;
  gl_FragColor = vec4(col * al, al);
}`;

export class ScreenFx {
  readonly mesh: THREE.Mesh;
  readonly u: { uNdc: { value: number }; uCenter: { value: THREE.Vector2 }; uAspect: { value: number }; uSeed: { value: number };
    uBg: { value: THREE.Vector4 }; uLine: { value: THREE.Vector3 }; uInk: { value: THREE.Vector3 }; uInk2: { value: THREE.Vector3 }; uA: { value: THREE.Vector4 } };
  /** world position of the centre */
  wx = 0; wy = 1;
  private v = new THREE.Vector3();

  constructor(overlay: boolean) {
    this.u = { uNdc: { value: overlay ? 1 : 0 }, uCenter: { value: new THREE.Vector2() }, uAspect: { value: 1.78 }, uSeed: { value: 0 },
      uBg: { value: new THREE.Vector4() }, uLine: { value: new THREE.Vector3(1, 1, 1) }, uInk: { value: new THREE.Vector3() }, uInk2: { value: new THREE.Vector3() }, uA: { value: new THREE.Vector4() } };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, transparent: true, depthWrite: false, depthTest: !overlay,
      premultipliedAlpha: true, side: THREE.DoubleSide, toneMapped: false });
    let geo: THREE.BufferGeometry;
    if (overlay) geo = new THREE.PlaneGeometry(2, 2);
    else {
      geo = new THREE.BufferGeometry();
      const X = 80, Y = 60, Z = -1.6, F = 0.014, N = 40;
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-X, F, Z, X, F, Z, X, Y, Z, -X, Y, Z, -X, F, N, X, F, N]), 3));
      geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 1, 4, 1, 0]);
    }
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = overlay ? 30 : 4; this.mesh.visible = false;
  }
  rgb(u: { value: THREE.Vector3 }, c: Col, g = 1): void { u.value.set(c[0] * g, c[1] * g, c[2] * g); }
  bg(c: Col, a: number, g = 1): void { this.u.uBg.value.set(c[0] * g, c[1] * g, c[2] * g, a); }
  /** project the world centre, follow the camera */
  track(cam: THREE.Camera): void {
    const v = this.v.set(this.wx, this.wy, 0).project(cam);
    this.u.uCenter.value.set(v.x, v.y);
    const e = cam.projectionMatrix.elements; this.u.uAspect.value = e[5] / e[0];
    if (this.u.uNdc.value < 0.5) this.mesh.position.x = cam.position.x;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
