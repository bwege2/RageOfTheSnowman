// Plays sounds by name. Everything is optional: without files the game is silent but works.
import type { AnnouncerLine, MusicManifest, MusicName, SfxManifest, SfxName, VoiceLine, VoiceSet } from './names.ts';

const BASE = './audio/';
interface SfxOpts { x?: number; gain?: number; pitch?: number; delay?: number }

export class AudioEngine {
  private ac: AudioContext | null = null;
  private master!: GainNode; private out!: DynamicsCompressorNode; private bSfx!: GainNode; private bMusic!: GainNode; private bVoice!: GainNode; private bCrowd!: GainNode; private duckNode!: GainNode; private filter!: BiquadFilterNode;
  private buffers = new Map<string, AudioBuffer>();
  private waiting = new Map<string, Promise<AudioBuffer | null>>();
  private man: SfxManifest | null = null;
  private mus: MusicManifest | null = null;
  private now: { name: MusicName; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private wanted: MusicName | null = null;
  private tracks: string[] = [];
  private loops = new Map<string, { src: AudioBufferSourceNode; gain: GainNode }>();
  private last = new Map<string, number>();
  vol = { master: 0.8, music: 0.55, sfx: 0.9, voice: 0.9 };
  muted = false;
  /** centre of the picture for stereo panning */
  listenX = 0;

  /** must be called from a user gesture at least once */
  unlock(): void {
    if (!this.ac) {
      const AC = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ac = (this.ac = new AC({ latencyHint: 'interactive' }));
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.14;
      this.out = comp; this.master = ac.createGain(); this.master.connect(comp); comp.connect(ac.destination);
      this.filter = ac.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 20000; this.filter.connect(this.master);
      this.duckNode = ac.createGain(); this.duckNode.connect(this.filter);
      this.bMusic = ac.createGain(); this.bMusic.connect(this.duckNode);
      this.bSfx = ac.createGain(); this.bSfx.connect(this.filter);
      // the audience falls silent together with the music when the announcer speaks
      this.bCrowd = ac.createGain(); this.bCrowd.connect(this.duckNode);
      this.bVoice = ac.createGain(); this.bVoice.connect(this.master);
      this.applyVolume();
      if (this.wanted) { const n = this.wanted; this.wanted = null; void this.music(n); }
    }
    if (this.ac.state === 'suspended') void this.ac.resume();
  }
  /** head room: a knock-out plays ten sounds at once, the limiter should only touch the peaks */
  private static readonly TRIM = { sfx: 0.7, voice: 0.8, crowd: 0.8 };
  applyVolume(): void {
    if (!this.ac) return;
    const t = this.ac.currentTime, v = this.vol, T = AudioEngine.TRIM;
    this.master.gain.setTargetAtTime(this.muted ? 0 : v.master, t, 0.02); this.bMusic.gain.setTargetAtTime(v.music, t, 0.05); this.bSfx.gain.setTargetAtTime(v.sfx * T.sfx, t, 0.02); this.bCrowd.gain.setTargetAtTime(v.sfx * T.crowd, t, 0.02); this.bVoice.gain.setTargetAtTime(v.voice * T.voice, t, 0.02);
  }
  async loadManifests(): Promise<void> {
    const get = async <T>(f: string) => { try { const r = await fetch(BASE + f); return r.ok ? ((await r.json()) as T) : null; } catch { return null; } };
    [this.man, this.mus] = await Promise.all([get<SfxManifest>('sfx.json'), get<MusicManifest>('music.json')]);
  }
  private fetchBuf(file: string): Promise<AudioBuffer | null> {
    const have = this.buffers.get(file); if (have) return Promise.resolve(have);
    let p = this.waiting.get(file);
    if (!p) {
      p = (async () => {
        try {
          const r = await fetch(BASE + file); if (!r.ok) return null;
          const data = await r.arrayBuffer();
          const ac = this.ac ?? new OfflineAudioContext(2, 44100, 44100);
          const b = await ac.decodeAudioData(data); this.buffers.set(file, b); return b;
        } catch { return null; } finally { this.waiting.delete(file); }
      })();
      this.waiting.set(file, p);
    }
    return p;
  }
  /** decode all short sounds in the background */
  async preload(): Promise<void> {
    if (!this.man) return;
    const files = new Set<string>();
    for (const s of Object.values(this.man.sfx)) s.files.forEach((f) => files.add(f));
    for (const v of Object.values(this.man.voices)) for (const l of Object.values(v)) l.files.forEach((f) => files.add(f));
    for (const a of Object.values(this.man.announcer)) a.files.forEach((f) => files.add(f));
    const list = [...files]; let i = 0;
    await Promise.all(Array.from({ length: 8 }, async () => { while (i < list.length) await this.fetchBuf(list[i++]); }));
  }

  private play(file: string, bus: GainNode, gain: number, rate: number, o: SfxOpts = {}, loop = false): { src: AudioBufferSourceNode; gain: GainNode } | null {
    const ac = this.ac; if (!ac || ac.state !== 'running') return null;
    const b = this.buffers.get(file); if (!b) { void this.fetchBuf(file); return null; }
    const src = ac.createBufferSource(); src.buffer = b; src.playbackRate.value = rate; src.loop = loop;
    const g = ac.createGain(); g.gain.value = gain; src.connect(g);
    if (o.x !== undefined) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.75, Math.min(0.75, (o.x - this.listenX) / 5)); g.connect(p); p.connect(bus); } else g.connect(bus);
    src.start(ac.currentTime + (o.delay ?? 0));
    return { src, gain: g };
  }
  private variant(files: string[], key: string): string {
    if (files.length < 2) return files[0];
    let i = Math.floor(Math.random() * files.length); if (i === this.last.get(key)) i = (i + 1) % files.length;
    this.last.set(key, i); return files[i];
  }
  private bus(name: SfxName): GainNode { return name.startsWith('crowd_') ? this.bCrowd : this.bSfx; }
  sfx(name: SfxName, o: SfxOpts = {}): void {
    const s = this.man?.sfx[name]; if (!s?.files.length || !this.ac) return;
    const r = s.pitch ?? 0.05;
    this.play(this.variant(s.files, name), this.bus(name), (s.gain ?? 1) * (o.gain ?? 1), (o.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * r), o);
  }
  voice(set: VoiceSet, line: VoiceLine, o: SfxOpts = {}): void {
    const s = this.man?.voices[set]?.[line] ?? this.man?.voices.snowman?.[line]; if (!s?.files.length || !this.ac) return;
    const r = s.pitch ?? 0.05;
    this.play(this.variant(s.files, set + line), this.bVoice, (s.gain ?? 1) * (o.gain ?? 1), (o.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * r), o);
  }
  /** false while the game has neither voices nor an announcer */
  get speaks(): boolean { const m = this.man; return !!m && Object.keys(m.voices).length + Object.keys(m.announcer).length > 0; }
  private annUntil = 0;
  announce(line: AnnouncerLine, delay = 0): void {
    const s = this.man?.announcer[line]; if (!s?.files.length || !this.ac) return;
    if (this.ac.currentTime < this.annUntil && (line === 'counter' || line.startsWith('combo'))) return;
    const f = this.variant(s.files, 'a' + line), r = this.play(f, this.bVoice, (s.gain ?? 1) * 1.05, 1, { delay });
    if (r) { this.annUntil = this.ac.currentTime + delay + (r.src.buffer?.duration ?? 1); this.duck(0.55, (r.src.buffer?.duration ?? 1) + delay); }
  }
  /** running sounds (saw, vacuum, big snowball). gain 0 stops them */
  loop(id: string, name: SfxName, gain: number, pitch = 1): void {
    const cur = this.loops.get(id), ac = this.ac; if (!ac) return;
    if (gain <= 0.001) { if (cur) { cur.gain.gain.setTargetAtTime(0, ac.currentTime, 0.05); cur.src.stop(ac.currentTime + 0.3); this.loops.delete(id); } return; }
    if (cur) { cur.gain.gain.setTargetAtTime(gain * (this.man?.sfx[name]?.gain ?? 1), ac.currentTime, 0.04); cur.src.playbackRate.setTargetAtTime(pitch, ac.currentTime, 0.05); return; }
    const s = this.man?.sfx[name]; if (!s?.files.length) return;
    const r = this.play(s.files[0], this.bus(name), 0.0001, pitch, {}, true); if (r) { if (s.loopEnd) { r.src.loopStart = s.loopStart ?? 0; r.src.loopEnd = s.loopEnd; } r.gain.gain.setTargetAtTime(gain * (s.gain ?? 1), ac.currentTime, 0.04); this.loops.set(id, r); }
  }
  stopLoops(): void { for (const id of [...this.loops.keys()]) this.loop(id, 'saw_idle', 0); }

  /** true if this place has a track of its own and does not just borrow one */
  owns(name: MusicName): boolean { return !!this.mus?.[name]?.file.includes(name); }
  async music(name: MusicName | null, fade = 0.6): Promise<void> {
    if (this.wanted === name) return;
    this.wanted = name;
    const ac = this.ac; if (!ac) return;
    const m = name ? this.mus?.[name] : null;
    // two places may share one track: then it simply goes on
    if (name && m && this.now && this.mus?.[this.now.name]?.file === m.file) { this.now.name = name; return; }
    const old = this.now; this.now = null;
    if (old) { old.gain.gain.setTargetAtTime(0, ac.currentTime, fade / 3); old.src.stop(ac.currentTime + fade + 0.3); }
    if (!m || !name) return;
    const b = await this.fetchBuf(m.file); if (!b || this.wanted !== name) return;
    // a decoded track needs 20 MB per minute: only this one and the one before stay in memory
    this.tracks = [m.file, ...this.tracks.filter((f) => f !== m.file)]; for (const f of this.tracks.splice(2)) this.buffers.delete(f);
    const src = ac.createBufferSource(); src.buffer = b;
    if (m.loopEnd) { src.loop = true; src.loopStart = m.loopStart ?? 0; src.loopEnd = m.loopEnd; }
    const g = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(m.gain ?? 1, ac.currentTime, old ? fade / 3 : 0.02); src.connect(g); g.connect(this.bMusic); src.start();
    this.now = { name, src, gain: g };
  }
  duck(to: number, seconds: number): void {
    const ac = this.ac; if (!ac) return;
    const g = this.duckNode.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.03); g.setTargetAtTime(1, t + seconds, 0.25);
  }
  /** 0 = normal, 1 = muffled (slow motion, pause) */
  muffle(v: number): void { if (this.ac) this.filter.frequency.setTargetAtTime(20000 * Math.pow(0.028, v), this.ac.currentTime, 0.05); }
}
export const audio = new AudioEngine();
