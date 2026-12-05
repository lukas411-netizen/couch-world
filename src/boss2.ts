// THE SECOND BOSS (Luke 2026-12-05: "also do another boss for 2000 meters. it can be a totally different setup"; the first
// try was a vacuum: "the vacuum doesnt loook great and we have him in the lower game ... lets do the remote"). THE REMOTE.
// It floats over the cushion out of reach and presses its own buttons, and each button does something to Dad:
//   VOLUME  sound waves roll along the cushion from the walls (jump them). The last one is too loud for its own speaker: it sags, seeing stars.
//   PAUSE   a red beam picks a spot. Stood on it when it fires, he is frozen. Then it comes down on that spot, and sticks in the cushion.
//   REWIND  he is dragged backward across the cushion, into the waves that come from that side.
// It can only be kicked while it is down (sagging or stuck); every kick knocks a battery out of it.
// Same shape as boss.ts's BossFight on the outside, so main.ts runs either one. `freeze` is the one extra: while it is above 0 Dad cannot move.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bossCss, gloss, DAD_HP, type BossEnv, type DadAt } from './boss';

export const REMOTE_NAME = 'THE REMOTE';
const HP = 8, HH = 1.95, HWD = 0.85, HOVER = 6.9;
type Mode = 'enter' | 'idle' | 'vol' | 'loud' | 'aim' | 'lift' | 'drop' | 'stuck' | 'rew' | 'ff';
type Step = { who: 'boss' | 'dad' | 'mom' | 'card' | 'wait'; text?: string; dur: number; fn?: () => void };
interface Wave { m: THREE.Group; x: number; vx: number; t: number }
interface Bit { m: THREE.Object3D; x: number; y: number; vx: number; vy: number; t: number }
type Btn = 'vol' | 'pause' | 'rew' | 'ff';

const VOL_SAY = ['VOLUME UP!', 'LOUDER!', 'CAN YOU HEAR ME NOW?'];
const PAUSE_SAY = ['PAUSE.', 'HOLD THAT THOUGHT.', 'FREEZE FRAME!'];
const REW_SAY = ['REWIND!', 'LET US SEE THAT AGAIN!', 'BACK IT UP!'];
const OW_SAY = ['NOT MY BATTERIES!', 'THOSE WERE DOUBLE A!', 'HEY! NO REFUNDS!', 'OW! MY MUTE BUTTON!'];
const DAD_HIT = ['Batteries out.', 'Hi-ya.', 'Changing the channel.', 'Click.'];
const DAD_OW = ['Too loud!', 'Ow. My ears.', 'Who taught it that?'];

function symbol(kind: Btn): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#231a1a';
  const tri = (x: number, d: number) => { g.beginPath(); g.moveTo(x - d * 9, 32); g.lineTo(x + d * 9, 18); g.lineTo(x + d * 9, 46); g.closePath(); g.fill(); };
  if (kind === 'pause') { g.fillRect(19, 16, 9, 32); g.fillRect(36, 16, 9, 32); }
  else if (kind === 'rew') { tri(21, 1); tri(41, 1); }
  else if (kind === 'ff') { tri(23, -1); tri(43, -1); }
  else { g.fillRect(14, 27, 36, 10); g.fillRect(27, 14, 10, 36); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class RemoteFight {
  g = new THREE.Group();
  phase: 'intro' | 'fight' | 'win' | 'lose' | 'done' = 'intro';
  hp = HP; hpMax = HP; dadHp = DAD_HP;
  x = 0; y = 0; t = 0; pullV = 0; freeze = 0;
  private mode: Mode = 'enter'; private mt = 0; private seq = 0; private p2 = false; private p2Due = false;
  private inv = 0; private flash = 0; private opening = 0; private downFor = 0; private vy = 0; private tx = 0; private side = 1; private sent = 0; private sendT = 0; private sagY = 0;
  private waves: Wave[] = []; private bits: Bit[] = []; private steps: Step[] = []; private si = -1; private st = 0;
  private pupils: THREE.Mesh[] = []; private brows: THREE.Mesh[] = []; private mouth: THREE.Mesh; private ir: THREE.Mesh; private btns = {} as Record<Btn, THREE.Mesh>; private lit: Btn | '' = ''; private litT = 0;
  private stars = new THREE.Group(); private shadow: THREE.Mesh; private beam: THREE.Mesh; private spot: THREE.Mesh;
  private bar: HTMLElement; private dbar: HTMLElement; private sayEl: HTMLElement; private pauseEl: HTMLElement; private sayT = 0; private said: Record<string, number> = {}; private els: HTMLElement[] = [];
  private laugh = 0; private talk = 0; private burstAt = -1; private tilt = 0;
  private waveGeo = [0.85, 0.6, 0.35].map((r) => new THREE.TorusGeometry(r, 0.075, 8, 22, Math.PI)); private waveMat = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  private batGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.5, 12); private batMat = gloss(0x2fbf5a, { emissive: 0x0c3a18 }); private capMat = gloss(0xe7b24a, { metalness: 0.7, roughness: 0.2 });

  constructor(private env: BossEnv) {
    bossCss();
    const e = env, F = e.floorY;
    const shell = gloss(0xe9edf3, { emissive: 0x30333a }), black = gloss(0x14161c, { roughness: 0.08 }), ink = gloss(0x231a1a), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), red = gloss(0xe0352f, { emissive: 0x3a0c0a });
    const body = new THREE.Mesh(new RoundedBoxGeometry(HWD * 2, HH * 2, 0.55, 5, 0.3), shell); this.g.add(body);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(HWD * 2 + 0.04, 0.5, 0.59, 4, 0.2), red); foot.position.set(0, -HH + 0.3, 0); this.g.add(foot);
    const win = new THREE.Mesh(new RoundedBoxGeometry(1.42, 1.0, 0.08, 4, 0.2), black); win.position.set(0, 1.25, 0.26); this.g.add(win);
    this.ir = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff4a3a })); this.ir.position.set(0, HH + 0.05, 0); this.g.add(this.ir);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), white); eye.scale.z = 0.4; eye.position.set(s * 0.33, 1.2, 0.31); this.g.add(eye);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), ink); pu.scale.z = 0.4; pu.position.set(s * 0.33, 1.2, 0.39); this.g.add(pu); this.pupils.push(pu);
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.06), new THREE.MeshBasicMaterial({ color: 0xffd23a })); br.position.set(s * 0.33, 1.52, 0.33); br.rotation.z = -s * 0.42; this.g.add(br); this.brows.push(br);
    }
    this.mouth = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.16, 0.05, 2, 0.06), new THREE.MeshBasicMaterial({ color: 0x1a0d0d })); this.mouth.position.set(0, 0.42, 0.28); this.g.add(this.mouth);
    const cols: Record<Btn, number> = { vol: 0xffc928, pause: 0x34c264, rew: 0x3a8dee, ff: 0xff7a2a }, at: Record<Btn, [number, number]> = { vol: [-0.38, -0.2], pause: [0.38, -0.2], rew: [-0.38, -0.95], ff: [0.38, -0.95] };
    const bg = new THREE.CylinderGeometry(0.29, 0.31, 0.16, 22), sg2 = new THREE.PlaneGeometry(0.4, 0.4);
    for (const k of ['vol', 'pause', 'rew', 'ff'] as Btn[]) {
      const m = new THREE.Mesh(bg, gloss(cols[k], { emissive: cols[k], emissiveIntensity: 0.4 })); m.rotation.x = Math.PI / 2; m.position.set(at[k][0], at[k][1], 0.3); this.g.add(m); this.btns[k] = m;
      const s = new THREE.Mesh(sg2, new THREE.MeshBasicMaterial({ map: symbol(k), transparent: true })); s.rotation.x = -Math.PI / 2; s.position.y = 0.085; m.add(s);
    }
    const nub = new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12), grey = gloss(0x8d95a3);
    for (let i = -1; i <= 1; i++) { const n = new THREE.Mesh(nub, grey); n.rotation.x = Math.PI / 2; n.position.set(i * 0.38, -1.48, 0.29); this.g.add(n); }
    const sg = new THREE.OctahedronGeometry(0.13), sm = new THREE.MeshBasicMaterial({ color: 0xffe14a });
    for (let i = 0; i < 4; i++) this.stars.add(new THREE.Mesh(sg, sm));
    this.stars.position.set(0, HH + 0.6, 0); this.stars.visible = false; this.g.add(this.stars);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.set(0, F + 0.02, 0.5); e.scene.add(this.shadow);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.8, depthWrite: false })); this.beam.visible = false; e.scene.add(this.beam);
    this.spot = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.85, 28), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); this.spot.rotation.x = -Math.PI / 2; this.spot.visible = false; e.scene.add(this.spot);
    this.x = 0; this.y = F + HOVER + 9; this.g.position.set(this.x, this.y, -0.1); e.scene.add(this.g);

    this.bar = document.createElement('div'); this.bar.id = 'bossBar';
    this.bar.innerHTML = `<div class="bn"><b>${REMOTE_NAME}</b><i>HASSLE No. 2</i></div><div class="bx">${'<span></span>'.repeat(HP)}</div>`;
    this.dbar = document.createElement('div'); this.dbar.id = 'dadBar';
    this.dbar.innerHTML = `${e.mug ? `<img alt="" src="${e.mug}">` : ''}<b>${e.name}</b><div class="hp">${'<span></span>'.repeat(DAD_HP)}</div>`;
    this.sayEl = document.createElement('div'); this.sayEl.className = 'bsay';
    this.pauseEl = document.createElement('div'); this.pauseEl.textContent = '❚❚ PAUSED';
    this.pauseEl.style.cssText = "position:fixed;z-index:8;transform:translate(-50%,-50%);display:none;background:#34c264;color:#fff;font:400 14px/1 var(--slab,'Alfa Slab One',serif);letter-spacing:.05em;padding:7px 11px;border-radius:10px;border:2.5px solid #fff;box-shadow:0 3px 0 rgba(0,0,0,.4);pointer-events:none;white-space:nowrap";
    document.body.append(this.bar, this.dbar); e.pops.append(this.sayEl, this.pauseEl);

    const click = () => { e.audio.sfx('remClick'); this.light('ff', 0.5); };
    this.steps = e.short
      ? [{ who: 'wait', dur: 0.5, fn: () => e.audio.sfx('bossAppear') }, { who: 'boss', text: 'YOU AGAIN. CLICK.', dur: 1.7, fn: () => { click(); e.audio.startBoss(1); } }, { who: 'dad', text: 'There you are.', dur: 1.3 }]
      : [{ who: 'dad', text: 'No bounce. Not again.', dur: 1.6, fn: () => e.audio.sfx('bossAppear') },
        { who: 'boss', text: 'CLICK.', dur: 1.5, fn: click },
        { who: 'card', dur: 2.1, fn: () => { this.card('HASSLE No. 2', 'THE<br>REMOTE'); e.audio.startBoss(1); e.shake(0.5); e.vibrate(60); } },
        { who: 'boss', text: 'YOU SAT ON ME. FOR SIX YEARS.', dur: 2.2 },
        { who: 'dad', text: "So that's where you went.", dur: 1.8 },
        { who: 'boss', text: 'NOW I PRESS THE BUTTONS!', dur: 2.2, fn: click }];
    this.next();
  }

  // ---------------------------------------------------------------- talking
  private next() {
    this.si++; this.st = 0; this.sayT = 0; this.sayEl.classList.remove('on');
    const s = this.steps[this.si]; if (!s) return;
    s.fn?.();
    if (s.who === 'boss' && s.text) this.bossSay(s.text, s.dur + 0.2);
    else if (s.who === 'dad' && s.text) this.env.say(s.text, s.dur + 0.3);
    else if (s.who === 'mom' && s.text) this.env.say(s.text, s.dur + 0.3, 3);
  }
  private bossSay(text: string, secs = 2) { this.sayEl.textContent = text; this.sayEl.classList.add('on'); this.sayT = secs; this.talk = secs * 0.8; }
  private pick(key: string, list: string[]) { const n = this.said[key] ?? 0; this.said[key] = n + 1; return list[n % list.length]; }
  private card(small: string, big: string, cls = '') { const c = document.createElement('div'); c.className = 'bcard ' + cls; c.innerHTML = `<i>${small}</i><b>${big}</b>`; document.body.appendChild(c); this.els.push(c); setTimeout(() => c.remove(), cls ? 3300 : 2400); }
  private light(b: Btn, secs: number) { this.lit = b; this.litT = secs; }
  tap(): boolean {
    if (this.phase === 'intro') { if (this.st > 0.25) { if (this.si >= this.steps.length - 1) this.begin(); else this.next(); } return true; }
    if (this.phase === 'win') { if (this.si >= 1 && this.st > 0.3) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); } return true; }
    return this.phase !== 'fight';
  }
  private begin() { this.phase = 'fight'; this.sayEl.classList.remove('on'); this.sayT = 0; this.bar.classList.add('on'); this.dbar.classList.add('on'); this.setMode('idle'); this.mt = 0.3; this.env.audio.startBoss(1); }
  private finish(won: boolean) { if (this.phase === 'done') return; this.phase = 'done'; this.env.end(won); }

  // ---------------------------------------------------------------- being hit
  private get down() { return this.mode === 'loud' || this.mode === 'stuck'; }
  get canHit() { return this.phase === 'fight' && this.down && this.inv <= 0; }
  /** Dad's foot at (cx, cy), reach r. 'boss' = a hit */
  strike(cx: number, cy: number, r: number, dir: number): '' | 'boss' | 'note' {
    if (!this.canHit) return '';
    if (Math.abs(cx - this.x) > HWD + 0.25 + r || cy > this.y + HH + r || cy < this.y - HH - r) return '';
    this.damage(dir); return 'boss';
  }
  /** it is too tall to come down on, even stuck in the cushion */
  stomp(_x: number, _prevY: number, _y: number): boolean { return false; }
  private damage(dir: number) {
    const e = this.env, i = this.hpMax - this.hp;
    this.hp--; this.inv = 0.5; this.flash = 1; this.opening++;
    const box = this.bar.querySelectorAll('.bx span')[i] as HTMLElement | undefined; if (box) box.className = 'd hit';
    e.audio.sfx('remHit'); e.audio.sfx('bossOw', 0.7); e.shake(0.35); e.vibrate(40); e.hitStop(0.07);
    e.emit(this.x, this.y - 0.6, 0.4, 14, { color: [0xffffff, 0xffd23a, 0x34c264, 0x3a8dee], speed: 5, up: 1.5, size: 0.12, life: 0.6, g: 6 });
    this.battery(dir || 1);
    if (this.hp <= 0) { this.win(); return; }
    if (this.hp % 3 === 0) this.bossSay(this.pick('ow', OW_SAY), 1.5); else if (this.hp % 3 === 1) e.say(this.pick('dh', DAD_HIT), 1.6);
    if (!this.p2 && this.hp <= this.hpMax / 2) this.p2Due = true;
    if (this.opening >= 2) this.downFor = Math.min(this.downFor, this.mt + 0.35);   // two is all one opening is good for
  }
  /** a battery pops out of its back and bounces away */
  private battery(dir: number) {
    const g = new THREE.Group(), b = new THREE.Mesh(this.batGeo, this.batMat), c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 8), this.capMat); c.position.y = 0.3; g.add(b, c);
    g.position.set(this.x, this.y - 0.8, 0.6); this.env.scene.add(g);
    this.bits.push({ m: g, x: this.x, y: this.y - 0.8, vx: dir * (3 + Math.random() * 3), vy: 8 + Math.random() * 3, t: 0 });
  }
  private win() {
    const e = this.env; this.phase = 'win'; this.clear(); this.pullV = 0; this.freeze = 0; e.audio.stopBoss(); e.hitStop(0.25); this.stars.visible = true;
    this.steps = [
      { who: 'boss', text: 'LOW... BATTERY...', dur: 1.7, fn: () => e.audio.sfx('remLoud') },
      { who: 'card', dur: 1.9, fn: () => this.burst() },
      { who: 'dad', text: 'Found the remote.', dur: 1.8 },
      { who: 'mom', text: 'It was in the couch the whole time?', dur: 2.2 },
      { who: 'dad', text: 'It always is.', dur: 1.3 }];
    this.si = -1; this.next();
  }
  private burst() {
    const e = this.env; this.g.visible = false; this.shadow.visible = false; this.sayEl.classList.remove('on');
    e.audio.sfx('bossWin'); e.shake(0.7); e.vibrate(120);
    for (let i = 0; i < 6; i++) e.emit(this.x + (Math.random() - 0.5) * 1.6, this.y + (Math.random() - 0.5) * 3.4, 0.4, 26, { color: [0xffc928, 0x34c264, 0x3a8dee, 0xff7a2a, 0xe9edf3, 0xffffff], speed: 6, up: 2.5, size: 0.2, life: 1.6, g: 3, grow: 0.8, spread: 0.7 });
    for (let i = 0; i < 4; i++) this.battery(i % 2 ? 1 : -1);
    this.card('BATTERIES NOT INCLUDED', 'CLICK. OFF.', 'win'); e.reward(5); this.bar.classList.remove('on');
    this.burstAt = this.t;
  }
  get beaten() { return this.burstAt >= 0; }
  dadWasHit() {
    const e = this.env; this.dadHp--; this.freeze = 0;
    const pips = this.dbar.querySelectorAll('.hp span'); (pips[this.dadHp] as HTMLElement | undefined)?.classList.add('d');
    this.dbar.classList.remove('ow'); void this.dbar.offsetWidth; this.dbar.classList.add('ow');
    e.audio.sfx('dadOuch'); e.shake(0.45); e.vibrate(80); e.hitStop(0.08);
    if (this.dadHp <= 0) {
      this.phase = 'lose'; this.st = 0; this.clear(); this.pullV = 0; e.audio.stopBoss(); e.audio.sfx('bossLose'); this.laugh = 1.6; setTimeout(() => e.audio.sfx('bossLaugh'), 500);
      this.bossSay('SHOW IS OVER! MWAH HA HA!', 2.2); this.stars.visible = false; this.mode = 'idle';
    } else if (this.dadHp === 2 || this.dadHp === 4) e.say(this.pick('dow', DAD_OW), 1.6);
  }

  // ---------------------------------------------------------------- its moves
  private setMode(m: Mode) { this.mode = m; this.mt = 0; if (m !== 'loud' && m !== 'stuck') this.opening = 0; this.stars.visible = (m === 'loud' || m === 'stuck') && this.phase === 'fight'; this.pullV = 0; this.beam.visible = this.spot.visible = false; }
  private nextMove(dad: DadAt) {
    const e = this.env;
    if (this.p2Due) { this.p2Due = false; this.p2 = true; this.setMode('ff'); this.clear(); e.audio.sfx('remClick'); e.audio.sfx('bossPage', 0.8); this.bossSay('ENOUGH! FAST FORWARD!', 1.9); this.laugh = 1.2; this.bar.classList.add('p2'); e.shake(0.4); this.light('ff', 1.9); return; }
    const order: Mode[] = ['vol', 'aim', 'rew', 'aim'], m = order[this.seq++ % order.length];
    this.setMode(m); e.audio.sfx('remClick'); this.sent = 0; this.sendT = 0.75;
    if (m === 'vol') { this.side = dad.x > 0 ? -1 : 1; this.bossSay(this.pick('v', VOL_SAY), 1.3); this.light('vol', 1); }
    else if (m === 'aim') { this.tx = dad.x; this.bossSay(this.pick('p', PAUSE_SAY), 1.2); this.light('pause', 1.2); e.audio.sfx('remBeam'); }
    else { this.side = dad.x > 0 ? 1 : -1; this.bossSay(this.pick('r', REW_SAY), 1.4); this.light('rew', 2.6); e.audio.sfx('remRew'); }
  }
  private wave(side: number) {
    const e = this.env, g = new THREE.Group(); for (const geo of this.waveGeo) g.add(new THREE.Mesh(geo, this.waveMat));
    const x = side * (e.halfW() + 1); g.position.set(x, e.floorY, 0.6); g.rotation.y = Math.PI / 2 - 0.5 * side; e.scene.add(g);
    this.waves.push({ m: g, x, vx: -side * (this.p2 ? 8.4 : 7), t: 0 }); e.audio.sfx('remWave');
  }
  private clear() { for (const w of this.waves) this.env.scene.remove(w.m); this.waves = []; this.beam.visible = this.spot.visible = false; }

  // ---------------------------------------------------------------- every frame
  update(dt: number, dad: DadAt) {
    const e = this.env, F = e.floorY, W = e.halfW(), P2 = this.p2; this.t += dt; this.mt += dt; this.st += dt;
    if (this.inv > 0) this.inv -= dt; if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4); if (this.freeze > 0) this.freeze -= dt; if (this.litT > 0) { this.litT -= dt; if (this.litT <= 0) this.lit = ''; }
    const hover = F + HOVER + Math.sin(this.t * 2.2) * 0.18, lim = W - HWD - 0.2;
    let tx = this.x, ty = hover, k = 3, shakeK = 0, anger = 0.42, eyeSpin = false, mouthOpen = 0.3, tiltWant = THREE.MathUtils.clamp((dad.x - this.x) * 0.04, -0.2, 0.2); this.pullV = 0;

    if (this.phase === 'intro') {
      const s = this.steps[this.si]; tx = Math.min(lim, 2.2); ty = this.si >= 1 ? hover - 1 : F + HOVER + 9; k = 2.6;
      if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.begin(); else this.next(); }
    } else if (this.phase === 'win') {
      const s = this.steps[this.si]; shakeK = 0.07; anger = -0.3; eyeSpin = true; mouthOpen = 0.9; ty = Math.max(this.y, F + HH + 0.4); k = 0;
      if (!this.beaten && Math.random() < dt * 22) e.emit(this.x + (Math.random() - 0.5) * 1.4, this.y + (Math.random() - 0.5) * 3, 0.4, 2, { color: [0xffd23a, 0xffffff, 0xff7a2a], speed: 3, size: 0.1, life: 0.5 });
      if (this.beaten && this.t - this.burstAt < 2.2 && Math.random() < dt * 14) e.emit((Math.random() * 2 - 1) * W, F + 9 + Math.random() * 3, 0.5, 1, { color: [0xffc928, 0x34c264, 0x3a8dee, 0xff7a2a, 0xffffff], speed: 1, up: -2, size: 0.16, life: 2.2, g: 2 });
      if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); }
    } else if (this.phase === 'lose') {
      tx = THREE.MathUtils.clamp(dad.x, -lim, lim); ty = hover - 1.5; shakeK = 0.03; mouthOpen = 0.9;
      if (this.st > 2.0) this.finish(false);
    } else if (this.phase === 'fight') {
      const m = this.mode;
      if (m === 'idle') {
        tx = THREE.MathUtils.clamp(dad.x * 0.6, -lim, lim);
        if (this.mt > (P2 ? 0.8 : 1.3)) this.nextMove(dad);
      } else if (m === 'ff') {
        shakeK = 0.06; anger = 0.6; mouthOpen = 0.9; tx = 0;
        if (this.mt > 1.9) this.setMode('idle');
      } else if (m === 'vol') {
        // from the middle, high up: waves from one wall, then the other
        tx = 0; anger = 0.6; mouthOpen = 0.8; shakeK = 0.02; const n = P2 ? 4 : 3;
        this.sendT -= dt;
        if (this.sendT <= 0 && this.sent < n) { this.sent++; this.sendT = P2 ? 0.85 : 1.05; this.wave(this.side); this.side = -this.side; this.light('vol', 0.4); e.shake(0.15); }
        if (this.sent >= n && !this.waves.length) { this.setMode('loud'); this.downFor = P2 ? 1.7 : 2.1; this.sagY = F + HH + 0.25; e.audio.sfx('remLoud'); this.bossSay('TOO LOUD! MY SPEAKER!', 1.3); setTimeout(() => { if (this.mode === 'loud' && this.phase === 'fight') e.audio.sfx('bossDizzy', 0.7); }, 300); }
      } else if (m === 'loud') {
        eyeSpin = true; anger = -0.35; mouthOpen = 0.8; ty = this.sagY + Math.sin(this.t * 5) * 0.08; k = 5; tiltWant = Math.sin(this.t * 4) * 0.12;
        if (this.mt > this.downFor) this.setMode('idle');
      } else if (m === 'aim') {
        // the beam follows him, then holds still a moment before it fires
        const len = P2 ? 0.95 : 1.2, lock = len * 0.62; anger = 0.6;
        if (this.mt < lock) this.tx = THREE.MathUtils.clamp(dad.x, -lim, lim);
        tx = this.tx; k = 6; this.beam.visible = this.spot.visible = true;
        const blink = this.mt > lock ? 0.6 + 0.4 * Math.sin(this.t * 50) : 0.55; (this.beam.material as THREE.MeshBasicMaterial).opacity = blink; (this.spot.material as THREE.MeshBasicMaterial).opacity = blink + 0.2;
        if (this.mt >= len) {
          if (!dad.safe && Math.abs(dad.x - this.tx) < 0.85 && dad.y < F + 1.2) { this.freeze = 1.15; e.audio.sfx('remPause'); e.emit(dad.x, dad.y + 1, 0.4, 10, { color: [0x34c264, 0xffffff], speed: 3, size: 0.1, life: 0.4 }); if (!this.said.fz) { this.said.fz = 1; e.say('I... can... not... move.', 1.2); } }
          this.setMode('lift'); this.x = this.tx;
        }
      } else if (m === 'lift') {
        tx = this.tx; ty = hover + 0.7; k = 9; shakeK = 0.05; anger = 0.7; this.spot.visible = true; tiltWant = 0;
        if (this.mt > 0.32) { this.setMode('drop'); this.vy = -30; this.spot.visible = true; e.audio.sfx('bossThrow', 0.6); }
      } else if (m === 'drop') {
        k = 0; tiltWant = 0; anger = 0.7; mouthOpen = 0.9; this.spot.visible = true; this.vy -= 60 * dt; this.y += this.vy * dt;
        if (this.y <= F + HH - 0.45) {
          this.y = F + HH - 0.45; e.audio.sfx('bossSlam'); e.shake(0.8); e.vibrate(70);
          e.emit(this.x, F + 0.2, 0.6, 18, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 4.5, up: 1.4, size: 0.14, life: 0.5, spread: 1.6 });
          const got = !dad.safe && Math.abs(dad.x - this.x) < HWD + 0.3 && dad.y < F + 2.6; if (got) { e.dadHurt(Math.sign(dad.x - this.x) || 1); this.laugh = 1; }
          this.setMode('stuck'); this.downFor = got ? 1.1 : P2 ? 2.0 : 2.5; if (!got && !this.said.stk) { this.said.stk = 1; e.say("It's stuck. Kick it!", 1.8); }
        }
      } else if (m === 'stuck') {
        k = 0; eyeSpin = true; anger = -0.35; mouthOpen = 0.8; tiltWant = 0.1 + Math.sin(this.t * 9) * 0.03 * Math.max(0, 1 - this.mt);
        if (this.mt > this.downFor) this.setMode('idle');
      } else if (m === 'rew') {
        // everything runs backward: he slides toward one wall, and that is the wall the waves come from
        tx = -this.side * lim * 0.5; anger = 0.55; mouthOpen = 0.7; const len = P2 ? 2.9 : 2.6, n = P2 ? 3 : 2;
        this.pullV = this.side * (P2 ? 4.0 : 3.4); shakeK = 0.02;
        if (Math.random() < dt * 40) e.emit((Math.random() * 2 - 1) * W, F + 0.2 + Math.random() * 2.4, 0.6, 1, { color: [0x3a8dee, 0xffffff], speed: 0.3, size: 0.08, life: 0.35, vx: this.side * 9 });
        this.sendT -= dt; if (this.sendT <= 0 && this.sent < n) { this.sent++; this.sendT = P2 ? 0.8 : 1.0; this.wave(this.side); }
        if (this.mt > len) this.setMode('idle');
      }
    }

    // where it is
    if (k) { this.x += (tx - this.x) * Math.min(1, dt * k); this.y += (ty - this.y) * Math.min(1, dt * k); }
    const sk = shakeK ? Math.sin(this.t * 70) * shakeK : 0;
    this.g.position.set(this.x + sk, this.y, -0.1);
    this.tilt += (tiltWant - this.tilt) * Math.min(1, dt * 8); this.g.rotation.z = this.tilt;
    const sq = 1 + this.flash * 0.12; this.g.scale.set(sq, 2 - sq, 1);
    const look = THREE.MathUtils.clamp((dad.x - this.x) * 0.03, -0.09, 0.09);
    this.pupils.forEach((p, i) => { const s = i ? 1 : -1, bx = s * 0.33; if (eyeSpin) p.position.set(bx + Math.cos(this.t * 11 + i * 2) * 0.09, 1.2 + Math.sin(this.t * 11 + i * 2) * 0.09, 0.39); else p.position.set(bx + look, 1.14, 0.39); });
    this.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z += (-s * anger - b.rotation.z) * Math.min(1, dt * 10); });
    if (this.laugh > 0) this.laugh -= dt; if (this.talk > 0) this.talk -= dt;
    const mo = this.laugh > 0 || this.talk > 0 ? 0.5 + Math.abs(Math.sin(this.t * 14)) * 0.8 : mouthOpen; this.mouth.scale.y += (mo * 1.7 - this.mouth.scale.y) * Math.min(1, dt * 20);
    for (const key of ['vol', 'pause', 'rew', 'ff'] as Btn[]) { const b = this.btns[key], on = this.lit === key || (this.mode === 'ff' && Math.sin(this.t * 24 + key.length * 2) > 0); (b.material as THREE.MeshPhysicalMaterial).emissiveIntensity = on ? 1.1 + Math.sin(this.t * 30) * 0.3 : 0.4; b.position.z += ((on ? 0.22 : 0.3) - b.position.z) * Math.min(1, dt * 18); }
    this.ir.scale.setScalar(this.mode === 'aim' || this.mode === 'lift' ? 1.5 + Math.sin(this.t * 40) * 0.4 : 1);
    if (this.stars.visible) this.stars.children.forEach((s, i) => { const an = this.t * 4 + i * Math.PI / 2; s.position.set(Math.cos(an) * 0.9, Math.sin(an * 2) * 0.06, Math.sin(an) * 0.4); s.rotation.y = this.t * 6; });
    const up = THREE.MathUtils.clamp((this.y - HH - F) / HOVER, 0, 1); this.shadow.position.x = this.x; this.shadow.scale.set(1.5 - up * 0.7, 0.7 - up * 0.3, 1); (this.shadow.material as THREE.MeshBasicMaterial).opacity = 0.34 - up * 0.2;
    if (this.beam.visible) { const by = this.y - HH, h = Math.max(0.1, by - F); this.beam.position.set(this.x, F + h / 2, 0.3); this.beam.scale.y = h; }
    if (this.spot.visible) { this.spot.position.set(this.tx, F + 0.04, 0.5); this.spot.scale.setScalar(1 + Math.sin(this.t * 14) * 0.06); }

    // sound waves along the cushion: low, so a jump clears them
    for (const w of [...this.waves]) {
      w.t += dt; w.x += w.vx * dt; w.m.position.x = w.x; const p = 1 + Math.sin(w.t * 16) * 0.08; w.m.scale.set(p, p, p);
      if (this.phase === 'fight' && !dad.safe && Math.abs(w.x - dad.x) < 0.42 && dad.y < F + 0.75) e.dadHurt(Math.sign(w.vx) || 1);
      if (Math.abs(w.x) > W + 1.6) { e.scene.remove(w.m); this.waves.splice(this.waves.indexOf(w), 1); }
    }
    // batteries knocked out of it
    for (const b of [...this.bits]) {
      b.t += dt; b.vy -= 24 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < F + 0.14) { b.y = F + 0.14; b.vy = Math.abs(b.vy) * 0.45; b.vx *= 0.7; }
      b.m.position.set(b.x, b.y, 0.6); b.m.rotation.z = b.t * 9 * Math.sign(b.vx || 1);
      if (b.t > 2.2) { e.scene.remove(b.m); this.bits.splice(this.bits.indexOf(b), 1); }
    }
    // the PAUSED tag over his head
    if (this.freeze > 0 && this.phase === 'fight') { const q = e.toScreen(dad.x, dad.y + 2.5, 0); this.pauseEl.style.display = 'block'; this.pauseEl.style.left = q.x + 'px'; this.pauseEl.style.top = q.y + 'px'; } else this.pauseEl.style.display = 'none';

    if (this.sayT > 0) {
      this.sayT -= dt; if (this.sayT <= 0) this.sayEl.classList.remove('on');
      const q = e.toScreen(THREE.MathUtils.clamp(this.x, -W + 1, W - 1), Math.min(this.y + HH + 1.1, F + HOVER + HH + 1.1), 0), vw = document.body.clientWidth || window.innerWidth, hw = Math.min(150, vw * 0.39) + 8;
      this.sayEl.style.left = THREE.MathUtils.clamp(q.x, hw, vw - hw) + 'px'; this.sayEl.style.top = Math.max(96, q.y) + 'px';
    }
  }

  get debug() { return { mode: this.mode, mt: +this.mt.toFixed(2), waves: this.waves.length, p2: this.p2, pull: this.pullV, freeze: +this.freeze.toFixed(2), ry: +(this.y - this.env.floorY).toFixed(2) }; }

  dispose() {
    const e = this.env; this.clear(); for (const b of this.bits) e.scene.remove(b.m); this.bits = [];
    e.scene.remove(this.g); e.scene.remove(this.shadow); e.scene.remove(this.beam); e.scene.remove(this.spot); e.audio.stopBoss();
    this.bar.remove(); this.dbar.remove(); this.sayEl.remove(); this.pauseEl.remove(); for (const el of this.els) el.remove();
  }
}
