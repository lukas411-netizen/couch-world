// Road Trip sound effects (bible pass 5, 2026-12-12). Real-sounding foley rendered ahead of time by tools/sfx/make.py into
// public/sfx/road/<name>_<take>.mp3: goo, rubber, glass, air, motors. Every play picks a different take than last time and
// nudges its pitch and level a little, so nothing sounds like a loop.
// MIX: four buses. HERO (plunges, splats, the cup on the glass) is always on top: when a hero sound plays the others duck for
// a moment. ACT (Dad's moves, bugs acting), WORLD (wiper, hail, horn, tyres, thunder), UI (ticks, chimes, cards) sit under it.
// Until the files have loaded (the first second after the first touch) the old synth sounds in audio.ts play instead.
import type { Audio } from './audio';

type Bus = 'hero' | 'act' | 'world' | 'ui';
interface Def { bus: Bus; vol: number; jit?: number; vj?: number; gap?: number; max?: number; steal?: boolean }
// vol: level before the bus. jit: random pitch, semitones either way. vj: random level, 0..1. gap: least seconds between two
// starts (a second one sooner is dropped). max: voices of this sound at once; steal: past max the oldest fades out fast
// instead of the new one being dropped (plunges must always sound)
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
};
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
  /** would a play of this sound start right now (not held back by its voice limit or gap)? */
  free(name: string) {
    const ctx = this.audio.ctx, def = D[name] ?? { bus: 'act' as Bus, vol: 0.7 }; if (!ctx || !this.takes.has(name)) return false;
    if (def.max && !def.steal && (this.voices.get(name)?.length ?? 0) >= def.max) return false;
    return !def.gap || ctx.currentTime - (this.lastT.get(name) ?? -9) >= def.gap;
  }

  /** play a sound. Returns false when it is not loaded yet (the caller can fall back to a synth sound) */
  play(name: string, o: PlayOpts = {}) {
    const ctx = this.audio.ctx, list = this.takes.get(name);
    if (!ctx || !list || !this.bus || this.audio.muted || this.audio.sfxOff) return !!list;
    const def = D[name] ?? { bus: 'act' as Bus, vol: 0.7 };   // a sound with no mix line still plays (the zapper was silent for a day without one)
    const now = ctx.currentTime, when = now + (o.at ?? 0);
    if (def.gap && when - (this.lastT.get(name) ?? -9) < def.gap) return true;
    const vs = this.voices.get(name) ?? []; this.voices.set(name, vs);
    if (def.max && vs.length >= def.max) {
      if (!def.steal) return true;
      const old = vs.shift()!; try { old.g.gain.cancelScheduledValues(now); old.g.gain.setTargetAtTime(0, when, 0.025); old.src.stop(when + 0.15); } catch { /* already done */ }
    }
    this.lastT.set(name, when);
    let i = o.take ?? Math.floor(Math.random() * list.length);
    if (o.take === undefined && list.length > 1 && i === this.lastTake.get(name)) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    i = Math.min(i, list.length - 1); this.lastTake.set(name, i);
    const t = list[i];
    const src = ctx.createBufferSource(); src.buffer = t.b;
    const semi = (Math.random() * 2 - 1) * (def.jit ?? 0);
    src.playbackRate.value = o.tune ? o.tune(i, o.rate ?? 1) : (o.rate ?? 1) * Math.pow(2, semi / 12);   // tune: in key with the music, no random nudge
    const g = ctx.createGain(); g.gain.value = def.vol * (o.vol ?? 1) * (1 - Math.random() * (def.vj ?? 0));
    src.connect(g);
    let out: AudioNode = g;
    if (o.pan && (ctx as any).createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); out = p; }
    out.connect(this.bus[def.bus]);
    const v = { src, g }; vs.push(v);
    src.onended = () => { const i = vs.indexOf(v); if (i >= 0) vs.splice(i, 1); try { out.disconnect(); } catch { /* gone */ } };
    src.start(when, t.off);
    if (def.bus === 'hero') { this.duckOthers(when, (o.vol ?? 1) * def.vol); this.onHero?.(when, (o.vol ?? 1) * def.vol); }
    return true;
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
