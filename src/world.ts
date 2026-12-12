import type { Knobs } from './meta';
import { noHassles } from './meta';
import { SOLO } from './solo';
// Platforms, pennies, hazards, power-ups and the level generator.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeFurniture, PLAT_STYLE, faceSeat, FindDef, pickFind, makeFindMesh, FINDS, KEY_M, SPECIAL } from './couch';
import { makeBrickMan, makeCrumb, makeCrayon, updateLost } from './lost';
import { pickLife, makeLife, updateLife, isRider, type LifeDef } from './life';
import { freshPuff, makeThing, updateThing, Look, makeComb, makeZipper, Comb, COMB_STEP, makeKeys, Keys, homeThing, HomeKind, HOME_KINDS, makeSockWorm, makeLolly, makeBall, makeTeeth, updateStuff } from './stuff';
import { coinMesh, CoinValue, pennyAura, pennyShimmer } from './coins';

export type PType = 'normal' | 'moving' | 'crumble' | 'spring' | 'star' | 'boostgap' | 'popcorn' | 'fork' | 'spoon' | 'bunny';

export interface Platform {
  type: PType;
  look?: Look;          // a lost thing standing in for the usual furniture (see stuff.ts)
  side?: number;        // fork: which side it is stuck in. spoon: which side the handle is on
  act?: number;         // seconds since it was set off (spoon fling, kernel pop)
  parts?: Record<string, THREE.Object3D>;
  x: number; y: number; w: number;
  vx: number;
  group: THREE.Group;
  body?: THREE.Object3D;
  alive: boolean;
  broken: boolean;
  pieces?: { m: THREE.Object3D; vx: number; vy: number; vr: number }[];
  spring?: THREE.Object3D;
  star?: THREE.Object3D;
  props?: THREE.Object3D[];
  t: number;
  bounce: number;   // jelly wobble after being landed on
  drift?: { x0: number; amp: number; ph: number };   // round 5: drifts side to side
  fade?: number;    // round 5: fades in and out (phase); `gone` while it cannot be stood on
  gone?: boolean;
}

// "bolt" is the old name for the coin; it is a penny now.
export interface Bolt { x: number; y: number; m: THREE.Object3D; alive: boolean; t: number; vx?: number; vy?: number; v: CoinValue }

export type HazardKind = 'buzzer' | 'peeper' | 'moth' | 'snapper' | 'lantern' | 'brick' | 'crumb' | 'crayon' | 'sock' | 'lolly' | 'ball' | 'teeth' | 'life';
export interface Hazard {
  kind: HazardKind; x: number; y: number; vx: number; m: THREE.Group; alive: boolean; t: number; range: [number, number];
  open?: boolean;          // snapper: jaws open = it bites, closed = safe to stomp
  plat?: Platform;         // snapper rides its platform
  homing?: number;         // moth: seconds left chasing a flame (Jet Set Go only)
  parts?: Record<string, THREE.Object3D>;
  frozen?: number;         // Keira's freeze spell: seconds left frozen solid (harmless)
  near?: boolean;          // already counted for a close call
  rare?: 'golden' | 'ghost';   // rare variants found high up
  lure?: boolean;          // lanternfish: its lure still has pennies to give
  seen?: boolean;          // logged in the Book of Weird Things
  fly?: number;            // kicked: sideways speed as it sails off
  big?: number;            // round 19: drawn this many times bigger (Couch World), and its reach grows with it
  lift?: number;           // ...and how far that moves its middle up (creatures that stand on a seat grow from the feet)
  life?: string; sfxT?: number; dv?: number; sq?: number;   // sq: seconds since it was squashed flat by a stomp
    // which hassle, when it next makes its noise, how fast it is dropping once stomped           // round 19, the root story: which everyday hassle this is (life.ts)
  shape?: [number, number, number, number][];   // round 21: where it is solid, slice by slice, about its own middle (life.ts lifeBoxes)
  home?: [number, number, number];             // round 21: a floating hassle keeps near here (x, y, 0 = drifts sideways / 1 = up and down)
  armed?: boolean;         // round 19: holds a weapon out in front, so it reaches further the way it is going
}
// 'rocket' is Jet Set Go's. In Couch World the big boost is 'home': a lost thing that somebody has gone looking for.
export type PowerKind = 'magnet' | 'rocket' | 'home' | 'puff';
export interface Power { kind: PowerKind; x: number; y: number; m: THREE.Group; alive: boolean; t: number; home?: HomeKind }
// something lost down the couch, to bring back to the house
export interface Find { def: FindDef; x: number; y: number; m: THREE.Group; alive: boolean; t: number }

// a calm, dusty palette that sits together instead of candy brights
const JELLY = [0xf2a58e, 0x8fc1e3, 0xa8d5b0, 0xf3d08f, 0xbfb0e6, 0xf4f1ea];

const shiny = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, ...extra });

// jelly: see-through, glossy, glowing from inside
export const jellyMats = JELLY.map((c) => shiny(c, { roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.35 }));
export const coreMats = JELLY.map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.5) }));
const droneMat = shiny(0xf2f6ff, { metalness: 0.6, roughness: 0.15 });
const droneTrim = shiny(0x2fd4ff, { emissive: 0x2fd4ff, emissiveIntensity: 0.8 });
const propMat = shiny(0x2a2f3a, { metalness: 0.4 });
const blinkMat = new THREE.MeshBasicMaterial({ color: 0xff2d55 });
const chromeMat = shiny(0xe8eef5, { metalness: 1, roughness: 0.1 });
const cookieMat = shiny(0xc98a4b, { roughness: 0.5, clearcoat: 0.3 });
const chipMat = shiny(0x5a3215, { roughness: 0.6 });
const trampFrame = shiny(0xff2d55, { metalness: 0.5 });
const trampMat = shiny(0x1c1c2a, { roughness: 0.4 });
const trampStripe = new THREE.MeshBasicMaterial({ color: 0xffe14a });
const starMat = shiny(0xffd23f, { metalness: 0.8, roughness: 0.15, emissive: 0xff9a00, emissiveIntensity: 0.9 });
const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
// a classic copper penny
const pennyMat = shiny(0xc46a32, { metalness: 1, roughness: 0.22, clearcoat: 0.6 });
const pennyRim = shiny(0xe08a4f, { metalness: 1, roughness: 0.18 });

const geoCache = new Map<string, THREE.BufferGeometry>();
function rbox(w: number, h: number, d: number, r: number) {
  const k = `${w.toFixed(2)}_${h}_${d}_${r}`;
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 3, r));
  return geoCache.get(k)!;
}

function starGeo() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.2 : 0.45, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3 });
  g.center();
  return g;
}
const STAR = starGeo();
const PENNY = (() => { const g = new THREE.CylinderGeometry(0.22, 0.22, 0.05, 28); g.rotateX(Math.PI / 2); return g; })();
const PENNY_RIM = new THREE.TorusGeometry(0.205, 0.022, 8, 28);
const PENNY_HEAD = (() => { const g = new THREE.SphereGeometry(0.1, 16, 10); g.scale(0.8, 1, 0.25); return g; })();
const PROP = (() => { const g = new THREE.BoxGeometry(0.62, 0.02, 0.08); return g; })();

export const PLAT_H = 0.34;

export function makePlatform(type: PType, x: number, y: number, w: number, colorIdx: number): Platform {
  const group = new THREE.Group();
  const p: Platform = { type, x, y, w, vx: 0, group, alive: true, broken: false, t: Math.random() * 10, bounce: 0, props: [] };
  const ci = colorIdx % JELLY.length;
  if (type === 'crumble') {
    p.pieces = [];
    const n = 3, pw = w / n;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(rbox(pw - 0.04, PLAT_H, 0.9, 0.12), cookieMat);
      m.position.x = -w / 2 + pw * (i + 0.5);
      for (let c = 0; c < 3; c++) {
        const chip = new THREE.Mesh(rbox(0.1, 0.06, 0.1, 0.03), chipMat);
        chip.position.set((Math.random() - 0.5) * pw * 0.6, PLAT_H / 2, (Math.random() - 0.5) * 0.5);
        m.add(chip);
      }
      group.add(m);
      p.pieces.push({ m, vx: 0, vy: 0, vr: 0 });
    }
  } else if (type === 'moving') {
    // a hover drone: chrome deck, glowing trim, two propellers underneath
    const body = new THREE.Group();
    body.add(new THREE.Mesh(rbox(w, PLAT_H * 0.7, 0.9, 0.1), droneMat));
    const trim = new THREE.Mesh(rbox(w + 0.04, 0.06, 0.94, 0.03), droneTrim);
    trim.position.y = -0.04;
    body.add(trim);
    for (const s of [-1, 1]) {
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), propMat);
      hub.position.set(s * w * 0.3, -0.24, 0);
      const prop = new THREE.Mesh(PROP, propMat);
      prop.position.set(s * w * 0.3, -0.36, 0);
      body.add(hub, prop);
      p.props!.push(prop);
      const blink = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), blinkMat);
      blink.position.set(s * (w / 2 - 0.08), 0.08, 0.46);
      body.add(blink);
    }
    group.add(body);
    p.body = body;
  } else if (type === 'spring') {
    // a trampoline: the whole pad is bouncy
    const body = new THREE.Group();
    const frame = new THREE.Mesh(rbox(w, PLAT_H * 0.6, 0.9, 0.12), trampFrame);
    const mat = new THREE.Mesh(rbox(w - 0.22, 0.06, 0.7, 0.03), trampMat);
    mat.position.y = PLAT_H * 0.3;
    const stripe = new THREE.Mesh(rbox(w - 0.5, 0.065, 0.12, 0.02), trampStripe);
    stripe.position.y = PLAT_H * 0.31;
    body.add(frame, mat, stripe);
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), chromeMat);
      leg.position.set(s * (w / 2 - 0.15), -0.3, 0);
      body.add(leg);
    }
    group.add(body);
    p.body = body;
    p.spring = mat;
  } else {
    const body = new THREE.Group();
    const jelly = new THREE.Mesh(rbox(w, PLAT_H, 0.9, 0.16), jellyMats[ci]);
    const core = new THREE.Mesh(rbox(w - 0.28, 0.08, 0.5, 0.04), coreMats[ci]);
    jelly.renderOrder = 2;
    body.add(core, jelly);
    group.add(body);
    p.body = body;
    if (type === 'star') {
      const st = new THREE.Mesh(STAR, starMat);
      st.position.y = 0.95;
      st.scale.setScalar(1.2);
      group.add(st);
      p.star = st;
    }
    if (type === 'boostgap') {
      for (let i = 0; i < 3; i++) {
        const ch = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.2, 3), arrowMat);
        ch.position.set(0, 0.45 + i * 0.28, 0.3);
        group.add(ch);
        p.props!.push(ch);
      }
    }
  }
  group.position.set(x, y, 0);
  return p;
}

// Lost change: pennies mostly, now and then a silver dime or a quarter (see coins.ts).
export function makePenny(x: number, y: number, v: CoinValue = 1): Bolt {
  const g = coinMesh(v);
  g.position.set(x, y, 0);
  if (SOLO && v === 1) g.scale.setScalar(1.3);   // round 11: a penny is rare now, so it is bigger and easy to spot
  if (SOLO) pennyAura(g);
  return { x, y, m: g, alive: true, t: Math.random() * 6, v };
}

// ---------- hazard: the Buzzer, a spiky little drone ----------
const buzzBody = shiny(0x3a0b63, { metalness: 0.5, roughness: 0.2 });
const buzzSpike = shiny(0xff2d55, { emissive: 0xff2d55, emissiveIntensity: 0.5 });
const buzzEye = new THREE.MeshBasicMaterial({ color: 0xfff36b });
export function makeBuzzer(x: number, y: number, range: [number, number]): Hazard {
  const m = new THREE.Group();
  m.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), buzzBody));
  const spike = new THREE.ConeGeometry(0.08, 0.26, 8);
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(spike, buzzSpike);
    const a = (i / 10) * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
    s.rotation.z = a - Math.PI / 2;
    m.add(s);
  }
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), buzzEye); e.position.set(s * 0.12, 0.06, 0.28); m.add(e); }
  m.position.set(x, y, 0);
  return { kind: 'buzzer', x, y, vx: 1.6 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: 0, range };
}

// ---------- weird-world enemies (Up to No Good) ----------
const glow = (c: number, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 });

// a lumpy, fluffy sphere for the dust bunny
const FLUFF = (() => {
  const g = new THREE.SphereGeometry(0.34, 32, 24);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 40) * Math.sin(v.y * 37) * Math.sin(v.z * 43) * 0.025 + Math.sin(v.x * 11 + v.y * 9) * 0.02;
    v.multiplyScalar(1 + n / 0.34); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
})();
// Round 19 (Luke: "keep them simple", "lose the eyeball"): in Couch World the dust bunny is just that. A ball of grey fluff,
// two floppy ears, two small black eyes and a pink nose. It floats from side to side and does not come after anybody.
function makeDustBunny(x: number, y: number, range: [number, number], golden: boolean): Hazard {
  const m = new THREE.Group();
  const fur = golden
    ? new THREE.MeshPhysicalMaterial({ color: 0xd8b050, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0xffe8a0), emissive: 0x3a2400, emissiveIntensity: 0.5 })
    : new THREE.MeshPhysicalMaterial({ color: 0x8d8794, roughness: 1, sheen: 0.8, sheenColor: new THREE.Color(0xd8d0e0), emissive: 0x2a2630, emissiveIntensity: 0.5 });
  m.add(new THREE.Mesh(FLUFF, fur));
  for (let i = 0; i < 7; i++) {   // stray hairs and threads sticking out
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 3), glow(golden ? 0xffe8a0 : 0xd8d0e0));
    const a = i / 7 * Math.PI * 2 + 0.4; h.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, -0.05); h.rotation.z = a - Math.PI / 2 + 0.3; m.add(h);
  }
  const face = new THREE.Group(); m.add(face);
  const black = new THREE.MeshBasicMaterial({ color: 0x15121a }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), black); e.position.set(s * 0.12, 0.05, 0.31); e.scale.z = 0.6; e.name = s < 0 ? 'eL' : 'eR'; face.add(e);
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), white); g.position.set(s * 0.12 + 0.018, 0.07, 0.345); face.add(g);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.02), black); br.position.set(s * 0.115, 0.125, 0.325); br.rotation.z = -s * 0.45; face.add(br);   // a cross little frown, so nobody mistakes it for a friend
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: golden ? 0xff8a5a : 0xf2a0b4 })); nose.position.set(0, -0.035, 0.345); nose.scale.set(1.2, 0.8, 0.6); face.add(nose);
  const earM = new THREE.MeshPhysicalMaterial({ color: golden ? 0xc89a40 : 0x7d7784, roughness: 1, sheen: 0.8, sheenColor: new THREE.Color(0xd8d0e0), emissive: 0x2a2630, emissiveIntensity: 0.5 });
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.name = s < 0 ? 'wL' : 'wR';
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 4, 8), earM); ear.position.y = 0.2; ear.scale.z = 0.5; w.add(ear);
    w.position.set(s * 0.14, 0.26, -0.05); w.rotation.z = -s * 0.35; m.add(w);
  }
  m.position.set(x, y, 0);
  return { kind: 'peeper', rare: golden ? 'golden' : undefined, x, y, vx: 0.8 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, parts: { face, wL: m.getObjectByName('wL')!, wR: m.getObjectByName('wR')! } };
}
// The Peeper (now a dust bunny): a clump of fluff with one heavy-lidded eye. It drifts after you and never stops staring.
export function makePeeper(x: number, y: number, range: [number, number], golden = false): Hazard {
  if (SOLO) return makeDustBunny(x, y, range, golden);
  const m = new THREE.Group();
  // a dust bunny: a clump of fluff and lint with one big staring eye
  const ball = new THREE.Mesh(FLUFF, golden
    ? new THREE.MeshPhysicalMaterial({ color: 0xd8b050, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0xffe8a0), emissive: 0x3a2400, emissiveIntensity: 0.5 })
    : new THREE.MeshPhysicalMaterial({ color: 0x5e5864, roughness: 1, sheen: 0.8, sheenColor: new THREE.Color(0xa8a0b0) }));
  const veins = new THREE.Group();
  for (let i = 0; i < 7; i++) {   // stray hairs and threads sticking out
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 3), glow(golden ? 0xffe8a0 : 0xc8c0d0));
    const a = i / 7 * Math.PI * 2; h.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, -0.05); h.rotation.z = a - Math.PI / 2 + 0.3; veins.add(h);
  }
  const eye = new THREE.Group();
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.15, 28), glow(golden ? 0xff5a1f : 0x2fbfa0));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.17, 28), glow(0x0f3a33));
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), glow(0x05080a));
  pupil.position.z = 0.002;
  const shine = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), glow(0xffffff));
  shine.position.set(0.05, 0.05, 0.004);
  eye.add(iris, ring, pupil, shine);
  eye.position.z = 0.335;
  const pivot = new THREE.Group(); pivot.add(eye);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.352, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshPhysicalMaterial({ color: golden ? 0xb08a3a : 0x6a6470, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xc8c0d0) }));
  const lidLo = lid.clone(); lidLo.rotation.x = Math.PI;
  // long, floppy, dusty ears
  const earM = new THREE.MeshPhysicalMaterial({ color: golden ? 0xd8b050 : 0x56505c, roughness: 1, sheen: 0.8, sheenColor: new THREE.Color(0xa8a0b0) });
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.name = s < 0 ? 'wL' : 'wR';
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 4, 8), earM); ear.position.y = 0.2; ear.scale.z = 0.5; w.add(ear);
    w.position.set(s * 0.14, 0.26, -0.05); w.rotation.z = -s * 0.35;
    m.add(w);
  }
  m.add(ball, veins, pivot, lid);
  m.position.set(x, y, 0);
  return { kind: 'peeper', rare: golden ? 'golden' : undefined, x, y, vx: 0, m, alive: true, t: Math.random() * 5, range, parts: { pivot, lid, lidLo, wL: m.getObjectByName('wL')!, wR: m.getObjectByName('wR')! } };
}

// The Moth: big dusty wings with glowing eye-spots, fluttering back and forth in the dark.
export function makeMoth(x: number, y: number, range: [number, number], ghost = false): Hazard {
  const m = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 4, 10), shiny(0x6b5a4a, { roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0xcab89a) }));
  const fuzz = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), shiny(0xd8ccb4, { roughness: 1, sheen: 1 }));
  fuzz.position.y = 0.12;
  m.add(body, fuzz);
  const wingMat = ghost
    ? new THREE.MeshBasicMaterial({ color: 0xcff6ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    : shiny(0x8c7f9e, { roughness: 0.85, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color(0xe6d8ff) });
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0); wingShape.bezierCurveTo(0.25, 0.35, 0.65, 0.4, 0.62, 0.05); wingShape.bezierCurveTo(0.6, -0.2, 0.3, -0.38, 0, -0.08);
  const wg = new THREE.ShapeGeometry(wingShape, 12);
  const spotM = glow(ghost ? 0x8ff6ff : 0xffc65c);
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    const wm = new THREE.Mesh(wg, wingMat); wm.scale.x = s;
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), spotM); spot.position.set(s * 0.36, 0.08, 0.005);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), glow(0x1a1020)); dot.position.set(s * 0.36, 0.08, 0.008);
    w.add(wm, spot, dot);
    w.name = s < 0 ? 'wL' : 'wR';
    m.add(w);
  }
  for (const s of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 4, 10, Math.PI * 0.6), shiny(0x3a2e24));
    ant.position.set(s * 0.03, 0.2, 0); ant.rotation.z = s > 0 ? 0.2 : Math.PI * 0.8 - 0.2;
    m.add(ant);
  }
  m.scale.setScalar(1.35);
  m.position.set(x, y, 0);
  if (ghost) { body.visible = false; (fuzz as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material = glow(0xe8fbff, 0.6); }
  return { kind: 'moth', rare: ghost ? 'ghost' : undefined, x, y, vx: (ghost ? 1.8 : 1.1) * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, homing: 0,
    parts: { wL: m.getObjectByName('wL')!, wR: m.getObjectByName('wR')! } };
}

// The Snapper: a hungry plant growing out of a platform. Jaws open, it bites. Jaws shut, stomp it.
// The Lanternfish: a deep-sea fish that swims through the air, dangling a glowing lure.
// The lure is harmless and gives a few pennies; the fish itself bites.
export function makeLantern(x: number, y: number, range: [number, number]): Hazard {
  const m = new THREE.Group();
  const fish = new THREE.Group(); fish.name = 'fish';
  // knitted out of lint and old thread, with a button for an eye
  const skin = new THREE.MeshPhysicalMaterial({ color: 0x4a4458, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0x9a90b0) });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 16), skin);
  body.scale.set(1.25, 0.95, 0.8);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), skin);
  jaw.scale.set(1.1, 0.55, 0.75); jaw.position.set(0.2, -0.1, 0); jaw.rotation.z = 0.25;
  const toothM = shiny(0xeef2f0);
  for (let i = 0; i < 6; i++) {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 4), toothM);
    t.position.set(0.3 + i * 0.035, -0.06 + (i % 2) * 0.02, (i % 2 ? 1 : -1) * 0.12); m.add(t);
    fish.add(t);
  }
  const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), shiny(0xd8c8a0, { roughness: 0.3 })); eye.rotation.x = Math.PI / 2; eye.position.set(0.3, 0.1, 0.22);
  const pupil = new THREE.Group();
  for (const [hx, hy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.012, 6), glow(0x1a1010)); h.position.set(0.3 + hx * 0.022, 0.1 + hy * 0.022, 0.238); pupil.add(h); }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 3), skin); tail.rotation.z = Math.PI / 2; tail.position.x = -0.52; tail.scale.z = 0.25; tail.name = 'tail';
  const spots = glow(0x5fffe0);
  for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), spots); sp.position.set(-0.3 + i * 0.13, -0.18, 0.27); fish.add(sp); }
  const stalk = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.015, 4, 16, Math.PI * 0.75), skin);
  stalk.position.set(0.32, 0.3, 0); stalk.rotation.z = Math.PI * 0.12;
  const lure = new THREE.Group(); lure.name = 'lure';
  lure.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), glow(0xfff2a8)));
  lure.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })));
  lure.position.set(0.72, 0.34, 0);
  fish.add(body, jaw, eye, pupil, tail, stalk, lure);
  m.add(fish);
  m.position.set(x, y, 0);
  return { kind: 'lantern', x, y, vx: 0.9 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, lure: true, parts: { fish, lure, tail } };
}

export function makeSnapper(p: Platform): Hazard {
  // The Snap Cushion: a throw pillow with a zipper for a mouth. Zipped shut it is only a
  // pillow, safe to bounce on. Unzipped, the lid lifts on a red lining full of zipper teeth.
  const m = new THREE.Group();
  const head = new THREE.Group();
  const cloth = shiny(0x2f6468, { roughness: 0.85, clearcoat: 0 });
  const piping = shiny(0xe9d9a8, { roughness: 0.7, clearcoat: 0 });
  const lining = new THREE.MeshBasicMaterial({ color: 0xd8344a });
  const metal = shiny(0xdfe2ea, { metalness: 0.7, roughness: 0.3 });
  const W = 0.8, D = 0.52, H = 0.2;
  const half = (lid: boolean) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, 0.09), cloth); body.position.set(0, (lid ? 1 : -1) * H / 2, D / 2); g.add(body);
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, D - 0.08), lining); inner.rotation.x = lid ? Math.PI / 2 : -Math.PI / 2; inner.position.set(0, (lid ? 1 : -1) * 0.004, D / 2); g.add(inner);
    // zipper teeth along the front and both sides, staggered so the two rows mesh
    for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.04), metal); t.position.set(-W / 2 + 0.08 + (i + (lid ? 0.5 : 0)) * (W - 0.16) / 9, (lid ? -1 : 1) * 0.012, D - 0.03); g.add(t); }
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.045), metal); t.position.set(sx * (W / 2 - 0.03), (lid ? -1 : 1) * 0.012, 0.12 + (i + (lid ? 0.5 : 0)) * 0.095); g.add(t); }
    return g;
  };
  const bot = half(false); bot.position.set(0, H, -D / 2);
  const top = half(true); top.position.set(0, H, -D / 2);          // hinged along the back edge
  // button eyes sewn on the lid, a little cross-stitched
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), piping); eye.rotation.x = Math.PI / 2 - 0.5; eye.position.set(sx * 0.19, H + 0.005, D - 0.1);
    const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 10), shiny(0x1a1020)); pupil.rotation.x = Math.PI / 2 - 0.5; pupil.position.copy(eye.position); pupil.position.z += 0.012;
    top.add(eye, pupil);
  }
  // tassels on the back corners, and the zipper pull hanging off one side like a tongue
  for (const sx of [-1, 1]) { const ts = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), piping); ts.position.set(sx * (W / 2 + 0.02), H, -D / 2 + 0.06); ts.rotation.z = sx * -1.9; head.add(ts); }
  const stem = new THREE.Group(); stem.position.set(W / 2 - 0.02, H, D / 2 - 0.02);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 14), metal); ring.position.y = -0.04;
  const tab = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.15, 0.02, 2, 0.01), metal); tab.position.y = -0.15;
  stem.add(ring, tab);
  head.add(bot, top, stem);
  m.add(head);
  const h: Hazard = { kind: 'snapper', x: p.x, y: p.y + 0.17, vx: 0, m, alive: true, t: Math.random() * 3, range: [0, 0], open: true, plat: p, parts: { head, top, bot, stem } };
  m.position.set(h.x, h.y, 0);
  return h;
}

// ---------- power-ups ----------
const magRed = shiny(0xff2d55, { emissive: 0x550011 });
const glowRing = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
// the penny magnet in Couch World is one of the round magnets off the fridge door at home
const fridgeTex = (() => { let t: THREE.CanvasTexture | undefined; return () => t ??= (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#e0a030'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#f6d48a'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke();
  // a little horseshoe painted on it, so nobody wonders what it does
  g.lineCap = 'butt'; g.lineWidth = 20; g.strokeStyle = '#c8243a'; g.beginPath(); g.arc(64, 58, 25, Math.PI, 0); g.stroke();
  g.beginPath(); g.moveTo(39, 58); g.lineTo(39, 80); g.moveTo(89, 58); g.lineTo(89, 80); g.stroke();
  g.strokeStyle = '#fbf8f0'; g.beginPath(); g.moveTo(39, 80); g.lineTo(39, 96); g.moveTo(89, 80); g.lineTo(89, 96); g.stroke();
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })(); })();
export function makePower(kind: PowerKind, x: number, y: number, home?: HomeKind, fridge = false): Power {
  const m = new THREE.Group();
  if (kind === 'magnet' && fridge) {
    const face = new THREE.MeshStandardMaterial({ map: fridgeTex(), roughness: 0.35, emissive: 0x5a3a08, emissiveIntensity: 0.6 });
    const rim = new THREE.MeshStandardMaterial({ color: 0xc88a20, roughness: 0.4, emissive: 0x4a2c04, emissiveIntensity: 0.6 });
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 28), [rim, face, new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.6 })]); d.rotation.x = Math.PI / 2;
    const wob = new THREE.Group(); wob.name = 'wob'; wob.add(d); m.add(wob);
    m.add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 6, 32), glowRing));
    m.position.set(x, y, 0);
    return { kind, x, y, m, alive: true, t: 0 };
  }
  if (kind === 'puff') {
    // round 17: a fresh cheese puff, turning slowly in the air
    const wob = new THREE.Group(); wob.name = 'wob'; wob.add(freshPuff()); m.add(wob);
    m.add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.022, 6, 32), glowRing));
    m.position.set(x, y, 0);
    return { kind, x, y, m, alive: true, t: 0 };
  }
  if (kind === 'home') {
    // a lost thing on its way home: it glows, it hums, and it will not wait
    const it = homeThing(home ?? 'kite'); it.scale.setScalar(0.62); it.position.y = -((it.userData.cy as number) ?? 1) * 0.62; it.name = 'item';
    m.add(it);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 6, 32), glowRing); m.add(halo);
    m.position.set(x, y, 0);
    return { kind, x, y, m, alive: true, t: 0, home: home ?? 'kite' };
  }
  if (kind === 'magnet') {
    const u = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 10, 20, Math.PI), magRed);
    u.rotation.z = Math.PI;
    m.add(u);
    for (const s of [-1, 1]) { const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 10), chromeMat); tip.position.set(s * 0.22, 0.07, 0); m.add(tip); }
  } else {
    const can = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.3, 6, 12), shiny(0xffb31a, { metalness: 0.5, emissive: 0x552200 }));
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.2, 12), shiny(0xff2d55));
    fin.position.y = 0.32;
    m.add(can, fin);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 32), glowRing);
  m.add(ring);
  m.position.set(x, y, 0);
  return { kind, x, y, m, alive: true, t: 0 };
}

// Up to No Good platforms: dark stone tops with a faint bioluminescent glow
export function setWeirdPlatforms() {
  const cols = [0x2f4f5a, 0x3b3456, 0x4a5a3c, 0x5a4434, 0x2c3c58, 0x47304a];
  const glows = [0x3fe0c0, 0xb07cff, 0x9cff6a, 0xffb05c, 0x5cc8ff, 0xff6aa8];
  jellyMats.forEach((m, i) => { m.color.set(cols[i]); m.emissive.set(glows[i]); m.emissiveIntensity = 0.08; m.roughness = 0.55; m.clearcoat = 0.3; });
  coreMats.forEach((m, i) => m.color.set(glows[i]).multiplyScalar(0.7));
}

// Keira's freeze spell wraps a creature in a pale shell of ice
const iceM = new THREE.MeshPhysicalMaterial({ color: 0xbfefff, transparent: true, opacity: 0.42, roughness: 0.08, clearcoat: 1, emissive: 0x3fb8ff, emissiveIntensity: 0.35, depthWrite: false });
const ICE = new THREE.IcosahedronGeometry(0.62, 1);
export function freeze(h: Hazard, secs: number) {
  h.frozen = secs;
  if (!h.m.getObjectByName('ice')) { const ice = new THREE.Mesh(ICE, iceM); ice.name = 'ice'; ice.position.y = h.kind === 'snapper' ? 0.25 : 0; h.m.add(ice); }
}

export const SNAP_CYCLE = 3.0, SNAP_OPEN = 1.6;

// ---------- level generator ----------
/** the most one piece may sit above the last solid one: a normal bounce tops out at 3.75 */
export const MAX_STEP = 3.25;
const SPRING_CLEAR = 8;    // no spring within this far below or above a hassle (16 m), so it has to be steered round or stomped
const HASSLE_CLEAR = 3.6;   // clear air kept over a hassle (a plain bounce tops out 3.9 above a seat, so Dad can always come down on it)
const ALL_KINDS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('kinds') === 'all';   // ?kinds=all: every old kind of seat again, to compare
const RIDER_STEP = 2.6;   // the most a hassle's seat sits above the one below it (round 20)
/** No near misses (Luke): a jump that tops out up to CATCH short of a seat it is under still makes it (main.ts reachG).
 *  Above that, a seat straight overhead would still look nearly reachable until it clears her head and hands by a good way,
 *  so the generator keeps any seat in that band off to the side of the seats below it. */
export const APEX = 3.75, CATCH = 1.6, MISS_BAND = 1.1;
// the lost things that stand in for a seat now and then, and the height (world units) each first turns up at
const THINGS: [string, number][] = [['fork', 5], ['remote', 9], ['spoon', 14], ['bunny', 20], ['comb', 27], ['tray', 36],
  // round 4 (Luke 2026-12-01), the standalone only: heights here are world units (metres / 2)
  ...(SOLO ? [['wrap', 8], ['band', 12], ['footrest', 25], ['slipper', 35], ['battery', 45], ['quarter', 60], ['zipper', 75]] as [string, number][] : [])];
// creatures: [kind, how common, first height]
const CREATURES: [HazardKind, number, number][] = [['peeper', 0.12, 0], ['moth', 0.11, 0], ['crumb', 0.11, 0], ['crayon', 0.11, 0], ['brick', 0.1, 0], ['snapper', 0.11, 0], ['sock', 0.1, 0], ['lolly', 0.09, 0], ['ball', 0.09, 30], ['teeth', 0.08, 40], ['lantern', 0.08, 90]].filter(([k]) => !(SOLO && (k === 'teeth' || k === 'lantern'))) as [HazardKind, number, number][];   // round 19 (Luke: "keep them simple"): the lint angler and its lure are out of Couch World too   // Grandpa is not in the standalone
// ---- round 19 (Luke: "They need to be bigger and stand out. You don't see them, they kind of blend in because there's so
// much other stuff in the scene"): every creature in Couch World is drawn bigger (growing from its feet if it stands on a
// seat), sits in a soft red glow that nothing else in the couch has, and draws with the players, in front of the scenery.
// [times bigger, where its feet are below its middle, glow size]
const BIG: Partial<Record<HazardKind, [number, number, number]>> = { peeper: [1.5, 0, 2.3], moth: [1.2, 0, 2.6], crumb: [1.45, 0, 2.3], crayon: [1.4, 0, 2.3], ball: [1.2, 0, 2.3], sock: [1.6, -0.13, 2.0], snapper: [1.3, 0, 2.4], brick: [1, 0, 3.0], life: [1, 0, 2.7] };
const GLOW_ON = new URLSearchParams(location.search).has('glow');   // the old red glow, kept only for comparing
let dangerTex: THREE.CanvasTexture | null = null;
function dangerGlow(size: number) {
  if (!dangerTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,70,50,0.95)'); r.addColorStop(0.45, 'rgba(255,50,40,0.5)'); r.addColorStop(1, 'rgba(255,40,30,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); dangerTex = new THREE.CanvasTexture(c); dangerTex.colorSpace = THREE.SRGBColorSpace;
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dangerTex, transparent: true, depthWrite: false, opacity: 0.8 }));
  sp.scale.setScalar(size); sp.position.z = -0.6; sp.name = 'danger'; return sp;
}
export function standOut(h: Hazard) {
  const b = BIG[h.kind]; if (!b || h.big) return h;
  const [k, feet, glow] = b, inner = new THREE.Group(); inner.name = 'big';
  for (const c of [...h.m.children]) inner.add(c);
  inner.scale.setScalar(k); inner.position.y = feet * (1 - k); h.m.add(inner);
  h.big = k; h.lift = (h.lift ?? 0) + feet * (1 - k);
  // round 33 (Luke: "remove the red glow from the enemy guys... whatever you've done with the vacuum copy that"): no glow.
  // The vacuum reads because it is glossy, strongly coloured plastic with dark trim. Every hassle gets that finish.
  if (GLOW_ON) { const sp = dangerGlow(glow); sp.position.y = h.lift + (h.kind === 'snapper' ? 0.3 : 0); h.m.add(sp); }
  else h.m.traverse((o) => { const mt = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined; if (!mt || !mt.isMeshPhysicalMaterial || mt.transparent || mt.userData.pop) return; mt.userData.pop = 1;
    const c = { h: 0, s: 0, l: 0 }; mt.color.getHSL(c); if (c.s > 0.12) mt.color.setHSL(c.h, Math.min(1, c.s * 1.25), c.l);
    mt.roughness = Math.min(mt.roughness, 0.2); mt.clearcoat = 1; mt.clearcoatRoughness = Math.min(mt.clearcoatRoughness, 0.1); mt.emissive.copy(mt.color); mt.emissiveIntensity = Math.max(mt.emissiveIntensity, 0.2); });
  h.m.traverse((o) => o.layers.set(1));   // main.ts HERO_LAYER
  return h;
}
const ARMED_FROM = 75;   // world units (150 m): below this nobody carries anything
const RIDERS: HazardKind[] = ['snapper', 'brick', 'sock', 'lolly'];
export class Level {
  platforms: Platform[] = [];
  bolts: Bolt[] = [];
  hazards: Hazard[] = [];
  powers: Power[] = [];
  finds: Find[] = [];
  combs: Comb[] = [];
  keys: Keys[] = [];
  sinceFind = 0;
  /** Bertram has asked for his brass key and it has not come home yet: it waits past KEY_M, every climb (main.ts sets this before each run) */
  wantKey = false;
  /** one-of-a-kind finds the house already has (main.ts specialSync): they do not turn up */
  have = new Set<string>();
  /** one-of-a-kind finds sitting on a seat right now, so a climb never shows two of the same */
  private placedSp = new Set<string>();
  /** the house already has the key, or is done with it: it never turns up again */
  keyDone = false;
  private keyOut = false;
  /** which find `wantKey` puts out, and from what height in metres (the standalone: Dad's remote, up in The Lining) */
  sureId = 'key'; sureM = KEY_M;
  /** the standalone's floors lean on the dice: more springs on one, more sock worms on another (main.ts sets this) */
  bias: null | ((metres: number) => { spring?: number; creature?: HazardKind; thing?: string; silver?: number }) = null;
  /** round 5 (standalone): the twists each 500 m stage adds (meta.ts knobs), and the jar perks that change the odds */
  knobs: null | ((metres: number) => Knobs) = null;
  hzSpeed = 1;           // creatures move this many times faster (set each frame from the knobs)
  findRate = 1;          // lost things turn up this many times as often
  silverRate = 1;        // quarters, times
  magnetRate = 1;        // penny magnets, times
  private lastFade = false;
  /** where the camera is (main.ts sets it each frame): round 20, every seat seen from the same side */
  view = { x: 0, y: 0, d: 14 };
  topY = 0;
  sinceStar = 0;
  colorI = 0;
  weird = false;                                    // Couch World
  lv = 1;                                           // which level: picks its hassles (main.ts sets it each climb)
  target = { x: 0, y: 0, flame: 0 };                // where the player is, and how recently they boosted
  rand: () => number = Math.random;               // swapped for a seeded one on the daily tower
  constructor(public scene: THREE.Object3D, public halfW: () => number) {}

  reset(startY: number) {
    for (const p of this.platforms) this.scene.remove(p.group);
    for (const b of this.bolts) this.scene.remove(b.m);
    for (const h of this.hazards) this.scene.remove(h.m);
    for (const p of this.powers) this.scene.remove(p.m);
    for (const f of this.finds) this.scene.remove(f.m);
    for (const c of this.combs) this.scene.remove(c.m);
    for (const k of this.keys) this.scene.remove(k.m);
    this.platforms = []; this.bolts = []; this.hazards = []; this.powers = []; this.finds = []; this.combs = []; this.keys = [];
    this.topY = startY; this.sinceStar = 0; this.sinceFind = 8; this.keyOut = false; this.sinceThing = 2; this.sincePenny = 0; this.nextPenny = SOLO ? 14 : 6; this.crowdAt = startY + 50 + this.rand() * 30; this.deck = []; this.sinceHome = 0; this.nextHome = 60 + this.rand() * 60; this.sinceKeys = 0; this.nextKeys = 40 + this.rand() * 120; this.sincePuff = 0; this.nextPuff = 30 + this.rand() * 190;   /* Luke 2026-12-07: ONE cheese puff a climb, somewhere in the first 500 m (60-440 m up) */
    this.spots = []; this.bands = []; this.longGap = false; this.reachY = startY; this.placedSp.clear();
    this.rows = 0; this.hzN = 0; this.nextHz = this.quiet ?? 30 + Math.floor(this.rand() * 11); this.recent = [];
  }

  /** round 17: back to a rest stop. Everything is cleared and the climb is built again from that one seat up. */
  restartAt(x: number, y: number, w: number) {
    this.reset(y);
    const p = this.add('normal', x, y, w);
    this.topY = y; this.reachY = y; this.lastX = x; this.claim(x, y + 0.75, 0.9);
    return p;
  }

  add(type: PType, x: number, y: number, w: number, look?: Look, side = 1) {
    if (PLAT_STYLE === 'b' && this.weird && type === 'normal' && !look) look = (['remote', 'book', 'tray'] as Look[])[this.colorI % 3];   // round 20 picture option: Dad's stuff
    const p = look ? makeThing(look, type, x, y, w, this.colorI++, side) : this.weird ? makeFurniture(type, x, y, w, this.colorI++) : makePlatform(type, x, y, w, this.colorI++);
    if (type === 'moving') p.vx = (this.rand() < 0.5 ? -1 : 1) * (1.2 + Math.min(2, y / 300));
    this.platforms.push(p);
    this.scene.add(p.group);
    return p;
  }

  addBolt(x: number, y: number, v: CoinValue = 1) {
    const b = makePenny(x, y, SOLO ? 1 : v);
    this.bolts.push(b);
    this.scene.add(b.m);
  }

  // ---- spacing: nothing is ever placed on top of anything else ----
  kind = false;              // round 9: a kinder first 100 m (set by main.ts before reset)
  private longGap = false;
  // round 21 (Luke: "like doodle jump where there's like 30-40 jumps before you see an enemy then it starts ramping up"): hassles
  // are counted in rows of seats, not rolled per seat. rows = seats laid this climb, nextHz = the row the next hassle is due on,
  // hzN = how many so far (they come closer together as it grows), recent = the last two kinds (never the same one close together).
  rows = 0; hzN = 0; nextHz = 35; recent: string[] = []; quiet: number | null = null;
  private reachY = 0;        // the highest solid piece so far: the next one must be within MAX_STEP of it
  private sinceThing = 0;    // how far since the last lost thing stood in for a seat
  private sincePenny = 0; private nextPenny = 8; private crowdAt = 70; private lastX = 0; private sincePuff = 0; private nextPuff = 20;   // round 11: the standalone's rare pennies
  private sinceKeys = 0; private nextKeys = 0;    // Grandpa's car keys: every 650 to 1000 m
  private sinceHome = 0; private nextHome = 60;   // how far since the last lost thing going home, and when the next is due
  private deck: string[] = [];   // the lost things, shuffled: each turns up once before any comes round again
  private spots: { x: number; y: number; r: number }[] = [];      // pickups, finds, flytraps
  private bands: number[] = [];                                    // heights where a creature patrols side to side
  // is a circle clear of furniture, other things and patrol lanes?
  free(x: number, y: number, r: number, own?: Platform) {
    for (const s of this.spots) if (Math.hypot(s.x - x, s.y - y) < s.r + r + 0.12) return false;
    for (const by of this.bands) if (Math.abs(by - y) < 0.75 + r) return false;
    for (const p of this.platforms) if (p !== own && !p.broken && (p.type === 'moving' || Math.abs(p.x - x) < p.w / 2 + 0.3 + r) && y > p.y - 0.5 - r && y < p.y + 0.72 + r) return false;
    return true;
  }
  // would a piece of furniture here sit on something already placed?
  private boxHits(x: number, y: number, w: number, slides = false) {
    for (const s of this.spots) if (s.r >= 0.3 && (slides || Math.abs(s.x - x) < w / 2 + 0.3 + s.r) && s.y > y - 0.5 - s.r && s.y < y + 0.72 + s.r) return true;
    for (const by of this.bands) if (Math.abs(by - y) < 1.25) return true;
    return false;
  }
  private claim(x: number, y: number, r: number) { this.spots.push({ x, y, r }); }
  /** would a seat here hang just out of reach straight above a seat below it? */
  /** round 27 (Luke: "we can't have a platform spawn right above a hassles head for x amount of vertical space. then you can't
   *  stomp him"): would a seat here sit over a hassle, inside the clear air kept above its head? */
  overHassle(x: number, y: number, w: number): Hazard | null {
    if (!SOLO) return null;
    for (let i = this.hazards.length - 1, n = 0; i >= 0 && n < 6; i--, n++) {
      const h = this.hazards[i]; if (!h.life || !h.alive) continue;
      const dy = y - h.y;
      if (dy > 0.2 && dy < HASSLE_CLEAR && Math.abs(x - h.x) < w / 2 + 0.65) return h;
    }
    return null;
  }
  nearMiss(x: number, y: number, w: number) {
    const lo = SOLO ? APEX - 0.15 : APEX + CATCH, hi = APEX + CATCH + MISS_BAND;   // round 22: no help up any more, so 'just out of reach' starts at the top of a plain bounce
    for (let i = this.platforms.length - 1, n = 0; i >= 0 && n < 12; i--, n++) {
      const p = this.platforms[i];
      if (p.broken || p.type === 'moving') continue;
      const dy = y - p.y;
      if (dy > lo && dy < hi && Math.abs(x - p.x) < p.w / 2 + w / 2 + 0.56) return true;
    }
    return false;
  }
  // most lost change is pennies. Silver sank deeper, so it is rarer the more it is worth.
  private coinValue(y: number): CoinValue {
    if (!this.weird) return 1;
    const r = this.rand();
    const sv = this.bias?.(y * 2).silver ?? 0;
    if (SOLO) return 1;   // buttons: every one is worth one (Luke 2026-12-05)
    if (SOLO) return y > 8 && r < (0.04 + sv * 0.6) * this.silverRate ? 25 : 1;   // round 11: few coins, so a bigger share of them silver   // the standalone has no dimes (Luke 2026-12-01): silver is a quarter
    return y > 20 && r < 0.014 + sv * 0.25 ? 25 : y > 8 && r < 0.062 + sv ? 10 : 1;
  }
  // a coin, only if its spot is free (returns whether it was placed)
  tryBolt(x: number, y: number, v?: CoinValue) {
    const val: CoinValue = SOLO ? 1 : v ?? this.coinValue(y), r = val === 25 ? 0.38 : 0.26;   // Luke 2026-12-07: one kind of button only, the red one (no silver coins)
    if (!this.free(x, y, r)) return false;
    this.addBolt(x, y, val); this.claim(x, y, r);
    return true;
  }
  private nextThing(h: number) {
    const fav = this.bias?.(h * 2).thing; if (fav && this.rand() < 0.6) return fav;
    if (!this.deck.length) {
      const ok = THINGS.filter(([, m]) => h >= m).map(([k]) => k);
      for (let i = ok.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [ok[i], ok[j]] = [ok[j], ok[i]]; }
      this.deck = ok;
    }
    return this.deck.pop() ?? '';
  }
  private clearBolts(test: (b: Bolt) => boolean) { this.bolts = this.bolts.filter((b) => { if (test(b)) { this.scene.remove(b.m); return false; } return true; }); }

  fill(toY: number) {
    const hw = this.halfW();
    const R = this.rand;
    while (this.topY < toY) {
      const h = this.topY;
      // difficulty: gentle for the first 40 m, then it builds to full by about 500 m
      // round 9: after a few short climbs the first 100 m are kinder (pull.ts warmOn): the build-up starts later
      const warm = this.kind && h < 50;
      const d = THREE.MathUtils.clamp((h - (this.kind ? 50 : 20)) / 230, 0, 1);
      const kn = this.knobs?.(h * 2) ?? null;
      // round 11 (Luke: "slow the overall pace down... time to think"): in the standalone the seats sit further apart, so a
      // bounce lands where you meant it to, with a short crowded stretch now and then (every 120 to 200 m, about 20 m long)
      const crowd = !SOLO || (h >= this.crowdAt && h < this.crowdAt + 10);
      if (SOLO && h >= this.crowdAt + 10) this.crowdAt = h + 60 + R() * 40;
      // round 17 (Luke: "sometimes at least in the beginning theres like 10 platforms stacked. they should be spread out a
      // bit more"): the busy stretches and the first 100 m start wider apart, and the calm stretches are as roomy at 0 m
      // as at 500 m. Never past 3.2, so a normal bounce (3.75 high) always makes it.
      let gap = !SOLO ? 1.6 + d * 1.0 + R() * 0.5 + (kn?.gapAdd ?? 0)
        : crowd ? 2.05 + d * 0.8 + R() * 0.35 + (kn?.gapAdd ?? 0)
        : 2.6 + d * 0.25 + R() * 0.35 + (kn?.gapAdd ?? 0);
      gap = Math.min(gap, 3.2);
      let w = (THREE.MathUtils.lerp(1.6, 1.1, d) + R() * 0.25) * (kn?.narrow ?? 1) * (warm ? 1.18 : 1);
      if (warm) gap = SOLO ? 2.3 + R() * 0.3 : Math.min(gap, 1.95);   // round 17: the kinder start is roomy too, just a bit closer
      if (!crowd) w *= 1.1;   // round 11: further apart, so a little wider: the same climb, just calmer   // slim enough that three sit side by side with air between
      let type: PType = 'normal';
      let look: Look | undefined, side = R() < 0.5 ? -1 : 1;
      let crumbleX2: number | null = null;
      const r = R();
      this.sinceStar += gap; this.sinceThing += gap;
      // Jet Set Go's star seat comes round often. In Couch World it is the warm breath from below: rare, and giant.
      // round 20 (Luke: "too many at 18. i like safe sliding breaking and spring. we can add to it later"): cushions only come in those four
      const four = SOLO && this.weird && !ALL_KINDS;   // whichever look the seats have (the original couches again since 2026-12-05)
      if (!four && h > 60 && this.sinceStar > (this.weird ? 250 + R() * 100 : 130 + R() * 60)) { type = 'star'; this.sinceStar = 0; }
      else if (r < 0.07 + (h > 50 ? 0.05 : 0) + (this.bias?.(h * 2).spring ?? 0)) type = 'spring';
      else if (h > 30 && r < 0.13 + 0.16 * d + (kn?.moving ?? 0)) type = 'moving';
      else if (h > 60 && r < 0.2 + 0.31 * d + (kn?.moving ?? 0) + (kn?.crumble ?? 0)) type = 'crumble';

      // Now and then a lost thing stands in for the seat: a fork, a spoon, the old remote...
      let thing = '';
      if (!four && this.weird && type === 'normal' && h > 5 && this.sinceThing > (this.bias?.(h * 2).thing ? 4 : 8) + R() * 6) { thing = this.nextThing(h); this.sinceThing = 0; }
      if (thing === 'comb' || thing === 'zipper') {
        // The comb is a ladder: touch it anywhere and she runs up the teeth. Its foot is within a normal bounce.
        const ch = 4.3, cx = THREE.MathUtils.clamp((R() * 2 - 1) * (hw - 1.1), -hw + 1.1, hw - 1.1), cy = Math.min(this.topY + gap, this.reachY + 2.9);
        let clear = !this.longGap;
        for (let k = 0; k <= ch && clear; k += 0.85) clear = this.free(cx, cy + k, 0.62);
        if (clear) {
          const c = thing === 'zipper' ? makeZipper(cx, cy, ch) : makeComb(cx, cy, ch, cx > 0 ? -1 : 1);
          this.combs.push(c); this.scene.add(c.m);
          for (let k = 0; k <= ch; k += 0.85) this.claim(cx, cy + k, 0.5);
          this.tryBolt(cx, cy + ch + 1.5, SOLO ? (R() < 0.2 ? 25 : 1) : R() < 0.15 ? 25 : 10);
          this.topY = cy + ch - 0.9; this.reachY = cy + ch - 0.4; this.longGap = true;
          continue;
        }
        this.deck.push(thing); thing = '';
      }
      if (thing === 'fork') { type = 'fork'; look = 'fork'; w = 1.7; }
      else if (thing === 'spoon') { type = 'spoon'; look = 'spoon'; w = 1.05; }
      else if (thing === 'bunny') { type = 'bunny'; look = 'bunny'; w = 1.15; }
      else if (thing === 'remote') { look = 'remote'; w = 2.3; }
      else if (thing === 'tray') { look = 'tray'; w = 2.5; }
      else if (thing === 'footrest') { look = 'footrest'; w = 1.5; }
      else if (thing === 'band') { look = 'band'; w = 2.1; }
      else if (thing === 'wrap') { look = 'wrap'; w = 1.6; }
      else if (thing === 'quarter') { look = 'quarter'; w = 1.5; }
      else if (thing === 'battery') { type = 'moving'; look = 'battery'; w = 1.5; }
      else if (thing === 'slipper') { look = 'slipper'; w = 1.4; }
      else if (!four && this.weird && type === 'moving' && R() < 0.5) { look = 'card'; w = Math.max(w, 1.45); }
      else if (!SOLO && !four && this.weird && type === 'crumble' && R() < 0.5) look = 'puff';   // Luke 2026-12-07: the only cheese puff is the one you pick up
      else if (this.weird && type === 'star') { look = 'breath'; w = Math.max(w, 1.7); }
      // a spring, a spoon or a dust bunny sometimes has a long empty stretch above it: only the bounce gets you there
      // round 30 (Luke: "when a monster appears lets not have any springs spawning nearby. you should have to maneuve around it")
      if (SOLO && type === 'spring' && this.hazards.some((z) => z.life && z.alive && z.y > this.topY - SPRING_CLEAR)) type = 'normal';
      const leap = (type === 'spring' && h > 50 && R() < 0.6) || (type === 'spoon' && R() < 0.6) || type === 'bunny' || (look === 'footrest' && R() < 0.7);

      // which creature, if any, comes with this piece. Flyers patrol a lane of their own in
      // the gap underneath it, so the gap is opened up to make room.
      let creature: '' | HazardKind = '';
      this.rows++;
      let lifeDef: LifeDef | null = null;
      if (SOLO) {
        if (this.rows >= this.nextHz && !noHassles(h * 2) && type === 'normal' && !thing && !this.platforms.slice(-10).some((q) => q.type === 'spring' && q.y > this.topY - SPRING_CLEAR)) { /* never just above a spring: it waits a row or two */ lifeDef = pickLife(h, this.recent, R(), this.lv); creature = 'life'; }
      } else if (h > (this.kind ? 40 : 25) && type === 'normal' && !thing && R() < (0.16 + d * 0.16) * (kn?.creature ?? 1)) {
        if (this.weird) {
          const fav = this.bias?.(h * 2).creature, wt = (c: [HazardKind, number, number]) => (c[0] === fav ? c[1] * 7 : c[1]);
          const ok = CREATURES.filter((c) => h >= c[2]); let k = R() * ok.reduce((s, c) => s + wt(c), 0);
          for (const c of ok) { k -= wt(c); if (k <= 0) { creature = c[0]; break; } }
        } else creature = 'buzzer';
      }
      const rider = lifeDef ? isRider(lifeDef) : RIDERS.includes(creature as HazardKind);   // lives on the seat itself
      if (this.longGap && !rider) creature = '';   // never widen a gap that is already a long one
      if (four && rider) w = Math.max(w, 1.75);
      if (four && type === 'spring') w = Math.max(w, 1.6);   // room to land beside the spring (a plain bounce)   // round 20: room to come down on a hassle, or beside it
      const flyer = creature !== '' && !rider;
      if (flyer) gap = Math.max(gap, 3.0);
      const gap0 = 1.6 + d * 1.0;

      // with wrap-around, a platform can be anywhere across the screen
      // round 11: in the calm stretches the next seat is never far across from the last one, so a long bounce is a
      // choice you can make, not a dash from one wall to the other
      const pickX = () => type === 'fork' ? side * (hw - w / 2 + 0.2)
        : SOLO && !crowd ? THREE.MathUtils.clamp(this.lastX + (R() * 2 - 1) * 2.7, -hw + w / 2, hw - w / 2)
        : THREE.MathUtils.clamp((R() * 2 - 1) * (hw - w / 2), -hw + w / 2, hw - w / 2);
      let x = pickX();
      let y = this.topY + gap;
      // never on top of a pickup or a patrol lane: try another spot across the row first, then
      // nudge it up, but never past what a normal bounce from the last solid piece can reach
      // (a worn cushion's solid neighbour sits 0.6 higher, and it is the one that has to be in reach)
      if (type === 'crumble') y = Math.min(y, this.reachY + MAX_STEP - 0.7);
      // round 20: a seat with a hassle on it is never a full stretch up, so there is always air to come down on top of it
      if (four && rider) y = Math.min(y, this.reachY + RIDER_STEP);
      const cap = type === 'crumble' ? y : four && rider ? Math.max(y, this.reachY + RIDER_STEP) : Math.max(y, this.reachY + MAX_STEP);
      const bad = () => this.boxHits(x, y, w, type === 'moving') || (type !== 'moving' && this.nearMiss(x, y, w)) || !!this.overHassle(x, y, w + (type === 'moving' ? 1.6 : 0));
      for (let i = 0; i < 14 && bad(); i++) {
        if (i % 2 === 0) { if (type === 'fork') side = -side; x = pickX(); }
        else y = Math.min(cap, y + 0.3);
      }
      // still over a hassle after all that: put it just clear of it, on whichever side has the room
      { const oh = this.overHassle(x, y, w + (type === 'moving' ? 1.6 : 0)); if (oh && type !== 'fork') { const d = w / 2 + 0.7 + (type === 'moving' ? 0.8 : 0), lim = hw - w / 2, a = oh.x - d, b = oh.x + d; x = a >= -lim && (b > lim || Math.abs(a - this.lastX) <= Math.abs(b - this.lastX)) ? a : Math.min(b, lim); } }
      if (type === 'crumble') {
        // a worn cushion only ever comes with a solid seat beside it, so falling back never strands you
        let x2 = THREE.MathUtils.clamp(-x + (R() - 0.5), -hw + 0.6, hw - 0.6);
        if (Math.abs(x2 - x) < w) x2 = x > 0 ? x - w - 0.8 : x + w + 0.8;
        x2 = THREE.MathUtils.clamp(x2, -hw + 0.6, hw - 0.6);
        // round 27: the solid neighbour keeps out of the clear air over a hassle too (it was the one seat in 33 that still got there)
        { const oh = this.overHassle(x2, y + 0.6, w * 0.8); if (oh) { const d = w * 0.4 + 0.7; const c = [oh.x - d, oh.x + d].filter((v) => Math.abs(v) <= hw - 0.6 && Math.abs(v - x) > w * 0.9 + 0.3); if (c.length) x2 = c[0]; } }
        if (Math.abs(x2 - x) > w * 0.9 + 0.3 && !this.boxHits(x2, y + 0.6, w * 0.8) && !this.nearMiss(x2, y + 0.6, w * 0.8) && !this.overHassle(x2, y + 0.6, w * 0.8)) crumbleX2 = x2; else { type = 'normal'; look = undefined; }
      }
      // the fork is stuck in at one side; the spoon's handle points whichever way has room
      if (type === 'spoon') side = x > 0 ? -1 : 1;
      const p = this.add(type, x, y, w, look, side);
      if (kn && type === 'moving') p.vx *= kn.movingFast;
      // round 5 twists: a plain seat that drifts from side to side, or one that fades in and out (never two fading in a row)
      let twisted = false;
      if (kn && !four && type === 'normal' && !look && !creature) {
        if (kn.fade > 0 && !this.lastFade && R() < kn.fade) { p.fade = R() * 4; twisted = true; }
        else if (kn.drift > 0 && R() < kn.drift) { p.drift = { x0: x, amp: Math.min(0.55, hw - w / 2 - Math.abs(x)) , ph: R() * 6 }; if (p.drift.amp < 0.15) p.drift = undefined; else twisted = true; }
      }
      this.lastFade = p.fade !== undefined;
      let lift = 0;   // a second piece beside this one pushes the next row up a little
      this.clearBolts((b) => (type === 'moving' || Math.abs(b.x - x) < w / 2 + 0.55) && b.y > y - 0.75 && b.y < y + 0.98);   // pennies laid earlier that this piece now covers
      if (crumbleX2 !== null) {
        const x2 = crumbleX2;
        this.add('normal', x2, y + 0.6, w * 0.8); lift = 0.5;
        this.clearBolts((b) => Math.abs(b.x - x2) < w * 0.4 + 0.55 && b.y > y - 0.15 && b.y < y + 1.58);
      }
      // popcorn: a kernel off to one side of a plain seat. One bounce, a good one, and it is popcorn.
      let kernelAt: number | null = null;
      if (!four && this.weird && type === 'normal' && !thing && !creature && h > 5 && R() < 0.1) {
        let x2 = THREE.MathUtils.clamp(-x + (R() - 0.5) * 1.5, -hw + 0.5, hw - 0.5);
        if (Math.abs(x2 - x) < w / 2 + 1.1) x2 = THREE.MathUtils.clamp(x > 0 ? x - w / 2 - 1.3 : x + w / 2 + 1.3, -hw + 0.5, hw - 0.5);
        const y2 = y + 0.3 + R() * 0.4;
        if (Math.abs(x2 - x) >= w / 2 + 1.0 && !this.boxHits(x2, y2, 0.85) && !this.nearMiss(x2, y2, 0.85) && !this.overHassle(x2, y2, 0.85)) {
          this.add('popcorn', x2, y2, 0.85, 'kernel'); kernelAt = x2;   // (no lift: the next row must stay within a plain bounce of the seat)
          this.clearBolts((b) => Math.abs(b.x - x2) < 0.98 && b.y > y2 - 0.75 && b.y < y2 + 0.98);
          if (!SOLO) { this.tryBolt(x2, y2 + 1.3); this.tryBolt(x2, y2 + 2.1); } this.tryBolt(x2, y2 + 2.9);
        }
      }
      void kernelAt;

      // round 20 (Luke: "having to stomp on the hassle to progress isn't such a bad thing. maybe that's not every configuration
      // though, sometimes there's one beside it"): half the hassle seats get a plain seat across from them, a way round
      if (four && rider && crumbleX2 === null && R() < 0.5) {
        const w2 = 1.35; let x2 = THREE.MathUtils.clamp(-x + (R() - 0.5), -hw + w2 / 2, hw - w2 / 2);
        if (Math.abs(x2 - x) < w / 2 + w2 / 2 + 0.9) x2 = THREE.MathUtils.clamp(x > 0 ? x - w / 2 - w2 / 2 - 1.1 : x + w / 2 + w2 / 2 + 1.1, -hw + w2 / 2, hw - w2 / 2);
        if (Math.abs(x2 - x) >= w / 2 + w2 / 2 + 0.8 && !this.boxHits(x2, y - 0.2, w2) && !this.nearMiss(x2, y - 0.2, w2) && !this.overHassle(x2, y - 0.2, w2)) {
          this.add('normal', x2, y - 0.2, w2);
          this.clearBolts((b) => Math.abs(b.x - x2) < w2 / 2 + 0.55 && b.y > y - 0.95 && b.y < y + 0.78);
        }
      }
      // the creature
      if (creature) {
        const rr: [number, number] = [-hw + 0.4, hw - 0.4];
        const fy = y - 1.3;                       // the flyer's lane: clear air between two pieces
        let hz: Hazard | null = null;
        if (rider) {
          hz = lifeDef ? makeLife(lifeDef, p, 0, 0, rr) : creature === 'brick' ? makeBrickMan(p, SOLO && h > ARMED_FROM && R() < 0.5) : creature === 'sock' ? makeSockWorm(p) : creature === 'lolly' ? makeLolly(p) : makeSnapper(p); this.claim(x, y + 0.75, 0.55);
          this.clearBolts((b) => Math.hypot(b.x - x, b.y - y - 0.75) < 1.0);
        }
        else if (!this.platforms.some((q) => q !== p && Math.abs(q.y - fy) < 1.25) && !this.spots.some((sp) => sp.r >= 0.3 && Math.abs(sp.y - fy) < 0.9 + sp.r)) {
          hz = lifeDef ? makeLife(lifeDef, null, (() => { const off = w / 2 + 0.75 + R() * 0.8, s = R() < 0.5 ? -1 : 1, lo = rr[0] + 0.9, hi = rr[1] - 0.9; const a = x + s * off, b = x - s * off; return a >= lo && a <= hi ? a : b >= lo && b <= hi ? b : THREE.MathUtils.clamp(Math.abs(a - x) > Math.abs(THREE.MathUtils.clamp(b, lo, hi) - x) ? a : b, lo, hi); })(), fy, rr, R()) : creature === 'buzzer' ? makeBuzzer(0, fy, rr)
            : creature === 'lantern' ? makeLantern(0, fy, rr)
            : creature === 'crumb' ? makeCrumb(rr[R() < 0.5 ? 0 : 1] * 0.8, fy, rr, SOLO && h > ARMED_FROM && R() < 0.5)
            : creature === 'crayon' ? makeCrayon(rr[R() < 0.5 ? 0 : 1] * 0.8, fy, rr)
            : creature === 'ball' ? makeBall(rr[R() < 0.5 ? 0 : 1] * 0.8, fy, rr)
            : creature === 'teeth' ? makeTeeth(rr[R() < 0.5 ? 0 : 1] * 0.8, fy, rr)
            : creature === 'peeper' ? makePeeper(THREE.MathUtils.clamp(x + 1.5, rr[0], rr[1]), fy, rr, h > 175 && R() < 0.12)
            : makeMoth(0, fy, rr, h > 300 && R() < 0.2);
          this.bands.push(fy);
          // its lane is its own: clear any pennies already hanging there
          this.clearBolts((b) => Math.abs(b.y - fy) < 1.0);
          this.spots = this.spots.filter((s) => !(s.r < 0.3 && Math.abs(s.y - fy) < 1.0));
        }
        if (hz) { if (SOLO) standOut(hz); this.hazards.push(hz); this.scene.add(hz.m); }
        if (hz && lifeDef) {
          // the next one: about 13 seats on at first, down to about 5 once a dozen have come by (the stage knob still squeezes it)
          this.hzN++; this.recent.push(lifeDef.id); if (this.recent.length > 2) this.recent.shift();
          const every = Math.max(5, 13 - (this.hzN + 5) * 0.65) / (kn?.creature ?? 1);   // +5: they start later now (250 m, Luke 2026-12-05), so they start a little closer together
          this.nextHz = this.rows + Math.max(3, Math.round(every * (0.75 + R() * 0.5)));
        }
      }

      // One thing per seat: a creature, a find, a power-up or a coin, never two.
      let seatTaken = rider || type !== 'normal' || leap || twisted;
      this.sinceKeys += gap;
      if (!SOLO && this.weird && h > 55 && this.sinceKeys > this.nextKeys && !leap && !creature) {
        // Grandpa's car keys, dangling on a thread just out of the way. A rare sight: they are not ready to come home.
        const kx = THREE.MathUtils.clamp(x + (x > 0 ? -1 : 1) * 1.7, -hw + 1.2, hw - 1.2), ky = y + 2.1;
        if (this.free(kx, ky, 0.6, p)) {
          const k = makeKeys(kx, ky); this.keys.push(k); this.scene.add(k.m); this.claim(kx, ky, 0.6); this.claim(kx - 0.9, ky, 0.4); this.claim(kx + 0.9, ky, 0.4);
          this.sinceKeys = 0; this.nextKeys = 330 + R() * 170;
        }
      }
      if (this.weird) {
        this.sinceFind += gap;
        const keyNow = this.wantKey && !this.keyOut && h * 2 >= this.sureM;
        if (!seatTaken && !look && (keyNow || this.sinceFind > (SOLO ? 20 + R() * 14 : 24 + R() * 16) / this.findRate) && this.free(x, y + 1.1, 0.45, p)) {
          this.sinceFind = 0; seatTaken = true; if (keyNow) this.keyOut = true;
          const skip = new Set([...this.have, ...this.placedSp]); if (this.wantKey || this.keyDone) skip.add(this.sureId);
          const def = keyNow ? FINDS.find((f) => f.id === this.sureId)! : pickFind(h * 2, R, skip);
          if (SPECIAL.includes(def.id)) this.placedSp.add(def.id);
          const m = makeFindMesh(def); m.position.set(x, y + 1.1, 0.2);
          this.finds.push({ def, x, y: y + 1.1, m, alive: true, t: R() * 6 }); this.scene.add(m);
          this.claim(x, y + 1.1, 0.45);
        }
      }
      // In Couch World a lost thing going home turns up every 350 to 550 m (it is the big boost, so it is paced,
      // not left to luck); the magnet is still luck.
      this.sinceHome += gap;
      const wantHome = this.weird && h > 40 && this.sinceHome > this.nextHome;
      if (!seatTaken && !look && (wantHome || (h > 20 && R() < (this.weird ? 0.045 * this.magnetRate : 0.035))) && this.free(x, y + 1.15, 0.42, p)) {
        seatTaken = true;
        const kind: PowerKind = wantHome ? 'home' : this.weird || R() < 0.55 ? 'magnet' : 'rocket';
        if (wantHome) { this.sinceHome = 0; this.nextHome = 130 + R() * 80; }
        const pw = makePower(kind, x, y + 1.15, HOME_KINDS[Math.floor(R() * HOME_KINDS.length)], this.weird);
        this.powers.push(pw); this.scene.add(pw.m);
        this.claim(x, y + 1.15, 0.42);
      }
      if (!SOLO && !seatTaken && R() < 0.38) this.tryBolt(x, y + 1.05);
      // round 11 (Luke: "too many pennies... make it more special"): in the standalone a penny is a thing you go for.
      // One every 14 to 24 up, hung out over the open air beside a seat, a little higher than an easy hop
      if (SOLO && this.weird) {
        this.sincePenny += gap;
        if (this.sincePenny > this.nextPenny) {
          const sx = x + (R() < 0.5 ? -1 : 1) * (w / 2 + 0.9 + R() * 0.8), px = THREE.MathUtils.clamp(Math.abs(sx) > hw - 0.5 ? x - (sx - x) : sx, -hw + 0.5, hw - 0.5);
          if (this.tryBolt(px, y + 1.9 + R() * 0.9)) { this.sincePenny = 0; this.nextPenny = SOLO ? 45 + R() * 20 : 14 + R() * 10; }   // v1 answers: "~10 buttons a climb, one per screen max" (about 8 out in the open, up to 6 more from the minis)
        }
      }
      // round 17: a fresh cheese puff every 70 to 110 m (the first one by about 30 to 50 m), out over the air beside a seat
      if (SOLO && this.weird) {
        this.sincePuff += gap;
        if (this.sincePuff > this.nextPuff) {
          const sx = x + (R() < 0.5 ? -1 : 1) * (w / 2 + 0.8 + R() * 0.6), px = THREE.MathUtils.clamp(Math.abs(sx) > hw - 0.6 ? x - (sx - x) : sx, -hw + 0.6, hw - 0.6), py = y + 1.5 + R() * 0.6;
          if (this.free(px, py, 0.5)) {
            const pw = makePower('puff', px, py); this.powers.push(pw); this.scene.add(pw.m); this.claim(px, py, 0.5);
            this.sincePuff = 0; this.nextPuff = Infinity;   // the only one this climb
          }
        }
      }
      // an arc of coins off to one side
      if (!SOLO && R() < 0.1) {
        const cx = THREE.MathUtils.clamp(x + (R() - 0.5) * 2, -hw + 0.5, hw - 0.5);
        for (let i = 0; i < 5; i++) this.tryBolt(cx + Math.sin(i / 4 * Math.PI) * 0.6, y + 1.7 + i * 0.6);
      }
      this.lastX = x;
      if (leap) {
        // spring apex is about 10.5 up, so 6 to 7.5 of empty air is a comfortable ride.
        // The spoon flings a little lower (9.4), the dust bunny a good deal higher (15).
        const rise = type === 'bunny' ? 10 + R() * 2 : type === 'spoon' ? 5 + R() * 1.5 : 6 + R() * 1.5;
        this.topY = y + rise - gap0;
        this.reachY = y + rise - MAX_STEP;   // the piece after the leap is the bounce's to reach
        const n = type === 'bunny' ? 8 : 5;
        for (let i = 1; i < n; i++) if (!SOLO || i === n - 1) this.tryBolt(x, y + i * 1.2 + 0.7, type === 'bunny' && i === n - 1 ? (SOLO ? (R() < 0.25 ? 25 : 1) : R() < 0.25 ? 25 : 10) : undefined);   // round 11: one at the top of the ride
      } else {
        this.topY = y + lift;
        this.reachY = type === 'crumble' ? y + 0.6 : y;
      }
      this.longGap = leap;
      p.y = y;
    }
  }

  cull(belowY: number) {
    this.platforms = this.platforms.filter((p) => { if (p.y < belowY) { this.scene.remove(p.group); return false; } return true; });
    this.bolts = this.bolts.filter((b) => { if (!b.alive || b.y < belowY) { this.scene.remove(b.m); return false; } return true; });
    this.hazards = this.hazards.filter((h) => { if (h.y < belowY - 4) { this.scene.remove(h.m); return false; } return true; });
    this.powers = this.powers.filter((p) => { if (!p.alive || p.y < belowY) { this.scene.remove(p.m); return false; } return true; });
    this.finds = this.finds.filter((f) => { if (!f.alive || f.y < belowY) { if (f.alive && f.def.id === this.sureId) this.keyOut = false;   // missed it: it is waiting again a little higher up
      if (f.alive) this.placedSp.delete(f.def.id);
      this.scene.remove(f.m); return false; } return true; });
    this.combs = this.combs.filter((c) => { if (c.y + c.h < belowY) { this.scene.remove(c.m); return false; } return true; });
    this.keys = this.keys.filter((k) => { if (k.gone > 1.6 || k.y < belowY - 1) { this.scene.remove(k.m); return false; } return true; });
    this.spots = this.spots.filter((sp) => sp.y > belowY - 2); this.bands = this.bands.filter((by) => by > belowY - 2);
  }

  update(dt: number, time: number) {
    const hw = this.halfW();
    for (const p of this.platforms) {
      p.t += dt;
      if (this.weird && !p.look) faceSeat(p.group, p.x, p.y, this.view.x, this.view.y, this.view.d);
      if (p.drift && !p.broken) p.x = p.drift.x0 + Math.sin(time * 0.95 + p.drift.ph) * p.drift.amp;
      if (p.fade !== undefined) {
        // 2.8 s solid, then it flickers for half a second and is gone for 0.7 s, then flickers back
        const c = (time + p.fade) % 4.5;
        // round 9: it never goes while she is right above it and about to come down on it
        const over = this.target.y > p.y && this.target.y - p.y < 1.5 && Math.abs(this.target.x - p.x) < p.w / 2 + 0.6;
        p.gone = c > 3.3 && c < 4.0 && !(over && !p.gone);
        p.group.visible = !p.gone && !((c > 2.8 && c <= 3.3) || c >= 4.0 ? Math.floor(time * 14) % 2 === 0 : false);
      }
      if (p.type === 'moving' && !p.broken) {
        p.x += p.vx * dt;
        if (p.x > hw - p.w / 2) { p.x = hw - p.w / 2; p.vx = -Math.abs(p.vx); }
        if (p.x < -hw + p.w / 2) { p.x = -hw + p.w / 2; p.vx = Math.abs(p.vx); }
        p.group.rotation.z = -p.vx * 0.04;
      }
      p.bounce *= Math.exp(-dt * 6);
      const wob = Math.sin(p.t * 26) * p.bounce;
      p.group.position.set(p.x, p.y - wob * 0.08, 0);
      // jelly squish (the lost things each move in their own way)
      const own = p.look ? updateThing(p, dt, time) : false;
      if (!own && p.body && p.type !== 'moving') p.body.scale.set(1 + wob * 0.12, 1 - wob * 0.35, 1 + wob * 0.12);
      if (p.props) for (const pr of p.props) {
        if (p.type === 'moving') { if (this.weird) pr.rotation.z -= p.vx * dt * 14; else pr.rotation.y += dt * 40; }
        else pr.position.y = 0.45 + ((p.props.indexOf(pr) * 0.28 + time * 0.8) % 0.84);
      }
      if (p.star) {
        if (this.weird) { p.star.rotation.set(0.25, Math.sin(time * 1.2) * 0.5, Math.sin(time * 0.9) * 0.15); const gl = p.star.getObjectByName('glow'); if (gl) gl.scale.setScalar(1 + Math.sin(time * 6) * 0.25); }
        else p.star.rotation.y = time * 3;
        p.star.position.y = 0.95 + Math.sin(time * 4) * 0.1;
      }
      if (p.broken && p.pieces) {
        for (const pc of p.pieces) {
          pc.vy -= 25 * dt;
          pc.m.position.x += pc.vx * dt; pc.m.position.y += pc.vy * dt;
          pc.m.rotation.z += pc.vr * dt;
        }
      }
    }
    for (const b of this.bolts) {
      b.t += dt;
      // silver turns slowly from side to side, so the number is always readable; round 17: so does the penny (spinning, it
      // spent half its time edge-on and brown)
      b.m.rotation.y = b.v === 1 && !SOLO ? b.t * 3.5 : Math.sin(b.t * 2.6) * (b.v === 1 ? 0.95 : 1.1);
      if (SOLO) pennyShimmer(b.m, b.t);
      if (b.vx !== undefined) { b.m.position.x = b.x; b.m.position.y = b.y; }
      else b.m.position.y = b.y + Math.sin(b.t * 3) * 0.06;
    }
    for (const c of this.combs) { c.t += dt; c.shake *= Math.exp(-dt * 5); c.m.rotation.z = Math.sin(c.t * 46) * c.shake * 0.025; }
    for (const k of this.keys) {
      k.t += dt;
      const sw = k.m.getObjectByName('swing')!, it = k.m.getObjectByName('item')!;
      if (k.alive) { sw.rotation.z = Math.sin(k.t * 1.25) * 0.065; it.rotation.z = Math.sin(k.t * 5.3) * 0.12; }
      else { k.gone += dt; k.m.position.y += dt * (3 + k.gone * 34); it.rotation.z = Math.sin(k.t * 30) * 0.3; }
    }
    const tg = this.target;
    const hdt = dt * this.hzSpeed;
    for (const h of this.hazards) {
      const dt = hdt;
      h.t += dt;
      if (!h.alive && h.life && !h.fly) {   // Luke: "when they are stomped they fall downward, not poofed or exploded"
        // Luke 2026-12-07: "when we stomp the enemies they should scale to get a little squished ... we need to add some pizazz".
        // First it is squashed flat as a pancake under his boots and wobbles like jelly, then it drops away, still flattened.
        const sq = (h.sq = (h.sq ?? 0) + dt);
        if (sq < 0.34) {
          const sy = sq < 0.06 ? 1 - 0.72 * (sq / 0.06) : 0.28 + 0.16 * Math.sin((sq - 0.06) * 38) * Math.exp(-(sq - 0.06) * 9);
          h.m.scale.set(1 + (1 - sy) * 0.85, sy, 1); h.m.position.set(h.x, h.y - (1 - sy) * 0.5, 0.15); continue;
        }
        h.m.scale.set(1.5, 0.42, 1);
        h.dv = (h.dv ?? 1.5) + dt * 26; h.y -= h.dv * dt; h.m.rotation.z += dt * 1.6 * (h.vx < 0 ? -1 : 1); h.m.position.set(h.x, h.y, 0.15);
        const gl = h.m.getObjectByName('danger'); if (gl) gl.visible = false; continue; }
      // round 30 (Luke: "if i kick a hassle it just spins endlessly in the game. it should fall in the direction of the kick and
      // down with gravity, then when its out of the scene terminate it"). It used to drift UP as it spun, so it never left by the
      // bottom and was never cleared. Now: knocked the way of the kick with a small hop, then gravity; gone once it is off a side.
      if (!h.alive && h.life && h.fly) {
        h.dv = (h.dv ?? -4.5) + dt * 26; h.y -= h.dv * dt; h.x += h.fly * 0.55 * dt; h.fly *= Math.exp(-dt * 0.6);
        h.m.rotation.z -= dt * 7 * Math.sign(h.fly); h.m.position.set(h.x, h.y, 0.15);
        const gl = h.m.getObjectByName('danger'); if (gl) gl.visible = false;
        if (Math.abs(h.x) > 7) h.y = -1e6;   // off the side: the sweep below takes it away
        continue; }
      if (!h.alive) { h.y -= dt * 8; if (h.fly) { h.x += h.fly * dt; h.y += dt * 11; h.fly *= Math.exp(-dt * 1.5); } h.m.rotation.z += dt * 10; h.m.position.set(h.x, h.y, 0); continue; }
      if ((h.frozen ?? 0) > 0) {
        h.frozen! -= dt;
        const ice = h.m.getObjectByName('ice');
        if (ice) { ice.rotation.y += dt * 0.6; ice.scale.setScalar(h.frozen! < 1 ? 0.9 + Math.sin(h.t * 30) * 0.08 : 1); }
        if (h.frozen! <= 0 && ice) h.m.remove(ice);
        if (h.kind === 'snapper') { h.open = false; if (h.plat) h.x = h.plat.x; h.m.position.set(h.x, h.y, 0); }
        continue;
      }
      const P = h.parts;
      if (updateLife(h, dt)) continue;
      if (updateLost(h, dt)) continue;
      if (updateStuff(h, dt)) continue;
      if (h.kind === 'peeper' && P && P.face) {
        // Couch World's dust bunny: floats from one side to the other, looking where it is going
        h.x += h.vx * dt;
        if (h.x > h.range[1]) { h.x = h.range[1]; h.vx = -Math.abs(h.vx); }
        if (h.x < h.range[0]) { h.x = h.range[0]; h.vx = Math.abs(h.vx); }
        h.m.position.set(h.x, h.y + Math.sin(h.t * 1.7) * 0.18, 0);
        P.face.rotation.y += ((h.vx > 0 ? 0.45 : -0.45) - P.face.rotation.y) * Math.min(1, dt * 5);
        const blink = (h.t % 4.3) < 0.14; for (const n of ['eL', 'eR']) { const e = P.face.getObjectByName(n); if (e) e.scale.y = blink ? 0.15 : 1; }
        P.wL.rotation.x = Math.sin(h.t * 3) * 0.3; P.wR.rotation.x = Math.sin(h.t * 3 + 1.3) * 0.3;
        continue;
      }
      if (h.kind === 'peeper' && P) {
        // drift toward you, slowly, and stare
        const dx = tg.x - h.x, dy = tg.y + 0.7 - h.y;
        if (Math.abs(dy) < 9) h.x += THREE.MathUtils.clamp(dx, -1, 1) * 0.9 * dt;
        h.x = THREE.MathUtils.clamp(h.x, h.range[0], h.range[1]);
        h.m.position.set(h.x, h.y + Math.sin(h.t * 1.7) * 0.18, 0);
        P.pivot.rotation.set(-THREE.MathUtils.clamp(dy * 0.12, -0.7, 0.7), THREE.MathUtils.clamp(dx * 0.25, -0.8, 0.8), 0);
        const blink = (h.t % 4.3) < 0.18;
        P.lid.rotation.x = blink ? 1.5 : -0.35;
        const f = Math.sin(h.t * 14) * 0.6;
        P.wL.rotation.x = Math.sin(h.t * 3) * 0.3; P.wR.rotation.x = Math.sin(h.t * 3 + 1.3) * 0.3;   // ears twitch
        continue;
      }
      if (h.kind === 'moth' && P) {
        if (tg.flame > 0 && Math.hypot(tg.x - h.x, tg.y - h.y) < 6) h.homing = 1.6;
        if ((h.homing ?? 0) > 0) {
          // straight for the flame
          h.homing! -= dt;
          const dx = tg.x - h.x, dy = tg.y + 0.2 - h.y, d = Math.hypot(dx, dy) || 1;
          h.x += (dx / d) * 3.4 * dt; h.y += (dy / d) * 3.4 * dt;
        } else {
          h.x += h.vx * dt + Math.sin(h.t * 3.1) * 0.02;
          if (h.x > h.range[1]) { h.x = h.range[1]; h.vx = -Math.abs(h.vx); }
          if (h.x < h.range[0]) { h.x = h.range[0]; h.vx = Math.abs(h.vx); }
        }
        h.m.position.set(h.x, h.y + Math.sin(h.t * 4.3) * 0.25, 0);
        const f = Math.sin(h.t * ((h.homing ?? 0) > 0 ? 30 : 16)) * 0.9;
        P.wL.rotation.y = f; P.wR.rotation.y = -f;
        h.m.rotation.z = Math.sin(h.t * 2.3) * 0.3;
        continue;
      }
      if (h.kind === 'lantern' && P) {
        // slow, drifting swim, turning round at the edges
        h.x += h.vx * dt;
        if (h.x > h.range[1]) { h.x = h.range[1]; h.vx = -Math.abs(h.vx); }
        if (h.x < h.range[0]) { h.x = h.range[0]; h.vx = Math.abs(h.vx); }
        const face = Math.sign(h.vx) || 1;
        P.fish.scale.x += (face - P.fish.scale.x) * Math.min(1, dt * 4);
        h.m.position.set(h.x, h.y + Math.sin(h.t * 1.4) * 0.2, 0);
        P.tail.rotation.y = Math.sin(h.t * 6) * 0.5;
        P.lure.position.y = 0.34 + Math.sin(h.t * 3) * 0.04;
        P.lure.scale.setScalar(h.lure ? 1 + Math.sin(h.t * 5) * 0.12 : 0.5);
        continue;
      }
      if (h.kind === 'snapper' && P) {
        // flytrap: gapes open 1.6 s (dangerous), snaps shut, stays shut 1.4 s (stompable).
        // It shivers just before it opens again.
        const c = h.t % SNAP_CYCLE;
        h.open = c < SNAP_OPEN;
        const want = h.open ? 0.95 + Math.sin(h.t * 4) * 0.08 : 0;   // the lid lifts on its back hinge
        P.top.rotation.x += (-want - P.top.rotation.x) * Math.min(1, dt * (h.open ? 5 : 30));
        P.head.rotation.y = Math.sin(h.t * 1.3) * 0.18;
        P.head.position.x = c > SNAP_CYCLE - 0.45 ? Math.sin(h.t * 70) * 0.025 : 0;
        if (h.plat) { h.x = h.plat.x; if (h.plat.broken || !h.plat.alive) h.alive = false; }
        h.m.position.set(h.x, h.y, 0);
        P.stem.rotation.z = Math.sin(h.t * 2.4) * 0.35;
        continue;
      }
      h.x += h.vx * dt;
      if (h.x > h.range[1]) { h.x = h.range[1]; h.vx = -Math.abs(h.vx); }
      if (h.x < h.range[0]) { h.x = h.range[0]; h.vx = Math.abs(h.vx); }
      h.m.position.set(h.x, h.y + Math.sin(h.t * 5) * 0.12, 0);
      h.m.rotation.z = Math.sin(h.t * 8) * 0.2;
    }
    for (const f of this.finds) {
      f.t += dt;
      f.m.position.y = f.y + Math.sin(f.t * 2.2) * 0.08;
      const it = f.m.getObjectByName('item'); if (it) it.rotation.y = Math.sin(f.t * 1.3) * 0.8;
    }
    for (const pw of this.powers) {
      pw.t += dt;
      pw.m.position.y = pw.y + Math.sin(pw.t * 3) * 0.12;
      // flat things (the fridge magnet, a lost thing going home) face the camera and rock; the rest spin
      if (pw.kind === 'home' || pw.m.getObjectByName('wob')) pw.m.rotation.y = Math.sin(pw.t * 2.2) * 0.55; else pw.m.rotation.y = pw.t * 2;
      pw.m.children[pw.m.children.length - 1].scale.setScalar(1 + Math.sin(pw.t * 6) * 0.1);
    }
  }

  breakPlatform(p: Platform) {
    p.broken = true;
    if (p.pieces) for (const pc of p.pieces) { pc.vx = (Math.random() - 0.5) * 3; pc.vy = 2 + Math.random() * 2; pc.vr = (Math.random() - 0.5) * 8; }
  }
}
