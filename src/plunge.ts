// LEVEL 4 TEST: THE BIG PLUNGE (Luke 2026-12-09: "Dad has a plunger. And he works his way along the screen by plunging
// into the screen to hang on. So the user sees the plunger coming at the screen. It only lasts a bit then releases and dad
// has to push off the screen and fall then plunge onto the screen again. Make it look funny and cool.")
// We are inside the house looking out of a long run of windows. Dad is outside on the glass with a toilet plunger.
// One thumb: tap in the air = he slams the plunger onto the glass (right at you) and swings under it; tap while hanging =
// he shoves off the glass and flies; hold on too long and the cup peels off on its own and he just drops. The white
// window frames will not take a plunger (thonk). Touch the lawn and that's the run. One number: how far along he got.
// main.ts hands Dad over (the climb Dad, his own skeleton) and gets him back with done().
import * as THREE from 'three';
import type { CastHero } from './cast';
import type { Audio } from './audio';

export interface PlungeHost {
  renderer: THREE.WebGLRenderer;
  env: THREE.Texture | null;
  audio: Audio;
  vibrate(ms: number): void;
  done(): void;
}

// ------------------------------------------------------------------ the feel (world units = metres, Dad is about 1.9)
export interface Feel { name: string; g: number; grip: number; push: number; yank: number }
export const FEELS: Feel[] = [
  { name: 'STICKY', g: 24, grip: 1.7, push: 3.4, yank: 1.0 },
  { name: 'SQUEAKY', g: 26, grip: 1.25, push: 3.6, yank: 1.1 },
  { name: 'SLIPPERY', g: 28, grip: 0.9, push: 3.9, yank: 1.2 },
];
const GROUND = 0, TOP = 7.3, GZ = 1.9;   // the lawn, the highest a cup can go (under the window header), the glass
const VIEW_H = 10, MIDY = 4.9;
const REACH = 2.15, AIM = 0.52;          // how far up the cup lands from his hips, and how far forward (radians from straight up)
const HANDLE = 1.45;                     // the plunger's handle (the cup sits past it)
const THRUST = 0.085;                    // the cup flying at the glass
const STEP = 1 / 120;
const FLOOR_BONES: [string, number][] = [['Head', 0.2], ['Neck', 0.1], ['Chest', 0.16], ['Spine', 0.15], ['Hips', 0.15], ['Hand_L', 0.08], ['Hand_R', 0.08], ['LowerArm_L', 0.07], ['LowerArm_R', 0.07], ['UpperArm_L', 0.08], ['UpperArm_R', 0.08], ['Foot_L', 0.12], ['Foot_R', 0.12], ['Toes_L', 0.06], ['Toes_R', 0.06], ['LowerLeg_L', 0.08], ['LowerLeg_R', 0.08], ['UpperLeg_L', 0.1], ['UpperLeg_R', 0.1]];

const LINES = [
  'The lawn is softer than it looks. It isn’t.',
  'I’m fine. Check the plunger.',
  'That’s a plumbing tool. I know that now.',
  'I’ve seen the gutters. We need to talk.',
  'Tell the kids it was on purpose.',
  'Found the frisbee.',
  'Wrong tool. Right Dad.',
  'Five more minutes.',
  'I was almost a window.',
  'Nobody tell your mother.',
];
const HI = ['…hi.', 'Hi.', '…', 'Don’t wave.', 'Clean that.'];

const SAVE = 'cw.plunge.v1';
interface PSave { best: number; feel: number; plays: number }
function load(): PSave { let s: PSave = { best: 0, feel: 0, plays: 0 }; try { s = { ...s, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch { /* blocked */ } if (!(s.feel >= 0 && s.feel < FEELS.length)) s.feel = 0; return s; }
function store(s: PSave) { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* blocked */ } }

// ------------------------------------------------------------------ looks
const mat = (c: number, r = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
export function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
}
function lawnTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#6fa24a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const x = (i * 97) % 256, y = (i * 61 + (i >> 3) * 13) % 256; g.fillStyle = ['#7bb054', '#64953f', '#86ba5c', '#5c8a3a'][i % 4]; g.fillRect(x, y, 2, 5); }
    // mowing stripes
    g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 32, 256);
  });
}
function fenceTex() {
  return canvasTex(256, 128, (g) => {
    g.fillStyle = '#5e4632'; g.fillRect(0, 0, 256, 128);
    for (let x = 0; x < 256; x += 32) {
      g.fillStyle = ['#a07a52', '#9a744c', '#a88258', '#94704a'][(x / 32) % 4]; g.fillRect(x + 1, 6, 29, 122);
      g.beginPath(); g.moveTo(x + 1, 8); g.lineTo(x + 15.5, 0); g.lineTo(x + 30, 8); g.fill();
      g.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 4; k++) g.fillRect(x + 5 + k * 6, 10, 1, 118);
    }
    g.fillStyle = '#7d5c3c'; g.fillRect(0, 28, 256, 8); g.fillRect(0, 96, 256, 8);
  }, [1, 1]);
}
export function glassTex() {
  // the glass is clean-ish: a few faint wipe streaks and a fingerprint or two, so you can tell there IS glass
  return canvasTex(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 14; g.lineCap = 'round';
    for (let i = 0; i < 5; i++) { g.beginPath(); const x = 40 + i * 95, y = 60 + (i * 137) % 300; g.arc(x, y, 60 + (i % 3) * 25, -0.4, 1.2); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(330 + i * 18, 20); g.lineTo(140 + i * 18, 500); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(100 + i * 110, 420 - i * 70, 9, 12, 0.3, 0, 7); g.fill(); }
  }, [1, 1]);
}
function skyTex() {
  return canvasTex(8, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5fa9e3'); gr.addColorStop(0.7, '#a9d6f2'); gr.addColorStop(1, '#e6f1ea'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); });
}
export function ringTex() {
  // the suction mark a cup leaves on the glass
  return canvasTex(128, 128, (g) => { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.stroke(); });
}
export function fogTex() {
  return canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(0.6, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
}

/** the plunger: a red rubber cup, mouth along +z at the group's origin, and a wooden handle drawn separately */
export function makeCup() {
  const g = new THREE.Group();
  const out = new THREE.Mesh(new THREE.SphereGeometry(0.56, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc92a22, 0.38, { side: THREE.FrontSide }));
  out.rotation.x = -Math.PI / 2; out.scale.set(1, 0.95, 1); g.add(out);
  const inn = new THREE.Mesh(new THREE.SphereGeometry(0.55, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x6e0f0c, 0.6, { side: THREE.BackSide }));
  inn.rotation.x = -Math.PI / 2; inn.scale.set(1, 0.94, 1); g.add(inn);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.085, 10, 36), mat(0xd8342b, 0.35)); g.add(rim);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.2, 14), mat(0xb3241d, 0.4)); neck.rotation.x = Math.PI / 2; neck.position.z = -0.6; g.add(neck);
  return g;
}

// Dad's poses (bone -> local euler, as in flap.ts / honeydo.ts)
export type Ov = Record<string, [number, number, number]>;
/** the toy plunger (Luke 2026-12-13: Dad, the plunger and the world must fit the bugs): a glossy rubber bell with a fat lip and
 *  ridges inside, mouth along +z at the group's origin like makeCup. bend(s) sags the bell under Dad's weight (0 = straight on,
 *  1 = neck hanging down) while the lip stays flat on the glass; back(out) = where the handle goes in, in the cup's own space. */
export function makeCup2() {
  const g = new THREE.Group(), V2 = (r: number, y: number) => new THREE.Vector2(r, y);
  const outP = [V2(0.5, 0.0), V2(0.585, 0.0), V2(0.63, 0.035), V2(0.635, 0.075), V2(0.6, 0.115), V2(0.545, 0.14), V2(0.525, 0.2), V2(0.5, 0.29), V2(0.45, 0.38), V2(0.36, 0.46), V2(0.25, 0.515), V2(0.19, 0.54), V2(0.185, 0.6), V2(0.2, 0.63), V2(0.2, 0.71), V2(0.17, 0.74), V2(0, 0.74)];
  const inP = [V2(0.5, 0.0), V2(0.47, 0.05), V2(0.455, 0.11), V2(0.4, 0.125), V2(0.375, 0.15), V2(0.365, 0.2), V2(0.31, 0.215), V2(0.285, 0.24), V2(0.275, 0.29), V2(0.21, 0.31), V2(0.17, 0.35), V2(0.1, 0.39), V2(0, 0.4)];
  const red = new THREE.MeshStandardMaterial({ color: 0xe63a2e, roughness: 0.2, metalness: 0 }), dark = new THREE.MeshStandardMaterial({ color: 0xb9261f, roughness: 0.26, metalness: 0, side: THREE.DoubleSide });
  const parts: { geo: THREE.BufferGeometry; p0: Float32Array; n0: Float32Array }[] = [];
  for (const [pts, m] of [[outP, red], [inP, dark]] as const) {
    const geo = new THREE.LatheGeometry(pts as THREE.Vector2[], 36); geo.rotateX(-Math.PI / 2);   // depth runs down -z
    parts.push({ geo, p0: (geo.attributes.position.array as Float32Array).slice(), n0: (geo.attributes.normal.array as Float32Array).slice() });
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; g.add(mesh);
  }
  // the bend: the bell's spine curls down as it goes back. A table of where the spine is and how far it has turned, by depth
  const N = 24, D = 0.74, MAXA = 1.0, sy = new Float32Array(N + 1), sz = new Float32Array(N + 1), sa = new Float32Array(N + 1);
  let cur = -1;
  const table = (s: number) => { sy[0] = sz[0] = sa[0] = 0; for (let i = 1; i <= N; i++) { const u = i / N, w = THREE.MathUtils.smoothstep(u, 0.08, 0.8), a = s * MAXA * w, h = D / N; sa[i] = a; sy[i] = sy[i - 1] - Math.sin((a + sa[i - 1]) / 2) * h; sz[i] = sz[i - 1] - Math.cos((a + sa[i - 1]) / 2) * h; } };
  const at = (d: number) => { const f = THREE.MathUtils.clamp(d / D, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i; return [sy[i] + (sy[i + 1] - sy[i]) * k, sz[i] + (sz[i + 1] - sz[i]) * k, sa[i] + (sa[i + 1] - sa[i]) * k]; };
  const bend = (s: number) => {
    s = Math.round(THREE.MathUtils.clamp(s, -0.3, 1.3) * 60) / 60; if (s === cur) return; cur = s; table(s);
    for (const { geo, p0, n0 } of parts) {
      const P = geo.attributes.position.array as Float32Array, Nn = geo.attributes.normal.array as Float32Array;
      for (let i = 0; i < P.length; i += 3) {
        const [cy, cz, a] = at(-p0[i + 2]), c = Math.cos(a), sn = Math.sin(a), y = p0[i + 1];
        P[i] = p0[i]; P[i + 1] = cy + y * c; P[i + 2] = cz - y * sn;      // the ring at this depth, turned with the spine
        const ny = n0[i + 1], nz = n0[i + 2]; Nn[i] = n0[i]; Nn[i + 1] = ny * c + nz * sn; Nn[i + 2] = -ny * sn + nz * c;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
    }
  };
  bend(0);
  g.userData.bend = bend;
  g.userData.back = (out: THREE.Vector3) => { const [cy, cz] = at(0.66); return out.set(0, cy, cz); };
  g.userData.dir = (out: THREE.Vector3) => { const a = at(0.7)[2]; return out.set(0, -Math.sin(a), -Math.cos(a)); };   // which way the neck points
  return g;
}
/** its handle: a chunky toy-wood stick with a knob, 1 long along +y from the origin (the knob end); stretch the stick, not the knob */
export function makeHandle2() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xe9b165, roughness: 0.32, metalness: 0 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 1, 14), wood); rod.position.y = 0.5; rod.name = 'rod';
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), wood); knob.scale.y = 0.8; knob.name = 'knob';
  g.add(rod, knob); return g;
}
// hanging off the handle, both hands up on it, legs loose
/** the bobblehead toy Dad (public/plunge/dadbob2.glb). His arms arch out round his big head to the handle */
// the bobblehead Dad is the Dad of the road trip game (Luke 2026-12-13: "the new dad makes more sense in this world"); ?dad=old brings the first one back
export const DADBOB = /plunger/.test(location.pathname) && !/[?&]dad=old\b/.test(location.search);
/** who you play as (Luke 2026-12-22: "choose your character"): picked on the map, kept in cw.road.who, ?who=luke for tests. A change reloads the page */
/** ONE LOOK (2026-12-23): every player is a toy from Dad's toy line (same sculpt style, same proportions, same skeleton), art/pipeline/one. ?oldlook = the photo bobblehead Luke */
export const ONECAST = !new URLSearchParams(location.search).has('oldlook');
export const CHARS: { id: string; name: string; file?: string; soon?: boolean; arm?: number; rough?: number }[] = ONECAST ? [{ id: 'dad', name: 'DAD', file: 'one-dad.glb', arm: 1.3, rough: 0.52 }, { id: 'luke', name: 'LUKE', file: 'one-luke.glb', arm: 1.3 }, { id: 'mullet', name: 'MULLET', file: 'one-mullet.glb' }, { id: 'lips', name: 'LIPS', file: 'one-girl.glb', arm: 1.5 }] : [{ id: 'dad', name: 'DAD', file: 'dadbob2.glb' }, { id: 'luke', name: 'LUKE', file: 'lukebob.glb' }, { id: 'mullet', name: 'MULLET', soon: true }, { id: 'lips', name: 'LIPS', soon: true }];
export const WHO: string = (() => { let w = new URLSearchParams(location.search).get('who') || ''; if (!w) try { w = localStorage.getItem('cw.road.who') || ''; } catch { /* storage blocked */ } return DADBOB && CHARS.some((c) => c.id === w && c.file) ? w : 'dad'; })();
/** a tiny-body bobblehead (Luke's own character...): the head is far bigger than the arms can get round, so he hangs by the RIGHT fist held out beside it */
export const TINY = DADBOB && WHO !== 'dad' && !ONECAST;
const TINY_HANG: Ov = { UpperArm_L: [0.1, 0, 0.2], UpperArm_R: [0.1, 0, -2.05], LowerArm_L: [0, 0, 0.35], LowerArm_R: [0, 0, -0.25], Head: [-0.06, 0, 0.14], Spine: [0, 0, 0.1] };
const TINY_STAB: Ov = { UpperArm_L: [0.3, 0, 1.2], UpperArm_R: [-0.9, 0, -2.1], LowerArm_L: [0, 0, 0.6], LowerArm_R: [0, 0, -0.2] };
export const HANG: Ov = { ...(DADBOB ? { UpperArm_L: [0.12, 0, 2.55], UpperArm_R: [0.12, 0, -2.55], LowerArm_L: [0, 0, 1.0], LowerArm_R: [0, 0, -1.0], Head: [-0.1, 0, 0] } : { UpperArm_L: [0.3, 0, 3.0], UpperArm_R: [0.3, 0, -3.0], LowerArm_L: [0, 0, 0.12], LowerArm_R: [0, 0, -0.12], Head: [-0.25, 0, 0] }) as Ov, Spine: [0.05, 0, 0], ...(TINY ? TINY_HANG : {}), UpperLeg_L: [-0.15, 0, 0.08], UpperLeg_R: [-0.05, 0, -0.08], LowerLeg_L: [0.35, 0, 0], LowerLeg_R: [0.2, 0, 0], Foot_L: [0.3, 0, 0], Foot_R: [0.3, 0, 0] };
// the slam: knees up, chin tucked
export const SLAM: Ov = { ...HANG, UpperLeg_L: [-1.0, 0, 0.2], UpperLeg_R: [-0.9, 0, -0.2], LowerLeg_L: [1.4, 0, 0], LowerLeg_R: [1.3, 0, 0], Head: [0.05, 0, 0] };
// the shove off the glass: arms straight out at it, legs trailing
export const PUSH: Ov = { UpperArm_L: [-1.45, 0, 0.35], UpperArm_R: [-1.45, 0, -0.35], LowerArm_L: [0, 0, 0], LowerArm_R: [0, 0, 0], Head: [-0.1, 0, 0], Spine: [-0.2, 0, 0], UpperLeg_L: [0.25, 0, 0.15], UpperLeg_R: [0.35, 0, -0.15], LowerLeg_L: [0.4, 0, 0], LowerLeg_R: [0.5, 0, 0] };
// flying: plunger hand up, the other out for balance, legs bicycling (the flail adds the wiggle)
export const FLY: Ov = { UpperArm_R: [-0.5, 0, -2.3], LowerArm_R: [-0.1, 0, -0.3], UpperArm_L: [0.1, 0, 1.3], LowerArm_L: [0, 0, 0.6], Head: [-0.15, 0, 0], UpperLeg_L: [-0.6, 0, 0.15], UpperLeg_R: [0.1, 0, -0.15], LowerLeg_L: [0.9, 0, 0], LowerLeg_R: [0.4, 0, 0] };
// the plunge itself: both hands driving the plunger at you
export const STAB: Ov = { ...(DADBOB ? { UpperArm_L: [-0.5, 0, 2.5], UpperArm_R: [-0.5, 0, -2.5], LowerArm_L: [0, 0, 1.05], LowerArm_R: [0, 0, -1.05] } : { UpperArm_L: [-1.9, 0, 0.6], UpperArm_R: [-1.9, 0, -0.6], LowerArm_L: [0, 0, 0], LowerArm_R: [0, 0, 0] }) as Ov, Head: [-0.2, 0, 0], Spine: [-0.15, 0, 0], ...(TINY ? TINY_STAB : {}), UpperLeg_L: [-0.5, 0, 0.1], UpperLeg_R: [0.1, 0, -0.1], LowerLeg_L: [0.8, 0, 0], LowerLeg_R: [0.4, 0, 0] };
const FLAT: Ov = { UpperArm_L: [0.25, 0, 1.75], UpperArm_R: [0.25, 0, -1.75], LowerArm_L: [0, 0, 0.25], LowerArm_R: [0, 0, -0.25], UpperLeg_L: [0.3, 0, 0.5], UpperLeg_R: [0.3, 0, -0.5], LowerLeg_L: [0.35, 0, 0], LowerLeg_R: [0.35, 0, 0], Foot_L: [0.7, 0, 0], Foot_R: [0.7, 0, 0], Spine: [-0.1, 0, 0], Head: [-0.35, 0, 0.15] };

// ------------------------------------------------------------------ the page on top
const CSS = `
#pl { position:fixed; inset:0; z-index:40; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; font-family:var(--slab); }
#pl.off { display:none; }
html.plunge #lvSheet { display:none; }
#pl .score { position:absolute; left:0; right:0; top:calc(18px + env(safe-area-inset-top)); text-align:center; font:400 clamp(54px,16vw,80px)/1 var(--slab); color:#fff; -webkit-text-stroke:4px #231a1a; paint-order:stroke; text-shadow:0 5px 0 #231a1a; pointer-events:none; }
#pl .score small { font-size:.42em; margin-left:4px; }
#pl .quit { all:unset; cursor:pointer; position:absolute; left:12px; top:calc(12px + env(safe-area-inset-top)); width:44px; height:44px; display:flex; align-items:center; justify-content:center; color:#fff; font:400 22px/1 system-ui; background:rgba(0,0,0,.3); border-radius:22px; z-index:2; }
#pl .ready { position:absolute; left:50%; bottom:calc(96px + env(safe-area-inset-bottom)); transform:translateX(-50%); text-align:center; width:min(90vw,420px); pointer-events:none; transition:opacity .2s; }
#pl .ready.hide { opacity:0; }
#pl .ready .tag { display:inline-block; background:#c8352f; color:#fff; font:400 13px/1 var(--type); letter-spacing:.26em; padding:6px 10px 5px 13px; transform:rotate(-2deg) translateY(10px); position:relative; z-index:1; }
#pl .ready h2 { margin:0; background:#231a1a; color:#fbf8f0; font:400 clamp(30px,9vw,44px)/1.02 var(--slab); padding:16px 16px 13px; border:3px solid #fbf8f0; box-shadow:0 6px 0 rgba(0,0,0,.3); transform:rotate(-1.5deg); }
#pl .ready .mom { display:inline-block; margin:14px 0 0; background:#fbf8f0; color:#231a1a; border-radius:10px; padding:8px 12px; font:400 15px/1.35 var(--type); text-align:left; box-shadow:0 3px 0 rgba(0,0,0,.25); }
#pl .ready .mom b { font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-right:6px; }
#pl .ready p { margin:14px 0 0; color:#fff; font:400 17px/1.3 var(--type); letter-spacing:.14em; text-shadow:0 1px 3px rgba(0,0,0,.9), 0 0 10px rgba(0,0,0,.6); animation:plPulse 1s ease-in-out infinite alternate; }
@keyframes plPulse { to { opacity:.45; } }
#pl .feel { position:absolute; left:50%; bottom:calc(22px + env(safe-area-inset-bottom)); transform:translateX(-50%); display:flex; gap:8px; align-items:center; background:rgba(35,26,26,.82); padding:8px 10px; border-radius:14px; transition:opacity .2s; z-index:2; }
#pl .feel.hide { opacity:0; pointer-events:none; }
#pl .feel span { color:#fbf8f0; font:400 12px/1 var(--type); letter-spacing:.18em; margin:0 4px 0 6px; }
#pl .feel button { all:unset; cursor:pointer; min-width:64px; min-height:44px; padding:0 8px; display:flex; flex-direction:column; align-items:center; justify-content:center; border-radius:9px; background:#eee2be; color:#231a1a; font:400 20px/1 var(--slab); box-shadow:0 3px 0 rgba(0,0,0,.4); }
#pl .feel button small { font:400 9px/1 var(--type); letter-spacing:.1em; margin-top:3px; }
#pl .feel button.on { background:#f2c14e; outline:3px solid #fbf8f0; }
#pl .over { position:absolute; left:50%; top:18%; width:min(80vw,320px); transform:translate(-50%,0) rotate(-2deg) scale(0); background:#fbf8f0; border-radius:12px; padding:14px 16px 14px; text-align:center; box-shadow:0 10px 0 rgba(0,0,0,.25), 0 14px 40px rgba(0,0,0,.4); transition:transform .3s cubic-bezier(.2,1.4,.4,1); pointer-events:none; }
#pl .over.on { transform:translate(-50%,0) rotate(-2deg) scale(1); }
#pl .over .k { font:400 12px/1 var(--type); color:#c8352f; letter-spacing:.22em; }
#pl .over .n { font:400 72px/1 var(--slab); color:#231a1a; margin:6px 0 0; }
#pl .over .n small { font-size:.4em; }
#pl .over .b { font:400 15px/1 var(--type); color:#7a6a5a; letter-spacing:.12em; margin-top:4px; }
#pl .over .b.new { color:#2f8a4f; }
#pl .over .t { margin-top:12px; font:400 16px/1 var(--type); letter-spacing:.18em; color:#231a1a; opacity:0; transition:opacity .2s; }
#pl .over .t.on { opacity:1; animation:plPulse 0.8s ease-in-out infinite alternate; }
#pl .say { position:absolute; max-width:min(70vw,280px); background:#fbf8f0; color:#231a1a; border-radius:12px; padding:9px 13px 10px; font:400 17px/1.2 var(--type); box-shadow:0 4px 0 rgba(0,0,0,.25); transform:translate(-50%,-100%); opacity:0; transition:opacity .15s; pointer-events:none; }
#pl .say.on { opacity:1; }
#pl .say::before { content:'DAD'; display:block; font:800 11px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-bottom:4px; }
#pl .say::after { content:''; position:absolute; left:50%; bottom:-9px; margin-left:-9px; border:9px solid transparent; border-bottom:0; border-top-color:#fbf8f0; }
#pl .flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; }
#pl .flash.on { animation:plFlash .2s ease-out; }
@keyframes plFlash { from { opacity:.5; } to { opacity:0; } }
`;
function ensureCss() { if (document.getElementById('plungeCss')) return; const st = document.createElement('style'); st.id = 'plungeCss'; st.textContent = CSS; document.head.appendChild(st); }

type Phase = 'ready' | 'air' | 'thrust' | 'hang' | 'crash' | 'over' | 'out';
interface Mark { m: THREE.Mesh; t: number; life: number; kind: 'ring' | 'fog' | 'wave' }

export class Plunge {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  private hold = new THREE.Group();      // Dad's hips sit at this group's origin
  private dad: CastHero | null = null;
  private cup = makeCup();
  private handle: THREE.Mesh;
  private gauge: THREE.Mesh; private gaugeMat: THREE.MeshBasicMaterial;
  private glass: THREE.Mesh; private glassT: THREE.Texture;
  private world = new THREE.Group();     // frames, yard stuff, marks (fixed in the world; the camera moves)
  private frames: number[] = []; private frameMesh: THREE.Mesh[] = []; private nextFrame = 0;
  private yardTo = -20;
  private marks: Mark[] = [];
  private ringT = ringTex(); private fogT = fogTex();
  private el: HTMLElement; private ui: Record<string, HTMLElement> = {};
  private phase: Phase = 'out'; private t = 0; private acc = 0;
  private x = 0; private y = 6; private vx = 0; private vy = 0; private z = 0; private tilt = 0;
  private ax = 0; private ay = 0; private L = REACH; private th = 0; private w = 0; private grip = 0; private gripMax = 1;
  private thr = { t: 0, from: new THREE.Vector3(), fromQ: new THREE.Quaternion(), ok: true };
  private cool = 0; private squash = 0; private squashV = 0; private smooshT = -1; private peelSq = 0;
  private camX = 0; private camPunch = 0; private shake = 0; private hitStop = 0;
  private x0 = 0; private best = 0; private score = 0;
  private feel: Feel = FEELS[0]; private save = load();
  private halfW = 3;
  private crash = { vy: 0, vx: 0, spin: 0, ang: 0, hits: 0, rest: false, hitT: -1, line: '', said: false };
  private cur: Ov = {}; private target: Ov = HANG; private poseK = 12;
  private cupFree = new THREE.Vector3(); private cupFreeQ = new THREE.Quaternion();
  active = false;

  constructor(private host: PlungeHost) {
    ensureCss();
    this.scene.environment = host.env; this.scene.environmentIntensity = 0.55;
    this.scene.background = skyTex();
    this.scene.fog = new THREE.Fog(0xcfe6ef, 40, 90);
    this.scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x5c6a3a, 1.25));
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.7); sun.position.set(-5, 12, 8); this.scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0xffe2c0, 0.5); fill.position.set(6, 3, 10); this.scene.add(fill, fill.target);
    this.cam.layers.enableAll();

    // the yard: lawn from the house wall back to the fence, a mulch bed under the windows
    const lawnT = lawnTex(); lawnT.repeat.set(200, 12);
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(2000, 60), mat(0xffffff, 0.95, { map: lawnT })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(900, GROUND, -28); this.scene.add(lawn);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2000, 0.12, 1.6), mat(0x5a3b26, 1)); bed.position.set(900, GROUND + 0.03, 1.4); this.scene.add(bed);
    const fT = fenceTex(); fT.repeat.set(500, 1);
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2.2), mat(0xffffff, 0.9, { map: fT })); fence.position.set(900, 1.1, -11); this.scene.add(fence);
    this.scene.add(this.world);

    // the glass, right in front of Dad, and the white window frames
    this.glassT = glassTex();
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({ map: this.glassT, transparent: true, depthWrite: false, opacity: 1, toneMapped: false }));
    this.glass.position.set(0, MIDY, GZ); this.glass.renderOrder = 5; this.scene.add(this.glass);
    const frameMat = mat(0xf3efe6, 0.5);
    const header = new THREE.Mesh(new THREE.BoxGeometry(2000, 1.6, 0.4), frameMat); header.position.set(900, TOP + 1.55, GZ + 0.22); this.scene.add(header);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2000, 1.0, 0.5), frameMat); sill.position.set(900, -1.0, GZ + 0.25); this.scene.add(sill);
    const sillTop = new THREE.Mesh(new THREE.BoxGeometry(2000, 0.12, 1.1), mat(0xe9e3d6, 0.5)); sillTop.position.set(900, -0.45, GZ + 0.55); this.scene.add(sillTop);

    // the plunger
    this.handle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1, 12), mat(0xc4945c, 0.6));
    this.scene.add(this.cup, this.handle, this.hold);
    this.gaugeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    this.gauge = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.99, 48, 1, Math.PI / 2, Math.PI * 2), this.gaugeMat);
    this.gauge.renderOrder = 6; this.scene.add(this.gauge);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.2, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.scale.set(1.3, 0.6, 1); this.scene.add(sh); this.hold.userData.shadow = sh;

    const el = document.createElement('div'); el.id = 'pl'; el.className = 'off';
    el.innerHTML = `<div class="flash"></div><button class="quit" aria-label="Go home">✕</button>
      <div class="score">0<small>m</small></div>
      <div class="ready"><span class="tag">LEVEL 4 · TEST</span><h2>THE BIG PLUNGE</h2><div class="mom"><b>MOM</b> Use the ladder.<br><b>DAD</b> I’ve got a plunger.</div><p>TAP TO LET GO<br>TAP TO STICK</p></div>
      <div class="over"><div class="k">MADE IT</div><div class="n">0</div><div class="b">BEST 0</div><div class="t">TAP TO GO AGAIN</div></div>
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
    if (dad.can) dad.can.visible = false;   // the plunger replaces his pop here
    this.hold.add(dad.root);
    this.el.classList.remove('off'); document.documentElement.classList.add('plunge');
    this.save = load(); this.feel = FEELS[this.save.feel]; this.paintFeel();
    this.reset();
  }
  private finish() {
    if (!this.active) return;
    this.active = false; this.phase = 'out';
    const dad = this.dad!; dad.ov = null; dad.ovW = 1; dad.eyeShut = null; dad.nodes.Head?.scale.setScalar(1); if (dad.can) dad.can.visible = true;
    this.el.classList.add('off'); document.documentElement.classList.remove('plunge');
    this.host.done();
  }
  private reset() {
    for (const m of this.marks) this.world.remove(m.m); this.marks = [];
    for (const f of this.frameMesh) this.world.remove(f); this.frameMesh = []; this.frames = [];
    for (const c of [...this.world.children]) this.world.remove(c);
    this.yardTo = -20;
    this.x0 = 0; this.x = 0; this.vx = 0; this.vy = 0; this.z = 0; this.tilt = 0; this.score = 0;
    this.nextFrame = 8.5; this.cool = 0; this.hitStop = 0; this.shake = 0; this.smooshT = -1;
    // he starts stuck on the glass, swinging a little
    this.ax = 0.6; this.ay = 6.6; this.L = REACH; this.th = -0.25; this.w = 0; this.grip = 0; this.gripMax = 99;
    this.squash = 0; this.squashV = 0;
    this.camX = this.ax + this.halfW * 0.25;
    this.ui.score.innerHTML = '0<small>m</small>'; this.ui.score.style.opacity = '0';
    this.ui.ready.classList.remove('hide'); this.ui.feel.classList.remove('hide');
    this.ui.over.classList.remove('on'); (this.ui.over.querySelector('.t') as HTMLElement).classList.remove('on');
    this.ui.say.classList.remove('on');
    if (this.dad) { this.dad.eyeShut = null; this.dad.nodes.Head?.scale.setScalar(1); }
    this.hold.rotation.set(0, 0, 0);
    this.target = HANG; this.cur = { ...HANG };
    this.fillWorld();
    this.queued = 0;
    this.go('ready');
  }
  private go(p: Phase) { this.phase = p; this.t = 0; }

  private queued = 0;
  private tap() {
    if (!this.active) return;
    this.host.audio.unlock();
    if (this.phase === 'ready') {
      this.ui.ready.classList.add('hide'); this.ui.feel.classList.add('hide'); this.ui.score.style.opacity = '1';
      this.save.plays++; store(this.save); this.x0 = this.x;
      this.letGo(true); return;
    }
    if (this.phase === 'hang') { if (this.t > 0.1) this.letGo(true); return; }
    if (this.phase === 'air') { if (this.cool <= 0) this.plunge(); else this.queued = 0.2; return; }   // a tap a moment too early still counts
    if (this.phase === 'over' && this.t > 0.45) { this.host.audio.click(); this.reset(); }
  }

  // ---------------------------------------------------------------- the three moves
  /** tap in the air: the cup flies at the glass, up and ahead of him */
  private plunge() {
    let ax = this.x + Math.sin(AIM) * REACH, ay = this.y + Math.cos(AIM) * REACH;
    ay = Math.min(ay, TOP);
    this.ax = ax; this.ay = ay;
    this.thr.t = 0; this.thr.from.copy(this.cup.position); this.thr.fromQ.copy(this.cup.quaternion);
    this.thr.ok = !this.onFrame(ax);
    this.target = STAB; this.poseK = 40;
    this.host.audio.tone('sine', 300, 520, 0.06, 0.12);   // a little whoosh
    this.go('thrust');
  }
  private onFrame(ax: number) { return this.frames.some((f) => Math.abs(f - ax) < 0.55); }
  /** the cup reaches the glass: it sticks (or thonks off a frame) */
  private stick() {
    if (!this.thr.ok) {
      this.host.audio.thonk(); this.host.vibrate(25); this.shake = 0.12;
      this.say('Frame.', 0.9);
      this.cool = 0.28; this.target = FLY; this.poseK = 10; this.go('air'); return;
    }
    const dx = this.x - this.ax, dy = this.y - this.ay;
    this.L = Math.max(1.4, Math.hypot(dx, dy));
    this.th = Math.atan2(dx, -dy);
    // carry his speed into the swing, plus the yank of the cup grabbing
    const tx = Math.cos(this.th), ty = Math.sin(this.th);
    this.w = (this.vx * tx + this.vy * ty) / this.L + this.feel.yank;
    const speed = Math.hypot(this.vx, this.vy);
    this.grip = 0; this.gripMax = this.feel.grip;
    this.squash = 1; this.squashV = 0; this.camPunch = 1; this.shake = 0.06 + Math.min(0.12, speed * 0.01);
    this.host.audio.plungeOn(Math.min(1, speed / 12)); this.host.vibrate(22);
    this.addMark('wave', this.ax, this.ay, 0.3);
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    // came in hot: his face goes into the glass too
    if (speed > 10.5 || Math.random() < 0.18 || this.forceSmoosh) this.smooshT = 0;
    this.target = SLAM; this.poseK = 30;
    this.peelSq = 0;
    this.go('hang');
  }
  /** off the glass: a shove (tap) or the cup just lets go (too long) */
  private letGo(push: boolean) {
    const tx = Math.cos(this.th), ty = Math.sin(this.th);
    this.vx = this.L * this.w * tx; this.vy = this.L * this.w * ty;
    if (push) { this.vy += this.feel.push; this.vx += 1.2; }
    this.host.audio.popOff(push);
    this.addMark('ring', this.ax, this.ay, 0);
    this.cool = 0.12; this.smooshT = -1;
    this.target = push ? PUSH : FLY; this.poseK = push ? 26 : 10;
    if (!push) { this.say(Math.random() < 0.5 ? 'Nope.' : 'Oh no.', 0.8); this.host.audio.yelp?.(); }
    this.z = push ? -0.6 : this.z;
    this.go('air');
  }

  // ---------------------------------------------------------------- the frame
  private frameCam(dt: number) {
    const c = this.host.renderer.domElement, w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight, a = w / h;
    const vf = THREE.MathUtils.degToRad(this.cam.fov), dist = VIEW_H / 2 / Math.tan(vf / 2);
    this.cam.aspect = a; this.cam.updateProjectionMatrix();
    this.halfW = VIEW_H * a / 2;
    // Dad sits left of centre so you can see where he is going; the camera never goes backward
    const want = this.x + Math.min(this.halfW * 0.32, 2.6);
    if (want > this.camX || this.phase === 'ready') this.camX += (want - this.camX) * Math.min(1, dt * 5);
    this.camPunch = Math.max(0, this.camPunch - dt * 6);
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0, sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const punch = this.camPunch * this.camPunch * 0.5;
    this.cam.position.set(this.camX + sx, MIDY + 0.4 + sy, dist - punch); this.cam.lookAt(this.camX + sx, MIDY + sy, 0);
    this.glass.position.x = this.camX; this.glassT.offset.x = this.camX / 40;
  }
  render() { this.host.renderer.render(this.scene, this.cam); }
  private scr(v: THREE.Vector3) { const r = this.host.renderer.domElement.getBoundingClientRect(), p = v.clone().project(this.cam); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; }

  update(dt: number) {
    if (!this.active || !this.dad) return;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    this.frameCam(dt);
    if (this.hitStop > 0) { this.hitStop -= dt; this.place(0); return; }
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= STEP) { this.acc -= STEP; this.step(STEP); }
    this.place(dt);
  }
  private step(dt: number) {
    this.t += dt; this.cool -= dt; this.queued -= dt;
    if (this.queued > 0 && this.cool <= 0 && this.phase === 'air') { this.queued = 0; this.plunge(); }
    const F = this.feel;
    // the cup's squash springs back
    this.squashV += (-this.squash * 420 - this.squashV * 16) * dt; this.squash += this.squashV * dt;
    if (this.smooshT >= 0) this.smooshT += dt;
    switch (this.phase) {
      case 'ready': this.swing(dt, F.g * 0.6); this.th = THREE.MathUtils.clamp(this.th, -0.45, 0.45); if (Math.abs(this.th) > 0.3 && Math.sign(this.w) === Math.sign(this.th)) this.w *= 0.9; if (Math.abs(this.w) < 0.3) this.w += 0.6 * dt * Math.sign(this.w || 1); break;
      case 'hang': {
        this.swing(dt, F.g);
        this.grip += dt;
        const u = this.grip / this.gripMax;
        // the rubber starts to go: squeaks, closer together
        if (u > 0.45) { this.peelSq -= dt; if (this.peelSq <= 0) { this.host.audio.rubberSqueak(u); this.peelSq = THREE.MathUtils.lerp(0.32, 0.08, (u - 0.45) / 0.55); } }
        if (this.t > 0.16 && this.target === SLAM) { this.target = HANG; this.poseK = 10; }
        if (u >= 1) this.letGo(false);
        break;
      }
      case 'thrust': case 'air': {
        this.vy -= F.g * dt; this.vx *= 1 - dt * 0.12;
        this.x += this.vx * dt; this.y += this.vy * dt;
        if (this.y > TOP - 0.6) { this.y = TOP - 0.6; this.vy = Math.min(0, this.vy); }
        this.z += (0 - this.z) * Math.min(1, dt * 4);
        if (this.phase === 'thrust') { this.thr.t += dt; if (this.thr.t >= THRUST) this.stick(); }
        else if (this.t > 0.25 && this.target === PUSH) { this.target = FLY; this.poseK = 8; }
        if (this.y < 1.05) { this.crashNow(); return; }
        break;
      }
      case 'crash': case 'over': this.crashStep(dt); break;
    }
    if (this.phase !== 'crash' && this.phase !== 'over') {
      const m = Math.max(0, Math.floor(this.x - this.x0));
      if (this.phase !== 'ready' && m > this.score) { this.score = m; this.ui.score.innerHTML = `${m}<small>m</small>`; }
    }
    this.fillWorld();
    this.markStep(dt);
  }
  /** a pendulum under the cup */
  private swing(dt: number, g: number) {
    this.w += -(g / this.L) * Math.sin(this.th) * dt; this.w *= 1 - dt * 0.18; this.th += this.w * dt;
    if (this.th > 1.45) { this.th = 1.45; this.w = Math.min(this.w, 0); } if (this.th < -1.45) { this.th = -1.45; this.w = Math.max(this.w, 0); }
    this.x = this.ax + this.L * Math.sin(this.th); this.y = this.ay - this.L * Math.cos(this.th);
    const tx = Math.cos(this.th), ty = Math.sin(this.th); this.vx = this.L * this.w * tx; this.vy = this.L * this.w * ty;
  }

  // ---------------------------------------------------------------- the lawn
  private crashNow() {
    this.go('crash');
    this.hitStop = 0.08; this.shake = 0.3;
    this.host.audio.oof(); this.host.vibrate(50);
    const c = this.crash;
    c.vy = Math.min(this.vy, -6); c.vx = this.vx * 0.5; c.spin = (this.vx >= 0 ? -1 : 1) * (3 + Math.random() * 2); c.ang = this.tilt;
    c.hits = 0; c.rest = false; c.hitT = -1; c.said = false;
    c.line = LINES[Math.floor(Math.random() * LINES.length)];
    this.dad!.flailOut(1, 0.6, 0);
    this.target = FLAT; this.poseK = 12; this.smooshT = -1;
    this.ui.score.style.opacity = '0.35';
    // the plunger lands on its own
    this.cupFree.copy(this.cup.position); this.cupFreeQ.copy(this.cup.quaternion);
  }
  private crashStep(dt: number) {
    const c = this.crash;
    if (!c.rest) { c.vy -= this.feel.g * dt; this.y += c.vy * dt; this.x += c.vx * dt; c.ang += c.spin * dt; }
    else {
      const want = Math.PI / 2 * Math.sign(c.ang || 1);
      c.ang += (want - c.ang) * Math.min(1, dt * 6); this.y += (GROUND - 5 - this.y) * Math.min(1, dt * 3);
    }
    if (c.hitT >= 0) {
      const k = this.t - c.hitT;
      if (k > 0.45 && !c.said) { c.said = true; this.say(c.line, 99); this.dad!.eyeShut = 0.35; }
      if (k > 0.95 && this.phase === 'crash') this.gameOver();
    } else if (this.t > 3) c.hitT = this.t;
    if (this.phase === 'over' && this.t > 0.45) (this.ui.over.querySelector('.t') as HTMLElement).classList.add('on');
  }
  private floorCheck() {
    const dad = this.dad!, c = this.crash, v = new THREE.Vector3();
    let low = Infinity;
    for (const [n, r] of FLOOR_BONES) { const b = dad.nodes[n]; if (!b) continue; b.getWorldPosition(v); low = Math.min(low, v.y - r); }
    if (!isFinite(low) || low >= GROUND) return;
    const d = GROUND - low; this.y += d; this.hold.position.y += d; this.hold.updateMatrixWorld(true);
    if (c.rest || c.vy >= 0) return;
    c.hits++;
    const hard = Math.min(1, -c.vy / 14);
    if (c.hitT < 0) c.hitT = this.t;
    this.host.audio.flump(); if (c.hits === 1) { this.host.audio.squelch(); this.addMark('wave', this.x, GROUND + 0.1, 0.3, true); }
    this.shake = 0.12 + 0.2 * hard; this.host.vibrate(c.hits === 1 ? 40 : 15); dad.kick(14 * hard + 3);
    c.vy = -c.vy * 0.5; c.spin = -c.spin * 0.5 + (Math.random() - 0.5) * 3; c.vx *= 0.5;
    if (c.vy < 1.4 || c.hits >= 5) { c.rest = true; c.vy = 0; c.spin = 0; }
  }
  private gameOver() {
    const nb = this.score > this.save.best; if (nb) { this.save.best = this.score; store(this.save); }
    (this.ui.over.querySelector('.n') as HTMLElement).innerHTML = `${this.score}<small>m</small>`;
    const b = this.ui.over.querySelector('.b') as HTMLElement; b.textContent = nb && this.score > 0 ? 'NEW BEST!' : `BEST ${this.save.best} m`; b.classList.toggle('new', nb && this.score > 0);
    this.ui.over.classList.add('on'); this.ui.score.style.opacity = '0';
    if (nb && this.score > 0) this.host.audio.magic();
    this.go('over');
  }

  // ---------------------------------------------------------------- the world as he goes
  private fillWorld() {
    const ahead = this.camX + this.halfW + 14;
    // window frames: the cup will not stick to these
    while (this.nextFrame < ahead) {
      const f = this.nextFrame; this.frames.push(f);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, TOP + 3, 0.3), mat(0xf3efe6, 0.5)); m.position.set(f, (TOP + 3) / 2 - 1.2, GZ + 0.2); this.world.add(m); this.frameMesh.push(m);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.5, TOP + 3, 0.06), mat(0xe2dccf, 0.5)); lip.position.set(f, (TOP + 3) / 2 - 1.2, GZ + 0.02); this.world.add(lip); this.frameMesh.push(lip);
      const s = this.score;
      this.nextFrame += 6.5 + Math.random() * 3.5 - Math.min(2, s / 60);
    }
    // the yard: bushes along the house, stuff on the lawn, the neighbours' houses over the fence
    while (this.yardTo < ahead + 10) { this.yardChunk(this.yardTo); this.yardTo += 12; }
    // forget what is far behind
    const behind = this.camX - this.halfW - 16;
    for (let i = this.world.children.length - 1; i >= 0; i--) { const o = this.world.children[i]; if (o.position.x < behind - (o.userData.wide || 0)) { this.world.remove(o); } }
    this.frames = this.frames.filter((f) => f > behind);
  }
  private yardChunk(x0: number) {
    const r = (k: number) => { const s = Math.sin((x0 + 31.7) * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
    const add = (o: THREE.Object3D) => { this.world.add(o); return o; };
    // bushes in the bed under the windows (behind Dad)
    for (let i = 0; i < 2; i++) {
      const b = new THREE.Group(); const c = [0x3f7a34, 0x4a8a3a, 0x356b2c][i % 3];
      for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.55 + r(i * 5 + k) * 0.3, 12, 9), mat(c, 0.95)); s.position.set((k - 1) * 0.55, 0.45 + r(k + 9) * 0.2, (r(k + i) - 0.5) * 0.3); b.add(s); }
      b.position.set(x0 + 2 + i * 6 + r(i) * 2, GROUND, -0.6); add(b);
    }
    // one thing on the lawn
    const kind = Math.floor(r(3) * 6), px = x0 + 3 + r(4) * 6, pz = -4 - r(5) * 4;
    const g = new THREE.Group(); g.position.set(px, GROUND, pz); add(g);
    if (kind === 0) {   // kiddie pool
      const p = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.35, 28, 1, true), mat(0x3c8fd6, 0.5, { side: THREE.DoubleSide })); p.position.y = 0.18; g.add(p);
      const w = new THREE.Mesh(new THREE.CircleGeometry(1.38, 28), mat(0x8fd3f2, 0.15)); w.rotation.x = -Math.PI / 2; w.position.y = 0.28; g.add(w);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.1, 8, 28), mat(0xf0c43a, 0.5)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.36; g.add(rim);
    } else if (kind === 1) {   // a gnome
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 12), mat(0x2f62b0)); body.position.y = 0.3; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 9), mat(0xf0c6a0)); head.position.y = 0.66; g.add(head);
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 10), mat(0xf4f4f4)); beard.position.set(0, 0.52, 0.08); beard.rotation.x = Math.PI; g.add(beard);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.45, 12), mat(0xc8352f)); hat.position.y = 0.95; g.add(hat);
    } else if (kind === 2) {   // a kettle barbecue
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), mat(0x1f1f22, 0.45, { metalness: 0.3 })); bowl.position.y = 1.0; g.add(bowl);
      for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), mat(0x3a3a3e)); l.position.set(Math.cos(k * 2.1) * 0.3, 0.5, Math.sin(k * 2.1) * 0.3); g.add(l); }
    } else if (kind === 3) {   // a swing set
      const red = mat(0xc8352f, 0.55);
      for (const sx of [-1.6, 1.6]) for (const sz of [-0.5, 0.5]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), red); l.position.set(sx, 1.35, sz * 0.8); l.rotation.x = -sz * 0.35; g.add(l); }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), red); bar.rotation.z = Math.PI / 2; bar.position.y = 2.65; g.add(bar);
      for (const sx of [-0.6, 0.6]) { const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.22), mat(0x2b2b2b)); seat.position.set(sx, 0.6, 0); g.add(seat); for (const d of [-0.22, 0.22]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.0, 4), mat(0x888888)); ch.position.set(sx + d, 1.62, 0); g.add(ch); } }
    } else if (kind === 4) {   // a push mower left out
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.7), mat(0xd23c2c, 0.5)); deck.position.y = 0.3; g.add(deck);
      for (const [wx, wz] of [[-0.35, 0.35], [0.35, 0.35], [-0.35, -0.35], [0.35, -0.35]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), mat(0x222222)); wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.14, wz); g.add(wh); }
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 6), mat(0x333333)); h.position.set(-0.6, 0.8, 0); h.rotation.z = 0.8; g.add(h);
    } else {   // a garden hose, coiled
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 28), mat(0x3d9a4a, 0.5)); hose.rotation.x = Math.PI / 2; hose.position.y = 0.05; g.add(hose);
      const hose2 = hose.clone(); hose2.scale.setScalar(0.8); hose2.position.y = 0.12; g.add(hose2);
    }
    // the neighbours' house over the fence
    if (r(7) < 0.7) {
      const hx = x0 + 6 + r(8) * 4, w = 6 + r(9) * 4, col = [0xe8d9b8, 0xc9d8e0, 0xe0c2a8, 0xd8e0c8][Math.floor(r(10) * 4)];
      const h = new THREE.Group(); h.position.set(hx, GROUND, -20); h.userData.wide = w;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, 3.6, 4), mat(col, 0.9)); body.position.y = 1.8; h.add(body);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.9, 2, 4, 1), mat(0x5b4a44, 0.9)); roof.rotation.y = Math.PI / 4; roof.scale.set(w / 4, 1, 1); roof.position.y = 4.6; h.add(roof);
      for (let k = 0; k < 2; k++) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(0x4b6d86, 0.3)); win.position.set((k - 0.5) * w * 0.5, 2.1, 2.01); h.add(win); }
      add(h);
    }
    // a tree now and then
    if (r(11) < 0.4) {
      const t = new THREE.Group(); t.position.set(x0 + r(12) * 12, GROUND, -14 - r(13) * 4);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 3, 8), mat(0x6b4a32)); trunk.position.y = 1.5; t.add(trunk);
      for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(1.4 + r(14 + k) * 0.5, 12, 9), mat([0x4f8a3c, 0x5b9844, 0x467d35][k], 0.95)); c.position.set((k - 1) * 0.9, 3.6 + r(k) * 0.8, 0); t.add(c); }
      add(t);
    }
  }
  /** marks on the glass: the ring a cup leaves, Dad's breath, the wobble of a slam */
  private addMark(kind: Mark['kind'], x: number, y: number, life: number, onLawn = false) {
    const mm = new THREE.MeshBasicMaterial({ map: kind === 'fog' ? this.fogT : this.ringT, transparent: true, depthWrite: false, toneMapped: false, opacity: kind === 'ring' ? 0.55 : 0.9 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mm);
    const s = kind === 'ring' ? 1.3 : kind === 'fog' ? 1.1 : 1.2;
    m.scale.setScalar(s); m.position.set(x, y, onLawn ? 0 : GZ + 0.015); if (onLawn) m.rotation.x = -Math.PI / 2;
    m.renderOrder = 6; this.world.add(m);
    this.marks.push({ m, t: 0, life: life || (kind === 'ring' ? 14 : 2.5), kind });
    while (this.marks.filter((q) => q.kind === 'ring').length > 24) { const i = this.marks.findIndex((q) => q.kind === 'ring'); this.world.remove(this.marks[i].m); this.marks.splice(i, 1); }
  }
  private markStep(dt: number) {
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const k = this.marks[i]; k.t += dt; const u = k.t / k.life; const mm = k.m.material as THREE.MeshBasicMaterial;
      if (k.kind === 'wave') { k.m.scale.setScalar(1.2 + u * 2.2); mm.opacity = 0.9 * (1 - u); }
      else if (k.kind === 'fog') mm.opacity = 0.85 * Math.max(0, 1 - u * u);
      else mm.opacity = 0.5 * Math.max(0, 1 - Math.max(0, u - 0.6) / 0.4);
      if (u >= 1) { this.world.remove(k.m); this.marks.splice(i, 1); }
    }
  }

  // ---------------------------------------------------------------- Dad and the plunger on screen
  private place(dt: number) {
    const dad = this.dad!;
    const hanging = this.phase === 'hang' || this.phase === 'ready';
    const down = this.phase === 'crash' || this.phase === 'over';
    // body tilt: along the swing when hanging, leaning into the flight in the air, tumbling on the lawn
    let tilt = hanging ? this.th : down ? this.crash.ang : THREE.MathUtils.clamp(-this.vx * 0.04 + (this.vy < 0 ? 0.1 : -0.05), -0.5, 0.5);
    if (!hanging && !down) tilt = this.tilt + (tilt - this.tilt) * Math.min(1, dt * 5);
    this.tilt = tilt;
    // the face-plant into the glass
    let zWant = 0;
    if (this.smooshT >= 0 && hanging) {
      const s = this.smooshT;
      zWant = s < 0.08 ? (s / 0.08) * (GZ - 0.42) : s < 0.55 ? GZ - 0.42 : Math.max(0, (GZ - 0.42) * (1 - (s - 0.55) / 0.25));
      if (s > 0.06 && s - dt <= 0.06) { this.host.audio.smoosh(); this.headMark(); if (Math.random() < 0.6) this.say(HI[Math.floor(Math.random() * HI.length)], 0.9); }
      if (s > 0.85) this.smooshT = -1;
    }
    if (hanging) this.z = zWant;
    this.hold.position.set(this.x, this.y, this.z);
    this.hold.rotation.z = tilt;
    this.hold.rotation.y += ((hanging || this.phase === 'thrust' ? 0.15 : 0.45) - this.hold.rotation.y) * Math.min(1, dt * 6);
    // his head flattens on the glass
    const head = dad.nodes.Head; if (head) { const sm = this.smooshT >= 0 && this.smooshT > 0.06 && this.smooshT < 0.6 ? 1 : 0; const want = sm ? 0.72 : 1; const cur = head.scale.z + (want - head.scale.z) * Math.min(1, dt * 30); head.scale.set(1 + (1 - cur) * 0.5, 1 + (1 - cur) * 0.3, cur); }
    // ease toward the target pose
    const k = Math.min(1, dt * this.poseK);
    const o: Ov = {};
    for (const b of new Set([...Object.keys(this.cur), ...Object.keys(this.target)])) {
      const a = this.cur[b] ?? [0, 0, 0], t = this.target[b] ?? [0, 0, 0];
      o[b] = [a[0] + (t[0] - a[0]) * k, a[1] + (t[1] - a[1]) * k, a[2] + (t[2] - a[2]) * k];
    }
    this.cur = o;
    const f: Ov = {}; for (const b in o) f[b] = o[b].slice() as [number, number, number];
    // legs swing loose under him while hanging; arms and legs flail in the air
    const tt = this.t + (this.phase === 'ready' ? 0 : 0.3);
    if (hanging) { const lag = -this.w * 0.25; for (const b of ['UpperLeg_L', 'UpperLeg_R']) if (f[b]) f[b][0] += lag + Math.sin(tt * 3) * 0.05; }
    if ((this.phase === 'air' && this.target === FLY) || (down && !this.crash.rest)) {
      const w1 = Math.sin(tt * 19), w2 = Math.sin(tt * 15 + 1), a = down ? 1 : 0.6;
      for (const [b, ax, v] of [['UpperArm_L', 2, 0.5 * w1], ['LowerArm_L', 0, 0.5 * w2], ['UpperLeg_L', 0, 0.6 * w2], ['UpperLeg_R', 0, -0.6 * w1], ['LowerLeg_L', 0, 0.3 + 0.4 * w1], ['LowerLeg_R', 0, 0.3 + 0.4 * w2], ['Head', 2, 0.15 * w1]] as [string, number, number][]) { if (!f[b]) f[b] = [0, 0, 0]; f[b][ax] += v * a; }
      if (down) { if (!f.UpperArm_R) f.UpperArm_R = [0, 0, 0]; f.UpperArm_R[2] += -0.5 * w2; }
    }
    dad.ov = f; dad.ovW = 1;
    dad.update(dt);
    // keep his hips at the group's origin
    const hp = new THREE.Vector3();
    if (dad.nodes.Hips) { dad.nodes.Hips.getWorldPosition(hp); this.hold.worldToLocal(hp); dad.root.position.sub(hp); }
    this.hold.updateMatrixWorld(true);
    if (down) this.floorCheck();
    this.placePlunger(dt);
    const sh = this.hold.userData.shadow as THREE.Mesh; sh.position.set(this.hold.position.x, GROUND + 0.02, this.hold.position.z); const hgt = Math.max(0, this.y - 1);
    sh.scale.set(1.3 / (1 + hgt * 0.12), 0.6 / (1 + hgt * 0.12), 1); (sh.material as THREE.MeshBasicMaterial).opacity = 0.25 / (1 + hgt * 0.15);
    this.placeSay();
  }
  private hands() {
    const d = this.dad!, a = new THREE.Vector3(), b = new THREE.Vector3();
    const R = d.nodes.Hand_R, Lh = d.nodes.Hand_L;
    if (R) R.getWorldPosition(a); else this.hold.getWorldPosition(a);
    if (Lh && (this.phase === 'hang' || this.phase === 'ready' || this.phase === 'thrust')) { Lh.getWorldPosition(b); a.add(b).multiplyScalar(0.5); }
    return a;
  }
  private placePlunger(dt: number) {
    const H = this.hands(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
    const stuck = this.phase === 'hang' || this.phase === 'ready';
    const cupAt = new THREE.Vector3(), cupQ = new THREE.Quaternion();
    // where the cup is when he is just carrying it: up past his hand, pointed at you
    const carry = () => {
      const up = new THREE.Vector3(Math.sin(this.tilt) * -0.55 + 0.25, 0.62, 0.75).normalize();
      cupAt.copy(H).addScaledVector(up, HANDLE + 0.55); cupQ.setFromUnitVectors(Z, up);
    };
    if (stuck) {
      cupAt.set(this.ax, this.ay, GZ - 0.09);
      // the rubber peels as the grip runs out: it tips and lifts off one side
      const u = this.phase === 'ready' ? 0 : Math.min(1, this.grip / this.gripMax);
      const peel = u > 0.4 ? (u - 0.4) / 0.6 : 0;
      cupQ.setFromEuler(new THREE.Euler(-peel * 0.32 + Math.sin(this.t * 40) * peel * 0.04, peel * 0.18, 0));
      cupAt.z -= peel * 0.12;
      const sq = THREE.MathUtils.clamp(this.squash, -0.6, 1);
      this.cup.scale.set(0.98 + sq * 0.36, 0.98 + sq * 0.36, Math.max(0.28, 0.66 - sq * 0.42));
      // the gauge round the cup: how long the rubber will hold
      this.gauge.visible = this.phase === 'hang';
      if (this.gauge.visible) {
        const left = 1 - u; this.gauge.geometry.dispose(); this.gauge.geometry = new THREE.RingGeometry(0.88, 1.02, 48, 1, Math.PI / 2, Math.PI * 2 * Math.max(0.001, left));
        this.gauge.position.set(this.ax, this.ay, GZ + 0.03);
        this.gaugeMat.color.setHex(left > 0.45 ? 0xffffff : left > 0.2 ? 0xf2c14e : 0xe8452f); this.gaugeMat.opacity = left > 0.2 ? 0.85 : 0.6 + 0.35 * Math.sin(this.t * 30);
      }
    } else {
      this.gauge.visible = false;
      this.cup.scale.setScalar(0.88);
      if (this.phase === 'thrust') {
        // the cup flies at the glass (at you), growing as it comes
        const u = Math.min(1, this.thr.t / THRUST), e = u * u;
        const to = new THREE.Vector3(this.ax, this.ay, GZ - 0.09);
        cupAt.copy(this.thr.from).lerp(to, e); cupQ.copy(this.thr.fromQ).slerp(new THREE.Quaternion(), e);
        if (!this.thr.ok && u > 0.98) cupAt.z -= 0.25;
      } else if (this.phase === 'crash' || this.phase === 'over') {
        // dropped: it falls to the lawn next to him and lies there
        this.cupFree.y = Math.max(GROUND + 0.62, this.cupFree.y - dt * 9); this.cupFree.z += (-0.3 - this.cupFree.z) * Math.min(1, dt * 3);
        cupAt.copy(this.cupFree); this.cupFreeQ.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), Math.min(1, dt * 4)); cupQ.copy(this.cupFreeQ);
      } else carry();
    }
    this.cup.position.copy(cupAt); this.cup.quaternion.copy(cupQ);
    // the handle: from his hands to the back of the cup
    const back = new THREE.Vector3(0, 0, -0.62).applyQuaternion(cupQ).multiply(this.cup.scale).add(cupAt);
    const from = (this.phase === 'crash' || this.phase === 'over') ? back.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(cupQ).multiplyScalar(HANDLE)) : H;
    const d = back.clone().sub(from), len = Math.max(0.01, d.length());
    this.handle.position.copy(from).addScaledVector(d, 0.5);
    this.handle.quaternion.copy(q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    this.handle.scale.set(1, len, 1);
  }
  private headMark() { const v = new THREE.Vector3(); this.dad!.nodes.Head?.getWorldPosition(v); this.addMark('fog', v.x, v.y, 2.6); }
  private sayT = 0;
  private say(text: string, secs: number) {
    const s = this.ui.say; s.textContent = text; s.classList.add('on'); this.placeSay();
    const my = ++this.sayT; if (secs < 50) setTimeout(() => { if (this.sayT === my) s.classList.remove('on'); }, secs * 1000);
  }
  private placeSay() {
    const s = this.ui.say; if (!s.classList.contains('on')) return;
    const v = new THREE.Vector3(); (this.dad?.nodes.Head ?? this.hold).getWorldPosition(v); v.y += 0.6; const p = this.scr(v);
    const r = this.host.renderer.domElement.getBoundingClientRect(), w = s.offsetWidth || 200;
    s.style.left = THREE.MathUtils.clamp(p.x, r.left + w / 2 + 8, r.right - w / 2 - 8) + 'px'; s.style.top = Math.max(r.top + 150, p.y) + 'px';
  }

  /** test hooks */
  debug() { return { phase: this.phase, x: +this.x.toFixed(2), y: +this.y.toFixed(2), vx: +this.vx.toFixed(2), vy: +this.vy.toFixed(2), th: +this.th.toFixed(2), grip: +this.grip.toFixed(2), score: this.score, feel: this.feel.name, frames: this.frames.length }; }
  tapNow() { this.tap(); }
  tryPose(o: Ov) { this.target = o; this.cur = { ...o }; }
  setFeel(i: number) { this.save.feel = i; this.feel = FEELS[i]; this.paintFeel(); }
  /** a bot: lets go on the forward upswing, sticks again once he starts to drop (for pictures and to check it can be played) */
  forceSmoosh = false;
  auto = false;
  autoStep() {
    if (!this.auto) return;
    if (this.phase === 'hang' && this.th > 0.35 && this.w > 0 && this.t > 0.2) this.tap();
    else if (this.phase === 'air' && this.vy < -1 && this.cool <= 0 && !this.onFrame(this.x + Math.sin(AIM) * REACH)) this.tap();
  }
}
