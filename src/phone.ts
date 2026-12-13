// PLUNGER TEST 2: SCREEN TIME (Luke 2026-12-09: "I want him to be plunging on a phone screen since that's what he's
// doing ... He seems a bit big and the plunger takes up a lot of the screen ... everything is coming fast at you down the
// screen and you have to swing and plunge to avoid things or jump away from the screen and it goes underneath you. The
// game happens fast and furiously.")
// Dad is inside your phone, stuck to the inside of the glass with a toilet plunger. Notifications, app icons and bars
// come flying down the screen. Tap anywhere: he shoves off the glass (while he is off it, things pass under him) and
// slams the plunger on right where your thumb is, then swings under it. Get hit while stuck on = wiped down the screen.
// The cup only holds a moment. One number: how many things went by.
import * as THREE from 'three';
import type { CastHero } from './cast';
import type { Audio } from './audio';
import { makeCup, HANG, SLAM, PUSH, FLY, STAB, canvasTex, ringTex, fogTex, glassTex, type Ov } from './plunge';

export interface PhoneHost {
  renderer: THREE.WebGLRenderer;
  env: THREE.Texture | null;
  audio: Audio;
  vibrate(ms: number): void;
  done(): void;
}

const GZ = 1.9;              // the glass (Dad hangs at z 0, the handle bridges the gap)
const VIEW_H = 14.5;           // Dad is about 1.9 tall: small on the screen
const L = 1.75;              // cup to hips
const GRIP = 1.5;            // how long the rubber holds
const G = 34;                // falling
const JUMP_Z = 3.6;          // how far off the glass he goes in a jump
const STEP = 1 / 120;
const CUP = 0.68;            // the cup's size
const FLICK = 2.0;           // a flick this long on the glass sends him this many times as far
const MAXD = 6.2, MIND = 1.3; // the farthest and the least a flick moves the cup
const TAP_MAX = 0.28;        // less movement than this is a tap: pop straight out and back
const POP = 0.52;            // how long a pop keeps him off the glass

const LINES = [
  'I’ve been notified.',
  'Put me on do not disturb.',
  'That was a text from your mother.',
  'Screen time: too much.',
  'Low battery. Same.',
  'Swipe left on that.',
  'I’m in the phone. Don’t ask.',
  'Have you tried turning me off and on again?',
  'Five more minutes.',
  'Tell your mother I’m in a meeting.',
];
const NOTES: [string, string, string][] = [
  ['MOM', 'Garbage night.', '#2f9e5b'], ['MOM', 'Where are you?', '#2f9e5b'], ['IRIS', 'dad. dad. dad. dad.', '#e0569a'],
  ['LULU', 'can we get a dog', '#f2a33a'], ['WORK', 'Quick call?', '#3a6fd8'], ['BANK', 'No.', '#1f7a6d'],
  ['BATTERY', '9%. Like you.', '#d8453a'], ['WEATHER', 'Rain. On the laundry.', '#4aa3df'], ['SCHOOL', 'Bake sale is TODAY.', '#8a5bd6'],
  ['CALENDAR', 'Dentist. 10 minutes ago.', '#d8453a'], ['MOM', 'The gutters. We need to talk.', '#2f9e5b'], ['UPDATE', 'Remind me tomorrow?', '#6b7280'],
  ['NEIGHBOUR', 'Your sprinkler is on.', '#b9772f'], ['STORAGE', 'Full. 4,000 blurry photos.', '#6b7280'], ['LULU', 'dad watch this', '#f2a33a'],
];
const ICONS: [string, string][] = [['#2f9e5b', 'M'], ['#3a6fd8', '@'], ['#d8453a', '!'], ['#f2a33a', '$'], ['#8a5bd6', '?'], ['#e0569a', '♥'], ['#1f7a6d', '#']];

const SAVE = 'cw.phone.v1';
interface PSave { best: number; plays: number }
function load(): PSave { let s: PSave = { best: 0, plays: 0 }; try { s = { ...s, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch { /* blocked */ } return s; }
function store(s: PSave) { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* blocked */ } }

const mat = (c: number, r = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wallTex() {
  // the wallpaper: deep blue to plum, a few soft lights. Calm, so everything on the glass reads
  const t = canvasTex(256, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#16233f'); gr.addColorStop(0.55, '#2a2f66'); gr.addColorStop(1, '#55305f'); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    for (const [x, y, r, c] of [[60, 120, 90, 'rgba(90,150,255,.16)'], [200, 300, 110, 'rgba(255,120,170,.12)'], [80, 430, 80, 'rgba(120,255,220,.08)']] as [number, number, number, string][]) { const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, c); b.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = b; g.fillRect(0, 0, 256, 512); }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function gridTex() {
  // the home screen far behind him: dim app icons
  return canvasTex(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    const cols = ['#5fa0ff', '#ff7aa8', '#6fe0b8', '#ffd166', '#b79bff', '#ff9966'];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cols[(x * 5 + y * 3) % cols.length]; g.globalAlpha = 0.07; rr(g, x * 128 + 30, y * 128 + 30, 68, 68, 18); g.fill(); }
    g.globalAlpha = 1;
  });
}
function noteTex(i: number) {
  const [who, text, col] = NOTES[i % NOTES.length];
  const t = canvasTex(640, 160, (g) => {
    g.clearRect(0, 0, 640, 160);
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
    g.fillStyle = '#f7f4ee'; rr(g, 8, 8, 624, 138, 34); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = col; rr(g, 26, 28, 98, 98, 24); g.fill();
    g.fillStyle = '#fff'; g.font = '900 60px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(who[0], 75, 80);
    g.textAlign = 'left'; g.fillStyle = col; g.font = '900 28px Nunito, system-ui, sans-serif'; g.fillText(who, 144, 52);
    g.fillStyle = '#231a1a'; g.font = '800 36px Nunito, system-ui, sans-serif'; g.fillText(text, 144, 98, 470);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function iconTex(i: number) {
  const [col, ch] = ICONS[i % ICONS.length];
  const t = canvasTex(160, 160, (g) => {
    g.clearRect(0, 0, 160, 160);
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.shadowOffsetY = 4;
    g.fillStyle = col; rr(g, 12, 16, 128, 128, 34); g.fill(); g.shadowColor = 'transparent';
    const gr = g.createLinearGradient(0, 16, 0, 144); gr.addColorStop(0, 'rgba(255,255,255,.3)'); gr.addColorStop(0.6, 'rgba(255,255,255,0)'); g.fillStyle = gr; rr(g, 12, 16, 128, 128, 34); g.fill();
    g.fillStyle = '#fff'; g.font = '900 84px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 76, 84);
    g.fillStyle = '#e8352f'; g.beginPath(); g.arc(132, 28, 24, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 30px Nunito, system-ui, sans-serif'; g.fillText(String(1 + (i * 7) % 9), 132, 30);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function barTex() {
  const t = canvasTex(1024, 64, (g) => {
    g.clearRect(0, 0, 1024, 64);
    g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
    g.fillStyle = '#ffd23f'; rr(g, 6, 12, 1012, 36, 18); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = '#231a1a'; g.font = '900 24px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let x = 128; x < 1024; x += 256) g.fillText('▼  SWIPE  ▼', x, 31);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

const CSS = `
#ph { position:fixed; inset:0; z-index:40; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; font-family:var(--slab); }
#ph.off { display:none; }
html.phone #lvSheet { display:none; }
#ph .score { position:absolute; left:0; right:0; top:calc(16px + env(safe-area-inset-top)); text-align:center; font:400 clamp(48px,14vw,72px)/1 var(--slab); color:#fff; -webkit-text-stroke:4px #14122a; paint-order:stroke; text-shadow:0 5px 0 #14122a; pointer-events:none; }
#ph .quit { all:unset; cursor:pointer; position:absolute; left:12px; top:calc(12px + env(safe-area-inset-top)); width:44px; height:44px; display:flex; align-items:center; justify-content:center; color:#fff; font:400 22px/1 system-ui; background:rgba(0,0,0,.3); border-radius:22px; z-index:2; }
#ph .ready { position:absolute; left:50%; top:calc(84px + env(safe-area-inset-top)); transform:translateX(-50%); text-align:center; width:min(90vw,420px); pointer-events:none; transition:opacity .2s; }
#ph .ready.hide { opacity:0; }
#ph .ready .tag { display:inline-block; background:#c8352f; color:#fff; font:400 13px/1 var(--type); letter-spacing:.26em; padding:6px 10px 5px 13px; transform:rotate(-2deg) translateY(10px); position:relative; z-index:1; }
#ph .ready h2 { margin:0; background:#231a1a; color:#fbf8f0; font:400 clamp(30px,9vw,44px)/1.02 var(--slab); padding:16px 16px 13px; border:3px solid #fbf8f0; box-shadow:0 6px 0 rgba(0,0,0,.3); transform:rotate(-1.5deg); }
#ph .ready .mom { display:inline-block; margin:14px 0 0; background:#fbf8f0; color:#231a1a; border-radius:10px; padding:8px 12px; font:400 15px/1.35 var(--type); text-align:left; box-shadow:0 3px 0 rgba(0,0,0,.25); }
#ph .ready .mom b { font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-right:6px; }
#ph .hint { position:absolute; left:0; right:0; bottom:calc(60px + env(safe-area-inset-bottom)); text-align:center; color:#fff; font:400 17px/1.3 var(--type); letter-spacing:.14em; text-shadow:0 1px 3px rgba(0,0,0,.9); animation:phPulse 1s ease-in-out infinite alternate; pointer-events:none; transition:opacity .2s; }
#ph .hint.hide { opacity:0; animation:none; }
@keyframes phPulse { to { opacity:.45; } }
#ph .over { position:absolute; left:50%; top:20%; width:min(82vw,330px); transform:translate(-50%,0) rotate(-2deg) scale(0); background:#fbf8f0; border-radius:12px; padding:14px 16px 14px; text-align:center; box-shadow:0 10px 0 rgba(0,0,0,.25), 0 14px 40px rgba(0,0,0,.4); transition:transform .3s cubic-bezier(.2,1.4,.4,1); pointer-events:none; }
#ph .over.on { transform:translate(-50%,0) rotate(-2deg) scale(1); }
#ph .over .k { font:400 12px/1 var(--type); color:#c8352f; letter-spacing:.22em; }
#ph .over .n { font:400 72px/1 var(--slab); color:#231a1a; margin:6px 0 0; }
#ph .over .b { font:400 15px/1 var(--type); color:#7a6a5a; letter-spacing:.12em; margin-top:4px; }
#ph .over .b.new { color:#2f8a4f; }
#ph .over .q { margin-top:12px; font:400 17px/1.25 var(--type); color:#231a1a; border-top:2px dashed #d9cfbd; padding-top:10px; }
#ph .over .q b { display:block; font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-bottom:4px; }
#ph .over .t { margin-top:12px; font:400 16px/1 var(--type); letter-spacing:.18em; color:#231a1a; opacity:0; transition:opacity .2s; }
#ph .over .t.on { opacity:1; animation:phPulse 0.8s ease-in-out infinite alternate; }
#ph .say { position:absolute; max-width:min(60vw,220px); background:#fbf8f0; color:#231a1a; border-radius:12px; padding:7px 11px 8px; font:400 15px/1.2 var(--type); box-shadow:0 4px 0 rgba(0,0,0,.25); transform:translate(-50%,-100%); opacity:0; transition:opacity .12s; pointer-events:none; }
#ph .say.on { opacity:1; }
#ph .flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; }
#ph .flash.on { animation:phFlash .2s ease-out; }
@keyframes phFlash { from { opacity:.5; } to { opacity:0; } }
`;
function ensureCss() { if (document.getElementById('phoneCss')) return; const st = document.createElement('style'); st.id = 'phoneCss'; st.textContent = CSS; document.head.appendChild(st); }

type Phase = 'ready' | 'hang' | 'jump' | 'fall' | 'wiped' | 'over' | 'out';
interface Thing { m: THREE.Mesh; x: number; y: number; w: number; h: number; v: number; counted: boolean; kind: 'note' | 'icon' | 'bar' }
interface Mark { m: THREE.Mesh; t: number; life: number; kind: 'ring' | 'fog' | 'wave' | 'smear' }

export class PhonePlunge {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  private hold = new THREE.Group();
  private dad: CastHero | null = null;
  private cup = makeCup();
  private handle: THREE.Mesh;
  private gauge: THREE.Mesh; private gaugeMat: THREE.MeshBasicMaterial;
  private wall: THREE.Mesh; private grid: THREE.Mesh; private glass: THREE.Mesh;
  private layer = new THREE.Group();
  private ghost = new THREE.Mesh(new THREE.RingGeometry(CUP * 0.7, CUP * 0.82, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
  private things: Thing[] = []; private marks: Mark[] = [];
  private noteT: THREE.Texture[] = []; private iconT: THREE.Texture[] = []; private barT: THREE.Texture | null = null;
  private ringT = ringTex(); private fogT = fogTex();
  private el: HTMLElement; private ui: Record<string, HTMLElement> = {};
  private phase: Phase = 'out'; private t = 0; private acc = 0; private time = 0;
  private x = 0; private y = 0; private z = 0; private vy = 0; private vx = 0; private tilt = 0;
  private ax = 0; private ay = 0; private th = 0; private w = 0; private grip = 0;
  private jump = { t: 0, dur: 0.3, x0: 0, y0: 0, x1: 0, y1: 0, cx: 0, cy: 0, from: new THREE.Vector3(), fromQ: new THREE.Quaternion(), ok: true };
  private next: { pop: boolean; x: number; y: number } | null = null;
  private squash = 0; private squashV = 0; private peelSq = 0; private smooshT = -1;
  private spawnT = 0; private nNote = 0; private nIcon = 0; private lastSide = 0;
  private gw = 4; private gh = 8;      // half the screen, measured on the glass
  private camPunch = 0; private shake = 0; private hitStop = 0;
  private score = 0; private save = load(); private line = '';
  private wipeV = 0; private smearT = 0;
  private cur: Ov = {}; private target: Ov = HANG; private poseK = 12;
  active = false;

  constructor(private host: PhoneHost) {
    ensureCss();
    this.scene.environment = host.env; this.scene.environmentIntensity = 0.55;
    this.scene.background = new THREE.Color(0x16233f);
    this.scene.add(new THREE.HemisphereLight(0xe8eeff, 0x4a3a5c, 1.3));
    const key = new THREE.DirectionalLight(0xfff1dc, 1.6); key.position.set(-4, 8, 10); this.scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xbfd0ff, 0.5); fill.position.set(6, -2, 8); this.scene.add(fill, fill.target);
    this.cam.layers.enableAll();
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: wallTex(), toneMapped: false })); this.wall.position.z = -14; this.scene.add(this.wall);
    const gT = gridTex(); gT.repeat.set(1, 2);
    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gT, transparent: true, depthWrite: false, toneMapped: false })); this.grid.position.z = -9; this.scene.add(this.grid);
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glassTex(), transparent: true, depthWrite: false, opacity: 0.3, toneMapped: false })); this.glass.position.z = GZ; this.glass.renderOrder = 5; this.scene.add(this.glass);
    this.scene.add(this.layer); this.ghost.renderOrder = 7; this.ghost.visible = false; this.scene.add(this.ghost);
    this.handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 12), mat(0xc4945c, 0.6));
    this.scene.add(this.cup, this.handle, this.hold);
    this.gaugeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    this.gauge = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.7, 40), this.gaugeMat); this.gauge.renderOrder = 7; this.scene.add(this.gauge);

    const el = document.createElement('div'); el.id = 'ph'; el.className = 'off';
    el.innerHTML = `<div class="flash"></div><button class="quit" aria-label="Go home">✕</button>
      <div class="score">0</div>
      <div class="ready"><span class="tag">PLUNGER TEST 2</span><h2>SCREEN TIME</h2><div class="mom"><b>MOM</b> Get off your phone.<br><b>DAD</b> I’m trying.</div></div>
      <div class="hint">FLICK TO FLY<br>TAP TO POP OUT</div>
      <div class="over"><div class="k">THINGS DODGED</div><div class="n">0</div><div class="b">BEST 0</div><div class="q"><b>DAD</b><span></span></div><div class="t">TAP TO GO AGAIN</div></div>
      <div class="say"></div>`;
    document.documentElement.appendChild(el); this.el = el;
    for (const k of ['flash', 'quit', 'score', 'ready', 'hint', 'over', 'say']) this.ui[k] = el.querySelector('.' + k) as HTMLElement;
    this.ui.quit.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.ui.quit.addEventListener('click', (e) => { e.stopPropagation(); if (this.active) this.finish(); });
    // one thumb: a flick sends him that way (a longer flick = farther, up to MAXD), a plain tap pops him straight out of the glass and back
    el.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; e.preventDefault(); this.host.audio.unlock(); this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY }; });
    el.addEventListener('pointermove', (e) => { const d = this.drag; if (!d || d.id !== e.pointerId) return; d.cx = e.clientX; d.cy = e.clientY; if (this.flickLen(d) >= MAXD / FLICK) this.release(); });
    const up = (e: PointerEvent) => { const d = this.drag; if (!d || d.id !== e.pointerId) return; d.cx = e.clientX; d.cy = e.clientY; this.release(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { this.drag = null; });
    window.addEventListener('keydown', (e) => { if (this.active && e.code === 'Escape') this.finish(); }, true);
  }

  // ---------------------------------------------------------------- start and stop
  start(dad: CastHero) {
    this.dad = dad; this.active = true;
    dad.root.position.set(0, 0, 0); dad.root.rotation.set(0, 0, 0); dad.root.scale.setScalar(1); dad.root.visible = true;
    dad.ov = null; dad.ovW = 1; dad.tip = 0; dad.flop = 0; dad.tuck = 0; dad.dangle = 0; dad.seat = ''; dad.spin = 0; dad.twirl = 0; dad.lean = 0;
    dad.airVy = null; dad.soft = false; dad.crouchOv = null; dad.idle = true; dad.eyeShut = null; dad.squashOv = null; dad.sip = 0; dad.hang = 0;
    dad.play('idle', 0);
    if (dad.can) dad.can.visible = false;
    this.hold.add(dad.root);
    this.el.classList.remove('off'); document.documentElement.classList.add('phone');
    this.save = load();
    if (!this.noteT.length) { for (let i = 0; i < NOTES.length; i++) this.noteT.push(noteTex(i)); for (let i = 0; i < ICONS.length; i++) this.iconT.push(iconTex(i)); this.barT = barTex(); }
    this.measure();
    this.reset();
  }
  private finish() {
    if (!this.active) return;
    this.active = false; this.phase = 'out';
    const dad = this.dad!; dad.ov = null; dad.ovW = 1; dad.eyeShut = null; dad.nodes.Head?.scale.setScalar(1); if (dad.can) dad.can.visible = true;
    this.el.classList.add('off'); document.documentElement.classList.remove('phone');
    this.host.done();
  }
  private reset() {
    for (const k of this.things) this.layer.remove(k.m); this.things = [];
    for (const k of this.marks) this.layer.remove(k.m); this.marks = [];
    this.ax = 0; this.ay = -1; this.th = -0.3; this.w = 0; this.grip = 0; this.z = 0; this.vy = 0; this.vx = 0; this.tilt = 0;
    this.score = 0; this.time = 0; this.spawnT = 1.6; this.next = null; this.hitStop = 0; this.shake = 0; this.smooshT = -1; this.squash = 0; this.squashV = 0;
    this.ui.score.textContent = '0'; this.ui.score.style.opacity = '0';
    this.ui.ready.classList.remove('hide'); this.ui.hint.classList.remove('hide');
    this.ui.over.classList.remove('on'); (this.ui.over.querySelector('.t') as HTMLElement).classList.remove('on');
    this.ui.say.classList.remove('on');
    if (this.dad) { this.dad.eyeShut = null; this.dad.nodes.Head?.scale.setScalar(1); }
    this.hold.rotation.set(0, 0, 0);
    this.target = HANG; this.cur = { ...HANG };
    this.swing(0);
    this.go('ready');
  }
  private go(p: Phase) { this.phase = p; this.t = 0; }

  // ---------------------------------------------------------------- flicks and taps
  private drag: { id: number; x: number; y: number; cx: number; cy: number } | null = null;
  /** the drag so far, measured on the glass */
  private flickVec(d: { x: number; y: number; cx: number; cy: number }) { const r = this.host.renderer.domElement.getBoundingClientRect(); return { x: (d.cx - d.x) / r.width * 2 * this.gw, y: -(d.cy - d.y) / r.height * 2 * this.gh }; }
  private flickLen(d: { x: number; y: number; cx: number; cy: number }) { const v = this.flickVec(d); return Math.hypot(v.x, v.y); }
  /** where a flick would put the cup: from where the cup is now, the way of the flick, farther for a longer one */
  private aim(v: { x: number; y: number }) {
    const len = Math.hypot(v.x, v.y), dist = Math.min(MAXD, Math.max(MIND, len * FLICK));
    const bx = this.phase === 'fall' || this.phase === 'jump' ? this.x : this.ax, by = this.phase === 'fall' || this.phase === 'jump' ? this.y + L : this.ay;
    return { x: bx + v.x / len * dist, y: by + v.y / len * dist };
  }
  private release() {
    const d = this.drag; this.drag = null; if (!d || !this.active) return;
    if (this.phase === 'over') { if (this.t > 0.45) { this.host.audio.click(); this.reset(); } return; }
    const v = this.flickVec(d), len = Math.hypot(v.x, v.y);
    const act = len < TAP_MAX ? { pop: true, x: 0, y: 0 } : { pop: false, ...this.aim(v) };
    if (this.phase === 'ready') {
      this.ui.ready.classList.add('hide'); this.ui.hint.classList.add('hide'); this.ui.score.style.opacity = '1';
      this.save.plays++; store(this.save); this.time = 0;
      this.act(act); return;
    }
    if ((this.phase === 'hang' && this.t > 0.05) || this.phase === 'fall') { this.act(act); return; }
    if (this.phase === 'hang' || this.phase === 'jump') this.next = act;   // a flick a moment early still counts
  }
  private act(a: { pop: boolean; x: number; y: number }) {
    if (a.pop) { if (this.phase === 'fall') this.jumpTo(this.x, this.y + L + 0.6); else this.jumpTo(this.ax, this.ay, POP); }
    else this.jumpTo(a.x, a.y);
  }
  /** screen point -> the spot on the glass */
  private toGlass(cx: number, cy: number) {
    const r = this.host.renderer.domElement.getBoundingClientRect();
    return { x: ((cx - r.left) / r.width * 2 - 1) * this.gw, y: -((cy - r.top) / r.height * 2 - 1) * this.gh };
  }
  private tapAt(cx: number, cy: number) {
    if (!this.active) return;
    this.host.audio.unlock();
    if (this.phase === 'over') { if (this.t > 0.45) { this.host.audio.click(); this.reset(); } return; }
    const p = this.toGlass(cx, cy);
    if (this.phase === 'ready') {
      this.ui.ready.classList.add('hide'); this.ui.hint.classList.add('hide'); this.ui.score.style.opacity = '1';
      this.save.plays++; store(this.save); this.time = 0;
      this.jumpTo(p.x, p.y); return;
    }
    if ((this.phase === 'hang' && this.t > 0.05) || this.phase === 'fall') { this.jumpTo(p.x, p.y); return; }
    if (this.phase === 'hang' || this.phase === 'jump') this.next = { pop: false, ...p };
  }
  /** shove off the glass, fly (off it), and bring the cup down on that spot */
  private jumpTo(tx: number, ty: number, dur = 0) {
    const j = this.jump;
    tx = THREE.MathUtils.clamp(tx, -this.gw + 0.6, this.gw - 0.6); ty = THREE.MathUtils.clamp(ty, -this.gh + L + 1.2, this.gh - 1.4);
    if (this.phase === 'hang' || this.phase === 'ready') { this.host.audio.popOff(true); this.addMark('ring', this.ax, this.ay); }
    j.t = 0; j.x0 = this.x; j.y0 = this.y; j.cx = tx; j.cy = ty; j.x1 = tx; j.y1 = ty - L;
    const d = Math.hypot(j.x1 - j.x0, j.y1 - j.y0);
    j.dur = dur || 0.26 + Math.min(0.2, d * 0.03);
    j.from.copy(this.cup.position); j.fromQ.copy(this.cup.quaternion);
    this.target = PUSH; this.poseK = 30; this.smooshT = -1; this.next = null;
    this.go('jump');
  }
  private land() {
    const j = this.jump;
    // the spot is taken: the cup bounces off whatever is there and he drops
    const hit = this.things.find((k) => this.overlap(k, j.cx, j.cy, CUP * 0.5));
    this.x = j.x1; this.y = j.y1;
    if (hit) {
      this.host.audio.thonk(); this.host.vibrate(25); this.shake = 0.15; this.say('Taken.', 0.7);
      this.vy = 1.5; this.vx = (j.x1 - j.x0) * 0.6; this.target = FLY; this.poseK = 10; this.go('fall'); return;
    }
    this.ax = j.cx; this.ay = j.cy;
    // he swings in under the cup the way he was going
    const dx = j.x1 - j.x0;
    this.th = THREE.MathUtils.clamp(-dx * 0.16, -0.75, 0.75); this.w = THREE.MathUtils.clamp(dx * 0.8, -5, 5);
    this.grip = 0; this.squash = 1; this.squashV = 0; this.camPunch = 1; this.shake = 0.07; this.peelSq = 0;
    this.host.audio.plungeOn(0.6); this.host.vibrate(18);
    this.addMark('wave', this.ax, this.ay);
    if (Math.random() < 0.14) this.smooshT = 0;
    this.target = SLAM; this.poseK = 30;
    this.swing(0);
    this.go('hang');
  }
  private letGo() {
    this.host.audio.popOff(false); this.addMark('ring', this.ax, this.ay);
    this.vx = L * this.w * Math.cos(this.th) * 0.5; this.vy = 0; this.target = FLY; this.poseK = 10; this.smooshT = -1;
    this.say('Nope.', 0.6);
    this.go('fall');
  }

  // ---------------------------------------------------------------- the frame
  private measure() {
    const c = this.host.renderer.domElement, w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight, a = w / h;
    const vf = THREE.MathUtils.degToRad(this.cam.fov), dist = VIEW_H / 2 / Math.tan(vf / 2);
    this.cam.aspect = a; this.cam.updateProjectionMatrix();
    this.gh = (dist - GZ) * Math.tan(vf / 2); this.gw = this.gh * a;
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0, sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const punch = this.camPunch * this.camPunch * 0.6;
    this.cam.position.set(sx, sy, dist - punch); this.cam.lookAt(sx, sy, 0);
    const fit = (m: THREE.Mesh, z: number, k = 1.08) => { const hh = (dist - z) * Math.tan(vf / 2); m.scale.set(hh * a * 2 * k, hh * 2 * k, 1); };
    fit(this.wall, -14); fit(this.grid, -9, 1.0); fit(this.glass, GZ, 1.0);
  }
  render() { this.host.renderer.render(this.scene, this.cam); }
  private scr(v: THREE.Vector3) { const r = this.host.renderer.domElement.getBoundingClientRect(), p = v.clone().project(this.cam); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; }

  update(dt: number) {
    if (!this.active || !this.dad) return;
    this.shake = Math.max(0, this.shake - dt * 1.6); this.camPunch = Math.max(0, this.camPunch - dt * 6);
    this.measure();
    if (this.hitStop > 0) { this.hitStop -= dt; this.place(0); return; }
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= STEP) { this.acc -= STEP; this.step(STEP); }
    this.place(dt);
  }
  private speed() { return 6.5 + 7.5 * Math.min(1, this.time / 55); }
  private step(dt: number) {
    this.t += dt;
    this.squashV += (-this.squash * 420 - this.squashV * 16) * dt; this.squash += this.squashV * dt;
    if (this.smooshT >= 0) this.smooshT += dt;
    const playing = this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall';
    if (playing) { this.time += dt; this.spawnStep(dt); }
    // everything on the glass slides down
    for (let i = this.things.length - 1; i >= 0; i--) {
      const k = this.things[i]; if (this.phase !== 'ready') k.y -= k.v * dt; k.m.position.y = k.y;
      if (playing && !k.counted && k.y + k.h / 2 < -this.gh) { k.counted = true; this.score++; this.ui.score.textContent = String(this.score); }
      if (k.y < -this.gh - 3) { this.layer.remove(k.m); this.things.splice(i, 1); }
    }
    switch (this.phase) {
      case 'ready': this.swing(dt, 0.6); if (Math.abs(this.w) < 0.25 && Math.abs(this.th) < 0.1) this.w = 0.7; break;
      case 'hang': {
        this.swing(dt, 1);
        this.grip += dt; const u = this.grip / GRIP;
        if (u > 0.45) { this.peelSq -= dt; if (this.peelSq <= 0) { this.host.audio.rubberSqueak(u); this.peelSq = THREE.MathUtils.lerp(0.3, 0.08, (u - 0.45) / 0.55); } }
        if (this.t > 0.14 && this.target === SLAM) { this.target = HANG; this.poseK = 10; }
        if (this.hitNow()) { this.wipe(); return; }
        if (this.next && this.t > 0.05) { const n = this.next; this.next = null; this.act(n); break; }
        if (u >= 1) this.letGo();
        break;
      }
      case 'jump': {
        const j = this.jump; j.t += dt; const u = Math.min(1, j.t / j.dur), e = u * u * (3 - 2 * u);
        this.x = j.x0 + (j.x1 - j.x0) * e; this.y = j.y0 + (j.y1 - j.y0) * e + Math.sin(Math.PI * u) * 0.5;
        this.z = -JUMP_Z * Math.sin(Math.PI * u);
        if (u > 0.3 && this.target === PUSH) { this.target = FLY; this.poseK = 14; }
        if (u > 0.68 && this.target !== STAB) { this.target = STAB; this.poseK = 40; }
        if (u >= 1) { this.z = 0; this.land(); }
        break;
      }
      case 'fall': {
        this.vy -= G * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.vx *= 1 - dt * 2;
        this.z += (-1.3 - this.z) * Math.min(1, dt * 6);
        if (this.y < -this.gh - 2.5) { this.host.audio.fall?.(); this.end(); }
        break;
      }
      case 'wiped': {
        // plastered on the glass, sliding down it face first
        this.wipeV += 26 * dt; this.y -= this.wipeV * dt; this.ay = this.y + L;
        this.smearT -= dt; if (this.smearT <= 0) { this.smearT = 0.05; this.addMark('smear', this.x, this.y + 1.1); }
        if (this.t > 0.12 && this.t - dt <= 0.12) this.host.audio.smoosh();
        if (this.y < -this.gh - 2.5) this.end();
        break;
      }
      case 'over': if (this.t > 0.45) (this.ui.over.querySelector('.t') as HTMLElement).classList.add('on'); break;
    }
    this.markStep(dt);
  }
  private swing(dt: number, k = 1) {
    this.w += -(G * 0.8 * k / L) * Math.sin(this.th) * dt; this.w *= 1 - dt * 0.3; this.th += this.w * dt;
    this.th = THREE.MathUtils.clamp(this.th, -1.2, 1.2);
    this.x = this.ax + L * Math.sin(this.th); this.y = this.ay - L * Math.cos(this.th);
  }

  // ---------------------------------------------------------------- things coming down the screen
  private addThing(kind: Thing['kind'], x: number, w: number, h: number, tex: THREE.Texture, dy = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    const y = this.gh + h / 2 + 0.5 + dy; m.position.set(x, y, GZ - 0.02); m.renderOrder = 4; this.layer.add(m);
    // the picture has a soft edge and a shadow: the part that hits is a bit smaller
    this.things.push({ m, x, y, w: w * 0.92, h: h * 0.72, v: this.speed(), counted: false, kind });
  }
  private spawnStep(dt: number) {
    this.spawnT -= dt; if (this.spawnT > 0) return;
    const d = Math.min(1, this.time / 55), W = this.gw * 2;
    this.spawnT = THREE.MathUtils.lerp(1.05, 0.5, d) * (0.85 + Math.random() * 0.3);
    const r = Math.random();
    if (this.time > 9 && r < 0.16) {
      // a bar right across: nowhere to hide on the glass, be off it when it gets to you
      this.addThing('bar', 0, W * 1.02, 0.62, this.barT!); this.spawnT += 0.25; return;
    }
    if (r < 0.6) {
      // a notification: over half the screen wide, hard left, hard right or (later) the middle
      const w = Math.min(W * 0.66, 6.2), h = w * 0.25;
      let side = Math.random() < 0.5 ? -1 : 1; if (side === this.lastSide && Math.random() < 0.6) side = -side; if (d > 0.3 && Math.random() < 0.2) side = 0; this.lastSide = side;
      this.addThing('note', side * (W / 2 - w / 2 - 0.1), w, h, this.noteT[this.nNote++ % this.noteT.length]); return;
    }
    // app icons: two or three, each in its own column
    const cols = 4, cw = W / cols, n = 2 + (d > 0.4 && Math.random() < 0.5 ? 1 : 0), used = new Set<number>();
    for (let i = 0; i < n; i++) { let c = Math.floor(Math.random() * cols); while (used.has(c)) c = (c + 1) % cols; used.add(c); this.addThing('icon', -W / 2 + cw * (c + 0.5), 1.5, 1.5, this.iconT[this.nIcon++ % this.iconT.length], Math.random() * 2.5); }
  }
  private overlap(k: Thing, cx: number, cy: number, r: number) {
    const nx = THREE.MathUtils.clamp(cx, k.x - k.w / 2, k.x + k.w / 2), ny = THREE.MathUtils.clamp(cy, k.y - k.h / 2, k.y + k.h / 2);
    return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
  }
  /** stuck on the glass: does anything touch the cup, his head or his body? (his legs get a pass) */
  private hitNow() {
    const sx = Math.sin(this.th), cy = Math.cos(this.th);
    // the cup and his head and chest count; his swinging hips and legs get a pass, so a big swing never feels like a cheap hit
    const pts: [number, number, number][] = [[this.ax, this.ay, CUP * 0.42], [this.ax + sx * L * 0.6, this.ay - cy * L * 0.6, 0.3]];
    return this.things.some((k) => pts.some(([px, py, r]) => this.overlap(k, px, py, r)));
  }
  private wipe() {
    this.go('wiped'); this.hitStop = 0.12; this.shake = 0.4; this.wipeV = this.speed() * 0.7; this.smearT = 0;
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.host.audio.oof(); this.host.audio.clunk(); this.host.vibrate(70);
    this.dad!.eyeShut = 0.3; this.target = { ...HANG, UpperArm_L: [0.2, 0, 2.0], UpperArm_R: [0.2, 0, -2.0], UpperLeg_L: [0, 0, 0.5], UpperLeg_R: [0, 0, -0.5] }; this.poseK = 30;
    this.ui.score.style.opacity = '0.35'; this.ui.say.classList.remove('on');
  }
  private end() {
    this.line = LINES[Math.floor(Math.random() * LINES.length)];
    const nb = this.score > this.save.best; if (nb) { this.save.best = this.score; store(this.save); }
    (this.ui.over.querySelector('.n') as HTMLElement).textContent = String(this.score);
    const b = this.ui.over.querySelector('.b') as HTMLElement; b.textContent = nb && this.score > 0 ? 'NEW BEST!' : `BEST ${this.save.best}`; b.classList.toggle('new', nb && this.score > 0);
    (this.ui.over.querySelector('.q span') as HTMLElement).textContent = this.line;
    this.ui.over.classList.add('on'); this.ui.score.style.opacity = '0';
    if (nb && this.score > 0) this.host.audio.magic();
    this.go('over');
  }

  private addMark(kind: Mark['kind'], x: number, y: number) {
    const mm = new THREE.MeshBasicMaterial({ map: kind === 'fog' || kind === 'smear' ? this.fogT : this.ringT, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.6 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mm);
    m.scale.setScalar(kind === 'ring' ? CUP * 1.35 : kind === 'smear' ? 0.9 : 0.9); m.position.set(x, y, GZ + 0.012); m.renderOrder = 6; this.layer.add(m);
    this.marks.push({ m, t: 0, life: kind === 'ring' ? 3.5 : kind === 'wave' ? 0.28 : kind === 'smear' ? 2.2 : 2.2, kind });
  }
  private markStep(dt: number) {
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const k = this.marks[i]; k.t += dt; const u = k.t / k.life; const mm = k.m.material as THREE.MeshBasicMaterial;
      if (k.kind === 'wave') { k.m.scale.setScalar(CUP * (1.3 + u * 2.4)); mm.opacity = 0.9 * (1 - u); }
      else mm.opacity = (k.kind === 'ring' ? 0.5 : 0.7) * Math.max(0, 1 - u * u);
      if (u >= 1) { this.layer.remove(k.m); this.marks.splice(i, 1); }
    }
  }

  // ---------------------------------------------------------------- Dad and the plunger on screen
  private place(dt: number) {
    const dad = this.dad!;
    const hanging = this.phase === 'hang' || this.phase === 'ready', wiped = this.phase === 'wiped';
    let tilt = hanging ? this.th : wiped ? this.tilt * 0.9 : THREE.MathUtils.clamp(this.phase === 'jump' ? -(this.jump.x1 - this.jump.x0) * 0.06 : -this.vx * 0.05, -0.6, 0.6);
    if (!hanging) tilt = this.tilt + (tilt - this.tilt) * Math.min(1, dt * 8);
    this.tilt = tilt;
    let z = this.z;
    const face = GZ - 0.42;
    if (hanging && this.smooshT >= 0) {
      const s = this.smooshT; z = s < 0.07 ? (s / 0.07) * face : s < 0.45 ? face : Math.max(0, face * (1 - (s - 0.45) / 0.2));
      if (s > 0.06 && s - dt <= 0.06) { this.host.audio.smoosh(); const v = new THREE.Vector3(); dad.nodes.Head?.getWorldPosition(v); this.addMark('fog', v.x, v.y); if (Math.random() < 0.5) this.say(['…hi.', 'Hi.', 'Clean your screen.'][Math.floor(Math.random() * 3)], 0.7); }
      if (s > 0.7) this.smooshT = -1;
    }
    if (wiped) z = face;
    this.hold.position.set(this.x, this.y, z);
    this.hold.rotation.z = tilt;
    this.hold.rotation.y += ((hanging || wiped ? 0.1 : this.phase === 'jump' ? Math.sign(this.jump.x1 - this.jump.x0 || 1) * 0.5 : 0.3) - this.hold.rotation.y) * Math.min(1, dt * 8);
    const head = dad.nodes.Head; if (head) { const sm = wiped || (hanging && this.smooshT > 0.06 && this.smooshT < 0.5) ? 1 : 0; const want = sm ? 0.72 : 1; const cur = head.scale.z + (want - head.scale.z) * Math.min(1, dt * 30); head.scale.set(1 + (1 - cur) * 0.5, 1 + (1 - cur) * 0.3, cur); }
    const k = Math.min(1, dt * this.poseK);
    const o: Ov = {};
    for (const b of new Set([...Object.keys(this.cur), ...Object.keys(this.target)])) {
      const a = this.cur[b] ?? [0, 0, 0], t = this.target[b] ?? [0, 0, 0];
      o[b] = [a[0] + (t[0] - a[0]) * k, a[1] + (t[1] - a[1]) * k, a[2] + (t[2] - a[2]) * k];
    }
    this.cur = o;
    const f: Ov = {}; for (const b in o) f[b] = o[b].slice() as [number, number, number];
    if (hanging) { const lag = -this.w * 0.2; for (const b of ['UpperLeg_L', 'UpperLeg_R']) if (f[b]) f[b][0] += lag; if (f.UpperLeg_L) f.UpperLeg_L[2] += this.w * 0.06; if (f.UpperLeg_R) f.UpperLeg_R[2] += this.w * 0.06; }
    if (this.phase === 'fall' || (this.phase === 'jump' && this.target === FLY)) {
      const w1 = Math.sin(this.t * 22), w2 = Math.sin(this.t * 17 + 1), a = this.phase === 'fall' ? 1 : 0.5;
      for (const [b, ax, v] of [['UpperArm_L', 2, 0.5 * w1], ['LowerArm_L', 0, 0.5 * w2], ['UpperLeg_L', 0, 0.6 * w2], ['UpperLeg_R', 0, -0.6 * w1], ['LowerLeg_L', 0, 0.3 + 0.4 * w1], ['LowerLeg_R', 0, 0.3 + 0.4 * w2]] as [string, number, number][]) { if (!f[b]) f[b] = [0, 0, 0]; f[b][ax] += v * a; }
    }
    dad.ov = f; dad.ovW = 1;
    dad.update(dt);
    const hp = new THREE.Vector3();
    if (dad.nodes.Hips) { dad.nodes.Hips.getWorldPosition(hp); this.hold.worldToLocal(hp); dad.root.position.sub(hp); }
    this.hold.updateMatrixWorld(true);
    this.placePlunger();
    // while the thumb is dragging: a ghost ring where the cup would land
    const dg = this.drag, lv = dg ? this.flickVec(dg) : null;
    if (dg && lv && Math.hypot(lv.x, lv.y) >= TAP_MAX && this.phase !== 'over' && this.phase !== 'wiped') { const a = this.aim(lv); this.ghost.visible = true; this.ghost.position.set(THREE.MathUtils.clamp(a.x, -this.gw + 0.6, this.gw - 0.6), THREE.MathUtils.clamp(a.y, -this.gh + L + 1.2, this.gh - 1.4), GZ + 0.02); } else this.ghost.visible = false;
    this.placeSay();
  }
  private placePlunger() {
    const d = this.dad!, H = new THREE.Vector3(), b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
    const two = this.phase === 'hang' || this.phase === 'ready' || this.phase === 'wiped' || (this.phase === 'jump' && this.target === STAB);
    if (d.nodes.Hand_R) d.nodes.Hand_R.getWorldPosition(H); else this.hold.getWorldPosition(H);
    if (two && d.nodes.Hand_L) { d.nodes.Hand_L.getWorldPosition(b); H.add(b).multiplyScalar(0.5); }
    const at = new THREE.Vector3(), q = new THREE.Quaternion();
    const carry = () => { const up = new THREE.Vector3(Math.sin(this.tilt) * -0.5 + 0.2, 0.7, 0.7).normalize(); at.copy(H).addScaledVector(up, 1.25); q.setFromUnitVectors(Z, up); };
    this.gauge.visible = false;
    if (this.phase === 'hang' || this.phase === 'ready' || this.phase === 'wiped') {
      at.set(this.ax, this.ay, GZ - 0.07);
      const u = this.phase === 'hang' ? Math.min(1, this.grip / GRIP) : 0, peel = u > 0.4 ? (u - 0.4) / 0.6 : 0;
      q.setFromEuler(new THREE.Euler(-peel * 0.32 + Math.sin(this.t * 40) * peel * 0.04, peel * 0.18, 0)); at.z -= peel * 0.1;
      const sq = THREE.MathUtils.clamp(this.squash, -0.6, 1);
      this.cup.scale.set(CUP * (1.1 + sq * 0.4), CUP * (1.1 + sq * 0.4), CUP * Math.max(0.3, 0.7 - sq * 0.45));
      if (this.phase === 'hang') {
        const left = 1 - u; this.gauge.visible = true; this.gauge.geometry.dispose(); this.gauge.geometry = new THREE.RingGeometry(CUP * 0.95, CUP * 1.12, 40, 1, Math.PI / 2, Math.PI * 2 * Math.max(0.001, left));
        this.gauge.position.set(this.ax, this.ay, GZ + 0.03);
        this.gaugeMat.color.setHex(left > 0.45 ? 0xffffff : left > 0.2 ? 0xf2c14e : 0xe8452f); this.gaugeMat.opacity = left > 0.2 ? 0.9 : 0.6 + 0.35 * Math.sin(this.t * 30);
      }
    } else {
      this.cup.scale.setScalar(CUP);
      carry();
      if (this.phase === 'jump') {
        // the last part of the jump: the cup comes at the glass, at your thumb
        const j = this.jump, u = Math.min(1, j.t / j.dur), e = THREE.MathUtils.smoothstep(u, 0.62, 1);
        if (e > 0) { at.lerp(new THREE.Vector3(j.cx, j.cy, GZ - 0.07), e * e); q.slerp(new THREE.Quaternion(), e * e); }
      }
    }
    this.cup.position.copy(at); this.cup.quaternion.copy(q);
    const back = new THREE.Vector3(0, 0, -0.62).applyQuaternion(q).multiply(this.cup.scale).add(at);
    const dd = back.clone().sub(H), len = Math.max(0.01, dd.length());
    this.handle.position.copy(H).addScaledVector(dd, 0.5);
    this.handle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize());
    this.handle.scale.set(1, len, 1);
  }
  private sayT = 0;
  private say(text: string, secs: number) { const s = this.ui.say; s.textContent = text; s.classList.add('on'); this.placeSay(); const my = ++this.sayT; setTimeout(() => { if (this.sayT === my) s.classList.remove('on'); }, secs * 1000); }
  private placeSay() {
    const s = this.ui.say; if (!s.classList.contains('on')) return;
    const v = new THREE.Vector3(); (this.dad?.nodes.Head ?? this.hold).getWorldPosition(v); v.y += 0.5; const p = this.scr(v);
    const r = this.host.renderer.domElement.getBoundingClientRect(), w = s.offsetWidth || 160;
    s.style.left = THREE.MathUtils.clamp(p.x + 50, r.left + w / 2 + 8, r.right - w / 2 - 8) + 'px'; s.style.top = Math.max(r.top + 110, p.y) + 'px';
  }

  /** test hooks */
  debug() { return { phase: this.phase, x: +this.x.toFixed(2), y: +this.y.toFixed(2), score: this.score, time: +this.time.toFixed(1), things: this.things.length, gw: +this.gw.toFixed(2), gh: +this.gh.toFixed(2) }; }
  /** tap a spot given on the glass (x -1..1, y -1..1 of the screen) */
  /** flick by this much, measured on the glass (0,0 = a tap) */
  flickNow(vx: number, vy: number) { const r = this.host.renderer.domElement.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; this.drag = { id: -1, x, y, cx: x + vx / (2 * this.gw) * r.width, cy: y - vy / (2 * this.gh) * r.height }; this.release(); }
  tapNow(nx: number, ny: number) { const r = this.host.renderer.domElement.getBoundingClientRect(); this.tapAt(r.left + (nx + 1) / 2 * r.width, r.top + (1 - ny) / 2 * r.height); }
  /** a bot: when something is about to reach him it hops to the clearest spot (for pictures and to check it can be played) */
  auto = false;
  autoStep() {
    if (!this.auto || (this.phase !== 'hang' && this.phase !== 'fall')) return;
    const danger = (px: number, py: number, look: number) => this.things.some((k) => Math.abs(k.x - px) < k.w / 2 + 0.95 && k.y - k.h / 2 < py + 1.2 + look && k.y + k.h / 2 > py - L - 1);
    const u = this.grip / GRIP;
    if (this.phase === 'hang' && !danger(this.ax, this.ay, this.speed() * 0.55) && u < 0.7) return;
    let best: [number, number] | null = null, bs = -1e9;
    for (let i = 0; i < 30; i++) {
      const px = (Math.random() * 2 - 1) * (this.gw - 0.8), py = (Math.random() * 1.2 - 0.7) * (this.gh - 2);
      if (danger(px, py, this.speed() * 1.3)) continue;
      const s = -Math.hypot(px - this.ax, py - this.ay) * 0.3 - Math.abs(py) * 0.2 + Math.random();
      if (s > bs) { bs = s; best = [px, py]; }
    }
    if (best) this.jumpTo(best[0], best[1]);
    else if (this.phase === 'hang' && this.t > 0.2) this.jumpTo(this.ax, Math.min(this.ay + 3, this.gh - 1.4));   // a bar: hop over it
  }
}
