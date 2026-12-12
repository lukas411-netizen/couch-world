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
  // Luke 2026-12-09: the bathroom is flooded, "make it feel a little more like you're in water". Still weighty (he
  // sinks with intent), but the water drags on him (DRAG below): a tap shoves him up and the water eats the speed, he
  // never falls as fast as in air, and he leans and settles a touch slower.
  { name: 'HEAVY', g: 30, kick: 10.5, maxFall: 12, speed: 4.2, gap: 4.5, space: 6.2 },
  { name: 'HEAVIER', g: 36, kick: 11.4, maxFall: 14, speed: 4.3, gap: 4.5, space: 6.2 },
  { name: 'DAD BOD', g: 44, kick: 12.4, maxFall: 16, speed: 4.4, gap: 4.6, space: 6.2 },
];
const DRAG = 0.9;          // water: speed lost per second (a share of it)
const GOAL = 30;           // pipes to clear to drain the room and free the toilet
const VIEW_H = 15, FLOOR = 0, CEIL = 12.6, MID = 5.3;
const HIT_R = 0.52;          // Dad and the can, a forgiving circle round his seat
const STEP = 1 / 120;
// the bits of Dad that must stay above the floor, with how far the body sticks out past the bone (head, hands, boots...)
const FLOOR_BONES: [string, number][] = [['Head', 0.2], ['Neck', 0.1], ['Chest', 0.16], ['Spine', 0.15], ['Hips', 0.15], ['Hand_L', 0.08], ['Hand_R', 0.08], ['LowerArm_L', 0.07], ['LowerArm_R', 0.07], ['UpperArm_L', 0.08], ['UpperArm_R', 0.08], ['Foot_L', 0.12], ['Foot_R', 0.12], ['Toes_L', 0.06], ['Toes_R', 0.06], ['LowerLeg_L', 0.08], ['LowerLeg_R', 0.08], ['UpperLeg_L', 0.1], ['UpperLeg_R', 0.1]];
const RZ = 1.0;   // Dad rides in front of the plumbing, so a bump never hides him behind it

const LINES = [
  'I’m fine. Don’t flush.',
  'Call a plumber. Call two.',
  'It’s not a clog. It’s a lifestyle.',
  'I’m one with the pipes now.',
  'This is why we don’t flush the wipes.',
  'Tell your mother I tried.',
  'I’ve seen things. Mostly pipes.',
  'Righty tighty. Lefty... ow.',
  'Five more minutes.',
  'I know that pipe personally now.',
  'Who flushed a sock?',
];

const WIN_LINES = ['Found the problem. It was a sock.', 'I’ve been to the bottom. It was Tuesday.', 'Nobody flush for a week.', 'I’m a plumber now. Don’t tell anyone.', 'You’re welcome. Don’t go in there.'];

const SAVE = 'cw.flap.v1';
interface FSave { best: number; feel: number; plays: number; wins?: number }
function load(): FSave { let s: FSave = { best: 0, feel: 0, plays: 0 }; try { s = { ...s, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch { /* blocked */ } if (!(s.feel >= 0 && s.feel < FEELS.length)) s.feel = 0; return s; }
function store(s: FSave) { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* blocked */ } }

// ------------------------------------------------------------------ looks
const mat = (c: number, r = 0.75, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
}
// the bathroom: mint tiles with white grout, and a little white hex tile floor
function tileTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#d9e2dc'; g.fillRect(0, 0, 256, 256);
    const cols = ['#5f9e86', '#64a38b', '#5a9881', '#68a68f'];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = cols[(x * 3 + y * 5) % 4]; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
      const gr = g.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
    }
  });
}
function floorTex() {
  return canvasTex(256, 128, (g) => {
    g.fillStyle = '#9a9ca0'; g.fillRect(0, 0, 256, 128);
    const r = 15, dx = r * 1.732, dy = r * 1.5;
    for (let row = -1; row < 128 / dy + 1; row++) for (let col = -1; col < 256 / dx + 1; col++) {
      const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy; g.fillStyle = (row * 7 + col * 3) % 11 === 0 ? '#2a2a30' : '#f4f2ec';
      g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5)); } g.fill();
    }
  });
}

// ---- the washroom: the plumbing behind Dad's bathroom wall (Luke 2026-12-08: "no more cheese ... washroom theme. Pipes
// bursting trying to unplug toilet"). Real household stuff, never matching pipe pairs: from the floor a copper riser with a
// red shut-off valve, a tower of toilet paper, or a white drain stack; from above a copper drop with a burst joint
// spraying, Mom's plunger coming down, or the shower rod's curtain.
const M: Partial<Record<string, THREE.Material>> = {};
function m(k: string) {
  if (M[k]) return M[k]!;
  const t: Record<string, () => THREE.Material> = {
    copper: () => new THREE.MeshStandardMaterial({ color: 0xc0784a, roughness: 0.32, metalness: 0.75 }),
    copperDk: () => new THREE.MeshStandardMaterial({ color: 0x8e5230, roughness: 0.4, metalness: 0.7 }),
    green: () => new THREE.MeshStandardMaterial({ color: 0x6fa58c, roughness: 0.5, metalness: 0.4 }),   // a bit of old verdigris on a joint
    chrome: () => new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: 0.15, metalness: 0.95 }),
    pvc: () => new THREE.MeshStandardMaterial({ color: 0xf1efe8, roughness: 0.55 }),
    primer: () => new THREE.MeshStandardMaterial({ color: 0x7a4bb0, roughness: 0.6 }),   // the purple primer smear on every white joint
    valve: () => new THREE.MeshStandardMaterial({ color: 0xc8352f, roughness: 0.45, metalness: 0.2 }),
    tp: () => new THREE.MeshStandardMaterial({ map: tpTex(), roughness: 0.95 }),
    tpTop: () => new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 1 }),
    core: () => new THREE.MeshStandardMaterial({ color: 0x9a7448, roughness: 0.9, side: THREE.DoubleSide }),
    rubber: () => new THREE.MeshStandardMaterial({ color: 0xb8201c, roughness: 0.4 }),
    wood: () => new THREE.MeshStandardMaterial({ color: 0xb88a52, roughness: 0.7 }),
    curtain: () => new THREE.MeshStandardMaterial({ map: curtainTex(), roughness: 0.8, side: THREE.DoubleSide }),
  };
  M[k] = t[k](); return M[k]!;
}
function tpTex() { return canvasTex(128, 64, (g) => { g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, 128, 64); g.fillStyle = 'rgba(0,0,0,.05)'; for (let x = 0; x < 128; x += 8) g.fillRect(x, 0, 1, 64); g.fillStyle = 'rgba(150,170,200,.18)'; for (let y = 6; y < 64; y += 14) for (let x = 4; x < 128; x += 14) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } }, [2, 1]); }
function curtainTex() { return canvasTex(128, 128, (g) => { g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e7a6b0'; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 14, 128); g.fillStyle = 'rgba(0,0,0,.07)'; for (let x = 0; x < 128; x += 16) g.fillRect(x + 12, 0, 4, 128); }, [3, 4]); }
const cyl = (r: number, h: number, mk: string, seg = 24) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m(mk));

type Bot = 'riser' | 'tp' | 'drain';
type Top = 'drop' | 'plunger' | 'curtain';
export interface Piece { g: THREE.Group; hw: number; jets: THREE.Vector3[] }
/** from the floor, its top at y 0 of the group, running down out of sight */
function fromFloor(k: Bot, seed: number): Piece {
  const g = new THREE.Group();
  if (k === 'tp') {
    // a tower of toilet paper: rolls stacked a little crooked, the top one showing its cardboard tube
    let y = 0;
    for (let i = 0; y > -16; i++) {
      const roll = new THREE.Group(), r = cyl(0.7, 0.82, 'tp', 28); roll.add(r);
      if (i === 0) { const top = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.7, 28), m('tpTop')); top.rotation.x = -Math.PI / 2; top.position.y = 0.411; roll.add(top); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.83, 20, 1, true), m('core')); roll.add(c); const hole = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), new THREE.MeshBasicMaterial({ color: 0x2a1c10 })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.3; roll.add(hole); }
      // a loose sheet hanging off the top roll
      if (i === 0 && seed % 2) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.9), m('tpTop')); sh.position.set(0.15, -0.3, 0.705); roll.add(sh); }
      roll.position.set(((seed * 13 + i * 7) % 5 - 2) * 0.04, y - 0.41, 0); roll.rotation.y = i * 0.7; g.add(roll); y -= 0.84;
    }
    return { g, hw: 0.72, jets: [] };
  }
  if (k === 'drain') {
    // the white plastic drain stack: a cleanout cap on top, purple primer at every joint
    const p = cyl(0.55, 30, 'pvc'); p.position.y = -15.4; g.add(p);
    const cap = cyl(0.68, 0.42, 'pvc'); cap.position.y = -0.21; g.add(cap);
    const plug = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.34), m('pvc')); plug.position.y = 0.06; g.add(plug);
    for (const y of [-0.42, -3.2, -6.4]) { const j = cyl(0.64, 0.5, 'pvc'); j.position.y = y - 0.25; g.add(j); const pr = cyl(0.655, 0.12, 'primer'); pr.position.y = y - 0.08; g.add(pr); }
    // a tee going back into the wall
    const tee = cyl(0.4, 1.6, 'pvc'); tee.rotation.x = Math.PI / 2; tee.position.set(0, -2.2, -0.8); g.add(tee);
    return { g, hw: 0.7, jets: [] };
  }
  // copper riser: a shut-off valve with a red handle near the top, a fitting below, and a burst joint that sprays
  const p = cyl(0.36, 30, 'copper'); p.position.y = -15.3; g.add(p);
  const cap = cyl(0.46, 0.3, 'copperDk'); cap.position.y = -0.15; g.add(cap);
  const valve = new THREE.Group(); valve.position.y = -0.9;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), m('chrome')); body.scale.set(1, 0.8, 1); valve.add(body);
  const stem = cyl(0.08, 0.5, 'chrome', 10); stem.rotation.x = Math.PI / 2; stem.position.z = 0.6; valve.add(stem);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 10, 24), m('valve')); wheel.position.z = 0.85; valve.add(wheel);
  for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), m('valve')); sp.rotation.z = i * Math.PI / 3; sp.position.z = 0.85; valve.add(sp); }
  g.add(valve);
  for (const y of [-2.4, -5.2]) { const f = cyl(0.45, 0.42, y < -3 ? 'green' : 'copperDk'); f.position.y = y; g.add(f); }
  const jets = seed % 2 ? [new THREE.Vector3(0.4, -2.4, 0.2)] : [];
  return { g, hw: 0.6, jets };
}
/** from above, its lowest point at y 0 of the group */
function fromAbove(k: Top, seed: number): Piece {
  const g = new THREE.Group();
  if (k === 'plunger') {
    // somebody upstairs is plunging: the red cup at the bottom, the wooden handle up out of sight
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), m('rubber')); cup.position.y = 0; cup.scale.y = 0.9; g.add(cup);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.08, 8, 28), m('rubber')); lip.rotation.x = Math.PI / 2; lip.position.y = 0.02; g.add(lip);
    const h = cyl(0.13, 30, 'wood', 12); h.position.y = 15.6; g.add(h);
    return { g, hw: 0.72, jets: [] };
  }
  if (k === 'curtain') {
    // the shower curtain, bunched, its hem at the bottom
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 30, 16, 1, true), m('curtain')); c.position.y = 15; g.add(c);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 6, 16), m('curtain')); hem.rotation.x = Math.PI / 2; g.add(hem);
    return { g, hw: 0.8, jets: [] };
  }
  // a copper drop from the ceiling with an elbow at the bottom, dripping; some have a burst joint spraying sideways
  const p = cyl(0.36, 30, 'copper'); p.position.y = 15.2; g.add(p);
  const end = cyl(0.46, 0.34, 'copperDk'); end.position.y = 0.17; g.add(end);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 20), m('copperDk')); lip.rotation.x = Math.PI / 2; lip.position.y = 0.0; g.add(lip);
  for (const y of [2.3, 5.2]) { const f = cyl(0.45, 0.42, y > 3 ? 'green' : 'copperDk'); f.position.y = y; g.add(f); }
  const jets = seed % 3 !== 1 ? [new THREE.Vector3(-0.4, 2.3, 0.2)] : [];
  return { g, hw: 0.55, jets };
}

// ---- the clogs (Luke: "things you can unplug like socks, rubber ducky, roll of toilet paper"): one floats stuck in a
// gap now and then; ride through it and Dad yanks it free. Shiny and glowing like every collectible (Luke's rule).
type Clog = 'sock' | 'duck' | 'tp' | 'brush';
const CLOG_NAME: Record<Clog, string> = { sock: 'SOCK!', duck: 'DUCKY!', tp: 'TP!', brush: 'TOOTHBRUSH!' };
function clogModel(k: Clog) {
  const g = new THREE.Group(), sh = (c: number, r = 0.35) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: c, emissiveIntensity: 0.18 });
  if (k === 'duck') {
    const y = sh(0xffcf26, 0.25);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), y); body.scale.set(1.25, 0.85, 1); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 12), y); head.position.set(0.3, 0.42, 0); g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 12), sh(0xff7a1a)); beak.rotation.z = -Math.PI / 2; beak.position.set(0.6, 0.4, 0); beak.scale.z = 0.6; g.add(beak);
    for (const z of [-0.13, 0.13]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0x111111 })); e.position.set(0.45, 0.5, z); g.add(e); }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 10), y); tail.rotation.z = 1.1; tail.position.set(-0.52, 0.15, 0); g.add(tail);
  } else if (k === 'sock') {
    const w = sh(0xf2f0ea, 0.8), band = sh(0xc8352f, 0.7);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.6, 6, 12), w); leg.position.y = 0.15; g.add(leg);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.38, 6, 12), w); foot.rotation.z = Math.PI / 2; foot.position.set(0.22, -0.3, 0); g.add(foot);
    for (const y of [0.42, 0.53]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 14), band); r.position.y = y; g.add(r); }
    g.rotation.z = 0.5;
  } else if (k === 'tp') {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 24), sh(0xf7f4ee, 0.9)); r.rotation.x = Math.PI / 2; g.add(r);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.52, 16), new THREE.MeshStandardMaterial({ color: 0x6a4a28 })); c.rotation.x = Math.PI / 2; g.add(c);
    const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.7), new THREE.MeshStandardMaterial({ color: 0xf7f4ee, side: THREE.DoubleSide })); tail.position.set(0.3, -0.5, 0); tail.rotation.z = 0.3; g.add(tail); g.rotation.set(0.3, 0.9, 0);
  } else {
    const hnd = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.12), sh(0x2f7fd0, 0.3)); g.add(hnd);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.13), sh(0xffffff, 0.9)); br.position.set(0.46, 0.15, 0); g.add(br);
    g.rotation.z = 0.4;
  }
  // the glow behind it, so it calls out
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.85, 32), new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  glow.position.z = -0.4; g.add(glow); g.userData.glow = glow;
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

// flat on his back on the floor, dazed: arms out on the floor, one knee up, head turned to us
const REST: Ov = { UpperArm_L: [0.1, 0, 1.15], UpperArm_R: [0.1, 0, -1.35], LowerArm_L: [0, 0, 0.35], LowerArm_R: [0, 0, -0.2], UpperLeg_L: [-0.05, 0, 0.12], UpperLeg_R: [-0.75, 0, -0.1], LowerLeg_L: [0.12, 0, 0], LowerLeg_R: [1.25, 0, 0], Foot_L: [0.5, 0, 0], Foot_R: [0.3, 0, 0], Spine: [0, 0, 0], Head: [0, 0.75, 0] };
// lying down: his head to the left, his face to the ceiling (tipped a little toward us so we see it)
const REST_Q = (() => { const up = new THREE.Vector3(-1, 0, 0), fw = new THREE.Vector3(0, 0.9, 0.42).normalize(), rt = new THREE.Vector3().crossVectors(up, fw); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, up, fw)); })();

// ------------------------------------------------------------------ the page on top
const CSS = `
#fl { position:fixed; inset:0; z-index:40; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; font-family:var(--slab); }
#fl.off { display:none; }
html.flap #lvSheet { display:none; }
#fl .score { position:absolute; left:0; right:0; top:calc(18px + env(safe-area-inset-top)); text-align:center; font:400 clamp(54px,16vw,80px)/1 var(--slab); color:#fff; -webkit-text-stroke:4px #231a1a; paint-order:stroke; text-shadow:0 5px 0 #231a1a; pointer-events:none; transition:transform .08s; }
#fl .score.bump { transform:scale(1.18); }
#fl .quit { all:unset; cursor:pointer; position:absolute; left:12px; top:calc(12px + env(safe-area-inset-top)); width:44px; height:44px; display:flex; align-items:center; justify-content:center; color:#fff; font:400 22px/1 system-ui; background:rgba(0,0,0,.3); border-radius:22px; z-index:2; }
#fl .ready { position:absolute; left:50%; top:calc(70px + env(safe-area-inset-top)); transform:translateX(-50%); text-align:center; width:min(90vw,420px); pointer-events:none; transition:opacity .2s; }
#fl .ready.hide { opacity:0; }
#fl .ready .tag { display:inline-block; background:#c8352f; color:#fff; font:400 13px/1 var(--type); letter-spacing:.26em; padding:6px 10px 5px 13px; transform:rotate(-2deg) translateY(10px); position:relative; z-index:1; }
#fl .ready h2 { margin:0; background:#231a1a; color:#fbf8f0; font:400 clamp(30px,9vw,44px)/1.02 var(--slab); padding:16px 16px 13px; border:3px solid #fbf8f0; box-shadow:0 6px 0 rgba(0,0,0,.3); transform:rotate(-1.5deg); }
#fl .ready .mom { display:inline-block; margin:14px 0 0; background:#fbf8f0; color:#231a1a; border-radius:10px; padding:8px 12px; font:400 15px/1.35 var(--type); text-align:left; box-shadow:0 3px 0 rgba(0,0,0,.25); }
#fl .ready .mom b { font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-right:6px; }
#fl .ready p { margin:14px 0 0; color:#fff; font:400 18px/1.2 var(--type); letter-spacing:.16em; text-shadow:0 1px 3px rgba(0,0,0,.9), 0 0 10px rgba(0,0,0,.6); animation:flPulse 1s ease-in-out infinite alternate; }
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
#fl .water { position:absolute; left:0; right:0; top:0; bottom:0; pointer-events:none; background:
    radial-gradient(ellipse 60% 18% at 30% 20%, rgba(255,255,255,.10), transparent 70%),
    radial-gradient(ellipse 50% 14% at 70% 55%, rgba(255,255,255,.08), transparent 70%),
    linear-gradient(180deg, rgba(70,170,200,.22), rgba(20,90,130,.34)); background-size:240px 160px, 300px 200px, 100% 100%;
  animation:flWave 6s linear infinite; transition:transform 2.4s cubic-bezier(.5,0,.6,1); }
#fl .water::before { content:''; position:absolute; left:0; right:0; top:-14px; height:16px; background:radial-gradient(circle at 10px 16px, transparent 9px, rgba(190,240,255,.85) 10px, rgba(190,240,255,.85) 12px, transparent 13px) 0 0/20px 16px repeat-x; }
@keyframes flWave { to { background-position:240px 160px, -300px 200px, 0 0; } }
#fl.drain .water { transform:translateY(102%); }
#fl .goal { position:absolute; left:0; right:0; top:calc(98px + env(safe-area-inset-top)); text-align:center; font:400 14px/1 var(--type); letter-spacing:.2em; color:#fff; text-shadow:0 1px 3px rgba(0,0,0,.8); pointer-events:none; transition:opacity .2s; }
#fl .ready .aim { margin-top:10px; color:#fff; font:400 13px/1 var(--type); letter-spacing:.18em; text-shadow:0 1px 3px rgba(0,0,0,.9); }
#fl .over .c { font:400 14px/1 var(--type); color:#2f7fd0; letter-spacing:.12em; margin-top:6px; min-height:14px; }
#fl .stamp { position:absolute; left:50%; top:40%; font:400 clamp(40px,12vw,64px)/1 var(--slab); color:#2f8a4f; border:6px solid currentColor; border-radius:14px; padding:8px 16px 4px; background:rgba(251,248,240,.8); transform:translate(-50%,-50%) rotate(-8deg) scale(0); opacity:0; pointer-events:none; white-space:nowrap; }
#fl .stamp.on { animation:flStamp .35s cubic-bezier(.2,1.6,.4,1) forwards, flOut .4s 1.6s forwards; }
@keyframes flStamp { from { transform:translate(-50%,-50%) rotate(-20deg) scale(2.2); opacity:0; } to { transform:translate(-50%,-50%) rotate(-8deg) scale(1); opacity:1; } }
@keyframes flOut { to { opacity:0; } }
#fl .shout { position:absolute; font:400 clamp(26px,7.5vw,38px)/1 var(--toy, var(--slab)); color:#ffd23f; -webkit-text-stroke:2px #231a1a; paint-order:stroke; text-shadow:0 3px 0 #231a1a; transform:translate(-50%,-50%) rotate(-6deg); opacity:0; pointer-events:none; white-space:nowrap; }
#fl .shout.on { animation:flShout 1.1s ease-out forwards; }
@keyframes flShout { 0% { opacity:0; transform:translate(-50%,-50%) rotate(-6deg) scale(.4); } 15% { opacity:1; transform:translate(-50%,-90%) rotate(-6deg) scale(1.15); } 75% { opacity:1; } 100% { opacity:0; transform:translate(-50%,-200%) rotate(-6deg) scale(1); } }
#fl .flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; }
#fl .flash.on { animation:flFlash .25s ease-out; }
@keyframes flFlash { from { opacity:.75; } to { opacity:0; } }
`;
function ensureCss() { if (document.getElementById('flapCss')) return; const st = document.createElement('style'); st.id = 'flapCss'; st.textContent = CSS; document.head.appendChild(st); }

type Phase = 'ready' | 'fly' | 'drainUp' | 'crash' | 'over' | 'out';
interface Stack { x: number; gapY: number; g: THREE.Group; top: Piece; bot: Piece; scored: boolean }
interface ClogIt { g: THREE.Group; s: Stack; kind: Clog; got: boolean; t: number }
interface Fizz { m: THREE.Mesh; vx: number; vy: number; t: number; life: number; s: number; gr?: number }

export class Flap {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  private rider = new THREE.Group();     // Dad and the can, pivoting at his seat
  private can: THREE.Group;   // the plunger
  private dadHold = new THREE.Group();   // Dad's root sits in here, turned three-quarters to us
  private dad: CastHero | null = null;
  private wall: THREE.Mesh; private wallT: THREE.Texture;
  private board: THREE.Mesh; private boardT: THREE.Texture;
  private world = new THREE.Group();
  private stacks: Stack[] = []; private clogs: ClogIt[] = []; private spawned = 0; private lastClog = 0; private pulled = 0; private won = false; private drainT = -1;
  private fizz: Fizz[] = [];
  private fizzGeo = new THREE.SphereGeometry(1, 8, 6);
  private fizzMats = [0xffffff, 0xdff4ff, 0xc4eaff].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
  private waterMats = [0xbfe6ff, 0x8fd0f5, 0xe6f6ff].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
  private el: HTMLElement; private ui: Record<string, HTMLElement> = {};
  private phase: Phase = 'out'; private t = 0; private acc = 0;
  private y = MID; private vy = 0; private ang = 0; private x = -1.2;
  private score = 0; private dist = 0; private nextAt = 0; private seed = 1;
  private feel: Feel = FEELS[0]; private save = load();
  private halfW = 3.5;
  private kickT = 9; private canSquash = 0; private hitStop = 0; private shake = 0;
  private crash = { vy: 0, vx: 0, dx: 0, spin: 0, hits: 0, rest: false, hitT: -1, line: '', said: false, canVx: 0, canVy: 0, canSpin: 0 };
  private cur: Ov = {};
  active = false;

  constructor(private host: FlapHost) {
    ensureCss();
    this.scene.environment = host.env; this.scene.environmentIntensity = 0.8;
    this.scene.background = new THREE.Color(0x8fc3ae);
    // underwater: the far wall goes blue-green and soft (thins out when the room drains)
    this.scene.fog = new THREE.Fog(0x2f8aa0, 26, 70);
    this.scene.add(new THREE.HemisphereLight(0xfff4e4, 0x6a5040, 1.15));
    const key = new THREE.DirectionalLight(0xfff0d8, 1.9); key.position.set(3, 8, 9); this.scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xffd0a0, 0.8); fill.position.set(-6, 2, 5); this.scene.add(fill, fill.target);
    this.cam.layers.enableAll();
    // the bathroom wall behind the plumbing: mint tile, a black trim row, and the floor in front
    this.wallT = tileTex(); this.wallT.repeat.set(36, 18);
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 45), new THREE.MeshStandardMaterial({ map: this.wallT, roughness: 0.35, metalness: 0.05 }));
    this.wall.position.set(0, 6, -9);
    const trim = new THREE.Mesh(new THREE.PlaneGeometry(90, 0.5), new THREE.MeshStandardMaterial({ color: 0x232327, roughness: 0.3 })); trim.position.set(0, 9.5, -8.98); this.scene.add(trim);
    this.boardT = floorTex(); this.boardT.repeat.set(30, 3);
    const topT = this.boardT.clone(); topT.needsUpdate = true; topT.repeat.set(30, 2);
    const side = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.6 }), top = new THREE.MeshStandardMaterial({ map: topT, roughness: 0.5 });
    this.board = new THREE.Mesh(new THREE.BoxGeometry(80, 6, 5), [side, side, top, side, side, side]);
    this.board.position.set(0, FLOOR - 3, -0.2); this.board.userData.top = topT;
    // a dark baseboard line where the floor meets the front, so the floor reads as a floor
    const base = new THREE.Mesh(new THREE.BoxGeometry(80, 0.18, 0.05), new THREE.MeshStandardMaterial({ color: 0x5a5d63, roughness: 0.5 })); base.position.set(0, FLOOR - 0.09, 2.32); this.scene.add(base);
    this.scene.add(this.wall, this.board, this.world, this.rider);
    // the can: on its side, the open end at the back where the fizz comes out
    // the plunger he rides (Luke: "trade the pop for a plunger"): wooden handle under him, the red cup at the back.
    // Every tap the cup squashes and shoves a big gulp of water (and bubbles) out the back.
    this.can = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.0, 14), new THREE.MeshStandardMaterial({ color: 0xb88a52, roughness: 0.6 })); handle.rotation.z = Math.PI / 2; handle.position.x = 0.55; this.can.add(handle);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), new THREE.MeshStandardMaterial({ color: 0xa07440, roughness: 0.6 })); knob.position.x = 1.58; this.can.add(knob);
    const cup = new THREE.Group(); cup.position.x = -1.1; this.can.add(cup); this.can.userData.cup = cup;
    const rub = new THREE.MeshStandardMaterial({ color: 0xc8241f, roughness: 0.35, side: THREE.DoubleSide });
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.62, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), rub); bell.rotation.z = -Math.PI / 2; bell.scale.set(0.85, 1, 1); cup.add(bell);
    const lipR = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.07, 10, 28), rub); lipR.rotation.y = Math.PI / 2; lipR.position.x = -0.1; cup.add(lipR);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.22, 16), rub); collar.rotation.z = Math.PI / 2; collar.position.x = 0.62; cup.add(collar);
    const canHold = new THREE.Group(); canHold.add(this.can); canHold.position.y = -0.16; this.rider.add(canHold); this.rider.userData.canHold = canHold;
    this.rider.add(this.dadHold); this.dadHold.rotation.y = 1.05;
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.2, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = FLOOR + 0.01; sh.scale.set(1.3, 0.5, 1); this.scene.add(sh); this.rider.userData.shadow = sh;

    const el = document.createElement('div'); el.id = 'fl'; el.className = 'off';
    el.innerHTML = `<div class="water"></div><div class="flash"></div><button class="quit" aria-label="Go home">✕</button>
      <div class="score">0</div>
      <div class="ready"><span class="tag">LEVEL 2</span><h2>THE BIG CLOG</h2><div class="mom"><b>MOM</b> The bathroom’s flooded.<br><b>DAD</b> I’m going in.</div><div class="aim">CLEAR 30 PIPES TO DRAIN IT</div><p>TAP TO PLUNGE</p></div>
      <div class="stamp"></div><div class="shout"></div>
      <div class="goal">OF 30</div>
      <div class="over"><div class="k">PIPES CLEARED</div><div class="n">0</div><div class="c"></div><div class="b">BEST 0</div><div class="t">TAP TO GO AGAIN</div></div>
      <div class="say"></div>
      <div class="feel"><span>FEEL</span>${FEELS.map((f, i) => `<button data-i="${i}">${'ABC'[i]}<small>${f.name}</small></button>`).join('')}</div>`;
    document.documentElement.appendChild(el); this.el = el;
    for (const k of ['flash', 'quit', 'score', 'ready', 'over', 'say', 'feel', 'water', 'stamp', 'shout', 'goal']) this.ui[k] = el.querySelector('.' + k) as HTMLElement;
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
    for (const k of this.clogs) k.g.parent?.remove(k.g); this.clogs = []; this.spawned = 0; this.lastClog = 0; this.pulled = 0; this.won = false; this.drainT = -1;
    this.el.classList.remove('drain'); this.paintGoal(); { const fog = this.scene.fog as THREE.Fog; fog.near = 26; fog.far = 70; } this.ui.goal.style.opacity = '0';
    for (const f of this.fizz) this.scene.remove(f.m); this.fizz = [];
    this.y = MID + 0.4; this.vy = 0; this.ang = 0; this.score = 0; this.dist = 0; this.seed = (Math.random() * 1000) | 0;
    this.nextAt = 0; this.kickT = 9; this.hitStop = 0; this.shake = 0;
    this.rider.rotation.set(0, 0, 0); this.rider.add(this.rider.userData.canHold as THREE.Group); (this.rider.userData.canHold as THREE.Group).position.set(0, -0.16, 0); (this.rider.userData.canHold as THREE.Group).rotation.set(0, 0, 0); (this.rider.userData.canHold as THREE.Group).scale.setScalar(1); (this.can.userData.cup as THREE.Group).scale.setScalar(1); this.canSquash = 0;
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
      this.ui.ready.classList.add('hide'); this.ui.feel.classList.add('hide'); this.ui.score.style.opacity = '1'; this.ui.goal.style.opacity = '1';
      this.save.plays++; store(this.save);
      this.go('fly'); this.nextAt = this.halfW + 4; this.flap(); return;
    }
    if (this.phase === 'fly') { this.flap(); return; }
    if (this.phase === 'over' && this.t > 0.45) { this.host.audio.click(); this.reset(); }
  }
  private flap() {
    // the whole feel: the kick SETS his speed up (it does not add to it), so every tap feels the same
    this.vy = this.feel.kick; this.kickT = 0;
    this.host.audio.shloop();
    this.dad?.kick(7);   // his weight sinks into the can as it shoves up under him
    this.canSquash = 1;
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
        this.vy = Math.max(-F.maxFall, this.vy - F.g * dt); this.vy *= 1 - DRAG * dt;
        this.y += this.vy * dt;
        if (this.y > CEIL) { this.y = CEIL; this.vy = Math.min(this.vy, 0); }
        this.scroll(dt, F.speed);
        this.dist += F.speed * dt;
        // new stacks come in off the right edge, spaced evenly
        if (this.dist >= this.nextAt && this.spawned < GOAL) { this.spawn(); this.nextAt += F.space; }
        // score and bump
        for (const k of this.clogs) if (!k.got && Math.hypot(k.s.x - this.x, k.g.position.y - this.y) < HIT_R + 0.6) this.unplug(k);
        for (const s of this.stacks) {
          if (!s.scored && s.x + Math.max(s.bot.hw, s.top.hw) < this.x - HIT_R * 0.5) { s.scored = true; this.point(); }
          if (this.hits(s)) { this.crashNow(); return; }
        }
        if (this.y - HIT_R * 0.75 <= FLOOR) { this.crashNow(); return; }
        break;
      }
      case 'drainUp':
        // the water goes down around him; he hangs there a beat (a cartoon look down), then drops
        this.vy *= 1 - 3 * dt; this.y += this.vy * dt; this.scroll(dt, F.speed * Math.max(0, 1 - this.t * 1.5));
        if (this.t > 1.1) this.crashNow(true);
        break;
      case 'crash': this.crashStep(dt); break;
      case 'over': this.crashStep(dt); break;
    }
    this.fizzStep(dt);
  }
  private scroll(dt: number, v: number) {
    for (const s of this.stacks) { s.x -= v * dt; s.g.position.x = s.x; }
    while (this.stacks.length && this.stacks[0].x < -this.halfW - 3) { const gone = this.stacks.shift()!; this.world.remove(gone.g); this.clogs = this.clogs.filter((k) => k.s !== gone); }
    for (const k of this.clogs) if (!k.got) { k.t += dt; k.g.position.y = k.s.gapY + Math.sin(k.t * 2.2) * 0.18; k.g.rotation.y = Math.sin(k.t * 1.3) * 0.5; const gl = k.g.userData.glow as THREE.Mesh; gl.scale.setScalar(1 + Math.sin(k.t * 5) * 0.12); }
    this.wallT.offset.x += v * dt * 0.012;
    (this.board.userData.top as THREE.Texture).offset.x += v * dt * 30 / 80;
  }
  private spawn() {
    const F = this.feel, lo = FLOOR + 1.3 + F.gap / 2, hi = CEIL - 1.0 - F.gap / 2;
    const last = this.stacks.length ? this.stacks[this.stacks.length - 1].gapY : MID + 0.5;
    // no wild jumps from one gap to the next: always reachable
    let gy = lo + Math.random() * (hi - lo);
    gy = THREE.MathUtils.clamp(gy, last - 4.2, last + 3.6);
    this.seed++;
    const BOTS: Bot[] = ['riser', 'tp', 'drain'], TOPS: Top[] = ['drop', 'plunger', 'curtain'];
    const r1 = Math.random(), r2 = Math.random();
    const bot = fromFloor(BOTS[r1 < 0.45 ? 0 : r1 < 0.75 ? 1 : 2], this.seed), top = fromAbove(TOPS[r2 < 0.45 ? 0 : r2 < 0.8 ? 1 : 2], this.seed);
    const g = new THREE.Group();
    bot.g.position.y = gy - F.gap / 2; top.g.position.y = gy + F.gap / 2;
    g.add(bot.g, top.g);
    const x = this.halfW + 2; g.position.x = x; this.world.add(g);
    const st: Stack = { x, gapY: gy, g, top, bot, scored: false }; this.stacks.push(st); this.spawned++;
    // a clog stuck in about every other gap (never the first two)
    if (this.spawned > 2 && (Math.random() < 0.45 || this.spawned - this.lastClog >= 3)) {
      this.lastClog = this.spawned; const kinds: Clog[] = ['sock', 'duck', 'tp', 'brush'], kind = kinds[(Math.random() * 4) | 0];
      const cg = clogModel(kind); cg.position.set(0, gy, 0.4); cg.scale.setScalar(0.9); g.add(cg); this.clogs.push({ g: cg, s: st, kind, got: false, t: Math.random() * 6 });
    }
  }
  private hits(s: Stack) {
    const F = this.feel, cx = this.x, cy = this.y, r = HIT_R;
    const box = (hw: number, y0: number, y1: number) => { const nx = THREE.MathUtils.clamp(cx, s.x - hw, s.x + hw), ny = THREE.MathUtils.clamp(cy, y0, y1); return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r; };
    return box(s.bot.hw, -50, s.gapY - F.gap / 2) || box(s.top.hw, s.gapY + F.gap / 2, 80);
  }
  private point() {
    this.score++; this.ui.score.textContent = String(this.score);
    if (this.score >= GOAL) { this.drained(); return; }
    this.ui.score.classList.add('bump'); setTimeout(() => this.ui.score.classList.remove('bump'), 90);
    this.host.audio.clank(this.score);
  }

  /** a clog yanked free: it pops off spinning and shoots up toward the counter, with a word */
  private unplug(k: ClogIt) {
    k.got = true; this.pulled++;
    this.host.audio.unplug(); this.host.vibrate(15);
    const wp = new THREE.Vector3(); k.g.getWorldPosition(wp); this.scene.attach(k.g); k.g.position.copy(wp);
    const t0 = performance.now(), from = wp.clone();
    const fly = () => { if (!k.g.parent) return; const u = Math.min(1, (performance.now() - t0) / 650); k.g.position.set(from.x + (0 - from.x) * u * u, from.y + (CEIL + 2 - from.y) * u + Math.sin(u * Math.PI) * 1.2, from.z + u * 2); k.g.rotation.z += 0.35; k.g.scale.setScalar(0.9 * (1 + u * 0.6) * (1 - u * 0.85)); if (u < 1) requestAnimationFrame(fly); else this.scene.remove(k.g); };
    requestAnimationFrame(fly);
    const s = this.ui.shout, p = this.scr(wp); s.textContent = CLOG_NAME[k.kind]; s.style.left = p.x + 'px'; s.style.top = p.y + 'px'; s.className = 'shout'; void s.offsetWidth; s.className = 'shout on';
    this.paintGoal();
  }
  private paintGoal() { this.ui.goal.textContent = `OF ${GOAL}` + (this.pulled ? ` · CLOGS ${this.pulled}` : ''); }
  /** 30 cleared: the room drains, the toilet is free, and Dad (no water holding him up any more) drops to the floor */
  private drained() {
    this.won = true; this.drainT = 0;
    this.save.wins = (this.save.wins || 0) + 1; store(this.save);
    this.host.audio.flush(); this.host.audio.magic();
    this.el.classList.add('drain');
    this.stamp('TOILET FREED!');
    this.go('drainUp');
  }
  private stamp(t: string) { const s = this.ui.stamp; s.textContent = t; s.className = 'stamp'; void s.offsetWidth; s.className = 'stamp on'; }

  // ---------------------------------------------------------------- bump: Dad and the can part ways
  private crashNow(win = false) {
    this.go('crash');
    if (!win) {
      this.hitStop = 0.11; this.shake = 0.35;
      this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
      this.host.audio.clunk(); this.host.audio.oof(); this.host.vibrate(60);
    } else this.host.audio.yelp('dad');
    const c = this.crash;
    // knocked back off the pipe, tumbling (Luke 2026-12-09: "bounce off the floor ragdoll style")
    c.vy = Math.max(this.vy, 0) * 0.3 + 4.2; c.vx = -0.9; c.dx = 0; c.spin = (Math.random() < 0.6 ? 1 : -1) * (4 + Math.random() * 2.5);
    c.hits = 0; c.rest = false; c.hitT = -1; c.said = false;
    c.line = win ? WIN_LINES[Math.floor(Math.random() * WIN_LINES.length)] : LINES[Math.floor(Math.random() * LINES.length)];
    if (win) { c.vy = 1.5; c.spin = 2.5; }
    // the can comes away from him and flies off on its own, spraying
    const ch = this.rider.userData.canHold as THREE.Group; this.scene.attach(ch);
    c.canVx = 2.5; c.canVy = 5; c.canSpin = -9;
    this.dad!.flailOut(1, 0.6, 0);
    this.setPose(FLAT, 0.08);
    this.ui.score.style.opacity = '0.35'; this.ui.goal.style.opacity = '0';
  }
  private crashStep(dt: number) {
    const c = this.crash;
    const ch = this.rider.userData.canHold as THREE.Group;
    c.canVy -= 30 * dt; ch.position.x += c.canVx * dt; ch.position.y += c.canVy * dt; ch.rotation.z += c.canSpin * dt;
    if (ch.position.y < FLOOR + 0.6) { ch.position.y = FLOOR + 0.6; c.canVy = Math.abs(c.canVy) * 0.3; c.canVx *= 0.6; c.canSpin *= 0.5; }
    if (Math.random() < dt * 30 && this.t < 1.2) this.puff(1, 0.6);
    if (!c.rest) {
      const wet = !this.won;   // in the water he sinks slow and loose; once it has drained he drops
      c.vy -= this.feel.g * (wet ? 0.55 : 1.2) * dt; if (wet) { c.vy *= 1 - 1.4 * dt; c.spin *= 1 - 0.8 * dt; } this.y += c.vy * dt; c.dx += c.vx * dt; this.ang += c.spin * dt;
    } else {
      // settle flat: ease to lying along the floor (the floor check in place() keeps every bit of him above it)
      // Luke: "that's not how a person looks lying on the floor": on his back on the floor, head one way, feet the other, face up
      const want = Math.round(this.ang / (Math.PI * 2)) * Math.PI * 2;
      this.ang += (want - this.ang) * Math.min(1, dt * 7);
      this.dadHold.quaternion.slerp(REST_Q, Math.min(1, dt * 7)); this.y += (FLOOR - 5 - this.y) * Math.min(1, dt * 3);   // sink toward the floor; place() holds him on it
    }
    if (c.hitT >= 0) {
      const k = this.t - c.hitT;
      if (k > 0.5 && !c.said) { c.said = true; this.say(c.line); this.dad!.eyeShut = 0.35; }
      if (k > 0.95 && this.phase === 'crash') this.gameOver();
    } else if (this.t > 3) { c.hitT = this.t; }
    if (this.phase === 'over' && this.t > 0.45) (this.ui.over.querySelector('.t') as HTMLElement).classList.add('on');
  }
  /** no bit of Dad below the floor: lift him, and if he was coming down, bounce (after the bones are posed this frame) */
  private floorCheck() {
    const dad = this.dad!, c = this.crash, v = new THREE.Vector3();
    let low = Infinity;
    for (const [n, r] of FLOOR_BONES) { const b = dad.nodes[n]; if (!b) continue; b.getWorldPosition(v); low = Math.min(low, v.y - r); }
    if (!isFinite(low) || low >= FLOOR) return;
    const d = FLOOR - low; this.y += d; this.rider.position.y += d; this.rider.updateMatrixWorld(true);
    if (c.rest || c.vy >= 0) return;
    c.hits++;
    const hard = Math.min(1, -c.vy / 14);
    if (c.hitT < 0) c.hitT = this.t;
    this.host.audio.flump(); if (c.hits === 1) this.host.audio.squelch();
    this.shake = 0.12 + 0.22 * hard; this.host.vibrate(c.hits === 1 ? 40 : 15); dad.kick(14 * hard + 3);
    c.vy = -c.vy * 0.55; c.spin = -c.spin * 0.5 + (Math.random() - 0.5) * 4; c.vx *= 0.5;
    if (c.vy < 1.4 || c.hits >= 5) { c.rest = true; c.vy = 0; c.spin = 0; this.setPose(REST, 0.3); }
  }
  private gameOver() {
    const nb = this.score > this.save.best; if (nb) { this.save.best = this.score; store(this.save); }
    (this.ui.over.querySelector('.k') as HTMLElement).textContent = this.won ? 'TOILET FREED!' : 'PIPES CLEARED';
    (this.ui.over.querySelector('.n') as HTMLElement).textContent = this.won ? `${GOAL}` : `${this.score}`;
    (this.ui.over.querySelector('.c') as HTMLElement).textContent = this.pulled ? `CLOGS PULLED: ${this.pulled}` : '';
    const b = this.ui.over.querySelector('.b') as HTMLElement; b.textContent = nb && this.score > 0 ? 'NEW BEST!' : `BEST ${this.save.best}`; b.classList.toggle('new', nb && this.score > 0);
    this.ui.over.classList.add('on'); this.ui.score.style.opacity = '0';
    if (nb && this.score > 0) this.host.audio.magic();
    this.go('over');
  }

  // ---------------------------------------------------------------- fizz
  /** a burst out of the back of the can */
  private puff(n: number, power: number) {
    const ch = this.rider.userData.canHold as THREE.Group;
    const back = new THREE.Vector3(-1.3, 0, 0); ch.localToWorld(back);
    const dirA = this.rider.rotation.z + ch.rotation.z;   // the can's axis, pointing out the back
    const bx = -Math.cos(dirA), by = -Math.sin(dirA);
    for (let i = 0; i < n; i++) {
      const sp = (2.5 + Math.random() * 4.5) * power, spread = (Math.random() - 0.5) * 0.8;
      const vx = (bx * Math.cos(spread) - by * Math.sin(spread)) * sp, vy = (by * Math.cos(spread) + bx * Math.sin(spread)) * sp - 1.5 * power;
      const s = 0.08 + Math.random() * 0.14;
      const f: Fizz = { m: new THREE.Mesh(this.fizzGeo, this.fizzMats[i % 3]), vx, vy, t: 0, life: 0.55 + Math.random() * 0.5, s };
      f.m.position.copy(back); f.m.position.z += (Math.random() - 0.5) * 0.3; f.m.scale.setScalar(s); this.scene.add(f.m); this.fizz.push(f);
    }
  }
  /** the burst joints spray: a jet of water out the side of the pipe, falling away */
  private spray(dt: number) {
    const v = new THREE.Vector3();
    for (const s of this.stacks) for (const p of [s.bot, s.top]) for (const j of p.jets) {
      if (Math.random() > dt * 28) continue;
      v.copy(j); p.g.localToWorld(v); if (v.x > this.halfW + 1 || v.x < -this.halfW - 1) continue;
      const side = j.x < 0 ? -1 : 1, sz = 0.05 + Math.random() * 0.08;
      const f: Fizz = { m: new THREE.Mesh(this.fizzGeo, this.waterMats[(Math.random() * 3) | 0]), vx: side * (0.8 + Math.random() * 0.8), vy: 1.5 + Math.random() * 1.5, t: 0, life: 0.9 + Math.random() * 0.5, s: sz, gr: -3 };
      f.m.position.copy(v); f.m.scale.setScalar(sz); this.scene.add(f.m); this.fizz.push(f);
    }
  }
  private bubble(x: number, y: number, size: number, vx = 0, vy = 1.5) {
    const f: Fizz = { m: new THREE.Mesh(this.fizzGeo, this.fizzMats[(Math.random() * 3) | 0]), vx, vy, t: 0, life: 1.6 + Math.random(), s: size, gr: -2.5 };
    f.m.position.set(x, y, RZ - 0.6 + Math.random() * 1.2); f.m.scale.setScalar(size); this.scene.add(f.m); this.fizz.push(f);
  }
  private fizzStep(dt: number) {
    const fog = this.scene.fog as THREE.Fog | null;
    if (this.won) { if (fog) { fog.near += dt * 40; fog.far += dt * 80; } }
    else if (this.phase !== 'out') {
      // the room is under water: little bubbles rise off the floor, and now and then out of Dad
      if (Math.random() < dt * 7) this.bubble((Math.random() * 2 - 1) * this.halfW, FLOOR + 0.2, 0.04 + Math.random() * 0.07, 0, 0.5);
      if ((this.phase === 'fly' || this.phase === 'ready') && Math.random() < dt * 0.9) { const h = new THREE.Vector3(); this.dad?.nodes.Head?.getWorldPosition(h); for (let i = 0; i < 3; i++) this.bubble(h.x + 0.2, h.y + i * 0.12, 0.05 + Math.random() * 0.05, 0.3, 1.2); }
    }
    if (this.phase === 'fly' || this.phase === 'ready') this.spray(dt);
    const v = this.phase === 'fly' ? this.feel.speed : this.phase === 'ready' ? this.feel.speed * 0.6 : 0;
    for (let i = this.fizz.length - 1; i >= 0; i--) {
      const f = this.fizz[i]; f.t += dt;
      if (f.gr) { f.vy -= f.gr * dt; f.vx *= 1 - dt * 0.6; }   // water: thrown out, then falls
      else { f.vx *= 1 - dt * 3.5; f.vy *= 1 - dt * 3.5; f.vy += 4 * dt; f.m.position.x += Math.sin(f.t * 14 + f.s * 50) * dt * 0.4; }   // bubbles: slowed by the water, then they rise, wobbling
      f.m.position.x += (f.vx - v) * dt; f.m.position.y += f.vy * dt;
      const u = f.t / f.life; f.m.scale.setScalar(f.gr ? f.s * (1 - u * 0.5) : f.s * (1 + u * 1.6) * (1 - u * u));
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
      const want = this.vy > 0 ? 0.42 : THREE.MathUtils.mapLinear(Math.max(this.vy, -this.feel.maxFall * 0.75), 0, -this.feel.maxFall * 0.75, 0.42, -1.35);
      this.ang += (want - this.ang) * Math.min(1, dt * (want > this.ang ? 24 : 9));
      // the can squashes as it takes his weight on a fizz, then springs back
      this.canSquash = Math.max(0, this.canSquash - dt * 7); const cq = this.canSquash; (this.can.userData.cup as THREE.Group).scale.set(1 - cq * 0.45, 1 + cq * 0.22, 1 + cq * 0.22);
      if (this.phase === 'fly') this.target = this.kickT < 0.16 ? KICK : this.vy < -this.feel.maxFall * 0.55 ? DROP : RIDE;
    }
    const down = this.phase === 'crash' || this.phase === 'over';
    this.rider.position.set(this.x + (down ? this.crash.dx : 0), this.y, RZ);
    this.rider.rotation.z = this.ang;
    // tumbling: he turns toward us so you see him go
    if (down && !this.crash.rest) this.dadHold.rotation.y += (0.35 - this.dadHold.rotation.y) * Math.min(1, dt * 5);
    // ease toward the target pose
    const k = Math.min(1, dt * (this.target === KICK ? 30 : 12));
    const o: Ov = {};
    for (const b of new Set([...Object.keys(this.cur), ...Object.keys(this.target)])) {
      const a = this.cur[b] ?? [0, 0, 0], t = this.target[b] ?? [0, 0, 0];
      o[b] = [a[0] + (t[0] - a[0]) * k, a[1] + (t[1] - a[1]) * k, a[2] + (t[2] - a[2]) * k];
    }
    this.cur = o;
    // in the air after a bump his arms and legs flail loose; they go still as he settles
    if (down && !this.crash.rest) { const w = Math.sin(this.t * 23), w2 = Math.sin(this.t * 17 + 1);
      const f: Ov = {}; for (const b in o) f[b] = o[b].slice() as [number, number, number];
      for (const [b, ax, a] of [['UpperArm_L', 2, 0.5 * w], ['UpperArm_R', 2, -0.5 * w2], ['LowerArm_L', 0, 0.6 * w2], ['LowerArm_R', 0, 0.6 * w], ['UpperLeg_L', 0, 0.5 * w2], ['UpperLeg_R', 0, -0.5 * w], ['LowerLeg_L', 0, 0.4 + 0.4 * w], ['LowerLeg_R', 0, 0.4 + 0.4 * w2], ['Head', 0, 0.25 * w]] as [string, number, number][]) if (f[b]) f[b][ax] += a;
      dad.ov = f; } else dad.ov = o;
    dad.ovW = 1;
    dad.update(dt);
    if (down) { this.rider.updateMatrixWorld(true); this.floorCheck(); }
    // sit him on the can: his hips just above the top of it
    if (!down) {
      const hp = new THREE.Vector3(); dad.nodes.Hips?.getWorldPosition(hp);
      if (dad.nodes.Hips) { this.dadHold.worldToLocal(hp); dad.root.position.y += (0.12 - hp.y); dad.root.position.x += (0 - hp.x) * 0.5; dad.root.position.z += (0 - hp.z) * 0.5; }
    }
    const sh = this.rider.userData.shadow as THREE.Mesh; sh.position.x = this.rider.position.x; sh.position.z = RZ; const hgt = Math.max(0, this.y - FLOOR); sh.scale.set(1.3 / (1 + hgt * 0.12), 0.5 / (1 + hgt * 0.12), 1); (sh.material as THREE.MeshBasicMaterial).opacity = 0.22 / (1 + hgt * 0.15);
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
    const s = this.stacks.find((q) => q.x + Math.max(q.bot.hw, q.top.hw) > this.x - HIT_R);
    const target = s ? s.gapY - this.feel.gap / 2 + 1.0 : MID;
    if (this.y < target && this.vy < 1) this.flap();
  }
}
