// All sound is synthesised live with Web Audio: no audio files to license or load.
// A compressor on the master bus keeps it LOUD without clipping.

import { SOLO } from './solo';
import { TUNE } from './tuning';   // the Studio: Luke's saved pick, loudness and pitch for each sound
type Osc = OscillatorType;
// Luke 2026-12-04: "I think we lose the music. I like it but we need to calm the scene and we want the sfx to pop."
const NO_MUSIC = SOLO;

export class Audio {
  ctx?: AudioContext;
  master!: GainNode;
  /** ship round 6c: coming from the house, the two switches on the notebook's Settings page decide (sounds, music) */
  sfxOff = false; musicOff = false;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  noise!: AudioBuffer;
  muted = false;
  private musicOn = false;
  private nextNote = 0;
  private step = 0;
  private timer?: number;
  private intensity = 0; // 0 title, 1 play
  style: 'bouncy' | 'weird' = 'bouncy';
  private echo?: GainNode;

  unlock() {
    if (!this.ctx) {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC() as AudioContext;
      try { const as = (navigator as any).audioSession; if (as) as.type = 'ambient'; } catch { /* older iPhones */ }   // round 7: follow the iPhone's silent switch, same as the house
      const ctx = this.ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 6;
      comp.attack.value = 0.003; comp.release.value = 0.15;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(comp); comp.connect(ctx.destination);
      this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = this.sfxOff ? 0 : 1; this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain(); this.musicBus.gain.value = this.musicOff ? 0 : 0.32; this.musicBus.connect(this.master);
      // dark tape-style echo for the weird soundtrack: dotted-eighth delay through a lowpass
      const dl = ctx.createDelay(1); dl.delayTime.value = 60 / 92 * 0.75;
      const fb = ctx.createGain(); fb.gain.value = 0.42;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      this.echo = ctx.createGain(); this.echo.gain.value = 1;
      this.echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this.musicBus);
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    this.session();
    // 'suspended' before the first touch, 'interrupted' after a call or a trip to another app (iOS)
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => { /* needs a touch: the next one retries */ });
  }

  // iPhones and iPads play Web Audio on the ringer channel, so the silent switch mutes the whole
  // game. Asking for a 'playback' session, and keeping a silent looping <audio> element going,
  // moves it to the media channel like any other game.
  private keep?: HTMLAudioElement;
  private session() {
    try { const s = (navigator as any).audioSession; if (s && s.type !== 'playback') s.type = 'playback'; } catch { /* not supported */ }
    try {
      if (!this.keep) {
        // round 21 (Luke: "the sfx sound different in game than they did on the sound board"): this silent file used to be 8,000 Hz, and
        // an iPhone can drop the whole audio output to the rate of whatever media is playing, which dulls every sound. Now it
        // is made at the same rate the sounds are.
        const rate = Math.round(this.ctx?.sampleRate ?? 48000), n = Math.round(rate / 2), buf = new ArrayBuffer(44 + n), v = new DataView(buf);
        const str = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
        str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
        for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);   // 8-bit silence
        const a = document.createElement('audio');
        a.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
        a.loop = true; a.preload = 'auto'; a.setAttribute('playsinline', ''); a.setAttribute('x-webkit-airplay', 'deny');
        (a as any).disableRemotePlayback = true;
        this.keep = a;
      }
      if (this.keep.paused && !document.hidden) this.keep.play().catch(() => { /* needs a touch */ });
    } catch { /* no audio element: Web Audio alone still works off silent */ }
  }
  /** the page went to the background: let go of the audio so nothing plays from a pocket */
  sleep() { try { this.keep?.pause(); } catch { /* ignore */ } }
  get running() { return !!this.ctx && this.ctx.state === 'running'; }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02);
  }

  tone(type: Osc, f0: number, f1: number, dur: number, vol: number, when = 0, bus?: AudioNode) {
    const ctx = this.ctx; if (!ctx) return;
    const M = this.mod; f0 *= M.p; f1 *= M.p; dur = Math.max(0.012, dur * M.t); when = when * M.t + M.at; vol *= this.lv; if (M.wave) type = M.wave;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(); o.type = type; if (M.vib) this.wob(o, t, dur, f0);
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus ?? this.sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  private hiss(dur: number, vol: number, f0: number, f1: number, when = 0, q = 1.2, type: BiquadFilterType = 'bandpass', bus?: AudioNode) {
    const ctx = this.ctx; if (!ctx) return;
    const M = this.mod; f0 *= M.p; f1 *= M.p; dur = Math.max(0.012, dur * M.t); when = when * M.t + M.at; vol *= this.lv;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus ?? this.sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  // ---- round 19, Luke's picks from the sound board (2026-12-04). t2 and n2 are the sound board's own two voices, so what
  // he heard there is what plays here. `lv` turns a whole sound down (a hassle further away is quieter).
  private lv = 1;
  // ---- the Studio (Luke 2026-12-05: "anything that has a sound in the game should be changeable in the studio with multiple
  // sfx"). Every sound goes through styled(): Luke's saved choice for it (tuning.json) can swap it for a stock sound, put a
  // style on it (higher, deeper, echo...), and set its loudness, pitch and speed. mod is what the style does to every voice.
  private mod: { p: number; t: number; at: number; wave: Osc | null; vib: number } = { p: 1, t: 1, at: 0, wave: null, vib: 0 };
  private depth = 0; argv: any[] = [];
  private wob(o: OscillatorNode, t: number, dur: number, f: number) { const c = this.ctx!, l = c.createOscillator(), lg = c.createGain(); l.frequency.value = this.mod.vib; lg.gain.value = f * 0.06; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  styled(id: string, level: number, fn: () => void) {
    if (this.depth > 0) { fn(); return; }   // a sound made of other sounds: only the outside one is styled
    const t = TUNE.sounds[id] ?? {}, st = STYLE_BY[t.style as string], stock = typeof t.pick === 'string' ? STOCK_BY[t.pick] : null;
    const run = stock ? () => stock[1](this, 1) : fn, lv = level * (t.vol ?? 1) * (st?.vol ?? 1), p = (t.pitch ?? 1) * (st?.p ?? 1), tt = (st?.t ?? 1) / (t.speed ?? 1);
    this.depth++;
    try {
      this.lv = lv; this.mod = { p, t: tt, at: 0, wave: st?.wave ?? null, vib: st?.vib ?? 0 }; run();
      for (const [dt, k, pp] of st?.again ?? []) { this.lv = lv * k; this.mod.at = dt; this.mod.p = p * pp; run(); }
    } finally { this.depth--; this.lv = 1; this.mod = { p: 1, t: 1, at: 0, wave: null, vib: 0 }; }
  }
  t2(type: Osc, f0: number, f1: number, dur: number, vol = 0.2, at = 0, o2: { lp?: number; trem?: number; tremType?: Osc; vib?: number; vibAmt?: number; hold?: boolean; attack?: number } = {}) {
    const c = this.ctx; if (!c) return; vol *= this.lv;
    const M = this.mod; f0 *= M.p; f1 *= M.p; dur = Math.max(0.012, dur * M.t); at = at * M.t + M.at; if (M.wave) type = M.wave;
    const t = c.currentTime + at + 0.01, o = c.createOscillator(), g = c.createGain(); if (M.vib && !o2.vib) this.wob(o, t, dur, f0);
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o2.attack ?? 0.005));
    if (o2.hold) g.gain.setValueAtTime(vol, t + dur - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node: AudioNode = o;
    if (o2.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o2.lp; o.connect(f); node = f; }
    if (o2.trem) { const l = c.createOscillator(), lg = c.createGain(), tg = c.createGain(); l.type = o2.tremType ?? 'square'; l.frequency.value = o2.trem; lg.gain.value = 0.5; tg.gain.value = 0.5; l.connect(lg); lg.connect(tg.gain); node.connect(tg); node = tg; l.start(t); l.stop(t + dur + 0.05); }
    if (o2.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o2.vib; lg.gain.value = o2.vibAmt ?? 20; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    node.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  n2(dur: number, vol = 0.2, type: BiquadFilterType = 'bandpass', f0 = 1000, f1 = f0, at = 0, q = 1, o2: { hold?: boolean; attack?: number } = {}) {
    const c = this.ctx; if (!c) return; vol *= this.lv;
    const M = this.mod; f0 *= M.p; f1 *= M.p; dur = Math.max(0.012, dur * M.t); at = at * M.t + M.at;
    const t = c.currentTime + at + 0.01, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o2.attack ?? 0.005)); if (o2.hold) g.gain.setValueAtTime(vol, t + dur - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  bell(f: number, at = 0, vol = 0.2, dur = 0.5) { this.t2('sine', f, f, dur, vol, at); this.t2('sine', f * 2.76, f * 2.76, dur * 0.5, vol * 0.35, at); this.t2('sine', f * 5.4, f * 5.4, dur * 0.25, vol * 0.2, at); }
  /** an everyday hassle making its own noise, close by. */
  life(id: string, level = 1) { this.sfx(id, level); }
  // ---- round 21 (Luke: "put that sound board in game so i can try all the sounds out in game", in the pause menu). Every
  // sound that was on the sound board, with all its options, lives in SFX below, and the game plays whichever one is picked
  // through this one door. So the pad on the pause card and the sound in the climb are the same code, note for note.
  picks: Record<string, number> = (() => { try { const v = JSON.parse(localStorage.getItem('sfxpicks.v1') || '{}'); const o = v && typeof v === 'object' ? v : {};
    // once: an earlier bounce pick on this device gives way to the original boing Luke asked to have back (he can still pick another on the board)
    if (!localStorage.getItem('cw.bounce.orig.v1')) { delete o.bounce; localStorage.setItem('cw.bounce.orig.v1', '1'); localStorage.setItem('sfxpicks.v1', JSON.stringify(o)); }
    // once (Luke 2026-12-07, buttons are a big moment now): an earlier button pick gives way to the new chime that climbs to ten
    if (!localStorage.getItem('cw.button.big.v1')) { delete o.penny; localStorage.setItem('cw.button.big.v1', '1'); localStorage.setItem('sfxpicks.v1', JSON.stringify(o)); }
    return o; } catch { return {}; } })();
  pickOf(id: string) { const g = SFX_BY[id]; if (!g) return 0; const k = this.picks[id] ?? TUNE.sounds[id]?.pick; return Number.isInteger(k) && k >= 0 && k < g.opts.length ? k : g.def; }
  setPick(id: string, k: number) { this.picks[id] = k; try { localStorage.setItem('sfxpicks.v1', JSON.stringify(this.picks)); } catch { /* storage blocked */ } }
  /** play a sound-board sound: the picked option (or option k), level 0..1 (further away is quieter), p = pitch */
  sfx(id: string, level = 1, p = 1, k = this.pickOf(id)) { const g = SFX_BY[id]; if (!g || !this.ctx) return; this.styled(id, level, () => g.opts[k][1](this, p)); }
  /** a chip breaking: lots of tiny sharp cracks packed close together, loud first then trailing off */
  bite(at = 0, dur = 0.2, n = 14, vol = 0.5) { const R = (x: number, y: number) => x + Math.random() * (y - x); this.n2(0.03, vol, 'highpass', 1800, 1800, at); for (let i = 0; i < n; i++) { const k = i / n; this.n2(R(0.006, 0.016), vol * (1 - k * 0.7) * R(0.5, 1), 'bandpass', R(2200, 6500), R(1500, 3000), at + k * dur + R(0, dur / n), R(0.6, 2)); } this.n2(dur, vol * 0.12, 'lowpass', 900, 300, at); }
  /** the other chip: thousands of tiny snaps built into the sound itself */
  chip(at = 0, dur = 0.28, centre = 3200, vol = 0.9, rate = 420) {
    const c = this.ctx; if (!c) return; vol *= this.lv;
    const at0 = at; { const M = this.mod; dur = Math.max(0.03, dur * M.t); at = at * M.t + M.at; centre *= M.p; }
    const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let env = 0;
    for (let i = 0; i < n; i++) { const k = i / n, pr = (rate * (1 - k * 0.8) + 30) / c.sampleRate; if (Math.random() < pr || i === 0) env = Math.max(env, (i === 0 ? 1 : Math.pow(Math.random(), 1.5)) * (1 - k * 0.75)); env *= 0.9965; d[i] = (Math.random() * 2 - 1) * env; }
    const s = c.createBufferSource(); s.buffer = b; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = centre; bp.Q.value = 0.45;
    const hs = c.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 5000; hs.gain.value = 6; const g = c.createGain(); g.gain.value = vol;
    s.connect(bp); bp.connect(hs); hs.connect(g); g.connect(this.sfxBus); s.start(c.currentTime + at + 0.01);
    this.t2('sine', 140, 70, 0.07, vol * 0.25 / Math.max(0.01, this.lv), at0);
  }
  /** a housefly: a thin nasal buzz near 200 Hz whose pitch never sits still, swelling as it comes close */
  fly(dur: number, f: number, at: number, vol: number) {
    const c = this.ctx; if (!c) return; vol *= this.lv; const R = (a: number, b: number) => a + Math.random() * (b - a);
    { const M = this.mod; f *= M.p; dur = Math.max(0.1, dur * M.t); at = at * M.t + M.at; }
    const t = c.currentTime + at + 0.01, o = c.createOscillator(), bp = c.createBiquadFilter(), hp = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
    for (let x = 0.05; x < dur; x += R(0.04, 0.09)) o.frequency.linearRampToValueAtTime(f * R(0.9, 1.14), t + x);
    bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.7; hp.type = 'highpass'; hp.frequency.value = 700;
    g.gain.setValueAtTime(0.0001, t);
    for (let x = 0.06; x < dur - 0.08; x += R(0.1, 0.22)) g.gain.linearRampToValueAtTime(vol * R(0.25, 1), t + x);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(bp); bp.connect(hp); hp.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  /** landing on a hassle from above: thwack */
  stomp() { this.sfx('stomp'); }
  /** caught by a hassle: bwoop down */
  caught() { this.sfx('caught'); }
  // ---- round 17 (Luke: "some screams and funny sfx"); round 18 (Luke: "the little sfx don't fit well"). The round 17
  // ones were a buzzy made-up voice, and next to the rest of the game (soft round blips, whistles, thumps) they stuck out.
  // Every one is redone here in the game's own sound: sines, triangles and a little air. Quieter too, and no buzz.
  /** going down the couch: the slide whistle from round 6, pitched to whoever fell */
  scream(who = 'dad') {
    const k = who === 'dad' ? 0.7 : who === 'mom' ? 0.95 : who === 'iris' ? 1.1 : 1.2;
    this.tone('sine', 920 * k, 150 * k, 0.6, 0.24); this.tone('triangle', 1380 * k, 220 * k, 0.6, 0.07);
  }
  /** a short startled "whup" (flung by something, or a near thing) */
  yelp(who = 'dad') { const f = who === 'dad' ? 300 : who === 'mom' ? 480 : 560; this.tone('sine', f, f * 1.8, 0.11, 0.2); this.tone('triangle', f * 2, f * 3.2, 0.08, 0.05); }
  /** a round little "blorp", not a rude one */
  burp() { this.tone('sine', 150, 82, 0.2, 0.3); this.tone('sine', 104, 150, 0.09, 0.22, 0.17); }
  oof() { this.tone('sine', 150, 50, 0.18, 0.5); this.hiss(0.12, 0.22, 500, 200, 0, 0.8, 'lowpass'); }
  /** asleep on a seat: a soft breath in and a whistle out */
  snoreZ() { this.hiss(0.7, 0.14, 240, 170, 0, 2.5); this.tone('sine', 82, 74, 0.7, 0.12); this.tone('sine', 1150, 760, 0.5, 0.05, 0.9); }
  /** waking with a start */
  snort() { this.hiss(0.12, 0.28, 500, 1300, 0, 2.5); this.tone('sine', 190, 300, 0.1, 0.14, 0.02); }
  /** a shaken can let go: crack, then a rush of fizz */
  fizz() { this.tone('square', 1900, 500, 0.04, 0.18); this.hiss(0.6, 0.36, 5200, 7600, 0.02, 0.8, 'highpass'); this.hiss(0.45, 0.2, 1800, 3200, 0.02, 1.5); this.tone('sine', 180, 520, 0.45, 0.14, 0.02); }
  /** an empty can: a sad little spit */
  /** Pop Ride's tap (Luke: the pfft "sounds weak"): a deep thump with a hard burst of fizz on top, like a shaken can let go */
  fizzKick() { this.tone('sine', 130, 48, 0.16, 0.7); this.tone('square', 2200, 700, 0.025, 0.14); this.hiss(0.2, 0.55, 2600, 7200, 0, 0.9, 'highpass'); this.hiss(0.12, 0.35, 700, 1600, 0, 1.2); }
  /** the plunger's push underwater: a deep rubbery shloop with a gulp of bubbles */
  shloop() { this.tone('sine', 210, 62, 0.2, 0.75); this.tone('triangle', 140, 90, 0.08, 0.18); this.hiss(0.22, 0.35, 900, 300, 0, 1.4, 'lowpass'); this.blub(1.3); this.blub(0.7); }
  /** a clog pulled free: a big suction pop and a sparkle */
  unplug() { this.tone('sine', 300, 1100, 0.09, 0.6); this.tone('square', 1600, 600, 0.04, 0.15, 0.03); [1319, 1760, 2349].forEach((f, i) => this.tone('triangle', f, f, 0.16, 0.16, 0.08 + i * 0.05)); }
  /** the room drains: a long swirling flush */
  flush() { this.hiss(2.4, 0.6, 1400, 220, 0, 0.9, 'lowpass'); this.hiss(1.8, 0.25, 3200, 900, 0.2, 2); for (let i = 0; i < 6; i++) this.blub(1 - i * 0.12); this.tone('sine', 120, 50, 2.2, 0.3, 0.3); }
  /** Pop Ride: a pipe cleared */
  /** level 4 plunger: the cup slams onto the glass and sucks on (a thwock, then a little fwup of air) */
  plungeOn(hard = 0.5) { this.tone('sine', 230, 60, 0.14, 0.55 + hard * 0.3); this.hiss(0.07, 0.35, 900, 300, 0, 1.4, 'lowpass'); this.tone('triangle', 380, 950, 0.07, 0.14, 0.05); }
  /** the rubber starting to let go: a short wet squeak, higher as it gets worse */
  rubberSqueak(k = 0) { const f = 820 + k * 520; this.tone('sawtooth', f, f * 1.25, 0.06, 0.05); this.tone('square', f * 0.5, f * 0.62, 0.05, 0.035); }
  /** the cup lets go of the glass: a fat pop */
  popOff(push = false) { this.tone('sine', 700, 140, 0.08, 0.5); this.hiss(0.05, 0.3, 2500, 900, 0, 1.2); if (push) this.tone('sine', 120, 60, 0.12, 0.35, 0.02); }
  /** the cup hits the window frame and will not stick: a hollow wooden knock */
  thonk() { this.tone('triangle', 190, 120, 0.11, 0.5); this.tone('square', 95, 70, 0.06, 0.12); }
  /** Dad's face squeaks down the window */
  /** a bug goes up the plunger: one long wet schlooop with a pop on the end */
  slurp(k = 1) { this.tone('sine', 150, 520 * k, 0.3, 0.55); this.tone('triangle', 90, 300 * k, 0.3, 0.22); this.hiss(0.32, 0.45, 400, 2400, 0, 2.2, 'bandpass'); this.tone('sine', 700 * k, 180, 0.09, 0.5, 0.3); this.hiss(0.06, 0.4, 1200, 500, 0.3, 1, 'lowpass'); }
  /** a bug under the cup: a thud, a wet burst, a spit and two drips */
  /** a lawn sprinkler: tsk tsk tsk, then the wet sweep */
  /** washer fluid squirt (Luke 2026-12-14): a pump click then a wet two-jet hiss */
  squirt() { this.tone('square', 220, 90, 0.05, 0.25); this.hiss(0.35, 0.55, 3200, 1400, 0.03, 1.1, 'bandpass'); this.hiss(0.3, 0.35, 6500, 4200, 0.06, 1.4, 'highpass'); }
  spray() { for (let i = 0; i < 7; i++) this.hiss(0.07, 0.3, 5200, 7200, i * 0.18, 1.6, 'highpass'); }
  /** an impact sprinkler's tick: chk (back = the quick ratchet home, tktktk) */
  sprTick(v = 1, back = false) { this.hiss(back ? 0.02 : 0.04, 0.34 * v, back ? 4200 : 3300, back ? 3600 : 2500, 0, 4, 'bandpass'); this.tone('square', back ? 2900 : 2300, back ? 2500 : 1700, 0.012, 0.045 * v); if (!back) this.hiss(0.09, 0.07 * v, 6000, 7500, 0.01, 1, 'highpass'); }
  gush() { this.hiss(1.15, 0.4, 2600, 6200, 0, 0.8, 'highpass'); this.hiss(1.1, 0.2, 900, 1400, 0, 0.7); }
  squish(k = 1) {
    this.tone('sine', 130, 42, 0.14, 0.8); this.hiss(0.2, 0.75, 2800 * k, 380, 0, 1.1, 'lowpass'); this.hiss(0.07, 0.4, 4200, 6500, 0.03, 2, 'highpass');
    this.tone('triangle', 420 * k, 80, 0.17, 0.3, 0.02); this.tone('sawtooth', 190, 70, 0.1, 0.12, 0.03);
    this.tone('sine', 560 * k, 240, 0.06, 0.22, 0.13); this.tone('sine', 430 * k, 200, 0.07, 0.18, 0.2); this.hiss(0.12, 0.25, 900, 300, 0.1, 1.4, 'lowpass');
  }
  /** tires */
  screech(dur = 1, up = true) { this.tone('sawtooth', up ? 700 : 1000, up ? 980 : 620, dur, 0.08); this.hiss(dur, 0.25, up ? 2400 : 3200, up ? 3800 : 1800, 0, 3, 'bandpass'); }
  smoosh() { this.tone('sawtooth', 520, 760, 0.22, 0.06); this.tone('sine', 140, 90, 0.12, 0.35); this.hiss(0.1, 0.2, 500, 250, 0, 1, 'lowpass'); }
  clank(n = 0) { const f = 520 + (n % 3) * 90; this.tone('triangle', f, f * 0.98, 0.18, 0.22); this.tone('sine', f * 2.7, f * 2.6, 0.1, 0.08); }
  pfft() { this.hiss(0.14, 0.22, 3200, 1500, 0, 1.2); this.tone('sine', 300, 180, 0.1, 0.1); }
  /** the hat going round: quick chops of air */
  hatSpin() { for (let i = 0; i < 4; i++) this.hiss(0.07, 0.22, 1500 + i * 250, 3200, i * 0.085, 2); this.tone('sine', 420, 700, 0.3, 0.07); }
  hatBack() { this.tone('sine', 300, 200, 0.07, 0.22); this.hiss(0.05, 0.2, 900, 500, 0, 1, 'lowpass'); }
  /** jeans hauled up: denim and a small "hup" */
  hike() { this.hiss(0.16, 0.32, 700, 3800, 0, 2.2); this.tone('triangle', 240, 620, 0.14, 0.14); }
  /** a cheese ball: two dry crunches and a happy little two-note */
  crunch() {
    if (SOLO) { this.sfx('crunch'); return; }
    this.hiss(0.06, 0.4, 2600, 1200, 0, 1.4); this.hiss(0.08, 0.32, 2000, 800, 0.1, 1.2); this.tone('triangle', 784, 784, 0.09, 0.16, 0.16); this.tone('triangle', 1175, 1175, 0.16, 0.16, 0.24);
  }
  /** the brick zombie, close by: two hollow plastic knocks (it used to moan) */
  groan() { this.tone('square', 210, 160, 0.05, 0.1); this.tone('square', 180, 130, 0.06, 0.1, 0.16); }
  /** a yawn and a stretch: up and over, soft */
  yawn() { this.tone('sine', 220, 330, 0.3, 0.1); this.tone('sine', 330, 165, 0.6, 0.1, 0.28); }
  // ---- round 18: Dad's ninja moves
  /** the uppercut: a rising whip of air and a bright "shing" at the top */
  upper() { this.hiss(0.24, 0.5, 600, 5200, 0, 1.3); this.tone('sine', 220, 880, 0.22, 0.26); this.tone('triangle', 1568, 2093, 0.16, 0.1, 0.16); }
  /** the flying horse kick: a flat rush of air going past, then two hoof beats */
  horse() { this.hiss(0.34, 0.5, 2600, 700, 0, 1); this.tone('sine', 520, 300, 0.26, 0.2); this.tone('square', 620, 460, 0.035, 0.12, 0.05); this.tone('square', 520, 380, 0.035, 0.12, 0.13); }

  boing(pitch = 1) {
    if (SOLO) { this.sfx('bounce', 1, pitch); return; }
    this.tone('sine', 180 * pitch, 620 * pitch, 0.16, 0.7);
    this.tone('triangle', 360 * pitch, 900 * pitch, 0.12, 0.25);
    this.tone('sine', 90, 50, 0.12, 0.6); // thump
  }
  boost(perfect = false) {
    this.hiss(0.45, 0.9, 500, 3200, 0, 0.9);
    this.tone('sawtooth', 70, 190, 0.35, 0.35);
    this.tone('square', 220, 880, 0.18, 0.12);
    if (perfect) [0, 0.06, 0.12].forEach((w, i) => this.tone('square', [784, 988, 1319][i], [784, 988, 1319][i], 0.12, 0.18, w));
  }
  coin(n = 0) {
    if (SOLO) { this.sfx('penny', 1, Math.pow(2, (n % 8) / 24)); return; }
    const p = Math.pow(2, (n % 8) / 12);
    this.tone('square', 988 * p, 988 * p, 0.06, 0.22);
    this.tone('square', 1319 * p, 1319 * p, 0.16, 0.22, 0.06);
  }
  spring() {
    this.tone('sine', 160, 1400, 0.45, 0.6);
    this.tone('triangle', 320, 2000, 0.35, 0.2, 0.03);
    this.hiss(0.2, 0.3, 2000, 6000, 0, 2);
  }
  crumble() { this.hiss(0.35, 0.7, 900, 200, 0, 0.7, 'lowpass'); this.tone('square', 120, 60, 0.15, 0.25); }
  dive() {
    this.tone('sawtooth', 110, 1760, 1.1, 0.35);
    this.tone('square', 220, 3520, 1.1, 0.12);
    this.hiss(1.2, 0.6, 300, 8000, 0, 0.6);
    [0, 0.1, 0.2, 0.3, 0.4].forEach((w, i) => this.tone('square', 523 * Math.pow(2, i * 4 / 12), 523 * Math.pow(2, i * 4 / 12), 0.1, 0.16, w + 0.6));
  }
  /** level 2's fondue flood: thick cheese plopping and a low simmer (k = how close it is, 0..1) */
  blub(k = 1) { const f = 90 + Math.random() * 70; this.tone('sine', f, f * 2.6, 0.13, 0.16 * k); this.tone('sine', f * 1.5, f * 3.4, 0.09, 0.08 * k, 0.11); this.hiss(0.5, 0.05 * k, 260, 160, 0, 0.9, 'lowpass'); }
  /** the cheese gets him */
  sizzle() { this.hiss(0.7, 0.35, 3800, 1400, 0, 0.7, 'highpass'); this.tone('sine', 140, 70, 0.4, 0.2); }
  bubble() { this.tone('sine', 220, 520, 0.35, 0.5); this.tone('sine', 330, 760, 0.3, 0.25, 0.05); this.hiss(0.25, 0.25, 600, 1600, 0, 3); }
  snore() {
    // a big rumbly pug snore, then a little whistle out, on top of the rocket blast
    this.boost();
    this.hiss(0.5, 0.7, 180, 120, 0, 4, 'bandpass');
    this.tone('sawtooth', 70, 55, 0.5, 0.35);
    this.tone('sine', 900, 1500, 0.35, 0.18, 0.55);
  }
  // the spin kick: a quick air swish, and a solid thwack when it lands
  swish() { this.hiss(0.22, 0.55, 900, 5200, 0, 1.4); this.tone('sine', 520, 180, 0.16, 0.18); }
  thwack() { this.tone('sine', 190, 55, 0.2, 0.9); this.tone('square', 420, 120, 0.09, 0.3); this.hiss(0.1, 0.6, 2600, 700, 0, 0.9); [988, 1319].forEach((f, i) => this.tone('triangle', f, f, 0.14, 0.22, 0.05 + i * 0.06)); }
  // the fabric wall tearing open: a long ragged rip made of dozens of tiny snapping threads
  rip() {
    for (let i = 0; i < 26; i++) { const w = i * 0.028 + Math.random() * 0.02, f = 1500 + Math.random() * 3200; this.hiss(0.035 + Math.random() * 0.03, 0.5 + Math.random() * 0.35, f, f * 0.55, w, 2.2); }
    this.hiss(0.85, 0.55, 3800, 500, 0, 0.7);
    this.hiss(0.85, 0.4, 900, 180, 0.05, 0.8, 'lowpass');
    this.tone('sawtooth', 95, 45, 0.8, 0.22, 0.05);
  }
  charge() { this.tone('sawtooth', 240, 1500, 0.42, 0.16); this.tone('sine', 480, 3000, 0.42, 0.1); }
  laser() { this.tone('sawtooth', 2000, 140, 0.3, 0.42); this.tone('square', 1000, 70, 0.34, 0.2); this.hiss(0.3, 0.6, 5000, 500, 0, 0.8); this.tone('sine', 110, 40, 0.35, 0.7); }
  ready() { this.tone('triangle', 880, 1320, 0.09, 0.12); }
  pop() { this.tone('square', 900, 200, 0.06, 0.4); this.hiss(0.08, 0.5, 3000, 1000, 0, 1); }
  magic() { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => this.tone('triangle', f, f, 0.18, 0.2, i * 0.045)); this.hiss(0.4, 0.25, 6000, 9000, 0, 2, 'highpass'); }
  // the Eye opens: a low swelling drone with a wavering theremin above it
  eyeOpen() {
    if (!this.ctx) return;
    this.pad(73.4, 2.6, 0.5, 0, this.sfxBus); this.pad(110, 2.6, 0.3, 0.1, this.sfxBus);
    this.theremin(440, 466, 2.2, 0.18, 0.3);
  }
  // caught in its gaze: a warped downward wobble
  eyeCaught() { this.tone('sine', 880, 110, 0.9, 0.4); this.tone('triangle', 660, 82, 0.9, 0.25, 0.05); this.hiss(0.6, 0.3, 4000, 300, 0, 1.5); }
  // stayed hidden: a soft, relieved chime
  eyeHidden() { [587, 740, 880].forEach((f, i) => this.tone('sine', f, f, 0.35, 0.22, i * 0.09)); }
  whoosh() { this.hiss(0.5, 0.5, 300, 2400, 0, 0.8); }
  /** round 21 (Luke: "the wind makes a whoosh sound"): a draft blowing across, as long as the gust itself */
  gust() { this.sfx('wind'); }
  /** round 14: a breather on the way up: three puffs out */
  pant() { for (let i = 0; i < 3; i++) this.hiss(0.16, 0.32, 900, 500, i * 0.32, 1.2, 'lowpass'); this.tone('sine', 140, 110, 0.5, 0.15, 0.1); }
  /** round 14: Dad's big sneeze. A rising breath in ("aah"), then the burst ("CHOO"), then a little sniff */
  sneeze() {
    this.tone('sawtooth', 210, 330, 0.16, 0.1); this.tone('sine', 420, 640, 0.16, 0.16); this.hiss(0.16, 0.22, 700, 1500, 0, 2.5);
    this.hiss(0.26, 0.95, 4200, 1300, 0.15, 0.9); this.tone('square', 260, 110, 0.12, 0.22, 0.15); this.tone('sine', 150, 70, 0.2, 0.4, 0.15);
    this.hiss(0.07, 0.25, 2600, 3400, 0.5, 3);
  }
  // ---- the lost things down the couch ----
  /** a popcorn kernel going off */
  kernel() { this.tone('square', 260, 1500, 0.05, 0.45); this.hiss(0.09, 0.7, 2400, 900, 0, 0.8); this.tone('sine', 700, 1100, 0.1, 0.25, 0.04); }
  /** the fork: a springy steel twang, higher the nearer the tip */
  twang(u = 0.5) { const f = 250 + u * 170; this.tone('triangle', f, f * 0.94, 0.55, 0.42); this.tone('sine', f * 2.01, f * 1.9, 0.4, 0.2); this.tone('square', f * 3, f * 2.9, 0.08, 0.07); }
  clink() { this.tone('triangle', 2100, 2040, 0.12, 0.3); this.tone('sine', 3170, 3100, 0.09, 0.14, 0.01); }
  /** the recliner footrest snapping up: a clunk and a spring */
  clunk() { this.tone('square', 140, 70, 0.09, 0.35); this.hiss(0.06, 0.4, 900, 300, 0, 1); this.tone('triangle', 300, 900, 0.3, 0.3, 0.05); }
  /** the rubber band: a low, wobbly thwung */
  thwung(u = 0.5) { const f = 120 + u * 60; this.tone('sine', f, f * 1.5, 0.5, 0.45); this.tone('triangle', f * 2, f * 2.6, 0.35, 0.15); }
  /** one tooth of the zipper going by */
  zip(n = 0) { this.hiss(0.03, 0.22, 5000 + (n % 3) * 600, 3000, 0, 1.4); }
  /** the quarter: it rings */
  ring() { [1320, 1980, 2640].forEach((f, i) => this.tone('sine', f, f * 0.995, 0.9 - i * 0.2, 0.12, i * 0.01)); }
  /** landing in a warm slipper: a soft flump */
  flump() { this.tone('sine', 160, 90, 0.18, 0.35); this.hiss(0.12, 0.25, 600, 200, 0, 0.8); }
  /** the spoon lets go */
  fling() { this.tone('triangle', 1700, 1650, 0.16, 0.25); this.tone('sine', 190, 1500, 0.4, 0.5); this.hiss(0.3, 0.4, 900, 5000, 0, 1.2); }
  /** one tooth of the comb: they climb a scale as she runs up */
  pluck(n = 0) { const f = 392 * Math.pow(2, [0, 2, 4, 7, 9][n % 5] / 12) * (1 + Math.floor(n / 5) % 2); this.tone('triangle', f, f * 0.985, 0.11, 0.24); this.tone('square', f * 2, f * 2, 0.03, 0.05); }
  /** the old remote: a burst of static and whatever was on. Channel 7 has one blip too many. */
  channel(n = 2) {
    this.hiss(0.16, 0.35, 2500, 7000, 0, 0.7);
    const base = 330 * Math.pow(2, ((n * 5) % 12) / 12);
    [0, 4, 7].forEach((st, i) => this.tone('square', base * Math.pow(2, st / 12), base * Math.pow(2, st / 12), 0.07, 0.1, 0.12 + i * 0.07));
    if (n === 7) this.tone('sine', 1480, 1480, 0.1, 0.16, 0.42);
  }
  /** a ring of keys */
  jingle() { [2637, 3136, 3520, 2794, 3951].forEach((f, i) => this.tone('triangle', f, f * 0.99, 0.12, 0.16, i * 0.045)); }
  /** a dime or a quarter: brighter than a penny, and it rings */
  silver(v = 10) { (v >= 25 ? [1568, 2093, 2637, 3136] : [1568, 2349]).forEach((f, i) => this.tone('triangle', f, f, 0.26, 0.2, i * 0.055)); this.tone('sine', 3136, 3136, 0.4, 0.08, 0.1); }
  /** somebody humming four notes, a long way off. `up` carries it higher (a lost thing going home). */
  private fourNotes(gap: number, len: number, vol: number, up: number, type: Osc) {
    [54, 57, 55, 54].forEach((m, i) => { const f = 440 * Math.pow(2, (m - 69 + up) / 12); this.tone(type, f, f, len, vol, i * gap); this.tone('sine', f * 2, f * 2, len * 0.8, vol * 0.3, i * gap); });
  }
  homeHum() { this.fourNotes(0.38, 0.5, 0.3, 12, 'triangle'); this.hiss(1.6, 0.22, 500, 3800, 0, 0.6); [1319, 1568, 2093].forEach((f, i) => this.tone('triangle', f, f, 0.2, 0.12, i * 0.06)); }
  /** the warm breath from below: a long soft rush of air, and the four notes underneath it */
  breath() { this.hiss(2.7, 0.75, 140, 1300, 0, 0.5, 'lowpass'); this.hiss(2.0, 0.25, 700, 2600, 0.2, 0.7); this.fourNotes(0.55, 0.8, 0.42, 0, 'sine'); this.tone('sine', 62, 92, 2.3, 0.4); }
  /** the Finder's lamp finding you: no bang, a soft swell that sinks */
  lamp() { this.tone('sine', 392, 196, 0.7, 0.4); this.tone('triangle', 587, 294, 0.6, 0.16, 0.03); this.hiss(0.6, 0.3, 1800, 300, 0, 0.6, 'lowpass'); }
  /** the lamp narrowing on you */
  lampAim() { this.tone('sine', 220, 330, 0.4, 0.16); this.tone('triangle', 440, 660, 0.4, 0.07); }
  squelch() { this.tone('sine', 320, 80, 0.26, 0.5); this.hiss(0.22, 0.4, 600, 180, 0, 3); this.tone('square', 140, 90, 0.08, 0.12, 0.1); }
  /** the flying punch going out */
  punch() { this.hiss(0.2, 0.6, 500, 4400, 0, 1.1); this.tone('sine', 260, 720, 0.15, 0.22); }
  clack() { this.tone('square', 1300, 900, 0.035, 0.3); this.tone('square', 1100, 800, 0.035, 0.3, 0.07); this.hiss(0.05, 0.3, 3000, 2000, 0, 1); }
  blip(f = 660) { this.tone('sine', f, f * 1.18, 0.09, 0.16); this.tone('triangle', f * 2, f * 2, 0.05, 0.05, 0.02); }
  /** round 7: George. Two short barks, the second a little higher */
  woof(when = 0) { for (const [w, f] of [[0, 300], [0.17, 340]] as const) { this.tone('sawtooth', f, f * 0.55, 0.1, 0.3, when + w); this.tone('square', f * 0.5, f * 0.3, 0.09, 0.16, when + w); this.hiss(0.08, 0.3, 1400, 500, when + w, 1.2); } }
  /** round 6: the long way down */
  fall() { this.tone('sine', 920, 150, 0.6, 0.26); this.tone('triangle', 1380, 220, 0.6, 0.08); }
  /** round 9: the note a fresh seat plays as a run builds (k = times the base pitch) */
  note(k = 1) { const f = 523.25 * k; this.tone('triangle', f, f, 0.22, 0.13); this.tone('sine', f * 2, f * 2, 0.12, 0.05, 0.01); }
  rollLost() { this.tone('triangle', 392, 196, 0.28, 0.14); }
  hup() { this.tone('sine', 520, 880, 0.09, 0.2); this.hiss(0.07, 0.25, 1800, 3600, 0, 1); }
  click() { this.tone('square', 660, 990, 0.06, 0.2); }
  buy() { [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, f, 0.12, 0.2, i * 0.07)); }
  milestone() { [659, 784, 988, 1319].forEach((f, i) => this.tone('triangle', f, f, 0.18, 0.35, i * 0.08)); }
  gameOver() {
    this.tone('sawtooth', 520, 70, 0.9, 0.4);
    this.tone('square', 260, 40, 0.9, 0.15, 0.05);
    this.hiss(0.6, 0.4, 3000, 200, 0.05, 0.6, 'lowpass');
  }

  // ---- music: a bouncy 132 bpm loop, sixteenth-note scheduler ----
  startMusic(intensity: number) {
    this.intensity = intensity;
    if (NO_MUSIC) return;
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.nextNote = this.ctx.currentTime + 0.05;
    this.step = 0;
    const tick = () => {
      if (!this.ctx || !this.musicOn) return;
      // after a stall (phone locked, tab in the background) pick up from now, not with a burst of late notes
      if (this.nextNote < this.ctx.currentTime - 0.25) this.nextNote = this.ctx.currentTime + 0.05;
      while (this.ctx.state === 'running' && this.nextNote < this.ctx.currentTime + 0.12) {
        this.playStep(this.step, this.nextNote - this.ctx.currentTime);
        this.nextNote += 60 / (this.style === 'weird' ? 92 + 14 * this.lift : 132) / 4;
        this.step = (this.step + 1) % 64;
      }
      this.timer = window.setTimeout(tick, 25);
    };
    tick();
  }
  setIntensity(i: number) { this.intensity = i; }
  /** round 7: how far up the couch the climb is, 0 at the bottom to 1 at the top. The same tune, a little quicker and fuller the higher it goes. */
  lift = 0;
  stopMusic() { this.musicOn = false; if (this.timer) clearTimeout(this.timer); }

  // ---- THE BOSS FIGHT's own music (Luke 2026-12-05: "music qued"). The climb has no music in Couch World; a boss does.
  // Three tunes to pick from in the Studio (sound "Boss music"); the Music switch in Settings still turns it off.
  private bossOn = false; private bossTimer?: number; private bossNext = 0; private bossI = 0;
  /** one sixteenth of a boss tune, 'when' seconds from now */
  bossNote(tn: BossTune, i: number, when: number, bus: AudioNode) {
    const n = tn.lead.length, k = ((i % n) + n) % n, sd = 60 / tn.bpm / 4, hz = (st: number, base: number) => base * Math.pow(2, st / 12);
    const ld = tn.lead[k]; if (ld !== null) { this.tone(tn.wave, hz(ld, tn.root * 4), hz(ld, tn.root * 4), sd * tn.len, 0.2, when, bus); this.tone('triangle', hz(ld + 12, tn.root * 4), hz(ld + 12, tn.root * 4), sd * tn.len * 0.6, 0.06, when, bus); }
    if (k % 2 === 0) { const b = tn.bass[(k / 2) % tn.bass.length]; if (b !== null) this.tone('triangle', hz(b, tn.root), hz(b, tn.root), sd * 1.7, 0.42, when, bus), this.tone('square', hz(b, tn.root), hz(b, tn.root), sd * 1.2, 0.07, when, bus); }
    const d = tn.drum[k % tn.drum.length];
    if (d === 'k') this.tone('sine', 150, 45, 0.13, 0.6, when, bus);
    else if (d === 's') { this.hiss(0.11, 0.3, 2400, 900, when, 0.8, 'bandpass', bus); this.tone('triangle', 220, 140, 0.06, 0.2, when, bus); }
    else if (d === 'h') this.hiss(0.03, 0.1, 8000, 7000, when, 1, 'highpass', bus);
  }
  /** shift: the second boss plays the next tune along from the one picked in the Studio */
  private bossShift = 0;
  startBoss(shift = 0) {
    if (!this.ctx || this.bossOn) return;
    this.bossShift = shift;
    this.bossOn = true; this.bossNext = this.ctx.currentTime + 0.06; this.bossI = 0;
    const tick = () => {
      if (!this.ctx || !this.bossOn) return;
      const tn = BOSS_TUNES[(this.pickOf('bossMusic') + this.bossShift) % BOSS_TUNES.length] ?? BOSS_TUNES[0], sp = TUNE.sounds.bossMusic?.speed ?? 1;
      if (this.bossNext < this.ctx.currentTime - 0.25) this.bossNext = this.ctx.currentTime + 0.05;
      while (this.ctx.state === 'running' && this.bossNext < this.ctx.currentTime + 0.12) {
        const when = Math.max(0, this.bossNext - this.ctx.currentTime), i = this.bossI;
        this.styled('bossMusic', 1, () => this.bossNote(tn, i, when, this.musicBus));
        this.bossNext += 60 / tn.bpm / 4 / Math.max(0.4, sp); this.bossI++;
      }
      this.bossTimer = window.setTimeout(tick, 25);
    };
    tick();
  }
  stopBoss() { this.bossOn = false; if (this.bossTimer) clearTimeout(this.bossTimer); }
  get bossPlaying() { return this.bossOn; }

  // slow-attack pad voice: two detuned oscillators through a lowpass
  private pad(f: number, dur: number, vol: number, when: number, bus: AudioNode) {
    const ctx = this.ctx!; const t = ctx.currentTime + when;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1100, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(400, t + dur);
    for (const [type, det] of [['sawtooth', -7], ['triangle', 6]] as const) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.05);
    }
    lp.connect(g); g.connect(bus);
  }
  // a theremin-ish lead: sine with vibrato and a glide into the note
  private theremin(f0: number, f1: number, dur: number, vol: number, when: number) {
    const ctx = this.ctx!; const t = ctx.currentTime + when;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.12);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5;
    const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f1 * 0.012, t + dur * 0.6);
    lfo.connect(lg); lg.connect(o.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(this.musicBus); g.connect(this.echo!);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }

  // ---- "Up to No Good": a slow, mysterious loop in D minor with a creeping bass ----
  private playWeird(s: number, when: number) {
    const bar = Math.floor(s / 16) % 4, st = s % 16;
    const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
    const bus = this.musicBus, full = this.intensity > 0.5;
    // Dm - Bb - Gm - A (the A major chord gives it that sly, sneaking feel)
    const roots = [50, 46, 43, 45];
    const chords = [[0, 3, 7, 10], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 10]];
    const r = roots[bar], ch = chords[bar];
    if (st === 0) for (const iv of ch.slice(0, 3)) this.pad(midi(r + 12 + iv), 2.7, 0.05, when, bus);
    // creeping bass: root, octave, a chromatic step up into the next bar
    const bassPat: Record<number, number> = { 0: 0, 3: 0, 6: 12, 8: 7, 11: 0, 14: bar === 3 ? 4 : 1 };
    if (bassPat[st] !== undefined) this.tone(full ? 'square' : 'triangle', midi(r - 12 + bassPat[st]), midi(r - 12 + bassPat[st]), 0.22, full ? 0.16 : 0.22, when, bus);
    // music-box arpeggio into the echo
    const arp = [0, 2, 1, 3, 2, 1, 3, 2];
    if (st % 2 === 0) {
      const n = r + 24 + ch[arp[(st / 2) % 8]] + (st === 12 ? 12 : 0);
      this.tone('triangle', midi(n), midi(n), 0.16, full ? 0.11 : 0.09, when, bus);
      this.tone('sine', midi(n + 12), midi(n + 12), 0.1, 0.04, when, this.echo);
    }
    if (full && this.lift > 0.04 && st % 2 === 1) this.hiss(0.02, 0.05 + 0.07 * Math.min(1, this.lift * 2), 8000, 7000, when, 1, 'highpass', bus);   // a shaker joins in
    if (full && this.lift > 0.2 && st % 4 === 0) { const n = r + 36 + ch[arp[(st / 4) % 8] % 3]; this.tone('sine', midi(n), midi(n), 0.2, 0.05, when, this.echo); }   // the music box, an octave up
    if (full && this.lift > 0.5 && st === 8) this.pad(midi(r + 19), 1.6, 0.035, when, bus);   // a held fifth over the top
    if (full) {
      // soft heartbeat kick, a dry tick on the offbeats, a rattle now and then
      if (st === 0 || st === 3 || st === 8) this.tone('sine', 110, 38, 0.22, st === 3 ? 0.45 : 0.8, when, bus);
      if (st === 4 || st === 12) this.hiss(0.09, 0.3, 2400, 1600, when, 4, 'bandpass', bus);
      if (st % 4 === 2) this.hiss(0.03, 0.14, 7000, 6000, when, 1, 'highpass', bus);
      if (st === 14 && bar % 2 === 1) for (let k = 0; k < 4; k++) this.hiss(0.025, 0.1, 5000, 4000, when + k * 0.03, 2, 'bandpass', bus);
      // theremin melody, answered by the echo
      const mel: Record<number, [number, number]> = bar === 0 ? { 0: [74, 1.0], 6: [77, 0.5], 10: [76, 0.9] }
        : bar === 1 ? { 2: [74, 0.6], 8: [70, 1.2] }
        : bar === 2 ? { 0: [67, 0.5], 4: [70, 0.5], 8: [74, 0.5], 12: [79, 0.9] }
        : { 4: [76, 0.5], 8: [73, 1.4] };
      if (mel[st]) { const [n, d] = mel[st]; this.theremin(midi(n - 1), midi(n), d, 0.09, when); }
    }
  }

  private playStep(s: number, when: number) {
    if (this.style === 'weird') return this.playWeird(s, when);
    const bar = Math.floor(s / 16) % 4;
    const st = s % 16;
    // I - V - vi - IV in C
    const roots = [48, 55, 57, 53];
    const chords = [[0, 4, 7, 12], [0, 4, 7, 11], [0, 3, 7, 12], [0, 4, 7, 9]];
    const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
    const bus = this.musicBus;
    const full = this.intensity > 0.5;
    // kick on beats, snare-ish clap on 2 and 4
    if (st % 4 === 0) this.tone('sine', 150, 42, 0.18, full ? 0.9 : 0.5, when, bus);
    if (full && (st === 4 || st === 12)) this.hiss(0.14, 0.45, 1800, 900, when, 0.8, 'bandpass', bus);
    if (st % 2 === 1) this.hiss(0.04, full ? 0.22 : 0.1, 9000, 7000, when, 1, 'highpass', bus);
    // bouncy octave bass
    if (st % 2 === 0) {
      const n = roots[bar] - 12 + (st % 4 === 2 ? 12 : 0);
      this.tone('square', midi(n), midi(n), 0.11, 0.22, when, bus);
    }
    // sparkly arpeggio
    const ch = chords[bar];
    const n = roots[bar] + 12 + ch[st % 4] + (st >= 8 ? 12 : 0);
    this.tone('triangle', midi(n), midi(n), 0.1, full ? 0.2 : 0.14, when, bus);
    // lead hook on play
    if (full && bar % 2 === 0 && [0, 3, 6, 10, 12].includes(st)) {
      const lead = [72, 76, 79, 76, 74][[0, 3, 6, 10, 12].indexOf(st)] + (bar === 2 ? -3 : 0);
      this.tone('square', midi(lead), midi(lead), 0.16, 0.12, when, bus);
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// THE SOUND BOARD (round 19's artifact, brought into the game in round 21). One entry per sound, each with its options;
// def is Luke's pick so far. On the pause card: Sounds. Saved in sfxpicks.v1 (never rename).
type Opt = [string, (a: Audio, p: number) => void];
// ---- boss music: lead and bass are semitones from the root (null = rest); lead and drum are sixteenths, bass is eighths
export interface BossTune { name: string; bpm: number; root: number; wave: Osc; len: number; lead: (number | null)[]; bass: (number | null)[]; drum: string }
const _ = null;
export const BOSS_TUNES: BossTune[] = [
  { name: 'Showdown', bpm: 150, root: 110, wave: 'square', len: 1.6,
    lead: [0, _, _, 3, _, _, 7, _, 6, _, 7, _, _, _, _, _, 0, _, _, 3, _, _, 7, _, 10, _, 9, _, 8, _, 7, _, -4, _, _, 0, _, _, 3, _, 2, _, 3, _, _, _, 0, _, -5, _, -1, _, 2, _, 5, _, 3, _, 2, _, -1, _, -5, _],
    bass: [0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 3, 2, -4, 8, -4, 8, -4, 8, -4, 8, -5, 7, -5, 7, -5, -4, -3, -2],
    drum: 'k.h.s.h.k.k.s.h.' },
  { name: 'Sneaking up on you', bpm: 116, root: 98, wave: 'triangle', len: 0.9,
    lead: [0, _, _, _, 1, _, _, _, 0, _, _, _, -2, _, 3, _, 0, _, _, _, 1, _, _, _, 3, _, 1, _, 0, _, _, _, 5, _, _, _, 6, _, _, _, 5, _, _, _, 3, _, 8, _, 7, _, 6, _, 5, _, 3, _, 1, _, 0, _, -1, _, _, _],
    bass: [0, _, 7, _, 0, _, 6, _, 0, _, 7, _, 1, _, 6, _, 5, _, 12, _, 5, _, 11, _, 7, _, 6, _, 5, _, 1, _],
    drum: 'k...h...k.h.h...' },
  { name: 'Chore polka', bpm: 164, root: 130.8, wave: 'square', len: 1.1,
    lead: [4, _, 4, _, 7, _, 4, _, 0, _, 0, _, 4, _, _, _, 5, _, 5, _, 9, _, 5, _, 2, _, 2, _, 5, _, _, _, 7, _, 7, _, 11, _, 7, _, 5, _, 4, _, 2, _, _, _, 0, _, 4, _, 7, _, 12, _, 11, _, 7, _, 12, _, _, _],
    bass: [0, 7, 0, 7, 0, 7, 0, 7, 5, 12, 5, 12, 5, 12, 5, 12, 7, 14, 7, 14, 7, 14, 7, 14, 0, 7, 0, 7, 0, 7, 7, 11],
    drum: 'k.h.s.h.k.h.s.s.' },
];
const tunePreview = (i: number): Opt => [BOSS_TUNES[i].name, (a) => { const tn = BOSS_TUNES[i], sd = 60 / tn.bpm / 4; for (let k = 0; k < 32; k++) a.bossNote(tn, k, k * sd, a.sfxBus); }];
export interface SfxGroup { id: string; name: string; def: number; opts: Opt[]; cat?: string }
const R = (a: number, b: number) => a + Math.random() * (b - a);
export const SFX: SfxGroup[] = [
  // round 28 (Luke: "the kick isnt making any sounds"): the swing and the hit, each with three to pick from
  { id: 'kick', name: 'Kick swing', def: 0, opts: [
    ['Whoosh', (a) => { a.n2(0.2, 0.7, 'bandpass', 500, 3400, 0, 1.2); a.t2('sine', 340, 150, 0.16, 0.3); }],
    ['Quick swish', (a) => { a.n2(0.12, 0.7, 'highpass', 1800, 5200, 0, 1); a.t2('triangle', 620, 260, 0.1, 0.2); }],
    ['Whip', (a) => { a.n2(0.16, 0.6, 'bandpass', 900, 5000, 0, 3); a.n2(0.04, 0.5, 'highpass', 4000, 4000, 0.13, 1); }]] },
  { id: 'kickHit', name: 'Kick lands', def: 0, opts: [
    ['Thwack', (a) => { a.n2(0.07, 0.7, 'bandpass', 1700, 600, 0, 1); a.t2('sine', 200, 55, 0.2, 0.7); a.t2('square', 420, 120, 0.08, 0.2); }],
    ['Bonk', (a) => { a.t2('sine', 300, 140, 0.16, 0.7); a.t2('triangle', 600, 300, 0.08, 0.3); }],
    ['Slap', (a) => { a.n2(0.09, 0.8, 'highpass', 1500, 900, 0, 1); a.t2('sine', 150, 70, 0.1, 0.4); }]] },
  { id: 'bounce', name: 'Bounce', def: 3, opts: [   // Luke 2026-12-05: "and the original sound": the first boing leads again (option 4, 'Original boing')
    ['Soft boing', (a, p) => a.t2('sine', 230 * p, 430 * p, 0.13, 0.25)],
    ['Cushion puff', (a, p) => { a.n2(0.12, 0.25, 'lowpass', 900 * p, 250 * p); a.t2('sine', 120 * p, 70 * p, 0.1, 0.2); }],
    ['Spring', (a, p) => a.t2('triangle', 180 * p, 520 * p, 0.22, 0.2, 0, { vib: 28, vibAmt: 30 })],
    ['Original boing', (a, p) => { a.tone('sine', 180 * p, 620 * p, 0.16, 0.7); a.tone('triangle', 360 * p, 900 * p, 0.12, 0.25); a.tone('sine', 90, 50, 0.12, 0.6); }]] },
  { id: 'stomp', name: 'Stomp', def: 0, opts: [
    ['Thwack', (a) => { a.n2(0.06, 0.4, 'bandpass', 1500, 600, 0, 1); a.t2('sine', 170, 55, 0.16, 0.35); }],
    ['Squish pop', (a) => { a.n2(0.1, 0.25, 'lowpass', 1200, 300, 0, 3); a.t2('sine', 300, 900, 0.05, 0.25, 0.1); }],
    ['Done ding', (a) => { a.t2('sine', 170, 60, 0.12, 0.3); a.bell(1568, 0.06, 0.18, 0.35); }]] },
  { id: 'caught', name: 'Caught', def: 0, opts: [
    ['Bwoop down', (a) => a.t2('triangle', 520, 110, 0.5, 0.25, 0, { vib: 9, vibAmt: 14 })],
    ['Uh oh', (a) => { a.t2('triangle', 392, 392, 0.16, 0.25, 0, { hold: true }); a.t2('triangle', 294, 277, 0.3, 0.25, 0.2); }],
    ['Record scratch', (a) => { a.n2(0.22, 0.3, 'bandpass', 3000, 400, 0, 4); a.t2('sawtooth', 600, 90, 0.22, 0.1, 0, { lp: 1500 }); }]] },
  // Luke 2026-12-06 v1 answers: "Death by hassle = annoyed Dad sound, tired sigh"
  { id: 'deathSigh', name: 'Dad goes down', def: 0, opts: [
    ['Hmph, then a tired sigh', (a) => { a.t2('sawtooth', 150, 112, 0.16, 0.16, 0, { lp: 650 }); a.n2(0.12, 0.12, 'bandpass', 700, 420, 0, 3); a.n2(1.05, 0.3, 'bandpass', 1500, 420, 0.5, 1.1); a.t2('sine', 220, 138, 0.95, 0.07, 0.5); }],
    ['Just the sigh', (a) => { a.n2(1.05, 0.32, 'bandpass', 1500, 420, 0.05, 1.1); a.t2('sine', 220, 138, 0.95, 0.07, 0.05); }],
    ['Old bwoop', (a) => a.t2('triangle', 520, 110, 0.5, 0.25, 0, { vib: 9, vibAmt: 14 })]] },
  { id: 'penny', name: 'Button picked up',   /* the id stays 'penny' so saved picks keep working; buttons are the money now */ def: 3, opts: [
    ['Ting', (a, p) => a.bell(1976 * p, 0, 0.18, 0.3)],
    ['Two ting', (a, p) => { a.bell(1568 * p, 0, 0.16, 0.2); a.bell(2093 * p, 0.07, 0.18, 0.35); }],
    ['Jar clink', (a, p) => { a.bell(2637 * p, 0, 0.12, 0.15); a.n2(0.04, 0.12, 'highpass', 5000, 5000); }],
    // Luke 2026-12-07: "a big show ... I wanna be reminded I have another button". Each new one climbs a step up the scale on the
    // way to ten, so the ear hears the count: p is the step (1 = first of ten). A little plastic click, then a warm two-note chime.
    ['Click and chime up', (a, p) => { a.n2(0.025, 0.32, 'bandpass', 3800, 3800, 0, 2.5); a.t2('sine', 900, 600, 0.03, 0.18); a.bell(784 * p, 0.02, 0.2, 0.45); a.bell(1175 * p, 0.09, 0.22, 0.7); }],
    ['Music box up', (a, p) => { a.bell(1046 * p, 0, 0.2, 0.9); a.bell(1568 * p, 0.07, 0.12, 0.8); a.n2(0.02, 0.1, 'highpass', 6000, 6000); }],
    ['Clack and ding', (a, p) => { a.t2('square', 1300, 1300, 0.018, 0.12); a.t2('triangle', 520, 300, 0.05, 0.25); a.bell(1318 * p, 0.05, 0.22, 0.55); }]] },
  // Luke 2026-12-07: "BUTTON COLLECTED in a big deep voice ... if the deep voice is too much or obnoxious then think of something
  // better". Played as the button pops up. A deep "bwomm" is the pick; the phone's own voice, pitched right down, is the try.
  { id: 'btnCall', name: 'Button collected', def: 0, opts: [
    ['Deep bwomm', (a) => { a.t2('sine', 110, 82, 0.45, 0.55, 0, { attack: 0.01 }); a.t2('triangle', 220, 165, 0.3, 0.12); }],
    ['Deep voice', () => { try { const u = new SpeechSynthesisUtterance('Button collected!'); u.pitch = 0.1; u.rate = 0.85; u.volume = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no voice on this device */ } }],
    ['None', () => { /* quiet */ }]] },
  // and when it lands in the tally: "a sound like you just cashed the cheque or money in the till"
  { id: 'kaching', name: 'Into the tally', def: 0, opts: [
    ['Till ka-ching', (a) => { a.n2(0.05, 0.5, 'bandpass', 1800, 900, 0, 2); a.t2('square', 160, 90, 0.05, 0.12); for (let i = 0; i < 5; i++) a.n2(0.03, 0.18, 'highpass', R(5000, 8000), 6000, 0.04 + i * 0.025, 3); a.bell(2637, 0.09, 0.32, 1.0); a.bell(3520, 0.1, 0.16, 0.8); }],
    ['Coins in the drawer', (a) => { for (let i = 0; i < 7; i++) a.bell(R(2600, 4200), i * 0.035 + R(0, 0.02), 0.1, 0.25); a.t2('sine', 140, 70, 0.08, 0.3, 0.2); }],
    ['Bell ding', (a) => { a.bell(2093, 0, 0.32, 1.1); }]] },
  // the tenth button: enough for a start at the halfway mark
  { id: 'tenButtons', name: 'Ten buttons!', def: 0, opts: [
    ['Little fanfare', (a) => { [784, 988, 1175, 1568].forEach((f, i) => a.bell(f, i * 0.08, 0.2, i === 3 ? 1.1 : 0.5)); a.t2('triangle', 392, 392, 0.5, 0.12, 0.24, { attack: 0.02 }); a.n2(0.6, 0.06, 'highpass', 7000, 9000, 0.24, 1, { attack: 0.1 }); }],
    ['Till ding', (a) => { a.n2(0.12, 0.2, 'bandpass', 2500, 1200, 0, 1.5); a.bell(2093, 0.1, 0.3, 1.2); a.bell(2637, 0.12, 0.15, 1.0); }],
    ['Warm chord', (a) => { [523, 659, 784, 1046].forEach((f) => a.t2('triangle', f, f, 1.0, 0.1, 0, { attack: 0.04 })); a.bell(2093, 0.05, 0.12, 0.9); }]] },
  // the cheese puff: after the bite, the power coming on
  { id: 'puffUp', name: 'Cheese puff kicks in', def: 0, opts: [
    ['Warm swell', (a) => { a.t2('triangle', 262, 784, 0.55, 0.16, 0.18, { attack: 0.08, vib: 7, vibAmt: 12 }); a.t2('sine', 523, 1568, 0.55, 0.08, 0.2, { attack: 0.1 }); a.bell(1568, 0.7, 0.16, 0.6); a.bell(2093, 0.78, 0.14, 0.7); }],
    ['Three steps up', (a) => { [523, 659, 784].forEach((f, i) => a.t2('triangle', f, f * 1.01, 0.16, 0.18, 0.2 + i * 0.11, { hold: true })); a.bell(1568, 0.55, 0.2, 0.7); }],
    ['Spring up', (a) => { a.t2('sine', 200, 900, 0.35, 0.22, 0.18); a.t2('triangle', 400, 1800, 0.3, 0.08, 0.2); a.bell(1760, 0.55, 0.14, 0.5); }],
    ['None', () => { /* the bite on its own */ }]] },
  // Luke 2026-12-07: the puff is kept for later, and tapping it is a giant jump
  { id: 'puffGet', name: 'Cheese puff picked up', def: 0, opts: [
    ['Pop and chime', (a, p) => { a.t2('sine', 500 * p, 1100 * p, 0.08, 0.3); a.bell(1318 * p, 0.06, 0.18, 0.5); a.bell(1760 * p, 0.12, 0.16, 0.6); }],
    ['Bag rustle', (a) => { for (let i = 0; i < 4; i++) a.n2(R(0.02, 0.05), 0.16, 'highpass', R(4500, 7000), 5000, i * 0.05); a.bell(1568, 0.2, 0.16, 0.6); }],
    ['Pocket pat', (a) => { a.n2(0.06, 0.3, 'lowpass', 900, 300, 0, 1); a.n2(0.06, 0.25, 'lowpass', 900, 300, 0.1, 1); a.bell(1175, 0.16, 0.14, 0.5); }]] },
  { id: 'puffJump', name: 'Cheese puff jump', def: 0, opts: [
    ['Cheesy boom', (a) => { a.t2('sine', 120, 40, 0.5, 0.9); a.n2(0.5, 0.6, 'lowpass', 2200, 200, 0, 0.8); a.n2(1.1, 0.35, 'bandpass', 400, 3200, 0.05, 0.9, { attack: 0.12 }); a.t2('triangle', 220, 880, 0.9, 0.14, 0.05, { attack: 0.06 }); a.bell(1568, 0.75, 0.14, 0.8); }],
    ['Pop and whoosh', (a) => { a.t2('sine', 300, 80, 0.2, 0.7); a.n2(0.1, 0.5, 'highpass', 2000, 1500); a.n2(1.2, 0.4, 'bandpass', 300, 4000, 0.05, 0.7, { attack: 0.3 }); }],
    ['Big spring', (a) => { a.t2('sine', 90, 50, 0.3, 0.8); a.t2('triangle', 160, 1400, 0.8, 0.3, 0.02, { vib: 22, vibAmt: 25 }); a.n2(0.9, 0.3, 'bandpass', 600, 5000, 0.05, 1, { attack: 0.2 }); }]] },
  { id: 'puffEnd', name: 'Cheese puff wears off', def: 0, opts: [
    ['Wind down', (a) => { a.t2('triangle', 784, 262, 0.5, 0.12, 0, { attack: 0.02 }); }],
    ['Two notes down', (a) => { a.t2('triangle', 659, 659, 0.14, 0.14, 0, { hold: true }); a.t2('triangle', 494, 494, 0.3, 0.14, 0.16); }],
    ['None', () => { /* quiet */ }]] },
  { id: 'crunch', name: 'Cheese ball', def: 3, opts: [
    ['Crisp chip', (a) => a.chip(0, 0.26, 3400, 0.9)],
    ['Kettle chip', (a) => a.chip(0, 0.36, 2200, 1.0, 300)],
    ['Crunch x3', (a) => { a.chip(0, 0.2, 3200, 0.9); a.chip(0.3, 0.16, 2800, 0.6, 320); a.chip(0.52, 0.14, 2600, 0.45, 260); }],
    ['One big bite', (a) => a.bite(0, 0.24, 18, 0.55)],
    ['Bite and chew', (a) => { a.bite(0, 0.16, 12, 0.55); a.bite(0.26, 0.12, 8, 0.35); a.bite(0.44, 0.1, 6, 0.25); }],
    ['Bag then bite', (a) => { for (let i = 0; i < 5; i++) a.n2(R(0.02, 0.05), 0.14, 'highpass', R(4500, 7000), 5000, i * 0.05); a.bite(0.32, 0.22, 16, 0.55); }]] },
  { id: 'wind', name: 'Wind', def: 0, opts: [
    ['Long whoosh', (a) => { a.n2(1.3, 0.3, 'bandpass', 300, 1500, 0, 0.8, { attack: 0.7 }); a.n2(1.6, 0.26, 'bandpass', 1500, 380, 1.0, 0.8, { attack: 0.35 }); }],
    ['Soft gust', (a) => { a.n2(2.2, 0.34, 'lowpass', 700, 260, 0, 0.7, { attack: 0.8 }); }],
    ['Whistling draft', (a) => { a.n2(2.2, 0.2, 'bandpass', 500, 1200, 0, 0.8, { attack: 0.7 }); a.t2('sine', 720, 980, 1.1, 0.05, 0.3, { attack: 0.5, vib: 5, vibAmt: 14 }); a.t2('sine', 980, 640, 1.0, 0.05, 1.3, { attack: 0.2, vib: 5, vibAmt: 14 }); }]] },
  { id: 'chzSniff', name: 'Cheese sucks his stink in', def: 0, opts: [
    ['Long sniff', (a) => { a.n2(0.85, 0.3, 'bandpass', 500, 2600, 0, 1.2, { attack: 0.5 }); }],
    ['Wet snort', (a) => { a.n2(0.8, 0.26, 'bandpass', 400, 1800, 0, 2, { attack: 0.4 }); a.t2('sawtooth', 70, 110, 0.8, 0.1, 0, { trem: 26, tremType: 'square' }); }]] },
  { id: 'chzBurp', name: 'Cheese burps', def: 0, opts: [
    ['Big belch', (a) => { a.t2('sawtooth', 130, 55, 0.7, 0.34, 0, { trem: 21, tremType: 'square' }); a.n2(0.6, 0.2, 'lowpass', 900, 300, 0, 0.7); }],
    ['Rumbler', (a) => { a.t2('square', 90, 45, 0.9, 0.2, 0, { trem: 15, tremType: 'square' }); a.t2('sawtooth', 180, 70, 0.5, 0.16, 0.05, { trem: 30 }); }],
    ['Short and rude', (a) => { a.t2('sawtooth', 160, 80, 0.3, 0.34, 0, { trem: 28, tremType: 'square' }); }]] },
  { id: 'chzChunk', name: 'A chunk kicked off the cheese', def: 0, opts: [
    ['Squelchy thunk', (a) => { a.t2('sine', 200, 70, 0.14, 0.5); a.n2(0.1, 0.3, 'lowpass', 1200, 300, 0.01, 0.8); a.t2('sine', 500, 900, 0.06, 0.12, 0.08); }],
    ['Rubbery bonk', (a) => { a.t2('triangle', 300, 110, 0.16, 0.5); a.t2('sine', 150, 300, 0.1, 0.2, 0.1); }]] },
  { id: 'chzFly', name: 'Fly buzzes', def: 0, opts: [
    ['Buzz', (a) => { a.t2('sawtooth', 210, 240, 0.5, 0.09, 0, { trem: 60, vib: 30, vibAmt: 20 }); }],
    ['Whiny buzz', (a) => { a.t2('square', 330, 290, 0.5, 0.05, 0, { trem: 80, vib: 22, vibAmt: 30 }); }]] },
  { id: 'chzSplat', name: 'Fly swatted', def: 0, opts: [
    ['Splat', (a) => { a.n2(0.07, 0.34, 'lowpass', 1800, 400, 0); a.t2('sine', 260, 90, 0.08, 0.3); }],
    ['Pip', (a) => { a.t2('sine', 700, 200, 0.07, 0.3); }]] },
  { id: 'chzString', name: 'String cheese shoots out', def: 0, opts: [
    ['Stretch', (a) => { a.t2('sine', 200, 720, 0.35, 0.22, 0, { vib: 14, vibAmt: 30 }); }],
    ['Boing', (a) => { a.t2('triangle', 160, 520, 0.3, 0.3, 0, { vib: 22, vibAmt: 50 }); }]] },
  { id: 'chzSnap', name: 'String cheese snaps', def: 0, opts: [
    ['Twang', (a) => { a.t2('triangle', 620, 180, 0.22, 0.3, 0, { vib: 30, vibAmt: 60 }); }],
    ['Wet snap', (a) => { a.n2(0.05, 0.3, 'bandpass', 1600, 600, 0); a.t2('sine', 400, 150, 0.1, 0.25, 0.02); }]] },
  { id: 'chzCough', name: 'Dad coughs in the stink', def: 0, opts: [
    ['Two coughs', (a) => { a.n2(0.09, 0.34, 'bandpass', 900, 500, 0, 1.5); a.t2('sawtooth', 170, 110, 0.09, 0.14, 0); a.n2(0.11, 0.3, 'bandpass', 800, 450, 0.2, 1.5); a.t2('sawtooth', 150, 100, 0.11, 0.12, 0.2); }],
    ['Gag', (a) => { a.t2('sawtooth', 140, 90, 0.3, 0.18, 0, { trem: 12, tremType: 'square' }); a.n2(0.25, 0.2, 'bandpass', 700, 400, 0.05); }]] },
  { id: 'chzSqueak', name: 'The mouse', def: 0, opts: [
    ['Squeak squeak', (a) => { a.t2('sine', 2200, 3000, 0.07, 0.16); a.t2('sine', 2400, 3200, 0.07, 0.16, 0.13); }],
    ['One squeak', (a) => { a.t2('sine', 2600, 3400, 0.1, 0.18); }]] },
  { id: 'stormRain', name: 'Rain', def: 0, opts: [
    ['Steady rain', (a) => { a.n2(1.5, 0.11, 'highpass', 3800, 3400, 0, 0.5, { attack: 0.5 }); a.n2(1.5, 0.07, 'bandpass', 1400, 1100, 0, 0.6, { attack: 0.5 }); }],
    ['Light patter', (a) => { a.n2(1.5, 0.08, 'highpass', 5200, 4800, 0, 0.5, { attack: 0.5 }); }],
    ['Downpour', (a) => { a.n2(1.5, 0.15, 'highpass', 2600, 2400, 0, 0.5, { attack: 0.5 }); a.n2(1.5, 0.1, 'lowpass', 900, 700, 0, 0.6, { attack: 0.5 }); }]] },
  { id: 'stormThunder', name: 'Thunder', def: 0, opts: [
    ['Crack and roll', (a) => { a.n2(0.09, 0.6, 'highpass', 2500, 900, 0); a.n2(1.9, 0.5, 'lowpass', 420, 60, 0.05, 0.7); a.t2('sine', 70, 34, 1.6, 0.4, 0.05); a.n2(1.2, 0.22, 'lowpass', 200, 60, 1.1, 0.7, { attack: 0.3 }); }],
    ['Long rumble', (a) => { a.n2(2.6, 0.42, 'lowpass', 260, 50, 0, 0.7, { attack: 0.25 }); a.t2('sine', 58, 30, 2.2, 0.35, 0.1, { trem: 9 }); }],
    ['Big boom', (a) => { a.n2(0.06, 0.7, 'highpass', 3000, 1200, 0); a.t2('sine', 110, 28, 1.1, 0.6, 0.02); a.n2(1.4, 0.5, 'lowpass', 600, 70, 0.02, 0.7); }]] },
  { id: 'stormFar', name: 'Thunder, far off', def: 0, opts: [
    ['Low roll', (a) => { a.n2(2.4, 0.2, 'lowpass', 180, 50, 0, 0.7, { attack: 0.6 }); a.t2('sine', 50, 34, 2.0, 0.14, 0.2, { attack: 0.5, trem: 7 }); }],
    ['Two rolls', (a) => { a.n2(1.2, 0.17, 'lowpass', 200, 70, 0, 0.7, { attack: 0.4 }); a.n2(1.6, 0.2, 'lowpass', 160, 50, 1.0, 0.7, { attack: 0.4 }); }]] },
  // ship plan (Luke 2026-12-06 v1 answers: "All hassles get an arrival sound"): a short heads-up the moment a hassle comes into
  // earshot, just before its own noise. Pick on the pause sound board
  { id: 'arrive', name: 'Hassle coming', def: 0, opts: [
    ['Two-note heads-up', (a) => { a.t2('triangle', 392, 392, 0.1, 0.16); a.t2('triangle', 523, 523, 0.16, 0.16, 0.11); }],
    ['Whoosh up', (a) => { a.n2(0.35, 0.18, 'bandpass', 500, 2600, 0, 1.2, { attack: 0.2 }); }],
    ['Uh-oh', (a) => { a.t2('sine', 520, 500, 0.13, 0.2); a.t2('sine', 400, 370, 0.22, 0.2, 0.15); }],
    ['None', () => {}]] },
  { id: 'stormWarn', name: 'Lightning coming', def: 0, opts: [
    ['Crackle up', (a) => { for (let i = 0; i < 9; i++) a.n2(0.03, 0.2 + i * 0.03, 'highpass', 5000, 7000, i * 0.11 * (1 - i * 0.03)); a.t2('sawtooth', 220, 880, 1.0, 0.07, 0, { attack: 0.6 }); }],
    ['Rising hum', (a) => { a.t2('sawtooth', 110, 660, 1.05, 0.1, 0, { attack: 0.5, trem: 28 }); }],
    ['Three ticks', (a) => { a.t2('square', 1400, 1400, 0.05, 0.14, 0); a.t2('square', 1600, 1600, 0.05, 0.16, 0.35); a.t2('square', 1900, 1900, 0.05, 0.18, 0.7); }]] },
  { id: 'stormZap', name: 'Struck by lightning', def: 0, opts: [
    ['Bzzt', (a) => { a.t2('sawtooth', 1500, 90, 0.45, 0.3, 0, { trem: 45, tremType: 'square' }); a.n2(0.4, 0.3, 'highpass', 4000, 1500, 0); }],
    ['Cartoon fry', (a) => { for (let i = 0; i < 6; i++) a.t2('square', 900 + (i % 2) * 500, 700, 0.06, 0.2, i * 0.07); a.n2(0.3, 0.22, 'highpass', 5000, 2500, 0.42); }]] },
  { id: 'sock', name: 'Lone sock', def: 3, opts: [
    ['Sad slide', (a) => a.t2('sine', 620, 290, 0.55, 0.25, 0, { vib: 6, vibAmt: 8 })],
    ['Two sighs', (a) => { a.t2('triangle', 440, 392, 0.22, 0.25); a.t2('triangle', 349, 294, 0.34, 0.25, 0.26); }],
    ['Squeaky hop', (a) => { a.t2('sine', 300, 560, 0.09, 0.25); a.n2(0.08, 0.12, 'lowpass', 500, 200, 0.1); }],
    ['Stretch and squeak', (a) => { a.t2('sine', 230, 470, 0.17, 0.32, 0, { hold: true }); a.t2('sine', 330, 680, 0.17, 0.32, 0.22, { hold: true }); a.t2('sine', 1250, 1700, 0.06, 0.2, 0.42); }]] },
  { id: 'trex', name: 'Toy T-rex', def: 3, opts: [
    ['Squeaky roar', (a) => { a.t2('sawtooth', 520, 260, 0.34, 0.22, 0, { lp: 1800, vib: 22, vibAmt: 40 }); a.n2(0.3, 0.12, 'bandpass', 1400, 700, 0, 2); }],
    ['Squeak squeak', (a) => { a.t2('sine', 900, 1500, 0.07, 0.3); a.t2('sine', 1000, 1650, 0.07, 0.3, 0.14); }],
    ['Tiny stomps', (a) => { for (let i = 0; i < 3; i++) { a.t2('sine', 150, 70, 0.09, 0.4, i * 0.17); a.n2(0.04, 0.2, 'lowpass', 500, 300, i * 0.17); } }],
    ['Little big roar', (a) => { a.t2('sine', 720, 1150, 0.06, 0.22); a.t2('sawtooth', 150, 88, 0.75, 0.24, 0.07, { lp: 1500, vib: 30, vibAmt: 22, hold: true }); a.n2(0.75, 0.16, 'bandpass', 950, 480, 0.07, 1.2, { hold: true }); }]] },
  { id: 'cookie', name: 'Bitten cookie', def: 3, opts: [
    ['Crunch crunch', (a) => { for (let i = 0; i < 2; i++) { a.n2(0.07, 0.4, 'bandpass', 2600, 900, i * 0.16, 2); a.n2(0.03, 0.3, 'highpass', 4500, 4500, i * 0.16 + 0.03); } }],
    ['Crumbs falling', (a) => { for (let i = 0; i < 6; i++) a.n2(0.025, 0.25, 'highpass', R(3000, 6000), 3000, i * 0.06 + R(0, 0.02)); }],
    ['Nom', (a) => { a.t2('triangle', 300, 180, 0.12, 0.3); a.n2(0.08, 0.3, 'bandpass', 1800, 700, 0.1, 2); }],
    ['Three big crunches', (a) => { for (let i = 0; i < 3; i++) { const at = i * 0.17; a.n2(0.1, 0.5, 'bandpass', 3400, 1100, at, 1.4); a.n2(0.025, 0.4, 'highpass', 5200, 5200, at); a.t2('triangle', 240, 150, 0.05, 0.3, at); } }]] },
  { id: 'honeyDo', name: 'Honey-do list', def: 0, opts: [
    ['Pencil scribble', (a) => { for (let i = 0; i < 5; i++) a.n2(0.07, 0.22, 'bandpass', R(2500, 4000), R(1500, 2500), i * 0.085, 3); }],
    ['Checkbox ding', (a) => { a.bell(1320, 0, 0.22, 0.4); a.bell(1760, 0.09, 0.2, 0.5); }],
    ['Paper slap', (a) => { a.n2(0.05, 0.4, 'highpass', 1800, 1800); a.n2(0.2, 0.15, 'bandpass', 900, 400, 0.03, 1); }]] },
  { id: 'bill', name: 'The bill', def: 2, opts: [
    ['Paper flap', (a) => { for (let i = 0; i < 3; i++) a.n2(0.09, 0.25, 'bandpass', 700, 2200, i * 0.13, 1.2); }],
    ['Ka-ching', (a) => { a.n2(0.05, 0.25, 'highpass', 3000, 3000); a.bell(1568, 0.06, 0.2, 0.5); a.bell(2093, 0.14, 0.2, 0.7); }],
    ['Sad trombone', (a) => { a.t2('sawtooth', 311, 300, 0.28, 0.2, 0, { lp: 900 }); a.t2('sawtooth', 277, 196, 0.6, 0.2, 0.3, { lp: 800, vib: 5, vibAmt: 5 }); }]] },
  { id: 'phone', name: 'Work calling', def: 3, opts: [
    ['Buzz on the table', (a) => { for (let i = 0; i < 2; i++) { a.t2('square', 155, 155, 0.42, 0.22, i * 0.62, { trem: 28, lp: 600, hold: true }); a.n2(0.42, 0.06, 'bandpass', 1800, 1800, i * 0.62, 2, { hold: true }); } }],
    ['Old ring', (a) => { for (let i = 0; i < 2; i++) { a.t2('sine', 440, 440, 0.4, 0.14, i * 0.55, { trem: 20, tremType: 'sine', hold: true }); a.t2('sine', 480, 480, 0.4, 0.14, i * 0.55, { trem: 20, tremType: 'sine', hold: true }); } }],
    ['Ringtone', (a) => { [659, 784, 988, 784, 659, 784, 988, 1175].forEach((f, i) => a.t2('triangle', f, f, 0.12, 0.2, i * 0.1)); }],
    ['Ring ring', (a) => { for (let i = 0; i < 2; i++) { const at = i * 0.5; a.t2('triangle', 880, 880, 0.38, 0.2, at, { trem: 22, hold: true }); a.t2('triangle', 1108, 1108, 0.38, 0.17, at, { trem: 22, hold: true }); a.n2(0.02, 0.2, 'highpass', 4000, 4000, at); } }]] },
  { id: 'garbage', name: 'Garbage night', def: 6, opts: [
    ['One fly', (a) => a.fly(1.2, 205, 0, 0.3)],
    ['Two flies', (a) => { a.fly(1.3, 198, 0, 0.26); a.fly(1.0, 236, 0.2, 0.22); }],
    ['Bzz bzz bzz', (a) => { a.fly(0.22, 215, 0, 0.3); a.fly(0.18, 228, 0.32, 0.3); a.fly(0.45, 208, 0.6, 0.3); }],
    ['Squelch', (a) => { a.n2(0.3, 0.3, 'lowpass', 1400, 200, 0, 4); a.t2('sine', 150, 70, 0.3, 0.25, 0.02); }],
    ['Flies (first try)', (a) => { a.t2('sawtooth', 190, 215, 0.8, 0.1, 0, { vib: 34, vibAmt: 18, lp: 1600, hold: true }); a.t2('sawtooth', 238, 205, 0.6, 0.07, 0.15, { vib: 41, vibAmt: 20, lp: 1600 }); }],
    ['Bag and thud', (a) => { for (let i = 0; i < 3; i++) a.n2(0.06, 0.2, 'highpass', 3500, 3500, i * 0.06); a.t2('sine', 110, 50, 0.22, 0.35, 0.2); a.n2(0.12, 0.15, 'lowpass', 300, 150, 0.2); }],
    ['Lid clang and flies', (a) => { a.n2(0.03, 0.4, 'highpass', 2500, 2500); a.bell(540, 0, 0.3, 0.5); a.bell(797, 0, 0.2, 0.4); a.t2('square', 1410, 1380, 0.3, 0.07, 0, { lp: 3000 }); a.fly(0.9, 205, 0.3, 0.34); a.fly(0.7, 240, 0.45, 0.28); }]] },
  { id: 'vacuum', name: 'The vacuum', def: 1, opts: [
    ['Roar', (a) => { a.n2(1.1, 0.28, 'bandpass', 350, 900, 0, 0.8, { attack: 0.25, hold: true }); a.t2('sawtooth', 95, 125, 1.1, 0.12, 0, { attack: 0.25, lp: 700, hold: true }); }],
    ['Whine up', (a) => { a.t2('sawtooth', 180, 880, 0.9, 0.1, 0, { attack: 0.1, lp: 2400, hold: true }); a.n2(0.9, 0.16, 'highpass', 1200, 3000, 0, 1, { attack: 0.2, hold: true }); }],
    ['Slurp', (a) => { a.n2(0.3, 0.3, 'bandpass', 300, 2600, 0, 5, { attack: 0.05 }); a.t2('sine', 420, 900, 0.06, 0.25, 0.31); }]] },
  { id: 'alarm', name: 'Alarm clock', def: 3, opts: [
    ['Bell ring', (a) => { for (let i = 0; i < 16; i++) a.t2('square', i % 2 ? 2350 : 1980, i % 2 ? 2350 : 1980, 0.05, 0.1, i * 0.045, { lp: 5000 }); }],
    ['Beep beep', (a) => { for (let i = 0; i < 4; i++) a.t2('square', 1040, 1040, 0.09, 0.14, i * 0.17, { lp: 3000, hold: true }); }],
    ['Tick tock ring', (a) => { a.n2(0.02, 0.3, 'bandpass', 2600, 2600, 0, 6); a.n2(0.02, 0.3, 'bandpass', 1900, 1900, 0.22, 6); for (let i = 0; i < 9; i++) a.t2('square', i % 2 ? 2350 : 1980, i % 2 ? 2350 : 1980, 0.05, 0.1, 0.45 + i * 0.045, { lp: 5000 }); }],
    ['Wake up beeps', (a) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) a.t2('square', 2050, 2050, 0.06, 0.15, j * 0.6 + i * 0.11, { lp: 5000, hold: true }); }]] },
  { id: 'chirper', name: 'Smoke detector', def: 3, opts: [
    ['One chirp', (a) => a.t2('square', 3150, 3150, 0.09, 0.16, 0, { lp: 6000, hold: true })],
    ['Chirp with echo', (a) => { a.t2('square', 3150, 3150, 0.09, 0.16, 0, { lp: 6000, hold: true }); a.t2('square', 3150, 3150, 0.07, 0.05, 0.22, { lp: 4000 }); a.t2('square', 3150, 3150, 0.07, 0.02, 0.44, { lp: 3000 }); }],
    ['Double chirp', (a) => { a.t2('sine', 2500, 2700, 0.07, 0.2); a.t2('sine', 2500, 2700, 0.07, 0.2, 0.13); }],
    ['Loud chirp', (a) => { a.t2('square', 3150, 3150, 0.13, 0.24, 0, { lp: 7000, hold: true }); a.t2('sine', 3150, 3150, 0.3, 0.1, 0.02); a.t2('square', 3150, 3150, 0.08, 0.07, 0.3, { lp: 4000 }); }]] },
  { id: 'dishes', name: 'The dishes', def: 3, opts: [
    ['Plate clink', (a) => { a.bell(2100, 0, 0.18, 0.3); a.bell(2640, 0.04, 0.12, 0.25); }],
    ['Stack clatter', (a) => { for (let i = 0; i < 6; i++) a.bell(R(1700, 3200), i * R(0.05, 0.08), 0.13, 0.2); a.n2(0.25, 0.08, 'highpass', 4000, 4000, 0, 1); }],
    ['Splash and clink', (a) => { a.n2(0.35, 0.22, 'bandpass', 2400, 600, 0, 0.7); a.bell(2300, 0.2, 0.15, 0.3); }],
    ['Plates rattling', (a) => { [2600, 2150, 2900, 1950, 2400, 2700].forEach((f, i) => { a.bell(f, i * 0.075, 0.2, 0.22); a.n2(0.015, 0.22, 'highpass', 5000, 5000, i * 0.075); }); a.bell(1700, 0.5, 0.2, 0.5); }]] },
  { id: 'engine', name: 'Check engine', def: 3, opts: [
    ['Dash ding', (a) => { for (let i = 0; i < 3; i++) a.bell(830, i * 0.42, 0.22, 0.4); }],
    ['Sputter', (a) => { for (let i = 0; i < 7; i++) { const at = i * 0.09 + R(0, 0.03); a.t2('sawtooth', R(55, 75), 45, 0.07, 0.3, at, { lp: 500 }); a.n2(0.05, 0.12, 'lowpass', 700, 300, at); } }],
    ["Won't start", (a) => { for (let i = 0; i < 3; i++) a.t2('sawtooth', 105, 72, 0.22, 0.22, i * 0.3, { lp: 700, trem: 18, tremType: 'sine' }); a.t2('sawtooth', 70, 40, 0.3, 0.15, 0.95, { lp: 400 }); }],
    ['Cranks then dings', (a) => { for (let i = 0; i < 3; i++) { const at = i * 0.24; a.n2(0.03, 0.3, 'bandpass', 1400, 900, at, 2); a.t2('sawtooth', 120, 78, 0.19, 0.3, at, { lp: 1300, trem: 24, hold: true }); } a.bell(830, 0.78, 0.26, 0.45); a.bell(830, 1.08, 0.2, 0.45); }]] },
  // ---- THE BOSS FIGHT (2026-12-05). Everything the boss fight plays, so all of it can be swapped in the Studio.
  { id: 'bossMusic', name: 'Boss music', def: 0, opts: [tunePreview(0), tunePreview(1), tunePreview(2)] },
  { id: 'bossLaugh', name: 'Boss laughs', def: 0, opts: [
    ['Mwah ha ha', (a) => { a.t2('sawtooth', 150, 120, 0.3, 0.3, 0, { lp: 900, vib: 6, vibAmt: 8 }); for (let i = 0; i < 4; i++) a.t2('sawtooth', 260 - i * 26, 200 - i * 24, 0.13, 0.32, 0.36 + i * 0.17, { lp: 1300 }); }],
    ['Hee hee hee', (a) => { for (let i = 0; i < 5; i++) a.t2('square', 620 - i * 30, 700 - i * 30, 0.08, 0.14, i * 0.11, { lp: 2400 }); }],
    ['Ho ho ho', (a) => { for (let i = 0; i < 3; i++) a.t2('sawtooth', 120 - i * 12, 84 - i * 8, 0.2, 0.36, i * 0.27, { lp: 600 }); }]] },
  { id: 'bossAppear', name: 'Boss arrives', def: 0, opts: [
    ['Rumble and sting', (a) => { a.n2(1.1, 0.5, 'lowpass', 90, 240, 0, 1, { attack: 0.5 }); a.t2('sawtooth', 55, 110, 1.1, 0.3, 0, { lp: 500, attack: 0.6 }); a.t2('square', 220, 220, 0.5, 0.2, 1.1, { lp: 1800 }); a.t2('square', 207.6, 207.6, 0.7, 0.2, 1.1, { lp: 1800 }); }],
    ['Dun dun DUN', (a) => { a.t2('sawtooth', 147, 147, 0.2, 0.3, 0, { lp: 1200 }); a.t2('sawtooth', 147, 147, 0.2, 0.3, 0.28, { lp: 1200 }); a.t2('sawtooth', 110, 104, 0.9, 0.4, 0.56, { lp: 1400 }); a.t2('square', 220, 208, 0.9, 0.12, 0.56, { lp: 1600 }); }],
    ['Paper unrolling', (a) => { a.n2(0.8, 0.4, 'bandpass', 1400, 3800, 0, 1.4, { attack: 0.1 }); a.t2('triangle', 200, 620, 0.8, 0.12); }]] },
  { id: 'bossTick', name: 'Chore ticked off', def: 0, opts: [
    ['Pen tick and ding', (a) => { a.n2(0.07, 0.5, 'bandpass', 2600, 4200, 0, 3); a.n2(0.1, 0.5, 'bandpass', 3400, 1800, 0.07, 3); a.bell(1568, 0.14, 0.25, 0.45); a.t2('sine', 190, 60, 0.16, 0.5); }],
    ['Rubber stamp', (a) => { a.t2('sine', 170, 50, 0.2, 0.8); a.n2(0.08, 0.5, 'lowpass', 1200, 400); a.bell(1175, 0.1, 0.16, 0.3); }],
    ['Two bells', (a) => { a.bell(1319, 0, 0.25, 0.3); a.bell(1760, 0.1, 0.25, 0.5); a.t2('sine', 200, 70, 0.14, 0.4); }]] },
  { id: 'bossOw', name: 'Boss is hit', def: 0, opts: [
    ['Squawk', (a) => a.t2('sawtooth', 420, 180, 0.24, 0.3, 0, { lp: 1700, vib: 22, vibAmt: 40 })],
    ['Oof', (a) => a.t2('sawtooth', 190, 90, 0.2, 0.36, 0, { lp: 800 })],
    ['Paper rip', (a) => { a.n2(0.22, 0.5, 'bandpass', 1500, 4800, 0, 2.2); a.t2('sawtooth', 300, 160, 0.14, 0.14, 0.04, { lp: 1200 }); }]] },
  { id: 'bossThrow', name: 'Boss throws notes', def: 0, opts: [
    ['Paper flutter', (a) => { for (let i = 0; i < 4; i++) a.n2(0.07, 0.3, 'bandpass', 1800 + i * 500, 3600, i * 0.06, 2); a.t2('sine', 420, 760, 0.2, 0.14); }],
    ['Whip', (a) => { a.n2(0.16, 0.5, 'bandpass', 900, 5000, 0, 3); }],
    ['Pew pew pew', (a) => { for (let i = 0; i < 3; i++) a.t2('square', 900, 300, 0.1, 0.14, i * 0.11, { lp: 2600 }); }]] },
  { id: 'bossNote', name: 'Note lands', def: 0, opts: [
    ['Pat', (a) => { a.n2(0.05, 0.35, 'bandpass', 1300, 700, 0, 1.2); a.t2('sine', 160, 90, 0.07, 0.3); }],
    ['Splat', (a) => { a.n2(0.12, 0.4, 'lowpass', 1400, 300, 0, 3); a.t2('sine', 240, 80, 0.1, 0.3); }],
    ['Tick', (a) => a.t2('triangle', 1200, 900, 0.04, 0.25)]] },
  { id: 'bossPen', name: 'Boss underlines', def: 0, opts: [
    ['Scribble', (a) => { for (let i = 0; i < 7; i++) a.n2(0.08, 0.34, 'bandpass', i % 2 ? 2600 : 1700, i % 2 ? 1700 : 2900, i * 0.075, 4); a.t2('sawtooth', 130, 260, 0.55, 0.12, 0, { lp: 700 }); }],
    ['Zip', (a) => { a.t2('sawtooth', 200, 1400, 0.4, 0.2, 0, { lp: 2400 }); a.n2(0.4, 0.2, 'bandpass', 800, 4000, 0, 2); }],
    ['Laser pen', (a) => a.t2('square', 1300, 240, 0.45, 0.16, 0, { lp: 3000, vib: 30, vibAmt: 60 })]] },
  { id: 'bossSlam', name: 'Boss slams down', def: 0, opts: [
    ['Big thud', (a) => { a.t2('sine', 130, 34, 0.42, 1); a.n2(0.3, 0.6, 'lowpass', 700, 120); a.n2(0.1, 0.4, 'bandpass', 2400, 900, 0, 1); }],
    ['Slap of paper', (a) => { a.n2(0.12, 0.9, 'highpass', 1300, 800, 0, 1); a.t2('sine', 170, 55, 0.2, 0.6); }],
    ['Gong', (a) => { a.bell(196, 0, 0.5, 1.2); a.t2('sine', 98, 92, 1.0, 0.5); }]] },
  { id: 'bossDizzy', name: 'Boss is dizzy', def: 0, opts: [
    ['Birdies', (a) => { for (let i = 0; i < 6; i++) a.t2('sine', 1900 + (i % 3) * 320, 2300 + (i % 3) * 320, 0.07, 0.1, i * 0.12); }],
    ['Cuckoo', (a) => { a.t2('sine', 784, 784, 0.16, 0.2, 0, { hold: true }); a.t2('sine', 622, 622, 0.26, 0.2, 0.2); }],
    ['Wobble', (a) => a.t2('triangle', 500, 300, 0.6, 0.18, 0, { vib: 9, vibAmt: 60 })]] },
  { id: 'bossPage', name: 'Page two', def: 0, opts: [
    ['Riffle and sting', (a) => { for (let i = 0; i < 9; i++) a.n2(0.04, 0.3, 'bandpass', 1600 + i * 260, 2400 + i * 260, i * 0.045, 3); a.t2('sawtooth', 147, 139, 0.8, 0.34, 0.45, { lp: 1300 }); a.t2('square', 294, 277, 0.8, 0.12, 0.45, { lp: 1800 }); }],
    ['Dun dun DUN', (a) => { a.t2('sawtooth', 147, 147, 0.18, 0.3, 0, { lp: 1200 }); a.t2('sawtooth', 147, 147, 0.18, 0.3, 0.24, { lp: 1200 }); a.t2('sawtooth', 104, 98, 0.8, 0.4, 0.48, { lp: 1400 }); }],
    ['Thunder', (a) => { a.n2(1.0, 0.7, 'lowpass', 500, 70, 0, 1); a.n2(0.08, 0.6, 'highpass', 3000, 3000, 0, 1); }]] },
  { id: 'dadJump', name: 'Dad jumps (boss fight)', def: 0, opts: [
    ['Hop', (a) => a.t2('sine', 250, 520, 0.14, 0.24)],
    ['Sneaker squeak', (a) => { a.t2('sine', 1500, 2100, 0.06, 0.12); a.t2('sine', 240, 480, 0.12, 0.18, 0.02); }],
    ['Grunt and hop', (a) => { a.t2('sawtooth', 150, 110, 0.09, 0.2, 0, { lp: 600 }); a.t2('sine', 260, 500, 0.12, 0.2, 0.05); }]] },
  { id: 'dadOuch', name: 'Dad is hit (boss fight)', def: 0, opts: [
    ['Ow', (a) => { a.t2('triangle', 420, 190, 0.26, 0.3, 0, { vib: 12, vibAmt: 18 }); a.n2(0.06, 0.3, 'bandpass', 1800, 900); }],
    ['Paper cut', (a) => { a.n2(0.07, 0.5, 'highpass', 4200, 6000, 0, 1); a.t2('triangle', 520, 330, 0.2, 0.26, 0.06); }],
    ['Bonk', (a) => { a.t2('sine', 300, 140, 0.16, 0.6); a.t2('triangle', 600, 300, 0.08, 0.26); }]] },
  { id: 'bossWin', name: 'Boss beaten', def: 0, opts: [
    ['Ta-da fanfare', (a) => { const n = [523, 659, 784, 1047]; n.forEach((f, i) => { a.t2('square', f, f, 0.14, 0.16, i * 0.13, { lp: 2600, hold: true }); a.t2('triangle', f / 2, f / 2, 0.14, 0.2, i * 0.13); }); for (const f of [523, 659, 784, 1047]) a.t2('square', f, f, 0.9, 0.11, 0.56, { lp: 2400 }); a.t2('triangle', 131, 131, 0.9, 0.3, 0.56); a.bell(2093, 0.56, 0.16, 0.9); }],
    ['Old video game win', (a) => { const n = [392, 523, 659, 784, 659, 784, 1047]; n.forEach((f, i) => a.t2('square', f, f, i === 6 ? 0.6 : 0.09, 0.16, i * 0.1, { lp: 3000, hold: true })); a.t2('triangle', 196, 262, 1.2, 0.22); }],
    ['Bells', (a) => { [784, 988, 1175, 1568].forEach((f, i) => a.bell(f, i * 0.12, 0.26, 0.9)); }]] },
  { id: 'bossLose', name: 'Boss beats Dad', def: 0, opts: [
    ['Sad trombone', (a) => { [311, 294, 277, 262].forEach((f, i) => a.t2('sawtooth', f, f * 0.97, i === 3 ? 0.8 : 0.3, 0.2, i * 0.33, { lp: 1000, vib: i === 3 ? 6 : 0, vibAmt: 9 })); }],
    ['Uh oh', (a) => { a.t2('triangle', 392, 392, 0.16, 0.25, 0, { hold: true }); a.t2('triangle', 294, 277, 0.3, 0.25, 0.2); }],
    ['Down the drain', (a) => a.t2('triangle', 700, 80, 0.9, 0.22, 0, { vib: 9, vibAmt: 20 })]] },
];
// ---------------------------------------------------------------------------------------------------------------------
// THE STUDIO's sound shelf. STYLES change any sound; STOCK is a shelf of ready sounds that can stand in for any sound;
// SFX_MORE is every other sound the game makes (each Audio method below), so all of them can be picked in the Studio.
export interface SfxStyle { id: string; name: string; p?: number; t?: number; vol?: number; wave?: Osc; vib?: number; again?: [number, number, number][] }   // again: [seconds later, how loud, pitch]
export const STYLES: SfxStyle[] = [
  { id: 'high', name: 'Higher', p: 1.35 }, { id: 'low', name: 'Lower', p: 0.74 }, { id: 'tiny', name: 'Tiny and quick', p: 1.8, t: 0.7 }, { id: 'giant', name: 'Big and slow', p: 0.55, t: 1.5 },
  { id: 'quick', name: 'Quick', t: 0.6 }, { id: 'long', name: 'Drawn out', t: 1.7 }, { id: 'soft', name: 'Soft and round', wave: 'sine', vol: 1.15 }, { id: 'hollow', name: 'Hollow', wave: 'triangle', vol: 1.1 },
  { id: 'buzzy', name: 'Buzzy', wave: 'sawtooth', vol: 0.7 }, { id: 'chip', name: 'Old video game', wave: 'square', vol: 0.6 }, { id: 'wobble', name: 'Wobbly', vib: 7 }, { id: 'shiver', name: 'Shivery', vib: 26 },
  { id: 'echo', name: 'Echo', again: [[0.18, 0.45, 1], [0.36, 0.2, 1]] }, { id: 'double', name: 'Twice', again: [[0.14, 0.9, 1]] }, { id: 'thick', name: 'Thick (two at once)', again: [[0, 0.6, 1.5]] }, { id: 'deep', name: 'With a deep one under', again: [[0, 0.7, 0.5]] },
  { id: 'up', name: 'Then one higher', again: [[0.13, 0.9, 1.26]] }, { id: 'down', name: 'Then one lower', again: [[0.13, 0.9, 0.79]] },
];
const STYLE_BY: Record<string, SfxStyle> = Object.fromEntries(STYLES.map((s) => [s.id, s]));
export const STOCK: Opt[] = [
  ['Boing', (a) => a.t2('sine', 200, 620, 0.16, 0.3)],
  ['Rubber boing', (a) => a.t2('triangle', 150, 420, 0.3, 0.28, 0, { vib: 22, vibAmt: 40 })],
  ['Cartoon spring', (a) => a.t2('sine', 180, 1300, 0.4, 0.28, 0, { vib: 34, vibAmt: 60 })],
  ['Pop', (a) => { a.t2('sine', 700, 180, 0.05, 0.4); a.n2(0.03, 0.2, 'highpass', 2500, 2500); }],
  ['Cork pop', (a) => { a.t2('sine', 420, 900, 0.06, 0.4); a.n2(0.05, 0.25, 'bandpass', 1200, 600, 0, 2); }],
  ['Bubble', (a) => a.t2('sine', 300, 900, 0.09, 0.3)],
  ['Blip', (a) => a.t2('square', 880, 880, 0.06, 0.14, 0, { lp: 3000 })],
  ['Two blips up', (a) => { a.t2('square', 660, 660, 0.06, 0.14, 0, { lp: 3000 }); a.t2('square', 990, 990, 0.08, 0.14, 0.07, { lp: 3000 }); }],
  ['Ding', (a) => a.bell(1568, 0, 0.22, 0.6)],
  ['Ding dong', (a) => { a.bell(1319, 0, 0.2, 0.5); a.bell(1047, 0.22, 0.2, 0.7); }],
  ['Little chime', (a) => { [1319, 1568, 2093].forEach((f, i) => a.bell(f, i * 0.07, 0.15, 0.4)); }],
  ['Triangle ting', (a) => a.bell(3520, 0, 0.14, 0.9)],
  ['Glass clink', (a) => { a.bell(2400, 0, 0.16, 0.2); a.bell(3100, 0.03, 0.1, 0.15); }],
  ['Coin', (a) => { a.t2('square', 988, 988, 0.06, 0.12, 0, { lp: 5000 }); a.t2('square', 1319, 1319, 0.22, 0.12, 0.06, { lp: 5000 }); }],
  ['Cash register', (a) => { a.n2(0.05, 0.25, 'highpass', 3000, 3000); a.bell(1568, 0.06, 0.2, 0.5); a.bell(2093, 0.14, 0.2, 0.7); }],
  ['Thud', (a) => { a.t2('sine', 150, 45, 0.18, 0.5); a.n2(0.08, 0.2, 'lowpass', 400, 150); }],
  ['Bonk', (a) => a.t2('triangle', 420, 180, 0.09, 0.4)],
  ['Wood knock', (a) => { a.t2('sine', 520, 300, 0.04, 0.4); a.n2(0.02, 0.2, 'bandpass', 1800, 1800, 0, 4); }],
  ['Drum hit', (a) => { a.t2('sine', 220, 60, 0.2, 0.5); a.n2(0.12, 0.25, 'bandpass', 2200, 900, 0, 0.8); }],
  ['Clap', (a) => { for (let i = 0; i < 3; i++) a.n2(0.02, 0.3, 'bandpass', 1500, 1500, i * 0.012, 1.2); a.n2(0.12, 0.25, 'bandpass', 1400, 900, 0.03, 1); }],
  ['Slap', (a) => { a.n2(0.05, 0.45, 'highpass', 1800, 1800); a.n2(0.14, 0.15, 'bandpass', 900, 400, 0.02, 1); }],
  ['Whoosh', (a) => a.n2(0.45, 0.3, 'bandpass', 400, 2600, 0, 0.9, { attack: 0.15 })],
  ['Swish', (a) => a.n2(0.18, 0.35, 'bandpass', 1200, 5000, 0, 1.4, { attack: 0.03 })],
  ['Whip crack', (a) => { a.n2(0.16, 0.25, 'bandpass', 600, 4000, 0, 2, { attack: 0.1 }); a.n2(0.03, 0.5, 'highpass', 3000, 3000, 0.16); }],
  ['Slide whistle up', (a) => a.t2('sine', 400, 1500, 0.4, 0.25, 0, { vib: 6, vibAmt: 10 })],
  ['Slide whistle down', (a) => a.t2('sine', 1500, 300, 0.5, 0.25, 0, { vib: 6, vibAmt: 10 })],
  ['Whistle', (a) => { a.t2('sine', 1700, 2100, 0.12, 0.2); a.t2('sine', 2100, 1500, 0.2, 0.2, 0.13); }],
  ['Squeak', (a) => a.t2('sine', 1400, 2300, 0.08, 0.22)],
  ['Squeaky toy', (a) => { a.t2('triangle', 900, 1500, 0.1, 0.25); a.t2('triangle', 1500, 800, 0.14, 0.2, 0.12); }],
  ['Honk', (a) => a.t2('sawtooth', 300, 290, 0.22, 0.22, 0, { lp: 1400, hold: true })],
  ['Bike horn', (a) => { a.t2('sawtooth', 420, 400, 0.12, 0.2, 0, { lp: 1800, hold: true }); a.t2('sawtooth', 330, 310, 0.22, 0.2, 0.15, { lp: 1600, hold: true }); }],
  ['Kazoo', (a) => a.t2('sawtooth', 350, 420, 0.3, 0.2, 0, { lp: 2200, trem: 40, hold: true })],
  ['Raspberry', (a) => a.t2('sawtooth', 110, 70, 0.35, 0.25, 0, { lp: 900, trem: 32 })],
  ['Zap', (a) => a.t2('sawtooth', 1800, 200, 0.16, 0.2, 0, { lp: 5000 })],
  ['Laser pew', (a) => a.t2('square', 1600, 300, 0.2, 0.14, 0, { lp: 6000 })],
  ['Power up', (a) => { [523, 659, 784, 1047, 1319].forEach((f, i) => a.t2('triangle', f, f, 0.09, 0.2, i * 0.06)); }],
  ['Power down', (a) => { [1047, 784, 659, 523, 392].forEach((f, i) => a.t2('triangle', f, f, 0.1, 0.2, i * 0.07)); }],
  ['Ta-da', (a) => { a.t2('triangle', 523, 523, 0.12, 0.22); [659, 784, 1047].forEach((f) => a.t2('triangle', f, f, 0.5, 0.16, 0.14)); }],
  ['Uh oh', (a) => { a.t2('triangle', 392, 392, 0.16, 0.25, 0, { hold: true }); a.t2('triangle', 294, 277, 0.3, 0.25, 0.2); }],
  ['Sad trombone', (a) => { a.t2('sawtooth', 311, 300, 0.28, 0.2, 0, { lp: 900 }); a.t2('sawtooth', 277, 196, 0.6, 0.2, 0.3, { lp: 800, vib: 5, vibAmt: 5 }); }],
  ['Wah wah', (a) => { a.t2('sawtooth', 330, 300, 0.25, 0.2, 0, { lp: 1000, vib: 6, vibAmt: 8 }); a.t2('sawtooth', 262, 220, 0.4, 0.2, 0.28, { lp: 800, vib: 6, vibAmt: 8 }); }],
  ['Record scratch', (a) => { a.n2(0.22, 0.3, 'bandpass', 3000, 400, 0, 4); a.t2('sawtooth', 600, 90, 0.22, 0.1, 0, { lp: 1500 }); }],
  ['Crunch', (a) => a.bite(0, 0.2, 14, 0.5)],
  ['Crackle', (a) => a.chip(0, 0.3, 3000, 0.8)],
  ['Paper rustle', (a) => { for (let i = 0; i < 4; i++) a.n2(R(0.04, 0.08), 0.2, 'highpass', R(3000, 6000), 4000, i * 0.07); }],
  ['Zip', (a) => { for (let i = 0; i < 10; i++) a.n2(0.02, 0.18, 'bandpass', 2500 + i * 350, 3000, i * 0.022, 3); }],
  ['Splat', (a) => { a.n2(0.25, 0.3, 'lowpass', 1400, 200, 0, 4); a.t2('sine', 160, 70, 0.25, 0.25, 0.02); }],
  ['Drip', (a) => a.t2('sine', 1200, 500, 0.07, 0.3)],
  ['Fizz', (a) => a.n2(0.6, 0.25, 'highpass', 5000, 7500, 0, 0.8, { attack: 0.05 })],
  ['Puff', (a) => a.n2(0.14, 0.3, 'lowpass', 900, 250)],
  ['Tick', (a) => a.n2(0.015, 0.35, 'bandpass', 2600, 2600, 0, 6)],
  ['Tick tock', (a) => { a.n2(0.02, 0.35, 'bandpass', 2600, 2600, 0, 6); a.n2(0.02, 0.35, 'bandpass', 1900, 1900, 0.25, 6); }],
  ['Beep', (a) => a.t2('square', 1040, 1040, 0.12, 0.14, 0, { lp: 3000, hold: true })],
  ['Buzzer', (a) => a.t2('sawtooth', 140, 140, 0.4, 0.2, 0, { lp: 900, hold: true })],
  ['Heartbeat', (a) => { a.t2('sine', 90, 45, 0.14, 0.55); a.t2('sine', 80, 40, 0.16, 0.4, 0.2); }],
  ['Low rumble', (a) => { a.n2(0.7, 0.35, 'lowpass', 160, 90, 0, 1, { attack: 0.2 }); a.t2('sine', 55, 45, 0.7, 0.3, 0, { attack: 0.2 }); }],
  ['Bark', (a) => { a.t2('sawtooth', 320, 170, 0.1, 0.25, 0, { lp: 1800 }); a.n2(0.08, 0.2, 'bandpass', 1400, 500, 0, 1.2); }],
  ['Meow', (a) => a.t2('sawtooth', 620, 900, 0.18, 0.14, 0, { lp: 2600, attack: 0.05 })],
  ['Quack', (a) => a.t2('sawtooth', 520, 380, 0.12, 0.22, 0, { lp: 1900, trem: 55 })],
  ['Snore', (a) => { a.n2(0.6, 0.2, 'bandpass', 240, 170, 0, 2.5, { attack: 0.2 }); a.t2('sawtooth', 75, 60, 0.6, 0.15, 0, { lp: 300, trem: 24, attack: 0.2 }); }],
  ['Gulp', (a) => { a.t2('sine', 260, 140, 0.09, 0.35); a.t2('sine', 140, 300, 0.08, 0.3, 0.1); }],
  ['Hiccup', (a) => a.t2('sine', 380, 950, 0.07, 0.3)],
  ['Silence', () => { /* nothing */ }],
];
const STOCK_BY: Record<string, Opt> = Object.fromEntries(STOCK.map((o) => [o[0], o]));
/** every other sound the game makes: [the Audio method, its plain name]. Listed by where you hear it. */
const MORE: Record<string, [string, string][]> = {
  'Dad and the family': [['scream', 'Falling scream'], ['fall', 'The long way down'], ['yelp', 'Startled yelp'], ['oof', 'Oof'], ['burp', 'Burp'], ['sneeze', 'Big sneeze'], ['pant', 'Out of breath'], ['yawn', 'Yawn'], ['snoreZ', 'Asleep on a seat'], ['snort', 'Waking snort'], ['hup', 'Hup'], ['woof', 'George barks']],
  "Dad's moves and things": [['upper', 'Uppercut'], ['horse', 'Flying kick'], ['swish', 'Kick swish'], ['thwack', 'Kick lands'], ['punch', 'Flying punch'], ['fizz', 'Pop can fizz'], ['pfft', 'Empty can'], ['hatSpin', 'Hat spin'], ['hatBack', 'Hat back on'], ['hike', 'Jeans hauled up']],
  'Seats and platforms': [['spring', 'Spring'], ['crumble', 'Seat crumbles'], ['flump', 'Slipper flump'], ['thwung', 'Rubber band'], ['twang', 'Fork twang'], ['clunk', 'Footrest clunk'], ['bubble', 'Bubble wrap'], ['kernel', 'Popcorn kernel'], ['zip', 'Zipper tooth'], ['ring', 'Quarter rings'], ['fling', 'Spoon fling'], ['pluck', 'Comb tooth'], ['clink', 'Clink'], ['squelch', 'Squelch'], ['note', 'Fresh seat note']],
  'Pickups and finds': [['silver', 'Dime or quarter'], ['jingle', 'Keys'], ['magic', 'Sparkle'], ['pop', 'Pop'], ['channel', 'Old remote'], ['homeHum', 'Lost thing goes home'], ['rollLost', 'Roll lost'], ['ready', 'Move ready'], ['boost', 'Boost'], ['snore', 'Pug rocket'], ['charge', 'Charge up'], ['laser', 'Laser']],
  'The couch and the hand': [['dive', 'Diving in'], ['rip', 'Fabric rips'], ['whoosh', 'Whoosh'], ['breath', 'Warm breath from below'], ['lamp', 'Lamp finds you'], ['lampAim', 'Lamp narrows'], ['eyeOpen', 'Eye opens'], ['eyeCaught', 'Eye catches you'], ['eyeHidden', 'Stayed hidden'], ['groan', 'Brick knocks'], ['clack', 'Clack']],
  'Buttons and screens': [['click', 'Button tap'], ['blip', 'Blip'], ['buy', 'Buying'], ['milestone', 'Milestone'], ['gameOver', 'Game over']],
};
export const SFX_MORE: SfxGroup[] = [];
for (const [cat, list] of Object.entries(MORE)) for (const [id, name] of list) {
  const orig = (Audio.prototype as any)[id] as (...a: any[]) => void; if (typeof orig !== 'function') continue;
  SFX_MORE.push({ id, name, def: 0, cat, opts: [['As it is now', (a) => orig.apply(a, a.argv)]] });
  (Audio.prototype as any)[id] = function (this: Audio, ...args: any[]) { if (!this.ctx) return; this.argv = args; this.styled(id, 1, () => orig.apply(this, args)); };
}
for (const g of SFX) g.cat = ['bounce', 'stomp', 'caught', 'penny', 'crunch', 'wind', 'kick', 'kickHit'].includes(g.id) ? 'The basics' : /^(boss|chz|dadJump|dadOuch)/.test(g.id) ? 'Boss fight' : /^storm/.test(g.id) ? 'Storm' : 'Hassles';
export const SFX_ALL: SfxGroup[] = [...SFX, ...SFX_MORE];
const SFX_BY: Record<string, SfxGroup> = Object.fromEntries(SFX_ALL.map((g) => [g.id, g]));
