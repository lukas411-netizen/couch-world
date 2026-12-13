// LEVEL 2's BOSS FIGHT, REDONE (Luke 2026-12-07/08): Chad Cheddar first, then the final boss Don Camembert, as flat pictures
// like the mini bosses (public/boss2/, made by art/pipeline/minis/don/prep.py). Luke's plan: "Chad: flexes, charges, two-handed
// smash; beat with kicks" and he drops THE CHEESE PICK; "Don: each cheese-pick poke takes a piece until one is left". Luke
// picked the Don fight as a mix of two ideas: he sits in a fondue pot over a candle ladling hot cheese at Dad (kick the candle
// out), then he spills out as a runny puddle that slides at Dad (jump it); when he firms up, poke a piece off with the pick.
// Same outside shape as boss.ts's BossFight, so main.ts runs it the same way (strike, stomp, update, tap, pullV, dispose).
import * as THREE from 'three';
import { bossCss, DAD_HP, type BossEnv, type DadAt } from './boss';

export const DON_NAME = 'DON CAMEMBERT';
const BASE = (() => { try { return (import.meta as any).env?.BASE_URL ?? '/'; } catch { return '/'; } })();
const CHAD_HP = 4, DON_HP = 6;

type Step = { who: 'boss' | 'dad' | 'mom' | 'card' | 'wait'; text?: string; dur: number; fn?: () => void };
type ChadMode = 'flex' | 'charge' | 'back' | 'hop' | 'slam' | 'dazed' | 'ko';
type DonMode = 'enter' | 'pot' | 'cool' | 'spill' | 'slide' | 'firm' | 'gather' | 'relight';
interface Shot { m: THREE.Mesh; x: number; y: number; vx: number; vy: number; t: number; kind: 'blob' | 'wave' }
interface Bit { m: THREE.Mesh; x: number; y: number; vx: number; vy: number; t: number }

const CHAD_FLEX = ['DO YOU EVEN AGE, BRO?', 'SHARP. EXTRA SHARP.', 'FEEL THE BURN. AND THE CHEDDAR.', 'NOBODY GRATES THE CHAD.'];
const CHAD_OW = ['BRO!', 'NOT THE FACE, BRO!', 'MY GAINS!', 'THAT WAS MY GOOD SIDE!'];
const DAD_CHAD = ['Sit down, Chad.', 'Mild. Very mild.', "That's enough cheddar."];
const DON_LADLE = ['HAVE SOME FONDUE.', 'IT IS RUDE TO REFUSE.', 'CAREFUL. IT IS HOT.'];
const DON_OW = ['MY RIND!', 'THAT WAS A GOOD PIECE!', 'YOU ANIMAL. USE A CRACKER.', 'I AM IMPORTED!'];
const DAD_POKE = ['One piece.', "Don't mind if I do.", 'Little bit more.', 'Just a sliver.'];
const DON_LAST = ['Tell my rind... I was soft on the inside.', 'I was aged. I was respected. I was on a cracker.', 'Ninety-eight was a good year. For cheese.'];

const loader = new THREE.TextureLoader();
const texCache: Record<string, THREE.Texture> = {};
function tex(name: string) { return (texCache[name] ??= (() => { const t = loader.load(`${BASE}boss2/${name}.png`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })()); }
const SIZES: Record<string, [number, number]> = { donPot: [537, 560], donMelt: [560, 488], donStand: [526, 560], chad: [408, 560], pick: [87, 300], flame: [60, 78] };
export function preloadDon() { Object.keys(SIZES).forEach(tex); }
/** a flat picture standing on its bottom middle, `tall` world units high */
function pic(name: string, tall: number) {
  const [w, h] = SIZES[name], g = new THREE.PlaneGeometry(tall * w / h, tall); g.translate(0, tall / 2, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex(name), transparent: true, alphaTest: 0.04, depthWrite: false, fog: false, toneMapped: false }));
  m.renderOrder = 45; return m;
}
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let blobT: THREE.Texture | null = null, waveT: THREE.Texture | null = null, chunkT: THREE.Texture | null = null, starT: THREE.Texture | null = null;
const blob = () => (blobT ??= canvasTex(96, 96, (g) => {   // a dollop of hot fondue, steaming
  const r = g.createRadialGradient(40, 40, 4, 48, 52, 40); r.addColorStop(0, '#fffbe6'); r.addColorStop(0.5, '#f6dc8a'); r.addColorStop(1, '#d9a83a');
  g.fillStyle = r; g.beginPath(); g.moveTo(48, 12); g.bezierCurveTo(84, 14, 90, 60, 76, 78); g.bezierCurveTo(62, 92, 30, 92, 18, 76); g.bezierCurveTo(4, 56, 14, 12, 48, 12); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(36, 32, 10, 6, -0.5, 0, Math.PI * 2); g.fill();
}));
const wave = () => (waveT ??= canvasTex(128, 64, (g) => {   // Chad's slam, running along the floor
  const r = g.createLinearGradient(0, 64, 0, 0); r.addColorStop(0, 'rgba(255,170,40,.95)'); r.addColorStop(1, 'rgba(255,230,120,0)');
  g.fillStyle = r; g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(64, -20, 128, 64); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(14, 60); g.quadraticCurveTo(64, 4, 114, 60); g.stroke();
}));
const chunk = () => (chunkT ??= canvasTex(64, 64, (g) => {   // a little wedge of camembert: white rind, creamy inside
  g.fillStyle = '#fff6dd'; g.beginPath(); g.moveTo(6, 54); g.lineTo(58, 54); g.lineTo(32, 8); g.closePath(); g.fill();
  g.fillStyle = '#f4dc92'; g.beginPath(); g.moveTo(14, 50); g.lineTo(50, 50); g.lineTo(32, 18); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(80,60,30,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(6, 54); g.lineTo(58, 54); g.lineTo(32, 8); g.closePath(); g.stroke();
}));
const star = () => (starT ??= canvasTex(64, 64, (g) => {
  g.fillStyle = '#ffe14a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 28; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill();
  g.strokeStyle = '#7a5a00'; g.lineWidth = 3; g.stroke();
}));
const sprite = (t: THREE.Texture, w: number, h: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = 60; return m; };

export class DonFight {
  phase: 'intro' | 'fight' | 'win' | 'lose' | 'done' = 'intro';
  hp = CHAD_HP; hpMax = CHAD_HP; dadHp = DAD_HP;
  x = 0; t = 0; pullV = 0;
  private stage: 'chad' | 'pick' | 'don' = 'chad';
  private cm: ChadMode = 'flex'; private dm: DonMode = 'enter'; private mt = 0; private seq = 0;
  private by = 0; private bvy = 0; private kx = 0; private dir = -1; private inv = 0; private flash = 0; private slideN = 0; private pokes = 0; private lit = true; private ladleT = 1.2; private spinV = 0;
  private chad: THREE.Mesh; private pot: THREE.Mesh; private flame: THREE.Mesh; private melt: THREE.Mesh; private firm: THREE.Mesh; private pickM: THREE.Mesh; private dadPick: THREE.Mesh;
  private stars: THREE.Mesh[] = []; private shots: Shot[] = []; private bits: Bit[] = [];
  private pickAt = { x: 0, y: 0, vy: 0, on: false, t: 0 }; private poke = 0; private donS = 1;
  private bar: HTMLElement; private dbar: HTMLElement; private sayEl: HTMLElement; private sayT = 0; private said: Record<string, number> = {}; private els: HTMLElement[] = [];
  private steps: Step[] = []; private si = -1; private st = 0; private lastLine = DON_LAST[Math.floor(Math.random() * DON_LAST.length)];

  constructor(private env: BossEnv) {
    bossCss(); preloadDon();
    const e = env, F = e.floorY, W = e.halfW();
    this.chad = pic('chad', 3.0); this.pot = pic('donPot', 2.7); this.melt = pic('donMelt', 1.6); this.firm = pic('donStand', 2.3); this.flame = pic('flame', 0.22);
    this.pickM = pic('pick', 0.9); this.dadPick = pic('pick', 0.75); this.dadPick.renderOrder = 70;
    for (const m of [this.chad, this.pot, this.melt, this.firm, this.flame, this.pickM, this.dadPick]) { m.visible = false; e.scene.add(m); }
    this.flame.renderOrder = 46;
    for (let i = 0; i < 3; i++) { const s = sprite(star(), 0.32, 0.32); s.visible = false; e.scene.add(s); this.stars.push(s); }
    this.x = W + 3; this.by = F; this.chad.visible = true;

    this.bar = document.createElement('div'); this.bar.id = 'bossBar'; this.setBar('CHAD CHEDDAR', 'HASSLE No. 2', CHAD_HP);
    this.dbar = document.createElement('div'); this.dbar.id = 'dadBar';
    this.dbar.innerHTML = `${e.mug ? `<img alt="" src="${e.mug}">` : ''}<b>${e.name}</b><div class="hp">${'<span></span>'.repeat(DAD_HP)}</div>`;
    this.sayEl = document.createElement('div'); this.sayEl.className = 'bsay';
    document.body.append(this.bar, this.dbar); e.pops.appendChild(this.sayEl);

    this.steps = e.short
      ? [{ who: 'wait', dur: 0.5, fn: () => e.audio.sfx('bossAppear') }, { who: 'boss', text: 'BRO. YOU AGAIN?', dur: 1.8, fn: () => e.audio.startBoss(1) }, { who: 'dad', text: 'Me again.', dur: 1.2 }]
      : [{ who: 'dad', text: 'Smells like a party down here.', dur: 1.9, fn: () => e.audio.sfx('bossAppear') },
        { who: 'boss', text: "BRO. THIS IS DON'S CUSHION.", dur: 2.0 },
        { who: 'card', dur: 2.1, fn: () => { this.card('HASSLE No. 2', 'CHAD<br>CHEDDAR'); e.audio.startBoss(1); e.shake(0.5); e.vibrate(60); } },
        { who: 'boss', text: 'YOU WANT DON? YOU GO THROUGH THE CHAD.', dur: 2.4 },
        { who: 'dad', text: "I'd rather go through the couch.", dur: 1.9 }];
    this.next();
  }

  // ---------------------------------------------------------------- talking
  private setBar(name: string, small: string, n: number) { this.bar.innerHTML = `<div class="bn"><b>${name}</b><i>${small}</i></div><div class="bx">${'<span></span>'.repeat(n)}</div>`; }
  private next() {
    this.si++; this.st = 0; this.sayT = 0; this.sayEl.classList.remove('on');
    const s = this.steps[this.si]; if (!s) return;
    s.fn?.();
    if (s.who === 'boss' && s.text) this.bossSay(s.text, s.dur + 0.2);
    else if (s.who === 'dad' && s.text) this.env.say(s.text, s.dur + 0.3);
    else if (s.who === 'mom' && s.text) this.env.say(s.text, s.dur + 0.3, 3);
  }
  private bossSay(text: string, secs = 2) { this.sayEl.textContent = text; this.sayEl.classList.add('on'); this.sayT = secs; }
  private pick(key: string, list: string[]) { const n = this.said[key] ?? 0; this.said[key] = n + 1; return list[n % list.length]; }
  private card(small: string, big: string, cls = '') { const c = document.createElement('div'); c.className = 'bcard ' + cls; c.innerHTML = `<i>${small}</i><b>${big}</b>`; document.body.appendChild(c); this.els.push(c); setTimeout(() => c.remove(), cls ? 3300 : 2400); }
  tap(): boolean {
    if (this.phase === 'intro') { if (this.st > 0.25) { if (this.si >= this.steps.length - 1) this.begin(); else this.next(); } return true; }
    if (this.phase === 'win') { if (this.si >= 1 && this.st > 0.3) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); } return true; }
    return this.phase !== 'fight';
  }
  private begin() { this.phase = 'fight'; this.sayEl.classList.remove('on'); this.sayT = 0; this.bar.classList.add('on'); this.dbar.classList.add('on'); this.chadMode('flex'); this.env.audio.startBoss(1); }
  private finish(won: boolean) { if (this.phase === 'done') return; this.phase = 'done'; this.env.end(won); }

  private get home() { return this.env.halfW() - 1.2; }
  /** where the candle flame is under the pot */
  private get flameAt(): [number, number] { const tall = 2.7, w = tall * 537 / 560; return [this.x + (0.4778 - 0.5) * w, this.env.floorY + (1 - 0.8177) * tall]; }

  // ---------------------------------------------------------------- being hit
  get canHit() { return this.phase === 'fight' && this.inv <= 0; }
  strike(cx: number, cy: number, r: number, dir: number): '' | 'boss' | 'note' {
    if (this.phase !== 'fight') return '';
    const e = this.env, F = e.floorY;
    if (this.stage === 'don') this.poke = 0.25;
    // hot cheese in the air: kicked away
    for (const s of this.shots) if (s.kind === 'blob' && Math.hypot(s.x - cx, s.y - cy) < r + 0.3) { this.shotGone(s, true); e.audio.sfx('chzSplat'); return 'note'; }
    if (!this.canHit) return '';
    if (this.stage === 'chad') {
      if (this.cm === 'ko' || this.cm === 'charge' || this.cm === 'hop' || this.cm === 'slam') return '';
      if (Math.abs(cx - this.x) > r + 0.75 || cy > F + 3.0) return '';
      this.chadHit(dir); return 'boss';
    }
    if (this.stage !== 'don') return '';
    // the candle: kick it out and the pot goes cold
    if (this.dm === 'pot' && this.lit) { const [fx, fy] = this.flameAt; if (Math.hypot(cx - fx, cy - fy) < r + 0.45) { this.candleOut(); return 'note'; } }
    if (this.dm === 'firm' && Math.abs(cx - this.x) < r + 0.8 * this.donS && cy < F + 2.3 * this.donS + 0.3) { this.donHit(dir); return 'boss'; }
    if (this.dm === 'pot' && !this.said.potKick && Math.abs(cx - this.x) < r + 1.0) { this.said.potKick = 1; e.say('Pot is too hot. The candle!', 1.8); }
    return '';
  }
  stomp(x: number, _prevY: number, y: number): boolean {
    // Chad's head is flat and the firm Don is soft: a stomp counts on both
    if (this.phase !== 'fight' || this.inv > 0) return false;
    const F = this.env.floorY;
    if (this.stage === 'chad' && (this.cm === 'flex' || this.cm === 'dazed' || this.cm === 'back') && Math.abs(x - this.x) < 0.7 && y < F + 3.05 && y > F + 2.5) { this.chadHit(0); return true; }
    if (this.stage === 'don' && this.dm === 'firm' && Math.abs(x - this.x) < 0.8 * this.donS && y < F + 2.2 * this.donS && y > F + 1.4 * this.donS) { this.donHit(0); return true; }
    return false;
  }
  private boxHit() { const i = this.hpMax - this.hp - 1, box = this.bar.querySelectorAll('.bx span')[i] as HTMLElement | undefined; if (box) box.className = 'd hit'; }
  private chadHit(dir: number) {
    const e = this.env, F = e.floorY;
    this.hp--; this.boxHit(); this.inv = 0.5; this.flash = 1; e.audio.sfx('bossOw', 0.8, 0.8); e.shake(0.4); e.vibrate(40); e.hitStop(0.08);
    e.emit(this.x, F + 2, 0.5, 18, { color: [0xff9a1f, 0xffc04a, 0xffffff], speed: 5, up: 2, size: 0.13, life: 0.6, g: 8 });
    this.x += (dir || 1) * 0.5;
    if (this.hp <= 0) { this.chadKo(); return; }
    if (this.hp % 2) this.bossSay(this.pick('cow', CHAD_OW), 1.3); else e.say(this.pick('dc', DAD_CHAD), 1.6);
    this.chadMode(this.seq % 2 ? 'charge' : 'hop');
  }
  private donHit(dir: number) {
    const e = this.env, F = e.floorY;
    this.hp--; this.boxHit(); this.inv = 0.4; this.flash = 1; this.pokes++;
    e.audio.sfx('chzChunk'); e.audio.sfx('bossOw', 0.7, 1.1); e.shake(0.35); e.vibrate(40); e.hitStop(0.07);
    for (let k = 0; k < 3; k++) this.bit(this.x + (Math.random() - 0.5) * 0.8, F + 1.2 * this.donS + k * 0.2, (dir || (Math.random() < 0.5 ? -1 : 1)) * (2 + Math.random() * 3));
    e.emit(this.x, F + 1.4 * this.donS, 0.5, 14, { color: [0xfff6dd, 0xf4dc92, 0xffffff], speed: 4, up: 2, size: 0.12, life: 0.6, g: 8 });
    if (this.hp <= 1) { this.win(); return; }
    if (this.pokes % 2) e.say(this.pick('dp', DAD_POKE), 1.4); else this.bossSay(this.pick('dow', DON_OW), 1.5);
    if (this.pokes >= 2) this.donMode('gather');
  }
  private bit(x: number, y: number, vx: number) {
    const m = sprite(chunk(), 0.36, 0.36); m.position.set(x, y, 0.7); this.env.scene.add(m);
    this.bits.push({ m, x, y, vx, vy: 6 + Math.random() * 3, t: 0 });
  }
  private chadKo() {
    const e = this.env, F = e.floorY;
    this.chadMode('ko'); this.kx = this.x; this.bvy = 11; this.spinV = 9; e.audio.sfx('bossWin', 0.6); e.shake(0.6); e.vibrate(90); e.hitStop(0.16);
    this.card('CHAD CHEDDAR', 'GRATED!'); this.bossSay('TELL DON... I WAS SHARP...', 1.8);
    this.pickAt = { x: this.x, y: F + 2.2, vy: 6, on: true, t: 0 }; this.pickM.visible = true; this.stage = 'pick';
    e.emit(this.x, F + 2, 0.5, 40, { color: [0xff9a1f, 0xffe14a, 0xffffff, 0xff2d55], speed: 9, size: 0.15, life: 0.9, spread: 2 });
    setTimeout(() => { if (this.phase === 'fight') e.say('Ooh. A cheese pick.', 1.6); }, 1200);
  }
  private gotPick() {
    const e = this.env;
    this.pickAt.on = false; this.pickM.visible = false; this.dadPick.visible = true;
    e.audio.sfx('puffGet'); e.shake(0.3); e.vibrate(60); e.hitStop(0.12);
    e.emit(this.pickAt.x, e.floorY + 0.6, 0.6, 30, { color: [0xffffff, 0xe0352f, 0xffe14a, 0xbfd8ff], speed: 6, size: 0.12, life: 0.7, spread: 1.4 });
    this.card('FOUND IT', 'THE CHEESE<br>PICK!');
    // and here he comes
    this.stage = 'don'; this.hp = this.hpMax = DON_HP; this.setBar(DON_NAME, 'THE BIG CHEESE', DON_HP);
    this.x = this.env.halfW() + 3; this.pot.visible = true; this.flame.visible = true; this.lit = true; this.donMode('enter');
  }
  private candleOut() {
    const e = this.env, [fx, fy] = this.flameAt;
    this.lit = false; this.flame.visible = false; e.audio.sfx('chzSnap'); e.vibrate(30);
    e.emit(fx, fy + 0.2, 0.6, 12, { color: [0x777777, 0xaaaaaa, 0xdddddd], speed: 1.2, up: 2.5, size: 0.16, life: 1.0, grow: 1.4 });
    this.bossSay('MY FLAME! I AM SETTING!', 1.6); this.donMode('cool');
  }
  private win() {
    const e = this.env; this.phase = 'win'; e.audio.stopBoss(); e.hitStop(0.25); this.clearShots(); this.bar.classList.remove('on');
    this.steps = [
      { who: 'boss', text: this.lastLine.toUpperCase(), dur: 2.8, fn: () => e.audio.sfx('bossOw') },
      { who: 'dad', text: "I'll just... put you on a cracker.", dur: 2.0 },
      { who: 'wait', dur: 1.2, fn: () => { this.eaten(); } },
      { who: 'mom', text: 'Is somebody EATING down there?', dur: 2.0 },
      { who: 'dad', text: '...No.', dur: 1.4 }];
    this.si = -1; this.next();
  }
  private eaten() {
    const e = this.env; this.firm.visible = false; this.melt.visible = false; this.donS = 0;
    e.audio.sfx('chzChunk'); e.audio.sfx('bossWin'); e.shake(0.4); e.vibrate(120);
    e.emit(this.x, e.floorY + 0.5, 0.6, 40, { color: [0xfff6dd, 0xf4dc92, 0xffe14a, 0xffffff], speed: 6, up: 3, size: 0.14, life: 0.9, spread: 1.6 });
    this.card('AGED 28 YEARS', 'SAY<br>CHEESE!', 'win'); e.reward(5); this.burst = this.t;
  }
  private burst = -1;
  get beaten() { return this.burst >= 0; }
  dadWasHit() {
    const e = this.env; this.dadHp--;
    const pips = this.dbar.querySelectorAll('.hp span'); (pips[this.dadHp] as HTMLElement | undefined)?.classList.add('d');
    this.dbar.classList.remove('ow'); void this.dbar.offsetWidth; this.dbar.classList.add('ow');
    e.audio.sfx('dadOuch'); e.shake(0.45); e.vibrate(80); e.hitStop(0.08);
    if (this.dadHp <= 0) {
      this.phase = 'lose'; this.st = 0; this.clearShots(); e.audio.stopBoss(); e.audio.sfx('bossLose'); setTimeout(() => e.audio.sfx('bossLaugh'), 500);
      this.bossSay(this.stage === 'chad' ? 'CHEDDAR BETTER LUCK NEXT TIME, BRO!' : 'YOU ARE NOT AGED ENOUGH.', 2.2);
    }
  }

  // ---------------------------------------------------------------- moves
  private chadMode(m: ChadMode) { this.cm = m; this.mt = 0; if (m === 'flex') this.bossSay(this.pick('flex', CHAD_FLEX), 1.4); }
  private donMode(m: DonMode) { this.dm = m; this.mt = 0; if (m === 'firm') this.pokes = 0; }
  private shotGone(s: Shot, splat: boolean) { this.env.scene.remove(s.m); this.shots.splice(this.shots.indexOf(s), 1); if (splat) this.env.emit(s.x, s.y, 0.7, 8, { color: [0xfff6dd, 0xf4dc92, 0xffffff], speed: 3, size: 0.1, life: 0.4 }); }
  private clearShots() { for (const s of [...this.shots]) this.shotGone(s, false); }
  private ladle(dad: DadAt) {
    const e = this.env, F = e.floorY, hx = this.x - 0.9, hy = F + 2.3, tx = dad.x, ty = F + 0.6, T = 1.0, g = 9;
    const m = sprite(blob(), 0.5, 0.5); m.position.set(hx, hy, 0.7); e.scene.add(m);
    this.shots.push({ m, x: hx, y: hy, vx: (tx - hx) / T, vy: (ty - hy + 0.5 * g * T * T) / T, t: 0, kind: 'blob' });
    e.audio.swish(); if ((this.said.ladle ?? 0) < 6 && Math.random() < 0.5) this.bossSay(this.pick('ladle', DON_LADLE), 1.2);
  }
  private slam() {
    const e = this.env, F = e.floorY; e.shake(0.6); e.vibrate(70); e.audio.sfx('bossSlam');
    e.emit(this.x, F + 0.1, 0.5, 20, { color: [0xd9c3a0, 0xf2e6cf, 0xffc04a], speed: 4, up: 1, size: 0.14, life: 0.5, spread: 1.5 });
    for (const d of [-1, 1]) { const m = sprite(wave(), 1.0, 0.5); m.position.set(this.x, F + 0.25, 0.7); e.scene.add(m); this.shots.push({ m, x: this.x, y: F + 0.25, vx: d * 7.5, vy: 0, t: 0, kind: 'wave' }); }
  }

  // ---------------------------------------------------------------- every frame
  update(dt: number, dad: DadAt) {
    const e = this.env, F = e.floorY, W = e.halfW(); this.t += dt; this.mt += dt; this.st += dt; this.pullV = 0;
    if (this.inv > 0) this.inv -= dt; if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4); if (this.poke > 0) this.poke -= dt;
    const onGround = dad.y < F + 0.45;
    let sq = 1, lean = 0;

    if (this.phase === 'intro') {
      this.x += ((this.si >= 1 ? this.home : W + 3) - this.x) * Math.min(1, dt * 2.4);
      const s = this.steps[this.si]; if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.begin(); else this.next(); }
    } else if (this.phase === 'win') {
      const s = this.steps[this.si]; if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); }
      if (this.beaten && this.t - this.burst < 2.2 && Math.random() < dt * 14) e.emit((Math.random() * 2 - 1) * W, F + 9 + Math.random() * 3, 0.5, 1, { color: [0xfff6dd, 0xf4dc92, 0xffe14a, 0xffffff], speed: 1, up: -2, size: 0.16, life: 2.2, g: 2 });
      this.donS += ((this.beaten ? 0 : 0.35) - this.donS) * Math.min(1, dt * 5);
    } else if (this.phase === 'lose') {
      if (this.st > 2.0) this.finish(false);
    } else if (this.phase === 'fight' && this.stage === 'chad') {
      const m = this.cm, toward = Math.sign(dad.x - this.x) || -1;
      if (m === 'flex') { this.x += (this.home - this.x) * Math.min(1, dt * 3); sq = 1 + Math.sin(this.t * 9) * 0.04; if (this.mt > 1.6) { this.seq++; this.chadMode(this.seq % 2 ? 'charge' : 'hop'); if (this.cm === 'charge') { this.dir = toward; this.bossSay('CHARGE!', 0.9); } } }
      else if (m === 'charge') {
        if (this.mt < 0.45) { lean = -this.dir * 0.12; this.x -= this.dir * dt * 0.6; }   // wind-up: rocks back
        else { this.x += this.dir * 8.5 * dt; lean = this.dir * 0.22; if (Math.random() < dt * 20) e.emit(this.x - this.dir * 0.3, F + 0.05, 0.4, 1, { color: [0xd9c3a0, 0xf2e6cf], speed: 1, up: 0.5, size: 0.1, life: 0.3 }); }
        if (Math.abs(this.x) > W - 0.5 && this.mt > 0.5) { this.x = Math.sign(this.x) * (W - 0.5); this.chadMode('dazed'); e.audio.sfx('bossSlam', 0.5); e.shake(0.3); this.bossSay('WALL. BRO.', 1.0); }
      } else if (m === 'hop') {
        if (this.mt < 0.4) sq = 1 - this.mt * 0.4;
        else { if (this.bvy === 0 && this.by <= F) { this.bvy = 13; this.dir = toward; } this.x += (dad.x - this.x) * Math.min(1, dt * 2.5); this.bvy -= 30 * dt; this.by += this.bvy * dt; sq = 1.08;
          if (this.by <= F && this.bvy < 0) { this.by = F; this.bvy = 0; this.slam(); this.chadMode('slam'); } }
      } else if (m === 'slam') { sq = 0.85 + Math.min(0.15, this.mt * 0.5); if (this.mt > 0.6) this.chadMode('dazed'); }
      else if (m === 'dazed') { lean = Math.sin(this.t * 6) * 0.08; if (this.mt > 1.6) this.chadMode('back'); }
      else if (m === 'back') { this.x += Math.sign(this.home - this.x) * Math.min(Math.abs(this.home - this.x), 2.6 * dt); if (Math.abs(this.home - this.x) < 0.05) this.chadMode('flex'); }
      // touching Chad while he charges or lands on you
      if (!dad.safe && (m === 'charge' && this.mt > 0.45 || m === 'hop' && this.bvy < 0) && Math.abs(dad.x - this.x) < 0.7 && dad.y < this.by + 2.6 && dad.y + 1.5 > this.by) e.dadHurt(Math.sign(dad.x - this.x) || -1);
      if (m !== 'charge' && m !== 'hop' && Math.abs(dad.x - this.x) < 0.6 && dad.y < F + 2.5) this.pullV = (Math.sign(dad.x - this.x) || -1) * 6;   // nobody walks through Chad
    }

    if (this.cm === 'ko') {   // off he flies, spinning
      this.bvy -= 24 * dt; this.by += this.bvy * dt; this.kx += 3 * dt; this.chad.rotation.z -= this.spinV * dt;
      if (this.by < F - 6) this.chad.visible = false;
    }
    // ---- the cheese pick, dropped by Chad
    if (this.stage === 'pick' && this.phase === 'fight') {
      const p = this.pickAt; p.t += dt;
      if (p.y > F + 0.05 || p.vy > 0) { p.vy -= 18 * dt; p.y += p.vy * dt; if (p.y < F + 0.05) { p.y = F + 0.05; p.vy = 0; e.audio.sfx('chzSnap', 0.4, 1.6); } }
      this.pickM.position.set(p.x, p.y + Math.abs(Math.sin(p.t * 3)) * 0.15, 0.6); this.pickM.rotation.z = Math.sin(p.t * 4) * 0.15;
      if (Math.random() < dt * 8) e.emit(p.x + (Math.random() - 0.5) * 0.4, p.y + 0.4 + Math.random() * 0.5, 0.7, 1, { color: [0xffffff, 0xffe14a], speed: 0.5, up: 0.6, size: 0.08, life: 0.5 });
      if (p.vy === 0 && Math.abs(dad.x - p.x) < 0.6 && dad.y < F + 1.5) this.gotPick();
    }
    // ---- Don
    if (this.phase === 'fight' && this.stage === 'don') {
      const m = this.dm;
      if (m === 'enter') {
        this.x += (this.home - this.x) * Math.min(1, dt * 2.2);
        if (this.mt > 0.3 && !this.said.enter) { this.said.enter = 1; this.bossSay('CHAD. YOU WERE SUPPOSED TO BE SHARP.', 2.0); e.audio.sfx('bossAppear'); }
        if (this.mt > 2.3 && this.said.enter === 1) { this.said.enter = 2; this.card('THE BIG CHEESE', 'DON<br>CAMEMBERT'); e.shake(0.5); }
        if (this.mt > 4.2 && this.said.enter === 2) { this.said.enter = 3; this.bossSay('SIT. HAVE SOME FONDUE.', 1.6); }
        if (this.mt > 5.6) { this.donMode('pot'); this.ladleT = 0.8; e.say('Kick out the candle.', 1.8); }
      } else if (m === 'pot') {
        this.x += (this.home - this.x) * Math.min(1, dt * 3);
        this.ladleT -= dt; if (this.ladleT <= 0) { this.ladleT = this.hp <= 3 ? 1.1 : 1.5; this.ladle(dad); }
        if (Math.abs(dad.x - this.x) < 1.1 && dad.y < F + 1.8) this.pullV = -5;   // the pot is hot: he is pushed back off it
      } else if (m === 'cool') { if (this.mt > 1.0) { this.donMode('spill'); e.audio.sfx('chzString'); this.bossSay('WHOA WHOA WHOA-', 1.0); } }
      else if (m === 'spill') { if (this.mt > 0.7) { this.donMode('slide'); this.slideN = 0; this.dir = -1; this.x -= 1.0; } }
      else if (m === 'slide') {
        const sp = this.hp <= 3 ? 6.2 : 5.0; this.x += this.dir * sp * dt;
        if (this.dir < 0 && this.x < -W + 1.2) { this.dir = 1; this.slideN++; }
        if (this.dir > 0 && this.x > W - 1.4) { this.dir = -1; this.slideN++; }
        if (this.slideN >= (this.hp <= 3 ? 3 : 2) && Math.abs(this.x + 0.6) < 0.25) {   // he sets up out in the middle of the cushion, well away from his pot
          this.donMode('firm'); e.audio.sfx('chzSniff'); this.bossSay('OOF. I AM SETTING UP.', 1.4); if (!this.said.firm) { this.said.firm = 1; e.say('Now. Poke him!', 1.5); } }
        if (!dad.safe && onGround && Math.abs(dad.x - this.x) < 1.15) e.dadHurt(Math.sign(dad.x - this.x) || -1);
        if (!this.said.slide) { this.said.slide = 1; e.say('Jump it!', 1.2); }
      } else if (m === 'firm') { if (this.mt > (this.hp <= 3 ? 2.4 : 3.0)) this.donMode('gather'); }
      else if (m === 'gather') {
        this.x += Math.sign(this.home - this.x) * Math.min(Math.abs(this.home - this.x), 3 * dt);
        if (Math.abs(this.home - this.x) < 0.05) { this.donMode('relight'); this.bossSay('I HAVE MATCHES.', 1.3); }
      } else if (m === 'relight') { if (this.mt > 1.0) { this.lit = true; this.flame.visible = true; e.audio.sfx('chzSnap', 0.5, 0.7); this.donMode('pot'); this.ladleT = 1.0; } }
    }
    // ---- shots
    for (const s of [...this.shots]) {
      s.t += dt;
      if (s.kind === 'blob') { s.vy -= 9 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.m.rotation.z += dt * 4; if (Math.random() < dt * 6) e.emit(s.x, s.y + 0.2, 0.6, 1, { color: [0xffffff], speed: 0.3, up: 1, size: 0.08, life: 0.5, grow: 1.2 }); }
      else { s.x += s.vx * dt; s.m.scale.set(1 + s.t * 0.4, 1 - Math.min(0.6, s.t * 0.5), 1); }
      s.m.position.set(s.x, s.y, 0.7);
      const hitDad = s.kind === 'blob' ? Math.abs(s.x - dad.x) < 0.4 && s.y > dad.y - 0.1 && s.y < dad.y + 1.5 : Math.abs(s.x - dad.x) < 0.45 && onGround;
      if (!dad.safe && this.phase === 'fight' && hitDad) { e.dadHurt(Math.sign(dad.x - s.x) || -1); this.shotGone(s, true); continue; }
      if (s.kind === 'blob' && s.y < F + 0.1) { this.shotGone(s, true); continue; }
      if (s.kind === 'wave' && (Math.abs(s.x) > W + 0.5 || s.t > 1.2)) { this.shotGone(s, false); continue; }
    }
    for (const b of [...this.bits]) {
      b.t += dt; b.vy -= 24 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < F + 0.15) { b.y = F + 0.15; b.vy = Math.abs(b.vy) * 0.4; b.vx *= 0.7; }
      b.m.position.set(b.x, b.y, 0.7); b.m.rotation.z = b.t * 8 * Math.sign(b.vx || 1);
      if (b.t > 2.2) { e.scene.remove(b.m); this.bits.splice(this.bits.indexOf(b), 1); }
    }

    // ---- how they look
    const fl = this.flash > 0 ? 1.6 : 1, breath = Math.sin(this.t * 3.2) * 0.03, faceK = dad.x < this.x ? 1 : -1;   // the pictures face the camera; flip so they lean toward Dad
    if (this.chad.visible) {
      if (this.cm !== 'ko') { this.by = this.cm === 'hop' ? this.by : F; this.chad.rotation.z = lean; }
      this.chad.position.set(this.cm === 'ko' ? this.kx : this.x, this.by, -0.2); this.chad.scale.set(faceK * (1 + (1 - sq) * 0.5 - breath * 0.5), sq + breath, 1);
      (this.chad.material as THREE.MeshBasicMaterial).color.setScalar(fl);
      const dz = this.cm === 'dazed' && this.phase === 'fight';
      this.stars.forEach((s, i) => { s.visible = dz; const a = this.t * 5 + i * 2.1; s.position.set(this.x + Math.cos(a) * 0.6, F + 3.15 + Math.sin(a) * 0.15, 0.8); s.rotation.z = a; });
    } else this.stars.forEach((s) => (s.visible = false));
    if ((this.stage as string) === 'don') {
      const m = this.dm, pot = m === 'enter' || m === 'pot' || m === 'cool' || m === 'relight' || m === 'spill' && this.mt < 0.35;
      const melt = m === 'slide' || m === 'spill' && this.mt >= 0.35, firm = m === 'firm' || m === 'gather' || this.phase === 'win';
      this.donS = this.phase === 'win' ? this.donS : 0.55 + 0.45 * (this.hp - 1) / (DON_HP - 1);
      this.pot.visible = pot; this.melt.visible = melt; this.firm.visible = firm && this.donS > 0.02;   // when he is out of it, the pot is out of the picture (a squashed empty pot read as a second Don)
      // the empty pot stays at home while Don is out of it
      if (pot) { this.pot.position.set(this.x, F, -0.25); this.pot.scale.set(1 + breath * 0.5 + (m === 'cool' ? Math.sin(this.t * 40) * 0.02 : 0), 1 - breath * 0.3, 1); this.pot.rotation.z = m === 'spill' ? -this.mt * 0.5 : 0; }
      else { this.pot.position.set(this.home, F, -0.25); this.pot.scale.set(0.82, 0.55, 1); this.pot.rotation.z = 0; }
      (this.pot.material as THREE.MeshBasicMaterial).color.setScalar(pot ? fl : 0.6);
      const [fx, fy] = this.flameAt; this.flame.visible = this.lit && pot; this.flame.position.set(fx, fy - 0.11, -0.2); this.flame.scale.set(1 + Math.sin(this.t * 23) * 0.12, 1 + Math.sin(this.t * 17) * 0.2, 1);
      if (melt) { const wob = Math.sin(this.t * 11) * 0.06; this.melt.position.set(this.x, F - 0.05, 0.1); this.melt.scale.set(this.donS * (1.05 + wob), this.donS * (0.5 - wob * 0.5), 1); (this.melt.material as THREE.MeshBasicMaterial).color.setScalar(fl); }
      if (this.firm.visible) { const up = m === 'firm' ? Math.min(1, this.mt * 4) : 1; this.firm.position.set(this.x, F, 0.05); this.firm.scale.set(faceK * this.donS * (1 + breath - (1 - up) * 0.3), this.donS * (up * (1 + breath * 1.5) + (this.flash > 0 ? -0.12 : 0)), 1); (this.firm.material as THREE.MeshBasicMaterial).color.setScalar(fl); this.firm.rotation.z = m === 'gather' ? Math.sin(this.t * 10) * 0.08 : 0; }
    }
    // Dad's cheese pick: held out the way he faces, a jab when he pokes
    if (this.dadPick.visible) {
      const k = Math.sign(this.x - dad.x) || 1, j = this.poke > 0 ? Math.sin((1 - this.poke / 0.25) * Math.PI) : 0;
      this.dadPick.position.set(dad.x + k * (0.45 + j * 0.5), dad.y + 0.85, 0.9); this.dadPick.rotation.z = -k * (Math.PI / 2) * (0.75 + j * 0.25);
      this.dadPick.visible = this.phase !== 'lose';
    }

    if (this.sayT > 0) {
      this.sayT -= dt; if (this.sayT <= 0) this.sayEl.classList.remove('on');
      const top = this.stage === 'chad' ? 3.4 : this.dm === 'slide' ? 1.4 : 3.0, q = e.toScreen(THREE.MathUtils.clamp(this.x - 0.4, -W + 1, W - 1), F + top + 0.5, 0), vw = document.body.clientWidth || window.innerWidth, hw = Math.min(150, vw * 0.39) + 8;
      this.sayEl.style.left = THREE.MathUtils.clamp(q.x, hw, vw - hw) + 'px'; this.sayEl.style.top = Math.max(96, q.y) + 'px';
    }
  }

  get debug() { return { stage: this.stage, chad: this.cm, don: this.dm, mt: +this.mt.toFixed(2), hp: this.hp, x: +this.x.toFixed(2), lit: this.lit, shots: this.shots.length }; }
  /** test hook (window.__boss.hit): one hit on whoever is up */
  damage(dir: number) { if (this.stage === 'chad') this.chadHit(dir); else if (this.stage === 'don') { if (this.dm !== 'firm') this.donMode('firm'); this.donHit(dir); } }
  /** test hooks: skip Chad, or knock one off */
  skipChad() { if (this.stage === 'chad') { this.hp = 1; this.chadHit(1); } if (this.stage === 'pick') { this.pickAt.vy = 0; this.pickAt.y = this.env.floorY + 0.05; this.gotPick(); } }

  dispose() {
    const e = this.env; this.clearShots(); for (const b of this.bits) e.scene.remove(b.m); this.bits = [];
    for (const m of [this.chad, this.pot, this.melt, this.firm, this.flame, this.pickM, this.dadPick, ...this.stars]) e.scene.remove(m);
    e.audio.stopBoss(); this.bar.remove(); this.dbar.remove(); this.sayEl.remove(); for (const el of this.els) el.remove();
  }
}
