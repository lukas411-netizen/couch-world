// Road Trip sound effects (bible pass 5, 2026-12-12). Real-sounding foley rendered ahead of time by tools/sfx/make.py into
// public/sfx/road/<name>_<take>.mp3: goo, rubber, glass, air, motors. Every play picks a different take than last time and
// nudges its pitch and level a little, so nothing sounds like a loop.
// MIX: four buses. HERO (plunges, splats, the cup on the glass) is always on top: when a hero sound plays the others duck for
// a moment. ACT (Dad's moves, bugs acting), WORLD (wiper, hail, horn, tyres, thunder), UI (ticks, chimes, cards) sit under it.
// Until the files have loaded (the first second after the first touch) the old synth sounds in audio.ts play instead.
// MIX PASS (2026-12-14, ?oldmix = the mix before it, for A/B):
// - LEVELS: every take is trimmed to match its brothers (src/roadmix.ts, measured by tools/sfx/loud.py for full range AND a
//   phone speaker), and a few sounds that matter for play but got lost on a phone (warnings, the boss, coins) come up (VOL2).
// - PHONE BASS: on a touch screen, sounds that are mostly bass (the boss arriving, a slam, the puffer's fuse) get a little
//   "virtual bass" (vb): their low end is bent into the overtones a phone speaker CAN play, so your ear still hears the thump.
// - VARIETY: squishy sounds get a random tone colour (tone) and never the same pitch twice running; a power-plunge squish is
//   sometimes doubled with a second take a hair later (dbl). The plunge's own recipe is untouched: it only gets the colour.
// - TRAFFIC: at most MAXV sounds at once. Past that a small sound is skipped and a plunge or warning takes the place of the
//   oldest small one; a burst of starts in one frame is thinned (BURST).
// - MUSIC: big moments (md) push the music down deeper and longer than a plunge (onBig -> roadmusic.big()).
import type { Audio } from './audio';
import { TRIM } from './roadmix';

type Bus = 'hero' | 'act' | 'world' | 'ui';
interface Def { bus: Bus; vol: number; jit?: number; vj?: number; gap?: number; max?: number; steal?: boolean; vb?: number; tone?: number; dbl?: number; md?: [number, number]; pri?: number }
// vol: level before the bus. jit: random pitch, semitones either way. vj: random level, 0..1. gap: least seconds between two
// starts (a second one sooner is dropped). max: voices of this sound at once; steal: past max the oldest fades out fast
// instead of the new one being dropped (plunges must always sound). MIX PASS: vb: phone virtual bass 0..1. tone: random
// tone colour, dB either way. dbl: chance of a quiet second take a hair later. md: [how far the music dips 0..1, seconds it
// stays down] for a big moment. pri: who wins when too many sounds play (default hero 3, ui 2, act/world 1)
const D: Record<string, Def> = {
  plunge_s: { bus: 'hero', vol: 0.95, jit: 0.8, vj: 0.1, max: 2, steal: true }, plunge_m: { bus: 'hero', vol: 0.95, jit: 0.8, vj: 0.1, max: 2, steal: true }, plunge_l: { bus: 'hero', vol: 1, jit: 0.6, vj: 0.08, max: 2, steal: true },
  squish: { bus: 'hero', vol: 0.62, jit: 1.5, vj: 0.2, max: 4, gap: 0.03, steal: true },
  land_glass: { bus: 'hero', vol: 0.75, jit: 1, vj: 0.15 }, slip: { bus: 'hero', vol: 0.85, jit: 1 },
  hop: { bus: 'act', vol: 0.6, jit: 1.2, vj: 0.15, gap: 0.05 }, letgo: { bus: 'act', vol: 0.75, jit: 0.8 },
  flick: { bus: 'act', vol: 0.32, jit: 1.5, vj: 0.2, gap: 0.08 }, peel: { bus: 'act', vol: 0.26, jit: 1, vj: 0.2, max: 1, gap: 0.06 },
  fall: { bus: 'act', vol: 0.5, jit: 0.6 }, oof: { bus: 'act', vol: 0.75, jit: 1 }, brace: { bus: 'act', vol: 0.35, jit: 1, max: 1 },
  bug_splat: { bus: 'act', vol: 0.42, jit: 1.5, vj: 0.2, max: 3, gap: 0.03 }, bug_tap: { bus: 'act', vol: 0.5, jit: 1.5, max: 3 },
  bug_thunk: { bus: 'act', vol: 0.55, jit: 1, max: 2 }, bug_boing: { bus: 'act', vol: 0.5, jit: 1.2, max: 2 }, bug_stab: { bus: 'act', vol: 0.55, jit: 1.2, max: 2 },
  bug_roll: { bus: 'act', vol: 0.5, jit: 1, max: 2 }, tox_splat: { bus: 'act', vol: 0.62, jit: 1, max: 2 },
  bee_buzz: { bus: 'act', vol: 0.4, jit: 0.6, max: 2 }, bee_dart: { bus: 'act', vol: 0.55, jit: 0.8, max: 2 },
  frog_croak: { bus: 'act', vol: 0.6, jit: 1, max: 2 }, frog_tongue: { bus: 'act', vol: 0.62, jit: 1, max: 2 },
  spider_web: { bus: 'act', vol: 0.55, jit: 1 }, spider_skitter: { bus: 'act', vol: 0.45, jit: 1, max: 2 },
  fuse: { bus: 'act', vol: 0.35, jit: 0.5, max: 2 }, puff_tick: { bus: 'act', vol: 0.45, jit: 0.3, max: 2 }, puff_pop: { bus: 'hero', vol: 0.95, jit: 0.8 },
  wiper_warn: { bus: 'world', vol: 0.62, jit: 0.3 }, wiper_sweep: { bus: 'world', vol: 0.7, jit: 0.5 }, wiper_squash: { bus: 'hero', vol: 0.55, jit: 1.2, max: 3, gap: 0.04 },
  wiped: { bus: 'hero', vol: 0.9, jit: 0.6 },
  tick: { bus: 'ui', vol: 0.4, jit: 0, max: 3 }, tier: { bus: 'ui', vol: 0.55 }, chain_break: { bus: 'ui', vol: 0.4, jit: 0.5 },
  blast: { bus: 'hero', vol: 0.9, jit: 0.4 }, fever_on: { bus: 'ui', vol: 0.6 }, fever_off: { bus: 'ui', vol: 0.4 },
  power_ready: { bus: 'ui', vol: 0.5 }, power_wind: { bus: 'act', vol: 0.6 }, power_freeze: { bus: 'act', vol: 0.55 }, power_go: { bus: 'act', vol: 0.6 },
  power_bam: { bus: 'hero', vol: 1 },
  horn: { bus: 'world', vol: 0.55, jit: 0.3 }, tyres: { bus: 'world', vol: 0.4, jit: 0.4 },
  hail: { bus: 'world', vol: 0.45, jit: 2, vj: 0.35, max: 5, gap: 0.015 }, hail_big: { bus: 'world', vol: 0.7, jit: 1, max: 3 }, hail_warn: { bus: 'world', vol: 0.5 },
  thunder: { bus: 'world', vol: 0.55, jit: 1 },
  coin: { bus: 'ui', vol: 0.3, jit: 0.4, vj: 0.2, max: 3, gap: 0.03 }, gold: { bus: 'ui', vol: 0.55 }, slurp: { bus: 'act', vol: 0.7 }, tool: { bus: 'ui', vol: 0.6 },
  sparkle: { bus: 'ui', vol: 0.4, jit: 1, max: 2 }, spare: { bus: 'ui', vol: 0.55 }, star: { bus: 'ui', vol: 0.6 },
  win: { bus: 'ui', vol: 0.7 }, lose: { bus: 'ui', vol: 0.7 }, slam: { bus: 'ui', vol: 0.6, jit: 0.5 }, click: { bus: 'ui', vol: 0.5, jit: 0.5 },
  // Luke 2026-12-13: every bug that flies in hits the GLASS too (his picks from /sfx/glass.html). Big ones ring, the rest thunk.
  // One big ring at a time and never two in a quick row, so a wave doesn't turn into a church bell
  glass_big: { bus: 'world', vol: 0.62, jit: 0.8, vj: 0.15, max: 1, gap: 0.45 }, glass_mid: { bus: 'world', vol: 0.5, jit: 1.2, vj: 0.2, max: 2, gap: 0.1, steal: true },
  // the zapper (Luke 2026-12-14: "i never hear a sfx when you press the zapper button"). These were never in this table, so
  // play() found no mix for them and stayed silent without falling back: every zapper (and Gail) sound was mute until now.
  // zap_press = the button, the loudest thing in the game, built for a phone speaker (tools/sfx/zap.py)
  zap_press: { bus: 'hero', vol: 1.3 }, zap: { bus: 'hero', vol: 1.1, jit: 0.5 }, zap_get: { bus: 'hero', vol: 0.8 },
  zap_fire: { bus: 'hero', vol: 1 }, zap_thunder: { bus: 'hero', vol: 1 }, zap_end: { bus: 'ui', vol: 0.6 },
  zap_crackle: { bus: 'act', vol: 0.55, jit: 1.5, vj: 0.2, max: 3, gap: 0.04 }, zap_hop: { bus: 'act', vol: 0.55, jit: 1, max: 2 },
  tip: { bus: 'ui', vol: 0.45, jit: 1 }, boss_in: { bus: 'world', vol: 0.8 }, sprinkler: { bus: 'world', vol: 0.55 }, squeegee: { bus: 'act', vol: 0.5 },
  // the lamp has no file yet (the synth in audio.ts plays): a mix line anyway, so it is ready when one is made
  lamp: { bus: 'ui', vol: 0.5, jit: 0.5 },
};
// MIX PASS 2026-12-14: what changed from the table above (the table stays as Luke approved it 2026-12-12, ?oldmix plays it).
// Levels in dB were read off tools/sfx/loud.py: a warning you must react to was 10-20 dB under a plunge on a phone
const MIX: Record<string, Partial<Def>> = {
  plunge_s: { tone: 2 }, plunge_m: { tone: 2 }, plunge_l: { tone: 2 },
  squish: { tone: 3.5, dbl: 0.35 }, wiper_squash: { tone: 3, dbl: 0.2 }, bug_splat: { tone: 3, dbl: 0.15 }, tox_splat: { tone: 2.5 }, puff_pop: { tone: 2 },
  hail_warn: { vol: 0.9, pri: 3 }, wiper_warn: { pri: 3 }, puff_tick: { vol: 0.85, vb: 0.6, pri: 3 }, fuse: { vol: 0.55, vb: 0.6, pri: 3 },
  boss_in: { vol: 1.1, vb: 1, pri: 3, md: [0.6, 1.4] }, slam: { vol: 0.75, vb: 0.8 }, bee_buzz: { vb: 0.6 }, oof: { vb: 0.5 },
  bug_thunk: { vb: 0.5 }, power_freeze: { vb: 0.6 }, sprinkler: { vb: 0.4 }, wiped: { vb: 0.4, md: [0.4, 0.5] }, thunder: { vb: 0.4 },
  coin: { vol: 0.42 }, tip: { vol: 0.63 }, click: { vol: 0.6 },
  power_bam: { md: [0.55, 0.7] }, blast: { md: [0.5, 0.6] }, zap_press: { md: [0.5, 0.5] }, zap_thunder: { md: [0.55, 1] }, zap_fire: { md: [0.45, 0.6] },
  tier: { md: [0.3, 0.6] }, star: { md: [0.3, 0.5] }, gold: { md: [0.3, 0.5] }, spare: { md: [0.35, 0.6] }, tool: { md: [0.35, 0.6] }, fever_on: { md: [0.25, 0.5] },
};
const MAXV = 12, BURST = 5;   // sounds at once; starts allowed in the same 40 ms
const PRI: Record<Bus, number> = { hero: 3, ui: 2, act: 1, world: 1 };
const VB_LEVEL = 0.9;   // the virtual bass layer at vb 1
const BUS_VOL: Record<Bus, number> = { hero: 1, act: 0.8, world: 0.7, ui: 0.62 };

interface Take { b: AudioBuffer; off: number }
export interface PlayOpts { vol?: number; rate?: number; at?: number; pan?: number; take?: number; tune?: (take: number, rate: number) => number }

export class RoadSfx {
  private takes = new Map<string, Take[]>();
  private lastTake = new Map<string, number>();
  private lastT = new Map<string, number>();
  private voices = new Map<string, { src: AudioBufferSourceNode; g: GainNode }[]>();
  private bus?: Record<Bus, GainNode>;
  private duck?: GainNode;
  private loading = false;
  ready = false;
  /** a hero sound starts: the music (roadmusic.ts) steps back for it too */
  onHero?: (at: number, k: number) => void;
  /** a big moment (md): the music dips deeper and longer (roadmusic.ts big()) */
  onBig?: (at: number, depth: number, hold: number) => void;
  /** ?oldmix: the mix Luke approved 2026-12-12, before the mix pass (the listen page flips this live) */
  oldMix = /[?&]oldmix\b/.test(location.search);
  /** phone speaker: a touch screen gets the virtual bass (?vb forces it on, ?novb off) */
  phone = /[?&]vb\b/.test(location.search) || (!/[?&]novb\b/.test(location.search) && typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
  /** sounds skipped because too many were playing (the listen page shows it) */
  dropped = 0;
  private live: { v: { src: AudioBufferSourceNode; g: GainNode }; pri: number; t: number; end: number }[] = [];
  private lastSemi = new Map<string, number>();
  constructor(private audio: Audio) {}

  /** on the first touch: make the buses and load every take (about 1.7 MB) */
  init() {
    const ctx = this.audio.ctx; if (!ctx || this.bus || !this.audio.sfxBus) return;
    const mk = (to: AudioNode, v: number) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.duck = mk(this.audio.sfxBus, 1);
    this.bus = { hero: mk(this.audio.sfxBus, BUS_VOL.hero), act: mk(this.duck, BUS_VOL.act), world: mk(this.duck, BUS_VOL.world), ui: mk(this.duck, BUS_VOL.ui) };
    if (!this.loading) { this.loading = true; void this.load(ctx); }
  }
  private async load(ctx: AudioContext) {
    const base = (import.meta as any).env?.BASE_URL ?? '/';
    try {
      const man: Record<string, number> = await (await fetch(base + 'sfx/road/manifest.json')).json();
      // ?zapsfx=<name>: the ZAP button plays sfx/zap/<name>.mp3 instead (the try-outs on /sfx/zap.html)
      const zs = new URLSearchParams(location.search).get('zapsfx');
      if (zs && /^[a-z_]+$/.test(zs)) void this.loadOne(ctx, 'zap_press', `${base}sfx/zap/${zs}.mp3`);
      // the plunge and the cup first: they are what you hear most
      const names = Object.keys(man).sort((a, b) => (D[b]?.bus === 'hero' ? 1 : 0) - (D[a]?.bus === 'hero' ? 1 : 0));
      await Promise.all(names.map(async (n) => {
        const list: Take[] = [];
        for (let i = 0; i < man[n]; i++) {
          try {
            const ab = await (await fetch(`${base}sfx/road/${n}_${i}.mp3`)).arrayBuffer();
            const b = await new Promise<AudioBuffer>((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p && (p as any).catch) (p as any).catch(no); });
            // mp3 starts with a little silence from the encoder: skip it so hits land on the frame
            const d = b.getChannelData(0); let k = 0; while (k < d.length && Math.abs(d[k]) < 0.004) k++;
            list.push({ b, off: Math.max(0, k - 24) / b.sampleRate });
          } catch { /* one bad take: the others still play */ }
        }
        if (list.length && !(n === 'zap_press' && this.takes.has(n))) this.takes.set(n, list);
      }));
      this.ready = true;
    } catch { /* offline or blocked: the synth sounds stay */ }
  }

  private async loadOne(ctx: AudioContext, name: string, url: string) {
    try {
      const ab = await (await fetch(url)).arrayBuffer();
      const b = await new Promise<AudioBuffer>((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p && (p as any).catch) (p as any).catch(no); });
      this.takes.set(name, [{ b, off: 0 }]);
    } catch { /* the game's own stays */ }
  }

  has(name: string) { return this.takes.has(name); }
  /** the mix line a sound plays with: the approved table, plus the mix pass on top (unless ?oldmix) */
  def(name: string): Def { const d = D[name] ?? { bus: 'act' as Bus, vol: 0.7 }; return this.oldMix ? d : { ...d, ...MIX[name] }; }
  /** would a play of this sound start right now (not held back by its voice limit or gap)? */
  free(name: string) {
    const ctx = this.audio.ctx, def = this.def(name); if (!ctx || !this.takes.has(name)) return false;
    if (def.max && !def.steal && (this.voices.get(name)?.length ?? 0) >= def.max) return false;
    return !def.gap || ctx.currentTime - (this.lastT.get(name) ?? -9) >= def.gap;
  }
  /** the offline check (mixlab.ts): forget who is playing, so each sound starts fresh */
  forget() { this.voices.clear(); this.live = []; this.lastT.clear(); }
  /** how many sounds are playing right now */
  get busy() { return this.live.length; }

  /** play a sound. Returns false when it is not loaded yet (the caller can fall back to a synth sound) */
  play(name: string, o: PlayOpts = {}) {
    const ctx = this.audio.ctx, list = this.takes.get(name);
    if (!ctx || !list || !this.bus || this.audio.muted || this.audio.sfxOff) return !!list;
    const def = this.def(name);   // a sound with no mix line still plays (the zapper was silent for a day without one)
    const now = ctx.currentTime, when = now + (o.at ?? 0);
    if (def.gap && when - (this.lastT.get(name) ?? -9) < def.gap) return true;
    const pri = def.pri ?? PRI[def.bus];
    if (!this.oldMix) {
      // traffic: too many at once, or a pile of starts in the same frame. Small sounds give way; a plunge or warning pushes in
      this.live = this.live.filter((v) => v.end > when);
      const burst = this.live.filter((v) => Math.abs(v.t - when) < 0.04).length;
      if (burst >= BURST && pri < 3) { this.dropped++; return true; }
      if (this.live.length >= MAXV) {
        let w = -1; for (let i = 0; i < this.live.length; i++) if (this.live[i].pri < pri && (w < 0 || this.live[i].pri < this.live[w].pri)) w = i;
        if (w < 0) { this.dropped++; return true; }
        this.fade(this.live[w].v, when); this.live.splice(w, 1);
      }
    }
    const vs = this.voices.get(name) ?? []; this.voices.set(name, vs);
    if (def.max && vs.length >= def.max) {
      if (!def.steal) return true;
      this.fade(vs.shift()!, when);
    }
    this.lastT.set(name, when);
    let i = o.take ?? Math.floor(Math.random() * list.length);
    if (o.take === undefined && list.length > 1 && i === this.lastTake.get(name)) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    i = Math.min(i, list.length - 1); this.lastTake.set(name, i);
    // never the same pitch twice running: a new random nudge that lands too close to the last one is thrown again
    const jit = def.jit ?? 0, last = this.lastSemi.get(name);
    let semi = (Math.random() * 2 - 1) * jit;
    if (!this.oldMix && jit > 0 && last !== undefined) for (let k = 0; k < 3 && Math.abs(semi - last) < jit * 0.35; k++) semi = (Math.random() * 2 - 1) * jit;
    this.lastSemi.set(name, semi);
    const trim = this.oldMix ? 0 : (TRIM[name]?.[i] ?? 0);
    const v = this.voice(name, list[i], def, o, semi, trim, when, 1);
    vs.push(v);
    if (!this.oldMix) this.live.push({ v, pri, t: when, end: when + (list[i].b.duration - list[i].off) / v.src.playbackRate.value + 0.05 });
    // the double: a second, quieter take of the same squish 20-45 ms behind, so a burst never sounds like a loop
    if (!this.oldMix && def.dbl && list.length > 1 && Math.random() < def.dbl) {
      const j = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
      const v2 = this.voice(name, list[j], def, { ...o, at: (o.at ?? 0) + 0.02 + Math.random() * 0.025 }, (Math.random() * 2 - 1) * jit, TRIM[name]?.[j] ?? 0, when + 0.03, 0.38);
      vs.push(v2);
    }
    const k = (o.vol ?? 1) * def.vol;
    if (def.bus === 'hero') { this.duckOthers(when, k); this.onHero?.(when, k); }
    if (def.md && !this.oldMix) this.onBig?.(when, def.md[0], def.md[1]);
    return true;
  }

  /** one voice: take -> level -> (tone colour) -> (phone bass) -> pan -> its bus */
  private voice(name: string, t: Take, def: Def, o: PlayOpts, semi: number, trim: number, when: number, lvl: number) {
    const ctx = this.audio.ctx!;
    const src = ctx.createBufferSource(); src.buffer = t.b;
    src.playbackRate.value = o.tune ? o.tune(this.lastTake.get(name) ?? 0, o.rate ?? 1) : (o.rate ?? 1) * Math.pow(2, semi / 12);   // tune: in key with the music, no random nudge
    const g = ctx.createGain(); g.gain.value = lvl * def.vol * (o.vol ?? 1) * (1 - Math.random() * (def.vj ?? 0)) * Math.pow(10, trim / 20);
    src.connect(g);
    let out: AudioNode = g;
    if (!this.oldMix && def.tone) {   // a random bump or dip somewhere in the squelch's body (700 Hz - 3 kHz)
      const f = ctx.createBiquadFilter(); f.type = 'peaking'; f.frequency.value = 700 * Math.pow(3000 / 700, Math.random()); f.Q.value = 1.1;
      f.gain.value = (Math.random() * 2 - 1) * def.tone; out.connect(f); out = f;
    }
    if (!this.oldMix && def.vb && this.phone) {   // virtual bass: the thump's overtones, where a phone speaker can play them
      const lo = ctx.createBiquadFilter(); lo.type = 'lowpass'; lo.frequency.value = 160; lo.Q.value = 0.7;
      const sh = ctx.createWaveShaper(); sh.curve = this.bend(); sh.oversample = '2x';
      const hi = ctx.createBiquadFilter(); hi.type = 'highpass'; hi.frequency.value = 220; hi.Q.value = 0.7;
      const top = ctx.createBiquadFilter(); top.type = 'lowpass'; top.frequency.value = 2400;
      const vg = ctx.createGain(); vg.gain.value = def.vb * VB_LEVEL;
      const sum = ctx.createGain(); out.connect(sum); out.connect(lo); lo.connect(sh); sh.connect(hi); hi.connect(top); top.connect(vg); vg.connect(sum); out = sum;
    }
    if (o.pan && (ctx as any).createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); out.connect(p); out = p; }
    out.connect(this.bus![def.bus]);
    const v = { src, g };
    src.onended = () => { const vs = this.voices.get(name); const k = vs ? vs.indexOf(v) : -1; if (k >= 0) vs!.splice(k, 1); try { out.disconnect(); g.disconnect(); } catch { /* gone */ } };
    src.start(when, t.off);
    return v;
  }
  private fade(v: { src: AudioBufferSourceNode; g: GainNode }, at: number) {
    try { v.g.gain.cancelScheduledValues(at); v.g.gain.setTargetAtTime(0, at, 0.025); v.src.stop(at + 0.15); } catch { /* already done */ }
  }
  /** the virtual bass bend: a soft rectify + saturate, so 60-150 Hz comes out as 120-600 Hz overtones */
  private curve?: Float32Array;
  private bend() {
    if (!this.curve) { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(4 * x) * 0.6 + Math.abs(Math.tanh(3 * x)) * 0.5; } this.curve = c; }
    return this.curve;
  }

  /** a hero sound plays: everything else dips under it for a moment, so the plunge always reads */
  private duckOthers(at: number, k: number) {
    const g = this.duck?.gain; if (!g) return;
    const to = 1 - 0.45 * Math.min(1, k);
    try {
      g.cancelScheduledValues(at); g.setValueAtTime(Math.min(1, g.value), at);
      g.linearRampToValueAtTime(to, at + 0.02); g.setTargetAtTime(1, at + 0.22, 0.12);
    } catch { /* old Safari: no duck, still plays */ }
  }

  // ------------------------------------------------------------------ the game's moments
  /** the cup comes down on a bug: the long juicy schloop. pitch = the bug's ID pitch (fat bugs low), chain lifts it a touch */
  plunge(pitch: number, chain: number, pan = 0, big = false) {
    const name = big || pitch < 0.75 ? 'plunge_l' : pitch > 1.25 ? 'plunge_s' : 'plunge_m';
    const rate = Math.pow(2, (Math.min(chain, 12) * 0.25) / 12) * (big ? 0.95 : 1);
    return this.play(name, { rate, pan });
  }
}
