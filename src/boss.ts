// THE BOSS FIGHT (Luke 2026-12-05: "every 1000 meters you reach a new Hassle. you'll know you are there because its one
// big platform stretching the full distance of the screen. typical hassle laughing at you that type of video game silly
// boss dialogue. you lose your bounce and youre just running along the screen ... tap is now jump and whatever weapon you
// have you can use. health bars for both player and hassle boss. music qued. the first boss will be maybe 10 hits ...
// you pick the boss' special moves ... if you die start over, if you win a celebration and keep going").
//
// Boss No. 1 is THE HONEY-DO LIST: the list on the fridge, grown huge, with a pen. Ten chores, so ten hits, and every hit
// ticks one off. It fits the story (Dad is in the couch hiding from exactly this) and it stays warm: the list is from Mom.
//
// This file is the boss itself: how it looks, what it does, what it says, the health bars and the cards. main.ts owns
// Dad (running, jumping, his kick or football) and tells the boss where he is; the boss tells main.ts when Dad is hit and
// when the fight is over. Its moves:
//   REMINDERS   sticky notes thrown in arcs; a red arrow marks where each one lands. Run out from under, or kick one away.
//   UNDERLINED  it comes down at one side and rules a red line along the whole floor. Jump it. (Page two: twice.)
//   FILED       it hangs over Dad, then drops flat out. Get out from under. It is then stuck and dizzy: the big opening.
//   GLOATING    it comes down to laugh in his face. Also an opening.
// At five chores left it turns to PAGE TWO: everything quicker, more notes, two lines.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Audio } from './audio';

// Luke 2026-12-04: "i like the shiny plastic look for stuff" (and the flat paper list hassle "didn't look right"). So the boss
// is a chunky toy: the list is clipped to a fat glossy clipboard, with a chrome clip, a glossy pen and glossy gloves.
export const gloss = (color: number, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.2, envMapIntensity: 0.6, ...o });

export const CHORES = ['Gutters', 'Garbage', 'Lawn', 'Leaky tap', 'Garage', 'Squeaky door', 'Light bulb', 'Dishes', 'Call your mom', 'Get off the couch'];
export const BOSS_NAME = 'THE HONEY-DO LIST';
export const DAD_HP = 5;

export interface BossEnv {
  scene: THREE.Object3D; audio: Audio; pops: HTMLElement;
  emit(x: number, y: number, z: number, n: number, opt: { color: number | number[]; speed?: number; up?: number; size?: number; life?: number; grow?: number; g?: number; spread?: number; vx?: number }): void;
  toScreen(x: number, y: number, z?: number): { x: number; y: number };
  shake(k: number): void; vibrate(ms: number): void; hitStop(s: number): void;
  floorY: number; halfW(): number;
  /** a line in Dad's bubble (who: 3 = Mom calling down, 0 and 1 = the girls) */
  say(text: string, secs?: number, who?: number): void;
  mug: string; name: string; short: boolean;
  dadHurt(dir: number): void; reward(n: number): void; end(won: boolean): void;
  /** does Dad have his kick yet? (Luke 2026-12-05: "the first boss earns you the kick") Without it the only way to hurt the list is to jump on it */
  kick: boolean;
}
export interface DadAt { x: number; y: number; safe: boolean }

// ---------------------------------------------------------------- the words
const TAUNTS = ['ITEM ONE: THE GUTTERS. ITEM TWO: ALSO THE GUTTERS.', "YOU SAID 'THIS WEEKEND'. WHICH WEEKEND?", "'IT WILL ONLY TAKE FIVE MINUTES.' HA!", 'THE FRIDGE MAGNET COULD NOT HOLD ME!', 'I GROW BY ONE CHORE EVERY TIME YOU SIT DOWN.', 'FOOL! NOBODY FINISHES THE LIST!', 'YOU CANNOT HIDE IN A COUCH FOREVER!'];
const NOTE_SAY = ['REMINDER!', "DON'T FORGET!", 'P.S.!', 'ALSO!'];
const PEN_SAY = ['UNDERLINED!', 'IN RED PEN!', 'THIS ONE IS URGENT!'];
const SLAM_SAY = ['FILED UNDER: TODAY!', 'TOP OF THE LIST!', 'DUE NOW!'];
const OW_SAY = ['NOT THE {c}!', 'THAT ONE DID NOT COUNT!', 'HEY! I WAS SAVING THAT!', 'YOU DID IT WRONG!', 'OW! MY MARGINS!'];
const DAD_DONE = ['Done.', "That one's done.", 'Technically done.', 'Good enough.', 'Done. Ish.', "I'd call that done."];
const DAD_OW = ['Paper cut.', 'Ow. My weekend.', 'Right in the Saturday.', 'That was the pen.'];

export function bossCss() {
  if (document.getElementById('bossCss')) return;
  const st = document.createElement('style'); st.id = 'bossCss';
  st.textContent = `
  #bossBar, #dadBar { position:fixed; z-index:9; pointer-events:none; opacity:0; transition:opacity .3s, transform .3s; font-family:var(--slab,'Alfa Slab One','Rockwell',serif); }
  #bossBar { left:50%; top:calc(var(--safe-top, 0px) + 8px); transform:translate(-50%,-30px); width:min(92vw, 420px); background:#fbf8f0; border:2.5px solid #231a1a; border-radius:8px; padding:5px 9px 7px; box-shadow:0 4px 0 rgba(0,0,0,.35); }
  #bossBar.on { opacity:1; transform:translate(-50%,0); }
  #bossBar .bn { display:flex; justify-content:space-between; align-items:baseline; color:#231a1a; font-size:15px; line-height:1.2; letter-spacing:.02em; }
  #bossBar .bn i { font:400 11px var(--type,'Special Elite',monospace); color:#c8352f; letter-spacing:.08em; }
  #bossBar .bx { display:flex; gap:4px; margin-top:4px; }
  #bossBar .bx span { flex:1; height:16px; border-radius:3px; background:#c8352f; border:2px solid #231a1a; position:relative; transition:background .25s; }
  #bossBar .bx span.d { background:#e9e2d0; }
  #bossBar .bx span.d::after { content:''; position:absolute; left:22%; top:-5px; width:38%; height:15px; border:solid #1f6f66; border-width:0 3.5px 3.5px 0; transform:rotate(40deg); }
  #bossBar .bx span.hit { animation:bossTick .35s; } @keyframes bossTick { 30% { transform:scale(1.5); background:#fff; } }
  #bossBar.p2 .bn b::after { content:'  PAGE 2'; color:#c8352f; font-size:11px; }
  #dadBar { left:10px; bottom:calc(var(--safe-bot, 0px) + 76px); transform:translateY(20px); display:flex; align-items:center; gap:6px; background:#fbf8f0; border:2.5px solid #231a1a; border-radius:22px; padding:3px 10px 3px 3px; box-shadow:0 3px 0 rgba(0,0,0,.35); }
  #dadBar.on { opacity:1; transform:none; }
  #dadBar img { width:32px; height:32px; border-radius:50%; background:#e9dcc2; object-fit:cover; }
  #dadBar b { font-size:12px; color:#231a1a; margin-right:2px; }
  #dadBar .hp { display:flex; gap:3px; }
  #dadBar .hp span { width:18px; height:14px; border-radius:3px; background:#2e9a54; border:2px solid #231a1a; transition:background .2s; }
  #dadBar .hp span.d { background:#e9e2d0; } #dadBar.ow { animation:dadOw .4s; } @keyframes dadOw { 20% { transform:translateX(-6px) rotate(-3deg); } 50% { transform:translateX(6px) rotate(3deg); } }
  .bsay { position:fixed; z-index:8; transform:translate(-50%,-50%) scale(.6); opacity:0; background:#231a1a; color:#fbf8f0; font:400 15px/1.2 var(--slab,'Alfa Slab One',serif); letter-spacing:.03em; padding:9px 13px; border-radius:12px; border:2.5px solid #c8352f; box-shadow:0 4px 0 rgba(0,0,0,.4); width:max-content; max-width:min(78vw, 300px); text-align:center; pointer-events:none; transition:opacity .12s, transform .16s cubic-bezier(.3,1.7,.5,1); }
  .bsay.on { opacity:1; transform:translate(-50%,-50%) scale(1) rotate(-1.5deg); }
  .bpop { position:fixed; z-index:8; transform:translate(-50%,-50%); font:400 22px/1 var(--mark,'Permanent Marker',cursive); color:#1f6f66; background:#fbf8f0; border:2px solid #231a1a; border-radius:6px; padding:5px 10px 4px; white-space:nowrap; pointer-events:none; animation:bossPop 1.25s forwards; rotate:-4deg; text-decoration:line-through; text-decoration-thickness:2px; }
  .bpop::before { content:'\\2713  '; text-decoration:none; display:inline-block; color:#c8352f; }
  @keyframes bossPop { 0% { opacity:0; scale:.4; } 14% { opacity:1; scale:1.2; } 24% { scale:1; } 75% { opacity:1; } 100% { opacity:0; translate:0 -46px; } }
  .bcard { position:fixed; z-index:10; left:50%; top:36%; transform:translate(-50%,-50%); text-align:center; pointer-events:none; animation:bossCard 2.3s forwards; width:max-content; max-width:94vw; }
  .bcard i { display:block; font:400 15px var(--type,'Special Elite',monospace); letter-spacing:.3em; color:#fbf8f0; background:#c8352f; padding:5px 12px 3px; width:max-content; margin:0 auto -4px; rotate:-3deg; position:relative; z-index:1; }
  .bcard b { display:block; font:400 clamp(30px, 10vw, 52px)/1 var(--slab,'Alfa Slab One',serif); color:#fbf8f0; background:#231a1a; white-space:nowrap; padding:12px 18px 10px; border:3px solid #fbf8f0; box-shadow:0 6px 0 rgba(0,0,0,.45); rotate:2deg; }
  .bcard.win b { background:#1f6f66; } .bcard.win i { background:#f2c14e; color:#231a1a; }
  .bcard.win { animation-duration:3.2s; }
  @keyframes bossCard { 0% { opacity:0; scale:3; } 9% { opacity:1; scale:.92; } 14% { scale:1.04; } 18% { scale:1; } 86% { opacity:1; scale:1; } 100% { opacity:0; scale:.8; } }
  body.bossing #hud > :not(#pauseBtn), body.bossing #cpChip { visibility:hidden !important; }
  #bossGo { all:unset; position:fixed; inset:0; z-index:40; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; background:rgba(20,14,14,.82); color:#fbf8f0; font-family:var(--slab,'Alfa Slab One',serif); text-align:center; cursor:pointer; }
  #bossGo b { font-size:clamp(30px, 9vw, 48px); line-height:1.05; } #bossGo i { font:400 15px var(--type,'Special Elite',monospace); letter-spacing:.2em; color:#f2c14e; }
  #bossGo u { text-decoration:none; background:#c8352f; border:3px solid #fbf8f0; border-radius:10px; padding:12px 26px 9px; font-size:22px; animation:bossGoP 1s infinite; } @keyframes bossGoP { 50% { scale:1.07; } }
  `;
  document.head.appendChild(st);
}

// ---------------------------------------------------------------- the arena floor: one long couch cushion, wall to wall
export function makeArena(y: number, halfW: number) {
  const g = new THREE.Group(), W = halfW * 2 + 8;
  const rust = new THREE.MeshStandardMaterial({ color: 0xb4532a, roughness: 0.85 }), dark = new THREE.MeshStandardMaterial({ color: 0x8a3c1e, roughness: 0.9 }), wood = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.7 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.7, 3.2), rust); top.position.set(0, -0.35, -0.2); g.add(top);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, W, 8), new THREE.MeshStandardMaterial({ color: 0xe9c27a, roughness: 0.7 })); pipe.rotation.z = Math.PI / 2; pipe.position.set(0, -0.03, 1.4); g.add(pipe);
  const band = new THREE.Mesh(new THREE.BoxGeometry(W, 0.16, 3.3), dark); band.position.set(0, -0.76, -0.2); g.add(band);
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.34, 3.0), wood); base.position.set(0, -1.0, -0.25); g.add(base);
  const btn = new THREE.SphereGeometry(0.09, 10, 8);
  for (let x = -W / 2 + 0.6; x < W / 2; x += 1.3) { const b = new THREE.Mesh(btn, dark); b.scale.z = 0.5; b.position.set(x, -0.36, 1.4); g.add(b); }
  g.position.y = y;
  return g;
}

// ---------------------------------------------------------------- the list itself
const PW = 1.8, PH = 2.7, S = 1.28, HH = (PH + 0.3) * S / 2, HW = (PW + 0.3) * S / 2;   // built PW x PH, drawn S times bigger; HH and HW are its real half height and half width
function drawList(c: HTMLCanvasElement, done: number, page2: boolean) {
  const g = c.getContext('2d')!, W = c.width, H = c.height;
  g.fillStyle = page2 ? '#fff1dc' : '#fffbe6'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#231a1a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = "64px 'Permanent Marker', 'Comic Sans MS', cursive"; g.fillText(page2 ? 'PAGE TWO' : 'HONEY-DO', W / 2, 318);
  g.strokeStyle = '#231a1a'; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 356); g.lineTo(W - 70, 360); g.stroke();
  const y0 = 378, lh = (H - y0 - 14) / CHORES.length;
  g.strokeStyle = '#9cc4e4'; g.lineWidth = 3;
  for (let i = 0; i <= CHORES.length; i++) { g.beginPath(); g.moveTo(0, y0 + i * lh); g.lineTo(W, y0 + i * lh); g.stroke(); }
  g.strokeStyle = '#e88'; g.beginPath(); g.moveTo(84, y0 - 30); g.lineTo(84, H); g.stroke();
  g.textAlign = 'left'; g.font = "31px 'Permanent Marker', 'Comic Sans MS', cursive";
  for (let i = 0; i < CHORES.length; i++) {
    const y = y0 + (i + 0.5) * lh, ok = i < done;
    g.strokeStyle = '#231a1a'; g.lineWidth = 4; g.strokeRect(30, y - 15, 30, 30);
    g.fillStyle = ok ? '#a39a88' : '#231a1a'; g.fillText(CHORES[i], 100, y + 2);
    if (ok) {
      g.strokeStyle = '#c8352f'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(32, y - 2); g.lineTo(44, y + 12); g.lineTo(70, y - 22); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(96, y + 3); g.lineTo(104 + g.measureText(CHORES[i]).width, y - 1); g.stroke();
    }
  }
  g.fillStyle = '#c8352f'; g.font = "26px 'Permanent Marker', cursive"; g.textAlign = 'right'; g.fillText('love, Mom x', W - 18, H - 30);
}

interface Note { m: THREE.Group; mark: THREE.Object3D; x: number; y: number; vx: number; vy: number; t: number; wait: number; tx: number; down: number }
interface Wave { m: THREE.Group; line: THREE.Mesh; x: number; x0: number; dir: number; sp: number; dead: number }
type Mode = 'enter' | 'hover' | 'notes' | 'pen' | 'slam' | 'swoop' | 'page2';
type Step = { who: 'boss' | 'dad' | 'mom' | 'card' | 'wait'; text?: string; dur: number; fn?: () => void };

export class BossFight {
  g = new THREE.Group();
  phase: 'intro' | 'fight' | 'win' | 'lose' | 'done' = 'intro';
  hp = CHORES.length; hpMax = CHORES.length; dadHp = DAD_HP;
  x = 0; y = 0; t = 0; pullV = 0;
  private flat = 0;   // 0 upright, 1 lying face down on the cushion (a slam, while he has no kick: something to jump on)
  private mode: Mode = 'enter'; private mt = 0; private seq = 0; private page2 = false; private page2Due = false;
  private inv = 0; private flash = 0; private opening = 0; private stuck = 0; private fell = false; private recoil = 0;
  private notes: Note[] = []; private waves: Wave[] = []; private wavesLeft = 0; private waveT = 0; private penSide = 1;
  private steps: Step[] = []; private si = -1; private st = 0;
  private canvas = document.createElement('canvas'); private tex: THREE.CanvasTexture; private paper: THREE.Mesh; private rest: Float32Array;
  private eyes: THREE.Mesh[] = []; private pupils: THREE.Mesh[] = []; private brows: THREE.Mesh[] = []; private mouth: THREE.Mesh; private mouthOpen = 0.25; private laugh = 0;
  private armL = new THREE.Group(); private armR = new THREE.Group(); private pen = new THREE.Group(); private shadow: THREE.Mesh; private stars = new THREE.Group();
  private bar: HTMLElement; private dbar: HTMLElement; private sayEl: HTMLElement; private sayT = 0; private tauntN = 0; private said: Record<string, number> = {};
  private hoverY: number; private els: HTMLElement[] = [];
  private noteGeo = new THREE.BoxGeometry(0.46, 0.46, 0.06); private noteMat = gloss(0xffe14a, { emissive: 0x7a6200 }); private noteTop = new THREE.MeshBasicMaterial({ color: 0xe8b800, side: THREE.DoubleSide });
  private red = new THREE.MeshBasicMaterial({ color: 0xe0352f, transparent: true, opacity: 0.9 });

  constructor(private env: BossEnv) {
    bossCss();
    const e = env; this.hoverY = e.floorY + 6.6;
    this.canvas.width = 512; this.canvas.height = 768; drawList(this.canvas, 0, false);
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    (document as any).fonts?.load?.("31px 'Permanent Marker'").then(() => { drawList(this.canvas, this.hpMax - this.hp, this.page2); this.tex.needsUpdate = true; }).catch(() => { /* the fallback font is fine */ });
    const pg = new THREE.PlaneGeometry(PW, PH, 6, 14);
    this.paper = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: this.tex, emissiveIntensity: 0.45 }));
    this.rest = (pg.attributes.position.array as Float32Array).slice();
    this.g.add(this.paper);
    const ink = gloss(0x231a1a), white = gloss(0xffffff, { emissive: 0x444444 }), chrome = gloss(0xdfe6ee, { metalness: 0.75, roughness: 0.16 });
    const board = new THREE.Mesh(new RoundedBoxGeometry(PW + 0.34, PH + 0.3, 0.2, 4, 0.1), gloss(0x16a394, { emissive: 0x06302c })); board.position.set(0, 0.03, -0.13); this.g.add(board);
    const clip = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.26, 0.26, 4, 0.08), chrome); clip.position.set(0, PH / 2 + 0.06, 0.02); this.g.add(clip);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 18), chrome); ring.position.set(0, PH / 2 + 0.26, -0.05); this.g.add(ring);
    for (const s of [-1, 1]) { const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), chrome); rivet.position.set(s * 0.32, PH / 2 + 0.06, 0.15); this.g.add(rivet); }
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), white); eye.scale.z = 0.45; eye.position.set(s * 0.38, 0.95, 0.07); this.g.add(eye); this.eyes.push(eye);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), ink); pu.scale.z = 0.4; pu.position.set(s * 0.38, 0.95, 0.17); this.g.add(pu); this.pupils.push(pu);
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.06), ink); br.position.set(s * 0.38, 1.21, 0.14); br.rotation.z = -s * 0.42; this.g.add(br); this.brows.push(br);
    }
    this.mouth = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0x7a1414, side: THREE.DoubleSide })); this.mouth.position.set(0, 0.66, 0.04); this.g.add(this.mouth);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff })); teeth.position.set(0, -0.035, 0.01); this.mouth.add(teeth);
    // arms: thin, black, with white cartoon gloves; the right one has the pen
    for (const [arm, s] of [[this.armL, -1], [this.armR, 1]] as const) {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 8), ink); a.position.y = -0.375; arm.add(a);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), white); hand.position.y = -0.8; arm.add(hand);
      arm.position.set(s * (PW / 2 + 0.16), 0.35, -0.05); arm.rotation.z = s * 0.6; this.g.add(arm);
    }
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.15, 12), gloss(0xe0352f, { emissive: 0x401010 })); this.pen.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 10), ink); tip.position.y = -0.68; tip.rotation.z = Math.PI; this.pen.add(tip);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.2, 10), ink); cap.position.y = 0.55; this.pen.add(cap);
    this.pen.position.y = -0.95; this.armR.add(this.pen);
    // dizzy stars round its head while it is stuck
    const sg = new THREE.OctahedronGeometry(0.11), sm = new THREE.MeshBasicMaterial({ color: 0xffe14a });
    for (let i = 0; i < 4; i++) this.stars.add(new THREE.Mesh(sg, sm));
    this.stars.position.y = PH / 2 + 0.35; this.stars.visible = false; this.g.add(this.stars);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.set(0, e.floorY + 0.02, 0.5); this.shadow.scale.set(1, 0.6, 1); e.scene.add(this.shadow);
    this.x = 0; this.y = e.floorY + 16; this.g.position.set(this.x, this.y, -0.2); e.scene.add(this.g);

    // the health bars
    this.bar = document.createElement('div'); this.bar.id = 'bossBar';
    this.bar.innerHTML = `<div class="bn"><b>${BOSS_NAME}</b><i>HASSLE No. 1</i></div><div class="bx">${CHORES.map(() => '<span></span>').join('')}</div>`;
    this.dbar = document.createElement('div'); this.dbar.id = 'dadBar';
    this.dbar.innerHTML = `${e.mug ? `<img alt="" src="${e.mug}">` : ''}<b>${e.name}</b><div class="hp">${'<span></span>'.repeat(DAD_HP)}</div>`;
    this.sayEl = document.createElement('div'); this.sayEl.className = 'bsay';
    document.body.append(this.bar, this.dbar); e.pops.appendChild(this.sayEl);

    // how it starts. The first time: the whole entrance. After that: straight to it.
    const laughIn = () => { this.laugh = 1.5; e.audio.sfx('bossLaugh'); };
    this.steps = e.short
      ? [{ who: 'wait', dur: 0.5, fn: () => e.audio.sfx('bossAppear') }, { who: 'boss', text: 'BACK FOR MORE? MWAH HA HA!', dur: 1.7, fn: () => { laughIn(); e.audio.startBoss(); } }, { who: 'dad', text: "It's on my list.", dur: 1.3 }]
      : [{ who: 'dad', text: 'Huh. No bounce.', dur: 1.6, fn: () => e.audio.sfx('bossAppear') },
        { who: 'boss', text: 'MWAH HA HA HA!', dur: 1.7, fn: laughIn },
        { who: 'card', dur: 2.1, fn: () => { this.card('HASSLE No. 1', 'THE HONEY-DO<br>LIST'); e.audio.startBoss(); e.shake(0.5); e.vibrate(60); } },
        { who: 'boss', text: 'SO. WE MEET AT LAST.', dur: 2.0 },
        { who: 'boss', text: 'I HAVE BEEN ON THE FRIDGE SINCE MARCH!', dur: 2.5 },
        { who: 'dad', text: 'I was getting to it.', dur: 1.9 },
        { who: 'boss', text: 'TEN CHORES. ONE DAD. BEGIN!', dur: 1.7, fn: laughIn }];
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
  private bossSay(text: string, secs = 2) { this.sayEl.textContent = text; this.sayEl.classList.add('on'); this.sayT = secs; this.mouthTalk = secs * 0.8; }
  private mouthTalk = 0;
  private pick(key: string, list: string[]) { const n = this.said[key] ?? 0; this.said[key] = n + 1; return list[n % list.length]; }
  private card(small: string, big: string, cls = '') { const c = document.createElement('div'); c.className = 'bcard ' + cls; c.innerHTML = `<i>${small}</i><b>${big}</b>`; document.body.appendChild(c); this.els.push(c); setTimeout(() => c.remove(), cls ? 3300 : 2400); }
  /** a tap while somebody is talking moves it on. true = the tap was used up */
  tap(): boolean {
    if (this.phase === 'intro') { if (this.st > 0.25) { if (this.si >= this.steps.length - 1) this.begin(); else this.next(); } return true; }
    if (this.phase === 'win') { if (this.si >= 1 && this.st > 0.3) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); } return true; }
    return this.phase !== 'fight';
  }
  private begin() { this.phase = 'fight'; this.sayEl.classList.remove('on'); this.sayT = 0; this.bar.classList.add('on'); this.dbar.classList.add('on'); this.setMode('hover'); this.mt = 0.4; this.env.audio.startBoss(); }
  private finish(won: boolean) { if (this.phase === 'done') return; this.phase = 'done'; this.env.end(won); }

  // ---------------------------------------------------------------- being hit
  get canHit() { return this.phase === 'fight' && this.mode !== 'page2' && this.mode !== 'enter' && this.inv <= 0; }
  private box() { return [this.x - HW - 0.05, this.y - HH - 0.1, this.x + HW + 0.05, this.y + HH + 0.1]; }
  /** Dad's foot or football at (cx, cy), reach r, going dir. 'boss' = a chore ticked off, 'note' = a sticky note knocked away */
  strike(cx: number, cy: number, r: number, dir: number): '' | 'boss' | 'note' {
    if (this.phase !== 'fight') return '';
    for (const n of this.notes) if (n.wait <= 0 && n.down <= 0 && Math.hypot(n.x - cx, n.y - cy) < r + 0.3) { this.noteGone(n, true); return 'note'; }
    if (!this.canHit) return '';
    const b = this.box(), d = Math.hypot(Math.max(b[0] - cx, 0, cx - b[2]), Math.max(b[1] - cy, 0, cy - b[3]));
    if (d > r) return '';
    this.damage(dir); return 'boss';
  }
  /** Dad coming down on its head */
  stomp(x: number, prevY: number, y: number): boolean {
    if (!this.canHit) return false;
    const top = this.flat > 0.6 ? this.env.floorY + 0.5 : this.y + HH + 0.1;
    if (Math.abs(x - this.x) > HW + 0.15 || prevY < top - 0.15 || y > top) return false;
    this.damage(Math.sign(this.x - x) || 1); return true;
  }
  private damage(dir: number) {
    const e = this.env, i = this.hpMax - this.hp;
    this.hp--; this.inv = 0.55; this.flash = 1; this.recoil = dir * 3.5; this.opening++;
    drawList(this.canvas, this.hpMax - this.hp, this.page2); this.tex.needsUpdate = true;
    const box = this.bar.querySelectorAll('.bx span')[i] as HTMLElement | undefined; if (box) box.className = 'd hit';
    const q = e.toScreen(this.x, this.y + 0.3, 0.5), p = document.createElement('div'); p.className = 'bpop'; p.textContent = CHORES[i]; p.style.left = q.x + 'px'; p.style.top = q.y + 'px'; e.pops.appendChild(p); this.els.push(p); setTimeout(() => p.remove(), 1300);
    e.audio.sfx('bossTick'); e.audio.sfx('bossOw', 0.7); e.shake(0.35); e.vibrate(40); e.hitStop(0.07);
    e.emit(this.x, this.y, 0.4, 16, { color: [0xfffbe6, 0xffe14a, 0xe0352f], speed: 5, size: 0.12, life: 0.5 });
    if (this.hp <= 0) { this.win(); return; }
    if (this.hp % 3 === 0) this.bossSay(this.pick('ow', OW_SAY).replace('{c}', CHORES[i].toUpperCase()), 1.5);
    else if (this.hp % 3 === 1) e.say(this.pick('done', DAD_DONE), 1.6);
    if (!this.page2 && this.hp <= this.hpMax / 2) this.page2Due = true;
    // three ticks is all one opening is good for: it pulls itself together and gets out of reach
    if (this.opening >= 3 && (this.mode === 'slam' || this.mode === 'pen' || this.mode === 'swoop')) { this.stuck = 0; this.setMode('hover'); }
  }
  private win() {
    const e = this.env; this.phase = 'win'; this.mode = 'hover'; this.clearShots(); e.audio.stopBoss(); e.hitStop(0.25);
    this.stars.visible = false;
    this.steps = [
      { who: 'boss', text: 'IMPOSSIBLE! NOBODY... FINISHES... THE LIST!', dur: 1.7, fn: () => e.audio.sfx('bossOw') },
      { who: 'card', dur: 1.9, fn: () => this.burst() },
      ...(e.kick ? [] : [{ who: 'card', dur: 2.6, fn: () => { this.card('NEW MOVE: TAP TO KICK', 'THE KICK!', 'win'); e.audio.sfx('kick'); e.audio.sfx('bossAppear', 0.6); } }] as Step[]),
      { who: 'dad', text: e.kick ? 'All done. Somebody tell your mother.' : 'Still got it. Hi-ya!', dur: 2.1 },
      { who: 'mom', text: "Proud of you, hon! There's a page three.", dur: 2.3 },
      { who: 'dad', text: 'There it is.', dur: 1.2 }];
    this.si = -1; this.next();
  }
  /** the list is done: it goes up in a cloud of paper */
  private burst() {
    const e = this.env; this.g.visible = false; this.shadow.visible = false; this.sayEl.classList.remove('on');
    e.audio.sfx('bossWin'); e.shake(0.7); e.vibrate(120);
    for (let i = 0; i < 5; i++) e.emit(this.x + (Math.random() - 0.5) * 1.4, this.y + (Math.random() - 0.5) * 2.2, 0.4, 26, { color: [0xfffbe6, 0xfff3c0, 0xffe14a, 0xe0352f, 0x9cc4e4], speed: 6.5, up: 2.5, size: 0.16, life: 1.5, g: 5, spread: 0.6 });
    this.card('ALL TEN CHORES', 'LIST DONE!', 'win'); e.reward(5); this.bar.classList.remove('on');
    this.burstAt = this.t;
  }
  burstAt = -1;
  /** true once the list has gone up in paper: main.ts has Dad cheer */
  get beaten() { return this.burstAt >= 0; }
  /** Dad has been hit (main.ts decides if it counts: he is safe for a moment after each one) */
  dadWasHit() {
    const e = this.env; this.dadHp--;
    const pips = this.dbar.querySelectorAll('.hp span'); (pips[this.dadHp] as HTMLElement | undefined)?.classList.add('d');
    this.dbar.classList.remove('ow'); void this.dbar.offsetWidth; this.dbar.classList.add('ow');
    e.audio.sfx('dadOuch'); e.shake(0.45); e.vibrate(80); e.hitStop(0.08);
    if (this.dadHp <= 0) {
      this.phase = 'lose'; this.st = 0; this.clearShots(); e.audio.stopBoss(); e.audio.sfx('bossLose'); this.laugh = 1.6; setTimeout(() => e.audio.sfx('bossLaugh'), 500);
      this.bossSay('MWAH HA HA! SEE YOU SATURDAY!', 2.2); this.setMode('hover');
    } else if (this.dadHp === 2 || this.dadHp === 4) e.say(this.pick('dow', DAD_OW), 1.6);
  }

  // ---------------------------------------------------------------- its moves
  private setMode(m: Mode) { this.mode = m; this.mt = 0; this.fell = false; if (m !== 'hover') this.opening = 0; this.stars.visible = false; }
  private nextMove() {
    if (this.page2Due) { this.page2Due = false; this.page2 = true; this.setMode('page2'); this.clearShots(); this.env.audio.sfx('bossPage'); this.bossSay('ENOUGH! BEHOLD... PAGE TWO!', 2.0); this.laugh = 1.2; this.bar.classList.add('p2'); setTimeout(() => { drawList(this.canvas, this.hpMax - this.hp, true); this.tex.needsUpdate = true; this.env.shake(0.4); }, 700); setTimeout(() => { if (this.phase === 'fight') this.env.say("There's a page two.", 1.8); }, 1500); return; }
    const order: Mode[] = ['notes', 'slam', 'pen', 'swoop', 'slam'], m = order[this.seq++ % order.length];
    this.setMode(m);
    if (m === 'notes') this.bossSay(this.pick('n', NOTE_SAY), 1.1);
    else if (m === 'slam') this.bossSay(this.pick('s', SLAM_SAY), 1.2);
    else if (m === 'pen') { this.wavesLeft = this.page2 ? 2 : 1; this.waveT = 0; }
    else if (m === 'swoop') { this.bossSay(TAUNTS[this.tauntN++ % TAUNTS.length], 2.2); this.laugh = 1.4; this.env.audio.sfx('bossLaugh', 0.8); }
  }
  private throwNotes(dad: DadAt) {
    const e = this.env, W = e.halfW() - 0.4, n = this.page2 ? 5 : 3, xs: number[] = [THREE.MathUtils.clamp(dad.x, -W, W)];
    for (let k = 0; k < 40 && xs.length < n; k++) { const x = (Math.random() * 2 - 1) * W; if (xs.every((o) => Math.abs(o - x) > 1.0)) xs.push(x); }
    e.audio.sfx('bossThrow');
    xs.forEach((tx, i) => {
      const m = new THREE.Group(), sq = new THREE.Mesh(this.noteGeo, this.noteMat), strip = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.1), this.noteTop); strip.position.set(0, 0.18, 0.005); m.add(sq, strip); m.visible = false; e.scene.add(m);
      const mark = new THREE.Group(), cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 10), this.red); cone.rotation.z = Math.PI; cone.position.y = 0.5; const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 20), this.red); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; mark.add(cone, ring); mark.position.set(tx, e.floorY, 0.7); e.scene.add(mark);
      this.notes.push({ m, mark, x: this.x, y: this.y, vx: 0, vy: 0, t: 0, wait: i * (this.page2 ? 0.14 : 0.2), tx, down: 0 });
    });
  }
  private noteGone(n: Note, kicked = false) {
    const e = this.env; e.scene.remove(n.m); e.scene.remove(n.mark); this.notes.splice(this.notes.indexOf(n), 1);
    if (kicked) { e.audio.sfx('bossNote', 1, 1.4); e.emit(n.x, n.y, 0.4, 8, { color: [0xffe14a, 0xffffff], speed: 4, size: 0.1, life: 0.4 }); }
  }
  private clearShots() { for (const n of [...this.notes]) this.noteGone(n); for (const w of this.waves) { this.env.scene.remove(w.m); this.env.scene.remove(w.line); } this.waves = []; }
  private wave(from: number, dir: number) {
    const e = this.env, m = new THREE.Group();
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshBasicMaterial({ color: 0xe0352f })); blob.scale.set(1.1, 1.25, 0.8); blob.position.y = 0.3; m.add(blob);
    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb0a8 })); hi.position.set(-dir * 0.08, 0.5, 0.25); m.add(hi);
    m.position.set(from, e.floorY, 0.9); e.scene.add(m);
    const line = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.14), new THREE.MeshBasicMaterial({ color: 0xe0352f, transparent: true })); line.position.set(from, e.floorY + 0.035, 0.9); line.scale.x = 0.001; e.scene.add(line);
    this.waves.push({ m, line, x: from, x0: from, dir, sp: this.page2 ? 7.2 : 6, dead: 0 });
    e.audio.sfx('bossPen');
  }

  // ---------------------------------------------------------------- every frame
  update(dt: number, dad: DadAt) {
    const e = this.env, F = e.floorY, W = e.halfW(); this.t += dt; this.mt += dt; this.st += dt;
    if (this.inv > 0) this.inv -= dt; if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4);
    let wantFlat = 0;
    let tx = this.x, ty = this.hoverY, rate = 3, tiltZ = 0, armUpL = 0.6, armUpR = 0.6, anger = 0.42, eyeSpin = false;
    const P2 = this.page2;

    if (this.phase === 'intro') {
      // it comes down out of the dark during the first lines
      const s = this.steps[this.si], bossOn = e.short ? this.si >= 1 : this.si >= 1;
      tx = 0; ty = bossOn ? this.hoverY - 1.2 : F + 16; rate = 2.6;
      if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.begin(); else this.next(); }
    } else if (this.phase === 'win') {
      const s = this.steps[this.si]; tx = this.x + Math.sin(this.t * 60) * 0.06; ty = this.y; tiltZ = Math.sin(this.t * 40) * 0.12; anger = -0.3; eyeSpin = true;
      if (!this.beaten && Math.random() < dt * 20) e.emit(this.x + (Math.random() - 0.5) * 1.6, this.y + (Math.random() - 0.5) * 2.4, 0.4, 2, { color: [0xfffbe6, 0xffe14a], speed: 3, size: 0.1, life: 0.5 });
      if (this.beaten && this.t - this.burstAt < 2.2 && Math.random() < dt * 14) e.emit((Math.random() * 2 - 1) * W, F + 9 + Math.random() * 3, 0.5, 1, { color: [0xfffbe6, 0xffe14a, 0xe0352f, 0x9cc4e4, 0x2e9a54], speed: 1, up: -2, size: 0.15, life: 2.2, g: 2 });
      if (s && this.st >= s.dur) { if (this.si >= this.steps.length - 1) this.finish(true); else this.next(); }
    } else if (this.phase === 'lose') {
      tx = THREE.MathUtils.clamp(dad.x * 0.3, -1, 1); ty = this.hoverY - 1.5; armUpL = armUpR = 2.4 + Math.sin(this.t * 14) * 0.3;
      if (this.st > 2.0) this.finish(false);
    } else if (this.phase === 'fight') {
      const m = this.mode;
      if (m === 'hover') {
        tx = Math.sin(this.t * 0.8) * (W - 1.6) * 0.75; ty = this.hoverY + Math.sin(this.t * 2.2) * 0.18;
        if (this.mt > (P2 ? 1.0 : 1.5)) this.nextMove();
      } else if (m === 'page2') {
        tx = 0; ty = this.hoverY - 0.6; armUpL = armUpR = 2.5; tiltZ = Math.sin(this.t * 30) * 0.06 * Math.max(0, 1 - this.mt);
        if (this.mt > 2.1) this.setMode('hover');
      } else if (m === 'notes') {
        ty = this.hoverY - 0.3; armUpL = 2.6 - Math.max(0, this.mt - 0.5) * 3; armUpR = 2.2;
        if (!this.fell && this.mt > 0.5) { this.fell = true; this.throwNotes(dad); }
        if (this.mt > 1.5) this.setMode('hover');
      } else if (m === 'pen') {
        // down at one side, pen to the floor, and a red line all the way along it
        if (this.mt < 0.05) this.penSide = dad.x > 0 ? -1 : 1;
        tx = this.penSide * (W - HW - 0.1); ty = F + HH + 0.55; rate = 4.5; tiltZ = -this.penSide * 0.12;
        const go = P2 ? 1.0 : 1.25;
        armUpR = this.mt < go ? 2.3 + Math.sin(this.t * 18) * 0.15 : 0.15;
        if (this.mt > go - 0.55 && !this.fell) { this.fell = true; this.bossSay(this.pick('p', PEN_SAY), 1.1); }
        if (this.mt > go && this.wavesLeft > 0) { this.waveT -= dt; if (this.waveT <= 0) { this.wavesLeft--; this.waveT = 0.75; this.wave(this.x - this.penSide * (HW + 0.1), -this.penSide); } }
        if (this.mt > go + (P2 ? 1.9 : 1.6)) this.setMode('hover');
      } else if (m === 'slam') {
        const aim = P2 ? 0.8 : 1.05, hang = 0.32;
        if (this.stuck > 0) {
          // flat out and seeing stars: this is the opening
          this.stuck -= dt; tx = this.x; ty = e.kick ? F + HH : F + 0.34; rate = 9; wantFlat = e.kick ? 0 : 1; tiltZ = e.kick ? Math.sin(this.t * 7) * 0.07 : 0; anger = -0.35; eyeSpin = true; this.stars.visible = true; armUpL = armUpR = 0.25;
          if (this.stuck <= 0) this.setMode('hover');
        } else if (this.mt < aim) { tx = THREE.MathUtils.clamp(dad.x, -W + 1, W - 1); ty = this.hoverY - 0.6; rate = 3.2; armUpL = armUpR = 2.7; }
        else if (this.mt < aim + hang) { tx = this.x + Math.sin(this.t * 70) * 0.05; ty = this.y; armUpL = armUpR = 2.9; }
        else {
          this.y -= 30 * dt; tx = this.x; ty = this.y; rate = 0;
          if (this.y <= F + HH) {
            this.y = F + HH; this.stuck = e.kick ? (P2 ? 1.9 : 2.5) : (P2 ? 2.9 : 3.4); if (!e.kick && !this.said.jumpOn) { this.said.jumpOn = 1; setTimeout(() => { if (this.stuck > 0) e.say("It's down. Jump on it!", 2.2); }, 250); } e.audio.sfx('bossSlam'); e.shake(0.8); e.vibrate(70); setTimeout(() => { if (this.stuck > 0) e.audio.sfx('bossDizzy', 0.7); }, 350);
            e.emit(this.x, F + 0.1, 0.6, 22, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 4, up: 1.4, size: 0.16, life: 0.6, spread: 1.8, grow: 0.8 });
            if (!dad.safe && Math.abs(dad.x - this.x) < HW + 0.2 && dad.y < F + 2.6) e.dadHurt(Math.sign(dad.x - this.x) || 1);
          }
        }
      } else if (m === 'swoop') {
        // down to gloat. Close enough to kick.
        if (this.mt < 0.05) this.penSide = dad.x > 0 ? -1 : 1;
        tx = THREE.MathUtils.clamp(dad.x + this.penSide * 2.0, -W + HW, W - HW); ty = F + HH + 1.9 + Math.sin(this.t * 9) * 0.1; rate = 3.4; armUpL = armUpR = 1.2 + Math.sin(this.t * 12) * 0.5; anger = 0.2;
        if (this.mt > (P2 ? 2.0 : 2.5)) this.setMode('hover');
      }
    }

    // where it is
    if (rate > 0) { const k = Math.min(1, dt * rate); this.x += (tx - this.x) * k; this.y += (ty - this.y) * k; }
    if (Math.abs(this.recoil) > 0.05) { this.x += this.recoil * dt; this.recoil *= Math.exp(-dt * 8); }
    this.x = THREE.MathUtils.clamp(this.x, -W + HW * 0.6, W - HW * 0.6);
    this.g.position.set(this.x, this.y, -0.2);
    this.g.rotation.z += (tiltZ - this.g.rotation.z) * Math.min(1, dt * 10);
    this.flat += (wantFlat - this.flat) * Math.min(1, dt * 12); this.g.rotation.x = -this.flat * 1.42;
    const sq = 1 + this.flash * 0.12; this.g.scale.set(sq * S, (2 - sq) * S, S);
    // the paper ripples, more toward the bottom
    const pos = this.paper.geometry.attributes.position as THREE.BufferAttribute, a = pos.array as Float32Array, r = this.rest;
    for (let i = 0; i < a.length; i += 3) { const yy = r[i + 1], k = (PH / 2 - yy) / PH; const kk = Math.max(0, k - 0.45) * 1.8; a[i + 2] = (0.5 + 0.5 * Math.sin(this.t * 5 + yy * 3.2)) * 0.12 * kk * kk; }
    pos.needsUpdate = true;
    (this.paper.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.45 + this.flash * 1.6;
    // face: it watches him; laughing flaps the mouth; dizzy sends the pupils round
    const dx = THREE.MathUtils.clamp((dad.x - this.x) * 0.12, -0.09, 0.09), dy = THREE.MathUtils.clamp((dad.y + 1 - (this.y + 1.2)) * 0.05, -0.09, 0.07);
    this.pupils.forEach((p, i) => { const s = i ? 1 : -1; if (eyeSpin) p.position.set(s * 0.38 + Math.cos(this.t * 11 + i * 2) * 0.09, 0.95 + Math.sin(this.t * 11 + i * 2) * 0.09, 0.17); else p.position.set(s * 0.38 + dx, 0.95 + dy, 0.17); });
    this.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z += (-s * anger - b.rotation.z) * Math.min(1, dt * 10); b.position.y = 1.21 + (anger < 0 ? 0.07 : 0); });
    if (this.laugh > 0) this.laugh -= dt; if (this.mouthTalk > 0) this.mouthTalk -= dt;
    const want = this.laugh > 0 ? 0.55 + Math.abs(Math.sin(this.t * 17)) * 0.75 : this.mouthTalk > 0 ? 0.3 + Math.abs(Math.sin(this.t * 13)) * 0.5 : eyeSpin ? 0.9 : 0.28;
    this.mouthOpen += (want - this.mouthOpen) * Math.min(1, dt * 22); this.mouth.scale.set(eyeSpin ? 0.6 : 1, this.mouthOpen, 1);
    if (this.laugh > 0) this.g.position.y += Math.abs(Math.sin(this.t * 17)) * 0.08;
    this.armL.rotation.z += (-armUpL - this.armL.rotation.z) * Math.min(1, dt * 12); this.armR.rotation.z += (armUpR - this.armR.rotation.z) * Math.min(1, dt * 12);
    if (this.stars.visible) this.stars.children.forEach((s, i) => { const an = this.t * 4 + i * Math.PI / 2; s.position.set(Math.cos(an) * 0.8, Math.sin(an * 2) * 0.06, Math.sin(an) * 0.35); s.rotation.y = this.t * 6; });
    // its shadow on the cushion: small when it is high, big and dark as it comes down
    const hgt = Math.max(0, this.y - HH - F), sk = THREE.MathUtils.clamp(1 - hgt / 9, 0.25, 1);
    this.shadow.position.x = this.x; this.shadow.scale.set(1.3 * sk, 0.7 * sk, 1); (this.shadow.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.3 * sk * sk;

    // sticky notes
    const g = 13, T = P2 ? 1.0 : 1.2;
    for (const n of [...this.notes]) {
      if (n.wait > 0) { n.wait -= dt; if (n.wait > 0) continue; n.x = this.x - HW - 0.3; n.y = this.y + 1.2; n.vx = (n.tx - n.x) / T; n.vy = (F + 0.2 - n.y + 0.5 * g * T * T) / T; n.m.visible = true; }
      if (n.down > 0) { n.down -= dt; n.m.scale.setScalar(Math.max(0.01, Math.min(1, n.down * 3))); if (n.down <= 0) this.noteGone(n); continue; }
      n.t += dt; n.vy -= g * dt; n.x += n.vx * dt; n.y += n.vy * dt;
      n.m.position.set(n.x, n.y, 0.7); n.m.rotation.z = n.t * 7; n.m.rotation.x = Math.sin(n.t * 9) * 0.5;
      n.mark.children[0].position.y = 0.55 + Math.sin(this.t * 12) * 0.08;
      if (!dad.safe && Math.abs(n.x - dad.x) < 0.5 && n.y > dad.y - 0.1 && n.y < dad.y + 1.5) { e.dadHurt(Math.sign(dad.x - n.x) || 1); this.noteGone(n, true); continue; }
      if (n.y <= F + 0.2 && n.vy < 0) { if (!dad.safe && Math.abs(n.x - dad.x) < 0.6 && dad.y < F + 0.9) e.dadHurt(Math.sign(dad.x - n.x) || 1);
        n.y = F + 0.24; n.down = 0.9; n.m.position.set(n.x, n.y, 0.7); n.m.rotation.set(-1.1, 0, 0.2); e.scene.remove(n.mark); e.audio.sfx('bossNote', 0.7); e.emit(n.x, F + 0.1, 0.7, 5, { color: [0xffe14a, 0xf2e6cf], speed: 1.6, up: 1, size: 0.08, life: 0.35 }); }
    }
    // the red line
    for (const w of [...this.waves]) {
      if (w.dead > 0) { w.dead -= dt; (w.line.material as THREE.MeshBasicMaterial).opacity = Math.max(0, w.dead / 0.6); if (w.dead <= 0) { e.scene.remove(w.line); this.waves.splice(this.waves.indexOf(w), 1); } continue; }
      w.x += w.dir * w.sp * dt; w.m.position.x = w.x; w.m.children[0].scale.y = 1.25 + Math.sin(this.t * 22) * 0.18;
      const len = Math.abs(w.x - w.x0); w.line.scale.x = Math.max(0.001, len); w.line.position.x = (w.x + w.x0) / 2;
      if (Math.random() < dt * 30) e.emit(w.x, F + 0.2, 0.9, 1, { color: [0xe0352f, 0xff8a80], speed: 1.2, up: 1.5, size: 0.07, life: 0.3 });
      if (!dad.safe && Math.abs(w.x - dad.x) < 0.48 && dad.y < F + 0.6) e.dadHurt(w.dir);
      if (Math.abs(w.x) > W + 1.2) { e.scene.remove(w.m); w.dead = 0.6; }
    }

    // what it is saying sits by its head, kept on the screen
    if (this.sayT > 0) {
      this.sayT -= dt; if (this.sayT <= 0) this.sayEl.classList.remove('on');
      const low = this.y - F < 5, q = e.toScreen(this.x, low ? this.y + HH + 0.95 : this.y - HH - 0.85, 0), vw = document.body.clientWidth || window.innerWidth, hw = Math.min(150, vw * 0.39) + 8;
      this.sayEl.style.left = THREE.MathUtils.clamp(q.x, hw, vw - hw) + 'px'; this.sayEl.style.top = Math.max(96, q.y) + 'px';
    }
  }

  /** test hook: what is in the air right now */
  get debug() { return { mode: this.mode, mt: +this.mt.toFixed(2), stuck: +this.stuck.toFixed(2), notes: this.notes.length, waves: this.waves.length, page2: this.page2, step: this.si, inv: this.inv }; }

  dispose() {
    const e = this.env; this.clearShots(); e.scene.remove(this.g); e.scene.remove(this.shadow); e.audio.stopBoss();
    this.bar.remove(); this.dbar.remove(); this.sayEl.remove(); for (const el of this.els) el.remove();
    this.tex.dispose(); this.paper.geometry.dispose();
  }
}
