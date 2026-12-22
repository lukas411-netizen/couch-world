// LAYER HOP (test, 2026-12-22): a side scroller built like an old ride diorama. Flat cut-out scenery at different depths,
// a real 3D bobblehead (src/layershero.ts), and two paths that work as one stage set: ramps you can walk between them,
// a lever on one that drops a bridge on the other, boulders that roll across both, and a piece of path that slides you over.
// Hold and slide = walk, tap = jump (a fart), a good swipe up or down = a flip one step further in or out.
// One step out from the front path is the SCREEN: he sticks to the glass by the lips, and after a second he starts to slide.
// Depth d: 0 = front path, 1 = back path, -1 = on the glass. Every path is laid out in the same "camera" units, so a spot at x
// on the back path sits right behind x on the front path when the camera is on it.
import { loadGuy, drawGuy, DUR, VIEW, FEET, type Pose } from './layershero';

const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c') as HTMLCanvasElement, g = cv.getContext('2d')!;
const VH = 354, OY = -46; let VW = 800, DPR = 1, K = 1;   // the world is laid out 400 tall; the top strip of sky is off the screen
function fit() {
  DPR = Math.min(window.devicePixelRatio || 1, Q.has('shot') ? 1 : 2.5);
  const w = innerWidth, h = innerHeight; cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
  K = cv.height / VH; VW = cv.width / K;
}
fit(); addEventListener('resize', fit);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), lerp = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------- art ----------
const NAMES = ['cactusA', 'cactusB', 'barrel', 'sign', 'rock', 'bush', 'flag', 'pump', 'mesa', 'butte', 'cloud0', 'cloud1', 'cloud2', 'far', 'weed', 'weedmad', 'star', 'coin', 'spikes', 'can'];
const IMG: Record<string, HTMLImageElement> = {}, SHD: Record<string, HTMLCanvasElement> = {};
function load() {
  return Promise.all([loadGuy(), ...NAMES.map((n) => new Promise<void>((ok) => {
    const im = new Image(); im.onload = () => {
      IMG[n] = im; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d')!;
      x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#2a0f06'; x.fillRect(0, 0, c.width, c.height); SHD[n] = c; ok();
    }; im.onerror = () => ok(); im.src = 'layers/' + n + '.webp';
  }))]);
}

// ---------- depth ----------
const HERO_H = Number(Q.get('hh') ?? 70), GLASS_S = 2.3, GLASS_Y = 398, BACK_S = 0.82, FRONT_Y = 322, BACK_Y = 258;
// how big and how high things are at a depth (d below 0 is on the way to the glass)
function DP(d: number) { return d >= 0 ? { s: lerp(1, BACK_S, d), gy: lerp(FRONT_Y, BACK_Y, d) } : { s: lerp(1, GLASS_S, -d), gy: lerp(FRONT_Y, GLASS_Y, -d) }; }
const AX = () => VW * 0.4;
const sx = (d: number, x: number) => AX() + (x - game.cam) * DP(Math.max(0, d)).s;

// ---------- the level ----------
type Seg = { a: number; b: number; d0: number; d1: number; kind: 'path' | 'ramp' | 'bridge' | 'mover' | 'chute'; on: boolean; t: number };
type Foe = { d: number; x: number; a: number; b: number; v: number; dead: number; hop: number };
type Coin = { d: number; x: number; h: number; got: number };
type Rock = { x: number; d: number; y: number; vy: number; rot: number; gone: boolean };
const END = 5400, FLAG = 5250;
let SEGS: Seg[] = [], SPIKES: { d: number; x: number }[] = [], FOES: Foe[] = [], COINS: Coin[] = [], STARS: Coin[] = [], ROCKS: Rock[] = [];
let BRIDGE: Seg, MOVER: Seg; const LEVER = { x: 2180, on: 0 };
const segD = (s: Seg, x: number) => s.d0 + (s.d1 - s.d0) * clamp((x - s.a) / (s.b - s.a), 0, 1);
function buildLevel() {
  const S = (a: number, b: number, d0: number, d1 = d0, kind: Seg['kind'] = 'path', on = true): Seg => ({ a, b, d0, d1, kind, on, t: 0 });
  BRIDGE = S(2400, 2600, 0, 0, 'bridge', false); MOVER = S(3700, 3860, 0, 0, 'mover');
  SEGS = [
    S(-400, 1000, 0), S(1075, 1500, 0), S(700, 1500, 1),
    S(1500, 1700, 0, 1, 'ramp'), S(1700, 2300, 1), S(1900, 2400, 0), BRIDGE,
    S(2600, 3700, 0), S(2850, 3650, 1), S(3000, 3200, 0, 1, 'chute', false),
    MOVER, S(3860, 4500, 1), S(4500, 4700, 1, 0, 'ramp'), S(4700, 5800, 0),
  ];
  LEVER.on = 0;
  SPIKES = [{ d: 0, x: 520 }, { d: 1, x: 1150 }, { d: 0, x: 3300 }, { d: 0, x: 3350 }, { d: 0, x: 3400 }, { d: 1, x: 4180 }, ...[4860, 4910, 4960, 5010, 5060].map((x) => ({ d: 0, x }))];
  const foe = (d: number, a: number, b: number): Foe => ({ d, x: (a + b) / 2, a, b, v: 34, dead: 0, hop: Math.random() * 6 });
  FOES = [foe(0, 1160, 1420), foe(1, 1780, 2060), foe(1, 4260, 4460)];
  COINS = []; ROCKS = [];
  const row = (d: number, x: number, n: number, h = 26, arc = 0, dd = 0) => { for (let i = 0; i < n; i++) COINS.push({ d: d + dd * i, x: x + i * 34, h: h + arc * Math.sin(Math.PI * (i + 0.5) / n), got: 0 }); };
  row(0, 250, 5); row(0, 985, 3, 42, 24); row(1, 760, 5); row(0, 1530, 5, 26, 0, 0.17); row(1, 1790, 4, 60); row(0, 1960, 4); row(0, 2430, 5); row(0, 2660, 4, 58);
  row(1, 2880, 4); row(1, 3330, 3, 60); row(1, 3900, 4); row(1, 4530, 5, 26, 0, -0.17); row(0, 4720, 3); row(0, 5100, 4);
  STARS = [{ d: 1, x: 1330, h: 72, got: 0 }];
}
// the piece of ground under a spot, if there is one at that depth
function ground(x: number, d: number, tol = 0.14): Seg | null {
  let best: Seg | null = null, bd = tol;
  for (const s of SEGS) if (s.on && x >= s.a && x <= s.b) { const dd = Math.abs(segD(s, x) - d); if (dd <= bd) { bd = dd; best = s; } }
  return best;
}
function holeAt(d: number, x: number): [number, number] {
  let a = -1e9, b = 1e9;
  for (const s of SEGS) if (s.on && s.d0 === s.d1 && Math.abs(s.d0 - d) < 0.2) { if (s.b < x && s.b > a) a = s.b; if (s.a > x && s.a < b) b = s.a; }
  return [a, b];
}

// scenery: picture, x, depth factor, base y on screen, height
type Prop = { n: string; x: number; p: number; y: number; h: number; k: number; flip?: boolean };
const PROPS: Prop[] = [], FORE: Prop[] = [];
function buildScenery() {
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  PROPS.length = 0; FORE.length = 0;
  for (let x = 250; x < END * 0.2 + 900; x += 420 + rnd() * 260) PROPS.push({ n: rnd() < 0.6 ? 'mesa' : 'butte', x, p: 0.2, y: 203, h: 74 + rnd() * 30, k: rnd() * 9, flip: rnd() < 0.5 });
  for (let x = 120; x < END * 0.42 + 900; x += 230 + rnd() * 240) PROPS.push({ n: rnd() < 0.5 ? 'cactusA' : 'cactusB', x, p: 0.42, y: 216, h: 36 + rnd() * 16, k: rnd() * 9, flip: rnd() < 0.5 });
  // behind the back path: their feet are hidden by it
  for (let x = 60; x < END * 0.7 + 900; x += 320 + rnd() * 320) PROPS.push({ n: rnd() < 0.65 ? 'cactusA' : 'cactusB', x, p: 0.7, y: 262, h: 70 + rnd() * 24, k: rnd() * 9, flip: rnd() < 0.5 });
  for (let x = 300; x < END * 1.35 + 900; x += 700 + rnd() * 500) FORE.push({ n: rnd() < 0.5 ? 'rock' : 'bush', x, p: 1.35, y: 420, h: 46 + rnd() * 12, k: rnd() * 9 });
  PROPS.sort((a, b) => a.p - b.p);
}
// things that stand on a path: picture, x, depth, height
const STAND = [{ n: 'pump', x: 150, d: 0, h: 58 }, { n: 'sign', x: 1440, d: 0, h: 50 }, { n: 'barrel', x: 2280, d: 1, h: 30 }, { n: 'sign', x: 4640, d: 1, h: 44 }, { n: 'flag', x: FLAG, d: 0, h: 78 }, { n: 'barrel', x: 880, d: 1, h: 28 }];

// ---------- the little guy ----------
const hero = {
  d: 0, x: 60, y: 0, vx: 0, vy: 0, face: 1, yaw: 1.1, ground: true, seg: null as Seg | null, dist: 0, coyote: 0, jbuf: 0, squash: 0, landT: 0, air: 0,
  hop: null as null | { from: number; to: number; t: number; y0: number }, hopCool: 0,
  glass: null as null | { t: number; slide: number; v: number },
  hurt: 0, blink: 0, star: 0, fallen: false, safeX: 60, safeD: 0, lives: 3, idleT: 0, nod: 0, nodV: 0, tilt: 0, tiltV: 0, lastVx: 0, lastVy: 0,
};
const game = { state: 'title' as 'title' | 'play' | 'over' | 'win', t: 0, cam: 60, coins: 0, endT: 0, shake: 0, hint: '', hintT: 0, rockT: 0, did: { walk: false, jump: false, up: false, down: false, lever: false, glass: false } };
const input = { steer: 0 };
type Bit = { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; c: string; grav: number };
const bits: Bit[] = [];
const kisses: { x: number; y: number; t: number; len: number }[] = [];   // lip prints left on the glass (screen spots)

function reset() {
  buildLevel();
  Object.assign(hero, { d: 0, x: 60, y: 0, vx: 0, vy: 0, face: 1, ground: true, seg: null, dist: 0, hop: null, hopCool: 0, glass: null, hurt: 0, blink: 0, star: 0, fallen: false, safeX: 60, safeD: 0, lives: 3, landT: 0, idleT: 0 });
  const from = Number(Q.get('from')); if (from) { hero.x = hero.safeX = from; hero.d = hero.safeD = Q.get('d') === '1' ? 1 : 0; }
  if (Q.has('lever')) { LEVER.on = 1; BRIDGE.on = true; BRIDGE.t = 1; }
  Object.assign(game, { t: 0, cam: hero.x, coins: 0, endT: 0, shake: 0, rockT: 0 }); bits.length = 0; kisses.length = 0; clouds.length = 0; stinks.length = 0; words.length = 0;
}

// ---------- sound (a tiny synth) ----------
let AC: AudioContext | null = null;
function tone(f0: number, f1: number, d: number, type: OscillatorType = 'sine', vol = 0.12, delay = 0) {
  if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), v = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + 0.012); v.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(v).connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
}
function noise(d: number, vol: number, f: number, f1 = f, q = 0.8, delay = 0) {
  if (!AC) return; const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
  const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), v = AC.createGain(), t = AC.currentTime + delay; s.buffer = b; fl.type = 'bandpass'; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(fl).connect(v).connect(AC.destination); s.start(t);
}
// the jump: a raspy buzz chopped into flutters that slow down and sag in pitch, a little different every time
function fart() {
  if (!AC) return; const t = AC.currentTime, big = Math.random() < 0.3, d = (big ? 0.5 : 0.26) + Math.random() * 0.18, f = (big ? 52 : 68) + Math.random() * 40;
  const out = AC.createGain(), chop = AC.createGain(), lfo = AC.createOscillator(), ld = AC.createGain(), bp = AC.createBiquadFilter(), lp = AC.createBiquadFilter();
  out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.3, t + 0.015); out.gain.setValueAtTime(0.3, t + d * 0.6); out.gain.exponentialRampToValueAtTime(0.001, t + d);
  chop.gain.value = 0.55; lfo.type = 'square'; lfo.frequency.setValueAtTime(44 + Math.random() * 20, t); lfo.frequency.exponentialRampToValueAtTime(11 + Math.random() * 6, t + d); ld.gain.value = 0.45; lfo.connect(ld).connect(chop.gain);
  bp.type = 'bandpass'; bp.Q.value = 2.2; bp.frequency.setValueAtTime(420, t); bp.frequency.exponentialRampToValueAtTime(190, t + d); lp.type = 'lowpass'; lp.frequency.value = 1500;
  for (const [type, mul, vol] of [['sawtooth', 1, 0.8], ['square', 0.5, 0.5], ['sawtooth', 1.51, 0.3]] as [OscillatorType, number, number][]) {
    const o = AC.createOscillator(), v = AC.createGain(); o.type = type; v.gain.value = vol;
    o.frequency.setValueAtTime(f * mul * 1.5, t); o.frequency.exponentialRampToValueAtTime(f * mul * (0.62 + Math.random() * 0.2), t + d); o.connect(v).connect(bp); o.start(t); o.stop(t + d + 0.03);
  }
  const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let k = 0; k < n; k++) a[k] = Math.random() * 2 - 1;
  const ns = AC.createBufferSource(), nv = AC.createGain(); ns.buffer = b; nv.gain.value = 0.5; ns.connect(nv).connect(bp); ns.start(t);
  bp.connect(lp).connect(chop).connect(out).connect(AC.destination); lfo.start(t); lfo.stop(t + d + 0.03);
  if (Math.random() < 0.35) tone(330 + Math.random() * 200, 700 + Math.random() * 300, 0.09, 'sine', 0.07, d - 0.02);   // the little squeak at the end
}
// what you see of it: a rolling green cloud, a burst, wavy stink lines and a comic word
const WORDS = ['PFFT!', 'BRAAP!', 'TOOT!', 'PARP!', 'FRRRT!', 'POOT!'];
const clouds: { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; k: number }[] = [];
const stinks: { x: number; y: number; t: number; k: number }[] = [];
const words: { x: number; y: number; t: number; w: string; rot: number }[] = [];
function fartFx(x: number, y: number, s: number, face: number) {
  for (let i = 0; i < 9; i++) clouds.push({ x: x - face * (6 + Math.random() * 10) * s, y: y + (Math.random() - 0.5) * 10 * s, vx: -face * (20 + Math.random() * 70) * s, vy: (Math.random() - 0.6) * 40 * s, t: -i * 0.015, life: 0.8 + Math.random() * 0.6, r: (7 + Math.random() * 7) * s, k: Math.random() * 9 });
  for (let i = 0; i < 8; i++) { const a = Math.PI * (face > 0 ? 0.75 + Math.random() * 0.5 : -0.25 + Math.random() * 0.5), v = (120 + Math.random() * 120) * s; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, t: 0, life: 0.25 + Math.random() * 0.2, r: (1.5 + Math.random() * 2) * s, c: '#e6f08a', grav: 60 }); }
  for (let i = 0; i < 3; i++) stinks.push({ x: x - face * (10 + i * 9) * s, y: y - 4 * s, t: -0.15 - i * 0.12, k: Math.random() * 9 });
  words.push({ x: x - face * 26 * s, y: y - 22 * s, t: 0, w: WORDS[Math.floor(Math.random() * WORDS.length)], rot: (Math.random() - 0.5) * 0.5 });
}
const sfx = {
  land: () => noise(0.09, 0.12, 300, 120),
  hop: (up: boolean) => { noise(0.42, 0.1, up ? 500 : 1600, up ? 1800 : 400); tone(up ? 240 : 520, up ? 620 : 220, 0.4, 'triangle', 0.05); },
  thud: () => { noise(0.14, 0.2, 180, 70); tone(120, 60, 0.16, 'sine', 0.16); },
  coin: () => { tone(988, 988, 0.07, 'square', 0.04); tone(1319, 1319, 0.22, 'square', 0.04, 0.07); },
  star: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.09, i * 0.07)),
  hurt: () => { tone(320, 90, 0.3, 'sawtooth', 0.09); noise(0.12, 0.12, 900, 300); },
  stomp: () => { tone(200, 500, 0.12, 'square', 0.06); noise(0.1, 0.14, 500, 200); },
  fall: () => tone(700, 110, 0.6, 'sine', 0.1), win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.1, i * 0.11)),
  smooch: () => { noise(0.07, 0.3, 2400, 600, 2); tone(160, 90, 0.12, 'sine', 0.22, 0.02); noise(0.2, 0.08, 500, 300, 4, 0.05); },      // lips hit the glass
  pop: () => { tone(260, 900, 0.07, 'sine', 0.22); noise(0.05, 0.2, 1800, 3200, 3, 0.05); },                                        // lips come off
  squeak: () => { const f = 900 + Math.random() * 500; tone(f, f * (0.75 + Math.random() * 0.4), 0.13, 'sawtooth', 0.035); },          // lips dragging down the glass
  lever: () => { noise(0.05, 0.2, 1200, 600, 3); tone(180, 120, 0.12, 'square', 0.08, 0.03); },
  creak: () => { for (let i = 0; i < 7; i++) tone(140 + i * 12, 110 + i * 10, 0.12, 'sawtooth', 0.04, i * 0.13); },
  slam: () => { noise(0.2, 0.3, 160, 60); tone(90, 45, 0.25, 'sine', 0.22); },
  rumble: () => noise(0.5, 0.09, 90, 60, 1.2),
};

// ---------- moves ----------
function jump() {
  if (game.state !== 'play' || hero.fallen) return;
  if (hero.glass) { hopTo(1); return; }   // on the glass a tap jumps him back in
  if (!hero.hop) hero.jbuf = 0.13;
}
function hopTo(dir: number) {
  const H = hero; if (game.state !== 'play' || H.hop || H.fallen || H.hopCool > 0 || H.y < -2) return;
  const from = H.glass ? -1 : Math.round(H.d), to = from + dir;
  if (to > 1 || to < -1 || (!H.glass && Math.abs(H.d - from) > 0.3)) { H.squash = 0.5; return; }
  if (to >= 0 && from >= 0) H.x = game.cam + (H.x - game.cam) * DP(from).s / DP(to).s;   // same spot on the screen is a different x on the other path
  H.hop = { from, to, t: 0, y0: H.glass ? 0 : H.y }; H.vy = 0; H.ground = false; H.seg = null; H.hopCool = 0.25; H.idleT = 0;
  if (H.glass) { sfx.pop(); H.glass = null; } else sfx.hop(dir > 0);
  if (to === 1) game.did.up = true; if (to === 0 && from === 1) game.did.down = true; if (to === -1) game.did.glass = true;
}
function puff(x: number, y: number, n: number, c = 'rgba(255,236,200,', r = 5, sp = 40) {
  for (let i = 0; i < n; i++) { const a = Math.PI * (1 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * sp * (0.4 + Math.random()), vy: Math.sin(a) * sp * 0.5 * Math.random(), t: 0, life: 0.35 + Math.random() * 0.3, r: r * (0.6 + Math.random() * 0.8), c, grav: -20 }); }
}
function spark(x: number, y: number, n: number, c: string) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 50 + Math.random() * 90; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: 0.4 + Math.random() * 0.3, r: 2 + Math.random() * 2.5, c, grav: 220 }); }
}
const HOP_T = 0.7, WIND = 0.14;
// where he is on the screen: x and y of his feet, how big, and the ground line under him
function heroScreen() {
  const H = hero;
  if (H.hop) {
    const h = H.hop, u = clamp((h.t - WIND) / (1 - WIND), 0, 1), e = smooth(u), d = lerp(h.from, h.to, e), P = DP(d), arc = Math.sin(Math.PI * u) * (h.from < 0 || h.to < 0 ? 26 : 46);
    return { x: AX() + (H.x - game.cam) * DP(Math.max(0, h.to)).s, y: P.gy - (h.y0 * (1 - e) + arc) * P.s, s: P.s, gy: P.gy, d, u };
  }
  if (H.glass) return { x: AX() + (H.x - game.cam), y: GLASS_Y + H.glass.slide * GLASS_S, s: GLASS_S, gy: GLASS_Y, d: -1, u: 0 };
  const P = DP(H.d); return { x: AX() + (H.x - game.cam) * P.s, y: P.gy - H.y * P.s, s: P.s, gy: P.gy, d: H.d, u: 0 };
}
function damage(fell = false) {
  if (hero.blink > 0 && !fell) return;
  hero.lives--; game.shake = 0.3; sfx.hurt();
  if (hero.lives <= 0) { game.state = 'over'; game.endT = 0; hero.vx = 0; hero.glass = null; return; }
  hero.blink = 1.6; if (!fell) { hero.hurt = 0.5; hero.vy = 230; hero.vx = -hero.face * 110; hero.ground = false; hero.seg = null; }
}
function respawn() { const H = hero; H.d = H.safeD; H.x = H.safeX; H.y = 90; H.vy = 0; H.vx = 0; H.ground = false; H.seg = null; H.glass = null; H.hop = null; }

function update(dt: number) {
  game.t += dt; game.shake = Math.max(0, game.shake - dt); game.hintT += dt;
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.grav * dt; if (b.t > b.life) bits.splice(i, 1); }
  for (let i = clouds.length - 1; i >= 0; i--) { const c = clouds[i]; c.t += dt; if (c.t > 0) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 1 - 2.6 * dt; c.vy = c.vy * (1 - 2 * dt) - 14 * dt; } if (c.t > c.life) clouds.splice(i, 1); }
  for (let i = stinks.length - 1; i >= 0; i--) { stinks[i].t += dt; stinks[i].y -= 26 * dt; if (stinks[i].t > 1.1) stinks.splice(i, 1); }
  for (let i = words.length - 1; i >= 0; i--) { words[i].t += dt; words[i].y -= 22 * dt; if (words[i].t > 0.8) words.splice(i, 1); }
  for (let i = kisses.length - 1; i >= 0; i--) { kisses[i].t += dt; if (kisses[i].t > 4) kisses.splice(i, 1); }
  for (const f of FOES) { if (f.dead) { f.dead += dt; continue; } f.x += f.v * dt; f.hop += dt; if (f.x > f.b) { f.x = f.b; f.v = -Math.abs(f.v); } if (f.x < f.a) { f.x = f.a; f.v = Math.abs(f.v); } }
  // the sliding piece of path: waits at the front, rides back, waits, rides forward
  { const c = game.t % 6.4, md = c < 1.3 ? 0 : c < 3.2 ? smooth((c - 1.3) / 1.9) : c < 4.5 ? 1 : 1 - smooth((c - 4.5) / 1.9); MOVER.d0 = MOVER.d1 = md; }
  if (LEVER.on && BRIDGE.t < 1) { BRIDGE.t = Math.min(1, BRIDGE.t + dt / 1.1); if (BRIDGE.t >= 1) { BRIDGE.on = true; sfx.slam(); game.shake = 0.2; puff(sx(0, 2400), FRONT_Y, 10, 'rgba(255,236,200,', 6, 70); } }
  if (game.state === 'title') return;
  const H = hero;
  // boulders: out of the mine on the back path, down the chute, along the front path and off the broken end
  if (H.x > 2350 && H.x < 3850) { game.rockT -= dt; if (game.rockT <= 0) { game.rockT = 3.6; ROCKS.push({ x: 3640, d: 1, y: 0, vy: 0, rot: 0, gone: false }); sfx.rumble(); } }
  for (const r of ROCKS) {
    const v = 112 * dt; r.x -= v; r.rot -= v / 20;
    if (r.x > 3200) r.d = 1; else if (r.x > 3000) r.d = (r.x - 3000) / 200; else r.d = 0;
    if (r.x < 2600 && !BRIDGE.on || r.x < 2400) { r.vy += 700 * dt; r.y -= r.vy * dt; if (r.y < -200) r.gone = true; }
    if (game.state === 'play' && !H.hop && !H.glass && !H.fallen && Math.abs(r.x - H.x) < 30 && Math.abs(r.d - H.d) < 0.3 && H.y < 40 && r.y > -20) {
      if (H.star > 0) { r.gone = true; sfx.stomp(); spark(sx(r.d, r.x), DP(r.d).gy - 20, 14, '#b9a58c'); } else damage();
    }
  }
  ROCKS = ROCKS.filter((r) => !r.gone);

  if (game.state === 'over' || game.state === 'win') { game.endT += dt; H.vx *= 0.9; }
  H.hopCool = Math.max(0, H.hopCool - dt); H.blink = Math.max(0, H.blink - dt); H.hurt = Math.max(0, H.hurt - dt); H.star = Math.max(0, H.star - dt);
  H.squash = Math.max(0, H.squash - dt * 4); H.landT = Math.max(0, H.landT - dt); H.jbuf = Math.max(0, H.jbuf - dt); H.coyote = Math.max(0, H.coyote - dt); H.idleT += dt;

  // steering
  const can = game.state === 'play' && !H.fallen && H.hurt <= 0, want = can ? input.steer : 0, top = H.glass ? 95 : 150;
  if (H.hurt <= 0) { const acc = (H.ground || H.glass ? 1100 : 700) * dt, tv = want * top; H.vx += clamp(tv - H.vx, -acc, acc); }
  if (Math.abs(want) > 0.2) { H.face = Math.sign(want); game.did.walk = true; H.idleT = 0; }

  if (game.state === 'over') { if (H.y > 0) { H.vy -= 900 * dt; H.y = Math.max(0, H.y + H.vy * dt); } H.hop = null; H.fallen = false; }
  else if (H.hop) {
    const h = H.hop; h.t += dt / HOP_T; H.x += H.vx * 0.85 * dt;
    if (h.t >= 1) {
      H.hop = null; H.y = 0; H.vy = 0;
      if (h.to < 0) { H.glass = { t: 0, slide: 0, v: 0 }; H.vx = 0; sfx.smooch(); game.shake = 0.14; const p = heroScreen(); kisses.push({ x: p.x, y: p.y - HERO_H * 0.63 * GLASS_S, t: 0, len: 0 }); }
      else {
        H.d = h.to; const s = ground(H.x, H.d, 0.16);
        if (s) { H.seg = s; H.d = segD(s, H.x); H.ground = true; H.landT = 0.14; H.squash = 1; sfx.thud(); game.shake = 0.12; const P = DP(H.d); puff(AX() + (H.x - game.cam) * P.s, P.gy, 9, 'rgba(255,236,200,', 6 * P.s, 70 * P.s); }
        else H.ground = false;
      }
    }
  } else if (H.glass) {
    const G = H.glass; G.t += dt; H.x += H.vx * dt;
    if (G.t > 1) {   // the lips let go, slowly at first
      G.v += 46 * dt; G.slide += G.v * dt; if (game.t % 0.16 < dt) sfx.squeak();
      const k = kisses[kisses.length - 1]; if (k) k.len = G.slide * GLASS_S;
      if (G.slide > 62) { H.glass = null; H.fallen = true; H.y = -60; sfx.fall(); }
    }
  } else {
    if (H.jbuf > 0 && (H.ground || H.coyote > 0) && H.y >= 0) {
      H.vy = 335; H.ground = false; H.seg = null; H.jbuf = 0; H.coyote = 0; H.squash = -0.6; H.air = 0; fart(); game.did.jump = true; H.idleT = 0;
      const p = heroScreen(); fartFx(p.x - H.face * 9 * p.s, p.y - 16 * p.s, p.s, H.face); game.shake = Math.max(game.shake, 0.07);
    }
    const px = H.x, py = H.y; H.x += H.vx * dt;
    if (H.ground) {
      H.dist += Math.abs(H.vx) * dt;
      if (Math.abs(H.vx) > 90 && game.t % 0.13 < dt) { const p = heroScreen(); bits.push({ x: p.x - H.face * 8 * p.s, y: p.gy + 1, vx: -H.face * (10 + Math.random() * 25), vy: -8 - Math.random() * 14, t: 0, life: 0.4 + Math.random() * 0.25, r: (2.5 + Math.random() * 2.5) * p.s, c: 'rgba(255,232,190,', grav: -8 }); }
      const s = H.seg && H.seg.on && H.x >= H.seg.a && H.x <= H.seg.b ? H.seg : ground(H.x, H.d, 0.2);
      if (!s) { H.ground = false; H.seg = null; H.coyote = 0.09; H.vy = 0; H.air = 0.3; }
      else {
        H.seg = s; H.d = segD(s, H.x);
        if (s.kind === 'path' && Math.abs(H.vx) > 20 && H.x - s.a > 30 && s.b - H.x > 30 && !SPIKES.some((k) => k.d === s.d0 && Math.abs(k.x - H.x) < 70)) { H.safeX = H.x; H.safeD = s.d0; }
      }
    } else {
      H.air += dt; H.vy -= 900 * dt; H.y += H.vy * dt;
      if (H.y <= 0 && py >= 0 && H.vy <= 0) { const s = ground(H.x, H.d, 0.16); if (s) { H.seg = s; H.d = segD(s, H.x); H.y = 0; H.vy = 0; H.ground = true; H.squash = 0.8; H.landT = 0.1; sfx.land(); const p = heroScreen(); puff(p.x, p.gy, 5, 'rgba(255,236,200,', 4 * p.s); } }
      if (H.y < -3) {   // down a hole: keep him between its walls
        const [a, b] = holeAt(Math.round(H.d), px); H.x = clamp(H.x, a + 10, b - 10); if (!H.fallen) { H.fallen = true; sfx.fall(); }
      }
    }
    // things on his path
    if (game.state === 'play' && !H.fallen) {
      const near = (d: number) => Math.abs(d - H.d) < 0.25;
      for (const s of SPIKES) if (near(s.d) && Math.abs(s.x - H.x) < 22 && H.y < 12 && H.y > -2 && H.star <= 0) damage();
      for (const f of FOES) {
        if (!near(f.d) || f.dead) continue;
        if (Math.abs(f.x - H.x) < 26 && H.y < 30 && H.y > -2) {
          if (H.star > 0 || (H.vy < -20 && H.y > 10)) { f.dead = 0.001; sfx.stomp(); spark(sx(f.d, f.x), DP(f.d).gy - 14, 12, '#c98a3c'); if (H.star <= 0) { H.vy = 300; H.y += 2; } game.shake = 0.1; }
          else damage();
        }
      }
      for (const c of COINS) if (!c.got && Math.abs(c.d - H.d) < 0.3 && Math.abs(c.x - H.x) < 20 && Math.abs(c.h - (H.y + 28)) < 36) { c.got = 0.001; game.coins++; sfx.coin(); spark(sx(c.d, c.x), DP(c.d).gy - c.h * DP(c.d).s, 6, '#ffe08a'); }
      for (const c of STARS) if (!c.got && near(c.d) && Math.abs(c.x - H.x) < 26 && Math.abs(c.h - (H.y + 28)) < 46) { c.got = 0.001; H.star = 7; sfx.star(); spark(sx(c.d, c.x), DP(c.d).gy - c.h * DP(c.d).s, 22, '#fff2a8'); }
      if (!LEVER.on && near(1) && Math.abs(H.x - LEVER.x) < 24 && H.y < 30) { LEVER.on = 0.001; game.did.lever = true; sfx.lever(); sfx.creak(); }
      if (H.d < 0.2 && H.x > FLAG - 10) { game.state = 'win'; game.endT = 0; sfx.win(); }
    }
  }
  // fallen (down a hole or slid off the glass): drop out of sight, lose a heart, come back at the last safe spot
  if (H.fallen && !H.glass && !H.hop) {
    if (H.ground) H.fallen = false;
    else if (H.y < -190) { H.fallen = false; damage(true); if (game.state === 'play') respawn(); else { H.y = 0; H.x = H.safeX; H.d = H.safeD; } }
  }
  if (LEVER.on && LEVER.on < 1) LEVER.on = Math.min(1, LEVER.on + dt * 4);
  for (const c of COINS) if (c.got) c.got += dt; for (const c of STARS) if (c.got) c.got += dt;
  if (H.star > 0 && game.t % 0.06 < dt) { const p = heroScreen(); spark(p.x + (Math.random() - 0.5) * 20 * p.s, p.y - Math.random() * 55 * p.s, 1, '#fff2a8'); }
  if (H.x < -150) H.x = -150;
  // the big head bobbles on a spring: it lags behind every start, stop, jump and landing
  { const ax = (H.vx - H.lastVx) / Math.max(dt, 0.001), ay = (H.vy - H.lastVy) / Math.max(dt, 0.001); H.lastVx = H.vx; H.lastVy = H.vy;
    H.nodV += (-H.nod * 150 - H.nodV * 9 + clamp(ay, -3000, 3000) * 0.0045 + clamp(ax * H.face, -2500, 2500) * -0.006) * dt; H.nod = clamp(H.nod + H.nodV * dt, -0.6, 0.6);
    H.tiltV += (-H.tilt * 130 - H.tiltV * 7 + (Math.random() - 0.5) * (Math.abs(H.vx) > 20 ? 6 : 0)) * dt; H.tilt = clamp(H.tilt + H.tiltV * dt, -0.4, 0.4); }
  // which way he is turned: sideways to run, to the camera on the glass and when he stands a while
  { const hp = H.hop; let ty = H.face * (Math.abs(H.vx) > 18 || !H.ground ? 1.25 : H.idleT > 1.2 ? 0.45 : 0.95);
    if (H.glass || game.state === 'over') ty = 0; if (game.state === 'win') ty = 0.2; if (hp) ty = H.face * 0.5;
    H.yaw += (ty - H.yaw) * Math.min(1, dt * (hp ? 16 : 9)); }
  // camera: a little ahead of where he faces
  const tc = clamp(H.x + H.face * 46, 40, FLAG + 80); game.cam += (tc - game.cam) * Math.min(1, dt * 3.2);
  let hint = '';
  if (game.state === 'play' && !H.glass) {
    const f = H.d < 0.3, bk = H.d > 0.7;
    if (!game.did.walk) hint = 'walk'; else if (!game.did.jump && f && H.x > 330 && H.x < 1000) hint = 'jump';
    else if (!game.did.up && f && H.x > 1090 && H.x < 1500) hint = 'up'; else if (!game.did.lever && bk && H.x > 1900 && H.x < 2160) hint = 'lever';
    else if (!game.did.down && bk && LEVER.on && H.x > 2100 && H.x < 2300) hint = 'down'; else if (!game.did.glass && f && H.x > 4705 && H.x < 4850) hint = 'glass';
  } else if (H.glass && H.glass.t > 0.6) hint = 'back';
  if (hint !== game.hint) { game.hint = hint; game.hintT = 0; }
}

// ---------- drawing ----------
function heroPose(): Pose {
  const H = hero, loop = (n: string, t: number) => ((t % DUR[n]) + DUR[n]) % DUR[n];
  const bob = { yaw: H.yaw, nod: H.nod, tilt: H.tilt };
  if (game.state === 'over') return { a: 'knock', ta: Math.min(DUR.knock - 0.05, game.endT * 1.2), ...bob };
  if (game.state === 'win') return { a: 'cheer', ta: loop('cheer', game.endT), ...bob };
  if (H.hop) {
    // a real flip: a back flip to go further in, the same flip run backwards (a front flip) to come out toward you
    const h = H.hop, inn = h.to > h.from, u = clamp(h.t, 0, 1), t = inn ? lerp(FLIP0, FLIP1, u) : lerp(FLIP1, FLIP0, u);
    return { a: 'backflip', ta: t, ...bob, big: h.from < 0 || h.to < 0 };
  }
  if (H.glass) return { a: 'open', ta: OPEN_T, yaw: 0, nod: -0.12 + Math.sin(game.t * 9) * (H.glass.t > 1 ? 0.03 : 0), tilt: Math.sin(game.t * 2.3) * 0.05 + H.vx * 0.002, big: true };
  if (H.fallen) return { a: 'flyup', ta: loop('flyup', game.t * 1.5), ...bob };
  if (H.hurt > 0) return { a: 'hit', ta: clamp((0.5 - H.hurt) * 2, 0, DUR.hit - 0.05), ...bob };
  if (!H.ground) { const k = Number(Q.get('tk') ?? -1); return { a: 'idle', ta: 0.2, ...bob, tuck: k >= 0 ? k : smooth(H.air / 0.12) * (1 - smooth((H.air - 0.52) / 0.2)) }; }
  const sp = Math.abs(H.vx) / 150;
  if (sp > 0.12) return { a: 'idle', ta: loop('idle', game.t), b: 'run', tb: loop('run', H.dist / 62 * DUR.run), mix: clamp(sp * 1.6, 0, 1), ...bob };
  if (H.idleT > 6 && (H.idleT - 6) % 14 < DUR.scratch) return { a: 'scratch', ta: (H.idleT - 6) % 14, ...bob };
  return { a: 'idle', ta: loop('idle', game.t), ...bob };
}
const FLIP0 = Number(Q.get('f0') ?? 0.42), FLIP1 = Number(Q.get('f1') ?? 1.62), OPEN_T = Number(Q.get('ot') ?? 1.02);
function sprite(n: string, x: number, y: number, h: number, flip = false, rot = 0, shadow = 0, ax = 0.5, ay = 1) {
  const im = IMG[n]; if (!im) return; const w = h * im.width / im.height;
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1);
  if (shadow) { g.globalAlpha *= 0.28; g.drawImage(SHD[n], -w * ax + shadow, -h * ay + shadow * 0.7, w, h); g.globalAlpha /= 0.28; }
  g.drawImage(im, -w * ax, -h * ay, w, h); g.restore();
}
function drawHero() {
  const H = hero, p = heroScreen();
  if (H.blink > 0 && game.state === 'play' && Math.floor(game.t * 14) % 2 === 0 && !H.hop && !H.glass) return;
  if (!H.glass && H.y > -3 && p.d >= 0) { const air = Math.max(0, (p.gy - p.y) / p.s); g.fillStyle = 'rgba(40,14,4,' + (0.3 / (1 + air * 0.012)) + ')'; g.beginPath(); g.ellipse(p.x, p.gy + 3 * p.s, (17 + air * 0.05) * p.s, 5 * p.s, 0, 0, 6.283); g.fill(); }
  const c = drawGuy(heroPose()), size = HERO_H * VIEW * p.s, sq = H.squash > 0 ? 0.2 * H.squash : H.squash * 0.18;
  g.save(); g.translate(p.x, p.y); g.scale(1 + sq * 0.5, 1 - sq * 0.5);
  g.drawImage(c, -size / 2, -size * FEET, size, size); g.restore();
}
// a plank between two spots, each given as x and depth: top face, front face and broken ends
function plank(a: number, da: number, b: number, db: number, o: { front?: boolean; thick?: number; legs?: boolean; tint?: number } = {}) {
  const A = DP(da), B = DP(db), x0 = sx(da, a), x1 = sx(db, b); if (Math.max(x0, x1) < -60 || Math.min(x0, x1) > VW + 60) return;
  const y0 = A.gy, y1 = B.gy, s0 = A.s, s1 = B.s, th = o.thick ?? 34, front = !!o.front, back = da > 0.5 && db > 0.5;
  const f0 = front ? 430 : y0 + (10 + th) * s0, f1 = front ? 430 : y1 + (10 + th) * s1;
  if (!front && !o.legs) { const sh = g.createLinearGradient(0, Math.min(f0, f1), 0, Math.max(f0, f1) + 40); sh.addColorStop(0, 'rgba(50,18,6,.45)'); sh.addColorStop(1, 'rgba(50,18,6,0)'); g.fillStyle = sh; g.beginPath(); g.moveTo(x0, f0); g.lineTo(x1, f1); g.lineTo(x1, f1 + 40); g.lineTo(x0, f0 + 40); g.fill(); }
  if (o.legs) { g.strokeStyle = '#6a3716'; g.lineWidth = 5; g.beginPath(); for (const t of [0.12, 0.5, 0.88]) { const x = lerp(x0, x1, t), y = lerp(y0, y1, t) + 12; g.moveTo(x, y); g.lineTo(x, y + 70); } g.stroke(); }
  const fg = g.createLinearGradient(0, Math.min(y0, y1), 0, front ? 400 : Math.max(f0, f1)); fg.addColorStop(0, back ? '#b9713a' : '#c8661c'); fg.addColorStop(1, back ? '#8a4a26' : '#5e2410');
  const z0 = 7 * s0, z1 = 7 * s1;
  g.fillStyle = fg; g.beginPath(); g.moveTo(x0, y0 + 10 * s0); g.lineTo(x1, y1 + 10 * s1);
  for (let i = 1; i <= 4; i++) g.lineTo(x1 - ((i % 2) ? z1 : 0), lerp(y1 + 10 * s1, f1, i / 4));
  for (let i = 4; i >= 0; i--) g.lineTo(x0 + ((i % 2) ? z0 : 0), lerp(y0 + 10 * s0, f0, i / 4));
  g.closePath(); g.fill();
  const tg = g.createLinearGradient(0, Math.min(y0, y1) - 6, 0, Math.max(y0, y1) + 10); tg.addColorStop(0, back ? '#ffdca0' : '#ffc35c'); tg.addColorStop(1, back ? '#eeb06a' : '#f09a2e');
  g.fillStyle = tg; g.beginPath(); g.moveTo(x0 + 5 * s0, y0 - 6 * s0); g.lineTo(x1 - 5 * s1, y1 - 6 * s1); g.lineTo(x1, y1 + 10 * s1); g.lineTo(x0, y0 + 10 * s0); g.closePath(); g.fill();
  if (o.tint) { g.fillStyle = `rgba(90,40,10,${o.tint})`; g.fill(); }
  g.strokeStyle = 'rgba(120,50,10,.26)'; g.lineWidth = 1.2; g.beginPath();
  for (let x = Math.ceil(a / 60) * 60; x < b; x += 60) { const t = (x - a) / (b - a), px = lerp(x0, x1, t), py = lerp(y0, y1, t), s = lerp(s0, s1, t); if (px > Math.min(x0, x1) + 6 && px < Math.max(x0, x1) - 6) { g.moveTo(px + 3 * s, py - 6 * s); g.lineTo(px, py + 10 * s); g.lineTo(px, py + 22 * s); } }
  g.moveTo(x0, y0 + 10 * s0); g.lineTo(x1, y1 + 10 * s1); g.stroke();
  g.strokeStyle = 'rgba(255,240,200,.55)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x0 + 5 * s0, y0 - 6 * s0); g.lineTo(x1 - 5 * s1, y1 - 6 * s1); g.stroke();
  if (!o.legs && !o.thick) for (let x = Math.ceil((a + 12) / 47) * 47; x < b - 12; x += 47) {   // pebbles and dry grass along the top
    const t = (x - a) / (b - a), px = lerp(x0, x1, t), py = lerp(y0, y1, t), s = lerp(s0, s1, t), h = (x * 7919) % 5; if (px < -10 || px > VW + 10) continue;
    if (h < 2) { g.fillStyle = 'rgba(120,60,20,.45)'; g.beginPath(); g.ellipse(px, py + 3 * s, 3.2 * s, 1.6 * s, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,236,190,.5)'; g.beginPath(); g.ellipse(px - 0.6 * s, py + 2.4 * s, 1.6 * s, 0.7 * s, 0, 0, 6.283); g.fill(); }
    else if (h === 2) { g.strokeStyle = 'rgba(150,120,40,.8)'; g.lineWidth = 1.1 * s; g.beginPath(); for (let k = -2; k <= 2; k++) { g.moveTo(px, py - 5 * s); g.lineTo(px + k * 2.6 * s + Math.sin(game.t * 2 + x) * 0.8, py - (12 - Math.abs(k) * 2) * s); } g.stroke(); }
  }
}
function drawSeg(s: Seg) {
  if (s.kind === 'path') plank(s.a, s.d0, s.b, s.d1, { front: s.d0 === 0 });
  else if (s.kind === 'ramp') plank(s.a, s.d0, s.b, s.d1, { thick: 4, legs: true });
  else if (s.kind === 'chute') plank(s.a, s.d0, s.b, s.d1, { thick: 4, legs: true, tint: 0.3 });
  else if (s.kind === 'mover') {   // rails across the gap, wheels under the piece
    const xa = sx(0, s.a), xb = sx(0, s.b), xa1 = sx(1, s.a), xb1 = sx(1, s.b);
    g.strokeStyle = '#3a2a1e'; g.lineWidth = 6; g.beginPath(); for (const t of [0.2, 0.8]) { g.moveTo(lerp(xa, xb, t), FRONT_Y + 30); g.lineTo(lerp(xa1, xb1, t), BACK_Y + 26); } g.stroke();
    g.strokeStyle = '#b8a890'; g.lineWidth = 2; g.stroke();
    plank(s.a, s.d0, s.b, s.d1, { thick: 6 });
    const P = DP(s.d0); g.fillStyle = '#3a2a1e'; for (const t of [0.2, 0.8]) { g.beginPath(); g.arc(lerp(sx(s.d0, s.a), sx(s.d0, s.b), t), P.gy + 22 * P.s, 7 * P.s, 0, 6.283); g.fill(); }
  } else if (s.kind === 'bridge') {   // hinged at the far end, held up by a rope until the lever is pulled
    const hx = sx(0, s.b), ang = (1 - smooth(s.t)) * 1.25, len = (s.b - s.a);
    g.save(); g.translate(hx, FRONT_Y); g.rotate(ang);
    g.fillStyle = '#8a4a1c'; g.fillRect(-len, 2, len, 9); const tg = g.createLinearGradient(0, -6, 0, 4); tg.addColorStop(0, '#ffc35c'); tg.addColorStop(1, '#f09a2e'); g.fillStyle = tg; g.fillRect(-len, -6, len, 9);
    g.strokeStyle = 'rgba(120,50,10,.4)'; g.lineWidth = 1.2; g.beginPath(); for (let x = -len + 20; x < 0; x += 20) { g.moveTo(x, -6); g.lineTo(x, 11); } g.stroke(); g.restore();
    g.strokeStyle = '#6a3716'; g.lineWidth = 6; g.beginPath(); g.moveTo(hx + 6, FRONT_Y + 8); g.lineTo(hx + 6, FRONT_Y - 110); g.stroke();
    g.strokeStyle = '#d9c9a0'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hx + 6, FRONT_Y - 108); g.lineTo(hx - Math.cos(ang) * len * 0.8, FRONT_Y - Math.sin(ang) * len * 0.8 - 4); g.stroke();
  }
}
function drawThings(lo: number, hi: number) {   // everything that stands at a depth between lo and hi
  const inR = (d: number) => d >= lo && d < hi, H = hero;
  for (const p of STAND) if (inR(p.d)) { const P = DP(p.d); sprite(p.n, sx(p.d, p.x), P.gy + 2 * P.s, p.h * P.s, false, Math.sin(game.t * 0.8 + p.x) * 0.012, 3 * P.s); }
  if (inR(1)) {   // the lever, and the mine the boulders roll out of
    const P = DP(1), x = sx(1, LEVER.x), a = lerp(-0.6, 0.6, smooth(LEVER.on));
    g.fillStyle = '#6a3716'; g.beginPath(); g.ellipse(x, P.gy + 2, 18, 10, 0, Math.PI, 0); g.fill();
    g.save(); g.translate(x, P.gy - 2); g.rotate(a); g.strokeStyle = '#8a5a2c'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -44); g.stroke(); g.fillStyle = LEVER.on ? '#4cc934' : '#e8404a'; g.strokeStyle = '#3a1c10'; g.lineWidth = 2; g.beginPath(); g.arc(0, -46, 9, 0, 6.283); g.fill(); g.stroke(); g.restore(); g.lineCap = 'butt';
    const mx = sx(1, 3650); g.fillStyle = '#6a3716'; g.fillRect(mx - 6, P.gy - 62, 60, 66); g.fillStyle = '#20100a'; g.beginPath(); g.moveTo(mx, P.gy + 4); g.lineTo(mx, P.gy - 34); g.arc(mx + 24, P.gy - 34, 24, Math.PI, 0); g.lineTo(mx + 48, P.gy + 4); g.fill();
    g.strokeStyle = '#a8703a'; g.lineWidth = 5; g.beginPath(); g.moveTo(mx - 3, P.gy + 4); g.lineTo(mx - 3, P.gy - 60); g.lineTo(mx + 51, P.gy - 60); g.lineTo(mx + 51, P.gy + 4); g.stroke();
  }
  for (const k of SPIKES) if (inR(k.d)) { const P = DP(k.d); sprite('spikes', sx(k.d, k.x), P.gy + 9 * P.s, 34 * P.s, false, 0, 2 * P.s); }
  for (const c of COINS) if (inR(c.d) && c.got < 0.3) { const P = DP(c.d), y = P.gy - (c.h + Math.sin(game.t * 3 + c.x) * 2 + c.got * 120) * P.s; g.globalAlpha = 1 - c.got / 0.3; const w = Math.cos(game.t * 3.2 + c.x * 0.05); g.save(); g.translate(sx(c.d, c.x), y); g.scale(0.35 + 0.65 * Math.abs(w), 1); sprite('coin', 0, 0, 21 * P.s, false, 0, 0, 0.5, 0.5); g.restore(); const gl = (game.t * 0.9 + c.x * 0.013) % 2.2; if (gl < 0.3 && !c.got) { const q = Math.sin(gl / 0.3 * Math.PI) * 6 * P.s, cx = sx(c.d, c.x) + 4 * P.s, cy = y - 5 * P.s; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx - q, cy); g.lineTo(cx + q, cy); g.moveTo(cx, cy - q); g.lineTo(cx, cy + q); g.stroke(); } g.globalAlpha = 1; }
  for (const c of STARS) if (inR(c.d) && c.got < 0.3) { const P = DP(c.d), x = sx(c.d, c.x), y = P.gy - (c.h + Math.sin(game.t * 2.4) * 5) * P.s, r = 30 * P.s * (1 + c.got * 3); g.globalAlpha = 1 - c.got / 0.3; const gl = g.createRadialGradient(x, y, 2, x, y, r * 1.5); gl.addColorStop(0, 'rgba(255,244,170,.75)'); gl.addColorStop(1, 'rgba(255,244,170,0)'); g.fillStyle = gl; g.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3); sprite('star', x, y, r, false, Math.sin(game.t * 2) * 0.15, 0, 0.5, 0.5); g.globalAlpha = 1; }
  for (const f of FOES) if (inR(f.d) && f.dead < 0.5) {
    const P = DP(f.d), near = Math.abs(H.d - f.d) < 0.3 && Math.abs(f.x - H.x) < 110, hop = Math.abs(Math.sin(f.hop * 5)) * 7, x = sx(f.d, f.x), h = 34 * P.s;
    g.fillStyle = 'rgba(40,14,4,.25)'; g.beginPath(); g.ellipse(x, P.gy + 3 * P.s, 15 * P.s, 4 * P.s, 0, 0, 6.283); g.fill();
    if (f.dead) { g.globalAlpha = 1 - f.dead / 0.5; g.save(); g.translate(x, P.gy + 2 * P.s); g.scale(1 + f.dead * 2, Math.max(0.15, 1 - f.dead * 5)); sprite('weedmad', 0, 0, h); g.restore(); g.globalAlpha = 1; }
    else sprite(near ? 'weedmad' : 'weed', x, P.gy + 2 * P.s - hop * P.s, h, f.v < 0, Math.sin(f.hop * 5) * 0.14);
  }
  for (const r of ROCKS) if (inR(r.d)) {
    const P = DP(r.d), R = 21 * P.s, x = sx(r.d, r.x), y = P.gy - R - r.y * P.s + 2;
    if (r.y > -5) { g.fillStyle = 'rgba(40,14,4,.3)'; g.beginPath(); g.ellipse(x, P.gy + 4 * P.s, R, 5 * P.s, 0, 0, 6.283); g.fill(); }
    g.save(); g.translate(x, y); g.rotate(r.rot); const gr = g.createRadialGradient(-R * 0.3, -R * 0.3, 2, 0, 0, R); gr.addColorStop(0, '#d8c8b0'); gr.addColorStop(1, '#7d6a58'); g.fillStyle = gr; g.strokeStyle = '#4a3a2e'; g.lineWidth = 2;
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, rr2 = R * (0.9 + ((i * 37) % 10) / 60); g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(74,58,46,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-R * 0.5, -R * 0.1); g.lineTo(-R * 0.1, R * 0.2); g.lineTo(R * 0.1, R * 0.6); g.moveTo(R * 0.2, -R * 0.6); g.lineTo(R * 0.5, -R * 0.2); g.stroke(); g.restore();
  }
}
function rr(x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function label(txt: string, x: number, y: number, size: number, fill = '#fff8e2', ink = '#3a1c10') {
  g.font = `800 ${size}px system-ui, -apple-system, "Arial Rounded MT Bold", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(txt).width + size * 1.3, h = size * 1.9; g.fillStyle = 'rgba(40,14,4,.3)'; rr(x - w / 2 + 2, y - h / 2 + 3, w, h, h / 2); g.fill();
  g.fillStyle = fill; rr(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.strokeStyle = ink; g.lineWidth = 2; g.stroke(); g.fillStyle = ink; g.fillText(txt, x, y + 1);
}
function heart(x: number, y: number, r: number, on: boolean) {
  g.fillStyle = on ? '#e8404a' : 'rgba(60,20,10,.35)'; g.strokeStyle = '#3a1c10'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.2, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.8, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r * 0.9); g.fill(); g.stroke();
}
function hintHand(kind: string, x: number, y: number, t: number) {   // a finger showing the move
  const u = (t % 1.4) / 1.4, e = Math.min(1, u * 1.6); let fx = x, fy = y;
  g.strokeStyle = 'rgba(255,248,226,.9)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath();
  if (kind === 'walk' || kind === 'lever') { fx = x - 26 + 52 * e; g.moveTo(x - 26, y); g.lineTo(fx, y); }
  if (kind === 'up' || kind === 'back') { fy = y + 22 - 48 * e; g.moveTo(x, y + 22); g.lineTo(x, fy); }
  if (kind === 'down' || kind === 'glass') { fy = y - 26 + 48 * e; g.moveTo(x, y - 26); g.lineTo(x, fy); }
  g.stroke(); g.lineCap = 'butt';
  if (kind === 'jump') { const r = 10 + 14 * u, ga = g.globalAlpha; g.globalAlpha = ga * (1 - u); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); g.globalAlpha = ga; }
  g.fillStyle = '#fff8e2'; g.strokeStyle = '#3a1c10'; g.lineWidth = 2; g.beginPath(); g.arc(fx, fy, 9, 0, 6.283); g.fill(); g.stroke();
}
function draw() {
  g.setTransform(K, 0, 0, K, 0, OY * K);
  if (game.shake > 0) g.translate((Math.random() - 0.5) * 5 * game.shake / 0.3, (Math.random() - 0.5) * 5 * game.shake / 0.3);
  const H = hero, hs = heroScreen(), hd = hs.d;
  const sky = g.createLinearGradient(0, 0, 0, 210); sky.addColorStop(0, '#3f9aa0'); sky.addColorStop(0.45, '#f0b77a'); sky.addColorStop(1, '#ff8a3c'); g.fillStyle = sky; g.fillRect(-10, -10, VW + 20, 230);
  const sun = g.createRadialGradient(VW * 0.7, 196, 8, VW * 0.7, 196, 130); sun.addColorStop(0, 'rgba(255,246,200,1)'); sun.addColorStop(0.22, 'rgba(255,226,150,.9)'); sun.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sun; g.fillRect(VW * 0.7 - 140, 50, 280, 160);
  g.save(); g.translate(VW * 0.7, 196); g.globalCompositeOperation = 'lighter';   // slow fan of light from the low sun
  for (let i = 0; i < 9; i++) { const a = -Math.PI + (i + 0.5) / 9 * Math.PI + Math.sin(game.t * 0.15 + i) * 0.04, w = 0.05 + (i % 3) * 0.018; g.fillStyle = 'rgba(255,230,160,0.05)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * 520, Math.sin(a - w) * 520); g.lineTo(Math.cos(a + w) * 520, Math.sin(a + w) * 520); g.fill(); }
  g.restore();
  for (let i = 0; i < 6; i++) {   // clouds hang on strings, like the old ride
    const span = VW + 400, x = ((i * 310 + 90 - game.cam * 0.06 - game.t * 2) % span + span) % span - 200, y = 84 + (i * 37 % 50) + Math.sin(game.t * 0.7 + i) * 2, n = 'cloud' + (i % 3), h = 34 + (i % 3) * 6;
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, 30); g.lineTo(x, y - h * 0.8); g.stroke(); sprite(n, x, y, h, false, 0, 3, 0.5, 1);
  }
  if (IMG.far) { const w = 214 / IMG.far.height * IMG.far.width * 0.34, off = ((-game.cam * 0.09) % w + w) % w - w; for (let x = off; x < VW; x += w - 2) sprite('far', x, 206, 214 * 0.34, false, 0, 0, 0, 1); }
  const fl = g.createLinearGradient(0, 196, 0, 262); fl.addColorStop(0, '#f1b877'); fl.addColorStop(1, '#d98b4c'); g.fillStyle = fl; g.fillRect(-10, 198, VW + 20, 70);
  for (const p of PROPS) sprite(p.n, AX() + p.x - game.cam * p.p, p.y, p.h, p.flip, Math.sin(game.t * 0.6 + p.k) * 0.01, 3);
  const cn = g.createLinearGradient(0, 258, 0, 400); cn.addColorStop(0, '#a85a30'); cn.addColorStop(0.5, '#7a3a1e'); cn.addColorStop(1, '#4a1e10'); g.fillStyle = cn; g.fillRect(-10, 262, VW + 20, 200);
  for (let i = 0; i < 5; i++) { const y = 272 + i * 17, off = ((-game.cam * (0.86 + i * 0.03)) % 240 + 240) % 240; g.strokeStyle = i % 2 ? 'rgba(255,190,130,.13)' : 'rgba(40,10,0,.16)'; g.lineWidth = 2 + (i % 3); g.beginPath(); for (let x = -240 + off; x < VW + 20; x += 240) { g.moveTo(x, y); g.bezierCurveTo(x + 60, y - 4, x + 120, y + 5, x + 150 + i * 12, y + 1); } g.stroke(); }
  // back to front. He is drawn in the slot his depth puts him in; down a hole he goes behind that path's planks
  const hole = H.y < -3 && !H.hop && !H.glass;
  const slot = hd < 0 ? 3 : hd > 0.75 ? 0 : hd > 0.2 ? 1 : 2;
  if (slot === 0 && hole) drawHero();
  for (const s of SEGS) if (s.kind === 'path' && s.d0 === 1) drawSeg(s);
  drawThings(0.75, 2); if (slot === 0 && !hole) drawHero();
  g.fillStyle = 'rgba(255,196,140,.10)'; g.fillRect(-10, 0, VW + 20, 430);   // warm haze over what is further in
  for (const s of SEGS) if (s.kind !== 'path') { if (s.kind === 'mover' && s.d0 < 0.2) continue; drawSeg(s); }
  drawThings(0.2, 0.75); if (slot === 1) drawHero();
  if (slot === 2 && hole) drawHero();
  if (MOVER.d0 < 0.2) drawSeg(MOVER);
  for (const s of SEGS) if (s.kind === 'path' && s.d0 === 0) drawSeg(s);
  drawThings(-1, 0.2); if (slot === 2 && !hole) drawHero();
  for (const p of FORE) { g.globalAlpha = 0.92; sprite(p.n, AX() + (p.x - game.cam) * p.p, p.y, p.h, false, 0, 0); g.globalAlpha = 1; }
  for (const b of bits) { const a = 1 - b.t / b.life; if (b.c.endsWith(',')) { g.fillStyle = b.c + (a * 0.7) + ')'; g.beginPath(); g.arc(b.x, b.y, b.r * (1 + b.t * 2), 0, 6.283); g.fill(); } else { g.globalAlpha = a; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.283); g.fill(); g.globalAlpha = 1; } }
  for (const c of clouds) if (c.t > 0) {   // each puff is three soft blobs that swell and thin out
    const u = c.t / c.life, a = (1 - u) * (1 - u) * 0.85, r = c.r * (1 + u * 2.4);
    for (let k = 0; k < 3; k++) { const ox = Math.cos(c.k + k * 2.1) * r * 0.45, oy = Math.sin(c.k * 1.7 + k * 2.1) * r * 0.35, gr = g.createRadialGradient(c.x + ox, c.y + oy - r * 0.2, r * 0.1, c.x + ox, c.y + oy, r); gr.addColorStop(0, `rgba(226,240,120,${a})`); gr.addColorStop(0.6, `rgba(150,186,70,${a * 0.8})`); gr.addColorStop(1, 'rgba(110,140,50,0)'); g.fillStyle = gr; g.beginPath(); g.arc(c.x + ox, c.y + oy, r, 0, 6.283); g.fill(); }
  }
  g.lineCap = 'round';
  for (const k of stinks) if (k.t > 0) { g.strokeStyle = `rgba(120,160,50,${Math.sin(Math.PI * Math.min(1, k.t / 1.1)) * 0.8})`; g.lineWidth = 2.2; g.beginPath(); for (let i = 0; i <= 8; i++) { const yy = k.y - i * 3.2, xx = k.x + Math.sin(i * 0.9 + k.k + k.t * 6) * 3.2; if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke(); }
  g.lineCap = 'butt';
  for (const w of words) { const u = w.t / 0.8, sc = u < 0.15 ? 0.4 + u / 0.15 * 0.8 : 1.2 - Math.min(0.2, (u - 0.15) * 1.2); g.save(); g.translate(w.x, w.y); g.rotate(w.rot); g.scale(sc, sc); g.globalAlpha = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1; g.font = '900 15px system-ui, -apple-system, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#2f4a12'; g.strokeText(w.w, 0, 0); g.fillStyle = '#e6f56a'; g.fillText(w.w, 0, 0); g.restore(); }
  // the glass: lip prints he left, the fog of his breath, then him
  for (const k of kisses) {
    const a = clamp(1 - k.t / 4, 0, 1) * 0.5; g.fillStyle = `rgba(255,120,150,${a})`;
    if (k.len > 2) g.fillRect(k.x - 13, k.y, 26, k.len);
    g.beginPath(); g.ellipse(k.x, k.y - 5, 17, 7, 0, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(k.x, k.y + 5, 15, 7, 0, 0, 6.283); g.fill();
  }
  if (slot === 3) {
    const my = hs.y - HERO_H * LIPS * hs.s;
    if (H.glass) { const fog = g.createRadialGradient(hs.x, my, 6, hs.x, my, 70); fog.addColorStop(0, 'rgba(255,255,255,.34)'); fog.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fog; g.beginPath(); g.arc(hs.x, my, 70 + Math.sin(game.t * 3) * 6, 0, 6.283); g.fill(); }
    drawHero();
    if (H.glass) {   // lips pressed flat on the glass
      const w = 1 + Math.sin(game.t * 7) * 0.04; g.fillStyle = '#f0768e'; g.strokeStyle = '#b8405c'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(hs.x, my - 4, 15 * w, 6, 0, 0, 6.283); g.fill(); g.stroke(); g.beginPath(); g.ellipse(hs.x, my + 5, 13 * w, 6, 0, 0, 6.283); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(hs.x - 6, my - 6, 4, 1.8, -0.2, 0, 6.283); g.fill();
    }
  }
  for (let i = 0; i < 16; i++) {   // dust drifting in the low light, close to the glass
    const span = VW + 60, x = ((i * 97.3 - game.cam * (1.1 + (i % 4) * 0.15) + game.t * (6 + i % 5)) % span + span) % span - 30, y = 120 + (i * 53) % 270 + Math.sin(game.t * 0.6 + i * 1.7) * 8;
    g.fillStyle = `rgba(255,240,200,${0.16 + 0.12 * Math.sin(game.t * 1.3 + i)})`; g.beginPath(); g.arc(x, y, 1 + (i % 3) * 0.6, 0, 6.283); g.fill();
  }
  g.setTransform(K, 0, 0, K, 0, 0);
  { const v = g.createRadialGradient(VW / 2, VH * 0.5, VH * 0.45, VW / 2, VH * 0.5, VW * 0.62); v.addColorStop(0, 'rgba(40,10,0,0)'); v.addColorStop(1, 'rgba(40,10,0,.38)'); g.fillStyle = v; g.fillRect(0, 0, VW, VH); }
  if (game.state !== 'title') {
    for (let i = 0; i < 3; i++) heart(26 + i * 28, 26, 10, i < hero.lives);
    sprite('coin', VW - 62, 26, 22, false, 0, 0, 0.5, 0.5); g.font = '800 20px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#3a1c10'; g.strokeText(String(game.coins), VW - 46, 27); g.fillStyle = '#fff8e2'; g.fillText(String(game.coins), VW - 46, 27);
    if (hero.star > 0) { g.fillStyle = 'rgba(40,14,4,.4)'; rr(VW / 2 - 60, 14, 120, 8, 4); g.fill(); g.fillStyle = '#ffe36a'; rr(VW / 2 - 60, 14, 120 * hero.star / 7, 8, 4); g.fill(); }
  }
  if (game.hint && game.state === 'play') {
    const a = Math.min(1, game.hintT * 3); g.globalAlpha = a;
    const words: Record<string, string> = { walk: 'HOLD AND SLIDE', jump: 'TAP = JUMP', up: 'SWIPE UP = FLIP IN', down: 'SWIPE DOWN = FLIP OUT', lever: 'BUMP THE LEVER', glass: 'SWIPE DOWN = STICK TO THE SCREEN', back: 'SWIPE UP!' };
    const hx = game.hint === 'back' ? VW * 0.78 : VW / 2; label(words[game.hint], hx, 60, 16); hintHand(game.hint, hx, 108, game.hintT); g.globalAlpha = 1;
  }
  if (game.state === 'title') {
    g.fillStyle = 'rgba(40,14,4,.35)'; g.fillRect(0, 0, VW, VH);
    g.font = '900 46px system-ui, -apple-system, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#3a1c10'; g.lineJoin = 'round'; g.strokeText('LAYER HOP', VW / 2, 70); g.fillStyle = '#ffd23f'; g.fillText('LAYER HOP', VW / 2, 70);
    const rows = [['walk', 'HOLD AND SLIDE = WALK'], ['jump', 'TAP = JUMP'], ['up', 'SWIPE UP = FLIP FURTHER IN'], ['down', 'SWIPE DOWN = FLIP OUT, EVEN ONTO THE SCREEN']];
    rows.forEach((r, i) => { g.font = '800 14px system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#3a1c10'; g.strokeText(r[1], VW / 2, 124 + i * 34); g.fillStyle = '#fff8e2'; g.fillText(r[1], VW / 2, 124 + i * 34); });
    const pulse = 1 + Math.sin(game.t * 4) * 0.04; g.save(); g.translate(VW / 2, 304); g.scale(pulse, pulse); g.fillStyle = 'rgba(20,60,10,.5)'; rr(-62, -22, 124, 52, 26); g.fill(); g.fillStyle = '#4cc934'; rr(-62, -26, 124, 52, 26); g.fill(); g.strokeStyle = '#1d5a12'; g.lineWidth = 3; g.stroke(); g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('GO', 0, 1); g.restore();
  }
  if ((game.state === 'over' || game.state === 'win') && game.endT > 0.9) {
    const win = game.state === 'win'; g.fillStyle = 'rgba(40,14,4,.3)'; g.fillRect(0, 0, VW, VH);
    g.font = '900 40px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = '#3a1c10'; g.strokeText(win ? 'YOU MADE IT!' : 'OUCH.', VW / 2, 86); g.fillStyle = win ? '#ffd23f' : '#fff8e2'; g.fillText(win ? 'YOU MADE IT!' : 'OUCH.', VW / 2, 86);
    if (win) label(game.coins + ' of ' + COINS.length + ' coins', VW / 2, 134, 16);
    g.save(); g.translate(VW / 2, 186); g.fillStyle = '#4cc934'; rr(-80, -24, 160, 48, 24); g.fill(); g.strokeStyle = '#1d5a12'; g.lineWidth = 3; g.stroke(); g.font = '900 24px system-ui, sans-serif'; g.fillStyle = '#fff'; g.fillText('AGAIN', 0, 1); g.restore();
  }
}
const LIPS = Number(Q.get('lips') ?? 0.63);   // how far up his body the mouth is

// ---------- fingers ----------
type Ptr = { x0: number; y0: number; x: number; y: number; t0: number; hist: { x: number; y: number; t: number }[]; used: boolean; far: number };
const ptrs = new Map<number, Ptr>();
function press() {
  if (!AC) { try { AC = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { /* no sound */ } } AC?.resume();
  if (game.state === 'title') { game.state = 'play'; return true; }
  if ((game.state === 'over' || game.state === 'win') && game.endT > 0.9) { reset(); game.state = 'play'; return true; }
  return false;
}
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); const now = performance.now(), took = press();
  if (!took && ptrs.size > 0) jump();      // one finger is steering: a second finger jumps at once
  ptrs.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: now, hist: [{ x: e.clientX, y: e.clientY, t: now }], used: took || ptrs.size > 0, far: 0 });
  try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ }
});
cv.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return; const now = performance.now();
  p.x = e.clientX; p.y = e.clientY; p.far = Math.max(p.far, Math.hypot(p.x - p.x0, p.y - p.y0)); p.hist.push({ x: p.x, y: p.y, t: now }); while (p.hist.length > 2 && now - p.hist[0].t > 170) p.hist.shift();
  // a good swipe up or down: far and fast enough, and clearly more up-down than sideways
  const o = p.hist[0], dy = p.y - o.y, dx = p.x - o.x, need = Math.max(34, innerHeight * 0.11);
  if (Math.abs(dy) > need && Math.abs(dy) > Math.abs(dx) * 1.5 && !hero.hop && hero.hopCool <= 0) { hopTo(dy < 0 ? 1 : -1); p.used = true; p.hist = [{ x: p.x, y: p.y, t: now }]; p.y0 = p.y; }
  steer();
});
function lift(e: PointerEvent) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (!p.used && performance.now() - p.t0 < 260 && p.far < 16) jump();
  steer();
}
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
const keys = { l: 0, r: 0 };
function steer() {   // the finger that has slid furthest sideways steers: how far it is from where it first touched
  let best = 0; const reach = Math.max(36, innerWidth * 0.06);
  for (const p of ptrs.values()) {
    let d = p.x - p.x0; if (Math.abs(d) > reach * 1.25) { p.x0 = p.x - Math.sign(d) * reach * 1.25; d = p.x - p.x0; }   // the start spot follows a long slide
    const v = Math.abs(d) < reach * 0.22 ? 0 : clamp(d / reach, -1, 1); if (Math.abs(v) > Math.abs(best)) best = v;
  }
  input.steer = keys.r - keys.l || best;
}
addEventListener('keydown', (e) => {
  if (e.repeat) return; if (press()) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.l = 1; if (e.key === 'ArrowRight' || e.key === 'd') keys.r = 1;
  if (e.key === ' ') jump(); if (e.key === 'ArrowUp' || e.key === 'w') hopTo(1); if (e.key === 'ArrowDown' || e.key === 's') hopTo(-1); steer();
});
addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') keys.l = 0; if (e.key === 'ArrowRight' || e.key === 'd') keys.r = 0; steer(); });

// ---------- go ----------
let last = 0, paused = false;
function frame(ms: number) { if (!paused) { const dt = Math.min(0.033, (ms - last) / 1000 || 0.016); last = ms; if (innerWidth >= innerHeight || innerWidth > 700) update(dt); draw(); requestAnimationFrame(frame); } }
(window as any).LY = { game, hero, input, jump, hopTo, reset, press, LEVER, at: () => { const p = heroScreen(); return [p.x * K, (p.y + OY) * K]; }, step(sec: number, n = 1) { paused = true; for (let i = 0; i < n; i++) update(sec / n); draw(); } };
buildScenery(); reset();
load().then(() => { document.getElementById('loading')?.remove(); if (Q.has('shot')) { paused = true; update(0.016); draw(); (window as any).LY.ready = true; } else requestAnimationFrame(frame); });
