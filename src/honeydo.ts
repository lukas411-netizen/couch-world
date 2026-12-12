// THE HONEY-DO LIST (test, Luke 2026-12-08 "Okay I'm in let's go"): a separate way to play, next to the climb.
// Dad dives into the couch and the couch spits him out into ten little family jobs, one tap each, a few seconds each,
// faster as the list goes on. A miss is Dad going over flat (the funny bit). Three pop cans are three misses.
// One list a day, the same for everybody (built from the date). At the end a card to send: "Dad did 7 of 10".
// The climb and its levels are not touched: main.ts hands Dad over (his climb model, his own skeleton and layers) and
// gets him back when the list is done.
import * as THREE from 'three';
import type { CastHero } from './cast';
import type { Audio } from './audio';
import { seeded, daySeed, today } from './daily';

export type Kind = 'remote' | 'sock' | 'pancake' | 'spider' | 'wifi';
type Mark = 'y' | 'n' | '';
export interface HoneyResult { marks: Mark[]; done: number; listNo: number; first: boolean; best: number }
export interface HoneyHost {
  renderer: THREE.WebGLRenderer;
  env: THREE.Texture | null;
  audio: Audio;
  vibrate(ms: number): void;
  /** the list is over (or Dad gave up with the X): give Dad back, go home */
  done(r: HoneyResult | null): void;
}

const JOB: Record<Kind, { title: string; room: string; hint: string }> = {
  remote: { title: 'CATCH THE REMOTE!', room: 'LIVING ROOM', hint: 'tap when it reaches his hands' },
  sock: { title: 'FIND THE OTHER SOCK!', room: 'LAUNDRY', hint: 'tap the one that matches' },
  pancake: { title: 'FLIP THE PANCAKE!', room: 'KITCHEN', hint: 'tap when it’s golden' },
  spider: { title: 'SQUISH THE SPIDER!', room: 'HALLWAY', hint: 'tap the spider' },
  wifi: { title: 'WIFI OFF AND ON!', room: 'THE DEN', hint: 'wait for all green, then tap' },
};
// Dad, flat on the floor (deadpan, dazed: Luke's bar is "I've seen things. Did you find the remote? I found a raisin.")
const MISS_LINES: Record<Kind, string[]> = {
  remote: ['Got it. With my face.', 'The remote’s fine. Ask about me.', 'I’ll just watch this ceiling.', 'Channel’s stuck on ceiling.'],
  sock: ['They’re both socks. Close enough.', 'I’ll wear the one.', 'Where do they go? Where do they GO?', 'Socks are a scam.'],
  pancake: ['It flipped. So did I.', 'Breakfast is on me.', 'That one’s mine.', 'Smells done.'],
  spider: ['It’s in my sock.', 'He lives here now.', 'We’re roommates now.', 'He’s paying rent.'],
  wifi: ['I made it worse. Somehow.', 'Have you tried crying?', 'The internet’s gone. Like my youth.', 'Everybody go outside.'],
};
const LATE_LINES = ['I was thinking about it.', 'I blinked.', 'Give me a sec.'];
const NICE = ['NICE', 'GOT IT', 'DONE', 'NAILED IT', 'YES'];
const LIST_LEN = 10, LIVES = 3;
const DAY0 = new Date(2026, 11, 9);   // list #1

// ------------------------------------------------------------------ the daily list
export function listNo(day = new Date()) { const d = new Date(day.getFullYear(), day.getMonth(), day.getDate()); return Math.max(1, Math.round((d.getTime() - DAY0.getTime()) / 864e5) + 1); }
export function dayList(day = today()): { kind: Kind; v: number }[] {
  const r = seeded(daySeed(day) ^ 0x5eed1e);
  const kinds: Kind[] = ['remote', 'sock', 'pancake', 'spider', 'wifi'];
  // each job twice, shuffled, never the same one twice in a row
  for (let tries = 0; tries < 200; tries++) {
    const bag = [...kinds, ...kinds];
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (bag.every((k, i) => i === 0 || bag[i - 1] !== k)) return bag.map((kind) => ({ kind, v: r() }));
  }
  return [...kinds, ...kinds].map((kind) => ({ kind, v: r() }));
}
const SAVE = 'cw.honey.v1';
interface HSave { day: string; first: Mark[] | null; best: number; plays: number; days: number }
export function honeySave(): HSave {
  let s: HSave = { day: '', first: null, best: 0, plays: 0, days: 0 };
  try { s = { ...s, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch { /* storage blocked */ }
  if (s.day !== today()) s = { day: today(), first: null, best: 0, plays: 0, days: s.days };
  return s;
}
function honeyStore(s: HSave) { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* storage blocked */ } }

// ------------------------------------------------------------------ looks
const mat = (c: number, r = 0.75, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
}
// one wall and one floor per room (warm, matte, a little faded, like the living room)
const ROOMS: Record<Kind, { wall: () => THREE.Texture; floor: () => THREE.Texture; base: number; bg: number }> = {
  remote: { // the living room's green stripes and the wood floor
    wall: () => canvasTex(128, 128, (g) => { g.fillStyle = '#5f9a86'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#548c79'; g.fillRect(0, 0, 40, 128); g.fillStyle = '#6aa691'; g.fillRect(60, 0, 8, 128); }, [12, 6]),
    floor: () => boards('#8a6143', '#7a553a'), base: 0x5a3a26, bg: 0x5f9a86 },
  sock: { // laundry: pale blue with little white dots, grey lino squares
    wall: () => canvasTex(128, 128, (g) => { g.fillStyle = '#9cc3d6'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,.45)'; for (const [x, y] of [[20, 20], [84, 52], [44, 92], [108, 116]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } }, [14, 7]),
    floor: () => canvasTex(128, 128, (g) => { g.fillStyle = '#c9c4b6'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b4ae9f'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }, [16, 4]), base: 0xe8e2d2, bg: 0x9cc3d6 },
  pancake: { // kitchen: butter-yellow tiles, red and cream floor
    wall: () => canvasTex(128, 128, (g) => { g.fillStyle = '#f2dc96'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#ddc27a'; g.lineWidth = 4; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 0, 64, 64); g.strokeRect(0, 64, 64, 64); g.strokeRect(64, 64, 64, 64); }, [18, 9]),
    floor: () => canvasTex(128, 128, (g) => { g.fillStyle = '#efe4cc'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b8483e'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }, [16, 4]), base: 0xb8483e, bg: 0xf2dc96 },
  spider: { // hallway: mustard paper with little flowers, a pale carpet (so a black spider shows)
    wall: () => canvasTex(128, 128, (g) => { g.fillStyle = '#d9a94e'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e8c172'; for (const [x, y] of [[32, 32], [96, 96]]) for (let a = 0; a < 5; a++) { g.beginPath(); g.arc(x + 8 * Math.cos(a * 1.257), y + 8 * Math.sin(a * 1.257), 5, 0, 7); g.fill(); } }, [14, 7]),
    floor: () => canvasTex(64, 64, (g) => { g.fillStyle = '#e3d6bd'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(160,140,110,.18)'; for (let i = 0; i < 90; i++) g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); }, [20, 5]), base: 0x8a6143, bg: 0xd9a94e },
  wifi: { // the den: wood panelling, brown shag
    wall: () => canvasTex(128, 128, (g) => { g.fillStyle = '#8b5e3c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#7a5032'; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 3, 128); g.fillStyle = 'rgba(255,220,170,.08)'; g.fillRect(8, 0, 10, 128); g.fillRect(70, 0, 6, 128); }, [12, 6]),
    floor: () => canvasTex(64, 64, (g) => { g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(40,24,10,.25)'; for (let i = 0; i < 120; i++) g.fillRect(Math.random() * 64, Math.random() * 64, 2, 3); }, [20, 5]), base: 0x4a3020, bg: 0x8b5e3c },
};
function boards(a: string, b: string) { return canvasTex(256, 64, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 64); g.fillStyle = b; g.fillRect(0, 0, 256, 2); g.fillRect(0, 32, 256, 2); g.fillRect(90, 0, 2, 32); g.fillRect(200, 32, 2, 32); }, [6, 6]); }

// Dad's hand-set poses (bone name -> euler, the same numbers cast.ts uses for its own moves)
type Ov = Record<string, [number, number, number]>;
// the climb Dad's own idle is a springy crouch (he is always about to bounce): here he stands up straight
const STAND: Ov = { UpperLeg_L: [0.02, 0, 0.07], UpperLeg_R: [0.02, 0, -0.07], LowerLeg_L: [0.06, 0, 0], LowerLeg_R: [0.06, 0, 0], Foot_L: [0.25, 0, 0], Foot_R: [0.25, 0, 0] };
const POSE: Record<string, Ov> = {
  // flat on his back, starfish, chin up
  flat: { UpperArm_L: [0.25, 0, 1.75], UpperArm_R: [0.25, 0, -1.75], LowerArm_L: [0, 0, 0.25], LowerArm_R: [0, 0, -0.25], UpperLeg_L: [0.3, 0, 0.5], UpperLeg_R: [0.3, 0, -0.5], LowerLeg_L: [0.35, 0, 0], LowerLeg_R: [0.35, 0, 0], Foot_L: [0.7, 0, 0], Foot_R: [0.7, 0, 0], Spine: [-0.1, 0, 0], Head: [-0.35, 0, 0.15] },
  // both hands up over his head
  up: { UpperArm_L: [0, 0, 2.65], UpperArm_R: [0, 0, -2.65], LowerArm_L: [0, 0, 0.35], LowerArm_R: [0, 0, -0.35], Head: [-0.2, 0, 0] },
  // both hands out in front of him at his belly (holding the pan)
  front: { LowerArm_L: [-1.25, 0, 0], LowerArm_R: [-1.25, 0, 0], Head: [0.3, 0, 0] },
  // one sock held up in his left hand, looking at it
  sock: { UpperArm_L: [0, 0, 1.9], LowerArm_L: [0, 0, 0.9], Head: [-0.05, 0.35, 0.1] },
  // looking down at the floor, ready
  down: { Head: [0.45, 0, 0], Spine: [0.12, 0, 0] },
  // hands on his hips, waiting
  hips: { UpperArm_L: [0.2, 0, 0.55], UpperArm_R: [0.2, 0, -0.55], LowerArm_L: [-0.3, 0, -1.4], LowerArm_R: [-0.3, 0, 1.4], Head: [0, -0.3, 0] },
  stand: {},
};
for (const k of Object.keys(POSE)) if (k !== 'flat') POSE[k] = { ...STAND, ...POSE[k] };

// ------------------------------------------------------------------ props
function makeRemote() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.08), mat(0x2a2a30, 0.55)); g.add(body);
  const red = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16), mat(0xd8382e, 0.4)); red.rotation.x = Math.PI / 2; red.position.set(0, 0.22, 0.045); g.add(red);
  const btn = mat(0xb9bcc4, 0.5);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.03, 0.02), btn); b.position.set(i % 2 ? 0.04 : -0.04, 0.1 - Math.floor(i / 2) * 0.07, 0.045); g.add(b); }
  return g;
}
const SOCKS = [
  { body: 0xb9bcc4, band: 0xc8352f }, { body: 0xb9bcc4, band: 0x2f6fc8 }, { body: 0xf4efe4, band: 0xc8352f }, { body: 0xf4efe4, band: 0x2f6fc8 },
  { body: 0x2a2a30, band: 0x8a8a94 }, { body: 0xe98fb0, band: 0xffffff }, { body: 0xf2c14e, band: 0x7a4a16 }, { body: 0x3f6fc0, band: 0xffffff }, { body: 0x5aa06a, band: 0xf4efe4 },
];
function makeSock(look: { body: number; band: number }) {
  const g = new THREE.Group(), m = mat(look.body, 0.9), b = mat(look.band, 0.85);
  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 6, 12), m); leg.position.y = 0.06; g.add(leg);
  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.2, 6, 12), m); foot.rotation.z = Math.PI / 2; foot.position.set(0.1, -0.17, 0); g.add(foot);
  for (const y of [0.2, 0.26]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.089, 0.089, 0.035, 14), b); r.position.y = y; g.add(r); }
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.087, 12, 8), b); toe.position.set(0.21, -0.17, 0); toe.scale.set(0.7, 1, 1); g.add(toe);
  g.scale.setScalar(1.25);
  return g;
}
function makePan() {
  const g = new THREE.Group();
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.29, 0.07, 28, 1, true), mat(0x26262b, 0.45, { metalness: 0.4, side: THREE.DoubleSide })); g.add(pan);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.29, 28), mat(0x34343a, 0.5, { metalness: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.03; g.add(floor);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.06), mat(0x3a2418, 0.7)); handle.position.set(0.5, 0.01, 0); g.add(handle);
  return g;
}
function makePancake() {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.055, 28), mat(0xf1dfae, 0.85));
  m.scale.y = 1; return m;
}
function makeSpider() {
  const g = new THREE.Group(), blk = mat(0x1d1a1f, 0.6);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), blk); body.scale.set(1, 0.8, 1.15); body.position.set(0, 0.16, -0.06); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), blk); head.position.set(0, 0.14, 0.1); g.add(head);
  const white = mat(0xffffff, 0.3), pup = mat(0x111111, 0.3);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), white); e.position.set(s * 0.04, 0.19, 0.16); g.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), pup); p.position.set(s * 0.042, 0.19, 0.19); g.add(p); }
  const legs: THREE.Group[] = [];
  const seg = new THREE.CylinderGeometry(0.014, 0.012, 0.2, 6);
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? 1 : -1, k = i % 4, leg = new THREE.Group();
    leg.position.set(s * 0.08, 0.15, 0.06 - k * 0.07);
    const up = new THREE.Mesh(seg, blk); up.rotation.z = -s * 1.0; up.position.set(s * 0.08, 0.05, 0); leg.add(up);
    const dn = new THREE.Mesh(seg, blk); dn.rotation.z = s * 0.45; dn.position.set(s * 0.2, -0.04, 0); leg.add(dn);
    leg.rotation.y = s * (k - 1.5) * 0.35;
    g.add(leg); legs.push(leg);
  }
  g.userData.legs = legs; g.scale.setScalar(1.5);
  return g;
}
function makeRouter() {
  const g = new THREE.Group();
  const table = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.5), mat(0x5a3a26, 0.7)); table.position.y = 0.425; g.add(table);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.38), mat(0x2a2a30, 0.5)); box.position.y = 0.92; g.add(box);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.4, 8), mat(0x2a2a30, 0.5)); a.position.set(s * 0.26, 1.15, -0.1); a.rotation.z = -s * 0.25; g.add(a); }
  const leds: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000, roughness: 0.3 })); l.position.set(-0.14 + i * 0.14, 0.93, 0.19); g.add(l); leds.push(l); }
  g.userData.leds = leds;
  return g;
}

// ------------------------------------------------------------------ the page on top
const CSS = `
#hd { position:fixed; inset:0; z-index:40; pointer-events:auto; touch-action:none; user-select:none; -webkit-user-select:none; font-family:var(--slab); }
#hd.off { display:none; }
html.honey #lvSheet { display:none; }
#hd .top { position:absolute; left:12px; right:12px; top:calc(10px + env(safe-area-inset-top)); display:flex; align-items:center; gap:8px; }
#hd .cans { display:flex; gap:5px; }
#hd .cans i { width:20px; height:34px; border-radius:5px 5px 4px 4px; background:linear-gradient(90deg,#1f4a2b,#2f7044 45%,#1f4a2b); box-shadow:inset 0 5px 0 #c9cdd3, inset 0 -4px 0 #c9cdd3, 0 2px 0 rgba(0,0,0,.35); transition:transform .25s, opacity .25s, filter .25s; }
#hd .cans i.gone { transform:scaleY(.45) translateY(18px) rotate(-12deg); filter:grayscale(1) brightness(.75); opacity:.55; }
#hd .job { margin-left:auto; background:var(--card,#fbf8f0); color:#231a1a; font:400 19px/1 var(--slab); padding:8px 12px 7px; border-radius:7px; box-shadow:0 3px 0 rgba(0,0,0,.35); }
#hd .quit { all:unset; cursor:pointer; width:44px; height:44px; display:flex; align-items:center; justify-content:center; color:#fff; font:400 22px/1 system-ui; background:rgba(0,0,0,.28); border-radius:22px; }
#hd .bar { position:absolute; left:50%; width:min(70vw,320px); transform:translateX(-50%); bottom:calc(74px + env(safe-area-inset-bottom)); height:10px; box-shadow:0 0 0 2px rgba(255,255,255,.5); border-radius:5px; background:rgba(0,0,0,.25); overflow:hidden; opacity:0; transition:opacity .2s; }
#hd .bar.on { opacity:1; } #hd .bar b { display:block; height:100%; width:100%; background:#f2c14e; transform-origin:left; }
#hd .card { position:absolute; left:50%; top:22%; transform:translate(-50%,-50%) rotate(-2deg) scale(1); width:min(86vw,440px); text-align:center; transition:top .3s cubic-bezier(.3,1.3,.5,1), transform .3s cubic-bezier(.3,1.3,.5,1); }
#hd .card.small { top:calc(112px + env(safe-area-inset-top)); transform:translate(-50%,-50%) rotate(-1deg) scale(.56); }
#hd .card.hide { transform:translate(-50%,-50%) rotate(-8deg) scale(0); transition:transform .15s; }
#hd .card .tag { display:inline-block; background:#c8352f; color:#fff; font:400 14px/1 var(--type); letter-spacing:.28em; padding:6px 10px 5px 13px; transform:rotate(-2deg) translateY(10px); position:relative; z-index:1; }
#hd .card h2 { margin:0; background:#231a1a; color:#fbf8f0; font:400 clamp(28px,8.4vw,42px)/1.04 var(--slab); padding:18px 16px 15px; border:3px solid #fbf8f0; box-shadow:0 6px 0 rgba(0,0,0,.3); }
#hd .card p { margin:10px 0 0; color:#fff; font:400 15px/1.2 var(--type); text-shadow:0 1px 3px rgba(0,0,0,.8); transition:opacity .2s; }
#hd .card.small p { opacity:0; }
#hd .leds { position:absolute; display:flex; gap:8px; padding:8px 10px; background:#231a1a; border-radius:12px; transform:translate(-50%,-100%); opacity:0; pointer-events:none; box-shadow:0 3px 0 rgba(0,0,0,.3); }
#hd .leds.on { opacity:1; } #hd .leds i { width:26px; height:26px; border-radius:50%; background:#3a3236; }
#hd .lab { position:absolute; transform:translate(-50%,-100%) rotate(-3deg); background:#f2c14e; color:#3a2206; font:400 13px/1 var(--type); letter-spacing:.06em; padding:6px 8px 5px; border-radius:4px; box-shadow:0 2px 0 rgba(0,0,0,.3); opacity:0; pointer-events:none; white-space:nowrap; }
#hd .lab.on { opacity:1; }
#hd .lab::after { content:''; position:absolute; left:50%; bottom:-7px; margin-left:-7px; border:7px solid transparent; border-bottom:0; border-top-color:#f2c14e; }
#hd .stamp { position:absolute; left:50%; top:44%; font:400 clamp(52px,17vw,92px)/1 var(--slab); color:#2f8a4f; border:7px solid currentColor; border-radius:14px; padding:6px 18px 2px; transform:translate(-50%,-50%) rotate(-9deg) scale(0); opacity:0; pointer-events:none; background:rgba(251,248,240,.55); }
#hd .stamp.miss { color:#c8352f; }
#hd .stamp.gold { color:#b57a10; }
#hd .stamp.on { animation:hdStamp .32s cubic-bezier(.2,1.6,.4,1) forwards; }
@keyframes hdStamp { from { transform:translate(-50%,-50%) rotate(-20deg) scale(2.2); opacity:0; } to { transform:translate(-50%,-50%) rotate(-9deg) scale(1); opacity:1; } }
#hd .say { position:absolute; max-width:min(70vw,300px); background:#fbf8f0; color:#231a1a; border-radius:12px; padding:9px 13px 10px; font:400 17px/1.2 var(--type); box-shadow:0 4px 0 rgba(0,0,0,.25); transform:translate(-50%,-100%); opacity:0; transition:opacity .15s; pointer-events:none; }
#hd .say.on { opacity:1; }
#hd .say::before { content:attr(data-who); display:block; font:800 11px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-bottom:4px; }
#hd .say::after { content:''; position:absolute; left:50%; bottom:-9px; margin-left:-9px; border:9px solid transparent; border-bottom:0; border-top-color:#fbf8f0; }
#hd .ring { position:absolute; width:92px; height:92px; margin:-46px 0 0 -46px; border-radius:50%; border:4px dashed rgba(255,255,255,.85); opacity:0; pointer-events:none; transition:opacity .2s, border-color .08s, transform .08s; }
#hd .ring.on { opacity:1; } #hd .ring.hot { border-style:solid; border-color:#f2c14e; transform:scale(1.12); box-shadow:0 0 18px rgba(242,193,78,.8); }
#hd .meter { position:absolute; width:min(64vw,260px); height:22px; margin-left:calc(min(64vw,260px) / -2); border-radius:11px; border:3px solid #231a1a; background:linear-gradient(90deg,#f6ecd0 0%,#ecd79a 30%,#e8a640 46%,#d98a2b 58%,#8a4a1c 75%,#2b1a10 92%); opacity:0; pointer-events:none; box-shadow:0 3px 0 rgba(0,0,0,.3); }
#hd .meter.on { opacity:1; } #hd .meter .zone { position:absolute; top:-6px; bottom:-6px; border:3px solid #fff; border-radius:6px; box-shadow:0 0 10px rgba(255,255,255,.8); }
#hd .meter .nd { position:absolute; top:-10px; bottom:-10px; width:6px; margin-left:-3px; background:#231a1a; border-radius:3px; box-shadow:0 0 0 2px #fff; }
#hd .tap { position:absolute; left:50%; bottom:calc(22px + env(safe-area-inset-bottom)); transform:translateX(-50%); color:#fff; font:400 16px/1 var(--type); letter-spacing:.2em; background:rgba(35,26,26,.7); padding:11px 20px 9px; border-radius:22px; opacity:0; transition:opacity .2s; pointer-events:none; }
#hd .tap.on { opacity:1; }
#hd .shout { position:absolute; font:400 clamp(24px,7vw,34px)/1 var(--toy); color:#fff; -webkit-text-stroke:2px #231a1a; paint-order:stroke; text-shadow:0 3px 0 #231a1a; transform:translate(-50%,-50%) rotate(-6deg); opacity:0; pointer-events:none; white-space:nowrap; }
#hd .shout.on { animation:hdShout 1.4s ease-out forwards; }
@keyframes hdShout { 0% { opacity:0; transform:translate(-50%,-50%) rotate(-6deg) scale(.4); } 12% { opacity:1; transform:translate(-50%,-50%) rotate(-6deg) scale(1.1); } 80% { opacity:1; } 100% { opacity:0; transform:translate(-50%,-80%) rotate(-6deg) scale(1); } }
#hd .note { position:absolute; left:50%; top:46%; width:min(80vw,340px); transform:translate(-50%,-50%) rotate(-2.5deg); background:#fbf8f0 repeating-linear-gradient(180deg,transparent 0 31px,#b9d3e6 31px 33px); padding:16px 18px 14px 22px; box-shadow:0 10px 30px rgba(0,0,0,.45); transition:transform .35s cubic-bezier(.3,1.3,.5,1), opacity .25s; }
#hd .note.hide { transform:translate(-50%,40%) rotate(8deg); opacity:0; pointer-events:none; }
#hd .note h3 { margin:0; text-align:center; font:400 34px/1 var(--slab); color:#231a1a; }
#hd .note small { display:block; text-align:center; font:400 13px/1 var(--type); color:#c8352f; letter-spacing:.18em; margin:6px 0 8px; }
#hd .note ol { list-style:none; margin:0; padding:0; columns:1; }
#hd .note li { font:400 17px/33px var(--type); color:#231a1a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#hd .note li::before { content:''; display:inline-block; width:15px; height:15px; border:2.5px solid #231a1a; margin-right:10px; vertical-align:-2px; }
#hd .note .go { display:block; margin:12px auto 0; text-align:center; font:400 15px/1 var(--type); letter-spacing:.2em; color:#7a6a5a; }
#hd .fade { position:absolute; inset:0; background:#120c10; opacity:0; pointer-events:none; transition:opacity .3s; }
#hd .fade.on { opacity:1; }
@media (min-aspect-ratio: 5/4) { #hd .card { top:24%; } #hd .note li { line-height:27px; } #hd .note { background-image:repeating-linear-gradient(180deg,transparent 0 25px,#b9d3e6 25px 27px); } }
@media (max-height: 560px) { #hd .note li { font-size:14px; line-height:21px; } #hd .note { background-image:repeating-linear-gradient(180deg,transparent 0 19px,#b9d3e6 19px 21px); padding-top:10px; } #hd .note h3 { font-size:26px; } }
/* the card at the end, over the living room */
#hdCard { position:fixed; inset:0; z-index:45; display:flex; align-items:center; justify-content:center; background:rgba(18,12,16,.55); padding:16px; }
#hdCard.off { display:none; }
#hdCard .pc { position:relative; width:min(88vw,360px); background:#fbf8f0; border-radius:14px; padding:20px 18px 18px; text-align:center; box-shadow:0 14px 40px rgba(0,0,0,.5); animation:hdUp .4s cubic-bezier(.2,1.3,.4,1); }
@keyframes hdUp { from { transform:translateY(60px) scale(.9); opacity:0; } }
#hdCard .k { font:400 13px/1 var(--type); color:#c8352f; letter-spacing:.22em; }
#hdCard .face { width:96px; height:96px; margin:10px auto 2px; background:center/cover no-repeat; border-radius:50%; border:3px solid #231a1a; }
#hdCard h3 { margin:6px 0 10px; font:400 clamp(32px,10vw,44px)/1 var(--slab); color:#231a1a; }
#hdCard .grid { display:grid; grid-template-columns:repeat(5,1fr); gap:6px; width:min(100%,280px); margin:0 auto; }
#hdCard .grid i { aspect-ratio:1; border-radius:7px; display:flex; align-items:center; justify-content:center; font:700 22px/1 system-ui; color:#fff; font-style:normal; background:#d9d2c2; }
#hdCard .grid i.y { background:#3a9a57; } #hdCard .grid i.n { background:#c8352f; }
#hdCard q { display:block; margin:12px 0 2px; font:400 16px/1.25 var(--type); color:#231a1a; }
#hdCard .best { font:400 12px/1 var(--type); color:#7a6a5a; letter-spacing:.08em; margin-top:6px; }
#hdCard .send { all:unset; cursor:pointer; box-sizing:border-box; display:block; width:100%; margin-top:14px; background:#f2c14e; color:#3a2206; border-radius:8px; padding:12px 8px 9px; font:400 26px/1 var(--slab); box-shadow:0 4px 0 #231a1a; }
#hdCard .send small { display:block; font:400 11px/1 var(--type); letter-spacing:.14em; margin-top:5px; }
#hdCard .row { display:flex; gap:8px; margin-top:10px; }
#hdCard .row button { all:unset; cursor:pointer; box-sizing:border-box; flex:1; min-height:46px; display:flex; align-items:center; justify-content:center; background:#eee2be; color:#231a1a; border-radius:8px; font:400 17px/1 var(--slab); box-shadow:0 3px 0 rgba(0,0,0,.3); }
#hdCard .x { all:unset; cursor:pointer; position:absolute; right:6px; top:6px; width:44px; height:44px; display:flex; align-items:center; justify-content:center; font:400 22px/1 system-ui; color:#7a6a5a; }
#hdCard .copied { font:400 13px/1 var(--type); color:#2f8a4f; height:14px; margin-top:6px; }
/* the note on the home screen */
.fam.hdfam { width:66px; padding:6px 5px 6px; background:#fbf8f0 repeating-linear-gradient(180deg,transparent 0 11px,#b9d3e6 11px 12px); background-position:0 20px; }
.fam.hdfam b { display:block; font:400 12px/1 var(--slab) !important; color:#231a1a; margin-top:2px; letter-spacing:.02em; }
.fam.hdfam span { display:block; text-align:left; font:400 9.5px/12px var(--type); color:#231a1a; white-space:nowrap; overflow:hidden; }
.fam.hdfam span::before { content:'☐ '; }
.fam.hdfam span.y::before { content:'☑ '; color:#2f8a4f; }
.fam.hdfam em { display:block; font:400 9px/1 var(--type); font-style:normal; color:#c8352f; margin-top:3px; letter-spacing:.06em; }
.fam.hdfam::before { content:''; position:absolute; left:50%; top:-7px; width:30px; height:13px; margin-left:-15px; background:rgba(238,226,190,.85); transform:rotate(-4deg); }
@media (min-width: 420px) and (min-height: 700px) { .fam.hdfam { width:74px; } }
`;

function ensureCss() { if (document.getElementById('honeyCss')) return; const st = document.createElement('style'); st.id = 'honeyCss'; st.textContent = CSS; document.head.appendChild(st); }

type Phase = 'drop' | 'list' | 'card' | 'play' | 'win' | 'lose' | 'end' | 'out';

export class HoneyDo {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  private pivot = new THREE.Group();
  private wall: THREE.Mesh; private floor: THREE.Mesh; private base: THREE.Mesh;
  private props = new THREE.Group();
  private dad: CastHero | null = null;
  private el: HTMLElement; private ui: Record<string, HTMLElement> = {};
  private list: { kind: Kind; v: number }[] = [];
  private marks: Mark[] = [];
  private i = 0; private lives = LIVES;
  private phase: Phase = 'out'; private t = 0; private pt = 0;   // pt: time in the job's own (sped-up) clock
  private sp = 1;
  private hw = 2; private headY = 1.75;
  private shake = 0;
  private decided: '' | 'hit' | 'whiff' = '';
  private lineSaid = false;
  private j: any = {};   // the current job's own bits
  private rng = Math.random;
  active = false;
  // Dad's held pose, eased from one to the next (bones a pose leaves out stand the way his idle has them)
  private snap: Ov = {}; private cur: Ov = {}; private from: Ov = {}; private to: Ov = {}; private pu = 1; private pd = 0.15; private free = 0;
  private pose(name: string, dur = 0.15) {
    const p = POSE[name] ?? {}; this.from = this.cur; this.to = {};
    for (const k of new Set([...Object.keys(this.snap), ...Object.keys(p)])) this.to[k] = (p[k] ?? this.snap[k] ?? [0, 0, 0]).slice() as [number, number, number];
    this.pu = 0; this.pd = Math.max(0.001, dur);
  }
  private poseStep(dt: number) {
    const d = this.dad!; if (this.free > 0) { this.free -= dt; d.ov = null; if (this.free <= 0) this.cur = { ...this.to }; return; }
    this.pu = Math.min(1, this.pu + dt / this.pd); const u = this.pu * this.pu * (3 - 2 * this.pu), o: Ov = {};
    for (const k in this.to) { const a = this.from[k] ?? this.snap[k] ?? this.to[k], b = this.to[k]; o[k] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
    this.cur = o; d.ov = o; d.ovW = 1;
  }

  constructor(private host: HoneyHost) {
    ensureCss();
    this.scene.environment = host.env; this.scene.environmentIntensity = 0.55;
    this.scene.add(new THREE.HemisphereLight(0xfff4e4, 0x6a5040, 0.85));
    const key = new THREE.DirectionalLight(0xfff0d8, 1.45); key.position.set(2.5, 6, 7); this.scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xdce8ff, 0.5); fill.position.set(-5, 3, 4); this.scene.add(fill, fill.target);
    this.cam.layers.enableAll();
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ roughness: 0.95 })); this.wall.position.set(0, 10, -1.6);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshStandardMaterial({ roughness: 0.9 })); this.floor.rotation.x = -Math.PI / 2; this.floor.position.set(0, 0, 3.4);
    this.base = new THREE.Mesh(new THREE.BoxGeometry(40, 0.22, 0.06), mat(0x5a3a26, 0.7)); this.base.position.set(0, 0.11, -1.57);
    this.scene.add(this.wall, this.floor, this.base, this.pivot, this.props);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; shadow.scale.set(1.2, 0.55, 1); this.scene.add(shadow); this.j.shadowM = shadow;
    for (const k of Object.keys(ROOMS) as Kind[]) { const r = ROOMS[k] as any; r.wallT = r.wall(); r.floorT = r.floor(); }

    const el = document.createElement('div'); el.id = 'hd'; el.className = 'off';
    el.innerHTML = `<div class="fade"></div>
      <div class="top"><div class="cans"><i></i><i></i><i></i></div><div class="job">JOB 1</div><button class="quit" aria-label="Stop and go home">✕</button></div>
      <div class="bar"><b></b></div>
      <div class="ring"></div><div class="meter"><div class="zone"></div><div class="nd"></div></div>
      <div class="card hide"><span class="tag"></span><h2></h2><p></p></div>
      <div class="lab">match this one</div><div class="leds"><i></i><i></i><i></i></div><div class="stamp"></div><div class="say" data-who="DAD"></div><div class="shout"></div>
      <div class="note hide"><h3>HONEY-DO</h3><small></small><ol></ol><span class="go">TAP TO START</span></div>
      <div class="tap">TAP</div>`;
    document.documentElement.appendChild(el); this.el = el;   // the whole window, not the phone-shaped column
    for (const k of ['leds', 'lab', 'fade', 'cans', 'job', 'quit', 'bar', 'ring', 'meter', 'card', 'stamp', 'say', 'shout', 'note', 'tap']) this.ui[k] = el.querySelector('.' + k) as HTMLElement;
    this.ui.barB = this.ui.bar.querySelector('b')!; this.ui.zone = el.querySelector('.zone')!; this.ui.nd = el.querySelector('.nd')!;
    this.ui.quit.addEventListener('click', (e) => { e.stopPropagation(); if (this.active) this.finish(true); });
    el.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; e.preventDefault(); this.tap(e.clientX, e.clientY); });
    window.addEventListener('keydown', (e) => { if (!this.active) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.tap(-1, -1); } if (e.code === 'Escape') this.finish(true); }, true);
  }

  // ---------------------------------------------------------------- start and stop
  start(dad: CastHero) {
    this.dad = dad; this.active = true;
    this.list = dayList(); this.marks = this.list.map(() => '');
    this.i = 0; this.lives = LIVES; this.sp = 1; this.shake = 0;
    this.rng = seeded(daySeed() ^ 0xd0d0);
    dad.root.position.set(0, 0, 0); dad.root.rotation.set(0, 0, 0); dad.root.scale.setScalar(1); dad.root.visible = true;
    dad.ov = null; dad.ovW = 1; dad.tip = 0; dad.flop = 0; dad.tuck = 0; dad.dangle = 0; dad.seat = ''; dad.spin = 0; dad.twirl = 0; dad.lean = 0;
    dad.airVy = null; dad.soft = false; dad.crouchOv = null; dad.idle = true; dad.eyeShut = null; dad.squashOv = null; dad.sip = 0; dad.hang = 0;
    dad.play('idle', 0);
    this.pivot.add(dad.root); this.pivot.position.set(0, 0, 0); this.pivot.rotation.set(0, 0, 0);
    dad.update(0.016);
    { const bones = new Set<string>(); for (const p of Object.values(POSE)) for (const k in p) bones.add(k); const e = new THREE.Euler(); this.snap = {};
      for (const k of bones) { const b = dad.nodes[k]; if (b) { e.setFromQuaternion(b.quaternion, 'XYZ'); this.snap[k] = [e.x, e.y, e.z]; } }
      for (const k in STAND) this.snap[k] = STAND[k].slice() as [number, number, number]; }
    this.cur = { ...this.snap }; this.free = 0; this.pose('stand', 0.01); this.poseStep(1);
    dad.update(0.016);
    const hp = new THREE.Vector3(); dad.nodes.Head?.getWorldPosition(hp); this.headY = hp.y > 0.5 ? hp.y : 1.7;
    this.room('remote');
    this.el.classList.remove('off'); document.documentElement.classList.add('honey');
    Array.from(this.ui.cans.children).forEach((c) => c.classList.remove('gone'));
    this.ui.job.textContent = 'JOB 1';
    this.ui.card.className = 'card hide'; this.ui.stamp.className = 'stamp'; this.ui.say.classList.remove('on'); this.ui.ring.className = 'ring'; this.ui.meter.className = 'meter';
    this.ui.bar.classList.remove('on'); this.ui.tap.classList.remove('on');
    // the list, on lined paper
    const d = new Date(), wd = d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
    (this.ui.note.querySelector('small') as HTMLElement).textContent = `${wd} · LIST #${listNo()}`;
    (this.ui.note.querySelector('ol') as HTMLElement).innerHTML = this.list.map((l) => `<li>${cap(JOB[l.kind].title)}</li>`).join('');
    this.ui.fade.classList.add('on'); setTimeout(() => this.ui.fade.classList.remove('on'), 50);
    this.go('drop');
  }
  /** end of the list: Dad back to main.ts */
  private finish(quit = false) {
    if (!this.active) return;
    this.active = false; this.phase = 'out';
    const dad = this.dad!;
    dad.ov = null; dad.ovW = 1;
    this.clearProps();
    this.el.classList.add('off'); document.documentElement.classList.remove('honey'); this.ui.card.className = 'card hide';
    let res: HoneyResult | null = null;
    if (!quit || this.marks.some((m) => m)) {
      const s = honeySave(), done = this.marks.filter((m) => m === 'y').length, first = !s.first;
      if (first) { s.first = this.marks.slice(); s.days = (s.days || 0) + 1; }
      s.best = Math.max(s.best, done); s.plays++; honeyStore(s);
      res = { marks: this.marks.slice(), done, listNo: listNo(), first, best: s.best };
    }
    this.host.done(quit ? null : res);
  }

  // ---------------------------------------------------------------- the frame
  private frameCam() {
    const c = this.host.renderer.domElement, w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight, a = w / h;
    // everything happens in a box about 3.8 wide and 4.8 tall around Dad; a tall phone sees more height, a laptop more width
    const H = Math.max(5.8, 3.9 / a), vf = THREE.MathUtils.degToRad(this.cam.fov), dist = H / 2 / Math.tan(vf / 2);
    this.cam.aspect = a; this.cam.updateProjectionMatrix();
    this.hw = Math.min(H * a / 2 - 0.35, 3.2);
    // the floor line sits a fifth of the way up the screen
    const cy = H * (0.5 - 0.2) - 0.1;
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0, sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.cam.position.set(sx, cy + 0.35 + sy, dist); this.cam.lookAt(sx * 0.5, cy, 0);
  }
  render() { this.frameCam(); this.host.renderer.render(this.scene, this.cam); }
  private scr(v: THREE.Vector3) { const r = this.host.renderer.domElement.getBoundingClientRect(), p = v.clone().project(this.cam); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; }
  private headAt() { const v = new THREE.Vector3(); this.dad?.nodes.Head?.getWorldPosition(v); return v; }
  private room(k: Kind) {
    const r = ROOMS[k] as any;
    (this.wall.material as THREE.MeshStandardMaterial).map = r.wallT; (this.floor.material as THREE.MeshStandardMaterial).map = r.floorT;
    (this.wall.material as THREE.MeshStandardMaterial).needsUpdate = true; (this.floor.material as THREE.MeshStandardMaterial).needsUpdate = true;
    (this.base.material as THREE.MeshStandardMaterial).color.set(r.base);
    this.scene.background = new THREE.Color(r.bg);
  }

  update(dt: number) {
    if (!this.active || !this.dad) return;
    const dad = this.dad;
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const jt = dt * this.sp;
    switch (this.phase) {
      case 'drop': {
        // spat out of the couch: down he comes from the top and lands on his feet, knees giving
        const u = Math.min(1, this.t / 0.55);
        this.pivot.position.y = 6 * (1 - u * u);
        dad.airVy = u < 1 ? -10 : null; if (u < 1) dad.play('fall', 0.05);
        if (u >= 1 && !this.j.landed) { this.j.landed = true; dad.play('idle', 0.2); dad.kick(9); this.host.audio.flump(); this.host.vibrate(25); this.shake = 0.12; }
        if (this.t > 1.0) { this.ui.note.classList.remove('hide'); this.go('list'); }
        break;
      }
      case 'list':
        if (this.t > 5) this.tap(-1, -1);   // reading time is up
        break;
      case 'card':
        // the job's name slams in; the props come on; then it goes small and he is on
        this.jobStep(jt * 0.35, false);
        if (this.t > 1.05 / Math.min(this.sp, 1.35)) { this.ui.card.classList.add('small'); this.ui.bar.classList.add('on'); this.ui.tap.classList.add('on'); this.go('play'); }
        break;
      case 'play': {
        this.pt += jt;
        const r = this.jobStep(jt, true);
        const left = Math.max(0, 1 - this.pt / this.j.T);
        (this.ui.barB as HTMLElement).style.transform = `scaleX(${left})`;
        if (r === 'hit') this.win();
        else if (r === 'fail') this.lose(this.decided === 'whiff' ? 'miss' : 'late');
        break;
      }
      case 'win': this.jobWin(dt); if (this.t > 1.05) this.next(); break;
      case 'lose': this.flop(dt); break;
      case 'end': this.endStep(dt); break;
    }
    if (!this.active) return;   // the list just ended: Dad has gone home
    // his shadow follows him (a long one when he is flat)
    const sm = this.j.shadowM as THREE.Mesh | undefined; if (sm) { const flat = Math.abs(this.pivot.rotation.z) / (Math.PI / 2); sm.position.x = this.pivot.position.x - 0.95 * Math.sin(this.pivot.rotation.z); sm.scale.set(1.2 + flat * 2.2, 0.55 + flat * 0.1, 1); }
    this.poseStep(dt);
    dad.update(dt);
    // keep his feet on the floor whatever the pose does to his hips (only while he is upright)
    if (Math.abs(this.pivot.rotation.z) < 0.05 && this.phase !== 'drop') {
      const fl = new THREE.Vector3(), fr = new THREE.Vector3(); dad.nodes.Foot_L?.getWorldPosition(fl); dad.nodes.Foot_R?.getWorldPosition(fr);
      const low = Math.min(fl.y, fr.y) - this.pivot.position.y - dad.root.position.y; if (isFinite(low) && dad.nodes.Foot_L) dad.root.position.y += ((0.09 - low) - dad.root.position.y) * Math.min(1, dt * 12);
    }
    this.placeSay();
  }

  private go(p: Phase) { this.phase = p; this.t = 0; }

  private tap(x: number, y: number) {
    if (!this.active) return;
    this.host.audio.unlock();
    if (this.phase === 'list') { this.ui.note.classList.add('hide'); this.host.audio.click(); this.cardIn(); return; }
    if (this.phase === 'lose' && this.t > 0.7 && this.t < 1.9) { this.t = Math.max(this.t, 1.9); return; }   // a tap gets him up
    if (this.phase === 'end' && this.t > 0.8) { this.t = Math.max(this.t, 9); return; }
    if (this.phase !== 'play' || this.decided) return;
    const r = this.jobTap(x, y);
    this.ui.tap.classList.remove('on');
    if (r === 'hit') { this.decided = 'hit'; this.win(); }
    else this.decided = 'whiff';
  }

  // ---------------------------------------------------------------- job flow
  private cardIn() {
    const L = this.list[this.i], d = JOB[L.kind];
    this.sp = 1 + this.i * 0.085;   // job 10 runs about 1.8 times as fast as job 1
    this.ui.job.textContent = `JOB ${this.i + 1}`;
    this.ui.card.className = 'card hide'; void this.ui.card.offsetWidth;
    (this.ui.card.querySelector('.tag') as HTMLElement).textContent = this.i >= 6 ? 'FASTER' : d.room;
    (this.ui.card.querySelector('h2') as HTMLElement).textContent = d.title;
    // the hint is only there the first time each job comes up
    (this.ui.card.querySelector('p') as HTMLElement).textContent = this.list.findIndex((l) => l.kind === L.kind) === this.i ? d.hint : '';
    this.ui.card.className = 'card';
    this.host.audio.clack();
    this.room(L.kind);
    this.decided = ''; this.lineSaid = false; this.pt = 0;
    this.ui.stamp.className = 'stamp'; this.ui.say.classList.remove('on');
    (this.ui.barB as HTMLElement).style.transform = 'scaleX(1)';
    this.pose('stand', 0.2); this.pivot.rotation.set(0, 0, 0); this.pivot.position.set(0, 0, 0);
    this.clearProps();
    this.jobBegin(L.kind, L.v);
    this.go('card');
  }
  private win() {
    const L = this.list[this.i]; this.marks[this.i] = 'y';
    this.ui.card.classList.add('hide'); this.ui.bar.classList.remove('on'); this.ui.ring.className = 'ring'; this.ui.meter.className = 'meter'; this.ui.tap.classList.remove('on');
    this.ui.lab.classList.remove('on');
    this.stamp(NICE[Math.floor(Math.random() * NICE.length)], '');
    this.host.audio.magic(); this.host.vibrate(20);
    this.j.winK = L.kind;
    this.go('win');
  }
  private lose(why: 'miss' | 'late') {
    this.marks[this.i] = 'n'; this.lives--;
    const c = this.ui.cans.children[LIVES - 1 - this.lives] as HTMLElement | undefined; c?.classList.add('gone');
    this.ui.card.classList.add('hide'); this.ui.bar.classList.remove('on'); this.ui.ring.className = 'ring'; this.ui.meter.className = 'meter'; this.ui.tap.classList.remove('on');
    this.ui.lab.classList.remove('on');
    const L = this.list[this.i], lines = MISS_LINES[L.kind];
    this.j.line = why === 'late' && L.kind !== 'pancake' && L.kind !== 'spider' && Math.random() < 0.35 ? LATE_LINES[Math.floor(Math.random() * LATE_LINES.length)] : lines[Math.floor(Math.random() * lines.length)];
    this.j.dir = this.j.fallDir ?? (Math.random() < 0.5 ? -1 : 1);
    this.dad!.flailOut(-this.j.dir, 0.55, 0);
    this.host.audio.yelp('dad');
    this.go('lose');
  }
  private next() {
    this.ui.stamp.className = 'stamp';
    this.i++;
    if (this.lives <= 0 || this.i >= LIST_LEN) { const dir = this.j.dir; this.clearProps(); this.j.dir = dir ?? 1; this.go('end'); this.j.endInit = false; return; }
    this.cardIn();
  }
  private stamp(text: string, cls: string) { const s = this.ui.stamp; s.className = 'stamp'; s.textContent = text; void s.offsetWidth; s.className = 'stamp on ' + cls; }
  private say(text: string, who = 'DAD') { const s = this.ui.say; s.textContent = text; s.dataset.who = who; s.classList.add('on'); this.placeSay(); }
  private placeSay() {
    const s = this.ui.say; if (!s.classList.contains('on')) return;
    const h = this.headAt(); h.y += 0.42; const p = this.scr(h);
    const r = this.host.renderer.domElement.getBoundingClientRect(), w = s.offsetWidth || 200;
    s.style.left = THREE.MathUtils.clamp(p.x, r.left + w / 2 + 8, r.right - w / 2 - 8) + 'px'; s.style.top = Math.max(150, p.y) + 'px';
  }
  private shout(text: string, at: THREE.Vector3) { const s = this.ui.shout, p = this.scr(at), r = this.host.renderer.domElement.getBoundingClientRect(); s.textContent = text; s.className = 'shout'; void s.offsetWidth; s.style.left = THREE.MathUtils.clamp(p.x, r.left + 110, r.right - 110) + 'px'; s.style.top = p.y + 'px'; s.className = 'shout on'; }

  /** missed: he goes over flat about his middle, bounces, wobbles, says something, gets up */
  private flop(dt: number) {
    const dad = this.dad!, t = this.t, d = this.j.dir as number, hc = 0.95;
    this.jobLose(dt, t);
    const T0 = 0.18, TF = 0.62;   // a beat of "uh oh", then down he goes
    if (t < T0) { this.pivot.position.y = 0; this.pivot.rotation.z = 0; return; }
    if (t < TF) {
      const u = (t - T0) / (TF - T0), e = u * u;   // tipping like a plank: slow, then fast
      this.pivot.rotation.z = d * (Math.PI / 2) * e;
      // turn about his middle while it drops to the floor
      this.pivot.position.set(hc * Math.sin(this.pivot.rotation.z), 0.24 * Math.abs(Math.sin(this.pivot.rotation.z)), 0);
      if (!this.j.flatPose) { this.j.flatPose = true; this.pose('flat', 0.3); }
      return;
    }
    if (!this.j.thud) {
      this.j.thud = true; this.shake = 0.28; this.host.audio.oof(); this.host.audio.flump(); this.host.vibrate(60); dad.kick(14);
      this.stamp('MISS', 'miss');
    }
    // the bounce and the wobble: he comes up off the floor a little and rocks back and forth before he settles
    const k = t - TF, decay = Math.exp(-k * 4.2);
    const lift = Math.abs(Math.sin(k * 11)) * 0.16 * decay, rock = Math.sin(k * 15) * 0.12 * decay;
    this.pivot.rotation.z = d * (Math.PI / 2 - Math.abs(rock) * 0.6) ;
    this.pivot.position.set(d * hc + rock * 0.3, 0.24 + lift, 0);
    if (k > 0.35 && !this.lineSaid) { this.lineSaid = true; this.say(this.j.line); }
    const last = this.lives <= 0;
    if (last) { if (t > 2.6) { this.ui.say.classList.remove('on'); this.j.flatEnd = true; this.next(); } return; }
    if (t > 1.9) {
      // back up, a bit stiff
      this.ui.say.classList.remove('on');
      const u = Math.min(1, (t - 1.9) / 0.38), e = 1 - (1 - u) * (1 - u);
      this.pivot.rotation.z = d * (Math.PI / 2) * (1 - e);
      this.pivot.position.set(d * hc * (1 - e), 0.24 * (1 - e), 0);
      if (!this.j.upPose) { this.j.upPose = true; this.pose('stand', 0.38); }
      if (u >= 1) { this.j.thud = false; this.next(); }
    }
  }

  private endStep(dt: number) {
    const dad = this.dad!, t = this.t, all = this.marks.every((m) => m === 'y'), n = this.marks.filter((m) => m === 'y').length;
    if (!this.j.endInit) {
      this.j.endInit = true;
      this.ui.card.className = 'card hide'; this.ui.bar.classList.remove('on'); this.ui.tap.classList.remove('on');
      if (this.lives > 0) {
        this.pose('up', 0.25); this.stamp(all ? 'LIST DONE!' : `${n} OF 10`, 'gold'); this.host.audio.homeHum();
        this.say(all ? 'Write that down. In pen.' : 'That’s most of a list.');
      } else {
        // he stays down
        this.stamp(`${n} OF 10`, 'gold');
        this.say(n >= 5 ? 'Five more minutes.' : 'I’ll finish it tomorrow.');
      }
    }
    if (this.lives > 0) { this.pivot.position.y = Math.max(0, Math.sin(Math.min(t, 0.5) * Math.PI * 2) * 0.25); }
    else { this.pivot.rotation.z = (this.j.dir as number) * Math.PI / 2; this.pivot.position.set((this.j.dir as number) * 0.95, 0.24, 0); dad.eyeShut = 0.1; }
    if (t > 2.6 && !this.j.fading) { this.j.fading = true; this.ui.fade.classList.add('on'); }
    if (t > 2.95 || (t >= 9 && !this.j.fading)) { this.ui.fade.classList.remove('on'); dad.eyeShut = null; this.pivot.rotation.set(0, 0, 0); this.pivot.position.set(0, 0, 0); this.finish(); }
    if (t >= 9 && this.j.fading) { this.ui.fade.classList.remove('on'); dad.eyeShut = null; this.pivot.rotation.set(0, 0, 0); this.pivot.position.set(0, 0, 0); this.finish(); }
    void dt;
  }

  private clearProps() { for (const c of [...this.props.children]) this.props.remove(c); this.ui.lab.classList.remove('on'); this.ui.leds.classList.remove('on'); this.ui.ring.className = 'ring'; this.ui.meter.className = 'meter'; const keep = { shadowM: this.j.shadowM }; this.j = keep; }

  // ---------------------------------------------------------------- the five jobs
  private jobBegin(k: Kind, v: number) {
    const j = this.j, dad = this.dad!, hw = this.hw, lv = this.i;
    j.k = k; j.v = v;
    if (k === 'remote') {
      // a kid lobs the remote from one side; it comes down onto his head unless he catches it over it
      j.side = v < 0.5 ? -1 : 1; j.T = 1.55 + (v * 7 % 1) * 0.6 + 0.55; j.at = j.T - 0.55;   // j.at: when it is right over his hands
      j.C = new THREE.Vector3(0, this.headY + 0.48, 0.25);
      j.m = makeRemote(); j.m.scale.setScalar(1.25); this.props.add(j.m);
      j.W = Math.max(0.12, 0.22 - lv * 0.008);
      j.fallDir = -j.side;
      this.remotePos(0);
    } else if (k === 'sock') {
      this.pose('sock', 0.25);
      const r = this.rng, pick = Math.floor(v * SOCKS.length), ref = SOCKS[pick];
      j.ref = makeSock(ref); j.ref.scale.setScalar(1.05); this.props.add(j.ref);
      // the others look less and less different as the list goes on
      const n = lv < 4 ? 4 : 5, others: typeof SOCKS = [];
      const pool = SOCKS.filter((s) => s !== ref).sort((a, b) => (lv >= 5 ? sim(b, ref) - sim(a, ref) : 0) || r() - 0.5);
      for (let i = 0; i < n - 1; i++) others.push(pool[i % pool.length]);
      const all = [ref, ...others].map((s) => ({ s, r: r() })).sort((a, b) => a.r - b.r).map((x) => x.s);
      const slots: [number, number][] = [];
      if (hw > 2.4) { const w = Math.min(hw, 3.1); for (const x of [-w * 0.92, -w * 0.5, w * 0.5, w * 0.92]) for (const y of [1.0, 2.3]) slots.push([x + (y > 2 ? 0.15 : -0.15), y]); }   // wide screen: either side of him
      else { const w = Math.min(hw, 2.2), xs = [-w * 0.72, 0, w * 0.72]; for (let rr = 0; rr < 2; rr++) for (let c = 0; c < 3; c++) slots.push([xs[c] + (rr ? 0.25 : -0.25), this.headY + 1.0 + rr * 1.05]); }   // a phone: over his head
      slots.sort(() => r() - 0.5);
      j.socks = all.map((s, i) => { const m = makeSock(s); m.position.set(slots[i][0], slots[i][1], 0.3); m.rotation.z = (r() - 0.5) * 1.2; m.userData.match = s === ref; m.userData.ph = r() * 6; m.userData.p0 = m.position.clone(); this.props.add(m); return m; });
      j.T = 4.2; j.fallDir = 1;
    } else if (k === 'pancake') {
      this.pose('front', 0.25);
      j.pan = makePan(); j.cake = makePancake(); this.props.add(j.pan, j.cake);
      j.d = 0; j.rate = 1 / 2.9;     // raw to burnt in about 3.5 s
      j.W = Math.max(0.13, 0.22 - lv * 0.009); j.w0 = 0.5 + (v - 0.5) * 0.14;   // the golden stretch moves a little
      j.T = (j.w0 + j.W + 0.3) / j.rate;
      (this.ui.zone as HTMLElement).style.left = (j.w0 * 100 / 1.15) + '%'; (this.ui.zone as HTMLElement).style.width = (j.W * 100 / 1.15) + '%';
      this.ui.meter.classList.add('on');
      this.host.audio.sizzle();
      j.fallDir = v < 0.5 ? -1 : 1;
    } else if (k === 'spider') {
      this.pose('down', 0.25);
      j.side = v < 0.5 ? -1 : 1; j.m = makeSpider(); this.props.add(j.m);
      j.x = j.side * (Math.min(hw, 2.6) + 0.3); j.z = 0.9; j.go = 0; j.wait = 0.35; j.hz = 0; j.lim = Math.min(hw, 2.6); j.tx = j.side * (0.55 + this.rng() * (j.lim - 0.55)); j.tz = 0.6 + this.rng() * 0.6;
      j.m.position.set(j.x, 0, j.z); j.m.rotation.y = -j.side * Math.PI / 2;
      j.T = 4.2; j.fallDir = -j.side;
      j.speed = 1.5 + lv * 0.12;
    } else if (k === 'wifi') {
      this.pose('stand', 0.25);
      j.side = v < 0.5 ? -1 : 1; j.m = makeRouter(); j.m.scale.setScalar(1.3); j.m.position.set(j.side * Math.min(hw - 0.35, 1.3), 0, -0.6); this.props.add(j.m);
      // three lights come on amber one by one, then all go green. After job 5 one of them can fake it.
      j.g = 1.6 + v * 1.2; j.fake = lv >= 5 && v > 0.35; j.win = 1.0; j.T = j.g + j.win;
      j.fallDir = -j.side; j.lit = -1;
    }
  }
  private remotePos(t: number) {
    const j = this.j, m = j.m as THREE.Group, u = t / j.at;
    if (u <= 1) {
      const x0 = j.side * (this.hw + 0.8), y0 = this.headY + 0.2;
      m.position.set(THREE.MathUtils.lerp(x0, j.C.x, u), THREE.MathUtils.lerp(y0, j.C.y, u) + Math.sin(Math.PI * u) * 2.2, THREE.MathUtils.lerp(0.6, j.C.z, u));
      m.rotation.set(0.3, 0, -j.side * u * Math.PI * 3);
    } else {
      // past his hands: down onto his head
      const k = Math.min(1, (t - j.at) / 0.22), h = this.headAt();
      m.position.set(THREE.MathUtils.lerp(j.C.x, h.x, k), THREE.MathUtils.lerp(j.C.y, h.y + 0.2, k), THREE.MathUtils.lerp(j.C.z, h.z + 0.15, k));
      m.rotation.z = -j.side * (Math.PI * 3 + k * 0.8);
    }
  }
  /** returns 'hit' or 'fail' when the job is decided by itself */
  private jobStep(dt: number, live: boolean): 'hit' | 'fail' | void {
    const j = this.j, t = this.pt;
    if (j.k === 'remote') {
      if (!live) { this.remotePos(0); return; }
      this.remotePos(t);
      const ring = this.ui.ring, p = this.scr(j.C); ring.style.left = p.x + 'px'; ring.style.top = p.y + 'px'; ring.classList.add('on'); ring.classList.toggle('hot', Math.abs(t - j.at) <= j.W);
      if (this.decided === 'whiff' && t > (j.whiffT ?? 0) + 0.2 && !j.down) { j.down = true; this.pose('stand', 0.25); }
      if (t >= j.at + 0.22) { this.host.audio.clunk(); return 'fail'; }
    } else if (j.k === 'sock') {
      const ref = j.ref as THREE.Group, hand = this.handAt('L'); ref.position.set(hand.x, hand.y + 0.12, hand.z + 0.15); ref.rotation.z = 0.2;
      const lp = this.scr(ref.position.clone().add(new THREE.Vector3(0.1, 0.42, 0))), lab = this.ui.lab; lab.style.left = lp.x + 'px'; lab.style.top = lp.y + 'px'; lab.classList.add('on');
      for (const m of j.socks as THREE.Group[]) { const p0 = m.userData.p0 as THREE.Vector3, ph = m.userData.ph; m.position.set(p0.x + Math.sin(this.t * 1.3 + ph) * 0.08, p0.y + Math.sin(this.t * 1.7 + ph) * 0.07, p0.z); m.rotation.z += Math.sin(this.t + ph) * 0.004; }
      if (live && (t >= j.T || this.decided === 'whiff')) return 'fail';
    } else if (j.k === 'pancake') {
      const a = this.handAt('L'), b = this.handAt('R'), c = a.add(b).multiplyScalar(0.5); c.z += 0.28; c.y -= 0.02;
      (j.pan as THREE.Group).position.copy(c); (j.pan as THREE.Group).position.x -= 0.18;
      if (live && !this.decided) j.d += dt * j.rate;
      const d = Math.min(1.15, j.d);
      (j.cake as THREE.Mesh).position.set(c.x - 0.18, c.y + 0.02, c.z);
      ((j.cake as THREE.Mesh).material as THREE.MeshStandardMaterial).color.copy(cakeCol(d));
      const mt = this.ui.meter, mp = this.scr(new THREE.Vector3(0, this.headY + 0.75, 0)); mt.style.left = mp.x + 'px'; mt.style.top = mp.y + 'px';
      (this.ui.nd as HTMLElement).style.left = (d * 100 / 1.15) + '%';
      if (live && this.decided === 'whiff') return 'fail';
      if (live && j.d >= 1.1) { this.host.audio.sizzle(); return 'fail'; }   // burnt
    } else if (j.k === 'spider') {
      const m = j.m as THREE.Group, legs = m.userData.legs as THREE.Group[];
      if (live && !j.dead) {
        // stop, start, dash: it never goes at an even speed
        // it scuttles about the floor, stopping and starting, never near him; near the end it makes a run for his foot
        const run = t > j.T - 0.9 || this.decided === 'whiff';
        if (run) { j.tx = 0; j.tz = 0.35; }
        if (j.wait > 0 && !run) j.wait -= dt;
        else {
          j.go += dt; const dx = j.tx - j.x, dz = j.tz - j.z, dd = Math.hypot(dx, dz), sp = j.speed * (run ? 1.6 : 1) * (1 + 0.5 * Math.sin(j.go * 9));
          if (dd < 0.08 && !run) { j.wait = 0.15 + this.rng() * 0.35; const side = this.rng() < 0.5 ? -1 : 1; j.tx = side * (0.6 + this.rng() * (j.lim - 0.6)); j.tz = 0.55 + this.rng() * 0.7; }
          else { j.x += dx / dd * sp * dt; j.z += dz / dd * sp * dt; m.rotation.y = Math.atan2(dx, dz); }
        }
        m.position.set(j.x, 0, j.z);
        for (const [i, l] of legs.entries()) l.rotation.x = j.wait > 0 ? 0 : Math.sin(this.t * 30 + i * 1.7) * 0.4;
        if (Math.abs(j.x) < 0.3 && j.z < 0.5) return 'fail';
      }
    } else if (j.k === 'wifi') {
      const leds = (j.m as THREE.Group).userData.leds as THREE.Mesh[];
      const dom = this.ui.leds, dp = this.scr((j.m as THREE.Group).position.clone().add(new THREE.Vector3(0, 1.5, 0)));
      dom.style.left = dp.x + 'px'; dom.style.top = dp.y + 'px'; dom.classList.add('on');
      const set = (i: number, c: number) => { const mm = leds[i].material as THREE.MeshStandardMaterial; mm.color.set(c ? c : 0x222222); mm.emissive.set(c); mm.emissiveIntensity = c ? 1.6 : 0;
        const d = dom.children[i] as HTMLElement; const hex = '#' + c.toString(16).padStart(6, '0'); d.style.background = c ? hex : '#3a3236'; d.style.boxShadow = c ? `0 0 14px ${hex}` : 'none'; };
      if (!live) { for (let i = 0; i < 3; i++) set(i, Math.sin(this.t * 14 + i) > 0 ? 0xff2a1a : 0); return; }
      const g = j.g, step = g / 3.4;
      for (let i = 0; i < 3; i++) {
        let c = 0;
        if (t >= g) c = 0x2aff5a;
        else if (t >= step * (i + 1)) c = 0xffa21a;
        if (j.fake && i === 2 && t > g * 0.82 && t < g) c = 0x2aff5a;   // one goes green early: not yet
        set(i, c);
      }
      const n = t >= g ? 3 : Math.min(2, Math.floor(t / step) - 1);
      if (n > j.lit) { j.lit = n; this.host.audio.blip(t >= g ? 990 : 520 + n * 120); }
      if (this.decided === 'whiff') { for (let i = 0; i < 3; i++) set(i, Math.sin(this.t * 20) > 0 ? 0xff2a1a : 0); return 'fail'; }
      if (t >= j.T) { this.shout('WIFI’S DOWN!!', new THREE.Vector3(-j.side * 1.2, this.headY + 1.6, 0)); return 'fail'; }
    }
  }
  private jobTap(x: number, y: number): 'hit' | 'miss' {
    const j = this.j, t = this.pt, kb = x < 0;
    if (j.k === 'remote') {
      if (Math.abs(t - j.at) <= j.W) return 'hit';
      j.whiffT = t; if (t < j.at) { this.pose('up', 0.08); this.host.audio.swish(); }
      return 'miss';
    }
    if (j.k === 'sock') {
      // the nearest sock to the finger (a keyboard tap is a guess: the middle one)
      let best: THREE.Group | null = null, bd = 1e9;
      for (const m of j.socks as THREE.Group[]) { const p = this.scr(m.position); const dd = kb ? Math.abs(m.position.x) : Math.hypot(p.x - x, p.y - y); if (dd < bd) { bd = dd; best = m; } }
      const r = this.pxPerUnit() * 0.6;
      if (!best || (!kb && bd > Math.max(56, r))) { this.host.audio.blip(300); return 'miss'; }
      j.picked = best; this.host.audio.pluck(3);
      return best.userData.match ? 'hit' : 'miss';
    }
    if (j.k === 'pancake') {
      if (j.d >= j.w0 && j.d <= j.w0 + j.W) return 'hit';
      j.early = j.d < j.w0; this.host.audio.swish(); return 'miss';
    }
    if (j.k === 'spider') {
      const p = this.scr((j.m as THREE.Group).position.clone().add(new THREE.Vector3(0, 0.2, 0)));
      const r = Math.max(64, this.pxPerUnit() * 0.6);
      if (kb || Math.hypot(p.x - x, p.y - y) <= r) { if (kb && Math.abs(j.x) > 1.4) { this.host.audio.thwung(0.3); return 'miss'; } return 'hit'; }
      this.host.audio.thwung(0.3); j.speed *= 1.8; j.wait = 0; return 'miss';
    }
    if (j.k === 'wifi') {
      if (t >= j.g && t <= j.g + j.win) return 'hit';
      this.host.audio.groan(); return 'miss';
    }
    return 'miss';
  }
  private jobWin(dt: number) {
    const j = this.j, dad = this.dad!, t = this.t;
    if (j.k === 'remote') {
      if (!j.upP) { j.upP = true; this.pose('up', 0.1); }
      const a = this.handAt('L'), b = this.handAt('R'), c = a.add(b).multiplyScalar(0.5); (j.m as THREE.Group).position.lerp(c.add(new THREE.Vector3(0, 0.12, 0.12)), Math.min(1, dt * 18)); (j.m as THREE.Group).rotation.set(0.2, 0, 0);
      if (!j.said) { j.said = true; this.host.audio.clunk(); }
    } else if (j.k === 'sock') {
      const m = j.picked as THREE.Group, h = this.handAt('R');
      if (!j.upP) { j.upP = true; this.pose('up', 0.15); }
      if (m) { m.position.lerp(h.add(new THREE.Vector3(0, 0.15, 0.15)), Math.min(1, dt * 10)); m.rotation.z *= 0.85; }
      const l = this.handAt('L'); (j.ref as THREE.Group).position.copy(l.add(new THREE.Vector3(0, 0.15, 0.15)));
      for (const s of j.socks as THREE.Group[]) if (s !== m) s.position.y += dt * 4;
    } else if (j.k === 'pancake') {
      this.jobStep(0, false);
      const c = j.cake as THREE.Mesh, u = Math.min(1, t / 0.55), base = (j.pan as THREE.Group).position;
      c.position.set(base.x, base.y + 0.02 + Math.sin(Math.PI * u) * 1.1, base.z);
      c.rotation.x = u * Math.PI * 2; if (!j.flipped) { j.flipped = true; this.host.audio.swish(); }
      if (u >= 1 && !j.landed) { j.landed = true; this.host.audio.flump(); }
    } else if (j.k === 'spider') {
      const m = j.m as THREE.Group;
      if (!j.dead) { j.dead = true; this.free = 0.55; this.pose('stand', 0.01); dad.move('kick', 0.5, m.position.x < 0 ? -1 : 1); this.host.audio.squelch(); this.shake = 0.1; }
      m.scale.set(1.9, Math.max(0.12, 1.5 - t * 12), 1.9);
      for (const l of m.userData.legs as THREE.Group[]) l.rotation.x = 0;
    } else if (j.k === 'wifi') {
      if (!j.upP) { j.upP = true; this.pose('up', 0.15); }
      if (!j.cheer) { j.cheer = true; this.shout('WIFI’S BACK!', new THREE.Vector3(-j.side * 1.1, this.headY + 1.5, 0)); }
    }
  }
  private jobLose(dt: number, t: number) {
    const j = this.j;
    if (j.k === 'remote') {
      // it bounces off his head and away
      const m = j.m as THREE.Group; j.rv ??= new THREE.Vector3(-j.side * 1.6, 3.5, 0.8);
      if (!j.bonked) { j.bonked = true; this.host.audio.clunk(); }
      j.rv.y -= 12 * dt; m.position.addScaledVector(j.rv, dt); if (m.position.y < 0.05) { m.position.y = 0.05; j.rv.set(j.rv.x * 0.5, Math.abs(j.rv.y) * 0.35, 0); }
      m.rotation.z += dt * 9;
    } else if (j.k === 'sock') {
      const m = j.picked as THREE.Group | undefined;
      if (m) { const h = this.handAt('R'); m.position.lerp(h, Math.min(1, dt * 8)); }
      for (const s of j.socks as THREE.Group[]) if (s !== m) s.position.y -= dt * 3 * Math.min(1, t * 2);
      (j.ref as THREE.Group).position.y = Math.max(0.1, (j.ref as THREE.Group).position.y - dt * 2);
    } else if (j.k === 'pancake') {
      // up it goes and comes down on his face
      const c = j.cake as THREE.Mesh, h = this.headAt();
      j.cs ??= c.position.clone();
      const u = Math.min(1, t / 0.45);
      if (u < 1) { c.position.set(THREE.MathUtils.lerp(j.cs.x, h.x, u), THREE.MathUtils.lerp(j.cs.y, h.y, u) + Math.sin(Math.PI * u) * 1.2, THREE.MathUtils.lerp(j.cs.z, h.z + 0.22, u)); c.rotation.x = u * Math.PI * 2.5; }
      else { c.position.set(h.x, h.y, h.z + 0.2); c.rotation.set(Math.PI / 2, 0, this.pivot.rotation.z); if (!j.splat) { j.splat = true; this.host.audio.squelch(); } }
      (j.pan as THREE.Group).position.y = Math.max(0.04, (j.pan as THREE.Group).position.y - dt * 3);
      if (j.d >= 1.1 && !j.smoke) { j.smoke = true; this.shout('BEEP BEEP BEEP', new THREE.Vector3(0, this.headY + 1.6, 0)); }
    } else if (j.k === 'spider') {
      // up his leg and into his sock
      const m = j.m as THREE.Group, h = this.dad!.nodes.Foot_L ? (() => { const v = new THREE.Vector3(); this.dad!.nodes.Foot_L.getWorldPosition(v); return v; })() : new THREE.Vector3();
      m.position.lerp(h.add(new THREE.Vector3(0, 0.1, 0.25)), Math.min(1, dt * 7));
      for (const [i, l] of (m.userData.legs as THREE.Group[]).entries()) l.rotation.x = Math.sin(this.t * 40 + i) * 0.5;
      if (t > 0.5) m.visible = false;
    } else if (j.k === 'wifi') {
      const leds = (j.m as THREE.Group).userData.leds as THREE.Mesh[];
      for (const [i, l] of leds.entries()) { const mm = l.material as THREE.MeshStandardMaterial; const on = Math.sin(this.t * 20) > 0; mm.color.set(on ? 0xff2a1a : 0x222222); mm.emissive.set(on ? 0xff2a1a : 0); mm.emissiveIntensity = on ? 1.6 : 0; const d = this.ui.leds.children[i] as HTMLElement; d.style.background = on ? '#ff2a1a' : '#3a3236'; d.style.boxShadow = on ? '0 0 14px #ff2a1a' : 'none'; }
      if (!j.yelled && this.decided === 'whiff') { j.yelled = true; this.shout('NOOOO!', new THREE.Vector3(-j.side * 1.2, this.headY + 1.6, 0)); }
    }
  }
  private handAt(s: 'L' | 'R') { const v = new THREE.Vector3(); const b = this.dad?.nodes['Hand_' + s]; if (b) b.getWorldPosition(v); else v.set(s === 'L' ? 0.4 : -0.4, 1, 0.2); return v; }
  private pxPerUnit() { const r = this.host.renderer.domElement.getBoundingClientRect(); const a = this.scr(new THREE.Vector3(0, 0, 0)), b = this.scr(new THREE.Vector3(1, 0, 0)); void r; return Math.abs(b.x - a.x); }

  /** test hook: hold Dad in a raw pose */
  poseRaw(ov: Ov) { const o: Ov = {}; for (const k of new Set([...Object.keys(this.snap), ...Object.keys(ov)])) o[k] = (ov[k] ?? this.snap[k]).slice() as [number, number, number]; this.from = o; this.to = o; this.cur = o; this.pu = 1; }
  /** test hook: the state of things */
  debug() { return { phase: this.phase, i: this.i, lives: this.lives, kind: this.list[this.i]?.kind, pt: this.pt, j: { at: this.j.at, W: this.j.W, g: this.j.g, w0: this.j.w0, d: this.j.d, T: this.j.T } }; }
  /** test hook: jump to job n with that kind */
  force(kind: Kind, n = 0) { this.i = n; this.list[n] = { kind, v: this.list[n]?.v ?? 0.3 }; this.ui.note.classList.add('hide'); this.cardIn(); }
  /** test hook: tap at the right moment / somewhere */
  tapAt(x: number, y: number) { this.tap(x, y); }
  /** test hook: where a job's thing is on the screen */
  where(): { x: number; y: number } | null {
    const j = this.j;
    if (j.k === 'sock') { const m = (j.socks as THREE.Group[]).find((s) => s.userData.match)!; return this.scr(m.position); }
    if (j.k === 'spider') return this.scr((j.m as THREE.Group).position);
    return null;
  }
}

function cap(s: string) { return s.charAt(0) + s.slice(1).toLowerCase().replace(/!$/, '').replace('wifi', 'Wifi'); }
function sim(a: { body: number; band: number }, b: { body: number; band: number }) { return (a.body === b.body ? 2 : 0) + (a.band === b.band ? 1 : 0); }
const CAKE = [[0, 0xf4e6bd], [0.45, 0xeccb7e], [0.62, 0xdc9a3e], [0.8, 0x8a4a1c], [1.05, 0x2b1a10]] as const;
const ca = new THREE.Color(), cb = new THREE.Color();
function cakeCol(d: number) {
  for (let i = 0; i < CAKE.length - 1; i++) if (d <= CAKE[i + 1][0]) { const u = (d - CAKE[i][0]) / (CAKE[i + 1][0] - CAKE[i][0]); return ca.set(CAKE[i][1]).lerp(cb.set(CAKE[i + 1][1]), u); }
  return ca.set(CAKE[CAKE.length - 1][1]);
}

// ------------------------------------------------------------------ the card at the end, over the living room
const QUIPS: [number, string][] = [[10, 'Mom checked twice.'], [8, 'I had one job. It was ten jobs.'], [5, 'Most of a list is a list.'], [2, 'I tried. Write that down.'], [0, 'Five more minutes.']];
export function quip(n: number) { return QUIPS.find(([m]) => n >= m)![1]; }
/** what the family says when he comes back up: [who (3 Mom, 4 Dad, 0 Iris, 1 Lulu), line] */
export function homeTalk(n: number): [number, string][] {
  const word = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n];
  if (n >= 10) return [[3, 'All ten?'], [4, 'Don’t get used to it.']];
  if (n >= 7) return [[3, `You did ${word} things.`], [4, 'Don’t tell anyone.']];
  if (n >= 4) return [[3, `${cap1(word)} out of ten.`], [4, 'That’s a pass somewhere.']];
  if (n >= 1) return [[3, 'How’d it go?'], [4, 'There’s a spider in my sock. We’re friends now.']];
  return [[4, 'I was gone five minutes.'], [0, 'It’s Tuesday.']];
}
function cap1(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }
export function shareText(r: HoneyResult) {
  const g = r.marks.map((m) => (m === 'y' ? '🟩' : m === 'n' ? '🟥' : '⬜'));
  return `Couch World · Honey-Do #${r.listNo}\nDad did ${r.done} of 10\n${g.slice(0, 5).join('')}\n${g.slice(5).join('')}\n“${quip(r.done)}”`;
}
export function showCard(r: HoneyResult, face: string | undefined, again: () => void, closed: () => void) {
  let el = document.getElementById('hdCard');
  if (!el) { el = document.createElement('div'); el.id = 'hdCard'; document.body.appendChild(el); }
  el.className = '';
  el.innerHTML = `<div class="pc"><button class="x" aria-label="Close">✕</button>
    <div class="k">COUCH WORLD · LIST #${r.listNo}</div>
    <div class="face" style="background-image:url(${face ?? ''})"></div>
    <h3>Dad did<br>${r.done} of 10</h3>
    <div class="grid">${r.marks.map((m) => `<i class="${m}">${m === 'y' ? '✓' : m === 'n' ? '✕' : ''}</i>`).join('')}</div>
    <q>${quip(r.done)}</q>
    <div class="best">${r.first ? 'TODAY’S FIRST TRY' : `TODAY’S BEST: ${r.best} OF 10`} · NEW LIST TOMORROW</div>
    <button class="send">SEND TO MOM<small>share the card</small></button>
    <div class="copied"></div>
    <div class="row"><button class="again">Try today’s list again</button></div></div>`;
  const close = () => { el!.className = 'off'; closed(); };
  (el.querySelector('.x') as HTMLElement).onclick = close;
  el.onclick = (e) => { if (e.target === el) close(); };
  (el.querySelector('.again') as HTMLElement).onclick = () => { el!.className = 'off'; again(); };
  (el.querySelector('.send') as HTMLElement).onclick = async () => {
    const text = shareText(r) + '\n' + location.href.split('?')[0];
    const note = el!.querySelector('.copied') as HTMLElement;
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch { /* cancelled */ return; }
    try { await navigator.clipboard.writeText(text); note.textContent = 'Copied. Paste it to Mom.'; } catch { note.textContent = 'Could not copy on this one.'; }
  };
}
export function hideCard() { const el = document.getElementById('hdCard'); if (el) el.className = 'off'; }
/** the note on the home screen: today's list, ticked off as far as today's best went */
export function noteButton(onTap: () => void) {
  ensureCss();
  const b = document.createElement('button'); b.className = 'fam hdfam'; b.id = 'honeyBtn'; b.style.setProperty('--r', '3deg'); b.setAttribute('aria-label', "Today's Honey-Do list");
  b.onclick = (e) => { e.stopPropagation(); onTap(); };
  paintNote(b); return b;
}
export function paintNote(b: HTMLElement | null) {
  if (!b) return;
  const s = honeySave(), l = dayList(), firstMarks = s.first;
  b.innerHTML = `<b>HONEY-DO</b>${l.slice(0, 3).map((x, i) => `<span class="${firstMarks?.[i] === 'y' ? 'y' : ''}">${shortName(x.kind)}</span>`).join('')}<em>${s.plays ? `best ${s.best}/10` : `LIST #${listNo()}`}</em>`;
}
function shortName(k: Kind) { return { remote: 'remote', sock: 'sock', pancake: 'pancake', spider: 'spider', wifi: 'wifi' }[k]; }
