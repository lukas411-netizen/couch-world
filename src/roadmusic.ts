// Road Trip music (bible pass 6, 2026-12-12). Composed for the game (tools/music/make.py) and played from public/music/.
// Each stop has a theme that loops (the BED) and a LIFT laid on top in sync when something big is on (fever, power, a boss).
// The map has its own little waltz. A win and a lose stinger close a stop.
// MIX: under the sound effects, always. Every hero sound (a plunge, a splat) dips the music for a moment (roadsfx calls
// duck()), and the power plunge's freeze muffles it. Volume (and off) is the ♪ button, saved on the phone.
import type { Audio } from './audio';

export type Track = 'driveway' | 'gas' | 'highway' | 'hail' | 'map';
interface Loop { b: AudioBuffer; start: number; len: number }
const KEY = 'cw.road.music';
const LIFT = 0.85;     // how loud the lift sits when it is on
const LEVEL = 1.5;     // the music before the player's volume (audio.ts musicBus is 0.32 under the master): about 12 dB under a plunge

export class RoadMusic {
  private loops = new Map<string, Promise<Loop | null>>();
  private one = new Map<string, Promise<AudioBuffer | null>>();
  private man: Promise<Record<string, { secs: number }>> | null = null;
  private out?: GainNode; private duckG?: GainNode; private lp?: BiquadFilterNode; private vol?: GainNode;
  private cur: { name: Track; bed: AudioBufferSourceNode; lift?: AudioBufferSourceNode; g: GainNode; lg: GainNode; t0: number; len: number } | null = null;
  private harm?: Record<string, { bpm: number; bpb: number; beats: number[][] }>;
  private want: Track | null = null;
  private liftOn = false;
  /** 0..1, the ♪ button. 0 = off */
  level = 0.7;
  constructor(private audio: Audio) {
    try { const v = localStorage.getItem(KEY); if (v !== null && isFinite(+v)) this.level = Math.max(0, Math.min(1, +v)); } catch { /* private mode */ }
    if (/[?&]nomusic\b/.test(location.search)) this.level = 0;
  }

  private base() { return (import.meta as any).env?.BASE_URL ?? '/'; }
  /** on the first touch: the chain music -> lowpass -> duck -> volume -> the music bus */
  init() {
    const ctx = this.audio.ctx; if (!ctx || this.out || !this.audio.musicBus) return;
    this.vol = ctx.createGain(); this.vol.gain.value = this.curve(this.level); this.vol.connect(this.audio.musicBus);
    this.duckG = ctx.createGain(); this.duckG.gain.value = 1; this.duckG.connect(this.vol);
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = 0.5; this.lp.connect(this.duckG);
    this.calmG = ctx.createGain(); this.calmG.gain.value = 1; this.calmG.connect(this.lp);
    this.out = ctx.createGain(); this.out.gain.value = LEVEL; this.out.connect(this.calmG);
    // the music bus in audio.ts was made for the old couch tune at 0.32; it carries ours as is
    if (this.want) { const w = this.want; this.want = null; this.play(w); }
  }
  private curve(v: number) { return v <= 0 ? 0 : v * v * 1.4; }   // the slider feels even to the ear
  setLevel(v: number) {
    this.level = Math.max(0, Math.min(1, v)); try { localStorage.setItem(KEY, String(this.level)); } catch { /* private mode */ }
    const ctx = this.audio.ctx; if (ctx && this.vol) this.vol.gain.setTargetAtTime(this.curve(this.level), ctx.currentTime, 0.05);
    if (this.level > 0 && this.want && this.out) { const w = this.want; this.want = null; this.play(w); }
  }

  private decode(url: string) {
    const ctx = this.audio.ctx!;
    return fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
      .then((ab) => new Promise<AudioBuffer>((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p && (p as any).catch) (p as any).catch(no); }));
  }
  private manifest() { return this.man ??= fetch(this.base() + 'music/manifest.json').then((r) => r.json()).catch(() => ({})); }
  /** a loop file: find the spike at the front (the loop starts 0.05 s after it), the loop's length is in the manifest */
  private loop(file: string, track: Track) {
    let p = this.loops.get(file);
    if (!p) {
      p = Promise.all([this.decode(this.base() + 'music/' + file + '.mp3'), this.manifest()]).then(([b, man]) => {
        const d = b.getChannelData(0), sr = b.sampleRate, lim = Math.min(d.length, Math.floor(sr * 0.3));
        let k = 0; while (k < lim && Math.abs(d[k]) < 0.25) k++;
        let best = k; for (let i = k; i < Math.min(lim, k + 24); i++) if (Math.abs(d[i]) > Math.abs(d[best])) best = i;
        const len = man[track]?.secs ?? (b.duration - 0.35);
        return { b, start: best / sr + 0.05, len };
      }).catch((e) => { console.warn('music', file, e); return null; });
      this.loops.set(file, p);
    }
    return p;
  }

  /** start a stop's theme (or the map's). The one playing fades out as the new one fades in. Same one: nothing happens */
  play(name: Track) {
    const ctx = this.audio.ctx;
    if (!ctx || !this.out || this.level <= 0) { this.want = name; return; }
    if (this.cur?.name === name) { this.want = null; return; }
    if (this.want === name) return;   // on its way
    this.want = name;
    void Promise.all([this.loop(name + '_bed', name), this.loop(name + '_lift', name)]).then(([bed, lift]) => {
      if (this.want !== name || !bed || !this.out) { if (this.want === name) this.want = null; return; }
      this.want = null;
      const now = ctx.currentTime, at = now + 0.05;
      this.stop(0.9);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(1, at + 1.4); g.connect(this.out);
      const mk = (l: Loop, to: AudioNode) => { const s = ctx.createBufferSource(); s.buffer = l.b; s.loop = true; s.loopStart = l.start; s.loopEnd = l.start + l.len; s.connect(to); s.start(at, l.start); return s; };
      const lg = ctx.createGain(); lg.gain.value = this.liftOn ? LIFT : 0; lg.connect(g);
      const b = mk(bed, g), lf = lift ? mk(lift, lg) : undefined;
      this.cur = { name, bed: b, lift: lf, g, lg, t0: at, len: bed.len };
      if (!this.harm) void fetch(this.base() + 'music/harmony.json').then((r) => r.json()).then((h) => { this.harm = h; }).catch(() => { this.harm = {}; });
    });
  }
  /** where the song is right now (Luke 2026-12-13, glass hits blend with the music): the notes of the chord playing (pitch
   *  classes, C = 0, strongest first) and seconds to the next sixteenth note. Null when no theme is playing or it is off */
  now(): { pcs: number[]; next16: number; beat: number } | null {
    const ctx = this.audio.ctx, c = this.cur, h = this.harm?.[c?.name ?? '']; if (!ctx || !c || !h || this.level <= 0) return null;
    const t = ctx.currentTime - c.t0; if (t < 0) return null;
    const b = ((t % c.len) * h.bpm) / 60, beat = 60 / h.bpm;
    return { pcs: h.beats[Math.floor(b) % h.beats.length] ?? [], next16: (Math.ceil(b * 4 + 1e-6) / 4 - b) * beat, beat };
  }
  /** fade the music out (seconds) */
  stop(fade = 0.6) {
    const ctx = this.audio.ctx, c = this.cur; this.cur = null; if (!ctx || !c) return;
    const now = ctx.currentTime;
    c.g.gain.cancelScheduledValues(now); c.g.gain.setValueAtTime(Math.max(0.0001, c.g.gain.value), now); c.g.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.05, fade));
    try { c.bed.stop(now + fade + 0.1); c.lift?.stop(now + fade + 0.1); } catch { /* gone */ }
    setTimeout(() => { try { c.g.disconnect(); } catch { /* gone */ } }, (fade + 0.3) * 1000);
  }
  /** fever, power, a boss: the extra layer comes in (or goes) on top, in time */
  lift(on: boolean) {
    if (on === this.liftOn) return; this.liftOn = on;
    const ctx = this.audio.ctx, c = this.cur; if (!ctx || !c) return;
    c.lg.gain.cancelScheduledValues(ctx.currentTime); c.lg.gain.setTargetAtTime(on ? LIFT : 0, ctx.currentTime, on ? 0.25 : 0.6);
  }
  /** the power plunge's freeze: the music goes under water, then BAM it comes back */
  private muf = false;
  muffle(on: boolean) {
    const ctx = this.audio.ctx; if (!ctx || !this.lp || on === this.muf) return; this.muf = on;
    const f = this.lp.frequency; f.cancelScheduledValues(ctx.currentTime); f.setTargetAtTime(on ? 380 : 20000, ctx.currentTime, on ? 0.08 : 0.25);
  }
  /** the calm between swarms (?waves): the music steps back and goes soft, then comes back as the next one hits */
  private calmG?: GainNode; private calmOn = false;
  calm(on: boolean) {
    const ctx = this.audio.ctx; if (!ctx || !this.calmG || on === this.calmOn) return; this.calmOn = on;
    const g = this.calmG.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(on ? 0.45 : 1, ctx.currentTime, on ? 0.5 : 0.15);
    if (!this.muf && this.lp) { const f = this.lp.frequency; f.cancelScheduledValues(ctx.currentTime); f.setTargetAtTime(on ? 1800 : 20000, ctx.currentTime, on ? 0.5 : 0.15); }
  }
  /** a hero sound plays: the music steps back for it (k = how big, 0..1) */
  duck(at: number, k: number) {
    const g = this.duckG?.gain; if (!g) return;
    try { g.cancelScheduledValues(at); g.setValueAtTime(Math.min(1, g.value), at); g.linearRampToValueAtTime(1 - 0.4 * Math.min(1, k), at + 0.03); g.setTargetAtTime(1, at + 0.3, 0.25); } catch { /* old Safari */ }
  }
  /** the end of a stop: the theme bows out and the stinger plays */
  sting(kind: 'win' | 'lose', delay = 0.35) {
    const ctx = this.audio.ctx; if (!ctx || !this.out) return;
    this.stop(kind === 'win' ? 0.4 : 0.8);
    if (this.level <= 0) return;
    let p = this.one.get(kind); if (!p) { p = this.decode(this.base() + 'music/' + kind + '.mp3').catch(() => null); this.one.set(kind, p); }
    const asked = ctx.currentTime;
    void p.then((b) => {
      if (!b || !this.out || ctx.currentTime - asked > 2) return;   // too late now: skip it
      const d = b.getChannelData(0); let k = 0; while (k < d.length && Math.abs(d[k]) < 0.002) k++;
      const s = ctx.createBufferSource(); s.buffer = b; const g = ctx.createGain(); g.gain.value = 0.9; s.connect(g); g.connect(this.out);
      s.start(Math.max(ctx.currentTime, asked + delay), Math.max(0, k - 32) / b.sampleRate);
    });
  }
  /** load a theme ahead of time so it starts the moment it is needed */
  warm(name: Track) { if (this.audio.ctx) { void this.loop(name + '_bed', name); void this.loop(name + '_lift', name); } }
  get playing() { return this.cur?.name ?? null; }
}
