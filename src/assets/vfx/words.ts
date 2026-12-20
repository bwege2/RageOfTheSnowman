// Comic words ("BONK!"): thick slanted lettering drawn once per text to a canvas, shown on pooled quads that pop
// with overshoot, shake and fly off.
import * as THREE from 'three';

const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */ `
varying vec2 vUv; uniform sampler2D map; uniform float uAlpha, uFlash;
void main() {
  vec4 t = texture2D(map, vUv);
  if (t.a * uAlpha < 0.01) discard;
  vec3 c = t.rgb * (1.12 + 2.2 * uFlash);
  gl_FragColor = vec4(c, t.a) * uAlpha;
}`;
const FONT = '"Impact", "Haettenschweiler", "Arial Black", "Anton", "League Gothic", "DejaVu Sans Condensed", "Liberation Sans Narrow", "Arial Narrow", sans-serif';
const CW = 512, CH = 256, POOL = 5, CACHE = 28, LIFE = 0.72;

/** w, h: half size of the painted text on the 2 x 1 plane */
interface Entry { tex: THREE.CanvasTexture; used: number; w: number; h: number }
const SIZE = 0.58;
interface Word { mesh: THREE.Mesh; u: { map: { value: THREE.Texture | null }; uAlpha: { value: number }; uFlash: { value: number } }; age: number; x: number; y: number; z: number; dir: number; scale: number; tilt: number; on: boolean }

function hashStr(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** one long line would be shrunk until nobody can read it: two lines instead */
function split(s: string): string[] {
  if (s.length < 11 || !s.trim().includes(' ')) return [s];
  const mid = (s.length - 1) / 2; let best = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return [s.slice(0, best), s.slice(best + 1)];
}

function draw(text: string, color: number | undefined): Omit<Entry, 'used'> {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH;
  const g = c.getContext('2d')!;
  let h = hashStr(text);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 >>> 0; return h / 4294967296; };
  const lines = split(text.toUpperCase());
  let px = lines.length > 1 ? 104 : 150;
  const font = () => { g.font = `italic 900 ${px}px ${FONT}`; };
  font();
  const gap = 5, sum = (l: number[]) => l.reduce((a, b) => a + b, 0), measure = () => lines.map((l) => [...l].map((ch) => g.measureText(ch).width + gap));
  let widths = measure(), total = Math.max(...widths.map(sum));
  const max = CW - 96;
  if (total > max) { px = Math.max(40, Math.floor(px * max / total)); font(); widths = measure(); total = Math.max(...widths.map(sum)); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.miterLimit = 2;
  const base = color === undefined ? null : new THREE.Color(color);
  const top = base ? `#${base.clone().lerp(new THREE.Color(0xffffff), 0.55).getHexString()}` : '#fff36b';
  const bot = base ? `#${base.getHexString()}` : '#ff6a1a';
  const pos: [number, number, number][] = [], chars: string[] = [];
  lines.forEach((l, n) => {
    let x = CW / 2 - sum(widths[n]) / 2; const y = CH / 2 + (n - (lines.length - 1) / 2) * px * 0.98;
    [...l].forEach((ch, i) => { chars.push(ch); pos.push([x + widths[n][i] / 2, y + (rnd() - 0.5) * px * 0.14 + 4, (rnd() - 0.5) * 0.2]); x += widths[n][i]; });
  });
  const each = (fn: (ch: string) => void, dx = 0, dy = 0) => chars.forEach((ch, i) => { g.save(); g.translate(pos[i][0] + dx, pos[i][1] + dy); g.rotate(pos[i][2]); fn(ch); g.restore(); });
  const ow = Math.max(14, px * 0.2);
  // hard drop shadow and heavy outline first, for the whole word, so that no letter cuts into its neighbour
  g.strokeStyle = '#05061a'; g.fillStyle = '#05061a'; g.lineWidth = ow * 1.5;
  each((ch) => { g.strokeText(ch, 0, 0); }, px * 0.05, px * 0.08);
  each((ch) => { g.strokeText(ch, 0, 0); });
  g.strokeStyle = '#ffffff'; g.lineWidth = ow * 0.5;
  each((ch) => { g.strokeText(ch, 0, 0); });
  each((ch) => {
    const gr = g.createLinearGradient(0, -px * 0.4, 0, px * 0.4);
    gr.addColorStop(0, top); gr.addColorStop(0.5, top); gr.addColorStop(0.52, bot); gr.addColorStop(1, bot);
    g.fillStyle = gr; g.fillText(ch, 0, 0);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex: t, w: (total + ow * 1.5) / CW, h: (px * ((lines.length - 1) * 0.98 + 0.92) + ow * 1.5) / CW };
}

export class Words {
  readonly group = new THREE.Group();
  private cache = new Map<string, Entry>();
  private pool: Word[] = [];
  private geo = new THREE.PlaneGeometry(2, 1);
  private tick = 0;
  private next = 0;
  private blank: THREE.DataTexture;

  constructor() {
    this.blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.blank.needsUpdate = true;
    for (let i = 0; i < POOL; i++) {
      const u = { map: { value: this.blank as THREE.Texture | null }, uAlpha: { value: 0 }, uFlash: { value: 0 } };
      const mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, depthTest: false,
        premultipliedAlpha: true, toneMapped: false }));
      mesh.frustumCulled = false; mesh.renderOrder = 14; mesh.visible = false;
      this.group.add(mesh);
      this.pool.push({ mesh, u, age: 0, x: 0, y: 0, z: 0, dir: 1, scale: 1, tilt: 0, on: false });
    }
  }

  /** half width and half height of a word at scale 1, in metres */
  size(text: string): { w: number; h: number } { const e = this.entry(text); return { w: e.w * SIZE, h: e.h * SIZE }; }

  private entry(text: string, color?: number): Entry {
    const key = color === undefined ? text : `${text}|${color}`;
    let e = this.cache.get(key);
    if (!e) {
      if (this.cache.size >= CACHE) {
        let old = '', t = Infinity;
        for (const [k, v] of this.cache) if (v.used < t) { t = v.used; old = k; }
        const o = this.cache.get(old); if (o && !this.pool.some((w) => w.on && w.u.map.value === o.tex)) { o.tex.dispose(); this.cache.delete(old); }
      }
      e = { ...draw(text, color), used: 0 }; this.cache.set(key, e);
    }
    e.used = ++this.tick; return e;
  }

  show(text: string, x: number, y: number, z: number, dir: number, scale: number, color?: number, age = 0): void {
    const e = this.entry(text, color);
    let w = this.pool.find((p) => !p.on);
    if (!w) { w = this.pool[this.next]; this.next = (this.next + 1) % POOL; }
    w.on = true; w.age = age; w.x = x; w.y = y; w.z = z; w.dir = dir || 1; w.scale = scale; w.tilt = ((hashStr(text) + this.tick * 7919) % 100 / 100 - 0.5) * 0.3;
    w.u.map.value = e.tex; w.mesh.visible = true; w.mesh.name = text; w.mesh.userData.w = e.w; w.mesh.userData.h = e.h;
    this.place(w, null);
  }

  /** takes all words away at once (camera cuts) */
  hush(): void { for (const w of this.pool) { w.on = false; w.mesh.visible = false; } }

  private place(w: Word, cam: THREE.Camera | null): void {
    const t = w.age;
    const pop = 1 - 0.72 * Math.exp(-t * 34) * Math.cos(t * 36);
    const out = Math.max(0, (t - 0.46) / (LIFE - 0.46)), o2 = out * out;
    const sh = Math.exp(-t * 13) * 0.07 * w.scale, f = Math.floor(t * 60 + 0.5);
    const jx = Math.sin(f * 12.9898) * sh, jy = Math.cos(f * 78.233) * sh;
    const s = SIZE * w.scale * pop * (1 - o2 * 0.35);
    w.mesh.position.set(w.x + jx + w.dir * o2 * 0.5, w.y + jy + 0.07 * Math.min(t * 3, 1) + o2 * 0.55, w.z);
    w.mesh.scale.set(s, s, s);
    if (cam) w.mesh.quaternion.copy(cam.quaternion);
    w.mesh.rotateZ(w.tilt * (1 + Math.exp(-t * 20)) - w.dir * o2 * 0.5);
    w.u.uAlpha.value = 1 - o2; w.u.uFlash.value = t < 0.034 ? 1 : 0;
  }

  update(dt: number, cam: THREE.Camera): void {
    for (const w of this.pool) {
      if (!w.on) continue;
      w.age += dt;
      if (w.age >= LIFE) { w.on = false; w.mesh.visible = false; continue; }
      this.place(w, cam);
    }
  }
  /** first frames: draw everything once so that shaders are compiled before the first hit */
  warm(on: boolean): void { for (const w of this.pool) if (!w.on) { w.mesh.visible = on; w.u.uAlpha.value = on ? 0.02 : 0; w.mesh.scale.setScalar(0.0001); } }
  clear(): void { for (const w of this.pool) { w.on = false; w.mesh.visible = false; } }
  dispose(): void { for (const e of this.cache.values()) e.tex.dispose(); this.cache.clear(); this.geo.dispose(); this.blank.dispose(); for (const w of this.pool) (w.mesh.material as THREE.Material).dispose(); }
}
