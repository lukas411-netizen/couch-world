// LAYER HOP (test, 2026-12-22): a side scroller built like an old ride diorama. Flat cut-out scenery at different depths,
// a little 3D-look guy, and two paths: the front one and one further in. Hold and slide = walk, tap = jump,
// a good swipe up or down = an acted leap to the other path. Own page (layers.html), 2D canvas, nothing shared with the other games.
// Every path is laid out in the same "camera" units: a spot at x on the back path sits behind x on the front path when the
// camera is on it, and the back path is drawn smaller and scrolls slower by the same factor (that is the depth).

export {};
const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c') as HTMLCanvasElement, g = cv.getContext('2d')!;
const VH = 354, OY = -46; let VW = 800, DPR = 1, K = 1;
function fit() {
  DPR = Math.min(window.devicePixelRatio || 1, Q.has('shot') ? 1 : 2.5);
  const w = innerWidth, h = innerHeight; cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
  K = cv.height / VH; VW = cv.width / K;
}
fit(); addEventListener('resize', fit);

// ---------- art ----------
const NAMES = ['run0', 'run1', 'run2', 'run3', 'idle', 'crouch', 'jump', 'fall', 'land', 'backspring', 'backtuck', 'frontstar', 'frontland', 'ouch', 'flail', 'dizzy', 'cheer',
  'cactusA', 'cactusB', 'barrel', 'sign', 'rock', 'bush', 'flag', 'pump', 'mesa', 'butte', 'cloud0', 'cloud1', 'cloud2', 'far', 'weed', 'weedmad', 'star', 'coin', 'spikes', 'can'];
const IMG: Record<string, HTMLImageElement> = {}, SHD: Record<string, HTMLCanvasElement> = {};
const base = 'layers/';
function load() {
  return Promise.all(NAMES.map((n) => new Promise<void>((ok) => {
    const im = new Image(); im.onload = () => {
      IMG[n] = im; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d')!;
      x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#2a0f06'; x.fillRect(0, 0, c.width, c.height); SHD[n] = c; ok();
    }; im.onerror = () => ok(); im.src = base + n + '.webp';
  })));
}
const HK = 74 / 292;          // the little guy: picture pixels to world units (he stands 74 tall)

// ---------- the paths ----------
type Path = { s: number; gy: number };
const PATHS: Path[] = [{ s: 1, gy: 322 }, { s: 0.76, gy: 244 }];
const AX = () => VW * 0.4;

type Seg = [number, number];
type Foe = { l: number; x: number; a: number; b: number; v: number; dead: number; hop: number };
type Coin = { l: number; x: number; h: number; got: number };
const END = 4300;
let GROUND: Seg[][] = [], SPIKES: { l: number; x: number }[] = [], FOES: Foe[] = [], COINS: Coin[] = [], STARS: Coin[] = [];
function buildLevel() {
  GROUND = [
    [[-400, 900], [975, 1500], [2120, 2700], [2780, 3300], [3680, 4700]],
    [[330, 1250], [1322, 2360], [3040, 3830]],
  ];
  SPIKES = [{ l: 0, x: 640 }, { l: 1, x: 1820 }, { l: 0, x: 2330 }, { l: 0, x: 2480 }, { l: 1, x: 3300 }, { l: 0, x: 3900 }];
  const foe = (l: number, a: number, b: number): Foe => ({ l, x: (a + b) / 2, a, b, v: 34, dead: 0, hop: Math.random() * 6 });
  FOES = [foe(0, 1120, 1420), foe(1, 1960, 2280), foe(0, 2900, 3220), foe(1, 3460, 3740)];
  COINS = [];
  const row = (l: number, x: number, n: number, h = 26, arc = 0) => { for (let i = 0; i < n; i++) COINS.push({ l, x: x + i * 34, h: h + arc * Math.sin(Math.PI * (i + 0.5) / n), got: 0 }); };
  row(0, 330, 5); row(0, 895, 3, 40, 26); row(1, 520, 6); row(1, 1240, 3, 40, 26); row(1, 1500, 5); row(0, 2160, 4); row(0, 2700, 3, 40, 26); row(0, 3000, 4, 60); row(1, 3100, 4); row(0, 3740, 4); row(0, 4000, 5);
  STARS = [{ l: 1, x: 900, h: 70, got: 0 }];
}
const onGround = (l: number, x: number) => GROUND[l].some(([a, b]) => x >= a && x <= b);
const holeAt = (l: number, x: number): Seg => { let a = -1e9, b = 1e9; for (const [p, q] of GROUND[l]) { if (q < x && q > a) a = q; if (p > x && p < b) b = p; } return [a, b]; };

// scenery: [picture, x, depth factor, base y on screen, height in units, sway seed]
type Prop = { n: string; x: number; p: number; y: number; h: number; k: number; flip?: boolean };
const PROPS: Prop[] = []; const FORE: Prop[] = [];
function buildScenery() {
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  PROPS.length = 0; FORE.length = 0;
  for (let x = 250; x < END * 0.3 + 900; x += 420 + rnd() * 260) PROPS.push({ n: rnd() < 0.6 ? 'mesa' : 'butte', x, p: 0.2, y: 203, h: 74 + rnd() * 30, k: rnd() * 9, flip: rnd() < 0.5 });
  for (let x = 120; x < END * 0.45 + 900; x += 230 + rnd() * 240) PROPS.push({ n: rnd() < 0.5 ? 'cactusA' : 'cactusB', x, p: 0.42, y: 214, h: 34 + rnd() * 16, k: rnd() * 9, flip: rnd() < 0.5 });
  // between the two paths: their feet are hidden by the front path
  for (let x = 60; x < END * 0.86 + 900; x += 300 + rnd() * 300) PROPS.push({ n: rnd() < 0.65 ? 'cactusA' : 'cactusB', x, p: 0.86, y: 342, h: 92 + rnd() * 26, k: rnd() * 9, flip: rnd() < 0.5 });
  PROPS.push({ n: 'pump', x: 150, p: 1, y: 320, h: 56, k: 2 }, { n: 'sign', x: 1440, p: 1, y: 320, h: 50, k: 4 }, { n: 'sign', x: 2300, p: 0.76, y: 242, h: 40, k: 5 }, { n: 'flag', x: 4180, p: 1, y: 320, h: 74, k: 1 });
  for (let x = 300; x < END * 1.35 + 900; x += 700 + rnd() * 500) FORE.push({ n: rnd() < 0.5 ? 'rock' : 'bush', x, p: 1.35, y: 418, h: 46 + rnd() * 12, k: rnd() * 9 });
  PROPS.sort((a, b) => a.p - b.p);
}

// ---------- the little guy ----------
const hero = {
  l: 0, x: 60, y: 0, vx: 0, vy: 0, face: 1, ground: true, dist: 0, coyote: 0, jbuf: 0, squash: 0, landT: 0, landFront: false,
  hop: null as null | { from: number; to: number; t: number; y0: number }, hopCool: 0,
  hurt: 0, blink: 0, star: 0, fallen: false, safeX: 60, safeL: 0, lives: 3,
};
const game = { state: 'title' as 'title' | 'play' | 'over' | 'win', t: 0, cam: 60, coins: 0, endT: 0, shake: 0, hint: '', hintT: 0, did: { walk: false, jump: false, up: false, down: false } };
const input = { steer: 0 };
type Bit = { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; c: string; grav: number };
const bits: Bit[] = [];
const trail: { x: number; y: number; s: number; n: string; rot: number; face: number; t: number }[] = [];

function reset() {
  buildLevel();
  Object.assign(hero, { l: 0, x: 60, y: 0, vx: 0, vy: 0, face: 1, ground: true, dist: 0, hop: null, hopCool: 0, hurt: 0, blink: 0, star: 0, fallen: false, safeX: 60, safeL: 0, lives: 3, landT: 0 });
  const from = Number(Q.get('from')); if (from) { hero.x = hero.safeX = from; hero.l = hero.safeL = Q.get('l') === '1' ? 1 : 0; }
  Object.assign(game, { t: 0, cam: hero.x, coins: 0, endT: 0, shake: 0 }); bits.length = 0; trail.length = 0;
}

// ---------- sound (tiny synth, soft) ----------
let AC: AudioContext | null = null;
function tone(f0: number, f1: number, d: number, type: OscillatorType = 'sine', vol = 0.12, delay = 0) {
  if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), v = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + 0.012); v.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(v).connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
}
function noise(d: number, vol: number, f: number, f1 = f) {
  if (!AC) return; const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
  const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), v = AC.createGain(), t = AC.currentTime; s.buffer = b; fl.type = 'bandpass'; fl.Q.value = 0.8;
  fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(fl).connect(v).connect(AC.destination); s.start();
}
const sfx = {
  jump: () => tone(300, 520, 0.16, 'sine', 0.1), land: () => noise(0.09, 0.12, 300, 120),
  hop: (up: boolean) => { noise(0.42, 0.1, up ? 500 : 1600, up ? 1800 : 400); tone(up ? 240 : 520, up ? 620 : 220, 0.4, 'triangle', 0.05); },
  thud: () => { noise(0.14, 0.2, 180, 70); tone(120, 60, 0.16, 'sine', 0.16); },
  coin: () => { tone(988, 988, 0.07, 'square', 0.04); tone(1319, 1319, 0.22, 'square', 0.04, 0.07); },
  star: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.09, i * 0.07)),
  hurt: () => { tone(320, 90, 0.3, 'sawtooth', 0.09); noise(0.12, 0.12, 900, 300); },
  stomp: () => { tone(200, 500, 0.12, 'square', 0.06); noise(0.1, 0.14, 500, 200); },
  fall: () => tone(700, 110, 0.6, 'sine', 0.1), win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.1, i * 0.11)),
};

// ---------- moves ----------
function jump() {
  if (game.state !== 'play' || hero.hop || hero.fallen) return;
  hero.jbuf = 0.13;
}
function hopTo(dir: number) {
  if (game.state !== 'play' || hero.hop || hero.fallen || hero.hopCool > 0 || hero.y < -2) return;
  const to = hero.l + dir; if (to < 0 || to >= PATHS.length) { hero.squash = 0.5; return; }
  // keep him at the same spot on the screen: the same pixel is a different x on the other path
  hero.x = game.cam + (hero.x - game.cam) * PATHS[hero.l].s / PATHS[to].s;
  hero.hop = { from: hero.l, to, t: 0, y0: hero.y }; hero.vy = 0; hero.ground = false; hero.hopCool = 0.25;
  sfx.hop(dir > 0); if (dir > 0) game.did.up = true; else game.did.down = true;
}
function puff(x: number, y: number, n: number, c = 'rgba(255,236,200,', r = 5, sp = 40) {
  for (let i = 0; i < n; i++) { const a = Math.PI * (1 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * sp * (0.4 + Math.random()), vy: Math.sin(a) * sp * 0.5 * Math.random(), t: 0, life: 0.35 + Math.random() * 0.3, r: r * (0.6 + Math.random() * 0.8), c, grav: -20 }); }
}
function spark(x: number, y: number, n: number, c: string) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 50 + Math.random() * 90; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: 0.4 + Math.random() * 0.3, r: 2 + Math.random() * 2.5, c, grav: 220 }); }
}
// world spot to screen spot (in view units)
const sx = (l: number, x: number) => AX() + (x - game.cam) * PATHS[l].s;
const HOP_T = 0.62, WIND = 0.16;
function hopPose() {   // where the leap has him right now: blended path numbers
  const h = hero.hop!, a = PATHS[h.from], b = PATHS[h.to], u = Math.max(0, (h.t - WIND) / (1 - WIND)), e = u * u * (3 - 2 * u);
  const s = a.s + (b.s - a.s) * e, gy = a.gy + (b.gy - a.gy) * e, arc = Math.sin(Math.PI * u) * (b.s < a.s ? 30 : 52);
  return { u, s, gy, yy: gy - (h.y0 * (1 - e) + arc) * s, xx: AX() + (hero.x - game.cam) * b.s };
}
function damage(fell = false) {
  if (hero.blink > 0 && !fell) return;
  hero.lives--; game.shake = 0.3; sfx.hurt();
  if (hero.lives <= 0) { game.state = 'over'; game.endT = 0; hero.vx = 0; return; }
  hero.blink = 1.6; if (!fell) { hero.hurt = 0.45; hero.vy = 230; hero.vx = -hero.face * 110; hero.ground = false; }
}

function update(dt: number) {
  game.t += dt; game.shake = Math.max(0, game.shake - dt); game.hintT += dt;
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.grav * dt; if (b.t > b.life) bits.splice(i, 1); }
  for (let i = trail.length - 1; i >= 0; i--) { trail[i].t += dt; if (trail[i].t > 0.22) trail.splice(i, 1); }
  for (const f of FOES) {
    if (f.dead) { f.dead += dt; continue; }
    f.x += f.v * dt; f.hop += dt; if (f.x > f.b) { f.x = f.b; f.v = -Math.abs(f.v); } if (f.x < f.a) { f.x = f.a; f.v = Math.abs(f.v); }
  }
  if (game.state === 'title') return;
  if (game.state === 'over' || game.state === 'win') { game.endT += dt; hero.vx *= 0.9; if (game.state === 'win' && hero.ground && game.endT % 0.9 < dt) { hero.vy = 240; hero.ground = false; } }
  const H = hero; H.hopCool = Math.max(0, H.hopCool - dt); H.blink = Math.max(0, H.blink - dt); H.hurt = Math.max(0, H.hurt - dt); H.star = Math.max(0, H.star - dt);
  H.squash = Math.max(0, H.squash - dt * 4); H.landT = Math.max(0, H.landT - dt); H.jbuf = Math.max(0, H.jbuf - dt); H.coyote = Math.max(0, H.coyote - dt);

  // steering
  const want = game.state === 'play' && !H.fallen && H.hurt <= 0 ? input.steer : 0, top = 150;
  if (H.hurt <= 0) { const acc = (H.ground ? 1100 : 700) * dt, tv = want * top; H.vx += Math.max(-acc, Math.min(acc, tv - H.vx)); }
  if (Math.abs(want) > 0.2) { H.face = Math.sign(want); game.did.walk = true; }

  if (H.hop) {
    const h = H.hop; h.t += dt / HOP_T; H.x += H.vx * 0.85 * dt;
    if (h.t >= 1) {
      H.l = h.to; H.hop = null; H.y = 0; H.vy = 0;
      if (onGround(H.l, H.x)) { H.ground = true; H.landT = h.to < h.from ? 0.26 : 0.16; H.landFront = h.to < h.from; H.squash = 1; sfx.thud(); game.shake = 0.12; puff(sx(H.l, H.x), PATHS[H.l].gy, 9, 'rgba(255,236,200,', 6 * PATHS[H.l].s, 70 * PATHS[H.l].s); }
      else { H.ground = false; }
    }
  } else {
    if (H.jbuf > 0 && (H.ground || H.coyote > 0) && H.y >= 0) { H.vy = 335; H.ground = false; H.jbuf = 0; H.coyote = 0; H.squash = -0.6; sfx.jump(); game.did.jump = true; puff(sx(H.l, H.x), PATHS[H.l].gy, 4, 'rgba(255,236,200,', 4 * PATHS[H.l].s); }
    const px = H.x, py = H.y; H.x += H.vx * dt;
    if (H.ground) {
      H.dist += Math.abs(H.vx) * dt;
      if (!onGround(H.l, H.x)) { H.ground = false; H.coyote = 0.09; H.vy = 0; }
      else if (Math.abs(H.vx) > 20 && !SPIKES.some((s) => s.l === H.l && Math.abs(s.x - H.x) < 70)) { const [a, b] = GROUND[H.l].find(([p, q]) => H.x >= p && H.x <= q)!; if (H.x - a > 30 && b - H.x > 30) { H.safeX = H.x; H.safeL = H.l; } }
    } else {
      H.vy -= 900 * dt; H.y += H.vy * dt;
      if (H.y <= 0 && py >= 0 && H.vy <= 0 && onGround(H.l, H.x)) { H.y = 0; H.vy = 0; H.ground = true; H.squash = 0.8; H.landT = 0.08; sfx.land(); puff(sx(H.l, H.x), PATHS[H.l].gy, 5, 'rgba(255,236,200,', 4 * PATHS[H.l].s); }
      if (H.y < -3) {   // down a hole: keep him between its walls
        const [a, b] = holeAt(H.l, px); H.x = Math.max(a + 10, Math.min(b - 10, H.x)); if (!H.fallen) { H.fallen = true; sfx.fall(); }
        if (H.y < -170) {
          H.fallen = false; damage(true);
          if (game.state === 'play') { H.l = H.safeL; H.x = H.safeX; H.y = 90; H.vy = 0; H.vx = 0; H.ground = false; }
        }
      }
    }
    // things on his path
    if (game.state === 'play' && !H.fallen) {
      for (const s of SPIKES) if (s.l === H.l && Math.abs(s.x - H.x) < 22 && H.y < 12 && H.y > -2 && H.star <= 0) damage();
      for (const f of FOES) {
        if (f.l !== H.l || f.dead) continue; const dx = Math.abs(f.x - H.x);
        if (dx < 26 && H.y < 30 && H.y > -2) {
          if (H.star > 0 || (H.vy < -20 && H.y > 10)) { f.dead = 0.001; sfx.stomp(); spark(sx(f.l, f.x), PATHS[f.l].gy - 14 * PATHS[f.l].s, 12, '#c98a3c'); if (H.star <= 0) { H.vy = 300; H.y += 2; } game.shake = 0.1; }
          else damage();
        }
      }
      for (const c of COINS) if (!c.got && c.l === H.l && Math.abs(c.x - H.x) < 20 && Math.abs(c.h - (H.y + 28)) < 34) { c.got = 0.001; game.coins++; sfx.coin(); spark(sx(c.l, c.x), PATHS[c.l].gy - c.h * PATHS[c.l].s, 6, '#ffe08a'); }
      for (const c of STARS) if (!c.got && c.l === H.l && Math.abs(c.x - H.x) < 26 && Math.abs(c.h - (H.y + 28)) < 44) { c.got = 0.001; H.star = 7; sfx.star(); spark(sx(c.l, c.x), PATHS[c.l].gy - c.h * PATHS[c.l].s, 22, '#fff2a8'); }
      if (H.l === 0 && H.x > 4180) { game.state = 'win'; game.endT = 0; sfx.win(); }
    }
  }
  for (const c of COINS) if (c.got) c.got += dt; for (const c of STARS) if (c.got) c.got += dt;
  if (H.star > 0 && game.t % 0.06 < dt) { const p = heroScreen(); spark(p.x + (Math.random() - 0.5) * 20 * p.s, p.y - Math.random() * 55 * p.s, 1, '#fff2a8'); }
  if (H.x < -150) H.x = -150;
  // camera: a little ahead of where he faces
  const tc = Math.max(40, Math.min(4260, H.x + H.face * 46)); game.cam += (tc - game.cam) * Math.min(1, dt * 3.2);
  // hints
  let hint = '';
  if (game.state === 'play') {
    if (!game.did.walk) hint = 'walk'; else if (!game.did.jump && H.l === 0 && H.x > 430 && H.x < 900) hint = 'jump';
    else if (!game.did.up && H.l === 0 && H.x > 1180 && H.x < 1500) hint = 'up'; else if (!game.did.down && H.l === 1 && H.x > 2050 && H.x < 2360) hint = 'down';
  }
  if (hint !== game.hint) { game.hint = hint; game.hintT = 0; }
}

// ---------- drawing ----------
function heroFrame(): { n: string; rot: number; sq: number } {
  const H = hero; let n = 'idle', rot = 0, sq = 0;
  if (game.state === 'over') return { n: 'dizzy', rot: 0, sq: 0 };
  if (game.state === 'win') return { n: H.ground ? 'idle' : 'cheer', rot: 0, sq: 0 };
  if (H.hop) {
    const h = H.hop, up = h.to > h.from, u = (h.t - WIND) / (1 - WIND);
    if (h.t < WIND) return { n: 'crouch', rot: 0, sq: 0.5 * (h.t / WIND) };
    if (up) { if (u < 0.3) n = 'backspring'; else if (u < 0.86) { n = 'backtuck'; rot = (u - 0.3) / 0.56 * Math.PI * 2 * H.face; } else n = 'backspring'; }
    else { if (u < 0.82) { n = 'frontstar'; rot = Math.sin(u * 9) * 0.12; sq = -0.25 * Math.sin(Math.PI * u); } else n = 'frontland'; }
    return { n, rot, sq };
  }
  if (H.fallen) return { n: 'flail', rot: Math.sin(game.t * 18) * 0.25, sq: 0 };
  if (H.hurt > 0) return { n: 'ouch', rot: 0, sq: 0 };
  if (H.landT > 0 && H.ground) return { n: H.landFront && H.landT > 0.08 ? 'frontland' : 'land', rot: 0, sq: 0 };
  if (!H.ground) return { n: H.vy > 40 ? 'jump' : 'fall', rot: 0, sq: 0 };
  if (Math.abs(H.vx) > 18) return { n: ['run0', 'run2', 'run3', 'run2'][Math.floor(H.dist / 15) % 4], rot: 0, sq: 0 };
  return { n: 'idle', rot: 0, sq: 0 };
}
function heroScreen() {
  const H = hero; if (H.hop) { const p = hopPose(); return { x: p.xx, y: p.yy, s: p.s, gy: p.gy, u: p.u }; }
  const P = PATHS[H.l]; return { x: sx(H.l, H.x), y: P.gy - H.y * P.s, s: P.s, gy: P.gy, u: 0 };
}
function sprite(n: string, x: number, y: number, h: number, flip = false, rot = 0, shadow = 0, ax = 0.5, ay = 1) {
  const im = IMG[n]; if (!im) return; const w = h * im.width / im.height;
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1);
  if (shadow) { g.globalAlpha *= 0.28; g.drawImage(SHD[n], -w * ax + shadow, -h * ay + shadow * 0.7, w, h); g.globalAlpha /= 0.28; }
  g.drawImage(im, -w * ax, -h * ay, w, h); g.restore();
}
function drawHero() {
  const H = hero, p = heroScreen(), f = heroFrame(), im = IMG[f.n]; if (!im) return;
  if (H.blink > 0 && game.state === 'play' && Math.floor(game.t * 14) % 2 === 0 && !H.hop) return;
  for (const t of trail) { g.globalAlpha = 0.22 * (1 - t.t / 0.22); const ti = IMG[t.n]; const th = ti.height * HK * t.s; sprite(t.n, t.x, t.y - th / 2, th, t.face < 0, t.rot, 0, 0.5, 0.5); } g.globalAlpha = 1;
  // his shadow stays on the ground
  const air = Math.max(0, (p.gy - p.y) / p.s); if (H.y > -3) { g.fillStyle = 'rgba(40,14,4,' + (0.3 / (1 + air * 0.012)) + ')'; g.beginPath(); g.ellipse(p.x, p.gy + 3 * p.s, (20 + air * 0.05) * p.s, 5 * p.s, 0, 0, 6.283); g.fill(); }
  let sq = f.sq + (H.squash > 0 ? 0.22 * H.squash : H.squash * 0.2) + (f.n === 'idle' ? Math.sin(game.t * 3) * 0.012 : 0);
  const bob = f.n.startsWith('run') ? Math.abs(Math.sin(H.dist / 15 * Math.PI)) * 2.5 : 0;
  const h = im.height * HK * p.s, w = im.width * HK * p.s, flip = H.face < 0 && !f.n.startsWith('front') && !f.n.startsWith('back');
  g.save(); g.translate(p.x, p.y - bob * p.s);
  if (f.rot) { g.translate(0, -h / 2); g.rotate(f.rot); g.translate(0, h / 2); }
  if (!f.rot && f.n.startsWith('run')) g.rotate(0.06 * H.face);
  g.scale((flip ? -1 : 1) * (1 + sq * 0.5), 1 - sq * 0.5);
  if (H.star > 0) { g.shadowColor = '#fff2a8'; g.shadowBlur = 14 * K; }
  g.drawImage(im, -w / 2, -h, w, h); g.restore();
}
function slab(l: number) {
  const P = PATHS[l], s = P.s, front = l === 0, top0 = P.gy - 6 * s, top1 = P.gy + 10 * s, face = front ? 420 : top1 + 34 * s;
  for (const [a, b] of GROUND[l]) {
    const x0 = sx(l, a), x1 = sx(l, b); if (x1 < -40 || x0 > VW + 40) continue;
    const z = 7 * s;   // broken plank ends
    const edge = (x: number, d: number, y0: number, y1: number, down: boolean) => { const n = 4; for (let i = 0; i <= n; i++) { const t = down ? i / n : 1 - i / n; g.lineTo(x + ((i % 2) ? d * z : 0), y0 + (y1 - y0) * t); } };
    if (!front) { const sh = g.createLinearGradient(0, face, 0, face + 46); sh.addColorStop(0, 'rgba(50,18,6,.5)'); sh.addColorStop(1, 'rgba(50,18,6,0)'); g.fillStyle = sh; g.fillRect(x0, face, x1 - x0, 46); }
    const fg = g.createLinearGradient(0, top1, 0, front ? 400 : face); fg.addColorStop(0, front ? '#c8661c' : '#b9713a'); fg.addColorStop(1, front ? '#5e2410' : '#8a4a26');
    g.fillStyle = fg; g.beginPath(); g.moveTo(x0, top1); g.lineTo(x1, top1); edge(x1, -1, top1, face, true); edge(x0, 1, top1, face, false); g.closePath(); g.fill();
    const tg = g.createLinearGradient(0, top0, 0, top1); tg.addColorStop(0, front ? '#ffc35c' : '#ffdca0'); tg.addColorStop(1, front ? '#f09a2e' : '#eeb06a');
    g.fillStyle = tg; g.beginPath(); g.moveTo(x0 + 5 * s, top0); g.lineTo(x1 - 5 * s, top0); g.lineTo(x1, top1); g.lineTo(x0, top1); g.closePath(); g.fill();
    g.strokeStyle = front ? 'rgba(120,50,10,.28)' : 'rgba(120,60,20,.2)'; g.lineWidth = 1.2 * s; g.beginPath();
    for (let x = Math.ceil(a / 90) * 90; x < b; x += 90) { const px = sx(l, x); if (px > x0 + 8 && px < x1 - 8) { g.moveTo(px + 3 * s, top0); g.lineTo(px, top1); g.lineTo(px, top1 + 16 * s); } }
    g.moveTo(x0, top1); g.lineTo(x1, top1); g.stroke();
    g.fillStyle = 'rgba(255,240,200,.5)'; g.fillRect(x0 + 5 * s, top0, x1 - x0 - 10 * s, 1.3 * s);
  }
}
function drawPath(l: number) {
  const P = PATHS[l], s = P.s, H = hero, hp = H.hop ? hopPose() : null;
  const heroHere = H.hop ? (hp!.u > 0.5 ? H.hop.to : H.hop.from) === l : H.l === l;
  if (heroHere && H.y < -3 && !H.hop) drawHero();
  slab(l);
  for (const p of PROPS) if (p.p === s) sprite(p.n, AX() + (p.x - game.cam) * s, p.y, p.h, p.flip, Math.sin(game.t * 0.8 + p.k) * 0.012, 3 * s);
  for (const k of SPIKES) if (k.l === l) sprite('spikes', sx(l, k.x), P.gy + 9 * s, 34 * s, false, 0, 2 * s);
  for (const c of COINS) if (c.l === l && c.got < 0.3) { const y = P.gy - (c.h + Math.sin(game.t * 3 + c.x) * 2 + c.got * 120) * s; g.globalAlpha = 1 - c.got / 0.3; const w = Math.cos(game.t * 3.2 + c.x * 0.05); g.save(); g.translate(sx(l, c.x), y); g.scale(0.35 + 0.65 * Math.abs(w), 1); sprite('coin', 0, 0, 22 * s, false, 0, 0, 0.5, 0.5); g.restore(); g.globalAlpha = 1; }
  for (const c of STARS) if (c.l === l && c.got < 0.3) { const x = sx(l, c.x), y = P.gy - (c.h + Math.sin(game.t * 2.4) * 5) * s, r = 30 * s * (1 + c.got * 3); g.globalAlpha = 1 - c.got / 0.3; const gl = g.createRadialGradient(x, y, 2, x, y, r * 1.5); gl.addColorStop(0, 'rgba(255,244,170,.75)'); gl.addColorStop(1, 'rgba(255,244,170,0)'); g.fillStyle = gl; g.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3); sprite('star', x, y, r, false, Math.sin(game.t * 2) * 0.15, 0, 0.5, 0.5); g.globalAlpha = 1; }
  for (const f of FOES) if (f.l === l && f.dead < 0.5) {
    const near = H.l === l && Math.abs(f.x - H.x) < 110, hop = Math.abs(Math.sin(f.hop * 5)) * 7, x = sx(l, f.x), h = 34 * s;
    g.fillStyle = 'rgba(40,14,4,.25)'; g.beginPath(); g.ellipse(x, P.gy + 3 * s, 15 * s, 4 * s, 0, 0, 6.283); g.fill();
    if (f.dead) { g.globalAlpha = 1 - f.dead / 0.5; g.save(); g.translate(x, P.gy + 2 * s); g.scale(1 + f.dead * 2, Math.max(0.15, 1 - f.dead * 5)); sprite('weedmad', 0, 0, h); g.restore(); g.globalAlpha = 1; }
    else sprite(near ? 'weedmad' : 'weed', x, P.gy + 2 * s - hop * s, h, f.v < 0, Math.sin(f.hop * 5) * 0.14);
  }
  if (heroHere && !(H.y < -3 && !H.hop)) drawHero();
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
  if (kind === 'walk') { fx = x - 26 + 52 * e; g.moveTo(x - 26, y); g.lineTo(fx, y); }
  if (kind === 'up') { fy = y + 22 - 48 * e; g.moveTo(x, y + 22); g.lineTo(x, fy); }
  if (kind === 'down') { fy = y - 26 + 48 * e; g.moveTo(x, y - 26); g.lineTo(x, fy); }
  g.stroke();
  if (kind === 'jump') { const r = 10 + 14 * u; g.globalAlpha = 1 - u; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
  g.fillStyle = '#fff8e2'; g.strokeStyle = '#3a1c10'; g.lineWidth = 2; g.beginPath(); g.arc(fx, fy, 9, 0, 6.283); g.fill(); g.stroke();
}
function draw() {
  g.setTransform(K, 0, 0, K, 0, OY * K);
  if (game.shake > 0) g.translate((Math.random() - 0.5) * 5 * game.shake / 0.3, (Math.random() - 0.5) * 5 * game.shake / 0.3);
  const sky = g.createLinearGradient(0, 0, 0, 210); sky.addColorStop(0, '#3f9aa0'); sky.addColorStop(0.45, '#f0b77a'); sky.addColorStop(1, '#ff8a3c'); g.fillStyle = sky; g.fillRect(-10, -10, VW + 20, 230);
  const sun = g.createRadialGradient(VW * 0.7, 196, 8, VW * 0.7, 196, 130); sun.addColorStop(0, 'rgba(255,246,200,1)'); sun.addColorStop(0.22, 'rgba(255,226,150,.9)'); sun.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sun; g.fillRect(VW * 0.7 - 140, 50, 280, 160);
  // clouds hang on strings, like the old ride
  for (let i = 0; i < 6; i++) {
    const span = VW + 400, x = ((i * 310 + 90 - game.cam * 0.06 - game.t * 2) % span + span) % span - 200, y = 84 + (i * 37 % 50) + Math.sin(game.t * 0.7 + i) * 2, n = 'cloud' + (i % 3), h = 34 + (i % 3) * 6;
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, 30); g.lineTo(x, y - h * 0.8); g.stroke(); sprite(n, x, y, h, false, 0, 3, 0.5, 1);
  }
  { const w = 214 / IMG.far.height * IMG.far.width * 0.34, off = ((-game.cam * 0.09) % w + w) % w - w; for (let x = off; x < VW; x += w - 2) sprite('far', x, 206, 214 * 0.34, false, 0, 0, 0, 1); }
  // desert floor behind the back path
  const fl = g.createLinearGradient(0, 196, 0, 240); fl.addColorStop(0, '#f1b877'); fl.addColorStop(1, '#d98b4c'); g.fillStyle = fl; g.fillRect(-10, 198, VW + 20, 60);
  for (const p of PROPS) if (p.p < 0.6) sprite(p.n, AX() + p.x - game.cam * p.p, p.y, p.h, p.flip, Math.sin(game.t * 0.6 + p.k) * 0.008, 3);
  // the canyon between the paths
  const cn = g.createLinearGradient(0, 246, 0, 400); cn.addColorStop(0, '#a85a30'); cn.addColorStop(0.5, '#7a3a1e'); cn.addColorStop(1, '#4a1e10'); g.fillStyle = cn; g.fillRect(-10, 250, VW + 20, 200);
  for (let l = PATHS.length - 1; l >= 0; l--) {
    drawPath(l);
    if (l === 1) {   // warm haze over everything that is further in, then the cut-outs that stand between the paths
      g.fillStyle = 'rgba(255,196,140,.13)'; g.fillRect(-10, 0, VW + 20, 430);
      for (const p of PROPS) if (p.p > 0.8 && p.p < 1) sprite(p.n, AX() + (p.x - game.cam) * p.p, p.y, p.h, p.flip, Math.sin(game.t * 0.9 + p.k) * 0.014, 4);
    }
  }
  for (const p of FORE) { g.globalAlpha = 0.92; sprite(p.n, AX() + (p.x - game.cam) * p.p, p.y, p.h, false, 0, 0); g.globalAlpha = 1; }
  for (const b of bits) { const a = 1 - b.t / b.life; if (b.c.endsWith(',')) { g.fillStyle = b.c + (a * 0.7) + ')'; g.beginPath(); g.arc(b.x, b.y, b.r * (1 + b.t * 2), 0, 6.283); g.fill(); } else { g.globalAlpha = a; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.283); g.fill(); g.globalAlpha = 1; } }
  g.setTransform(K, 0, 0, K, 0, 0);
  // hud
  if (game.state !== 'title') {
    for (let i = 0; i < 3; i++) heart(26 + i * 28, 26, 10, i < hero.lives);
    sprite('coin', VW - 62, 26, 22, false, 0, 0, 0.5, 0.5); g.font = '800 20px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#3a1c10'; g.strokeText(String(game.coins), VW - 46, 27); g.fillStyle = '#fff8e2'; g.fillText(String(game.coins), VW - 46, 27);
    if (hero.star > 0) { g.fillStyle = 'rgba(40,14,4,.4)'; rr(VW / 2 - 60, 14, 120, 8, 4); g.fill(); g.fillStyle = '#ffe36a'; rr(VW / 2 - 60, 14, 120 * hero.star / 7, 8, 4); g.fill(); }
  }
  if (game.hint && game.state === 'play') {
    const a = Math.min(1, game.hintT * 3); g.globalAlpha = a; const words: Record<string, string> = { walk: 'HOLD AND SLIDE', jump: 'TAP = JUMP', up: 'SWIPE UP', down: 'SWIPE DOWN' };
    label(words[game.hint], VW / 2, 70, 17); hintHand(game.hint, VW / 2, 122, game.hintT); g.globalAlpha = 1;
  }
  if (game.state === 'title') {
    g.fillStyle = 'rgba(40,14,4,.35)'; g.fillRect(0, 0, VW, VH);
    g.font = '900 46px system-ui, -apple-system, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#3a1c10'; g.lineJoin = 'round'; g.strokeText('LAYER HOP', VW / 2, 92); g.fillStyle = '#ffd23f'; g.fillText('LAYER HOP', VW / 2, 92);
    const rows = [['walk', 'HOLD AND SLIDE = WALK'], ['jump', 'TAP = JUMP'], ['up', 'SWIPE UP OR DOWN = CHANGE PATH']];
    rows.forEach((r, i) => { g.font = '800 15px system-ui, sans-serif'; g.textAlign = 'left'; g.lineWidth = 4; g.strokeStyle = '#3a1c10'; g.strokeText(r[1], VW / 2 - 96, 152 + i * 34); g.fillStyle = '#fff8e2'; g.fillText(r[1], VW / 2 - 96, 152 + i * 34); hintHand(r[0], VW / 2 - 140, 152 + i * 34, game.t + i * 0.3); });
    const pulse = 1 + Math.sin(game.t * 4) * 0.04; g.save(); g.translate(VW / 2, 292); g.scale(pulse, pulse); g.fillStyle = 'rgba(20,60,10,.5)'; rr(-62, -22, 124, 52, 26); g.fill(); g.fillStyle = '#4cc934'; rr(-62, -26, 124, 52, 26); g.fill(); g.strokeStyle = '#1d5a12'; g.lineWidth = 3; g.stroke(); g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('GO', 0, 1); g.restore();
  }
  if ((game.state === 'over' || game.state === 'win') && game.endT > 0.7) {
    const win = game.state === 'win'; g.fillStyle = 'rgba(40,14,4,.3)'; g.fillRect(0, 0, VW, VH);
    g.font = '900 40px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = '#3a1c10'; g.strokeText(win ? 'YOU MADE IT!' : 'OUCH.', VW / 2, 96); g.fillStyle = win ? '#ffd23f' : '#fff8e2'; g.fillText(win ? 'YOU MADE IT!' : 'OUCH.', VW / 2, 96);
    if (win) label(game.coins + ' of ' + COINS.length + ' coins', VW / 2, 146, 16);
    g.save(); g.translate(VW / 2, 200); g.fillStyle = '#4cc934'; rr(-80, -24, 160, 48, 24); g.fill(); g.strokeStyle = '#1d5a12'; g.lineWidth = 3; g.stroke(); g.font = '900 24px system-ui, sans-serif'; g.fillStyle = '#fff'; g.fillText('AGAIN', 0, 1); g.restore();
  }
}

// ---------- fingers ----------
type Ptr = { x0: number; y0: number; x: number; y: number; t0: number; hist: { x: number; y: number; t: number }[]; used: boolean; far: number };
const ptrs = new Map<number, Ptr>();
function press() {
  if (!AC) { try { AC = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { /* no sound */ } } AC?.resume();
  if (game.state === 'title') { game.state = 'play'; return true; }
  if ((game.state === 'over' || game.state === 'win') && game.endT > 0.7) { reset(); game.state = 'play'; return true; }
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
function steer() {   // the finger that has slid furthest sideways steers: how far it is from where it first touched
  let best = 0; const reach = Math.max(36, innerWidth * 0.06);
  for (const p of ptrs.values()) {
    let d = p.x - p.x0; if (Math.abs(d) > reach * 1.25) { p.x0 = p.x - Math.sign(d) * reach * 1.25; d = p.x - p.x0; }   // the start spot follows a long slide
    const v = Math.abs(d) < reach * 0.22 ? 0 : Math.max(-1, Math.min(1, d / reach)); if (Math.abs(v) > Math.abs(best)) best = v;
  }
  input.steer = keys.r - keys.l || best;
}
const keys = { l: 0, r: 0 };
addEventListener('keydown', (e) => {
  if (e.repeat) return; if (press()) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.l = 1; if (e.key === 'ArrowRight' || e.key === 'd') keys.r = 1;
  if (e.key === ' ') jump(); if (e.key === 'ArrowUp' || e.key === 'w') hopTo(1); if (e.key === 'ArrowDown' || e.key === 's') hopTo(-1); steer();
});
addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') keys.l = 0; if (e.key === 'ArrowRight' || e.key === 'd') keys.r = 0; steer(); });

// ---------- go ----------
let last = 0, paused = false;
function frame(ms: number) { if (!paused) { const dt = Math.min(0.033, (ms - last) / 1000 || 0.016); last = ms; if (innerWidth >= innerHeight || innerWidth > 700) update(dt); draw(); requestAnimationFrame(frame); } }
(window as any).LY = { game, hero, input, jump, hopTo, reset, press, PATHS, step(sec: number, n = 1) { paused = true; for (let i = 0; i < n; i++) update(sec / n); draw(); } };
buildScenery(); reset();
load().then(() => { document.getElementById('loading')?.remove(); if (Q.has('shot')) { paused = true; update(0.016); draw(); (window as any).LY.ready = true; } else requestAnimationFrame(frame); });
