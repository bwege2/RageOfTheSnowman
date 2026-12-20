// Render pipeline: scene -> MSAA half-float target -> bloom -> composite (tone map, grading, impact effects).
import * as THREE from 'three';

export type Quality = 'low' | 'medium' | 'high';

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const PREFILTER = /* glsl */ `
varying vec2 vUv; uniform sampler2D tex; uniform vec2 px; uniform float threshold;
vec3 tap(vec2 o) { vec3 c = min(texture2D(tex, vUv + o * px).rgb, vec3(24.0)); return c / (1.0 + max(c.r, max(c.g, c.b)) * 0.15); }
void main() {
  vec3 c = (tap(vec2(-1.0)) + tap(vec2(1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, -1.0))) * 0.25;
  float l = max(c.r, max(c.g, c.b));
  float soft = clamp(l - threshold + 0.4, 0.0, 0.8); soft = soft * soft / 3.2;
  gl_FragColor = vec4(c * max(soft, l - threshold) / max(l, 1e-4), 1.0);
}`;

const DOWN = /* glsl */ `
varying vec2 vUv; uniform sampler2D tex; uniform vec2 px;
void main() {
  vec3 c = texture2D(tex, vUv).rgb * 4.0;
  c += texture2D(tex, vUv + vec2(-px.x, -px.y)).rgb + texture2D(tex, vUv + vec2(px.x, -px.y)).rgb;
  c += texture2D(tex, vUv + vec2(-px.x, px.y)).rgb + texture2D(tex, vUv + vec2(px.x, px.y)).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0);
}`;

const UP = /* glsl */ `
varying vec2 vUv; uniform sampler2D tex; uniform sampler2D base; uniform vec2 px; uniform float mixv;
void main() {
  vec3 c = texture2D(tex, vUv + vec2(-px.x * 2.0, 0.0)).rgb + texture2D(tex, vUv + vec2(px.x * 2.0, 0.0)).rgb
         + texture2D(tex, vUv + vec2(0.0, px.y * 2.0)).rgb + texture2D(tex, vUv + vec2(0.0, -px.y * 2.0)).rgb;
  c += 2.0 * (texture2D(tex, vUv + vec2(-px.x, px.y)).rgb + texture2D(tex, vUv + px).rgb
         + texture2D(tex, vUv + vec2(px.x, -px.y)).rgb + texture2D(tex, vUv - px).rgb);
  gl_FragColor = vec4(texture2D(base, vUv).rgb + c / 12.0 * mixv, 1.0);
}`;

const COMPOSITE = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tex, bloomTex;
uniform float bloom, exposure, saturation, vignette, grain, time, aspect;
uniform vec3 shadowTint, highTint;
uniform float chroma, radial, flash, impact, fade, desat, heat, glitch;
uniform vec2 center;
uniform vec3 flashColor, impactColor, fadeColor;

vec3 sampleScene(vec2 uv) { return texture2D(tex, uv).rgb + texture2D(bloomTex, uv).rgb * bloom; }
// Uchimura / Gran Turismo curve: punchy, keeps mid tones where the artist put them
vec3 curve(vec3 x) {
  const float P = 1.0, a = 1.08, m = 0.24, l = 0.4, c = 1.28, b = 0.0;
  float l0 = ((P - m) * l) / a; float S0 = m + l0; float S1 = m + a * l0; float C2 = (a * P) / (P - S1); float CP = -C2 / P;
  vec3 w0 = 1.0 - smoothstep(vec3(0.0), vec3(m), x); vec3 w2 = step(vec3(m + l0), x); vec3 w1 = 1.0 - w0 - w2;
  return (m * pow(x / m, vec3(c)) + b) * w0 + (m + a * (x - m)) * w1 + (P - (P - S1) * exp(CP * (x - S0))) * w2;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = vUv;
  if (heat > 0.001) uv += vec2(sin(uv.y * 42.0 + time * 5.0), cos(uv.x * 31.0 + time * 4.0)) * 0.0016 * heat;
  // a broken video stream: lines jump sideways, some blocks show another part of the picture
  float torn = 0.0;
  if (glitch > 0.01) {
    float s = mod(floor(time * 24.0), 61.0), row = floor(uv.y * (7.0 + 20.0 * hash(vec2(s, 4.0)))); vec2 cell = floor(uv * vec2(14.0, 8.0));
    torn = step(1.0 - 0.55 * glitch, hash(vec2(row, s)));
    uv.x += torn * (hash(vec2(row, s + 3.0)) - 0.5) * 0.2 * glitch;
    if (hash(cell + s * 0.37) > 1.0 - 0.1 * glitch) uv += (vec2(hash(cell + s), hash(cell.yx + s)) - 0.5) * 0.3;
  }
  vec2 d = uv - center;
  vec3 col;
  if (radial > 0.002) {
    col = vec3(0.0);
    float j = hash(vUv * 731.0 + time) * 0.5;
    for (int i = 0; i < 8; i++) col += sampleScene(uv - d * radial * (float(i) + j) / 8.0);
    col /= 8.0;
  } else col = sampleScene(uv);
  if (chroma > 0.0002) {
    vec2 o = d * chroma;
    col.r = mix(col.r, sampleScene(uv + o).r, 0.85);
    col.b = mix(col.b, sampleScene(uv - o).b, 0.85);
  }
  if (torn > 0.5) { vec2 o = vec2(0.014 * glitch, 0.0); col.r = mix(col.r, sampleScene(uv + o).r, 0.9); col.b = mix(col.b, sampleScene(uv - o).b, 0.9); }
  col *= exposure;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col *= mix(shadowTint, highTint, smoothstep(0.0, 0.7, l));
  col = max(mix(vec3(l), col, saturation * (1.0 - desat)), 0.0);
  // half per channel (pleasant highlight bleaching), half hue preserving (keeps fairy lights colourful)
  float mx = max(col.r, max(col.g, col.b)) + 1e-5;
  vec3 hue = col / mx * curve(vec3(mx)).r;
  col = mix(curve(col), hue, 0.45);
  vec2 v = (vUv - 0.5) * vec2(aspect / 1.78, 1.0);
  col *= 1.0 - vignette * smoothstep(0.25, 0.95, length(v) * 1.25);
  col = mix(col, flashColor, flash);
  if (impact > 0.01) {
    float g = dot(col, vec3(0.3, 0.6, 0.1));
    float t = smoothstep(0.30, 0.36, g);
    vec3 two = mix(impactColor, vec3(1.0), t);
    if (impact > 1.01) two = mix(vec3(1.0), vec3(0.02, 0.02, 0.05), t);
    col = mix(col, two, min(impact, 1.0));
  }
  col = mix(col, fadeColor, fade);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  col += (hash(vUv * 917.0 + fract(time)) - 0.5) * grain;
  gl_FragColor = vec4(col, 1.0);
}`;

export class Pipeline {
  readonly renderer: THREE.WebGLRenderer;
  /** impact effects, set by the game every frame */
  readonly fx = {
    chroma: 0, radial: 0, centerX: 0.5, centerY: 0.5, flash: 0, flashColor: new THREE.Color(1, 1, 1),
    /** 0 off, 1 two-tone impact frame, 2 inverted impact frame */
    impact: 0, impactColor: new THREE.Color('#08101f'), fade: 0, fadeColor: new THREE.Color(0, 0, 0), desat: 0, heat: 0, glitch: 0,
  };
  readonly grade = {
    exposure: 1, saturation: 1.08, bloom: 0.55, threshold: 1.0, vignette: 0.42, grain: 0.022,
    shadows: new THREE.Color('#ffffff'), highlights: new THREE.Color('#ffffff'),
  };
  private sceneRT!: THREE.WebGLRenderTarget;
  private down: THREE.WebGLRenderTarget[] = [];
  private up: THREE.WebGLRenderTarget[] = [];
  private quad: THREE.Mesh;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mPre: THREE.ShaderMaterial;
  private mDown: THREE.ShaderMaterial;
  private mUp: THREE.ShaderMaterial;
  private mComp: THREE.ShaderMaterial;
  private w = 1;
  private h = 1;
  private levels = 5;
  quality: Quality = 'high';
  /** additional resolution factor (dynamic resolution) */
  resScale = 1;

  constructor(canvas: HTMLCanvasElement, quality: Quality = 'high') {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.info.autoReset = false;
    const mk = (fs: string, u: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.mPre = mk(PREFILTER, { tex: { value: null }, px: { value: new THREE.Vector2() }, threshold: { value: 1 } });
    this.mDown = mk(DOWN, { tex: { value: null }, px: { value: new THREE.Vector2() } });
    this.mUp = mk(UP, { tex: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() }, mixv: { value: 1 } });
    this.mComp = mk(COMPOSITE, {
      tex: { value: null }, bloomTex: { value: null }, bloom: { value: 0 }, exposure: { value: 1 }, saturation: { value: 1 },
      vignette: { value: 0 }, grain: { value: 0 }, time: { value: 0 }, aspect: { value: 1.78 },
      shadowTint: { value: this.grade.shadows }, highTint: { value: this.grade.highlights },
      chroma: { value: 0 }, radial: { value: 0 }, center: { value: new THREE.Vector2(0.5, 0.5) },
      flash: { value: 0 }, flashColor: { value: this.fx.flashColor }, impact: { value: 0 }, impactColor: { value: this.fx.impactColor },
      fade: { value: 0 }, fadeColor: { value: this.fx.fadeColor }, desat: { value: 0 }, heat: { value: 0 }, glitch: { value: 0 },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mComp);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.setQuality(quality);
  }

  setQuality(q: Quality) {
    this.quality = q;
    this.levels = q === 'low' ? 3 : 5;
    this.resize(this.w, this.h);
  }

  /** css pixels */
  resize(w: number, h: number) {
    this.w = Math.max(1, w); this.h = Math.max(1, h);
    const cap = this.quality === 'high' ? 1.5 : this.quality === 'medium' ? 1 : 0.75;
    const dpr = Math.min(globalThis.devicePixelRatio || 1, cap) * this.resScale * (this.quality === 'low' && (globalThis.devicePixelRatio || 1) <= 1 ? 0.75 : 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.w, this.h, false);
    const pw = Math.max(2, Math.floor(this.w * dpr)), ph = Math.max(2, Math.floor(this.h * dpr));
    this.sceneRT?.dispose();
    for (const t of [...this.down, ...this.up]) t.dispose();
    const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false } as const;
    this.sceneRT = new THREE.WebGLRenderTarget(pw, ph, { ...opt, depthBuffer: true, samples: this.quality === 'low' ? 0 : 4 });
    this.down = []; this.up = [];
    let x = pw, y = ph;
    for (let i = 0; i < this.levels; i++) {
      x = Math.max(2, x >> 1); y = Math.max(2, y >> 1);
      this.down.push(new THREE.WebGLRenderTarget(x, y, opt));
      if (i < this.levels - 1) this.up.push(new THREE.WebGLRenderTarget(x, y, opt));
    }
  }

  private pass(m: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCam);
  }

  /** builds all shader programs of a scene without blocking, so that nothing stutters later */
  async compile(scene: THREE.Scene, camera: THREE.Camera): Promise<void> {
    const r = this.renderer; r.setRenderTarget(this.sceneRT);
    const ready = r.compileAsync(scene, camera); r.setRenderTarget(null);
    await Promise.race([ready, new Promise((ok) => setTimeout(ok, 6000))]).catch(() => {});
  }

  /** the same for a few objects that join the scene later; does not wait */
  warm(o: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene): Promise<unknown> {
    const r = this.renderer; r.setRenderTarget(this.sceneRT); const done = r.compileAsync(o, camera, scene).catch(() => {}); r.setRenderTarget(null);
    o.traverse((c) => { const m = (c as THREE.Mesh).material; for (const x of Array.isArray(m) ? m : m ? [m] : []) { const t = (x as THREE.MeshBasicMaterial).map; if (t) r.initTexture(t); } });
    return done;
  }

  render(scene: THREE.Scene, camera: THREE.Camera, time: number) {
    const r = this.renderer;
    r.info.reset();
    r.setRenderTarget(this.sceneRT);
    r.autoClear = true;
    r.render(scene, camera);
    let src: THREE.WebGLRenderTarget = this.sceneRT;
    for (let i = 0; i < this.levels; i++) {
      const m = i === 0 ? this.mPre : this.mDown;
      m.uniforms.tex.value = src.texture;
      m.uniforms.px.value.set(1 / src.width, 1 / src.height);
      if (i === 0) m.uniforms.threshold.value = this.grade.threshold;
      this.pass(m, this.down[i]);
      src = this.down[i];
    }
    for (let i = this.levels - 2; i >= 0; i--) {
      this.mUp.uniforms.tex.value = src.texture;
      this.mUp.uniforms.base.value = this.down[i].texture;
      this.mUp.uniforms.px.value.set(1 / src.width, 1 / src.height);
      this.pass(this.mUp, this.up[i]);
      src = this.up[i];
    }
    const u = this.mComp.uniforms, g = this.grade, f = this.fx;
    u.tex.value = this.sceneRT.texture; u.bloomTex.value = src.texture;
    u.bloom.value = g.bloom * (this.levels === 3 ? 0.8 : 0.5); u.exposure.value = g.exposure; u.saturation.value = g.saturation;
    u.vignette.value = g.vignette; u.grain.value = g.grain; u.time.value = time % 100; u.aspect.value = this.w / this.h;
    u.chroma.value = f.chroma; u.radial.value = f.radial; u.center.value.set(f.centerX, f.centerY); u.flash.value = f.flash;
    u.impact.value = f.impact; u.fade.value = f.fade; u.desat.value = f.desat; u.heat.value = f.heat; u.glitch.value = f.glitch;
    this.pass(this.mComp, null);
  }
}
