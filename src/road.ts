// PLUNGER GAME: ROAD TRIP (Luke 2026-12-09: "I say we go all in on the windshield. Wherever the car is is the setting ...
// Day night rain thunder snow hot cold bugs ... But maybe it's just a family vacation.")
// We are in the family car looking out through the windshield. Dad is out on the glass with a toilet plunger while the
// road rushes at us. Flick = he flies that way and plunges on (swings under the cup); tap = he pops straight out off the
// glass and back. Bugs, bird droppings and vacation junk slide down the glass; the wiper sweeps right across (be off the
// glass). Hit while stuck on = wiped down the windshield. The cup only holds a moment. One number: things dodged.
// Same play as phone.ts (the phone-screen test), new setting.
import * as THREE from 'three';
import type { CastHero } from './cast';
import type { Audio } from './audio';
import { makeCup, HANG, SLAM, PUSH, FLY, STAB, canvasTex, ringTex, fogTex, glassTex, type Ov } from './plunge';

export interface RoadHost {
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
const GY = -7.2;             // the road, far enough down that its near edge hides behind the dashboard
const CUP = 0.68;            // the cup's size
const FLICK = 2.0;           // a flick this long on the glass sends him this many times as far
const MAXD = 6.2, MIND = 1.3; // the farthest and the least a flick moves the cup
const TAP_MAX = 0.28;        // less movement than this is a tap: pop straight out and back
const POP = 0.52;            // how long a pop keeps him off the glass

const LINES = [
  'The wipers work.',
  'Are we there yet?',
  'Next rest stop. Please.',
  'That was a June bug. It’s July.',
  'Tell your mother to pull over.',
  'I had the right of way.',
  'I can see our house from here. I miss it.',
  'Five more miles.',
  'Of all the tools. I know.',
  'The plunger held. I didn’t.',
  'Put it back in the bathroom. Don’t wash it.',
  'Nobody touch the washer fluid.',
  'This is still better than the middle seat.',
];
const WIDE = 4, SMALL = 8;
/** the family in the car, and what Dad says back through the glass */
const CHAT: [string, string, string][] = [
  ['MOM', 'Is that the bathroom plunger?', 'It’s the only plunger.'],
  ['IRIS', 'Why a plunger?', 'It was by the door.'],
  ['MOM', 'We own a squeegee.', 'We own a lot of things.'],
  ['LULU', 'Did you wash it first?', 'Don’t ask me that.'],
  ['MOM', 'There’s a ladder in the garage.', 'I’ve got a plunger.'],
  ['IRIS', 'Is that the upstairs one?', 'Downstairs.'],
  ['LULU', 'Ew.', 'Yeah.'],
  ['MOM', 'That goes back in the bathroom.', 'It’s seen things. It needs this.'],
  ['IRIS', 'Other dads have a scraper.', 'Other dads fall off.'],
  ['MOM', 'I’m buying a new plunger.', 'This one has a job now.'],
  ['LULU', 'It’s kissing the window.', 'It’s working, Lulu.'],
  ['MOM', 'People are staring.', 'They’ve never seen it done right.'],
  ['LULU', 'Dad’s on the car again.', 'I’m on the glass. There’s a difference.'],
  ['IRIS', 'Who’s driving?', 'Don’t worry about it.'],
  ['MOM', 'You missed one.', 'I’m aware.'],
  ['IRIS', 'Can Dad hear us?', 'Unfortunately.'],
  ['LULU', 'I have to pee.', 'So do I. I have bigger problems.'],
  ['MOM', 'The wipers work, you know.', 'They work on me.'],
  ['IRIS', 'Dad, you’re blocking the view.', 'I am the view.'],
  ['LULU', 'A bug looked at me.', 'It’s looking at all of us.'],
  ['MOM', 'Did you pack the charger?', 'Not a great time.'],
  ['IRIS', 'Is this Dad’s job?', 'Apparently.'],
  ['LULU', 'Can I have a turn?', 'No.'],
  ['MOM', 'You could have used a rag.', 'I had a plunger.'],
  ['IRIS', 'Are we there yet?', 'I’m ahead of you. Ask me.'],
  ['MOM', 'Wave to the nice people.', 'They’re filming.'],
  ['LULU', 'Dad, what’s that one?', 'It was a moth.'],
  ['MOM', 'Is this covered by insurance?', 'I’m not asking.'],
  ['IRIS', 'Mom says five more minutes.', 'That’s my line.'],
  ['LULU', 'Your shirt’s untucked.', 'Thank you, Lulu.'],
];
const WIPER_SAY: [string, string][] = [['MOM', 'Sorry! Wrong lever.'], ['LULU', 'I pressed a button.'], ['IRIS', 'What does this one do?'], ['MOM', 'Was that me?'], ['LULU', 'Again!']];
const STOP_SAY: [string, string, string][] = [
  ['MOM', 'Fill it up. And get down.', 'Nobody buy jerky.'],
  ['IRIS', 'It’s just a fork.', 'It’s the biggest one.'],
  ['MOM', 'It has a pool.', 'It has a pool-shaped area.'],
  ['LULU', 'Can we go in the maze?', 'I’m already lost.'],
  ['MOM', 'Don’t tell Grandma.', 'She’s watching from the window.'],
];
const MAXB = 12;   // this many bugs on the glass and nobody can see the road
const STOPS = ['GAS STATION', 'WORLD’S BIGGEST FORK', 'MOTEL', 'CORN MAZE', 'GRANDMA’S'];   // how many wide things and small things there are pictures for

const SAVE = 'cw.road.v1';
interface PSave { best: number; plays: number }
function load(): PSave { let s: PSave = { best: 0, plays: 0 }; try { s = { ...s, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch { /* blocked */ } return s; }
function store(s: PSave) { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* blocked */ } }

const mat = (c: number, r = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function skyTex() {
  // the sky fills the top half of the windshield; the horizon sits in the middle
  const t = canvasTex(8, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3f8fd9'); gr.addColorStop(0.36, '#8ec6ee'); gr.addColorStop(0.5, '#e9f1e4'); gr.addColorStop(0.51, '#a8b070'); gr.addColorStop(1, '#a8b070'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function asphaltTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#4a4c52'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect((i * 97) % 256, (i * 61 + (i >> 2) * 7) % 256, 2, 2); }
    g.fillStyle = '#f4f1e6'; g.fillRect(10, 0, 8, 256); g.fillRect(238, 0, 8, 256);      // the edge lines
    g.fillStyle = '#f2c23c'; g.fillRect(123, 0, 10, 130);                                  // the centre dashes
  });
}
function hillsTex() {
  const t = canvasTex(1024, 128, (g) => {
    g.clearRect(0, 0, 1024, 128);
    for (const [c, base, amp, f] of [['#8fa8c4', 60, 34, 0.011], ['#7c9a72', 88, 22, 0.023]] as [string, number, number, number][]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, 128);
      for (let x = 0; x <= 1024; x += 8) g.lineTo(x, base - Math.sin(x * f) * amp - Math.sin(x * f * 2.7 + 1) * amp * 0.4);
      g.lineTo(1024, 128); g.fill();
    }
  });
  t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function dashTex() {
  // the bottom of the windshield from inside: the wood-panel wagon's hood past the glass, then the dashboard
  const t = canvasTex(512, 128, (g) => {
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = '#8a3b2a'; g.beginPath(); g.moveTo(0, 128); g.lineTo(0, 52); g.quadraticCurveTo(256, 14, 512, 52); g.lineTo(512, 128); g.fill();
    const hl = g.createLinearGradient(0, 20, 0, 80); hl.addColorStop(0, 'rgba(255,255,255,.28)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.beginPath(); g.moveTo(0, 60); g.lineTo(0, 52); g.quadraticCurveTo(256, 14, 512, 52); g.lineTo(512, 60); g.quadraticCurveTo(256, 24, 0, 60); g.fill();
    g.fillStyle = '#1b1a1d'; g.beginPath(); g.moveTo(0, 128); g.lineTo(0, 92); g.quadraticCurveTo(256, 70, 512, 92); g.lineTo(512, 128); g.fill();
    g.fillStyle = '#2b2a2f'; g.beginPath(); g.moveTo(0, 100); g.lineTo(0, 92); g.quadraticCurveTo(256, 70, 512, 92); g.lineTo(512, 100); g.quadraticCurveTo(256, 78, 0, 100); g.fill();
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/** wide things off the roof rack and out of the windows: a road map, a beach towel, a burger wrapper, a newspaper */
function wideTex(i: number) {
  const t = canvasTex(640, 160, (g) => {
    g.clearRect(0, 0, 640, 160);
    g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
    const k = i % WIDE;
    if (k === 0) {   // the road map, half unfolded
      g.fillStyle = '#f3ecd6'; rr(g, 10, 12, 620, 132, 6); g.fill(); g.shadowColor = 'transparent';
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (let x = 165; x < 630; x += 155) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x, 144); g.stroke(); }
      g.fillStyle = '#bfe0c4'; g.beginPath(); g.ellipse(180, 70, 90, 40, 0.2, 0, 7); g.fill(); g.fillStyle = '#b9daf0'; g.beginPath(); g.ellipse(470, 96, 110, 30, -0.1, 0, 7); g.fill();
      g.strokeStyle = '#d8453a'; g.lineWidth = 6; g.beginPath(); g.moveTo(30, 110); g.bezierCurveTo(160, 20, 300, 150, 420, 60); g.lineTo(610, 40); g.stroke();
      g.strokeStyle = '#e0a030'; g.lineWidth = 4; g.beginPath(); g.moveTo(60, 30); g.bezierCurveTo(240, 120, 380, 20, 600, 120); g.stroke();
      g.fillStyle = '#d8453a'; g.beginPath(); g.arc(420, 60, 9, 0, 7); g.fill();
    } else if (k === 1) {   // a striped beach towel
      g.fillStyle = '#fbf8f0'; rr(g, 10, 14, 620, 128, 14); g.fill(); g.shadowColor = 'transparent';
      g.save(); rr(g, 10, 14, 620, 128, 14); g.clip(); const cs = ['#f2a33a', '#fbf8f0', '#3a9bd8', '#fbf8f0', '#e0569a', '#fbf8f0']; for (let x = 0; x < 640; x += 44) { g.fillStyle = cs[(x / 44) % cs.length]; g.fillRect(x, 0, 44, 160); } g.restore();
      g.fillStyle = 'rgba(255,255,255,.7)'; for (let y = 22; y < 140; y += 10) { g.fillRect(4, y, 10, 4); g.fillRect(626, y, 10, 4); }
    } else if (k === 2) {   // a burger wrapper
      g.fillStyle = '#f6efe0'; g.beginPath(); g.moveTo(20, 30); g.lineTo(200, 12); g.lineTo(420, 28); g.lineTo(624, 16); g.lineTo(610, 140); g.lineTo(380, 126); g.lineTo(180, 146); g.lineTo(14, 128); g.closePath(); g.fill(); g.shadowColor = 'transparent';
      g.fillStyle = '#d8453a'; for (let x = 40; x < 600; x += 90) for (let y = 34; y < 130; y += 44) { g.beginPath(); g.arc(x + (y % 88 ? 45 : 0), y, 13, 0, 7); g.fill(); }
      g.fillStyle = '#f2c23c'; g.font = '900 54px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BIG BURGER', 320, 82);
    } else {   // yesterday's newspaper
      g.fillStyle = '#e9e6dc'; rr(g, 10, 12, 620, 132, 4); g.fill(); g.shadowColor = 'transparent';
      g.fillStyle = '#231a1a'; g.font = '900 40px Nunito, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('LOCAL DAD STILL LOST', 28, 44);
      g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 76; y < 136; y += 12) { g.fillRect(28, y, 280, 5); g.fillRect(330, y, 180, 5); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(530, 70, 84, 62);
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/** small things that hit the glass: bug splats, a ladybug, a bee, a bird's present, a leaf */
function smallTex(i: number) {
  const t = canvasTex(160, 160, (g) => {
    g.clearRect(0, 0, 160, 160);
    const k = i % SMALL;
    const splat = (c: string, c2: string) => {
      g.fillStyle = c; g.beginPath(); for (let a = 0; a < 6.283; a += 0.35) { const r = 44 + Math.sin(a * 5 + k) * 14 + Math.cos(a * 3) * 8; g.lineTo(80 + Math.cos(a) * r, 80 + Math.sin(a) * r); } g.closePath(); g.fill();
      for (const [a, d, r] of [[0.5, 66, 8], [2.2, 68, 6], [3.9, 64, 9], [5.3, 70, 5]] as [number, number, number][]) { g.beginPath(); g.arc(80 + Math.cos(a + k) * d, 80 + Math.sin(a + k) * d, r, 0, 7); g.fill(); }
      g.fillStyle = c2; g.beginPath(); g.ellipse(72, 70, 18, 12, -0.5, 0, 7); g.fill();
    };
    const wings = () => { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(50, 56, 30, 14, -0.7, 0, 7); g.fill(); g.beginPath(); g.ellipse(110, 56, 30, 14, 0.7, 0, 7); g.fill(); };
    const eyes = (y: number) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(68, y, 9, 0, 7); g.arc(92, y, 9, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(70, y + 1, 4, 0, 7); g.arc(94, y + 1, 4, 0, 7); g.fill(); };
    if (k === 0) splat('#9fd03a', '#d6f07a');
    else if (k === 1) splat('#f0c93a', '#fff0a0');
    else if (k === 2) { splat('#f4f4ee', '#ffffff'); g.fillStyle = '#6b7b4a'; g.beginPath(); g.arc(88, 92, 10, 0, 7); g.fill(); }   // from a bird
    else if (k === 3) {   // a ladybug, still walking
      g.fillStyle = '#111'; g.beginPath(); g.arc(80, 44, 22, 0, 7); g.fill();
      g.fillStyle = '#d8352f'; g.beginPath(); g.ellipse(80, 92, 46, 52, 0, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.moveTo(80, 44); g.lineTo(80, 144); g.stroke();
      g.fillStyle = '#111'; for (const [x, y] of [[58, 76], [102, 76], [52, 110], [108, 110], [66, 132], [94, 132]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); } eyes(40);
    } else if (k === 4) {   // a bee
      wings(); g.fillStyle = '#f2c23c'; g.beginPath(); g.ellipse(80, 92, 40, 50, 0, 0, 7); g.fill();
      g.save(); g.beginPath(); g.ellipse(80, 92, 40, 50, 0, 0, 7); g.clip(); g.fillStyle = '#231a1a'; for (let y = 70; y < 150; y += 26) g.fillRect(30, y, 100, 12); g.restore(); eyes(62);
    } else if (k === 5) {   // a maple leaf
      g.fillStyle = '#d9722a'; g.beginPath(); for (let a = 0; a < 6.283; a += 0.2) { const r = 50 + Math.sin(a * 5) * 20; g.lineTo(80 + Math.cos(a - 1.57) * r, 78 + Math.sin(a - 1.57) * r); } g.closePath(); g.fill();
      g.strokeStyle = '#8a4516'; g.lineWidth = 5; g.beginPath(); g.moveTo(80, 60); g.lineTo(80, 152); g.stroke();
    } else if (k === 6) { wings(); g.fillStyle = '#2b2b30'; g.beginPath(); g.ellipse(80, 92, 30, 42, 0, 0, 7); g.fill(); eyes(66); }   // a fly
    else splat('#c98a3a', '#e8c080');   // mud
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

const CSS = `
#rd { position:fixed; inset:0; z-index:40; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; font-family:var(--slab); }
#rd.off { display:none; }
html.road #lvSheet { display:none; }
#rd .score { position:absolute; left:0; right:0; top:calc(16px + env(safe-area-inset-top)); text-align:center; font:400 clamp(48px,14vw,72px)/1 var(--slab); color:#fff; -webkit-text-stroke:4px #14122a; paint-order:stroke; text-shadow:0 5px 0 #14122a; pointer-events:none; }
#rd .goal { position:absolute; left:0; right:0; top:calc(96px + env(safe-area-inset-top)); text-align:center; font:400 13px/1 var(--type); letter-spacing:.16em; color:#fff; text-shadow:0 1px 3px rgba(0,0,0,.9); pointer-events:none; opacity:0; transition:opacity .2s; }
#rd .goal.on { opacity:1; }
#rd .goal.bad { color:#ffd23c; animation:rdPulse .25s ease-in-out infinite alternate; }
#rd .stop { position:absolute; left:50%; top:34%; transform:translate(-50%,-50%) rotate(-3deg) scale(0); background:#2f8a4f; color:#fff; border:4px solid #fff; border-radius:10px; padding:12px 18px 10px; font:400 clamp(22px,7vw,32px)/1.05 var(--slab); text-align:center; white-space:nowrap; box-shadow:0 6px 0 rgba(0,0,0,.3); transition:transform .25s cubic-bezier(.2,1.5,.4,1); pointer-events:none; }
#rd .stop.on { transform:translate(-50%,-50%) rotate(-3deg) scale(1); }
#rd .stop small { display:block; font:400 12px/1 var(--type); letter-spacing:.2em; margin-bottom:6px; opacity:.85; }
#rd .quit { all:unset; cursor:pointer; position:absolute; left:12px; top:calc(12px + env(safe-area-inset-top)); width:44px; height:44px; display:flex; align-items:center; justify-content:center; color:#fff; font:400 22px/1 system-ui; background:rgba(0,0,0,.3); border-radius:22px; z-index:2; }
#rd .ready { position:absolute; left:50%; top:calc(84px + env(safe-area-inset-top)); transform:translateX(-50%); text-align:center; width:min(90vw,420px); pointer-events:none; transition:opacity .2s; }
#rd .ready.hide { opacity:0; }
#rd .ready .tag { display:inline-block; background:#c8352f; color:#fff; font:400 13px/1 var(--type); letter-spacing:.26em; padding:6px 10px 5px 13px; transform:rotate(-2deg) translateY(10px); position:relative; z-index:1; }
#rd .ready h2 { margin:0; background:#231a1a; color:#fbf8f0; font:400 clamp(30px,9vw,44px)/1.02 var(--slab); padding:16px 16px 13px; border:3px solid #fbf8f0; box-shadow:0 6px 0 rgba(0,0,0,.3); transform:rotate(-1.5deg); }
#rd .ready .mom { display:inline-block; margin:14px 0 0; background:#fbf8f0; color:#231a1a; border-radius:10px; padding:8px 12px; font:400 15px/1.35 var(--type); text-align:left; box-shadow:0 3px 0 rgba(0,0,0,.25); }
#rd .ready .mom b { font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-right:6px; }
#rd .hint { position:absolute; left:0; right:0; bottom:calc(60px + env(safe-area-inset-bottom)); text-align:center; color:#fff; font:400 17px/1.3 var(--type); letter-spacing:.14em; text-shadow:0 1px 3px rgba(0,0,0,.9); animation:rdPulse 1s ease-in-out infinite alternate; pointer-events:none; transition:opacity .2s; }
#rd .hint.hide { opacity:0; animation:none; }
@keyframes rdPulse { to { opacity:.45; } }
#rd .over { position:absolute; left:50%; top:20%; width:min(82vw,330px); transform:translate(-50%,0) rotate(-2deg) scale(0); background:#fbf8f0; border-radius:12px; padding:14px 16px 14px; text-align:center; box-shadow:0 10px 0 rgba(0,0,0,.25), 0 14px 40px rgba(0,0,0,.4); transition:transform .3s cubic-bezier(.2,1.4,.4,1); pointer-events:none; }
#rd .over.on { transform:translate(-50%,0) rotate(-2deg) scale(1); }
#rd .over .k { font:400 12px/1 var(--type); color:#c8352f; letter-spacing:.22em; }
#rd .over .n { font:400 72px/1 var(--slab); color:#231a1a; margin:6px 0 0; }
#rd .over .b { font:400 15px/1 var(--type); color:#7a6a5a; letter-spacing:.12em; margin-top:4px; }
#rd .over .b.new { color:#2f8a4f; }
#rd .over .q { margin-top:12px; font:400 17px/1.25 var(--type); color:#231a1a; border-top:2px dashed #d9cfbd; padding-top:10px; }
#rd .over .q b { display:block; font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-bottom:4px; }
#rd .over .t { margin-top:12px; font:400 16px/1 var(--type); letter-spacing:.18em; color:#231a1a; opacity:0; transition:opacity .2s; }
#rd .over .t.on { opacity:1; animation:rdPulse 0.8s ease-in-out infinite alternate; }
#rd .say { position:absolute; max-width:min(60vw,220px); background:#fbf8f0; color:#231a1a; border-radius:12px; padding:7px 11px 8px; font:400 15px/1.2 var(--type); box-shadow:0 4px 0 rgba(0,0,0,.25); transform:translate(-50%,-100%); opacity:0; transition:opacity .12s; pointer-events:none; }
#rd .say.on { opacity:1; }
#rd .car { position:absolute; left:50%; bottom:calc(74px + env(safe-area-inset-bottom)); max-width:min(84vw,330px); width:max-content; transform:translate(-50%,10px); background:#231a1a; color:#fbf8f0; border:2px solid #fbf8f0; border-radius:12px; padding:8px 13px 9px; font:400 16px/1.25 var(--type); box-shadow:0 4px 0 rgba(0,0,0,.3); opacity:0; transition:opacity .15s, transform .15s; pointer-events:none; }
#rd .car.on { opacity:1; transform:translate(-50%,0); }
#rd .car b { font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#ffd23c; margin-right:7px; }
#rd .chain { position:absolute; left:50%; top:calc(118px + env(safe-area-inset-top)); transform:translateX(-50%) rotate(-4deg); font:400 30px/1 var(--slab); color:#ffd23c; -webkit-text-stroke:3px #14122a; paint-order:stroke; pointer-events:none; opacity:0; }
#rd .chain.on { opacity:1; animation:rdChain .18s ease-out; }
@keyframes rdChain { from { transform:translateX(-50%) rotate(-4deg) scale(1.7); } to { transform:translateX(-50%) rotate(-4deg) scale(1); } }
#rd .flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; }
#rd .flash.on { animation:rdFlash .2s ease-out; }
@keyframes rdFlash { from { opacity:.5; } to { opacity:0; } }
`;
function ensureCss() { if (document.getElementById('roadCss')) return; const st = document.createElement('style'); st.id = 'roadCss'; st.textContent = CSS; document.head.appendChild(st); }

type Phase = 'ready' | 'hang' | 'jump' | 'fall' | 'wiped' | 'over' | 'out';
interface Thing { m: THREE.Mesh; x: number; y: number; w: number; h: number; v: number; counted: boolean; kind: 'wide' | 'small'; fling?: number; born: number; pop?: number }
interface Mark { m: THREE.Mesh; t: number; life: number; kind: 'ring' | 'fog' | 'wave' | 'smear' }

export class RoadTrip {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  private hold = new THREE.Group();
  private dad: CastHero | null = null;
  private cup = makeCup();
  private handle: THREE.Mesh;
  private gauge: THREE.Mesh; private gaugeMat: THREE.MeshBasicMaterial;
  private glass: THREE.Mesh; private dash: THREE.Mesh; private dashH = 1.5;
  private roadT: THREE.Texture; private world = new THREE.Group(); private props: THREE.Object3D[] = [];
  private wiper = new THREE.Group(); private fan: THREE.Mesh; private wp = { phase: 'rest' as 'rest' | 'warn' | 'sweep', t: 0, ang: 0.07, dir: 1, next: 8, len: 10 };
  private layer = new THREE.Group();
  private ghost = new THREE.Mesh(new THREE.RingGeometry(CUP * 0.7, CUP * 0.82, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
  private things: Thing[] = []; private marks: Mark[] = [];
  private wideT: THREE.Texture[] = []; private smallT: THREE.Texture[] = [];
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
  private chain = 0; private got = 0; private stop = 0; private need = 10; private gripMax = GRIP; private blind = false; private stopT = 0;
  private cur: Ov = {}; private target: Ov = HANG; private poseK = 12;
  active = false;

  constructor(private host: RoadHost) {
    ensureCss();
    this.scene.environment = host.env; this.scene.environmentIntensity = 0.55;
    this.scene.background = skyTex(); this.scene.fog = new THREE.Fog(0xe2ecdd, 70, 240);
    this.scene.add(new THREE.HemisphereLight(0xf2f7ff, 0x7a7350, 1.35));
    const key = new THREE.DirectionalLight(0xfff1dc, 1.6); key.position.set(-4, 8, 10); this.scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xbfd0ff, 0.5); fill.position.set(6, -2, 8); this.scene.add(fill, fill.target);
    this.cam.layers.enableAll();
    // the road ahead: we sit 3.2 up, in the right-hand lane; everything out there comes at us
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), mat(0xa8b070, 1)); ground.rotation.x = -Math.PI / 2; ground.position.set(0, GY, -352); this.world.add(ground);
    this.roadT = asphaltTex(); this.roadT.repeat.set(1, 30);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(20, 700), mat(0xffffff, 0.9, { map: this.roadT })); road.rotation.x = -Math.PI / 2; road.position.set(-4, GY + 0.02, -352); this.world.add(road);
    const hT = hillsTex(); hT.repeat.set(3, 1);
    const hills = new THREE.Mesh(new THREE.PlaneGeometry(1100, 46), new THREE.MeshBasicMaterial({ map: hT, transparent: true, fog: false, toneMapped: false })); hills.position.set(0, GY + 22.5, -330); this.world.add(hills);
    for (let i = 0; i < 16; i++) { const o = this.makeProp(i); o.position.z = -15 - i * 15; this.world.add(o); this.props.push(o); }
    this.scene.add(this.world);
    // the wiper: parked along the bottom, it sweeps right across the glass (be off the glass when it does)
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1, 0.34, 0.08), mat(0x141416, 0.6)); blade.position.x = 0.5; this.wiper.add(blade);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1, 0.13, 0.06), mat(0x8a8e96, 0.4, { metalness: 0.6 })); arm.position.set(0.3, 0.02, 0.07); arm.scale.x = 0.6; this.wiper.add(arm);
    this.wiper.userData.blade = blade; this.wiper.userData.arm = arm; this.scene.add(this.wiper);
    this.fan = new THREE.Mesh(new THREE.CircleGeometry(1, 40, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); this.fan.renderOrder = 3; this.scene.add(this.fan);
    this.dash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dashTex(), transparent: true, depthWrite: false, toneMapped: false })); this.dash.renderOrder = 9; this.scene.add(this.dash);
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glassTex(), transparent: true, depthWrite: false, opacity: 0.22, toneMapped: false })); this.glass.position.z = GZ; this.glass.renderOrder = 5; this.scene.add(this.glass);
    this.scene.add(this.layer); this.ghost.renderOrder = 7; this.ghost.visible = false; this.scene.add(this.ghost);
    this.handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 12), mat(0xc4945c, 0.6));
    this.scene.add(this.cup, this.handle, this.hold);
    this.gaugeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    this.gauge = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.7, 40), this.gaugeMat); this.gauge.renderOrder = 7; this.scene.add(this.gauge);

    const el = document.createElement('div'); el.id = 'rd'; el.className = 'off';
    el.innerHTML = `<div class="flash"></div><button class="quit" aria-label="Go home">✕</button>
      <div class="score">0</div><div class="goal"></div><div class="stop"></div>
      <div class="ready"><span class="tag">PLUNGER GAME · TEST 4</span><h2>ROAD TRIP</h2><div class="mom"><b>MOM</b> Why do you have the plunger?<br><b>DAD</b> I’m on the windshield.</div></div>
      <div class="hint">FLICK ONTO THE BUGS<br>TAP TO DODGE THE WIPER</div>
      <div class="over"><div class="k">BUGS PLUNGED</div><div class="n">0</div><div class="b">BEST 0</div><div class="q"><b>DAD</b><span></span></div><div class="t">TAP TO GO AGAIN</div></div>
      <div class="say"></div><div class="car"></div><div class="chain"></div>`;
    document.documentElement.appendChild(el); this.el = el;
    for (const k of ['flash', 'quit', 'score', 'goal', 'stop', 'ready', 'hint', 'over', 'say', 'car', 'chain']) this.ui[k] = el.querySelector('.' + k) as HTMLElement;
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
    this.el.classList.remove('off'); document.documentElement.classList.add('road');
    this.save = load();
    if (!this.wideT.length) { for (let i = 0; i < WIDE; i++) this.wideT.push(wideTex(i)); for (let i = 0; i < SMALL; i++) this.smallT.push(smallTex(i)); }
    this.measure();
    this.reset();
  }
  private finish() {
    if (!this.active) return;
    this.active = false; this.phase = 'out';
    const dad = this.dad!; dad.ov = null; dad.ovW = 1; dad.eyeShut = null; dad.nodes.Head?.scale.setScalar(1); if (dad.can) dad.can.visible = true;
    this.el.classList.add('off'); document.documentElement.classList.remove('road');
    this.host.done();
  }
  private reset() {
    for (const k of this.things) this.layer.remove(k.m); this.things = [];
    for (const k of this.marks) this.layer.remove(k.m); this.marks = [];
    this.ax = 0; this.ay = -1; this.th = -0.3; this.w = 0; this.grip = 0; this.z = 0; this.vy = 0; this.vx = 0; this.tilt = 0;
    this.wp.phase = 'rest'; this.wp.dir = 1; this.wp.ang = 0.07; this.wp.next = 8; this.wp.t = 0;
    this.chain = 0; this.got = 0; this.stop = 0; this.need = 10; this.gripMax = GRIP; this.blind = false; this.chatT = 3; this.reply = null; this.ui.car?.classList.remove('on'); this.ui.chain?.classList.remove('on');
    this.score = 0; this.time = 0; this.spawnT = 0.8; this.next = null; this.hitStop = 0; this.shake = 0; this.smooshT = -1; this.squash = 0; this.squashV = 0;
    this.ui.score.textContent = '0'; this.ui.score.style.opacity = '0';
    this.ui.ready.classList.remove('hide'); this.ui.hint.classList.remove('hide');
    this.ui.over.classList.remove('on'); (this.ui.over.querySelector('.t') as HTMLElement).classList.remove('on');
    this.ui.say.classList.remove('on');
    if (this.dad) { this.dad.eyeShut = null; this.dad.nodes.Head?.scale.setScalar(1); }
    this.hold.rotation.set(0, 0, 0);
    this.target = HANG; this.cur = { ...HANG };
    this.swing(0);
    this.go('ready');
    for (let i = 0; i < 5; i++) this.addBug(true);
    this.goalText();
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
      this.ui.ready.classList.add('hide'); this.ui.hint.classList.add('hide'); this.ui.score.style.opacity = '1'; this.ui.goal.classList.add('on');
      this.save.plays++; store(this.save); this.time = 0;
      this.act(act); return;
    }
    if (this.blind) return;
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
      this.ui.ready.classList.add('hide'); this.ui.hint.classList.add('hide'); this.ui.score.style.opacity = '1'; this.ui.goal.classList.add('on');
      this.save.plays++; store(this.save); this.time = 0;
      this.jumpTo(p.x, p.y); return;
    }
    if ((this.phase === 'hang' && this.t > 0.05) || this.phase === 'fall') { this.jumpTo(p.x, p.y); return; }
    if (this.phase === 'hang' || this.phase === 'jump') this.next = { pop: false, ...p };
  }
  /** shove off the glass, fly (off it), and bring the cup down on that spot */
  private jumpTo(tx: number, ty: number, dur = 0) {
    const j = this.jump;
    tx = THREE.MathUtils.clamp(tx, -this.gw + 0.6, this.gw - 0.6); ty = THREE.MathUtils.clamp(ty, -this.gh + L + 0.6 + this.dashH, this.gh - 1.4);
    this.popJ = dur > 0;
    if (!dur) {   // a bug near where he is headed: the cup goes for it
      let bd = 1.35; for (const k of this.things) if (k.kind === 'small' && k.pop === undefined) { const d = Math.hypot(k.x - tx, k.y - ty); if (d < bd) { bd = d; tx = k.x; ty = k.y; } }
    }
    if (this.phase === 'hang' || this.phase === 'ready') { this.host.audio.popOff(true); this.addMark('ring', this.ax, this.ay); }
    j.t = 0; j.x0 = this.x; j.y0 = this.y; j.cx = tx; j.cy = ty; j.x1 = tx; j.y1 = ty - L;
    const d = Math.hypot(j.x1 - j.x0, j.y1 - j.y0);
    j.dur = dur || 0.26 + Math.min(0.2, d * 0.03);
    j.from.copy(this.cup.position); j.fromQ.copy(this.cup.quaternion);
    this.target = PUSH; this.poseK = 30; this.smooshT = -1; this.next = null;
    this.go('jump');
  }
  private popJ = false;
  private land() {
    const j = this.jump;
    // the spot is taken: the cup bounces off whatever is there and he drops
    const hit = this.things.find((k) => k.kind === 'wide' && this.overlap(k, j.cx, j.cy, CUP * 0.5));
    this.x = j.x1; this.y = j.y1;
    if (hit) {
      this.host.audio.thonk(); this.host.vibrate(25); this.shake = 0.15; this.say('Taken.', 0.7); this.chain = 0; this.setChain();
      this.vy = 1.5; this.vx = (j.x1 - j.x0) * 0.6; this.target = FLY; this.poseK = 10; this.go('fall'); return;
    }
    this.ax = j.cx; this.ay = j.cy;
    // he swings in under the cup the way he was going
    const dx = j.x1 - j.x0;
    this.th = THREE.MathUtils.clamp(-dx * 0.16, -0.75, 0.75); this.w = THREE.MathUtils.clamp(dx * 0.8, -5, 5);
    this.grip = 0; this.squash = 1; this.squashV = 0; this.camPunch = 1; this.shake = 0.07; this.peelSq = 0;
    this.addMark('wave', this.ax, this.ay);
    const bug = this.things.find((k) => k.kind === 'small' && k.pop === undefined && Math.hypot(k.x - j.cx, k.y - j.cy) < 0.75);
    if (bug) {
      // got one: the cup sucks it off the glass, the grip is fresh, and the chain goes up
      bug.pop = 0; this.chain++; this.got++; this.score += Math.min(this.chain, 5); this.ui.score.textContent = String(this.score);
      this.gripMax = GRIP; this.hitStop = 0.05; this.camPunch = 1.5; this.shake = 0.1 + Math.min(0.14, this.chain * 0.02);
      const c = Math.min(this.chain, 10);
      this.host.audio.plungeOn(1); this.host.audio.tone('sine', 260 + c * 60, 520 + c * 90, 0.13, 0.22); this.host.vibrate(20 + c * 3);
      this.addMark('wave', this.ax, this.ay);
      this.setChain();
      if (this.chain === 5) this.carSay('LULU', 'Do it again!');
      else if (this.chain === 10) this.carSay('IRIS', 'Okay, that was cool.', 'Thank you.');
      else if (this.chain === 16) this.carSay('MOM', '…Fine. That was good.', 'Write that down.');
      else if (this.chain === 24) this.carSay('LULU', 'Dad is a superhero.', 'Dad is tired.');
      if (this.got >= this.need) this.reachStop(); else this.goalText();
    } else {
      this.host.audio.plungeOn(0.5); this.host.vibrate(12);
      if (!this.popJ) { if (this.chain >= 4 && Math.random() < 0.6) this.say(['Meant to do that.', 'Glass. Nice.', 'Still counts.', 'Nobody saw that.'][Math.floor(Math.random() * 4)], 1.3); this.chain = 0; this.setChain(); this.gripMax = GRIP * 0.55; }
      else if (this.wp.phase === 'rest' && Math.random() < 0.5) this.say(['Every time.', 'Not today.', 'I saw that, Lulu.'][Math.floor(Math.random() * 3)], 1.3);   // bare glass: it barely holds
    }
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
    fit(this.glass, GZ, 1.0);
    // the hood and dashboard along the bottom of the glass, and the wiper's pivot on it
    const dw = this.gw * 2 * 1.04; this.dashH = dw * 0.25 * 0.62; this.dash.scale.set(dw, dw * 0.25, 1); this.dash.position.set(0, -this.gh + dw * 0.125 - 0.05, GZ + 0.06);
    this.wp.len = Math.hypot(this.gw * 1.3, this.gh * 2) * 1.0;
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
    if (playing) { this.time += dt; this.spawnStep(dt); this.chatStep(dt); }
    this.worldStep(dt); this.wiperStep(dt, playing);
    // everything on the glass slides down
    for (let i = this.things.length - 1; i >= 0; i--) {
      const k = this.things[i]; if (this.phase !== 'ready') k.y -= k.v * dt;
      k.born += dt;
      if (k.kind === 'small') {
        if (k.pop !== undefined) {   // sucked into the cup
          k.pop += dt; const u = Math.min(1, k.pop / 0.16); k.m.position.x = k.x; k.m.scale.setScalar((1 - u) * (1 + 0.5 * Math.sin(u * 3.14))); k.m.rotation.z += dt * 20;
          if (u >= 1) { this.layer.remove(k.m); this.things.splice(i, 1); continue; }
        } else { const u = Math.min(1, k.born / 0.14); k.m.scale.setScalar(2.4 - 1.4 * u * (2 - u)); (k.m.material as THREE.MeshBasicMaterial).opacity = u; }
      }
      if (k.fling) { k.x += k.fling * dt; k.m.rotation.z += k.fling * 0.4 * dt; k.m.position.x = k.x; }   // the wiper got it
      k.m.position.y = k.y;
      if (k.y < -this.gh - 3 || Math.abs(k.x) > this.gw + 6) { this.layer.remove(k.m); this.things.splice(i, 1); }
    }
    switch (this.phase) {
      case 'ready': this.swing(dt, 0.6); if (Math.abs(this.w) < 0.25 && Math.abs(this.th) < 0.1) this.w = 0.7; break;
      case 'hang': {
        this.swing(dt, 1);
        this.grip += dt; const u = this.grip / this.gripMax;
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
        this.wipeV += 26 * dt; this.y -= this.wipeV * dt; this.x += this.wipeX * dt; this.wipeX *= 1 - dt * 2; this.ax = this.x; this.ay = this.y + L;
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
    this.things.push({ m, x, y, w: w * 0.92, h: h * 0.72, v: this.speed(), counted: false, kind, born: 0 });
  }
  private bugs() { let n = 0; for (const k of this.things) if (k.kind === 'small' && k.pop === undefined) n++; return n; }
  /** a bug hits the windshield and stays there */
  private addBug(quiet = false) {
    const x0 = this.gw - 0.9, yLo = -this.gh + L + 0.9 + this.dashH, yHi = this.gh - 1.7;
    for (let n = 0; n < 16; n++) {
      const x = (Math.random() * 2 - 1) * x0, y = yLo + Math.random() * (yHi - yLo);
      if (Math.hypot(x - this.ax, y - this.ay) < 1.6 || Math.hypot(x - this.x, y - this.y) < 1.2) continue;
      if (this.things.some((k) => k.kind === 'small' && Math.hypot(k.x - x, k.y - y) < 1.7)) continue;
      this.addThing('small', x, 1.4, 1.4, this.smallT[(this.nIcon++ * 3) % SMALL]);
      const k = this.things[this.things.length - 1]; k.y = y; k.v = 0; k.m.position.y = y; k.m.rotation.z = Math.random() * 6.28; if (quiet) k.born = 1;
      else { this.host.audio.tone('square', 190, 80, 0.05, 0.07); this.host.audio.tone('sine', 520, 160, 0.07, 0.08); }
      return;
    }
  }
  private goalText() {
    const n = this.bugs(), g = this.ui.goal;
    g.classList.toggle('bad', n >= MAXB - 3);
    g.textContent = n >= MAXB - 3 ? 'CAN’T SEE THE ROAD!' : `${STOPS[this.stop % STOPS.length]} · ${Math.max(0, this.need - this.got)} TO GO`;
  }
  /** enough bugs off the glass: they pull in somewhere, the glass is clean for a second, then it is faster */
  private reachStop() {
    const name = STOPS[this.stop % STOPS.length];
    this.ui.stop.innerHTML = `<small>YOU MADE IT TO</small>${name}`; this.ui.stop.classList.add('on'); this.stopT = 1.6;
    this.host.audio.magic(); this.host.vibrate(60); { const q = STOP_SAY[this.stop % STOP_SAY.length]; this.carSay(q[0], q[1], q[2], 3); }
    for (const k of this.things) if (k.kind === 'small' && k.pop === undefined) k.pop = 0; else if (k.kind === 'wide' && !k.fling) k.fling = k.x < 0 ? -16 : 16;
    this.stop++; this.got = 0; this.need += 4; this.spawnT = 1.8; this.gripMax = GRIP * 1.6; this.grip = 0;
    this.wp.next = Math.max(this.wp.next, this.time + 4);
    this.goalText();
  }
  private spawnStep(dt: number) {
    if (this.stopT > 0) { this.stopT -= dt; if (this.stopT <= 0) this.ui.stop.classList.remove('on'); }
    this.spawnT -= dt; if (this.spawnT > 0) return;
    const d = Math.min(1, (this.stop + this.got / this.need) / 5), W = this.gw * 2;
    this.spawnT = THREE.MathUtils.lerp(0.95, 0.42, d) * (0.8 + Math.random() * 0.4);
    if (this.stop > 0 && Math.random() < 0.14) {
      // something wide off the roof rack: this he does have to get out of the way of
      const w = Math.min(W * 0.5, 4.6), h = w * 0.25; let side = Math.random() < 0.5 ? -1 : 1; if (side === this.lastSide) side = -side; this.lastSide = side;
      this.addThing('wide', side * (W / 2 - w / 2 - 0.1), w, h, this.wideT[this.nNote++ % WIDE]); this.things[this.things.length - 1].v = 5 + this.stop * 0.6; return;
    }
    this.addBug(); this.goalText();
    if (this.bugs() >= MAXB && (this.phase === 'hang' || this.phase === 'jump')) {
      // the whole windshield is bugs
      this.blind = true; this.host.audio.oof(); this.carSay('MOM', 'I CAN’T SEE!', '', 2); this.next = null;
      this.vx = 0; this.vy = 2; this.target = FLY; this.poseK = 10; this.go('fall');
    }
  }
  // ---- the road and what stands beside it
  private makeProp(i: number) {
    const g = new THREE.Group(), k = i % 5, side = i % 2 ? 1 : -1;
    if (k === 0 || k === 3) {   // a pine
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 2, 6), mat(0x6b4a32)); t.position.y = 1; g.add(t);
      for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 - j * 0.5, 3, 8), mat(0x3f7a44, 0.95)); c.position.y = 3 + j * 1.7; g.add(c); }
    } else if (k === 1) {   // a round tree
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3, 6), mat(0x6b4a32)); t.position.y = 1.5; g.add(t);
      const c = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), mat(0x5b9844, 0.95)); c.position.y = 5; g.add(c);
    } else if (k === 2) {   // a telephone pole
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 9, 6), mat(0x5a4636)); t.position.y = 4.5; g.add(t);
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.18), mat(0x5a4636)); b.position.y = 8.2; g.add(b);
    } else {   // a highway sign
      for (const x of [-1.6, 1.6]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 6), mat(0x9aa0a6, 0.5)); t.position.set(x, 2, 0); g.add(t); }
      const b = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 0.1), mat(0x2f7a4c, 0.6)); b.position.y = 4.6; g.add(b);
      const l = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 0.12), mat(0xf4f1e6, 0.6)); l.position.y = 4.9; g.add(l); const l2 = l.clone(); l2.scale.x = 0.6; l2.position.y = 4.2; g.add(l2);
    }
    g.userData.side = side; g.scale.setScalar(1.5); g.position.set(side < 0 ? -17 - (i * 7 % 12) : 9 + (i * 5 % 12), GY, 0);
    return g;
  }
  private worldStep(dt: number) {
    const v = this.phase === 'over' || this.phase === 'ready' ? 26 : 30 + this.speed() * 2.2;   // the faster things come, the faster we drive
    this.roadT.offset.y += v * dt / (700 / 30);
    for (const o of this.props) { o.position.z += v * dt; if (o.position.z > -3) o.position.z -= 240 + Math.random() * 20; }
    this.world.position.y = Math.sin(this.t * 31) * 0.012 + Math.sin(this.t * 13) * 0.02;   // road rumble
  }
  // ---- the wiper
  private pivot() { return { x: -this.gw * 0.12, y: -this.gh + this.dashH * 0.72 }; }
  private wiperStep(dt: number, playing: boolean) {
    const w = this.wp; w.t += dt;
    if (w.phase === 'rest') { if (playing && this.time > w.next) { w.phase = 'warn'; w.t = 0; this.host.audio.rubberSqueak(0.2); const q = WIPER_SAY[Math.floor(Math.random() * WIPER_SAY.length)]; this.carSay(q[0], q[1], '', 1.6); } }
    else if (w.phase === 'warn') {
      // it twitches and the glass in its way flashes: about a second to get off
      if (w.t > 0.45 && w.t - dt <= 0.45) this.host.audio.rubberSqueak(0.6);
      if (w.t > 0.95) { w.phase = 'sweep'; w.t = 0; this.host.audio.tone('sawtooth', 160, 90, 0.5, 0.12); this.host.audio.rubberSqueak(1); }
    } else {
      const u = Math.min(1, w.t / 0.5), e = u * u * (3 - 2 * u), a0 = w.dir > 0 ? 0.07 : Math.PI - 0.07, a1 = w.dir > 0 ? Math.PI - 0.07 : 0.07;
      w.ang = a0 + (a1 - a0) * e;
      const p = this.pivot(), bx = Math.cos(w.ang), by = Math.sin(w.ang);
      const dist = (px: number, py: number) => { const t = THREE.MathUtils.clamp((px - p.x) * bx + (py - p.y) * by, 0, w.len); return Math.hypot(px - p.x - bx * t, py - p.y - by * t); };
      // it clears the glass: anything it reaches is thrown off sideways
      for (const k of this.things) if (k.kind === 'wide' && !k.fling && dist(k.x, k.y) < 0.7) { k.fling = (w.dir > 0 ? -1 : 1) * 16; }
      if (this.phase === 'hang' && this.t > 0.03) { const sx = Math.sin(this.th), cy = Math.cos(this.th); if (dist(this.ax, this.ay) < 0.42 || dist(this.ax + sx * L * 0.6, this.ay - cy * L * 0.6) < 0.4) { this.wipe(w.dir > 0 ? -1 : 1); } }
      if (u >= 1) { w.phase = 'rest'; w.dir = -w.dir; w.next = this.time + THREE.MathUtils.lerp(7.5, 4.5, Math.min(1, this.time / 55)) + Math.random() * 2; }
    }
    if (w.phase === 'rest') w.ang = w.dir > 0 ? 0.07 : Math.PI - 0.07;
    const tw = w.phase === 'warn' ? Math.sin(w.t * 34) * 0.05 * w.dir + 0.05 * w.dir : 0;
    const p = this.pivot(); this.wiper.position.set(p.x, p.y, GZ - 0.05); this.wiper.rotation.z = w.ang + tw;
    (this.wiper.userData.blade as THREE.Mesh).scale.x = w.len; (this.wiper.userData.blade as THREE.Mesh).position.x = w.len / 2; (this.wiper.userData.arm as THREE.Mesh).scale.x = w.len * 0.62; (this.wiper.userData.arm as THREE.Mesh).position.x = w.len * 0.31;
    this.fan.position.set(p.x, p.y, GZ - 0.06); this.fan.scale.setScalar(w.len);
    (this.fan.material as THREE.MeshBasicMaterial).opacity = w.phase === 'warn' ? 0.2 + 0.12 * Math.sin(w.t * 20) : 0;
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
    return this.things.some((k) => k.kind === 'wide' && pts.some(([px, py, r]) => this.overlap(k, px, py, r)));
  }
  private wipeX = 0;
  private wipe(side = 0) {
    this.wipeX = side * 9;
    this.go('wiped'); this.hitStop = 0.12; this.shake = 0.4; this.wipeV = this.speed() * 0.7; this.smearT = 0;
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.host.audio.oof(); this.host.audio.clunk(); this.host.vibrate(70);
    this.dad!.eyeShut = 0.3; this.target = { ...HANG, UpperArm_L: [0.2, 0, 2.0], UpperArm_R: [0.2, 0, -2.0], UpperLeg_L: [0, 0, 0.5], UpperLeg_R: [0, 0, -0.5] }; this.poseK = 30;
    this.ui.score.style.opacity = '0.35'; this.ui.say.classList.remove('on');
  }
  private end() {
    this.line = this.blind ? 'I can’t see the road. So we’re even.' : LINES[Math.floor(Math.random() * LINES.length)];
    const nb = this.score > this.save.best; if (nb) { this.save.best = this.score; store(this.save); }
    (this.ui.over.querySelector('.n') as HTMLElement).textContent = String(this.score);
    const b = this.ui.over.querySelector('.b') as HTMLElement; b.textContent = nb && this.score > 0 ? 'NEW BEST!' : `BEST ${this.save.best}`; b.classList.toggle('new', nb && this.score > 0);
    (this.ui.over.querySelector('.q span') as HTMLElement).textContent = this.line;
    this.ui.over.classList.add('on'); this.ui.score.style.opacity = '0'; this.ui.goal.classList.remove('on'); this.ui.stop.classList.remove('on'); this.ui.chain.classList.remove('on');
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
    if (dg && lv && Math.hypot(lv.x, lv.y) >= TAP_MAX && this.phase !== 'over' && this.phase !== 'wiped') { const a = this.aim(lv); this.ghost.visible = true; this.ghost.position.set(THREE.MathUtils.clamp(a.x, -this.gw + 0.6, this.gw - 0.6), THREE.MathUtils.clamp(a.y, -this.gh + L + 0.6 + this.dashH, this.gh - 1.4), GZ + 0.02); } else this.ghost.visible = false;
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
      const u = this.phase === 'hang' ? Math.min(1, this.grip / this.gripMax) : 0, peel = u > 0.4 ? (u - 0.4) / 0.6 : 0;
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
  private sayT = 0; private carT = 0; private chatT = 3; private chatN = 0; private chatO: number[] = []; private reply: { text: string; t: number } | null = null; private quietT = 0;
  /** somebody in the car says something (a dark bubble down by the dash); Dad may answer a beat later */
  private carSay(who: string, text: string, back = '', secs = 2.6) {
    const c = this.ui.car; c.innerHTML = `<b>${who}</b>${text}`; c.classList.add('on'); const my = ++this.carT; setTimeout(() => { if (this.carT === my) c.classList.remove('on'); }, secs * 1000);
    this.reply = back ? { text: back, t: 1.15 } : null; this.chatT = 7 + Math.random() * 3;
  }
  private chatStep(dt: number) {
    if (this.reply) { this.reply.t -= dt; if (this.reply.t <= 0) { if (this.phase === 'hang' || this.phase === 'jump') this.say(this.reply.text, 2); this.reply = null; } }
    this.chatT -= dt; if (this.chatT > 0 || this.wp.phase !== 'rest' || this.stopT > 0) return;
    if (this.bugs() >= MAXB - 3) { this.carSay('MOM', 'I can’t see the road.', 'Neither can I. I’m facing you.'); return; }
    if (!this.chatO.length) { this.chatO = CHAT.map((_, i) => i); for (let i = this.chatO.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.chatO[i], this.chatO[j]] = [this.chatO[j], this.chatO[i]]; } }
    // the first thing anybody says is about the plunger
    const c = CHAT[this.chatN++ === 0 ? Math.floor(Math.random() * 12) : this.chatO.pop()!]; this.carSay(c[0], c[1], c[2]);
  }
  private setChain() { const c = this.ui.chain; if (this.chain >= 2) { c.textContent = 'x' + this.chain; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); } else c.classList.remove('on'); }
  private say(text: string, secs: number) { const s = this.ui.say; s.textContent = text; s.classList.add('on'); this.placeSay(); const my = ++this.sayT; setTimeout(() => { if (this.sayT === my) s.classList.remove('on'); }, secs * 1000); }
  private placeSay() {
    const s = this.ui.say; if (!s.classList.contains('on')) return;
    const v = new THREE.Vector3(); (this.dad?.nodes.Head ?? this.hold).getWorldPosition(v); v.y += 0.5; const p = this.scr(v);
    const r = this.host.renderer.domElement.getBoundingClientRect(), w = s.offsetWidth || 160;
    s.style.left = THREE.MathUtils.clamp(p.x + 50, r.left + w / 2 + 8, r.right - w / 2 - 8) + 'px'; s.style.top = Math.max(r.top + 110, p.y) + 'px';
  }

  /** test hooks */
  debug() { return { chain: this.chain, stop: this.stop, got: this.got, bugs: this.bugs(), phase: this.phase, x: +this.x.toFixed(2), y: +this.y.toFixed(2), score: this.score, time: +this.time.toFixed(1), things: this.things.length, gw: +this.gw.toFixed(2), gh: +this.gh.toFixed(2) }; }
  /** tap a spot given on the glass (x -1..1, y -1..1 of the screen) */
  /** flick by this much, measured on the glass (0,0 = a tap) */
  flickNow(vx: number, vy: number) { const r = this.host.renderer.domElement.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; this.drag = { id: -1, x, y, cx: x + vx / (2 * this.gw) * r.width, cy: y - vy / (2 * this.gh) * r.height }; this.release(); }
  tapNow(nx: number, ny: number) { const r = this.host.renderer.domElement.getBoundingClientRect(); this.tapAt(r.left + (nx + 1) / 2 * r.width, r.top + (1 - ny) / 2 * r.height); }
  /** a bot: when something is about to reach him it hops to the clearest spot (for pictures and to check it can be played) */
  auto = false;
  autoStep() {
    if (!this.auto || (this.phase !== 'hang' && this.phase !== 'fall')) return;
    const danger = (px: number, py: number, look: number) => this.things.some((k) => k.kind === 'wide' && Math.abs(k.x - px) < k.w / 2 + 0.95 && k.y - k.h / 2 < py + 1.2 + look && k.y + k.h / 2 > py - L - 1);
    const u = this.grip / this.gripMax;
    if (this.wp.phase === 'warn' && this.wp.t > 0.72 && this.phase === 'hang') { this.jumpTo(this.ax, this.ay, POP); return; }   // the wiper: pop off
    if (this.wp.phase !== 'rest') return;
    if (this.phase === 'hang' && this.t < 0.16) return;
    const bx = this.phase === 'hang' ? this.ax : this.x, by = this.phase === 'hang' ? this.ay : this.y + L;
    let best: Thing | null = null, bd = MAXD;
    for (const k of this.things) if (k.kind === 'small' && k.pop === undefined && !danger(k.x, k.y, 4)) { const d = Math.hypot(k.x - bx, k.y - by); if (d < bd && d > 0.3) { bd = d; best = k; } }
    if (best) this.jumpTo(best.x, best.y);
    else if (this.phase === 'fall' || u > 0.6 || danger(this.ax, this.ay, 3)) this.jumpTo(-Math.sign(bx || 1) * 1.5, Math.min(by + 2, 2));
  }
}
