// GLASS SUCKERS: jungle test (2026-12-22). Own page (suckers.html), nothing shared with the other games.
// The guy lives inside the phone, stuck to the glass by his lips. Tap the glass = lip-hop. Tap a thing in the jungle =
// leap INTO the screen to it (he gets smaller the deeper he goes), hang a moment, spring back to the glass.
// Everything is a flat picture placed at a depth; the camera slides with him so the set pieces shift like a diorama.
// Units: the screen is 100 tall, (0,0) is the middle, +y is down. z is depth behind the glass.

const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c') as HTMLCanvasElement;
const g = cv.getContext('2d', { alpha: false, desynchronized: true }) as CanvasRenderingContext2D;
const F = 11;                                  // camera distance: scale at depth z = F / (F + z)
const sc = (z: number) => F / (F + z);
const HW0 = 23;                                // design half-width (a phone); wider screens just see more jungle
let W = 0, H = 0, U = 1, HW = 28, DPR = 1;     // HW = half the screen width in units
function fit() {
  DPR = Math.min(window.devicePixelRatio || 1, Q.has('shot') ? 1 : 2);
  const h = window.innerHeight, w = Math.min(window.innerWidth, Math.round(h * 0.6));
  cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
  W = cv.width; H = cv.height; U = H / 100; HW = W / U / 2;
}
fit(); addEventListener('resize', fit);

// ---------- pictures ----------
// Two looks of the same jungle: b = full vivid 3D, a = pop-up paper diorama (?look=a). The guy is the same in both.
// Every character is a FAMILY of frames cut on one shared crop (tools/suckers/build_art.py), so frames swap without jumping.
const LOOK = Q.get('look') === 'a' ? 'a' : 'b';
interface Fam { w: number; h: number; k: number; ax?: number; ay?: number; frames: Record<string, number | number[]> }
type Name = string;
const IMG: Record<string, HTMLImageElement> = {};
const FAM: Record<string, Fam> = {};           // frame name -> its family (world things)
const HFAM: Record<string, Fam> = {};          // frame name -> its family (the guy)
const HPIV: Record<string, number[]> = {};
const HNAME: Record<string, string> = {};      // the guy: frame -> family name     // the guy: where the head pivots on the neck, per frame
const one = (key: string, src: string) => new Promise<void>((ok) => { const i = new Image(); i.onload = () => ok(); i.onerror = () => ok(); i.src = src; IMG[key] = i; });
async function load() {
  const [wm, hm] = await Promise.all([fetch(`suckers/${LOOK}/manifest.json`).then((r) => r.json()), fetch('suckers/hero/manifest.json').then((r) => r.json())]) as Record<string, Fam>[];
  const jobs: Promise<void>[] = [one('bg', `suckers/${LOOK}/bg.webp`)];
  for (const f of Object.values(wm)) for (const n of Object.keys(f.frames)) { FAM[n] = f; jobs.push(one(n, `suckers/${LOOK}/${n}.webp`)); }
  for (const [fn, f] of Object.entries(hm)) for (const n of Object.keys(f.frames)) { HFAM[n] = f; HNAME[n] = fn; HPIV[n] = f.frames[n] as number[]; jobs.push(one('H:' + n + '_b', `suckers/hero/${n}_b.webp`), one('H:' + n + '_h', `suckers/hero/${n}_h.webp`)); }
  await Promise.all(jobs);
}
// far things get a little green-gold haze baked in once, so depth reads
const hazed = new Map<string, HTMLCanvasElement>();
function haze(n: Name, z: number, flip = false): CanvasImageSource {
  const amt = Math.min(0.42, z * 0.02); if (amt < 0.03 && !flip) return IMG[n];
  const k = n + '|' + amt.toFixed(2) + flip; let c = hazed.get(k);
  if (!c) {
    const im = IMG[n]; c = document.createElement('canvas'); c.width = im.naturalWidth || 1; c.height = im.naturalHeight || 1; const x = c.getContext('2d')!;
    if (flip) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(im, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = LOOK === 'a' ? `rgba(206,232,214,${amt * 1.15})` : `rgba(196,232,170,${amt})`; x.fillRect(0, 0, c.width, c.height); hazed.set(k, c);
  }
  return c;
}

// ---------- sound (all made in code) ----------
let AC: AudioContext | null = null, master: GainNode | null = null;
function audio() {
  if (AC) { if (AC.state === 'suspended') void AC.resume(); return; }
  try { AC = new (window.AudioContext || (window as any).webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination); ambience(); } catch { AC = null; }
}
function tone(f0: number, f1: number, d: number, v = 0.3, type: OscillatorType = 'sine', at = 0) {
  if (!AC || !master) return; const t = AC.currentTime + at, o = AC.createOscillator(), a = AC.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a); a.connect(master); o.start(t); o.stop(t + d + 0.05);
}
let nbuf: AudioBuffer | null = null;
function noise(d: number, v: number, f0: number, f1: number, q = 1, at = 0, type: BiquadFilterType = 'bandpass') {
  if (!AC || !master) return; if (!nbuf) { nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const ch = nbuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + at, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = nbuf; s.loop = true; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v, t + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl); fl.connect(a); a.connect(master); s.start(t); s.stop(t + d + 0.05);
}
const SFX = {
  smooch() { noise(0.09, 0.5, 900, 2600, 3); tone(260, 90, 0.16, 0.45); tone(900, 1700, 0.07, 0.18, 'sine', 0.05); },
  pop() { tone(180, 720, 0.07, 0.4); noise(0.05, 0.25, 2400, 700, 2); },
  whoosh(d = 0.4) { noise(d, 0.22, 400, 2400, 1.2); },
  squeak() { tone(1500 + Math.random() * 300, 2100, 0.09, 0.05, 'triangle'); },
  ding(n = 0) { tone(880 * (1 + n * 0.12), 880 * (1 + n * 0.12), 0.18, 0.22, 'triangle'); tone(1320 * (1 + n * 0.12), 1320, 0.3, 0.18, 'triangle', 0.07); },
  grab() { tone(300, 180, 0.08, 0.3, 'square'); noise(0.08, 0.2, 500, 300, 2); },
  miss() { tone(500, 160, 0.35, 0.2, 'sawtooth'); },
  thunk() { tone(140, 50, 0.22, 0.6); noise(0.08, 0.35, 900, 200, 1); },
  crack() { noise(0.25, 0.55, 5000, 900, 0.8, 0, 'highpass'); tone(90, 40, 0.4, 0.7); for (let i = 0; i < 5; i++) noise(0.03, 0.3, 3000 + Math.random() * 3000, 2000, 6, 0.05 + i * 0.045); },
  drum(i: number) { tone(95, 55, 0.16, 0.6, 'sine', i * 0.13); noise(0.05, 0.2, 300, 150, 1, i * 0.13); },
  roar() { tone(140, 70, 0.9, 0.35, 'sawtooth'); tone(97, 52, 0.9, 0.3, 'square'); noise(0.9, 0.3, 500, 250, 0.7); },
  kiss() { noise(0.5, 0.5, 700, 1800, 4); tone(200, 60, 0.5, 0.5); },
  ouch() { tone(420, 140, 0.4, 0.3, 'sawtooth'); },
  yell() { const n = [392, 523, 392, 523, 392, 587, 523]; n.forEach((f, i) => { tone(f, f * 1.02, 0.13, 0.13, 'sawtooth', 0.05 + i * 0.1); tone(f * 2, f * 2, 0.13, 0.05, 'triangle', 0.05 + i * 0.1); }); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.28, 0.25, 'triangle', i * 0.11)); },
  open() { tone(70, 110, 1.2, 0.4, 'sawtooth'); noise(1.2, 0.2, 200, 400, 0.6); },
};
function ambience() {      // soft jungle: birds and a cicada bed
  if (!AC) return; noiseBed();
  const bird = () => { if (!AC) return; if (AC.state === 'running' && !document.hidden) { const f = 1800 + Math.random() * 2200, n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) tone(f * (1 + Math.random() * 0.1), f * (0.8 + Math.random() * 0.5), 0.09, 0.035, 'sine', i * 0.13); } setTimeout(bird, 900 + Math.random() * 2600); };
  bird();
}
function noiseBed() {
  if (!AC || !master) return; const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), a = AC.createGain(), lfo = AC.createOscillator(), la = AC.createGain(); s.buffer = b; s.loop = true;
  fl.type = 'bandpass'; fl.frequency.value = 5200; fl.Q.value = 6; a.gain.value = 0.02; lfo.frequency.value = 9; la.gain.value = 0.012; lfo.connect(la); la.connect(a.gain);
  s.connect(fl); fl.connect(a); a.connect(master); s.start(); lfo.start();
}

// ---------- the world ----------
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const cam = { x: 0, y: 0 };
const P = (x: number, y: number, z: number) => { const s = sc(z); return { x: cam.x + (x - cam.x) * s, y: cam.y + (y - cam.y) * s, s }; };
const unP = (sx: number, sy: number, z: number) => { const s = sc(z); return { x: cam.x + (sx - cam.x) / s, y: cam.y + (sy - cam.y) / s }; };

interface Piece { n: Name; x: number; y: number; z: number; h: number; ax: number; ay: number; flip?: boolean; sway?: number }
// Set pieces are placed by where they sit ON SCREEN (camera at rest) and how tall they look there; pc() turns that into the world.
const pc = (n: Name, sx: number, sy: number, z: number, sh: number, ax: number, ay: number, flip = false, sway = LOOK === 'a' ? 0.3 : 0): Piece => ({ n, x: sx / sc(z), y: sy / sc(z), z, h: sh / sc(z), ax, ay, flip, sway });
const PIECES: Piece[] = [
  pc('temple', 8, 16, 24, 24, 0.5, 1),
  pc('jungle', -25, 22, 20, 46, 0.5, 1),
  pc('trunk', -29, 44, 9, 118, 0.5, 1),
  pc('branch2', HW0 + 2, -7, 10, 18, 0, 0.3, true),
  pc('trunk', 31, 40, 13, 104, 0.5, 1, true),
  pc('branch2', -HW0 - 2, -25, 6, 21, 0, 0.3),
  pc('bush', -15, 41, 4, 14, 0.5, 1),
    pc('canopy', 0, -53, 1.6, 15, 0.5, 0, false, 0.6),
  pc('fgleaves', -18, 58, 1.1, 22, 0.5, 1, false, 0.5),
  pc('fgleaves', 19, 59, 0.9, 20, 0.5, 1, true, 0.5),
];

// things he can leap to. A bunch is worth bananas; a vine gives a ride too.
interface Target { kind: 'bunch' | 'vine' | 'monkey' | 'idol' | 'hold'; x: number; y: number; z: number; r: number; worth: number; on: boolean; back: number; px?: number; py?: number; len?: number; amp?: number; w?: number; ph?: number; ang?: number; kick?: number; hide?: number; hasBunch?: boolean; hw?: number }
const bunch = (sx: number, sy: number, z: number, worth: number): Target => ({ kind: 'bunch', x: sx / sc(z), y: sy / sc(z), z, r: 5.2 / sc(z), worth, on: true, back: 0 });
const swing = (kind: 'vine' | 'monkey', sx: number, sy: number, slen: number, z: number, amp: number, w: number, ph: number, worth: number): Target => ({ kind, x: 0, y: 0, z, r: (kind === 'monkey' ? 6.5 : 5.2) / sc(z), worth, on: true, back: 0, px: sx / sc(z), py: sy / sc(z), len: slen / sc(z), amp, w, ph, hide: 0, hasBunch: true });
// a branch he can hang from anywhere along it (screen x0..x1 at rest)
const hold = (sx0: number, sx1: number, sy: number, z: number): Target => ({ kind: 'hold', x: (sx0 + sx1) / 2 / sc(z), y: sy / sc(z), z, r: 5 / sc(z), worth: 0, on: true, back: 0, hw: (sx1 - sx0) / 2 / sc(z) });
const IDOL = { sx: 8, sy: 8, z: 24 };
const TARGETS: Target[] = [
  bunch(-13, -14, 6, 3), bunch(10, 2, 10, 3), bunch(-15, 28, 4, 2), bunch(-9, 2, 15, 3), bunch(3, 15, 18, 3),
  hold(-22, 5, -22.5, 6), hold(0, 21, -5.5, 10),
  swing('vine', -6, -62, 58, 2.6, 0.3, 1.5, 0, 2),
  swing('vine', 11, -64, 52, 8.5, 0.28, 1.15, 2, 3),
  swing('monkey', -2, -72, 47, 13, 0.34, 0.9, 1, 5),
  { kind: 'idol', x: IDOL.sx / sc(IDOL.z), y: IDOL.sy / sc(IDOL.z), z: IDOL.z, r: 6 / sc(IDOL.z), worth: 0, on: false, back: 0 },
];
const IDOLT = TARGETS[TARGETS.length - 1];
const NEED = +(Q.get('need') || 20);
function vineTip(t: Target) { const a = t.ang || 0; return { x: t.px! + Math.sin(a) * t.len!, y: t.py! + Math.cos(a) * t.len! - (t.hide || 0) }; }

type Mode = 'stuck' | 'air' | 'hang' | 'back' | 'hit' | 'fall' | 'win';
const G = 80;                                  // 'gravity' pulls him back toward the glass, not down
const hero = { x: 0, y: 12, z: 0, mode: 'stuck' as Mode, t: 0, T: 1, fx: 0, fy: 0, fz: 0, tx: 0, ty: 0, tz: 0, tgt: null as Target | null, sx: 0, sy: 0, apex: 0, rise: 0, gx: 0, skx: 0, sky: 0, dirx: 0, grip: 0, squash: 0, stuckT: 0, slide: 0, rot: 0, safe: 0, missed: false };
const game = { state: 'title' as 'title' | 'play' | 'won' | 'lost', bananas: 0, lives: 3, time: 0, open: false, shake: 0, hint: 0, hops: 0, grabs: 0, picks: 0, taps: 0, cardT: 0, flash: 0 };
const prints: { x: number; y: number; t: number; r: number }[] = [];
const cracks: { x: number; y: number; t: number; life: number; lines: number[][] }[] = [];
const parts: { x: number; y: number; vx: number; vy: number; t: number; life: number; kind: number; r: number; txt?: string }[] = [];
const fly: { x: number; y: number; t: number }[] = [];        // bananas flying to the counter
const motes = Array.from({ length: 26 }, () => ({ x: rnd(-60, 60), y: rnd(-80, 80), z: rnd(1, 16), p: rnd(0, 6), v: rnd(0.3, 1) }));
const nut = { on: false, t: 0, T: 1.25, fx: 0, fy: 0, tx: 0, ty: 0, wind: 0, next: 9, bx: 0, by: 0, bt: 9 };
const ape = { mode: 'off' as 'off' | 'beat' | 'run' | 'slam' | 'kiss', t: 0, x: 14, tx: 0, next: 24, n: 0 };
const bird = { on: false, x: 0, y: 0, d: 1, next: 6 };
const NUTSPOT = { x: 15 / sc(10), y: -8.5 / sc(10), z: 10 };

// ---------- acting: springs, blinks, glances, reactions ----------
const act = { blink: 0, blinkIn: 2, glance: 0, glanceIn: 3, glanceF: 'stuck2', splat: 0, relief: 0, horror: 0, got: false,
  ha: 0, hv: 0, hs: 0, hsv: 0,        // his head: wobble angle and squash, on springs (he is a bobblehead)
  ba: 0, bv: 0, px: 0, pvx: 0,        // his body and legs swing under the lips like a pendulum
  m2: 'monkey2_idle', m2t: 0, tou: 'toucan', tout: 0 };
const coin = () => (Math.random() < 0.5 ? -1 : 1);
function kick(head: number, body = 0, squash = 0) { act.hv += head * coin(); act.bv += body * coin(); act.hsv -= squash; }
function toucan(f: string, t: number) { act.tou = f; act.tout = t; }
function actUpdate(dt: number) {
  act.hv += (-170 * act.ha - 5.5 * act.hv) * dt; act.ha = clamp(act.ha + act.hv * dt, -0.22, 0.22);
  act.hsv += (-520 * act.hs - 9 * act.hsv) * dt; act.hs = clamp(act.hs + act.hsv * dt, -0.3, 0.3);
  act.bv += (-42 * act.ba - 2.1 * act.bv) * dt; act.ba = clamp(act.ba + act.bv * dt, -0.7, 0.7);
  const p = P(hero.x, hero.y, hero.z), vx = (p.x - act.px) / Math.max(dt, 0.004), dv = clamp(vx - act.pvx, -80, 80); act.pvx = vx; act.px = p.x; act.hv -= dv * 0.012; act.bv -= dv * 0.006;
  act.blinkIn -= dt; if (act.blinkIn < 0) { act.blink = 0.13; act.blinkIn = rnd(1.4, 4); } act.blink -= dt;
  act.glanceIn -= dt; if (act.glanceIn < 0) { act.glance = rnd(0.5, 1.1); act.glanceIn = rnd(2.2, 4.6); act.glanceF = act.glanceF === 'stuck2' ? 'stuck3' : 'stuck2'; } act.glance -= dt;
  act.splat -= dt; act.relief -= dt; if (hero.mode === 'stuck') act.horror -= dt; act.m2t -= dt; act.tout -= dt;
}
const alt = (fps: number) => (Math.floor(now * fps) & 1) === 0;
function heroFrame(): string {
  const h = hero, k = Math.min(1, h.t / h.T);
  switch (h.mode) {
    case 'stuck':
      if (act.splat > 0) return 'splat';
      if (ape.mode === 'beat' || ape.mode === 'run') return alt(7) ? 'scared1' : 'scared2';
      if (act.horror > 0) return 'horror';
      if (nut.on && nut.t / nut.T > 0.4 && Math.hypot(h.x - nut.tx, h.y - nut.ty) < 16) return 'wince';
      if (h.slide > 0.12) return alt(5) ? 'strain1' : 'strain2';
      if (act.relief > 0) return 'relief';
      if (act.blink > 0) return 'blink';
      if (act.glance > 0 || nut.wind > 0) return nut.wind > 0 ? 'stuck2' : act.glanceF;
      return 'stuck';
    case 'air': { if (h.rise < 4 && h.fz <= 0) return 'hop'; const u = h.t / h.T; return h.rise > 0 && u < 0.5 ? 'leap' : 'back'; }
    case 'hang': return act.ba > 0.14 ? 'hang3' : act.ba < -0.14 ? 'hang2' : 'hang';
    case 'back': return 'back';
    case 'win': return alt(2.5) ? 'win' : 'win2';
    default: return alt(6) ? 'hit' : 'hit2';
  }
}

// ---------- words (one at a time, short, deadpan) ----------
const say = { txt: '', t: 0, cool: 0 };
const used = new Set<string>();
function line(pool: string[], force = false) {
  if (!force && (say.cool > 0 || say.t > 0)) return; const left = pool.filter((l) => !used.has(l)); const l = (left.length ? left : pool)[Math.random() * (left.length || pool.length) | 0];
  used.add(l); say.txt = l; say.t = 2.6 + l.length * 0.035; say.cool = 7;
}
const L = {
  start: ['Window seat. Technically.'],
  grab: ['Still got it.', 'Potassium.', 'For the kids. Probably.'],
  miss: ['Depth perception. Never had it.', 'It looked closer.'],
  nutMiss: ['Missed me.', 'Rude.'],
  nutHit: ["That's a coconut."],
  apeWarn: ['He seems upset.', 'Oh good. Him.'],
  apeMiss: ['Sir. Personal space.', 'He does that.'],
  apeKiss: ["We don't talk about that.", 'I have a wife.'],
  slide: ['Lips are drying out.', 'Losing suction.'],
  idle: ['My wife thinks I am at Costco.', 'I can taste the glass.', 'This was not in the brochure.', 'I had a desk job.'],
  open: ['Oh good. A temple.'],
  monkey: ['He will get over it.'],
  win: ['I would like to go home now.'],
  lose: ['Tell my lips I loved them.'],
};

// ---------- moves ----------
function setMode(m: Mode, T = 1) { hero.mode = m; hero.t = 0; hero.T = T; }
function land(x: number, y: number) {
  hero.x = clamp(x, -HW + 7, HW - 7); hero.y = clamp(y, -40, 40); hero.z = 0; setMode('stuck'); hero.squash = 1; act.splat = 0.15; kick(3, 0, 5); act.bv += hero.dirx * 6 + (hero.dirx ? 0 : coin() * 2); { const far = Math.hypot(hero.tx - hero.fx, hero.ty - hero.fy), q = Math.min(1, far / 30) * 22; hero.skx = far > 4 ? (hero.tx - hero.fx) / far * q : 0; hero.sky = far > 4 ? (hero.ty - hero.fy) / far * q : 0; game.shake = Math.max(game.shake, Math.min(0.4, 0.1 + hero.apex * 0.018)); if (far > 14) SFX.squeak(); } if (act.got) { act.relief = 1.3; act.got = false; } hero.stuckT = 0; hero.slide = 0; hero.rot = 0; hero.tgt = null;
  prints.push({ x: hero.x, y: hero.y, t: 0, r: rnd(-0.25, 0.25) }); if (prints.length > 14) prints.shift(); SFX.smooch();
  for (let i = 0; i < 7; i++) parts.push({ x: hero.x + rnd(-3, 3), y: hero.y + rnd(-2, 2), vx: rnd(-14, 14), vy: rnd(-16, 4), t: 0, life: 0.5, kind: 2, r: rnd(0.3, 0.7) });
}
// FLICK (same idea as the plunger game): he goes the way you flick and lands twice the flick away, so you can aim.
// A longer flick also carries him deeper into the screen on the way. Gravity is toward the glass: every jump ends in a kiss.
const FLICK = 2, MAXF = 23, WIND = 0.07;       // distance per flick length; the longest flick that counts; the wind-up before he lets go
function launch(dx: number, dy: number) {
  const h = hero, p = P(h.x, h.y, h.z), from = h.mode === 'hang' ? h.z : 0, len = Math.min(MAXF, Math.hypot(dx, dy)), k = len / Math.max(0.01, Math.hypot(dx, dy)), pw = len / MAXF;
  h.fx = p.x; h.fy = p.y; h.fz = from; h.tx = clamp(p.x + dx * k * FLICK, -HW + 7, HW - 7); h.ty = clamp(p.y + dy * k * FLICK, -40, 40); h.rise = 1.2 + pw * 16 + (from > 0 ? 1.5 : 0); h.apex = from + h.rise;
  h.dirx = Math.sign(h.tx - h.fx) * Math.min(1, Math.abs(h.tx - h.fx) / 12); h.sx = p.x; h.sy = p.y;
  if (h.tgt && h.tgt.kind === 'vine') h.tgt.kick = 0; h.tgt = null; setMode('air', WIND + 0.34 + pw * 0.5 + from * 0.012); SFX.pop(); SFX.whoosh(Math.min(0.8, h.T)); act.bv -= h.dirx * 3; act.got = false; game.hops++;
}
function drop() { const h = hero, p = P(h.x, h.y, h.z); h.fx = h.tx = h.sx = p.x; h.fy = h.ty = h.sy = p.y; h.fz = h.z; h.rise = 0; h.apex = h.z; h.dirx = 0; if (h.tgt && h.tgt.kind === 'vine') h.tgt.kick = 0; h.tgt = null; setMode('air', 0.3 + h.z * 0.03); }
function pop() { const h = hero; h.fx = h.tx = h.sx = h.x; h.fy = h.ty = h.sy = h.y; h.fz = 0; h.rise = h.apex = 2.4; h.dirx = 0; setMode('air', 0.4); SFX.pop(); game.taps++; }
// where on a thing his hand would go, and whether he is close enough right now to grab it
function grabSpot(t: Target) { if (t.kind !== 'hold') return { x: t.x, y: t.y }; return { x: clamp(hero.x, t.x - t.hw!, t.x + t.hw!), y: t.y }; }
function canGrab(t: Target) {
  if (!t.on || t.kind === 'bunch' || t.kind === 'idol' || (t.kind === 'monkey' && (t.hide || 0) > 5)) return 1e9; const sp = grabSpot(t), a = P(sp.x, sp.y, t.z), dz = Math.abs(hero.z - t.z);
  const d = Math.hypot(a.x - hero.sx, a.y - 3 * a.s - hero.sy); return dz < 4.6 && d < Math.max(6.5, 10 * a.s) ? d + dz : 1e9;
}
function grab() {
  let best: Target | null = null, bd = 1e8; for (const t of TARGETS) { const d = canGrab(t); if (d < bd) { bd = d; best = t; } }
  if (!best) return;
  const h = hero, sp = grabSpot(best); h.tgt = best; h.gx = sp.x; h.x = sp.x; h.y = sp.y; h.z = best.z; setMode('hang', 2.6); h.grip = 1; best.kick = 1; SFX.grab(); kick(3, 0, 3); act.bv += h.dirx * 7 + (h.dirx ? 0 : coin() * 3); game.grabs++;
  if (best.kind === 'monkey' && best.back <= 0) collect(best); else if (game.grabs === 1) line(L.grab, true);
}
function springBack() {
  const p = P(hero.x, hero.y, hero.z); hero.fx = hero.x; hero.fy = hero.y; hero.fz = hero.z; hero.tx = clamp(p.x, -HW + 7, HW - 7); hero.ty = clamp(p.y, -40, 40); hero.tz = 0;
  if (hero.tgt && hero.tgt.kind === 'vine') hero.tgt.kick = 0; hero.tgt = null; setMode('back', 0.24 + hero.z * 0.026); SFX.whoosh(hero.T);
}
function hurt(why: 'nut' | 'ape' | 'fall') {
  if (hero.safe > 0 || game.state !== 'play') return; game.lives--; game.shake = 1; game.flash = 1; hero.safe = 2.2; setMode('hit', 1.3); hero.fx = hero.x; hero.fy = hero.y; SFX.ouch(); kick(13, 6, 4); toucan('toucan_c', 2); if (why === 'ape') act.horror = 2.6;
  if (why === 'nut') line(L.nutHit, true); else if (why === 'ape') line(L.apeKiss, true);
  if (game.lives <= 0) { game.state = 'lost'; game.cardT = 0; line(L.lose, true); }
}
function collect(t: Target) {
  const p = P(t.x, t.y, t.z); act.got = true;
  if (t.kind === 'idol') { game.state = 'won'; game.cardT = 0; SFX.win(); line(L.win, true); for (let i = 0; i < 40; i++) parts.push({ x: p.x, y: p.y, vx: rnd(-30, 30), vy: rnd(-40, 10), t: 0, life: rnd(0.8, 1.6), kind: 1, r: rnd(0.5, 1.3) }); return; }
  if (t.kind === 'vine' && !t.hasBunch) return;
  if (t.kind === 'vine') t.hasBunch = false; else if (t.kind !== 'monkey') t.on = false;
  t.back = t.kind === 'monkey' ? 16 : rnd(9, 14); game.bananas += t.worth; game.picks++; SFX.ding(Math.min(6, game.picks % 7));
  for (let i = 0; i < t.worth; i++) fly.push({ x: p.x + rnd(-2, 2), y: p.y + rnd(-2, 2), t: -i * 0.09 });
  for (let i = 0; i < 14; i++) parts.push({ x: p.x, y: p.y, vx: rnd(-22, 22), vy: rnd(-26, 8), t: 0, life: rnd(0.4, 0.9), kind: 1, r: rnd(0.4, 1) });
  parts.push({ x: p.x, y: p.y - 4, vx: 0, vy: -9, t: 0, life: 1, kind: 3, r: 1, txt: '+' + t.worth });
  if (t.kind === 'monkey') line(L.monkey); else if (Math.random() < 0.2) line(L.grab);
  if (!game.open && game.bananas >= NEED) { game.open = true; IDOLT.on = true; SFX.open(); game.shake = 0.5; line(L.open, true); }
}

function tap(sx: number, sy: number) {
  audio();
  if (game.state === 'title') { game.state = 'play'; game.time = 0; line(L.start, true); return; }
  if (game.state !== 'play') { if (game.cardT > 0.9) reset(); return; }
  if (hero.mode === 'hang') drop(); else if (hero.mode === 'air') grab(); else if (hero.mode === 'stuck') pop();
}
function flick(dx: number, dy: number) {
  audio(); if (game.state !== 'play') { tap(0, 0); return; }
  if (hero.mode === 'stuck' || hero.mode === 'hang') launch(dx, dy); else if (hero.mode === 'air') grab();
}
const drag = { on: false, x0: 0, y0: 0, x: 0, y: 0 };
const toU = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width - 0.5) * 2 * HW, y: ((e.clientY - r.top) / r.height - 0.5) * 100 }; };
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const p = toU(e); drag.on = true; drag.x0 = drag.x = p.x; drag.y0 = drag.y = p.y; if (game.state === 'play' && hero.mode === 'air') { grab(); drag.on = false; } try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } });
cv.addEventListener('pointermove', (e) => { if (!drag.on) return; const p = toU(e); drag.x = p.x; drag.y = p.y; if (game.state === 'play' && Math.hypot(p.x - drag.x0, p.y - drag.y0) >= MAXF) { drag.on = false; flick(p.x - drag.x0, p.y - drag.y0); } });
const up = (e: PointerEvent) => { if (!drag.on) return; drag.on = false; const p = toU(e), dx = p.x - drag.x0, dy = p.y - drag.y0; if (Math.hypot(dx, dy) < 3) tap(p.x, p.y); else flick(dx, dy); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag.on = false; });

function reset() {
  Object.assign(game, { state: 'play', bananas: 0, lives: 3, time: 0, open: false, shake: 0, hops: 0, grabs: 0, picks: 0, cardT: 0 });
  for (const t of TARGETS) { t.on = t.kind !== 'idol'; t.back = 0; if (t.kind === 'vine') t.hasBunch = true; t.hide = 0; }
  Object.assign(hero, { x: 0, y: 12, z: 0, mode: 'stuck', t: 0, stuckT: 0, slide: 0, safe: 1, tgt: null }); nut.on = false; nut.next = 9; nut.wind = 0; ape.mode = 'off'; ape.next = 24; ape.n = 0; cracks.length = 0; prints.length = 0; used.clear(); say.t = 0; say.cool = 0; line(L.start, true);
}

// ---------- every frame ----------
let now = 0;
function update(dt: number) {
  now += dt; actUpdate(dt); say.t -= dt; say.cool -= dt; game.shake = Math.max(0, game.shake - dt * 2.2); game.flash = Math.max(0, game.flash - dt * 2.5); hero.safe -= dt; hero.squash = Math.max(0, hero.squash - dt * 4.5); game.cardT += dt;
  // swinging things
  for (const t of TARGETS) {
    if (t.px !== undefined) {
      t.kick = Math.max(0, (t.kick || 0) - dt * 0.5); const amp = t.amp! * (1 + (hero.tgt === t ? 0.5 : 0));
      t.ang = Math.sin(now * t.w! + t.ph!) * amp; const tip = vineTip(t); t.x = tip.x; t.y = tip.y;
      if (t.kind === 'monkey') { const want = t.back > 0 ? 260 : 0; t.hide = (t.hide || 0) + (want - (t.hide || 0)) * Math.min(1, dt * 2); }
    }
    if (t.back > 0 && game.state === 'play') { t.back -= dt; if (t.back <= 0) { if (t.kind === 'vine') t.hasBunch = true; else t.on = true; } }
  }
  for (const p of prints) p.t += dt; while (prints.length && prints[0].t > 9) prints.shift();
  for (const c of cracks) c.t += dt; for (let i = cracks.length - 1; i >= 0; i--) if (cracks[i].t > cracks[i].life) cracks.splice(i, 1);
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind !== 3) p.vy += 40 * dt; } for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t > parts[i].life) parts.splice(i, 1);
  for (const f of fly) f.t += dt * 1.6; for (let i = fly.length - 1; i >= 0; i--) if (fly[i].t > 1) fly.splice(i, 1);
  // parrot fly-by
  bird.next -= dt; if (!bird.on && bird.next < 0) { bird.on = true; bird.d = Math.random() < 0.5 ? 1 : -1; bird.x = -150 * bird.d; bird.y = rnd(-90, -20); }
  if (bird.on) { bird.x += bird.d * 55 * dt; if (Math.abs(bird.x) > 160) { bird.on = false; bird.next = rnd(7, 14); } }

  const h = hero, k = h.T > 0 ? Math.min(1, h.t / h.T) : 1; h.t += dt;
  if (h.mode === 'stuck') {
    if (game.state === 'play') {
      h.stuckT += dt; game.time += dt;
      if (Math.abs(h.skx) + Math.abs(h.sky) > 0.3) { h.x = clamp(h.x + h.skx * dt, -HW + 7, HW - 7); h.y = clamp(h.y + h.sky * dt, -40, 44); const f = Math.exp(-11 * dt); h.skx *= f; h.sky *= f; }   // he skids a little: he has weight
      if (h.stuckT > (game.hops > 2 ? 2.8 : 6)) { h.slide = Math.min(1, h.slide + dt * 0.5); h.y += h.slide * 5.5 * dt; if (Math.random() < dt * 7 * h.slide) SFX.squeak(); if (h.slide > 0.4) line(L.slide); }
      if (h.y > 46) { hurt('fall'); h.fx = h.x; h.fy = h.y; }
      if (h.stuckT > 1.2 && game.time > 14 && say.cool < -9) line(L.idle);
    }
  } else if (h.mode === 'air') {
    const w0 = WIND / h.T, u = h.rise > 2.5 || h.fz > 0 ? clamp((k - w0) / (1 - w0), 0, 1) : k, e = 1 - Math.pow(1 - u, 1.2), a = Math.pow(u, 0.82);
    h.sx = h.fx + (h.tx - h.fx) * e; h.sy = h.fy + (h.ty - h.fy) * e; h.z = Math.max(0, h.fz * (1 - u * u) + h.rise * 4 * a * (1 - a));       // out fast, hang at the top, fall faster and faster
    const w = unP(h.sx, h.sy, h.z); h.x = w.x; h.y = w.y; h.rot = 0;
    if (k >= 1) land(h.tx, h.ty);
    else for (const t of TARGETS) {      // bananas (and the idol) are picked up just by touching them
      if (!t.on || t.kind === 'hold' || t.kind === 'monkey' || (t.kind === 'vine' && !t.hasBunch)) continue; const q = P(t.x, t.y, t.z);
      if (Math.abs(h.z - t.z) < 3.8 && Math.hypot(q.x - h.sx, q.y - h.sy) < Math.max(5.5, 8.5 * q.s)) { collect(t); if (game.state === 'won') { setMode('win', 99); break; } }
    }
  } else if (h.mode === 'hang') {
    const t = h.tgt!; if (t.kind === 'hold') { h.x = h.gx; h.y = t.y; } else { h.x = t.x; h.y = t.y; } h.z = t.z; h.rot = (t.ang || 0) * -0.8; h.grip = 1 - k; h.sx = P(h.x, h.y, h.z).x; h.sy = P(h.x, h.y, h.z).y; if (k >= 1) drop();
  } else if (h.mode === 'back') {
    const e = k * k; h.x = h.fx + (h.tx - h.fx) * e; h.y = h.fy + (h.ty - h.fy) * e; h.z = h.fz * (1 - e); h.rot *= 0.9; if (k >= 1) land(h.tx, h.ty);
  } else if (h.mode === 'hit') {
    h.rot += dt * 9; if (h.z > 0.01) { h.z = Math.max(0, h.z - dt * 6); h.y += dt * 30; if (k >= 1) springBack(); }
    else { h.y = h.fy + k * k * 70; h.x = h.fx + Math.sin(k * 5) * 3; if (k >= 1) { if (game.state === 'lost') { h.y = 200; } else { h.fx = 0; h.fy = 70; h.fz = 2; h.x = 0; h.y = 70; h.z = 2; h.tx = 0; h.ty = 8; h.tz = 0; h.rot = 0; setMode('back', 0.5); } } }
  }
  else if (h.mode === 'win') { const q = Math.min(1, dt * 3); h.z += (0 - h.z) * q; h.x += (0 - h.x) * q; h.y += (16 - h.y) * q; }
  // camera slides with him: this is what makes the layers shift
  const p = P(h.x, clamp(h.y, -60, 60), h.z), tx = clamp(p.x, -HW, HW) * 0.55 + Math.sin(now * 0.5) * 1.4, ty = p.y * 0.3 + Math.cos(now * 0.37) * 1;
  cam.x += (tx - cam.x) * Math.min(1, dt * 3.5); cam.y += (ty - cam.y) * Math.min(1, dt * 3.5);
  if (game.state !== 'play') return;

  // the monkey with the coconut
  nut.next -= dt; nut.bt += dt;
  if (!nut.on && nut.wind <= 0 && nut.next < 0 && ape.mode === 'off') nut.wind = 0.9;
  if (nut.wind > 0) { nut.wind -= dt; if (nut.wind <= 0) { nut.on = true; nut.t = 0; nut.fx = NUTSPOT.x - 6; nut.fy = NUTSPOT.y - 12; const hp = P(h.x, h.y, h.z); nut.tx = clamp(hp.x, -HW + 5, HW - 5); nut.ty = clamp(hp.y, -42, 42); SFX.whoosh(nut.T); act.m2 = 'monkey2_throw'; act.m2t = 0.7; } }
  if (nut.on) {
    nut.t += dt; if (nut.t >= nut.T) {
      nut.on = false; nut.next = rnd(4.5, 8) - Math.min(2, game.time * 0.02); nut.bx = nut.tx; nut.by = nut.ty; nut.bt = 0; SFX.thunk(); game.shake = Math.max(game.shake, 0.45); crack(nut.tx, nut.ty, 5, 5, 5);
      if (h.z < 0.5 && (h.mode === 'stuck') && Math.hypot(h.x - nut.tx, h.y - nut.ty) < 8.5 && hero.safe <= 0) { hurt('nut'); act.m2 = 'monkey2_laugh'; act.m2t = 2; } else { act.m2 = 'monkey2_mad'; act.m2t = 1.5; if (Math.random() < 0.4) line(L.nutMiss); }
    }
  }
  // the gorilla
  if (ape.mode === 'off') { ape.next -= dt; if (ape.next < 0) { ape.mode = 'beat'; ape.t = 0; ape.x = 8 / sc(22); ape.n++; for (let i = 0; i < 10; i++) SFX.drum(i); line(L.apeWarn, true); toucan('toucan_b', 3.2); } }
  else {
    ape.t += dt;
    if (ape.mode === 'beat') { if (ape.t > 1.7) { ape.mode = 'run'; ape.t = 0; SFX.roar(); } }
    else if (ape.mode === 'run') {
      const k2 = Math.min(1, ape.t / 1.35), hp = P(h.x, h.y, h.z); if (k2 < 0.6) ape.tx = clamp(hp.x, -HW + 8, HW - 8);
      if (k2 >= 1) {
        const got = h.z < 0.5 && h.mode === 'stuck' && Math.abs(h.x - ape.tx) < 15 && hero.safe <= 0;
        ape.mode = got ? 'kiss' : 'slam'; ape.t = 0; game.shake = 1; if (got) { SFX.kiss(); hurt('ape'); } else { SFX.crack(); crack(ape.tx, 4, 11, 16, 10); line(L.apeMiss, true); }
      }
    } else if (ape.t > (ape.mode === 'kiss' ? 1.7 : 2.1)) { ape.mode = 'off'; ape.next = rnd(15, 22); }
  }
}
function crack(x: number, y: number, n: number, len: number, life: number) {
  const lines: number[][] = []; for (let i = 0; i < n; i++) { let a = (i / n) * 6.283 + rnd(-0.4, 0.4), px = 0, py = 0; const pts = [0, 0]; const seg = 3 + (Math.random() * 3 | 0); for (let j = 0; j < seg; j++) { a += rnd(-0.5, 0.5); const l = rnd(0.5, 1) * len / seg; px += Math.cos(a) * l; py += Math.sin(a) * l; pts.push(px, py); } lines.push(pts); }
  cracks.push({ x, y, t: 0, life, lines });
}

// ---------- drawing ----------
function spr(img: CanvasImageSource, iw: number, ih: number, x: number, y: number, z: number, h: number, ax: number, ay: number, rot = 0, sxk = 1, syk = 1, alpha = 1) {
  const p = P(x, y, z), hh = h * p.s * U, ww = hh * iw / ih; g.save(); g.translate(W / 2 + p.x * U, H / 2 + p.y * U); if (rot) g.rotate(rot); g.scale(sxk, syk); if (alpha < 1) g.globalAlpha = alpha;
  g.drawImage(img, -ww * ax, -hh * ay, ww, hh); g.restore();
}
const pic = (n: Name, x: number, y: number, z: number, h: number, ax: number, ay: number, rot = 0, flip = false, sxk = 1, syk = 1, alpha = 1) => { const im = IMG[n], f = FAM[n]; if (!im || !im.naturalWidth) return; if (f && f.ax !== undefined) { ax = f.ax; ay = f.ay!; } spr(haze(n, z, flip), im.naturalWidth, im.naturalHeight, x, y, z, h * (f ? f.k : 1), flip ? 1 - ax : ax, ay, rot, sxk, syk, alpha); };
function lips(x: number, y: number, w: number, rot: number, col: string, a: number) {
  g.save(); g.translate(W / 2 + x * U, H / 2 + y * U); g.rotate(rot); g.scale(w * U, w * U); g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(-1, 0);
  g.bezierCurveTo(-0.6, -0.62, -0.16, -0.56, 0, -0.3); g.bezierCurveTo(0.16, -0.56, 0.6, -0.62, 1, 0); g.bezierCurveTo(0.5, 0.66, -0.5, 0.66, -1, 0); g.fill();
  g.globalAlpha = a * 0.55; g.strokeStyle = '#b5234f'; g.lineWidth = 0.06; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.82, 0); g.quadraticCurveTo(0, 0.16, 0.82, 0); g.stroke(); g.restore();
}
const glows = new Map<string, HTMLCanvasElement>();
function glow(x: number, y: number, r: number, col: string, a: number) {
  let c = glows.get(col); if (!c) { c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d')!, gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/,[^,]*\)$/, ',0)')); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64); glows.set(col, c); }
  g.globalAlpha = Math.max(0, Math.min(1, a)); g.drawImage(c, W / 2 + (x - r) * U, H / 2 + (y - r) * U, r * 2 * U, r * 2 * U); g.globalAlpha = 1;
}
function star(x: number, y: number, r: number, rot: number, a: number) { g.save(); g.translate(W / 2 + x * U, H / 2 + y * U); g.rotate(rot); g.globalAlpha = a; g.fillStyle = '#fffbe0'; g.beginPath(); for (let i = 0; i < 8; i++) { const rr = (i % 2 ? 0.22 : 1) * r * U, an = i * Math.PI / 4; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.fill(); g.restore(); }
const FONT = (px: number) => `900 ${Math.round(px * U)}px "Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif`;
function text(s: string, x: number, y: number, px: number, fill: string, stroke = '', sw = 0.9, align: CanvasTextAlign = 'center') { g.font = FONT(px); g.textAlign = align; g.textBaseline = 'middle'; const X = W / 2 + x * U, Y = H / 2 + y * U; if (stroke) { g.lineJoin = 'round'; g.lineWidth = sw * U; g.strokeStyle = stroke; g.strokeText(s, X, Y); } g.fillStyle = fill; g.fillText(s, X, Y); }

function drawBunch(t: Target) {
  const p = P(t.x, t.y, t.z), pulse = 0.5 + 0.5 * Math.sin(now * 4 + t.x); glow(p.x, p.y, 9 * p.s + 2 + pulse * 1.5, 'rgba(255,236,120,0.9)', 0.45 + pulse * 0.2);
  pic('bananas', t.x, t.y + Math.sin(now * 2 + t.x) * 0.6, t.z, 12, 0.5, 0.35, Math.sin(now * 1.7 + t.y) * 0.12); star(p.x + 3.4 * p.s, p.y - 3.4 * p.s, (1.6 + pulse * 1.2) * Math.max(0.7, p.s), now * 1.5, 0.9);
}
function drawVine(t: Target) {
  const p = P(t.px!, t.py! - (t.hide || 0), t.z); g.save(); g.translate(W / 2 + p.x * U, H / 2 + p.y * U); g.rotate(-(t.ang || 0));
  if (t.kind === 'monkey') {
    const n = t.back > 0 ? 'monkey_shock' : Math.cos(now * t.w! + t.ph!) > 0 ? 'monkey' : 'monkey_b', mk = IMG[n] && IMG[n].naturalWidth ? IMG[n] : IMG.monkey, F = FAM[n] || FAM.monkey;
    const hh = 46 * F.k * p.s * U, ww = hh * F.w / F.h, L2 = t.len! * p.s * U; g.strokeStyle = LOOK === 'a' ? '#5a9a3a' : '#4d8a2c'; g.lineWidth = 1.6 * p.s * U; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, L2 - hh * 0.5); g.stroke();
    g.translate(0, L2); g.rotate((t.ang || 0) * 0.5 + Math.sin(now * 5) * 0.04); g.drawImage(haze(mk === IMG[n] ? n : 'monkey', t.z), -ww * (F.ax ?? 0.62), -hh * (F.ay ?? 0.62), ww, hh);
  } else { const im = IMG.vine, hh = (t.len! + 6) * p.s * U, ww = hh * im.naturalWidth / Math.max(1, im.naturalHeight); g.drawImage(haze('vine', t.z), -ww * 0.55, 0, ww, hh); }
  g.restore(); if (t.kind === 'vine' && t.hasBunch) drawBunch(t);
  if (t.kind === 'monkey' && t.back <= 0) { const q = P(t.x, t.y, t.z), pulse = 0.5 + 0.5 * Math.sin(now * 4); glow(q.x, q.y, 9, 'rgba(255,236,120,0.9)', 0.3 + pulse * 0.2); star(q.x + 2, q.y - 2, 1.6 + pulse, now * 1.5, 0.9); }
}
const fade = { cur: '', prev: '', t: 0 };
const HSIZE: Record<string, number> = { stuck: 27, hop: 26, leap: 25, hang: 29, back: 27, hit: 26, win: 29 };
function aimDots() {      // while you drag: a line from him and the spot where he will kiss the glass
  if (!drag.on || game.state !== 'play' || (hero.mode !== 'stuck' && hero.mode !== 'hang')) return; const dx = drag.x - drag.x0, dy = drag.y - drag.y0, l0 = Math.hypot(dx, dy); if (l0 < 3) return;
  const k = Math.min(MAXF, l0) / l0, p = P(hero.x, hero.y, hero.z), x = clamp(p.x + dx * k * FLICK, -HW + 7, HW - 7), y = clamp(p.y + dy * k * FLICK, -40, 40);
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.7 * U; g.lineCap = 'round'; g.setLineDash([1.6 * U, 1.8 * U]); g.beginPath(); g.moveTo(W / 2 + p.x * U, H / 2 + p.y * U); g.lineTo(W / 2 + x * U, H / 2 + y * U); g.stroke(); g.setLineDash([]); lips(x, y, 3.4, 0, '#ff5d8f', 0.8);
}
function drawHero() {
  const h = hero; if (game.state === 'lost' && h.mode === 'hit' && h.t > h.T) return;
  let f = heroFrame(); if (!IMG['H:' + f + '_b'] || !IMG['H:' + f + '_b'].naturalWidth) f = h.mode === 'air' ? 'back' : h.mode === 'fall' ? 'hit' : h.mode; const F = HFAM[f], fam = HNAME[f]; if (!F) return;
  const blink = h.safe > 0 && h.mode !== 'hit' && Math.sin(now * 30) > 0.2 ? 0.45 : 1; let rot = h.rot, sx = 1, sy = 1;
  if (h.mode === 'stuck') { const q = h.squash; sx = 1 + q * 0.22; sy = 1 - q * 0.18 + h.slide * 0.07; rot = act.ba * 0.5 + Math.sin(now * 1.6) * 0.03 + h.slide * Math.sin(now * 23) * 0.015; }
  else if (h.mode === 'air') { const u = h.t / h.T, w0 = WIND / h.T; if (u < w0 && h.fz <= 0) { const q = u / w0; sy = 1 + q * 0.16; sx = 1 - q * 0.08; } else if (f === 'hop') rot = h.dirx * 0.25 * Math.sin(u * Math.PI); else { rot = h.dirx * (f === 'leap' ? 0.3 : -0.22) * Math.sin(Math.min(1, u * 2) * Math.PI * 0.5) * (f === 'leap' ? 1 : 2 - 2 * u); sx = Math.min(1, Math.abs(u - 0.5) / 0.07) * 0.75 + 0.25; if (f === 'back') { const q = 1 + u * 0.08; sx *= q; sy = q; } } }
  else if (h.mode === 'hang') rot = h.rot + act.ba * 0.9;
  else if (h.mode === 'back') { const k = Math.min(1, h.t / h.T); sx = sy = 1 + k * 0.1; rot = h.rot + Math.sin(now * 20) * 0.04; }
  else if (h.mode === 'win') { rot = Math.sin(now * 5) * 0.08; sy = sx = 1 + Math.sin(now * 8) * 0.04; }
  const p = P(h.x, h.y, h.z), hh = HSIZE[fam] * F.k * p.s * U, ww = hh * F.w / F.h, X = -ww * (F.ax ?? 0.5), Y = -hh * (F.ay ?? 0.5), pv = HPIV[f] || [0.5, 0.5], px = X + pv[0] * ww, py = Y + pv[1] * hh;
  const body = IMG['H:' + f + '_b'], head = IMG['H:' + f + '_h'], hs = act.hs + (h.mode === 'stuck' ? h.squash * -0.12 : 0);
  if (h.z > 0.3) glow(p.x, p.y + 2 * p.s, 15 * p.s + 4, 'rgba(255,255,235,1)', 0.3 + Math.min(0.35, h.z * 0.03));
  g.save(); g.translate(W / 2 + p.x * U, H / 2 + p.y * U); g.rotate(rot); g.scale(sx, sy); g.globalAlpha = blink;
  const one = (fr: string, al: number) => { const b = IMG['H:' + fr + '_b'], hd = IMG['H:' + fr + '_h'], v = HPIV[fr] || pv, qx = X + v[0] * ww, qy = Y + v[1] * hh; g.globalAlpha = al; g.drawImage(b, X, Y, ww, hh); g.save(); g.translate(qx, qy); g.rotate(act.ha); g.scale(1 - hs * 0.5, 1 + hs); g.translate(-qx, -qy); g.drawImage(hd, X, Y, ww, hh); g.restore(); };
  if (f !== fade.cur) { fade.prev = HNAME[fade.cur] === fam ? fade.cur : ''; fade.cur = f; fade.t = now; }
  const fk = fade.prev ? Math.min(1, (now - fade.t) / 0.09) : 1; if (fk < 1) one(fade.prev, blink); one(f, blink * fk);
  g.restore();
  if (h.mode === 'hang' && game.state === 'play') { const X2 = W / 2 + (p.x + 9 * p.s) * U, Y2 = H / 2 + (p.y - 1) * U, R = Math.max(2.2, 4.5 * p.s) * U; g.lineWidth = R * 0.42; g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(X2, Y2, R, 0, 6.283); g.stroke(); g.strokeStyle = h.grip > 0.35 ? '#ffe45c' : '#ff6a4d'; g.beginPath(); g.arc(X2, Y2, R, -1.571, -1.571 + 6.283 * h.grip); g.stroke(); }
}

function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0d2a1c'; g.fillRect(0, 0, W, H); const shx = (Math.random() - 0.5) * game.shake * 2.2 * U, shy = (Math.random() - 0.5) * game.shake * 2.2 * U; g.translate(shx, shy);
  // far backdrop, bigger than the screen so it can slide
  { const s = sc(70), bw = 2 * HW + 34, bh = Math.max(128, bw * IMG.bg.naturalHeight / Math.max(1, IMG.bg.naturalWidth)), bw2 = bh * IMG.bg.naturalWidth / Math.max(1, IMG.bg.naturalHeight); g.drawImage(IMG.bg, W / 2 + (cam.x * (1 - s) - bw2 / 2) * U, H / 2 + (cam.y * (1 - s) - bh / 2 - 4) * U, bw2 * U, bh * U); }
  // everything else by depth
  type D = { z: number; f: () => void }; const list: D[] = [];
  for (const p of PIECES) list.push({ z: p.z, f: () => pic(p.n, p.x, p.y, p.z, p.h, p.ax, p.ay, p.sway ? Math.sin(now * 0.9 + p.x) * 0.012 * p.sway : 0, !!p.flip) });
  for (const t of TARGETS) { if (t.px !== undefined) list.push({ z: t.z, f: () => drawVine(t) }); else if (t.kind === 'bunch' && t.on) list.push({ z: t.z - 0.05, f: () => drawBunch(t) }); }
  // the temple door: dark until the bananas are in, then gold
  list.push({ z: 23.9, f: () => { const I = TARGETS[TARGETS.length - 1], p = P(I.x, I.y, I.z); if (game.open) { const pu = 0.5 + 0.5 * Math.sin(now * 3); glow(p.x, p.y, 11 + pu * 3, 'rgba(255,225,110,1)', 0.8); pic('idol', I.x, I.y + 16, 23.8, 34, 0.5, 1, 0, false, 1, 1); star(p.x, p.y - 4, 3 + pu * 2, now, 0.95); if (hero.mode === 'stuck') { const a = 0.5 + 0.5 * Math.sin(now * 6); text('▼', p.x, p.y - 13 - a * 1.5, 4, '#fff3a6', '#7a4a00', 0.8); } } } });
  // coconut monkey on his branch
  list.push({ z: NUTSPOT.z - 0.1, f: () => { const n = nut.wind > 0 ? 'monkey2' : act.m2t > 0 ? act.m2 : 'monkey2_idle', w = nut.wind > 0 ? Math.sin(nut.wind * 22) * 0.12 : n === 'monkey2_laugh' ? Math.sin(now * 16) * 0.08 : Math.sin(now * 2.2) * 0.04, hop = n === 'monkey2_laugh' ? Math.abs(Math.sin(now * 9)) * 3 : n === 'monkey2_mad' ? Math.abs(Math.sin(now * 13)) * 1.6 : nut.wind > 0 ? 2 : Math.abs(Math.sin(now * 2.2)) * 0.8; pic(IMG[n] && IMG[n].naturalWidth ? n : 'monkey2', NUTSPOT.x, NUTSPOT.y - hop, NUTSPOT.z, 25, 0.5, 1, w, true, 1, 1 + Math.sin(now * 4.4) * 0.02); } });
  list.push({ z: 3.2, f: () => { const n = act.tout > 0 ? act.tou : 'toucan', hop = n === 'toucan_b' ? Math.abs(Math.sin(now * 12)) * 2.2 : 0; pic(IMG[n] && IMG[n].naturalWidth ? n : 'toucan', 16 / sc(3.2), 49 / sc(3.2) - hop, 3.2, 15 / sc(3.2), 0.5, 1, n === 'toucan_b' ? Math.sin(now * 20) * 0.05 : Math.sin(now * 1.3) * 0.02, true); } });
  if (nut.on) { const k = nut.t / nut.T, z = NUTSPOT.z * (1 - k), w0 = { x: nut.fx, y: nut.fy }, w1 = unP(nut.tx, nut.ty, 0), x = w0.x + (w1.x - w0.x) * k, y = w0.y + (w1.y - w0.y) * k - Math.sin(k * Math.PI) * 26 * (1 - k * 0.5); list.push({ z: z + 0.01, f: () => pic('coconut', x, y, z, 9, 0.5, 0.5, now * 9) }); }
  if (bird.on) list.push({ z: 9, f: () => pic(alt(8) ? 'parrot' : 'parrot_b', bird.x, bird.y + Math.sin(now * 6) * 3, 9, 20, 0.5, 0.5, 0, bird.d < 0, 1, 1 + Math.sin(now * 14) * 0.08) });
  if (ape.mode === 'beat') list.push({ z: 22, f: () => pic(alt(7) ? 'gorilla_beat' : 'gbeat_b', ape.x, 17 / sc(22) + Math.abs(Math.sin(ape.t * 12)) * -5, 22, 84, 0.5, 1, Math.sin(ape.t * 12) * 0.05) });
  if (ape.mode === 'run') { const k = Math.min(1, ape.t / 1.35), z = 22 * (1 - k * k) + 0.4, w = unP(ape.tx, 26, z), x = ape.x + (w.x - ape.x) * k; list.push({ z, f: () => pic(alt(8) ? 'gorilla_run' : 'grun_b', x, w.y + (1 - k) * 40 - Math.abs(Math.sin(ape.t * 16)) * 5, z, 70, 0.5, 0.75, Math.sin(ape.t * 16) * 0.06) }); }
  for (const m of motes) list.push({ z: m.z, f: () => { const p = P(m.x + Math.sin(now * m.v + m.p) * 6, ((m.y + now * 3 * m.v + 80) % 160) - 80, m.z); glow(p.x, p.y, 1.6 * p.s + 0.4, 'rgba(255,250,200,1)', 0.35 + 0.3 * Math.sin(now * 2 + m.p)); } });
  list.push({ z: hero.z - (hero.mode === 'hang' ? 0.2 : 0), f: drawHero });
  list.sort((a, b) => b.z - a.z);
  // light shafts sit in the middle of the stack
  let shafts = false;
  for (const d of list) {
    if (!shafts && d.z < 5) { shafts = true; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x0 = W * (0.1 + i * 0.27) + cam.x * U * 0.6 + Math.sin(now * 0.3 + i) * W * 0.02, gr = g.createLinearGradient(x0, 0, x0 - H * 0.25, H * 0.9); gr.addColorStop(0, `rgba(255,246,190,${0.16 + 0.05 * Math.sin(now * 0.7 + i * 2)})`); gr.addColorStop(1, 'rgba(255,246,190,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - W * 0.04, -H * 0.05); g.lineTo(x0 + W * 0.07, -H * 0.05); g.lineTo(x0 - H * 0.25 + W * 0.2, H); g.lineTo(x0 - H * 0.25 - W * 0.12, H); g.fill(); } g.restore(); }
    d.f();
  }
  // ---- the glass ----
  if (ape.mode === 'slam') { const t = ape.t; if (t < 0.95) { const q = Math.max(0, 1 - t * 5); pic('gsplat', ape.tx, 26 + t * 6, 0, 104, 0.5, 0.6, Math.sin(t * 40) * 0.02 * (1 - t), false, 1 + q * 0.14, 1 - q * 0.1); } else { const k = Math.min(1, (t - 0.95) / 1.15); pic('gsad', ape.tx, 66 + k * k * 120, 0, 104, 0.5, 1, Math.sin(t * 3) * 0.03); if (Math.random() < 0.2) SFX.squeak(); } }
  if (ape.mode === 'kiss') { const k = Math.min(1, ape.t / 1.7); pic(alt(3) ? 'gorilla_kiss' : 'gkiss_b', ape.tx, 62 + (k > 0.75 ? (k - 0.75) * 300 : 0) - Math.sin(Math.min(1, k * 4) * 1.57) * 8, 0, 112, 0.5, 1, 0); if (k < 0.8) for (let i = 0; i < 3; i++) text('♥', ape.tx - 14 + i * 14, -22 - ((ape.t * 18 + i * 9) % 26), 5, '#ff5d8f', '#fff', 0.6); }
  for (const p of prints) { if (hero.z < 1.2 && Math.hypot(p.x - hero.x, p.y - hero.y) < 9) continue; lips(p.x, p.y, 4.2, p.r, '#ff5d8f', Math.max(0, 0.5 * (1 - p.t / 9))); }
  if (hero.mode === 'stuck') { const f = Math.min(1, hero.stuckT / 1.5); glow(hero.x, hero.y - 1, 9 + f * 7, 'rgba(255,255,255,1)', 0.1 + f * 0.16); if (hero.slide > 0.05) { g.globalAlpha = 0.25 * hero.slide; g.fillStyle = '#fff'; g.fillRect(W / 2 + (hero.x - 3) * U, H / 2 + (hero.y - 16) * U, 6 * U, 13 * U); g.globalAlpha = 1; } }
  if (nut.on) { const k = nut.t / nut.T, X = W / 2 + nut.tx * U, Y = H / 2 + nut.ty * U; g.lineWidth = 0.7 * U; g.strokeStyle = `rgba(255,70,50,${0.35 + k * 0.6})`; g.beginPath(); g.arc(X, Y, (14 - k * 6.5) * U, 0, 6.283); g.stroke(); g.fillStyle = `rgba(255,70,50,${0.1 + k * 0.2})`; g.beginPath(); g.arc(X, Y, 7.5 * U, 0, 6.283); g.fill(); }
  if (nut.bt < 0.9) pic('coconut', nut.bx + nut.bt * 10, nut.by + nut.bt * nut.bt * 90, 0, 12, 0.5, 0.5, nut.bt * 9);
  if (ape.mode === 'run') { const k = Math.min(1, ape.t / 1.35), a = 0.3 + 0.5 * Math.abs(Math.sin(ape.t * 14)); g.fillStyle = `rgba(255,60,40,${a * 0.35})`; g.fillRect(W / 2 + (ape.tx - 15) * U, 0, 30 * U, H); text('!', ape.tx, -38, 9 + k * 3, '#ff4a2e', '#fff', 1.2); }
  for (const c of cracks) { const a = Math.min(1, (c.life - c.t) / 1.5); g.save(); g.translate(W / 2 + c.x * U, H / 2 + c.y * U); g.lineCap = 'round'; g.lineJoin = 'round'; for (const pass of [0, 1]) { g.strokeStyle = pass ? `rgba(255,255,255,${0.9 * a})` : `rgba(20,40,40,${0.35 * a})`; g.lineWidth = (pass ? 0.22 : 0.6) * U; for (const l of c.lines) { g.beginPath(); for (let i = 0; i < l.length; i += 2) g.lineTo(l[i] * U, l[i + 1] * U); g.stroke(); } } g.restore(); }
  if (game.state === 'play' && hero.mode === 'air') for (const t of TARGETS) { if (canGrab(t) > 1e8) continue; const sp = grabSpot(t), a = P(sp.x, sp.y, t.z), pu = 0.5 + 0.5 * Math.sin(now * 18); g.strokeStyle = `rgba(255,240,120,${0.7 + pu * 0.3})`; g.lineWidth = 0.8 * U; g.beginPath(); g.arc(W / 2 + a.x * U, H / 2 + a.y * U, (4 + pu) * U, 0, 6.283); g.stroke(); if (game.grabs < 3) text('TAP!', a.x, a.y - 7.5, 4, '#ffe45c', '#12301f', 1); }
  aimDots();
  // reflections
  g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, w, a] of [[0.18, 0.16, 0.07], [0.5, 0.05, 0.05], [0.95, 0.22, 0.045]] as number[][]) { const x0 = W * x - cam.x * U * 0.5; g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + W * w, 0); g.lineTo(x0 + W * w - H * 0.42, H); g.lineTo(x0 - H * 0.42, H); g.fill(); } g.restore();
  { const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.72); v.addColorStop(0, 'rgba(0,20,10,0)'); v.addColorStop(1, 'rgba(0,20,10,0.42)'); g.fillStyle = v; g.fillRect(-50, -50, W + 100, H + 100); }
  for (const p of parts) { const a = 1 - p.t / p.life; if (p.kind === 1) star(p.x, p.y, p.r * 1.6, p.t * 6, a); else if (p.kind === 2) { g.globalAlpha = a * 0.8; g.fillStyle = '#eaf8ff'; g.beginPath(); g.arc(W / 2 + p.x * U, H / 2 + p.y * U, p.r * U, 0, 6.283); g.fill(); g.globalAlpha = 1; } else { g.globalAlpha = a; text(p.txt!, p.x, p.y, 6, '#ffe45c', '#5a3a00', 1); g.globalAlpha = 1; } }
  if (game.flash > 0) { g.fillStyle = `rgba(255,60,60,${game.flash * 0.3})`; g.fillRect(-50, -50, W + 100, H + 100); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  hud();
}

function bubble(s: string, x: number, y: number) {
  g.font = FONT(3); const maxW = (2 * HW - 9) * U, words = s.split(' '), rows: string[] = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && g.measureText(t).width > maxW) { rows.push(cur); cur = w; } else cur = t; } rows.push(cur);
  const tw = Math.max(...rows.map((r) => g.measureText(r).width)) / U, w = tw + 5, hh = 3.2 + rows.length * 3.9; x = clamp(x, -HW + w / 2 + 1.5, HW - w / 2 - 1.5);
  g.fillStyle = '#fbf3df'; g.strokeStyle = '#3a2a1c'; g.lineWidth = 0.45 * U; g.beginPath(); g.roundRect(W / 2 + (x - w / 2) * U, H / 2 + (y - hh / 2) * U, w * U, hh * U, 2.8 * U); g.fill(); g.stroke();
  rows.forEach((r, i) => text(r, x, y + 0.2 + (i - (rows.length - 1) / 2) * 3.9, 3, '#3a2a1c'));
}
function hud() {
  const top = -50 + 5.5;
  if (game.state === 'play' || game.state === 'won' || game.state === 'lost') {
    // bananas
    const bx = -HW + 6; g.fillStyle = 'rgba(10,30,20,0.55)'; g.beginPath(); g.roundRect(W / 2 + (bx - 4) * U, H / 2 + (top - 3.4) * U, 20.5 * U, 6.8 * U, 3.4 * U); g.fill();
    const im = IMG.bananas; g.drawImage(im, W / 2 + (bx - 3.2) * U, H / 2 + (top - 2.6) * U, 5.6 * U, 5.6 * U * im.naturalHeight / Math.max(1, im.naturalWidth)); text(`${Math.min(game.bananas, 999)}/${NEED}`, bx + 3.6, top + 0.2, 3.6, game.open ? '#ffe45c' : '#fff', '', 0, 'left');
    for (let i = 0; i < 3; i++) lips(HW - 5 - i * 6.6, top, 2.7, 0, i < game.lives ? '#ff5d8f' : '#16261d', i < game.lives ? 1 : 0.55);
    for (const f of fly) { if (f.t < 0) continue; const k = ease(f.t), x = f.x + (bx - f.x) * k, y = f.y + (top - f.y) * k - Math.sin(k * 3.14) * 8, s = 5 * (1 - k * 0.4); g.drawImage(im, W / 2 + (x - s / 2) * U, H / 2 + (y - s / 2) * U, s * U, s * U * im.naturalHeight / im.naturalWidth); }
    if (say.t > 0 && game.state === 'play') bubble(say.txt, 0, -36);
    // first-time pointers
    if (game.state === 'play' && game.hops < 2 && hero.mode === 'stuck' && !drag.on) {       // show the flick: a thumb dot sliding up from him
      const k = (now * 0.8) % 1, e = ease(Math.min(1, k * 1.4)), x = hero.x + 2 - e * 6, y = hero.y + 16 - e * 30, a = k < 0.75 ? 1 : (1 - k) * 4; g.globalAlpha = a * 0.9; g.fillStyle = '#fff'; g.strokeStyle = '#12301f'; g.lineWidth = 0.4 * U; g.beginPath(); g.arc(W / 2 + x * U, H / 2 + y * U, 3 * U, 0, 6.283); g.fill(); g.stroke(); g.globalAlpha = 1;
      if (say.t <= 0) text(game.taps > 1 ? 'SWIPE TO SEND HIM' : 'FLICK HIM INTO THE JUNGLE', 0, 44, 3.1, '#fff', '#12301f', 1);
    } else if (game.state === 'play' && game.grabs === 0 && game.hops >= 2 && hero.mode === 'stuck' && say.t <= 0) text('IN THE AIR: TAP TO GRAB A BRANCH', 0, 44, 2.8, '#fff', '#12301f', 1);
  }
  if (game.state === 'title') {
    g.fillStyle = 'rgba(4,20,12,0.45)'; g.fillRect(0, 0, W, H); const ts = Math.min(13, HW * 0.4); text('GLASS', 0, -31, ts, '#ff5d8f', '#fff', 1.4); text('SUCKERS', 0, -31 + ts * 0.95, ts, '#ff5d8f', '#fff', 1.4); text('jungle test', 0, -10, 3.4, '#fff', '#12301f', 0.9);
    const a = 1 + Math.sin(now * 4) * 0.04; g.save(); g.translate(W / 2, H / 2 + 33 * U); g.scale(a, a); g.fillStyle = '#34c759'; g.strokeStyle = '#0c5a25'; g.lineWidth = 0.8 * U; g.beginPath(); g.roundRect(-13 * U, -6.5 * U, 26 * U, 13 * U, 6.5 * U); g.fill(); g.stroke(); g.restore(); text('GO', 0, 33.4, 8, '#fff', '#0c5a25', 1);
  }
  if (game.state === 'won' || game.state === 'lost') {
    const k = Math.min(1, game.cardT / 0.5); g.fillStyle = `rgba(4,20,12,${0.5 * k})`; g.fillRect(0, 0, W, H); if (k < 1) return; const won = game.state === 'won';
    const ts = Math.min(11, HW * 0.4); text(won ? 'GOLDEN' : 'DRIED', 0, -30, ts, won ? '#ffe45c' : '#ff5d8f', '#fff', 1.4); text(won ? 'BANANA' : 'OUT', 0, -30 + ts * 0.98, ts, won ? '#ffe45c' : '#ff5d8f', '#fff', 1.4);
    bubble(say.txt || (won ? L.win[0] : L.lose[0]), 0, -6); text(`${game.bananas} bananas   ${Math.round(game.time)} s`, 0, 5, 3.6, '#fff', '#12301f', 0.9);
    g.fillStyle = '#34c759'; g.strokeStyle = '#0c5a25'; g.lineWidth = 0.8 * U; g.beginPath(); g.roundRect(W / 2 - 15 * U, H / 2 + 26.5 * U, 30 * U, 13 * U, 6.5 * U); g.fill(); g.stroke(); text('AGAIN', 0, 33.4, 6, '#fff', '#0c5a25', 1);
  }
}

// ---------- go ----------
let last = 0, paused = false;
function frame(ms: number) { if (!paused) { const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms; update(dt); draw(); requestAnimationFrame(frame); } }
// test hooks: step the clock by hand and take pictures
(window as any).GS = { game, hero, ape, nut, act, TARGETS, tap, flick, launch, grab, canGrab, drag, step(sec: number, n = 1) { paused = true; for (let i = 0; i < n; i++) update(sec / n); draw(); }, P, line, reset };
load().then(() => { document.getElementById('loading')?.remove(); if (Q.has('shot')) { paused = true; update(0.016); draw(); (window as any).GS.ready = true; } else requestAnimationFrame(frame); });
