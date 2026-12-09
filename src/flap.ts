// LEVEL 2 AS A ONE-TAP FIZZ RIDE (Luke 2026-12-08: "make level two a flappy ... but dad is the flappy bird", then
// "he's riding the pop can. Each tap fizzes out the back propelling him").
// Dad sits astride a giant can of pop. Every tap is a blast of fizz out the back: up he goes, then down he drops.
// Squeeze between the party food on the lost charcuterie board: cracker-and-cheese stacks from the board, party
// toothpicks loaded with cheese and olives from above. One number to beat. A bump = Dad goes flat on the board.
// The feel is the point of this test: three feels to pick from on the start screen (gravity, kick, speed, gap).
// main.ts hands Dad over (the climb Dad, his own skeleton) and gets him back with done().
import * as THREE from 'three';
import type { CastHero } from './cast';
import type { Audio } from './audio';
import { makeCan } from './family';
import { wallTex } from './looks';

export interface FlapHost {
  renderer: THREE.WebGLRenderer;
  env: THREE.Texture | null;
  audio: Audio;
  vibrate(ms: number): void;
  /** Dad wants to go home (the X) */
  done(): void;
}

// ------------------------------------------------------------------ the feel (world units: the screen is 15 tall)
export interface Feel { name: string; g: number; kick: number; maxFall: number; speed: number; gap: number; space: number }
export const FEELS: Feel[] = [
  // A: the classic snappy one-tap feel: strong pull down, a sharp fixed kick up, about 1.2 s between stacks
  { name: 'SNAPPY', g: 34, kick: 10.5, maxFall: 19, speed: 4.6, gap: 4.1, space: 5.8 },
  // B: floatier: softer pull, gentler kick, a touch slower and roomier (kids, first goes)
  { name: 'FLOATY', g: 23, kick: 8.4, maxFall: 14, speed: 4.0, gap: 4.5, space: 6.2 },
  // C: heavy Dad: drops like a sack, big kick, quicker
  { name: 'HEAVY', g: 44, kick: 12.2, maxFall: 23, speed: 5.0, gap: 4.0, space: 5.8 },
];
const VIEW_H = 15, FLOOR = 0, CEIL = 12.6, MID = 5.3;
const HIT_R = 0.52;          // Dad and the can, a forgiving circle round his seat
const BOT_HW = 0.86, TOP_HW = 0.62;   // half widths of a stack and a toothpick load, for bumping
const STEP = 1 / 120;
const RZ = 1.0;   // Dad rides in front of the food, so a bump never hides him behind a stack

const LINES = [
  'I’m part of the board now.',
  'Somebody’s going to eat around me.',
  'Leave me. Save the brie.',
  'That cracker came out of nowhere.',
  'I’m fine. I’m garnish.',
  'Tell the kids I was sharp cheddar.',
  'I can taste the party.',
  'Five more minutes.',
  'Is this the good cheese? Asking for me.',
  'I’ve been sliced.',
];

const SAVE = 'cw.flap.v1';
interface FSave { best: number; feel: number; plays: number }
function load(): FSave { let s: FSave = { best: 0, feel: 0, plays: 0 }; try { s = { ...s, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch { /* blocked */ } if (!(s.feel >= 0 && s.feel < FEELS.length)) s.feel = 0; return s; }
function store(s: FSave) { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* blocked */ } }

// ------------------------------------------------------------------ looks
const mat = (c: number, r = 0.75, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
}
function speckTex(base: string, dots: string, n: number, size = 3) {
  return canvasTex(128, 128, (g) => { g.fillStyle = base; g.fillRect(0, 0, 128, 128); g.fillStyle = dots; for (let i = 0; i < n; i++) g.fillRect(Math.random() * 128, Math.random() * 128, size, size); });
}
// the cutting board: end-grain stripes and knife marks
function boardTex() {
  return canvasTex(512, 128, (g) => {
    g.fillStyle = '#b07a46'; g.fillRect(0, 0, 512, 128);
    const cols = ['#a26c3a', '#bd8a52', '#9a6534', '#c29158'];
    for (let x = 0, i = 0; x < 512; i++) { const w = 22 + (i * 37) % 30; g.fillStyle = cols[i % 4]; g.fillRect(x, 0, w, 128); x += w; }
    g.strokeStyle = 'rgba(70,40,18,.25)'; g.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) { const x = Math.random() * 512, y = Math.random() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + Math.random() * 40, y + (Math.random() - 0.5) * 10); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, 512, 6);
  });
}

type Item = 'cheddar' | 'swiss' | 'jack' | 'cracker' | 'wheat' | 'olive' | 'pickle' | 'pep';
const M: Partial<Record<string, THREE.Material>> = {};
function m(k: string) {
  if (M[k]) return M[k]!;
  const t: Record<string, () => THREE.Material> = {
    cheddar: () => new THREE.MeshStandardMaterial({ map: speckTex('#f0a030', 'rgba(255,220,120,.35)', 160), roughness: 0.7 }),
    swiss: () => new THREE.MeshStandardMaterial({ map: speckTex('#efc64e', 'rgba(255,240,170,.45)', 100), roughness: 0.65 }),
    jack: () => new THREE.MeshStandardMaterial({ map: speckTex('#efe0b4', '#c8352f', 40, 4), roughness: 0.7 }),
    cracker: () => new THREE.MeshStandardMaterial({ map: speckTex('#c98d44', '#8a5420', 70, 4), roughness: 0.85 }),
    wheat: () => new THREE.MeshStandardMaterial({ map: speckTex('#a66f34', '#7a4a1c', 120, 3), roughness: 0.9 }),
    olive: () => mat(0x5f7a2a, 0.35, { emissive: 0x1a2408, emissiveIntensity: 0.3 }),
    pimento: () => mat(0xd8382e, 0.4),
    pickle: () => mat(0x5d8a3a, 0.5),
    pickleIn: () => mat(0xc7d68a, 0.6),
    pep: () => new THREE.MeshStandardMaterial({ map: speckTex('#a8302a', '#f0d2b0', 50, 3), roughness: 0.55 }),
    pick: () => mat(0xd8b67e, 0.8),
    frill: () => mat(0xd8382e, 0.6),
    frill2: () => mat(0x3a9a57, 0.6),
  };
  M[k] = t[k](); return M[k]!;
}
function piece(k: Item): { o: THREE.Object3D; h: number } {
  if (k === 'cracker' || k === 'wheat') {
    const o = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.17, 1.3), m(k)); return { o, h: 0.17 };
  }
  if (k === 'olive') {
    const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), m('olive')); b.scale.set(1, 0.82, 1); g.add(b);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), m('pimento')); p.position.set(0.0, 0, 0.36); p.scale.z = 0.5; g.add(p);
    return { o: g, h: 0.7 };
  }
  if (k === 'pickle') {
    const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 24), m('pickle')); g.add(d);
    const i = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.165, 24), m('pickleIn')); g.add(i); return { o: g, h: 0.16 };
  }
  if (k === 'pep') { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24), m('pep')); return { o, h: 0.12 }; }
  const o = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.62, 1.0), m(k)); return { o, h: 0.62 };
}
/** a stack on the board: crackers and cheese, its top at y 0 of the group (it runs down out of sight under the board) */
function stack(seed: number) {
  const g = new THREE.Group(); let y = 0;
  const cheese: Item[] = ['cheddar', 'swiss', 'jack'];
  // the topper: an olive sometimes
  if (seed % 3 === 0) { const p = piece('olive'); p.o.position.y = -0.3; g.add(p.o); y = -0.58; }
  for (let i = 0; y > -16; i++) {
    const k: Item = i % 2 === 0 ? ((seed + i) % 4 === 0 ? 'wheat' : 'cracker') : cheese[(seed + i) % 3];
    const p = piece(k); p.o.position.y = y - p.h / 2; p.o.rotation.y = ((seed * 7 + i * 3) % 5 - 2) * 0.05; g.add(p.o); y -= p.h;
  }
  return g;
}
/** a party toothpick from above, loaded up: its lowest bite at y 0 of the group */
function skewer(seed: number) {
  const g = new THREE.Group(); let y = 0;
  const order: Item[] = ['cheddar', 'olive', 'pep', 'swiss', 'pickle', 'jack', 'olive', 'pep'];
  for (let i = 0; y < 16; i++) {
    const k = order[(seed + i) % order.length], p = piece(k); p.o.position.y = y + p.h / 2;
    if (k === 'cheddar' || k === 'swiss' || k === 'jack') { p.o.scale.set(0.9, 1.05, 0.9); p.o.rotation.y = 0.5 + i * 0.3; }
    g.add(p.o); y += p.h * (k === 'cheddar' || k === 'swiss' || k === 'jack' ? 1.05 : 1) + 0.04;
  }
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 30, 8), m('pick')); stick.position.y = 14.75; g.add(stick);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 8), m('pick')); tip.rotation.x = Math.PI; tip.position.y = -0.35; g.add(tip);
  return g;
}

// Dad on the can (bone -> local euler; the same convention as honeydo.ts)
type Ov = Record<string, [number, number, number]>;
const RIDE: Ov = {
  Hips: [0, 0, 0],
  Spine: [0.18, 0, 0], Head: [-0.12, 0, 0],
  UpperLeg_L: [-1.25, 0, 0.42], UpperLeg_R: [-1.25, 0, -0.42],
  LowerLeg_L: [1.35, 0, 0], LowerLeg_R: [1.35, 0, 0], Foot_L: [0.2, 0, 0], Foot_R: [0.2, 0, 0],
  // left hand down on the can's front end, right hand up like he is riding a bull
  UpperArm_L: [-0.75, 0, 0.35], LowerArm_L: [-0.55, 0, 0],
  UpperArm_R: [0, 0, -2.3], LowerArm_R: [0, 0, -0.5],
};
// the instant after a fizz: hat hand flung up higher, legs squeezing in, chin up
const KICK: Ov = { ...RIDE, UpperArm_R: [0.2, 0, -2.75], LowerArm_R: [0, 0, -0.15], Head: [-0.32, 0, 0], UpperLeg_L: [-1.05, 0, 0.3], UpperLeg_R: [-1.05, 0, -0.3], LowerLeg_L: [1.65, 0, 0], LowerLeg_R: [1.65, 0, 0] };
// falling: both hands clutching the can, legs out
const DROP: Ov = { ...RIDE, UpperArm_R: [-0.7, 0, -0.45], LowerArm_R: [-0.6, 0, 0], Head: [0.12, 0, 0], LowerLeg_L: [0.9, 0, 0], LowerLeg_R: [0.9, 0, 0] };
// flat on the board, starfish
const FLAT: Ov = { UpperArm_L: [0.25, 0, 1.75], UpperArm_R: [0.25, 0, -1.75], LowerArm_L: [0, 0, 0.25], LowerArm_R: [0, 0, -0.25], UpperLeg_L: [0.3, 0, 0.5], UpperLeg_R: [0.3, 0, -0.5], LowerLeg_L: [0.35, 0, 0], LowerLeg_R: [0.35, 0, 0], Foot_L: [0.7, 0, 0], Foot_R: [0.7, 0, 0], Spine: [-0.1, 0, 0], Head: [-0.35, 0, 0.15] };

// ------------------------------------------------------------------ the page on top
const CSS = `
#fl { position:fixed; inset:0; z-index:40; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; font-family:var(--slab); }
#fl.off { display:none; }
html.flap #lvSheet { display:none; }
#fl .score { position:absolute; left:0; right:0; top:calc(18px + env(safe-area-inset-top)); text-align:center; font:400 clamp(54px,16vw,80px)/1 var(--slab); color:#fff; -webkit-text-stroke:4px #231a1a; paint-order:stroke; text-shadow:0 5px 0 #231a1a; pointer-events:none; transition:transform .08s; }
#fl .score.bump { transform:scale(1.18); }
#fl .quit { all:unset; cursor:pointer; position:absolute; left:12px; top:calc(12px + env(safe-area-inset-top)); width:44px; height:44px; display:flex; align-items:center; justify-content:center; color:#fff; font:400 22px/1 system-ui; background:rgba(0,0,0,.3); border-radius:22px; z-index:2; }
#fl .ready { position:absolute; left:50%; top:20%; transform:translateX(-50%); text-align:center; width:min(90vw,420px); pointer-events:none; transition:opacity .2s; }
#fl .ready.hide { opacity:0; }
#fl .ready .tag { display:inline-block; background:#c8352f; color:#fff; font:400 13px/1 var(--type); letter-spacing:.26em; padding:6px 10px 5px 13px; transform:rotate(-2deg) translateY(10px); position:relative; z-index:1; }
#fl .ready h2 { margin:0; background:#231a1a; color:#fbf8f0; font:400 clamp(30px,9vw,44px)/1.02 var(--slab); padding:16px 16px 13px; border:3px solid #fbf8f0; box-shadow:0 6px 0 rgba(0,0,0,.3); transform:rotate(-1.5deg); }
#fl .ready p { margin:14px 0 0; color:#fff; font:400 18px/1.2 var(--type); letter-spacing:.16em; text-shadow:0 1px 3px rgba(0,0,0,.9); animation:flPulse 1s ease-in-out infinite alternate; }
@keyframes flPulse { to { opacity:.45; } }
#fl .feel { position:absolute; left:50%; bottom:calc(22px + env(safe-area-inset-bottom)); transform:translateX(-50%); display:flex; gap:8px; align-items:center; background:rgba(35,26,26,.82); padding:8px 10px; border-radius:14px; transition:opacity .2s; z-index:2; }
#fl .feel.hide { opacity:0; pointer-events:none; }
#fl .feel span { color:#fbf8f0; font:400 12px/1 var(--type); letter-spacing:.18em; margin:0 4px 0 6px; }
#fl .feel button { all:unset; cursor:pointer; min-width:64px; min-height:44px; padding:0 10px; display:flex; flex-direction:column; align-items:center; justify-content:center; border-radius:9px; background:#eee2be; color:#231a1a; font:400 20px/1 var(--slab); box-shadow:0 3px 0 rgba(0,0,0,.4); }
#fl .feel button small { font:400 9px/1 var(--type); letter-spacing:.12em; margin-top:3px; }
#fl .feel button.on { background:#f2c14e; outline:3px solid #fbf8f0; }
#fl .over { position:absolute; left:50%; top:18%; width:min(80vw,320px); transform:translate(-50%,0) rotate(-2deg) scale(0); background:#fbf8f0; border-radius:12px; padding:14px 16px 14px; text-align:center; box-shadow:0 10px 0 rgba(0,0,0,.25), 0 14px 40px rgba(0,0,0,.4); transition:transform .3s cubic-bezier(.2,1.4,.4,1); pointer-events:none; }
#fl .over.on { transform:translate(-50%,0) rotate(-2deg) scale(1); }
#fl .over .k { font:400 12px/1 var(--type); color:#c8352f; letter-spacing:.22em; }
#fl .over .n { font:400 72px/1 var(--slab); color:#231a1a; margin:6px 0 0; }
#fl .over .b { font:400 15px/1 var(--type); color:#7a6a5a; letter-spacing:.12em; margin-top:4px; }
#fl .over .b.new { color:#2f8a4f; }
#fl .over .t { margin-top:12px; font:400 16px/1 var(--type); letter-spacing:.18em; color:#231a1a; opacity:0; transition:opacity .2s; }
#fl .over .t.on { opacity:1; animation:flPulse 0.8s ease-in-out infinite alternate; }
#fl .say { position:absolute; max-width:min(70vw,280px); background:#fbf8f0; color:#231a1a; border-radius:12px; padding:9px 13px 10px; font:400 17px/1.2 var(--type); box-shadow:0 4px 0 rgba(0,0,0,.25); transform:translate(-50%,-100%); opacity:0; transition:opacity .15s; pointer-events:none; }
#fl .say.on { opacity:1; }
#fl .say::before { content:'DAD'; display:block; font:800 11px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-bottom:4px; }
#fl .say::after { content:''; position:absolute; left:50%; bottom:-9px; margin-left:-9px; border:9px solid transparent; border-bottom:0; border-top-color:#fbf8f0; }
#fl .flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; }
#fl .flash.on { animation:flFlash .25s ease-out; }
@keyframes flFlash { from { opacity:.75; } to { opacity:0; } }
`;
function ensureCss() { if (document.getElementById('flapCss')) return; const st = document.createElement('style'); st.id = 'flapCss'; st.textContent = CSS; document.head.appendChild(st); }

type Phase = 'ready' | 'fly' | 'crash' | 'over' | 'out';
interface Stack { x: number; gapY: number; g: THREE.Group; top: THREE.Group; bot: THREE.Group; scored: boolean }
interface Fizz { m: THREE.Mesh; vx: number; vy: number; t: number; life: number; s: number }

export class Flap {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  private rider = new THREE.Group();     // Dad and the can, pivoting at his seat
  private can: THREE.Group;
  private dadHold = new THREE.Group();   // Dad's root sits in here, turned three-quarters to us
  private dad: CastHero | null = null;
  private wall: THREE.Mesh; private wallT: THREE.Texture;
  private board: THREE.Mesh; private boardT: THREE.Texture;
  private world = new THREE.Group();
  private stacks: Stack[] = [];
  private fizz: Fizz[] = [];
  private fizzGeo = new THREE.SphereGeometry(1, 8, 6);
  private fizzMats = [0xffffff, 0xe8f6e0, 0xcfeec4].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
  private el: HTMLElement; private ui: Record<string, HTMLElement> = {};
  private phase: Phase = 'out'; private t = 0; private acc = 0;
  private y = MID; private vy = 0; private ang = 0; private x = -1.2;
  private score = 0; private dist = 0; private nextAt = 0; private seed = 1;
  private feel: Feel = FEELS[0]; private save = load();
  private halfW = 3.5;
  private kickT = 9; private hitStop = 0; private shake = 0;
  private crash = { vy: 0, vx: 0, spin: 0, landed: false, landT: 0, line: '', said: false, canVx: 0, canVy: 0, canSpin: 0, canY: 0, canX: 0 };
  private cur: Ov = {};
  active = false;

  constructor(private host: FlapHost) {
    ensureCss();
    this.scene.environment = host.env; this.scene.environmentIntensity = 0.8;
    this.scene.background = new THREE.Color(0x15301f);
    this.scene.add(new THREE.HemisphereLight(0xfff4e4, 0x6a5040, 1.7));
    const key = new THREE.DirectionalLight(0xfff0d8, 2.4); key.position.set(3, 8, 9); this.scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xffd0a0, 0.8); fill.position.set(-6, 2, 5); this.scene.add(fill, fill.target);
    this.cam.layers.enableAll();
    // the pine quilt with the party's lights, far behind
    this.wallT = wallTex('pine').clone(); this.wallT.needsUpdate = true; this.wallT.repeat.set(9, 4.5);
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 45), new THREE.MeshStandardMaterial({ map: this.wallT, roughness: 0.95, emissive: 0xffffff, emissiveMap: this.wallT, emissiveIntensity: 0.9 }));
    this.wall.position.set(0, 6, -9);
    // the cutting board along the bottom
    this.boardT = boardTex(); this.boardT.repeat.set(8, 1);
    const topT = this.boardT.clone(); topT.needsUpdate = true; topT.repeat.set(8, 1);
    const side = new THREE.MeshStandardMaterial({ map: this.boardT, roughness: 0.8 }), top = new THREE.MeshStandardMaterial({ map: topT, roughness: 0.8 });
    this.board = new THREE.Mesh(new THREE.BoxGeometry(80, 6, 5), [side, side, top, side, side, side]);
    this.board.position.set(0, FLOOR - 3, -0.2); this.board.userData.top = topT;
    this.scene.add(this.wall, this.board, this.world, this.rider);
    // the can: on its side, the open end at the back where the fizz comes out
    this.can = makeCan(); this.can.scale.setScalar(12); this.can.rotation.z = Math.PI / 2;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.02, 16), new THREE.MeshBasicMaterial({ color: 0x0b0b0b })); hole.position.y = 0.0655; hole.rotation.x = -Math.PI / 2; hole.position.x = 0.006; this.can.add(hole);
    const canHold = new THREE.Group(); canHold.add(this.can); canHold.position.y = -0.38; this.rider.add(canHold); this.rider.userData.canHold = canHold;
    this.rider.add(this.dadHold); this.dadHold.rotation.y = 1.05;
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.2, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = FLOOR + 0.01; sh.scale.set(1.3, 0.5, 1); this.scene.add(sh); this.rider.userData.shadow = sh;

    const el = document.createElement('div'); el.id = 'fl'; el.className = 'off';
    el.innerHTML = `<div class="flash"></div><button class="quit" aria-label="Go home">✕</button>
      <div class="score">0</div>
      <div class="ready"><span class="tag">LEVEL 2 · CHEESE AND CRACKERS</span><h2>POP RIDE</h2><p>TAP TO FIZZ</p></div>
      <div class="over"><div class="k">CRACKERS CLEARED</div><div class="n">0</div><div class="b">BEST 0</div><div class="t">TAP TO GO AGAIN</div></div>
      <div class="say"></div>
      <div class="feel"><span>FEEL</span>${FEELS.map((f, i) => `<button data-i="${i}">${'ABC'[i]}<small>${f.name}</small></button>`).join('')}</div>`;
    document.documentElement.appendChild(el); this.el = el;
    for (const k of ['flash', 'quit', 'score', 'ready', 'over', 'say', 'feel']) this.ui[k] = el.querySelector('.' + k) as HTMLElement;
    this.ui.quit.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.ui.quit.addEventListener('click', (e) => { e.stopPropagation(); if (this.active) this.finish(); });
    this.ui.feel.addEventListener('pointerdown', (e) => {
      const b = (e.target as HTMLElement).closest('button') as HTMLElement | null; e.stopPropagation(); if (!b) return;
      this.save.feel = +b.dataset.i!; store(this.save); this.feel = FEELS[this.save.feel]; this.paintFeel(); this.host.audio.click();
    });
    el.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; e.preventDefault(); this.tap(); });
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter' || e.code === 'KeyW') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.tap(); }
      if (e.code === 'Escape') this.finish();
    }, true);
  }
  private paintFeel() { this.ui.feel.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +(b as HTMLElement).dataset.i! === this.save.feel)); }

  // ---------------------------------------------------------------- start and stop
  start(dad: CastHero) {
    this.dad = dad; this.active = true;
    dad.root.position.set(0, 0, 0); dad.root.rotation.set(0, 0, 0); dad.root.scale.setScalar(1); dad.root.visible = true;
    dad.ov = null; dad.ovW = 1; dad.tip = 0; dad.flop = 0; dad.tuck = 0; dad.dangle = 0; dad.seat = ''; dad.spin = 0; dad.twirl = 0; dad.lean = 0;
    dad.airVy = null; dad.soft = false; dad.crouchOv = null; dad.idle = true; dad.eyeShut = null; dad.squashOv = null; dad.sip = 0; dad.hang = 0;
    dad.play('idle', 0);
    this.dadHold.add(dad.root);
    this.el.classList.remove('off'); document.documentElement.classList.add('flap');
    this.save = load(); this.feel = FEELS[this.save.feel]; this.paintFeel();
    this.reset();
  }
  private finish() {
    if (!this.active) return;
    this.active = false; this.phase = 'out';
    const dad = this.dad!; dad.ov = null; dad.ovW = 1; dad.eyeShut = null;
    this.el.classList.add('off'); document.documentElement.classList.remove('flap');
    this.host.done();
  }
  private reset() {
    for (const s of this.stacks) this.world.remove(s.g); this.stacks = [];
    for (const f of this.fizz) this.scene.remove(f.m); this.fizz = [];
    this.y = MID + 0.4; this.vy = 0; this.ang = 0; this.score = 0; this.dist = 0; this.seed = (Math.random() * 1000) | 0;
    this.nextAt = 0; this.kickT = 9; this.hitStop = 0; this.shake = 0;
    this.rider.rotation.set(0, 0, 0); (this.rider.userData.canHold as THREE.Group).position.set(0, -0.38, 0); (this.rider.userData.canHold as THREE.Group).rotation.set(0, 0, 0);
    this.dadHold.position.set(0, 0, 0); this.dadHold.rotation.set(0, 1.05, 0);
    this.ui.score.textContent = '0'; this.ui.score.style.opacity = '0';
    this.ui.ready.classList.remove('hide'); this.ui.feel.classList.remove('hide');
    this.ui.over.classList.remove('on'); (this.ui.over.querySelector('.t') as HTMLElement).classList.remove('on');
    this.ui.say.classList.remove('on');
    if (this.dad) this.dad.eyeShut = null;
    this.setPose(RIDE, 1);
    this.go('ready');
  }
  private go(p: Phase) { this.phase = p; this.t = 0; }

  private tap() {
    if (!this.active) return;
    this.host.audio.unlock();
    if (this.phase === 'ready') {
      this.ui.ready.classList.add('hide'); this.ui.feel.classList.add('hide'); this.ui.score.style.opacity = '1';
      this.save.plays++; store(this.save);
      this.go('fly'); this.nextAt = this.halfW + 4; this.flap(); return;
    }
    if (this.phase === 'fly') { this.flap(); return; }
    if (this.phase === 'over' && this.t > 0.45) { this.host.audio.click(); this.reset(); }
  }
  private flap() {
    // the whole feel: the kick SETS his speed up (it does not add to it), so every tap feels the same
    this.vy = this.feel.kick; this.kickT = 0;
    this.host.audio.pfft();
    this.puff(10, 1);
  }

  // ---------------------------------------------------------------- the frame
  private frameCam() {
    const c = this.host.renderer.domElement, w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight, a = w / h;
    const vf = THREE.MathUtils.degToRad(this.cam.fov), dist = VIEW_H / 2 / Math.tan(vf / 2);
    this.cam.aspect = a; this.cam.updateProjectionMatrix();
    this.halfW = VIEW_H * a / 2;
    // Dad a third of the way in from the left on a phone; on a wide laptop no further in than that from the left edge
    this.x = -this.halfW + Math.min(this.halfW * 0.62, 4.2);
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0, sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.cam.position.set(sx, MID + 1.1 + sy, dist); this.cam.lookAt(sx, MID + sy, 0);
  }
  render() { this.frameCam(); this.host.renderer.render(this.scene, this.cam); }
  private scr(v: THREE.Vector3) { const r = this.host.renderer.domElement.getBoundingClientRect(), p = v.clone().project(this.cam); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; }

  update(dt: number) {
    if (!this.active || !this.dad) return;
    this.shake = Math.max(0, this.shake - dt * 1.8);
    if (this.hitStop > 0) { this.hitStop -= dt; this.place(0); return; }
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= STEP) { this.acc -= STEP; this.step(STEP); }
    this.place(dt);
  }
  private step(dt: number) {
    this.t += dt; this.kickT += dt;
    const F = this.feel;
    switch (this.phase) {
      case 'ready': this.y = MID + 0.4 + Math.sin(this.t * 4.2) * 0.28; this.vy = Math.cos(this.t * 4.2) * 1.2; this.scroll(dt, F.speed * 0.6); if (Math.random() < dt * 9) this.puff(1, 0.35); break;
      case 'fly': {
        this.autoStep();
        if (this.kickT < 0.14) this.puff(2, 1.25);   // the jet keeps spraying for a moment after the tap
        this.vy = Math.max(-F.maxFall, this.vy - F.g * dt);
        this.y += this.vy * dt;
        if (this.y > CEIL) { this.y = CEIL; this.vy = Math.min(this.vy, 0); }
        this.scroll(dt, F.speed);
        this.dist += F.speed * dt;
        // new stacks come in off the right edge, spaced evenly
        if (this.dist >= this.nextAt) { this.spawn(); this.nextAt += F.space; }
        // score and bump
        for (const s of this.stacks) {
          if (!s.scored && s.x + BOT_HW < this.x - HIT_R * 0.5) { s.scored = true; this.point(); }
          if (this.hits(s)) { this.crashNow(); return; }
        }
        if (this.y - HIT_R * 0.75 <= FLOOR) { this.crashNow(); return; }
        break;
      }
      case 'crash': this.crashStep(dt); break;
      case 'over': this.crashStep(dt); break;
    }
    this.fizzStep(dt);
  }
  private scroll(dt: number, v: number) {
    for (const s of this.stacks) { s.x -= v * dt; s.g.position.x = s.x; }
    while (this.stacks.length && this.stacks[0].x < -this.halfW - 3) { this.world.remove(this.stacks[0].g); this.stacks.shift(); }
    this.wallT.offset.x += v * dt * 0.006;
    this.boardT.offset.x += v * dt / 10; (this.board.userData.top as THREE.Texture).offset.x += v * dt / 10;
  }
  private spawn() {
    const F = this.feel, lo = FLOOR + 1.3 + F.gap / 2, hi = CEIL - 1.0 - F.gap / 2;
    const last = this.stacks.length ? this.stacks[this.stacks.length - 1].gapY : MID + 0.5;
    // no wild jumps from one gap to the next: always reachable
    let gy = lo + Math.random() * (hi - lo);
    gy = THREE.MathUtils.clamp(gy, last - 4.2, last + 3.6);
    this.seed++;
    const g = new THREE.Group(), bot = stack(this.seed), top = skewer(this.seed);
    bot.position.y = gy - F.gap / 2; top.position.y = gy + F.gap / 2;
    g.add(bot, top);
    const x = this.halfW + 2; g.position.x = x; this.world.add(g);
    this.stacks.push({ x, gapY: gy, g, top, bot, scored: false });
  }
  private hits(s: Stack) {
    const F = this.feel, cx = this.x, cy = this.y, r = HIT_R;
    const box = (hw: number, y0: number, y1: number) => { const nx = THREE.MathUtils.clamp(cx, s.x - hw, s.x + hw), ny = THREE.MathUtils.clamp(cy, y0, y1); return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r; };
    return box(BOT_HW, -50, s.gapY - F.gap / 2) || box(TOP_HW, s.gapY + F.gap / 2, 80);
  }
  private point() {
    this.score++; this.ui.score.textContent = String(this.score);
    this.ui.score.classList.add('bump'); setTimeout(() => this.ui.score.classList.remove('bump'), 90);
    this.host.audio.blip(this.score % 10 === 0 ? 1320 : 880);
  }

  // ---------------------------------------------------------------- bump: Dad and the can part ways
  private crashNow() {
    this.go('crash');
    this.hitStop = 0.11; this.shake = 0.35;
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.host.audio.clunk(); this.host.audio.oof(); this.host.vibrate(60);
    const c = this.crash;
    c.vy = Math.max(this.vy, 0) * 0.3 + 3.2; c.vx = -1.2; c.spin = 3.2; c.landed = false; c.landT = 0; c.said = false;
    c.line = LINES[Math.floor(Math.random() * LINES.length)];
    c.canVx = 2.5; c.canVy = 5; c.canSpin = -9; c.canX = 0; c.canY = 0;
    this.dad!.flailOut(1, 0.6, 0);
    this.setPose(DROP, 0.08);
    this.ui.score.style.opacity = '0.35';
  }
  private crashStep(dt: number) {
    const c = this.crash, dad = this.dad!;
    // the can flies off spraying, and rolls away
    const ch = this.rider.userData.canHold as THREE.Group;
    c.canVy -= 30 * dt; c.canX += c.canVx * dt; c.canY += c.canVy * dt; ch.rotation.z += c.canSpin * dt;
    const canWorldY = this.y + c.canY - 0.38;
    if (canWorldY < FLOOR + 0.37) { c.canY = FLOOR + 0.37 - this.y + 0.38; c.canVy = Math.abs(c.canVy) * 0.3; c.canVx *= 0.6; c.canSpin *= 0.5; }
    ch.position.set(c.canX, -0.38 + c.canY, 0);
    if (Math.random() < dt * 30 && this.t < 1.2) this.puff(1, 0.6);
    if (!c.landed) {
      c.vy -= this.feel.g * 0.9 * dt; this.y += c.vy * dt;
      this.ang += c.spin * dt; c.spin *= 1 - dt * 1.5;
      if (this.y <= FLOOR + 0.3) {
        this.y = FLOOR + 0.3; c.landed = true; c.landT = 0;
        this.host.audio.flump(); this.host.audio.squelch(); this.shake = 0.25; this.host.vibrate(40); dad.kick(14);
        this.setPose(FLAT, 0.12);
      }
      return;
    }
    // flat on the board, a bounce and a wobble, then he says something
    c.landT += dt; const k = c.landT, decay = Math.exp(-k * 4.2);
    const lift = Math.abs(Math.sin(k * 11)) * 0.18 * decay, rock = Math.sin(k * 15) * 0.12 * decay;
    this.y = FLOOR + 0.3 + lift; this.ang = Math.PI / 2 - Math.abs(rock) * 0.6;
    if (k > 0.4 && !c.said) { c.said = true; this.say(c.line); dad.eyeShut = 0.35; }
    if (k > 0.55 && this.phase === 'crash') this.gameOver();
    if (this.phase === 'over' && this.t > 0.45) (this.ui.over.querySelector('.t') as HTMLElement).classList.add('on');
  }
  private gameOver() {
    const nb = this.score > this.save.best; if (nb) { this.save.best = this.score; store(this.save); }
    (this.ui.over.querySelector('.n') as HTMLElement).textContent = String(this.score);
    const b = this.ui.over.querySelector('.b') as HTMLElement; b.textContent = nb && this.score > 0 ? 'NEW BEST!' : `BEST ${this.save.best}`; b.classList.toggle('new', nb && this.score > 0);
    this.ui.over.classList.add('on'); this.ui.score.style.opacity = '0';
    if (nb && this.score > 0) this.host.audio.magic();
    this.go('over');
  }

  // ---------------------------------------------------------------- fizz
  /** a burst out of the back of the can */
  private puff(n: number, power: number) {
    const ch = this.rider.userData.canHold as THREE.Group;
    const back = new THREE.Vector3(-0.72, 0, 0); ch.localToWorld(back);
    const dirA = this.rider.rotation.z + ch.rotation.z;   // the can's axis, pointing out the back
    const bx = -Math.cos(dirA), by = -Math.sin(dirA);
    for (let i = 0; i < n; i++) {
      const sp = (2.5 + Math.random() * 4.5) * power, spread = (Math.random() - 0.5) * 0.8;
      const vx = (bx * Math.cos(spread) - by * Math.sin(spread)) * sp, vy = (by * Math.cos(spread) + bx * Math.sin(spread)) * sp - 1.5 * power;
      const s = 0.08 + Math.random() * 0.14;
      const f: Fizz = { m: new THREE.Mesh(this.fizzGeo, this.fizzMats[i % 3]), vx, vy, t: 0, life: 0.4 + Math.random() * 0.35, s };
      f.m.position.copy(back); f.m.position.z += (Math.random() - 0.5) * 0.3; f.m.scale.setScalar(s); this.scene.add(f.m); this.fizz.push(f);
    }
  }
  private fizzStep(dt: number) {
    const v = this.phase === 'fly' ? this.feel.speed : this.phase === 'ready' ? this.feel.speed * 0.6 : 0;
    for (let i = this.fizz.length - 1; i >= 0; i--) {
      const f = this.fizz[i]; f.t += dt;
      f.vx *= 1 - dt * 3; f.vy *= 1 - dt * 3; f.vy += 1.2 * dt;   // bubbles slow and drift up a bit
      f.m.position.x += (f.vx - v) * dt; f.m.position.y += f.vy * dt;
      const u = f.t / f.life; f.m.scale.setScalar(f.s * (1 + u * 1.6) * (1 - u * u));
      if (u >= 1) { this.scene.remove(f.m); this.fizz.splice(i, 1); }
    }
  }

  // ---------------------------------------------------------------- Dad on the can
  private setPose(p: Ov, _dur: number) { void _dur; this.target = p; }
  private target: Ov = RIDE;
  private place(dt: number) {
    const dad = this.dad!;
    // nose up on a fizz, tipping forward as he drops (eased so it never snaps)
    if (this.phase === 'ready' || this.phase === 'fly') {
      const want = this.vy > 0 ? 0.38 : THREE.MathUtils.mapLinear(Math.max(this.vy, -this.feel.maxFall), 0, -this.feel.maxFall, 0.38, -1.05);
      this.ang += (want - this.ang) * Math.min(1, dt * (want > this.ang ? 22 : 7));
      if (this.phase === 'fly') this.target = this.kickT < 0.16 ? KICK : this.vy < -this.feel.maxFall * 0.55 ? DROP : RIDE;
    }
    this.rider.position.set(this.x, this.y, RZ);
    this.rider.rotation.z = this.crash.landed && this.phase !== 'ready' && this.phase !== 'fly' ? 0 : this.ang;
    // lying flat on the board: turn Dad onto his back in his own holder
    if ((this.phase === 'crash' || this.phase === 'over') && this.crash.landed) { this.dadHold.rotation.set(0, 0.25, this.ang); this.dadHold.position.set(0.9, -0.2, 0.3); }
    else if (this.phase === 'crash' || this.phase === 'over') { this.dadHold.rotation.set(0, 1.05, 0); }
    // ease toward the target pose
    const k = Math.min(1, dt * (this.target === KICK ? 30 : 12));
    const o: Ov = {};
    for (const b of new Set([...Object.keys(this.cur), ...Object.keys(this.target)])) {
      const a = this.cur[b] ?? [0, 0, 0], t = this.target[b] ?? [0, 0, 0];
      o[b] = [a[0] + (t[0] - a[0]) * k, a[1] + (t[1] - a[1]) * k, a[2] + (t[2] - a[2]) * k];
    }
    this.cur = o; dad.ov = o; dad.ovW = 1;
    dad.update(dt);
    // sit him on the can: his hips just above the top of it
    if (!(this.phase === 'crash' || this.phase === 'over') || !this.crash.landed) {
      const hp = new THREE.Vector3(); dad.nodes.Hips?.getWorldPosition(hp);
      if (dad.nodes.Hips) { this.dadHold.worldToLocal(hp); dad.root.position.y += (0.12 - hp.y); dad.root.position.x += (0 - hp.x) * 0.5; dad.root.position.z += (0 - hp.z) * 0.5; }
    }
    const sh = this.rider.userData.shadow as THREE.Mesh; sh.position.x = this.x; sh.position.z = RZ; const hgt = Math.max(0, this.y - FLOOR); sh.scale.set(1.3 / (1 + hgt * 0.12), 0.5 / (1 + hgt * 0.12), 1); (sh.material as THREE.MeshBasicMaterial).opacity = 0.22 / (1 + hgt * 0.15);
    this.placeSay();
  }
  private say(text: string) { const s = this.ui.say; s.textContent = text; s.classList.add('on'); this.placeSay(); }
  private placeSay() {
    const s = this.ui.say; if (!s.classList.contains('on')) return;
    const v = new THREE.Vector3(); (this.dad?.nodes.Head ?? this.rider).getWorldPosition(v); v.y += 1.7; const p = this.scr(v);
    const r = this.host.renderer.domElement.getBoundingClientRect(), w = s.offsetWidth || 200;
    s.style.left = THREE.MathUtils.clamp(p.x, r.left + w / 2 + 8, r.right - w / 2 - 8) + 'px'; s.style.top = p.y + 'px';
  }

  /** test hooks */
  debug() { return { phase: this.phase, y: this.y, vy: this.vy, score: this.score, x: this.x, halfW: this.halfW, stacks: this.stacks.map((s) => ({ x: s.x, gapY: s.gapY })), feel: this.feel.name }; }
  tapNow() { this.tap(); }
  setFeel(i: number) { this.save.feel = i; this.feel = FEELS[i]; this.paintFeel(); }
  pose(name: 'ride' | 'kick' | 'drop' | 'flat') { this.target = { ride: RIDE, kick: KICK, drop: DROP, flat: FLAT }[name]; }
  freeze() { this.feel = { ...this.feel, g: 0 }; this.vy = 0; }
  /** a bot that flies by itself (for pictures and to check every gap can be made) */
  auto = false;
  autoStep() {
    if (!this.auto || this.phase !== 'fly') return;
    const s = this.stacks.find((q) => q.x + BOT_HW > this.x - HIT_R);
    const target = s ? s.gapY - this.feel.gap / 2 + 1.0 : MID;
    if (this.y < target && this.vy < 1) this.flap();
  }
}
