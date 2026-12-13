// THE SECOND BOSS: THE BIG CHEESE (Luke 2026-12-05, after a vacuum, a remote and a truck that did not land: "a stinky block
// of cheese boss. you make up the story and how it fights. soemthing funny of course. he's been down there for a long time.
// put some effort into the look and how to beat him"; then "Level two the final boss is the Big cheese").
// He fell off a party tray in 1998 and has been ripening down the back of the couch ever since. The smell is the fight:
//   THE STINK  a green cloud hangs round him. Dad cannot stay in it: he coughs, is shoved back out, and it costs a heart if he pushes it.
//   THE SNIFF  now and then he sucks all of it back in to get ready for a burp. The cloud is gone: run in and kick.
//   THE BURP   then he lets it out and blows Dad back across the cushion. Still stood beside him, it costs a heart.
//   FLIES      his flies come for Dad one at a time: they hang over him, then dive. Kick them, or step aside.
//   STRING     a string of cheese sticks to Dad and reels him toward the cloud. Any kick snaps it. A jump dodges it.
// Every kick knocks a chunk off him, so he SHRINKS: that is his health, in front of you. At the end he is one small cube
// on the toothpick, and a mouse comes and carries him off.
// Same shape as boss.ts's BossFight on the outside, so main.ts runs either one. Nothing here slams or sends things along the floor.
import * as THREE from 'three';
import { bossCss, gloss, DAD_HP, type BossEnv, type DadAt } from './boss';
import { makeCheese, type Cheese } from './cheese';

export const CHEESE_NAME = 'THE BIG CHEESE';
const HP = 8, REACH = 2.0;
type Mode = 'enter' | 'stink' | 'sniff' | 'held' | 'burp' | 'sharp';
type Step = { who: 'boss' | 'dad' | 'mom' | 'card' | 'wait'; text?: string; dur: number; fn?: () => void };
interface Fly { m: THREE.Group; x: number; y: number; vx: number; vy: number; t: number; dive: boolean }
interface Bit { m: THREE.Object3D; x: number; y: number; vx: number; vy: number; t: number }
interface Puff { m: THREE.Mesh; hx: number; hy: number; r: number; ph: number }

const FLY_SAY = ['FETCH, BOYS!', 'MY LOYAL SUBJECTS!', 'SIC HIM!'];
const STR_SAY = ['STRING CHEESE!', 'COME CLOSER. SMELL THE AGE.', 'A LITTLE STRINGY TODAY!'];
const OW_SAY = ['MY RIND!', 'I AM A DELICACY!', 'THAT WAS MY GOOD CORNER!', 'YOU CRUMB!'];
const DAD_HIT = ['Cut the cheese.', 'Hi-ya.', "That's nacho cushion.", 'Getting cheddar at this.'];
const DAD_OW = ['*cough* My eyes!', 'Ow. It burns.', 'Who cut... never mind.'];

export class CheeseFight {
  g: THREE.Group;
  phase: 'intro' | 'fight' | 'win' | 'lose' | 'done' = 'intro';
  hp = HP; hpMax = HP; dadHp = DAD_HP;
  x = 0; y = 0; t = 0; pullV = 0;
  private c: Cheese; private S = 0.72; private mode: Mode = 'enter'; private mt = 0; private seq = 0; private p2 = false; private p2Due = false;
  private inv = 0; private flash = 0; private opening = 0; private cloud = 0; private cloudWant = 0; private choke = 0; private atk: '' | 'flies' | 'string' = ''; private atkT = 0; private sent = 0; private shove = 0;
  private flies: Fly[] = []; private bits: Bit[] = []; private puffs: Puff[] = []; private steps: Step[] = []; private si = -1; private st = 0;
  private str = { on: '' as '' | 'aim' | 'out' | 'stuck' | 'back', x: 0, t: 0 }; private strM: THREE.Mesh;
  private shadow: THREE.Mesh; private mouse: THREE.Group | null = null; private mouseT = -1; private carried = false;
  private bar: HTMLElement; private dbar: HTMLElement; private sayEl: HTMLElement; private sayT = 0; private said: Record<string, number> = {}; private els: HTMLElement[] = [];
  private laugh = 0; private talk = 0; private burstAt = -1;
  private chunkMat = gloss(0xffb400, { emissive: 0x6a3a00, roughness: 0.14, clearcoat: 1 }); private flyGeo = new THREE.SphereGeometry(0.15, 10, 8);

  constructor(private env: BossEnv) {
    bossCss();
    const e = env, F = e.floorY;
    this.c = makeCheese(); this.g = this.c.g;
    this.x = e.halfW() + 5; this.y = F; this.g.position.set(this.x, F, -0.3); this.g.scale.setScalar(this.S); e.scene.add(this.g);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.set(0, F + 0.02, 0.5); e.scene.add(this.shadow);
    // the stink: soft green puffs that fill the cushion round him. `cloud` 1 = out, 0 = sucked in to his mouth
    const pg = new THREE.SphereGeometry(1, 12, 9), pm = new THREE.MeshBasicMaterial({ color: 0x9fe04c, transparent: true, opacity: 0.17, depthWrite: false });
    let s = 5; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(pg, pm); m.visible = false; e.scene.add(m); this.puffs.push({ m, hx: R(), hy: R(), r: 0.45 + R() * 0.5, ph: R() * 6.3 }); }
    this.strM = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1, 8), gloss(0xffe9a0, { emissive: 0x5a4a10 })); this.strM.visible = false; e.scene.add(this.strM);

    this.bar = document.createElement('div'); this.bar.id = 'bossBar';
    this.bar.innerHTML = `<div class="bn"><b>${CHEESE_NAME}</b><i>HASSLE No. 2</i></div><div class="bx">${'<span></span>'.repeat(HP)}</div>`;
    this.dbar = document.createElement('div'); this.dbar.id = 'dadBar';
    this.dbar.innerHTML = `${e.mug ? `<img alt="" src="${e.mug}">` : ''}<b>${e.name}</b><div class="hp">${'<span></span>'.repeat(DAD_HP)}</div>`;
    this.sayEl = document.createElement('div'); this.sayEl.className = 'bsay';
    document.body.append(this.bar, this.dbar); e.pops.appendChild(this.sayEl);

    this.steps = e.short
      ? [{ who: 'wait', dur: 0.5, fn: () => e.audio.sfx('bossAppear') }, { who: 'boss', text: 'YOU AGAIN. I HAVE ONLY GOTTEN RIPER.', dur: 2.0, fn: () => e.audio.startBoss(1) }, { who: 'dad', text: 'I can tell.', dur: 1.3 }]
      : [{ who: 'dad', text: 'What died down here?', dur: 1.7, fn: () => e.audio.sfx('bossAppear') },
        { who: 'boss', text: 'WHO DARES ENTER MY CUSHION?', dur: 2.0 },
        { who: 'card', dur: 2.1, fn: () => { this.card('HASSLE No. 2', 'THE BIG<br>CHEESE'); e.audio.startBoss(1); e.shake(0.5); e.vibrate(60); } },
        { who: 'boss', text: 'I FELL IN AT THE PARTY. 1998.', dur: 2.2 },
        { who: 'dad', text: "So that's the smell.", dur: 1.7 },
        { who: 'boss', text: 'THEY CALL IT AGED. I CALL IT POWER!', dur: 2.4, fn: () => e.audio.sfx('chzBurp', 0.6) }];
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
    if (this.phase === 'win') { if (this.si >= 3 && this.st > 0.3) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); } return true; }
    return this.phase !== 'fight';
  }
  private begin() { this.phase = 'fight'; this.sayEl.classList.remove('on'); this.sayT = 0; this.bar.classList.add('on'); this.dbar.classList.add('on'); this.setMode('stink'); this.cloudWant = 1; this.env.audio.startBoss(1); }
  private finish(won: boolean) { if (this.phase === 'done') return; this.phase = 'done'; this.env.end(won); }

  // ---------------------------------------------------------------- where his parts are
  private get home() { return this.env.halfW() - 0.85 - 2.4 * this.S; }
  private get tipX() { return this.x - 2.62 * this.S; }
  private get edge() { return this.tipX - REACH; }                       // where the stink starts
  private get mouth(): [number, number] { return [this.x - 0.6 * this.S, this.env.floorY + 0.66 * this.S]; }

  // ---------------------------------------------------------------- being hit
  get canHit() { return this.phase === 'fight' && this.inv <= 0 && this.mode !== 'enter' && this.mode !== 'sharp'; }
  /** Dad's foot at (cx, cy), reach r. 'boss' = a chunk off him, 'note' = a fly swatted or the string snapped */
  strike(cx: number, cy: number, r: number, dir: number): '' | 'boss' | 'note' {
    if (this.phase !== 'fight') return '';
    const e = this.env, F = e.floorY;
    for (const f of this.flies) if (Math.hypot(f.x - cx, f.y - cy) < r + 0.42) { this.flyGone(f, true); e.audio.sfx('chzSplat'); if (!this.said.fly) { this.said.fly = 1; e.say('Shoo!', 1.2); } return 'note'; }
    if (this.str.on === 'stuck') { this.str.on = 'back'; e.audio.sfx('chzSnap'); e.emit(cx, cy, 0.5, 8, { color: [0xffe9a0, 0xffffff], speed: 4, size: 0.09, life: 0.4 }); this.bossSay('HEY! I WAS USING THAT!', 1.3); return 'note'; }
    if (!this.canHit) return '';
    if (cx + r < this.tipX - 0.15 || cx - r > this.x + 2.4 * this.S || cy - r > F + 3.3 * this.S) return '';
    this.damage(dir); return 'boss';
  }
  /** his top is a slope: nothing to come down on */
  stomp(_x: number, _prevY: number, _y: number): boolean { return false; }
  private damage(dir: number) {
    const e = this.env, i = this.hpMax - this.hp, F = e.floorY;
    this.hp--; this.inv = 0.45; this.flash = 1; this.opening++;
    const box = this.bar.querySelectorAll('.bx span')[i] as HTMLElement | undefined; if (box) box.className = 'd hit';
    e.audio.sfx('chzChunk'); e.audio.sfx('bossOw', 0.7); e.shake(0.35); e.vibrate(40); e.hitStop(0.07);
    e.emit(this.tipX + 0.6, F + 0.9 * this.S, 0.5, 16, { color: [0xffb400, 0xffd766, 0xfff0b0, 0x7cc7a2], speed: 5, up: 2, size: 0.13, life: 0.7, g: 8 });
    for (let k = 0; k < 3; k++) this.chunk(this.tipX + 0.4 + k * 0.3, F + 0.5 + k * 0.4 * this.S, -1);
    void dir;
    if (this.hp <= 0) { this.win(); return; }
    if (this.hp % 3 === 0) this.bossSay(this.pick('ow', OW_SAY), 1.5); else if (this.hp % 3 === 1) e.say(this.pick('dh', DAD_HIT), 1.6);
    if (!this.p2 && this.hp <= this.hpMax / 2) this.p2Due = true;
    if (this.mode === 'held' && this.opening >= 2) this.mt = Math.max(this.mt, this.heldLen - 0.4);   // two is all one breath is good for
  }
  /** a chunk of him flies off and bounces away */
  private chunk(x: number, y: number, dir: number) {
    const sz = 0.16 + Math.random() * 0.14, m = new THREE.Mesh(new THREE.BoxGeometry(sz * 1.4, sz, sz), this.chunkMat); m.position.set(x, y, 0.7); this.env.scene.add(m);
    this.bits.push({ m, x, y, vx: dir * (2 + Math.random() * 4), vy: 6 + Math.random() * 4, t: 0 });
  }
  private get heldLen() { return this.p2 ? 2.2 : 2.7; }
  private win() {
    const e = this.env; this.phase = 'win'; this.clear(); this.pullV = 0; this.cloudWant = 0; e.audio.stopBoss(); e.hitStop(0.25); this.mode = 'stink';
    this.steps = [
      { who: 'boss', text: 'I AM STILL... THE BIG... CHEESE.', dur: 2.0, fn: () => e.audio.sfx('bossOw') },
      { who: 'wait', dur: 2.3, fn: () => this.mouseIn() },
      { who: 'boss', text: 'NO! NOT LIKE THIS! I WAS AGED TO PERFECTION!', dur: 2.6, fn: () => this.carryOff() },
      { who: 'mom', text: 'What is that SMELL?', dur: 2.0 },
      { who: 'dad', text: "Wasn't me.", dur: 1.4 }];
    this.si = -1; this.next();
  }
  private mouseIn() {
    const e = this.env, F = e.floorY, grey = gloss(0x9a9aa6, { roughness: 0.6, clearcoat: 0.2 }), pink = gloss(0xf2a0b0), ink = new THREE.MeshBasicMaterial({ color: 0x1a1a1e }), g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), grey); body.scale.set(1.35, 1, 1); body.position.y = 0.42; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), grey); head.scale.set(1.25, 1, 1); head.position.set(-0.6, 0.55, 0); g.add(head);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), pink); nose.position.set(-0.97, 0.52, 0); g.add(nose);
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), s > 0 ? pink : grey); ear.scale.z = 0.25; ear.position.set(-0.48, 0.86, s * 0.2); g.add(ear); }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), ink); eye.position.set(-0.74, 0.64, 0.24); g.add(eye);
    const bib = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.4, 3), gloss(0xffffff, { emissive: 0x555555 })); bib.rotation.z = Math.PI; bib.scale.z = 0.2; bib.position.set(-0.5, 0.3, 0.3); g.add(bib);
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(0.5 + i * 0.09, 0.3 + Math.sin(i * 0.6) * 0.14, 0));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.03, 5), pink));
    g.position.set(e.halfW() + 2, F, 0.4); e.scene.add(g); this.mouse = g; this.mouseT = 0; e.audio.sfx('chzSqueak');
  }
  private carryOff() {
    const e = this.env; this.carried = true; e.audio.sfx('chzSqueak'); e.audio.sfx('bossWin'); e.shake(0.4); e.vibrate(120);
    this.card('AGED 28 YEARS', 'CUT THE<br>CHEESE!', 'win'); e.reward(5); this.bar.classList.remove('on'); this.burstAt = this.t;
  }
  get beaten() { return this.burstAt >= 0; }
  dadWasHit() {
    const e = this.env; this.dadHp--; this.choke = 0; if (this.str.on === 'stuck') this.str.on = 'back';
    const pips = this.dbar.querySelectorAll('.hp span'); (pips[this.dadHp] as HTMLElement | undefined)?.classList.add('d');
    this.dbar.classList.remove('ow'); void this.dbar.offsetWidth; this.dbar.classList.add('ow');
    e.audio.sfx('dadOuch'); e.shake(0.45); e.vibrate(80); e.hitStop(0.08);
    if (this.dadHp <= 0) {
      this.phase = 'lose'; this.st = 0; this.clear(); this.pullV = 0; e.audio.stopBoss(); e.audio.sfx('bossLose'); this.laugh = 1.6; setTimeout(() => e.audio.sfx('bossLaugh'), 500);
      this.bossSay('STINKS TO BE YOU! MWAH HA HA!', 2.2); this.mode = 'stink'; this.cloudWant = 1;
    } else if (this.dadHp === 2 || this.dadHp === 4) e.say(this.pick('dow', DAD_OW), 1.6);
  }

  // ---------------------------------------------------------------- his moves
  private setMode(m: Mode) { this.mode = m; this.mt = 0; if (m !== 'held') this.opening = 0; this.atk = ''; this.atkT = 0; this.sent = 0; }
  private fly(dad: DadAt) {
    const e = this.env, g = new THREE.Group(); g.add(new THREE.Mesh(this.flyGeo, new THREE.MeshBasicMaterial({ color: 0x1a1a1e })));
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.2, 10), new THREE.MeshBasicMaterial({ color: 0xdfeaf2, transparent: true, opacity: 0.75, side: THREE.DoubleSide })); w.scale.x = 0.5; w.position.set(s * 0.1, 0.18, 0); w.rotation.z = -s * 0.7; g.add(w);
      const ey = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe0352f })); ey.position.set(-0.1, 0.04, s * 0.07 + 0.08); g.add(ey); }
    const x = this.x - 0.5 * this.S, y = e.floorY + 3.3 * this.S + 0.6; g.position.set(x, y, 0.7); e.scene.add(g);
    this.flies.push({ m: g, x, y, vx: 0, vy: 0, t: 0, dive: false }); e.audio.sfx('chzFly'); void dad;
  }
  private flyGone(f: Fly, splat: boolean) { const e = this.env; e.scene.remove(f.m); this.flies.splice(this.flies.indexOf(f), 1); if (splat) e.emit(f.x, f.y, 0.7, 10, { color: [0x1a1a1e, 0x9fe04c, 0xffffff], speed: 4, size: 0.09, life: 0.4 }); }
  private clear() { for (const f of [...this.flies]) this.flyGone(f, true); this.str.on = ''; this.strM.visible = false; }

  // ---------------------------------------------------------------- every frame
  update(dt: number, dad: DadAt) {
    const e = this.env, F = e.floorY, W = e.halfW(), P2 = this.p2, c = this.c; this.t += dt; this.mt += dt; this.st += dt;
    if (this.inv > 0) this.inv -= dt; if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4); if (this.shove > 0) this.shove -= dt;
    let anger = 0.35, swell = 0, shakeK = 0, squint = 0.28; this.pullV = 0;
    // he shrinks with every chunk, and sits with his back near the wall
    const wantS = this.phase === 'win' ? 0.15 : 0.28 + 0.44 * this.hp / this.hpMax; this.S += (wantS - this.S) * Math.min(1, dt * 5);

    if (this.phase === 'intro') {
      const s = this.steps[this.si], on = this.si >= 1; this.x += ((on ? this.home : W + 5) - this.x) * Math.min(1, dt * 2.4); if (on && Math.abs(this.home - this.x) > 0.1) shakeK = 0.02;
      this.cloudWant = this.si >= 3 ? 0.6 : 0;
      if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.begin(); else this.next(); }
    } else if (this.phase === 'win') {
      const s = this.steps[this.si]; anger = -0.3; squint = 0;
      if (this.mouse) {
        this.mouseT += dt; const mx = this.mouse.position;
        if (!this.carried) { mx.x += (this.x + 0.9 - mx.x) * Math.min(1, dt * 2.2); this.mouse.position.y = F + Math.abs(Math.sin(this.mouseT * 12)) * 0.06; }
        else { mx.x += 4.2 * dt; this.mouse.scale.x = -1; this.mouse.position.y = F + Math.abs(Math.sin(this.mouseT * 16)) * 0.08; this.x = mx.x - 0.75; shakeK = 0.03; }
      }
      if (this.beaten && this.t - this.burstAt < 2.2 && Math.random() < dt * 14) e.emit((Math.random() * 2 - 1) * W, F + 9 + Math.random() * 3, 0.5, 1, { color: [0xffb400, 0xffd766, 0xfff0b0, 0xffffff], speed: 1, up: -2, size: 0.16, life: 2.2, g: 2 });
      if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); }
    } else if (this.phase === 'lose') {
      if (this.st > 2.0) this.finish(false);
    } else if (this.phase === 'fight') {
      this.x += (this.home - this.x) * Math.min(1, dt * 4);
      const m = this.mode;
      if (m === 'stink') {
        this.cloudWant = 1;
        // one of his two tricks while the cloud is out, then the sniff
        if (!this.atk && this.mt > (P2 ? 0.7 : 1.1)) {
          if (this.p2Due) { this.p2Due = false; this.p2 = true; this.setMode('sharp'); this.clear(); e.audio.sfx('bossPage', 0.8); e.audio.sfx('chzBurp', 0.6); this.bossSay("NOW YOU'VE DONE IT. EXTRA SHARP!", 1.9); this.laugh = 1.2; e.shake(0.4); }
          else { this.atk = this.seq++ % 2 ? 'string' : 'flies'; this.atkT = 0; this.sent = 0;
            if (this.atk === 'flies') this.bossSay(this.pick('f', FLY_SAY), 1.3); else { this.bossSay(this.pick('s', STR_SAY), 1.4); this.str.on = 'aim'; this.str.t = 0; } }
        }
        if (this.atk === 'flies') {
          this.atkT -= dt; const n = P2 ? 4 : 3;
          if (this.atkT <= 0 && this.sent < n) { this.sent++; this.atkT = P2 ? 0.85 : 1.1; this.fly(dad); }
          if (this.sent >= n && !this.flies.length) this.setMode('sniff');
        } else if (this.atk === 'string' && !this.str.on) this.setMode('sniff');
        if (this.mode === 'sniff') { e.audio.sfx('chzSniff'); this.bossSay('SNNNNFFFFF...', 1.0); }
      } else if (m === 'sharp') {
        shakeK = 0.06; anger = 0.6; this.cloudWant = 1; if (this.mt > 1.9) this.setMode('stink');
      } else if (m === 'sniff') {
        // all of it goes back in through his mouth
        this.cloudWant = 0; swell = Math.min(1, this.mt / 0.8); anger = 0.1; squint = 0.5;
        if (this.mt > 0.8) { this.setMode('held'); if (!this.said.held) { this.said.held = 1; e.say("He's holding it in. Now!", 1.8); } }
      } else if (m === 'held') {
        // cheeks out, eyes popping, going a little green: the cushion is clear
        this.cloudWant = 0; swell = 1 + Math.sin(this.t * 22) * 0.04 * Math.min(1, this.mt / this.heldLen * 2); anger = -0.2; squint = 0; shakeK = this.mt > this.heldLen - 0.6 ? 0.05 : 0.012;
        if (this.mt > this.heldLen) {
          this.setMode('burp'); e.audio.sfx('chzBurp'); this.bossSay('BRRRAAAP!', 1.0); e.shake(0.6); e.vibrate(70); this.shove = 0.5;
          const [mx, my] = this.mouth; e.emit(mx - 0.6, my + 0.3, 0.6, 26, { color: [0x9fe04c, 0xc8f08a, 0x6fae2a], speed: 7, up: 1, size: 0.3, life: 0.7, grow: 1.2, vx: -6, spread: 0.8 });
          if (!dad.safe && dad.x > this.tipX - 1.3) e.dadHurt(-1);
        }
      } else if (m === 'burp') {
        this.cloudWant = 1; swell = Math.max(0, 1 - this.mt * 4); anger = 0.5;
        if (this.mt > 0.9) this.setMode('stink');
      }
      // the burp blows him back across the cushion
      if (this.shove > 0 && dad.x > this.tipX - 6) this.pullV = -11 * (this.shove / 0.5);
      // stood in the stink: he coughs, is pushed back out, and it costs a heart if he stays
      if (this.cloud > 0.6 && dad.x > this.edge + 0.25 && !dad.safe) {
        this.choke += dt; this.pullV += -3.2;
        if (!this.said.cough) { this.said.cough = 1; e.audio.sfx('chzCough'); e.say("*cough* Can't. Breathe.", 1.6); }
        if (Math.random() < dt * 14) e.emit(dad.x, dad.y + 1.5, 0.6, 1, { color: [0x9fe04c, 0xc8f08a], speed: 1, up: 1, size: 0.12, life: 0.4, grow: 0.8 });
        if (this.choke > 0.85) { this.choke = 0; e.audio.sfx('chzCough'); e.dadHurt(-1); }
      } else this.choke = Math.max(0, this.choke - dt * 2);
      // and he is solid: nobody walks through a cheese
      if (dad.x > this.tipX + 0.25 && dad.y < F + 1.2 * this.S) this.pullV += -9;
    }

    // ---- the string of cheese
    const st = this.str, [mx, my] = this.mouth;
    if (st.on && this.phase === 'fight') {
      st.t += dt;
      if (st.on === 'aim') { shakeK = 0.03; if (st.t > (P2 ? 0.5 : 0.7)) { st.on = 'out'; st.x = mx; e.audio.sfx('chzString'); } }
      else if (st.on === 'out') {
        st.x -= (P2 ? 15 : 12.5) * dt;
        if (!dad.safe && Math.abs(st.x - dad.x) < 0.45 && dad.y < F + 1.0) { st.on = 'stuck'; st.t = 0; e.audio.sfx('chzSnap', 0.6, 1.4); if (!this.said.str) { this.said.str = 1; e.say('Ew. Kick it off!', 1.6); } }
        else if (st.x < -W - 0.5) st.on = 'back';
      } else if (st.on === 'stuck') {
        st.x = dad.x; this.pullV += P2 ? 4.4 : 3.6;
        if (st.t > 3.2 || dad.x > this.edge + 0.9) st.on = 'back';
      } else if (st.on === 'back') { st.x += 26 * dt; if (st.x >= mx - 0.2) st.on = ''; }
    } else if (st.on) st.on = '';
    const sx = st.on === 'aim' ? mx - 0.25 : st.x, sy = st.on === 'stuck' ? dad.y + 0.95 : F + 0.95;
    this.strM.visible = !!st.on && st.on !== 'aim';
    if (this.strM.visible) { const dx = sx - mx, dy = sy - my, len = Math.hypot(dx, dy); this.strM.position.set(mx + dx / 2, my + dy / 2 + Math.sin(this.t * 30) * 0.03, 0.75); this.strM.scale.set(1 + Math.sin(this.t * 40) * 0.15, len, 1); this.strM.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; }

    // ---- his flies: they hang over Dad a moment, then come straight down at where he was
    for (const f of [...this.flies]) {
      f.t += dt; const hang = P2 ? 0.75 : 1.0;
      if (!f.dive) {
        const tx = dad.x + Math.sin(f.t * 9) * 0.25, ty = F + 3.5 + Math.sin(f.t * 13) * 0.15; f.x += (tx - f.x) * Math.min(1, dt * 4.5); f.y += (ty - f.y) * Math.min(1, dt * 4.5);
        if (f.t > hang + 0.45) { f.dive = true; const dx = dad.x - f.x, dy = F + 0.7 - f.y, l = Math.hypot(dx, dy) || 1, sp = P2 ? 12.5 : 10.5; f.vx = dx / l * sp; f.vy = dy / l * sp; e.audio.sfx('chzFly', 0.7, 1.5); }
      } else {
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (!dad.safe && this.phase === 'fight' && Math.abs(f.x - dad.x) < 0.42 && f.y > dad.y - 0.1 && f.y < dad.y + 1.6) { e.dadHurt(Math.sign(dad.x - f.x) || -1); this.flyGone(f, true); continue; }
        if (f.y < F + 0.15) { this.flyGone(f, true); e.audio.sfx('chzSplat', 0.5); continue; }
      }
      f.m.position.set(f.x, f.y, 0.7); f.m.children.forEach((w, i) => { if (i === 1 || i === 3) w.rotation.z = (i === 1 ? 0.7 : -0.7) + Math.sin(this.t * 90) * 0.5 * (i === 1 ? 1 : -1); });
      f.m.scale.setScalar(f.dive ? 1.15 : 1 + (f.t > hang ? Math.sin(this.t * 40) * 0.2 : 0));
    }
    // ---- chunks knocked off him
    for (const b of [...this.bits]) {
      b.t += dt; b.vy -= 24 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < F + 0.12) { b.y = F + 0.12; b.vy = Math.abs(b.vy) * 0.4; b.vx *= 0.7; }
      b.m.position.set(b.x, b.y, 0.7); b.m.rotation.z = b.t * 8 * Math.sign(b.vx || 1);
      if (b.t > 2.4) { e.scene.remove(b.m); this.bits.splice(this.bits.indexOf(b), 1); }
    }

    // ---- how he looks
    const sk = shakeK ? Math.sin(this.t * 70) * shakeK : 0, S = this.S, talk = this.laugh > 0 || this.talk > 0 ? Math.abs(Math.sin(this.t * 14)) * 0.05 : 0;
    if (this.laugh > 0) this.laugh -= dt; if (this.talk > 0) this.talk -= dt;
    this.g.position.set(this.x + sk, F, -0.3);
    const fl = this.flash * 0.1; this.g.scale.set(S * (1 + swell * 0.07 + fl), S * (1 + swell * 0.09 + talk - fl), S);
    const look = THREE.MathUtils.clamp((dad.x - this.x) * 0.02, -0.14, 0.04), pop = this.mode === 'held' ? 0.75 : 1;
    c.pupils.forEach((p, i) => { const hx = i ? 0.9 : -0.3, hy = i ? 1.72 : 1.42, r = i ? 0.42 : 0.32; p.position.x = hx - r * 0.2 + look * (r / 0.3); p.position.y = hy - r * 0.05; p.scale.set(pop, pop, 0.5); });
    c.lids.forEach((l) => { l.scale.y += (Math.max(0.05, squint * 3) - l.scale.y) * Math.min(1, dt * 10); });
    c.brows.forEach((b, i) => { const want = (i ? -1 : 1) * anger; b.rotation.z += (want - b.rotation.z) * Math.min(1, dt * 10); });
    c.teeth.position.y = talk * 2; c.flag.rotation.z = -0.22 + Math.sin(this.t * 3) * 0.05 + sk * 2;
    c.stink.forEach((s, i) => { s.visible = this.cloud > 0.3; s.rotation.y = Math.sin(this.t * 2 + i) * 0.5; s.scale.y = 0.85 + Math.sin(this.t * 3 + i * 2) * 0.15; });
    c.flies.forEach((f, i) => { const a = this.t * (2.2 + i * 0.6) + i * 2.1; f.position.set([-0.9, 1.2, 2.9][i] + Math.cos(a) * 0.5, [2.6, 4.0, 2.9][i] + Math.sin(a * 1.7) * 0.3, 1.1 + Math.sin(a) * 0.3); f.visible = this.phase !== 'win'; });
    this.shadow.position.x = this.x; this.shadow.scale.set(2.9 * S, 1.0 * S, 1);

    // ---- the cloud: out it fills the cushion from its edge to the wall, in it is all at his mouth
    this.cloud += (this.cloudWant - this.cloud) * Math.min(1, dt * (this.cloudWant > this.cloud ? 7 : 4.5));
    const ed = this.edge, span = Math.max(1, W + 0.6 - ed), cl = this.cloud;
    for (const p of this.puffs) {
      const hx = ed + p.hx * span + Math.sin(this.t * 0.9 + p.ph) * 0.3, hy = F + 0.3 + p.hy * 3.4 + Math.sin(this.t * 1.3 + p.ph * 2) * 0.2;
      p.m.visible = cl > 0.03; p.m.position.set(mx + (hx - mx) * cl, my + (hy - my) * cl, hx > this.tipX - 0.3 && cl > 0.5 ? -1.7 : 1.0 + p.hy * 0.2);   // the puffs over him sit behind him, so he stays bright and readable p.m.scale.setScalar(p.r * (0.25 + 0.75 * cl) * (1 + Math.sin(this.t * 2 + p.ph) * 0.08));
    }

    if (this.sayT > 0) {
      this.sayT -= dt; if (this.sayT <= 0) this.sayEl.classList.remove('on');
      const q = e.toScreen(THREE.MathUtils.clamp(this.x - 0.5, -W + 1, W - 1), F + Math.max(2.2, 3.3 * S + 1.5), 0), vw = document.body.clientWidth || window.innerWidth, hw = Math.min(150, vw * 0.39) + 8;
      this.sayEl.style.left = THREE.MathUtils.clamp(q.x, hw, vw - hw) + 'px'; this.sayEl.style.top = Math.max(96, q.y) + 'px';
    }
  }

  get debug() { return { mode: this.mode, mt: +this.mt.toFixed(2), atk: this.atk, flies: this.flies.length, str: this.str.on, cloud: +this.cloud.toFixed(2), S: +this.S.toFixed(2), tip: +this.tipX.toFixed(2), edge: +this.edge.toFixed(2), p2: this.p2, pull: +this.pullV.toFixed(1) }; }

  dispose() {
    const e = this.env; this.clear(); for (const b of this.bits) e.scene.remove(b.m); this.bits = []; for (const p of this.puffs) e.scene.remove(p.m);
    e.scene.remove(this.g); e.scene.remove(this.shadow); e.scene.remove(this.strM); if (this.mouse) e.scene.remove(this.mouse); e.audio.stopBoss();
    this.bar.remove(); this.dbar.remove(); this.sayEl.remove(); for (const el of this.els) el.remove();
  }
}
