// Round 4 (Luke 2026-12-01): seven new things to land on, all things that really end up down the back of a couch.
// Each one is a seat with its own trick. Built in code like the others in stuff.ts; stuff.ts hands the new looks here.
//   footrest  the recliner's footrest: it snaps up under you and kicks you skyward
//   band      a rubber band between two pushpins: a trampoline, more twang the nearer the middle
//   wrap      bubble wrap: every landing pops a row, and after three it is flat and gone
//   quarter   a big quarter spinning on its edge: it wobbles, and throws you off the way it is leaning
//   battery   a battery rolling across: it rolls you off the way it is going
//   slipper   Dad's slipper, still warm: it sinks a little more every time you land on it
// (the cushion zipper is a ride, like the comb: makeZipper below)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Platform } from './world';
import { fabric } from './couch';
import { coinMesh } from './coins';

export type NewLook = 'footrest' | 'band' | 'wrap' | 'quarter' | 'battery' | 'slipper';
export const NEW_LOOKS: NewLook[] = ['footrest', 'band', 'wrap', 'quarter', 'battery', 'slipper'];

const TOP = 0.17;   // the seat top (PLAT_H / 2)
const std = (c: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...extra });
const rbx = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const TILT = 0.5;
const BALL = new THREE.SphereGeometry(1, 16, 12);

const ironM = std(0x3a3640, { metalness: 0.7, roughness: 0.45, emissive: 0x15131a, emissiveIntensity: 0.5 });
const woodM = std(0x8a5530, { roughness: 0.5, emissive: 0x2a1408, emissiveIntensity: 0.5 });
const brassM = std(0xf0c060, { metalness: 0.8, roughness: 0.3, emissive: 0x5a3a00, emissiveIntensity: 0.4 });
const steelM = std(0xdde3ec, { metalness: 0.85, roughness: 0.26, emissive: 0x3a4250, emissiveIntensity: 0.55 });

// ------------------------------------------------------------------ the recliner's footrest
const rust = 0xb4532a;
function footrest(p: Platform, w: number) {
  const pad = new THREE.Group();
  const cushion = new THREE.Mesh(rbx(w, 0.3, 0.86, 0.12), fabric(rust));
  // two rows of buttons, like the couch it came off
  const btn = std(0x6a2c14, { roughness: 0.8 });
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(BALL, btn); b.scale.set(0.045, 0.025, 0.045); b.position.set((i - 1) * w * 0.3, 0.15, 0.05); cushion.add(b); }
  const piping = new THREE.Mesh(rbx(w + 0.04, 0.05, 0.9, 0.025), fabric(0x7a3418));
  piping.position.y = -0.1;
  pad.add(cushion, piping);
  pad.position.y = TOP - 0.15;
  // the folding iron underneath: two crossed bars that open out like scissors when it snaps up
  const scissor = new THREE.Group(); scissor.position.y = TOP - 0.62;
  const barG = new THREE.BoxGeometry(0.06, 0.8, 0.06);
  const a = new THREE.Mesh(barG, ironM), b = new THREE.Mesh(barG, ironM);
  a.position.z = 0.05; b.position.z = -0.05;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10), brassM); hub.rotation.x = Math.PI / 2;
  scissor.add(a, b, hub);
  // the pull lever on the side, with a wooden knob
  const lever = new THREE.Group(); lever.position.set(w / 2 + 0.05, TOP - 0.2, 0.3);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), ironM); rod.position.y = 0.2;
  const knob = new THREE.Mesh(BALL, woodM); knob.scale.setScalar(0.09); knob.position.y = 0.46;
  lever.add(rod, knob); lever.rotation.z = -0.5;
  a.rotation.z = 0.75; b.rotation.z = -0.75;
  p.group.add(scissor, pad, lever);
  p.body = pad; p.parts = { pad, scissor, a, b, lever };
}

// ------------------------------------------------------------------ a rubber band between two pushpins
const bandM = std(0xc9874a, { roughness: 0.75, emissive: 0x4a2408, emissiveIntensity: 0.5 });
function pin(): THREE.Group {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.1, 18), std(0xd23a3a, { roughness: 0.35, emissive: 0x4a0808, emissiveIntensity: 0.5 }));
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.16, 14), std(0xd23a3a, { roughness: 0.35, emissive: 0x4a0808, emissiveIntensity: 0.5 }));
  neck.position.y = -0.12;
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.004, 0.42, 6), steelM); needle.position.y = -0.38;
  g.add(head, neck, needle);
  return g;
}
function band(p: Platform, w: number) {
  const hw = w / 2;
  // the band: two strands (front and back of the loop) wrapped round the pins
  const strands: THREE.Mesh[] = [];
  for (const z of [-0.12, 0.12]) {
    const g = new THREE.BoxGeometry(w, 0.075, 0.09, 24, 1, 1);
    const s = new THREE.Mesh(g, bandM); s.position.set(0, TOP - 0.06, z);
    s.userData.base = Float32Array.from(g.attributes.position.array as Float32Array);
    strands.push(s); p.group.add(s);
  }
  for (const sd of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 16, Math.PI), bandM);
    loop.rotation.set(Math.PI / 2, 0, sd > 0 ? -Math.PI / 2 : Math.PI / 2); loop.position.set(sd * hw, TOP - 0.06, 0);
    const pn = pin(); pn.position.set(sd * hw, TOP + 0.1, 0);
    p.group.add(loop, pn);
  }
  p.parts = { s0: strands[0], s1: strands[1] };
}
/** bend the band down in the middle by `sag` */
function sagBand(p: Platform, sag: number) {
  const hw = p.w / 2;
  for (const k of ['s0', 's1']) {
    const m = p.parts![k] as THREE.Mesh, base = m.userData.base as Float32Array, pos = m.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { const x = base[i * 3]; pos.setY(i, base[i * 3 + 1] - sag * (1 - (x / hw) * (x / hw))); }
    pos.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ bubble wrap
const sheetM = new THREE.MeshStandardMaterial({ color: 0xd8ecf4, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55, emissive: 0x2a4a5a, emissiveIntensity: 0.5, depthWrite: false });
const bubM = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.6, emissive: 0x4a6a7a, emissiveIntensity: 0.6 });
const flatM = new THREE.MeshStandardMaterial({ color: 0xb8c8d0, roughness: 0.6, transparent: true, opacity: 0.5, emissive: 0x2a3a40, emissiveIntensity: 0.4, depthWrite: false });
function wrap(p: Platform, w: number) {
  const body = new THREE.Group();
  const sheet = new THREE.Mesh(rbx(w, 0.05, 0.9, 0.02), sheetM); sheet.position.y = TOP - 0.16; sheet.renderOrder = 3;
  body.add(sheet);
  const rows: THREE.Mesh[][] = [[], [], []];
  const n = Math.max(3, Math.round(w / 0.26));
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(BALL, bubM); b.scale.set(0.11, 0.09, 0.11);
    b.position.set(-w / 2 + (i + 0.5 + (r % 2) * 0.35) * (w / n) * 0.97, TOP - 0.08, -0.28 + r * 0.28);
    b.renderOrder = 4; body.add(b); rows[r].push(b);
  }
  body.rotation.x = TILT * 0.8;
  p.group.add(body); p.body = body;
  p.parts = { body };
  (p as any).rows = rows; (p as any).pops = 0;
}
/** a landing on the bubble wrap: one row goes, returns how many have gone */
export function popWrap(p: Platform) {
  const rows = (p as any).rows as THREE.Mesh[][]; const n = (p as any).pops = ((p as any).pops ?? 0) + 1;
  const row = rows[[2, 0, 1][n - 1] ?? 1];
  if (row) for (const b of row) { b.material = flatM; b.scale.set(0.12, 0.015, 0.12); }
  if (n >= 3) { p.broken = true; p.act = 0; }
  return n;
}

// ------------------------------------------------------------------ a quarter spinning on its edge
function quarter(p: Platform, w: number) {
  const tilt = new THREE.Group(); tilt.position.y = TOP - 0.05;
  const spin = new THREE.Group();
  const c = coinMesh(25); c.scale.setScalar((w / 2) / 0.36);
  c.rotation.x = -Math.PI / 2 + 0.35;   // lying face up, turned a touch toward you so you can see it is a quarter
  spin.add(c); tilt.add(spin);
  p.group.add(tilt); p.body = tilt; p.parts = { tilt, spin };
  (p as any).wob = 1; (p as any).ph = Math.random() * 6;
}
/** which way the quarter is leaning right now (-1..1) */
export function quarterLean(p: Platform) { return Math.sin((p as any).ph ?? 0) * Math.min(1, (p as any).wob ?? 0); }

// ------------------------------------------------------------------ a battery rolling across
const cellM = std(0x2e6cc8, { roughness: 0.4, metalness: 0.2, emissive: 0x0a1e40, emissiveIntensity: 0.6 });
const bandW = std(0xf2ece0, { roughness: 0.5, emissive: 0x403a30, emissiveIntensity: 0.4 });
function battery(p: Platform, w: number) {
  const roll = new THREE.Group(); roll.position.y = TOP - 0.2;
  const r = 0.21, L = w - 0.1;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L - 0.12, 24), cellM); body.rotation.z = Math.PI / 2;
  // a white stripe that runs round it, so you can see it rolling, and a + on it
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.004, r + 0.004, L * 0.28, 24, 1, true, 0, Math.PI * 0.55), bandW); stripe.rotation.z = Math.PI / 2;
  const capM = steelM;
  const capA = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 24), capM); capA.rotation.z = Math.PI / 2; capA.position.x = -L / 2 + 0.03;
  const capB = capA.clone(); capB.position.x = L / 2 - 0.03;
  const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 14), capM); nub.rotation.z = Math.PI / 2; nub.position.x = L / 2 + 0.04;
  const plus = new THREE.Group();
  for (const [a, b] of [[0.14, 0.035], [0.035, 0.14]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, 0.01), bandW); plus.add(m); }
  plus.position.set(L / 2 - 0.3, 0, r + 0.005);
  roll.add(body, stripe, capA, capB, nub, plus);
  p.group.add(roll); p.body = roll; p.parts = { roll };
}

// ------------------------------------------------------------------ Dad's slipper, still warm
const fleeceM = new THREE.MeshPhysicalMaterial({ color: 0x8a6448, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xd8b898), sheenRoughness: 0.6, emissive: 0x2a1a10, emissiveIntensity: 0.5 });
const cuffM = new THREE.MeshPhysicalMaterial({ color: 0xeee2cc, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xffffff), emissive: 0x3a342a, emissiveIntensity: 0.5 });
const soleM = std(0x3a2a20, { roughness: 0.9 });
const steamM = new THREE.MeshBasicMaterial({ color: 0xfff4e0, transparent: true, opacity: 0.18, depthWrite: false });
function slipper(p: Platform, w: number) {
  const s = new THREE.Group(); s.position.y = TOP - 0.2;
  const sole = new THREE.Mesh(rbx(w, 0.08, 0.62, 0.04), soleM); sole.position.y = -0.04;
  // the upper: a fat fleece shape, toe at one end, open at the heel end
  const toe = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), fleeceM);
  toe.scale.set(w * 0.52, 0.44, 0.34); toe.position.x = w * 0.1;
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x1a0e08 }));
  hole.rotation.x = -Math.PI / 2; hole.scale.set(w * 0.2, 0.19, 1); hole.position.set(-w * 0.2, 0.25, 0);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(1, 0.22, 10, 28), cuffM);
  cuff.rotation.x = Math.PI / 2; cuff.scale.set(w * 0.22, 0.21, 0.4); cuff.position.set(-w * 0.2, 0.24, 0);
  // the heel half: lower, so the opening shows
  const heel = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), fleeceM);
  heel.scale.set(w * 0.3, 0.24, 0.31); heel.position.x = -w * 0.2;
  s.add(sole, heel, toe, cuff, hole);
  s.rotation.x = TILT * 0.75;   // tipped toward you so you can see into it
  const steam: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(BALL, steamM); m.position.set(-w * 0.2 + (i - 1) * 0.1, 0.4, 0); s.add(m); steam.push(m); }
  p.group.add(s); p.body = s; p.parts = { s };
  (p as any).steam = steam; (p as any).sink = 0; (p as any).y0 = undefined;
}
/** a landing on the slipper: it gives a little more each time */
export function pressSlipper(p: Platform) { (p as any).sink = Math.min(0.55, ((p as any).sink ?? 0) + 0.28); }

export const BUILD_NEW: Record<NewLook, (p: Platform, w: number) => void> = { footrest, band, wrap, quarter, battery, slipper };

/** per-frame life for the new things (see stuff.ts updateThing) */
export function updateNew(p: Platform, dt: number, time: number) {
  const P = p.parts!, wob = Math.sin(p.t * 26) * p.bounce;
  switch (p.look as NewLook) {
    case 'footrest': {
      // snapped up: the pad jumps and tips, the scissor bars open, then it all folds back down
      let k = 0;
      if (p.act !== undefined) { p.act += dt; const u = p.act; k = u < 0.08 ? u / 0.08 : Math.max(0, 1 - (u - 0.35) / 0.5); if (u > 1) p.act = undefined; }
      const e = k * k * (3 - 2 * k);
      P.pad.position.y = TOP - 0.15 + e * 0.5 - wob * 0.04; P.pad.rotation.z = e * 0.18;
      P.a.rotation.z = 0.75 - e * 0.5; P.b.rotation.z = -0.75 + e * 0.5; P.scissor.position.y = TOP - 0.62 + e * 0.22;
      P.lever.rotation.z = -0.5 + e * 0.9;
      return;
    }
    case 'band': {
      const sag = Math.max(0, p.bounce) * 0.28 * Math.cos(p.t * 20) + 0.02 * Math.sin(time * 2 + p.x);
      sagBand(p, sag);
      return;
    }
    case 'wrap':
      if (p.broken && p.act !== undefined) {
        // flat and finished: it flutters off down the couch
        p.act += dt; p.y -= dt * (1.5 + p.act * 6); P.body.rotation.z += dt * 1.2 * (p.x > 0 ? 1 : -1); P.body.rotation.x += dt * 0.8;
        P.body.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && m.transparent) m.opacity = Math.max(0, m.opacity - dt * 0.4); });
      } else P.body.position.y = -wob * 0.05;   // (tilted toward you, see wrap())
      return;
    case 'quarter': {
      // it never quite stops: a slow wobble round and round, bigger just after you have landed on it
      const q = p as any;
      q.wob = Math.max(0.35, (q.wob ?? 1) - dt * 0.12);
      q.ph = (q.ph ?? 0) + dt * (2.2 + 3 * q.wob);
      P.tilt.rotation.z = Math.sin(q.ph) * 0.32 * q.wob; P.tilt.rotation.x = Math.cos(q.ph) * 0.12 * q.wob;
      P.spin.rotation.y += dt * (1.2 + 5 * q.wob);
      P.tilt.position.y = TOP - 0.05 - wob * 0.04;
      return;
    }
    case 'battery':
      P.roll.rotation.x -= p.vx * dt / 0.21 * 0.6;   // rolls as it goes
      P.roll.position.y = TOP - 0.2 - wob * 0.04;
      return;
    case 'slipper': {
      const q = p as any;
      if (q.y0 === undefined) q.y0 = p.y;
      q.sink = Math.max(0, q.sink - dt * 0.12);   // it comes back up, slowly
      p.y = q.y0 - q.sink;
      P.s.scale.set(1 + wob * 0.1, 1 - wob * 0.25 - q.sink * 0.15, 1 + wob * 0.1);
      (q.steam as THREE.Mesh[]).forEach((m, i) => { const u = ((time * 0.35 + i / 3) % 1); m.position.y = 0.35 + u * 0.9; m.scale.setScalar(0.05 + u * 0.14); (m.material as THREE.MeshBasicMaterial).opacity = 0.2 * (1 - u); });
      return;
    }
  }
}

// ------------------------------------------------------------------ the cushion zipper: grab the pull and ride it up
const tapeM = std(0x3a2a30, { roughness: 0.9, emissive: 0x120a0e, emissiveIntensity: 0.5 });
const toothM = std(0xb8b0a0, { metalness: 0.7, roughness: 0.35, emissive: 0x2a2620, emissiveIntensity: 0.5 });
export function zipperMesh(h: number) {
  const m = new THREE.Group();
  for (const sd of [-1, 1]) {
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.16, h + 0.3, 0.04), tapeM); tape.position.set(sd * 0.11, h / 2, -0.02); m.add(tape);
  }
  // the teeth, interlocked down the middle
  const tg = new THREE.BoxGeometry(0.1, 0.05, 0.06);
  const n = Math.floor(h / 0.09);
  const teeth = new THREE.InstancedMesh(tg, toothM, n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { o.position.set(i % 2 ? 0.025 : -0.025, 0.05 + i * 0.09, 0.01); o.updateMatrix(); teeth.setMatrixAt(i, o.matrix); }
  m.add(teeth);
  // the slider and its pull tab
  const slider = new THREE.Group();
  const sb = new THREE.Mesh(rbx(0.3, 0.32, 0.12, 0.05), steelM);
  const tab = new THREE.Mesh(rbx(0.16, 0.42, 0.04, 0.06), steelM); tab.position.set(0, -0.3, 0.08); tab.rotation.x = 0.25;
  const holeT = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), new THREE.MeshBasicMaterial({ color: 0x14101a })); holeT.position.set(0, -0.42, 0.105);
  slider.add(sb, tab, holeT); slider.position.set(0, 0.1, 0.07); slider.name = 'slider';
  m.add(slider);
  m.userData.slider = slider; m.userData.teeth = teeth; m.userData.n = n;
  return m;
}
/** the slider has been pulled up to `y` (local): the teeth below it are apart now */
export function zipTo(m: THREE.Group, y: number) {
  const slider = m.userData.slider as THREE.Group, teeth = m.userData.teeth as THREE.InstancedMesh, n = m.userData.n as number;
  slider.position.y = Math.max(0.1, y);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const ty = 0.05 + i * 0.09, open = ty < y - 0.2 ? Math.min(1, (y - 0.2 - ty) / 0.8) : 0;
    o.position.set((i % 2 ? 0.025 : -0.025) + (i % 2 ? 1 : -1) * open * 0.09, ty, 0.01); o.updateMatrix(); teeth.setMatrixAt(i, o.matrix);
  }
  teeth.instanceMatrix.needsUpdate = true;
}
