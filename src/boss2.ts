// THE SECOND BOSS (Luke 2026-12-05: "also do another boss for 2000 meters. it can be a totally different setup. the first boss
// earns you the kick. do your thing"). THE VACUUM. The list flew and was jumped on; this one never leaves the floor and is
// beaten with the kick. It charges from wall to wall ("LIFT YOUR FEET!": jump it) and knocks itself silly on the wall, it
// spits dust bunnies along the cushion (kick them back into it), and it sucks him across the cushion toward its mouth (run).
// Its bag is the soft spot: a kick lands from behind it at any time, and anywhere while it is seeing stars.
// Same shape as boss.ts's BossFight on the outside, so main.ts runs either one.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bossCss, gloss, DAD_HP, type BossEnv, type DadAt } from './boss';

export const VAC_NAME = 'THE VACUUM';
const HP = 8;
type Mode = 'enter' | 'idle' | 'rev' | 'charge' | 'dazed' | 'spit' | 'suck' | 'turbo';
type Step = { who: 'boss' | 'dad' | 'mom' | 'card' | 'wait'; text?: string; dur: number; fn?: () => void };
interface Bunny { m: THREE.Group; x: number; y: number; vx: number; vy: number; back: boolean; t: number }

const REV_SAY = ['LIFT YOUR FEET!', 'COMING THROUGH!', 'FEET! UP!', 'MOVE IT OR LOSE IT!'];
const SPIT_SAY = ['WHO LEFT THESE HERE?', 'DUST BUNNIES! FETCH!', 'UNDER THE COUCH SINCE 1998!'];
const SUCK_SAY = ['IS THAT A CRUMB? ON YOU?', 'HOLD STILL. YOU HAVE LINT.', 'COME HERE, CRUMB!'];
const OW_SAY = ['NOT THE BAG!', 'I JUST DID THIS ROOM!', 'HEY! THAT IS A NEW BELT!', 'OW! MY FILTER!'];
const DAD_HIT = ['Bagged it.', 'Hi-ya.', 'I vacuumed in March.', 'Unplugged.'];
const DAD_OW = ['My toes!', 'Ow. The good socks.', 'Right in the slippers.'];

export class VacuumFight {
  g = new THREE.Group();
  phase: 'intro' | 'fight' | 'win' | 'lose' | 'done' = 'intro';
  hp = HP; hpMax = HP; dadHp = DAD_HP;
  x = 0; y = 0; t = 0; pullV = 0;
  private face = -1; private mode: Mode = 'enter'; private mt = 0; private seq = 0; private p2 = false; private p2Due = false;
  private inv = 0; private flash = 0; private opening = 0; private rebounds = 0; private spitN = 0; private spitT = 0; private dazedFor = 0;
  private bunnies: Bunny[] = []; private steps: Step[] = []; private si = -1; private st = 0;
  private body = new THREE.Group(); private bag: THREE.Mesh; private pupils: THREE.Mesh[] = []; private brows: THREE.Mesh[] = []; private mouth: THREE.Mesh; private lamp: THREE.Mesh;
  private stars = new THREE.Group(); private shadow: THREE.Mesh; private wheels: THREE.Mesh[] = [];
  private bar: HTMLElement; private dbar: HTMLElement; private sayEl: HTMLElement; private sayT = 0; private said: Record<string, number> = {}; private els: HTMLElement[] = [];
  private laugh = 0; private talk = 0; private burstAt = -1;
  private bunGeo = new THREE.IcosahedronGeometry(0.3, 1); private bunMat = gloss(0x9a948c, { roughness: 0.5, clearcoat: 0.3 }); private bunBack = gloss(0xffe14a, { emissive: 0x6a5200 });

  constructor(private env: BossEnv) {
    bossCss();
    const e = env, F = e.floorY;
    const red = gloss(0xe0352f, { emissive: 0x3a0c0a }), cream = gloss(0xf6eeda, { emissive: 0x2a261c }), ink = gloss(0x231a1a), white = gloss(0xffffff, { emissive: 0x444444 });
    const chrome = gloss(0xdfe6ee, { metalness: 0.75, roughness: 0.16 }), bagM = gloss(0xf2b632, { emissive: 0x4a3200, roughness: 0.35 });
    // built facing +x (its mouth is at +x); the whole thing is mirrored to turn round. The face is on the side toward the camera.
    const head = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.5, 1.1, 4, 0.16), red); head.position.set(0.5, 0.36, 0); this.g.add(head);
    const lip = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.34, 1.16, 3, 0.07), chrome); lip.position.set(1.36, 0.3, 0); this.g.add(lip);
    this.mouth = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.04), new THREE.MeshBasicMaterial({ color: 0x1a0d0d })); this.mouth.position.set(1.0, 0.3, 0.56); this.g.add(this.mouth);
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff2a0 })); this.lamp.position.set(1.1, 0.62, 0.3); this.g.add(this.lamp);
    for (const zx of [-0.15, 0.75]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 16), ink); w.rotation.x = Math.PI / 2; w.position.set(zx, 0.2, 0.58); this.g.add(w); this.wheels.push(w); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 10), chrome); hub.rotation.x = Math.PI / 2; hub.position.copy(w.position); this.g.add(hub); }
    const trunk = new THREE.Mesh(new RoundedBoxGeometry(1.05, 2.1, 0.86, 4, 0.2), cream); trunk.position.set(0, 1.05, 0); this.body.add(trunk);
    const band = new THREE.Mesh(new RoundedBoxGeometry(1.09, 0.3, 0.9, 3, 0.1), red); band.position.set(0, 0.3, 0); this.body.add(band);
    this.bag = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), bagM); this.bag.scale.set(0.8, 1.35, 0.9); this.bag.position.set(-0.72, 1.05, 0); this.body.add(this.bag);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.22), red); tag.position.set(-1.2, 1.0, 0); this.body.add(tag);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 10), chrome); pole.position.set(-0.2, 2.65, 0); pole.rotation.z = 0.25; this.body.add(pole);
    const grip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 8, 18), ink); grip.position.set(-0.38, 3.38, 0); this.body.add(grip);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), white); eye.scale.z = 0.45; eye.position.set(0.05 + s * 0.25, 1.62, 0.43); this.body.add(eye);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), ink); pu.scale.z = 0.4; pu.position.set(0.05 + s * 0.25, 1.62, 0.52); this.body.add(pu); this.pupils.push(pu);
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.085, 0.06), ink); br.position.set(0.05 + s * 0.25, 1.86, 0.48); br.rotation.z = -s * 0.42; this.body.add(br); this.brows.push(br);
    }
    const grille = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.34, 0.05, 3, 0.1), ink); grille.position.set(0.05, 1.12, 0.44); this.body.add(grille);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.03), white); t.position.set(-0.13 + i * 0.12, 1.2, 0.47); this.body.add(t); }
    this.body.position.set(-0.25, 0.5, 0); this.body.rotation.z = 0.12; this.g.add(this.body);
    const sg = new THREE.OctahedronGeometry(0.12), sm = new THREE.MeshBasicMaterial({ color: 0xffe14a });
    for (let i = 0; i < 4; i++) this.stars.add(new THREE.Mesh(sg, sm));
    this.stars.position.set(-0.3, 3.3, 0); this.stars.visible = false; this.g.add(this.stars);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.set(0, F + 0.02, 0.5); this.shadow.scale.set(1.5, 0.7, 1); e.scene.add(this.shadow);
    this.g.scale.setScalar(1.12);
    this.x = e.halfW() + 4; this.y = F; this.g.position.set(this.x, F, -0.1); e.scene.add(this.g);

    this.bar = document.createElement('div'); this.bar.id = 'bossBar';
    this.bar.innerHTML = `<div class="bn"><b>${VAC_NAME}</b><i>HASSLE No. 2</i></div><div class="bx">${'<span></span>'.repeat(HP)}</div>`;
    this.dbar = document.createElement('div'); this.dbar.id = 'dadBar';
    this.dbar.innerHTML = `${e.mug ? `<img alt="" src="${e.mug}">` : ''}<b>${e.name}</b><div class="hp">${'<span></span>'.repeat(DAD_HP)}</div>`;
    this.sayEl = document.createElement('div'); this.sayEl.className = 'bsay';
    document.body.append(this.bar, this.dbar); e.pops.appendChild(this.sayEl);

    const rev = () => { e.audio.sfx('vacRev'); e.shake(0.3); };
    this.steps = e.short
      ? [{ who: 'wait', dur: 0.5, fn: () => e.audio.sfx('bossAppear') }, { who: 'boss', text: 'YOU AGAIN. FEET UP!', dur: 1.7, fn: () => { rev(); e.audio.startBoss(1); } }, { who: 'dad', text: 'I just sat down.', dur: 1.3 }]
      : [{ who: 'dad', text: 'No bounce. Not again.', dur: 1.6, fn: () => e.audio.sfx('bossAppear') },
        { who: 'boss', text: 'VRRRRRRRRRM!', dur: 1.6, fn: rev },
        { who: 'card', dur: 2.1, fn: () => { this.card('HASSLE No. 2', 'THE<br>VACUUM'); e.audio.startBoss(1); e.shake(0.5); e.vibrate(60); } },
        { who: 'boss', text: 'LIFT. YOUR. FEET.', dur: 1.9 },
        { who: 'dad', text: 'I just sat down.', dur: 1.7 },
        { who: 'boss', text: 'I DO THIS ROOM EVERY SATURDAY. YOU ARE IN IT!', dur: 2.6, fn: rev }];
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
  tap(): boolean {
    if (this.phase === 'intro') { if (this.st > 0.25) { if (this.si >= this.steps.length - 1) this.begin(); else this.next(); } return true; }
    if (this.phase === 'win') { if (this.si >= 1 && this.st > 0.3) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); } return true; }
    return this.phase !== 'fight';
  }
  private begin() { this.phase = 'fight'; this.sayEl.classList.remove('on'); this.sayT = 0; this.bar.classList.add('on'); this.dbar.classList.add('on'); this.setMode('idle'); this.mt = 0.3; this.env.audio.startBoss(1); }
  private finish(won: boolean) { if (this.phase === 'done') return; this.phase = 'done'; this.env.end(won); }

  // ---------------------------------------------------------------- being hit
  get canHit() { return this.phase === 'fight' && this.mode !== 'turbo' && this.mode !== 'enter' && this.inv <= 0; }
  /** Dad's foot at (cx, cy), reach r. 'boss' = a hit on the bag, 'note' = a dust bunny sent back */
  strike(cx: number, cy: number, r: number, dir: number): '' | 'boss' | 'note' {
    if (this.phase !== 'fight') return '';
    const F = this.env.floorY;
    for (const b of this.bunnies) if (!b.back && Math.hypot(b.x - cx, b.y - cy) < r + 0.45) {
      b.back = true; b.vx = Math.sign(this.x - b.x || dir) * 13; b.vy = 3.5; (b.m.children[0] as THREE.Mesh).material = this.bunBack;
      this.env.emit(b.x, b.y, 0.5, 8, { color: [0xcfc8bc, 0xffffff], speed: 4, size: 0.1, life: 0.4 }); return 'note';
    }
    if (!this.canHit) return '';
    const rel = (cx - this.x) * this.face;   // in front of it is +, behind it is -
    if (rel < -1.9 - r || rel > 1.8 + r || cy > F + 3.3 + r) return '';
    if (this.mode === 'dazed' || rel < 0.05) { this.damage(dir); return 'boss'; }
    // the front of it is hard plastic: a clang, and it shoves him back
    if (this.clangT <= 0) { this.clangT = 0.5; this.env.audio.sfx('vacClang'); this.env.emit(cx, cy, 0.5, 6, { color: [0xffffff, 0xdfe6ee], speed: 4, size: 0.08, life: 0.3 }); if (!this.said.clang) { this.said.clang = 1; this.env.say('The bag. Get behind it.', 2); } }
    return '';
  }
  private clangT = 0;
  /** nothing to stomp: its top is a handle */
  stomp(_x: number, _prevY: number, _y: number): boolean { return false; }
  private damage(dir: number) {
    const e = this.env, i = this.hpMax - this.hp;
    this.hp--; this.inv = 0.5; this.flash = 1; this.opening++;
    const box = this.bar.querySelectorAll('.bx span')[i] as HTMLElement | undefined; if (box) box.className = 'd hit';
    e.audio.sfx('vacHit'); e.audio.sfx('bossOw', 0.7); e.shake(0.35); e.vibrate(40); e.hitStop(0.07);
    const bx = this.x - this.face * 1.0;
    e.emit(bx, e.floorY + 1.7, 0.4, 22, { color: [0xcfc8bc, 0x9a948c, 0xf2e6cf, 0xf2b632], speed: 4.5, up: 1.5, size: 0.16, life: 0.8, grow: 0.8, g: 2 });
    void dir;
    if (this.hp <= 0) { this.win(); return; }
    if (this.hp % 3 === 0) this.bossSay(this.pick('ow', OW_SAY), 1.5); else if (this.hp % 3 === 1) e.say(this.pick('dh', DAD_HIT), 1.6);
    if (!this.p2 && this.hp <= this.hpMax / 2) this.p2Due = true;
    if (this.mode === 'dazed' && this.opening >= 2) this.dazedFor = Math.min(this.dazedFor, this.mt + 0.35);   // two is all one daze is good for
  }
  private win() {
    const e = this.env; this.phase = 'win'; this.setMode('dazed'); this.clear(); this.pullV = 0; e.audio.stopBoss(); e.hitStop(0.25);
    this.steps = [
      { who: 'boss', text: 'NO! NOT... THE... BAG!', dur: 1.7, fn: () => e.audio.sfx('bossOw') },
      { who: 'card', dur: 1.9, fn: () => this.burst() },
      { who: 'dad', text: "I'll empty the bag later.", dur: 2.0 },
      { who: 'mom', text: 'You missed a spot, hon!', dur: 2.0 },
      { who: 'dad', text: 'Of course I did.', dur: 1.3 }];
    this.si = -1; this.next();
  }
  private burst() {
    const e = this.env, F = e.floorY; this.g.visible = false; this.shadow.visible = false; this.sayEl.classList.remove('on');
    e.audio.sfx('bossWin'); e.shake(0.7); e.vibrate(120);
    for (let i = 0; i < 6; i++) e.emit(this.x + (Math.random() - 0.5) * 2, F + 0.6 + Math.random() * 2.4, 0.4, 26, { color: [0xcfc8bc, 0x9a948c, 0xf2e6cf, 0xffffff, 0xf2b632], speed: 6, up: 2.5, size: 0.2, life: 1.6, g: 3, grow: 0.8, spread: 0.7 });
    this.card('NOT A CRUMB LEFT', 'ROOM CLEAN!', 'win'); e.reward(5); this.bar.classList.remove('on');
    this.burstAt = this.t;
  }
  get beaten() { return this.burstAt >= 0; }
  dadWasHit() {
    const e = this.env; this.dadHp--;
    const pips = this.dbar.querySelectorAll('.hp span'); (pips[this.dadHp] as HTMLElement | undefined)?.classList.add('d');
    this.dbar.classList.remove('ow'); void this.dbar.offsetWidth; this.dbar.classList.add('ow');
    e.audio.sfx('dadOuch'); e.shake(0.45); e.vibrate(80); e.hitStop(0.08);
    if (this.dadHp <= 0) {
      this.phase = 'lose'; this.st = 0; this.clear(); this.pullV = 0; e.audio.stopBoss(); e.audio.sfx('bossLose'); this.laugh = 1.6; setTimeout(() => e.audio.sfx('vacRev'), 500);
      this.bossSay('CLEAN SWEEP! MWAH HA HA!', 2.2); this.setMode('idle');
    } else if (this.dadHp === 2 || this.dadHp === 4) e.say(this.pick('dow', DAD_OW), 1.6);
  }

  // ---------------------------------------------------------------- its moves
  private setMode(m: Mode) { this.mode = m; this.mt = 0; if (m !== 'dazed') this.opening = 0; this.stars.visible = m === 'dazed' && this.phase === 'fight'; this.pullV = 0; this.spitN = 0; }
  private daze(secs: number) { this.setMode('dazed'); this.dazedFor = secs; this.stars.visible = true; setTimeout(() => { if (this.mode === 'dazed' && this.phase === 'fight') this.env.audio.sfx('bossDizzy', 0.7); }, 300); }
  private nextMove(dad: DadAt) {
    const e = this.env;
    if (this.p2Due) { this.p2Due = false; this.p2 = true; this.setMode('turbo'); this.clear(); e.audio.sfx('vacRev'); e.audio.sfx('bossPage', 0.8); this.bossSay('ENOUGH! TURBO MODE!', 1.9); this.laugh = 1.2; this.bar.classList.add('p2'); e.shake(0.4); return; }
    const order: Mode[] = ['rev', 'spit', 'rev', 'suck'], m = order[this.seq++ % order.length];
    this.face = Math.sign(dad.x - this.x) || this.face;
    this.setMode(m);
    if (m === 'rev') { this.rebounds = this.p2 ? 1 : 0; this.bossSay(this.pick('r', REV_SAY), 1.2); e.audio.sfx('vacRev'); }
    else if (m === 'spit') { this.bossSay(this.pick('s', SPIT_SAY), 1.4); this.spitT = 0.7; }
    else if (m === 'suck') { this.bossSay(this.pick('k', SUCK_SAY), 1.6); }
  }
  private spit() {
    const e = this.env, g = new THREE.Group(), ball = new THREE.Mesh(this.bunGeo, this.bunMat); g.add(ball);
    const ink = new THREE.MeshBasicMaterial({ color: 0x231a1a }), wh = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const s of [-1, 1]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), wh); ey.position.set(s * 0.11, 0.06, 0.26); g.add(ey); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), ink); pu.position.set(s * 0.11, 0.06, 0.32); g.add(pu); }
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 3, 8), this.bunMat); ear.position.set(s * 0.12, 0.36, 0); ear.rotation.z = -s * 0.25; g.add(ear); }
    const x = this.x + this.face * 1.7, y = e.floorY + 0.5;
    g.position.set(x, y, 0.7); e.scene.add(g);
    this.bunnies.push({ m: g, x, y, vx: this.face * (this.p2 ? 5.2 : 4.2), vy: 5, back: false, t: 0 });
    e.audio.sfx('vacSpit'); e.emit(x, y, 0.6, 6, { color: [0xcfc8bc, 0xf2e6cf], speed: 2.5, size: 0.1, life: 0.35 });
  }
  private bunGone(b: Bunny, poof = true) { const e = this.env; e.scene.remove(b.m); this.bunnies.splice(this.bunnies.indexOf(b), 1); if (poof) e.emit(b.x, b.y, 0.6, 10, { color: [0xcfc8bc, 0x9a948c, 0xffffff], speed: 3, size: 0.12, life: 0.45, grow: 0.8 }); }
  private clear() { for (const b of [...this.bunnies]) this.bunGone(b); }

  // ---------------------------------------------------------------- every frame
  update(dt: number, dad: DadAt) {
    const e = this.env, F = e.floorY, W = e.halfW(), P2 = this.p2; this.t += dt; this.mt += dt; this.st += dt;
    if (this.inv > 0) this.inv -= dt; if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4); if (this.clangT > 0) this.clangT -= dt;
    const wall = W - 1.55; let vx = 0, shakeK = 0, lean = 0.12, anger = 0.42, eyeSpin = false, mouthOpen = 0.3; this.pullV = 0;

    if (this.phase === 'intro') {
      const s = this.steps[this.si], on = this.si >= 1;
      const tx = on ? wall : W + 4; this.face = -1; this.x += (tx - this.x) * Math.min(1, dt * 2.6); if (on && Math.abs(tx - this.x) > 0.1) shakeK = 0.02;
      if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.begin(); else this.next(); }
    } else if (this.phase === 'win') {
      const s = this.steps[this.si]; shakeK = 0.07; anger = -0.3; eyeSpin = true; mouthOpen = 0.9;
      if (!this.beaten && Math.random() < dt * 22) e.emit(this.x - this.face * 1.0 + (Math.random() - 0.5), F + 1 + Math.random() * 2, 0.4, 2, { color: [0xcfc8bc, 0x9a948c], speed: 3, size: 0.14, life: 0.6, grow: 0.8 });
      if (this.beaten && this.t - this.burstAt < 2.2 && Math.random() < dt * 14) e.emit((Math.random() * 2 - 1) * W, F + 9 + Math.random() * 3, 0.5, 1, { color: [0xcfc8bc, 0xf2e6cf, 0xffffff, 0xf2b632], speed: 1, up: -2, size: 0.16, life: 2.2, g: 2 });
      if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); }
    } else if (this.phase === 'lose') {
      this.face = Math.sign(dad.x - this.x) || this.face; shakeK = 0.03; mouthOpen = 0.9;
      if (this.st > 2.0) this.finish(false);
    } else if (this.phase === 'fight') {
      const m = this.mode;
      if (m === 'idle') {
        // it trundles toward the wall that is further from him, to have a long run at him
        const side = dad.x > 0 ? -1 : 1, tx = side * wall; vx = THREE.MathUtils.clamp((tx - this.x) * 3, -3.2, 3.2); if (Math.abs(tx - this.x) > 0.3) this.face = Math.sign(tx - this.x); else this.face = -side;
        if (this.mt > (P2 ? 0.9 : 1.4) && Math.abs(tx - this.x) < 0.4) this.nextMove(dad);
        else if (this.mt > 3.2) this.nextMove(dad);
      } else if (m === 'turbo') {
        shakeK = 0.06; lean = 0.3; anger = 0.6; mouthOpen = 0.9; this.lamp.scale.setScalar(1.6 + Math.sin(this.t * 30) * 0.5);
        if (this.mt > 1.9) { this.lamp.scale.setScalar(1); this.setMode('idle'); }
      } else if (m === 'rev') {
        // winding up: it rocks back, the lamp flashes, then it goes
        shakeK = 0.05; lean = 0.34; anger = 0.6; this.lamp.scale.setScalar(1.3 + Math.sin(this.t * 40) * 0.5);
        if (Math.random() < dt * 30) e.emit(this.x - this.face * 0.9, F + 0.15, 0.6, 1, { color: [0xd9c3a0, 0xf2e6cf], speed: 1.5, up: 0.8, size: 0.1, life: 0.3, vx: -this.face * 2 });
        if (this.mt > (P2 ? 0.7 : 0.95)) { this.setMode('charge'); e.audio.sfx('vacCharge'); }
      } else if (m === 'charge') {
        vx = this.face * (P2 ? 13 : 10.5); lean = -0.12; anger = 0.6; mouthOpen = 0.8;
        if (Math.random() < dt * 40) e.emit(this.x - this.face * 1.1, F + 0.15, 0.6, 1, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 1.5, up: 1, size: 0.12, life: 0.35 });
        if (this.x * this.face >= wall) {
          this.x = this.face * wall; e.audio.sfx('bossSlam'); e.shake(0.7); e.vibrate(60);
          e.emit(this.x + this.face * 1.4, F + 0.8, 0.6, 16, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 4, up: 1.2, size: 0.14, life: 0.5, spread: 1.2 });
          if (this.rebounds > 0) { this.rebounds--; this.face = -this.face; }
          else { this.lamp.scale.setScalar(1); this.daze(P2 ? 2.1 : 2.6); }
        }
      } else if (m === 'dazed') {
        eyeSpin = true; anger = -0.35; lean = 0.02 + Math.sin(this.t * 6) * 0.05; mouthOpen = 0.8;
        if (this.mt > this.dazedFor) this.setMode('idle');
      } else if (m === 'spit') {
        this.face = Math.sign(dad.x - this.x) || this.face; lean = 0.2 - Math.max(0, 0.25 - this.spitT) * 1.2; mouthOpen = 0.9;
        this.spitT -= dt; const n = P2 ? 4 : 3;
        if (this.spitT <= 0 && this.spitN < n) { this.spitN++; this.spitT = P2 ? 0.55 : 0.7; this.spit(); }
        if (this.spitN >= n && this.mt > n * 0.7 + 1.6) this.setMode('idle');
      } else if (m === 'suck') {
        // from the wall behind it: everything on the cushion slides toward its mouth
        this.face = Math.sign(dad.x - this.x) || this.face; const wind = 0.7, len = P2 ? 2.9 : 2.6;
        lean = -0.1; mouthOpen = 1; anger = 0.55;
        if (this.mt > wind && this.mt < wind + len) {
          if (!this.said['suck' + this.seq]) { this.said['suck' + this.seq] = 1; e.audio.sfx('vacSuck'); }
          this.pullV = -this.face * (P2 ? 5.0 : 4.3); shakeK = 0.03;
          if (Math.random() < dt * 50) { const px = this.x + this.face * (2.2 + Math.random() * 5); e.emit(px, F + 0.2 + Math.random() * 1.6, 0.6, 1, { color: [0xcfc8bc, 0xf2e6cf, 0xffffff], speed: 0.4, size: 0.09, life: 0.4, vx: -this.face * 9 }); }
        } else if (this.mt >= wind + len) { e.audio.sfx('vacClog'); this.bossSay('HRK! A SOCK!', 1.2); this.daze(P2 ? 1.3 : 1.6); }
      }
    }

    // where it is
    this.x = THREE.MathUtils.clamp(this.x + vx * dt, -W - 6, W + 6);
    const sk = shakeK ? Math.sin(this.t * 70) * shakeK : 0;
    this.g.position.set(this.x + sk, F, -0.1);
    const sc = 1.12, sq = 1 + this.flash * 0.1; this.g.scale.set(this.face * sc * sq, sc * (2 - sq), sc);
    this.body.rotation.z += (lean - this.body.rotation.z) * Math.min(1, dt * 10);
    for (const w of this.wheels) w.rotation.y -= vx * dt * 4;
    this.bag.scale.set(0.8 + Math.sin(this.t * 5) * 0.03 + this.flash * 0.25, 1.35 + Math.sin(this.t * 5 + 1) * 0.04 - this.flash * 0.3, 0.9 + this.flash * 0.2);
    (this.bag.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 1 + this.flash * 3 + (this.mode === 'dazed' ? 0.8 + Math.sin(this.t * 10) * 0.6 : 0);
    const look = THREE.MathUtils.clamp((dad.x - this.x) * this.face * 0.03, -0.07, 0.07);
    this.pupils.forEach((p, i) => { const s = i ? 1 : -1, bx = 0.05 + s * 0.25; if (eyeSpin) p.position.set(bx + Math.cos(this.t * 11 + i * 2) * 0.08, 1.62 + Math.sin(this.t * 11 + i * 2) * 0.08, 0.52); else p.position.set(bx + look, 1.62, 0.52); });
    this.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z += (-s * anger - b.rotation.z) * Math.min(1, dt * 10); });
    if (this.laugh > 0) this.laugh -= dt; if (this.talk > 0) this.talk -= dt;
    const mo = this.laugh > 0 || this.talk > 0 ? 0.5 + Math.abs(Math.sin(this.t * 14)) * 0.8 : mouthOpen; this.mouth.scale.y += (mo * 1.6 - this.mouth.scale.y) * Math.min(1, dt * 20);
    if (this.stars.visible) this.stars.children.forEach((s, i) => { const an = this.t * 4 + i * Math.PI / 2; s.position.set(Math.cos(an) * 0.7, Math.sin(an * 2) * 0.06, Math.sin(an) * 0.35); s.rotation.y = this.t * 6; });
    this.shadow.position.x = this.x;

    // it is solid and it is on the floor: under the height of its body, touching it hurts (not while it is seeing stars)
    if (this.phase === 'fight' && this.mode !== 'dazed' && this.mode !== 'turbo' && !dad.safe) {
      const rel = (dad.x - this.x) * this.face;
      if (rel > -1.0 && rel < 1.75 && dad.y < F + 1.15) e.dadHurt(Math.sign(dad.x - this.x) || 1);
    }

    // dust bunnies: they hop along the cushion at him. Kicked, they fly back at it
    for (const b of [...this.bunnies]) {
      b.t += dt; b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < F + 0.3) { b.y = F + 0.3; if (!b.back) { b.vy = 5.5; e.audio.sfx('bossNote', 0.35, 1.5); } else b.vy = 2; }
      b.m.position.set(b.x, b.y, 0.7); b.m.rotation.z = -b.t * (b.back ? 14 : 3) * Math.sign(b.vx); b.m.scale.set(1 + Math.max(0, -b.vy) * 0.02, 1 - Math.max(0, -b.vy) * 0.02, 1);
      if (b.back) {
        const rel = (b.x - this.x) * this.face;
        if (rel > -1.6 && rel < 1.9 && b.y < F + 3.2 && this.phase === 'fight') { this.bunGone(b); if (this.canHit) this.damage(Math.sign(b.vx)); continue; }
      } else if (!dad.safe && Math.abs(b.x - dad.x) < 0.5 && b.y > dad.y - 0.5 && b.y < dad.y + 1.3) { e.dadHurt(Math.sign(dad.x - b.x) || 1); this.bunGone(b); continue; }
      if (Math.abs(b.x) > W + 1.5) this.bunGone(b, false);
    }

    if (this.sayT > 0) {
      this.sayT -= dt; if (this.sayT <= 0) this.sayEl.classList.remove('on');
      const q = e.toScreen(THREE.MathUtils.clamp(this.x, -W + 1, W - 1), F + 5.0, 0), vw = document.body.clientWidth || window.innerWidth, hw = Math.min(150, vw * 0.39) + 8;
      this.sayEl.style.left = THREE.MathUtils.clamp(q.x, hw, vw - hw) + 'px'; this.sayEl.style.top = Math.max(96, q.y) + 'px';
    }
  }

  get debug() { return { mode: this.mode, mt: +this.mt.toFixed(2), bunnies: this.bunnies.length, p2: this.p2, face: this.face, pull: this.pullV }; }

  dispose() {
    const e = this.env; this.clear(); e.scene.remove(this.g); e.scene.remove(this.shadow); e.audio.stopBoss();
    this.bar.remove(); this.dbar.remove(); this.sayEl.remove(); for (const el of this.els) el.remove();
  }
}
