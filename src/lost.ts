// Creatures made from the things that get lost down a couch: a little man built of toy
// bricks, a crumb with legs, a crayon that has learned to walk.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Hazard, Platform } from './world';
import { SOLO } from './solo';

const mat = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2, ...extra });
const flat = (c: number) => new THREE.MeshBasicMaterial({ color: c });
const WHITE = flat(0xffffff), BLACK = flat(0x14101a);
/** two cartoon eyes with angry little brows, facing the camera */
function face(g: THREE.Object3D, y: number, z: number, gap: number, r: number, brows = true) {
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), WHITE); w.position.set(s * gap, y, z); w.scale.z = 0.5; g.add(w);
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 10, 8), BLACK); p.position.set(s * gap * 0.92, y - r * 0.1, z + r * 0.42); p.scale.z = 0.5; g.add(p);
    if (brows) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 2.1, r * 0.42, 0.02), BLACK); b.position.set(s * gap, y + r * 1.05, z + r * 0.3); b.rotation.z = -s * 0.42; g.add(b); }
  }
}
function limb(len: number, r: number, m: THREE.Material, name: string) {
  const pivot = new THREE.Group(); pivot.name = name;
  const l = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), m); l.position.y = -len / 2 - r * 0.5; pivot.add(l);
  return pivot;
}

// ---------- Brick Man: stacked toy bricks, marches up and down the seat he lives on ----------
const BRICK = [0xe23b35, 0x2f7fe0, 0xf5c531, 0x35b06a];
// playthrough round 4 (Luke: "Brick Man does not read as a toy brick"): every brick has its studs on top and the hard
// shine of new plastic, so he reads as a stack of toy bricks from across the couch
const STUD = new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16);
function brick(w: number, h: number, d: number, c: number, studs: number) {
  const g = new THREE.Group(); const m = mat(c, { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 });
  g.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.02), m));
  for (let i = 0; i < studs; i++) for (const sz of [-1, 1]) {
    const s = new THREE.Mesh(STUD, m); s.position.set((i - (studs - 1) / 2) * (w / studs), h / 2 + 0.022, sz * d * 0.25); g.add(s);
  }
  return g;
}
// round 17 (Luke: "total redo of the lego guy. maybe just a block of lego with legs and arms walking around like a
// zombie"): one big toy brick, studs on top, a glazed face on the front, stiff little legs and both arms held straight
// out in front. He shuffles, stops, sways, and shuffles on.
// ---------- round 19 (Luke: "give some of them a weapon"): things off the party tray ----------
/** a plastic cocktail sword, point along +x, held at the origin */
function cocktailSword(c: number) {
  const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.15, clearcoat: 1, emissive: c, emissiveIntensity: 0.35 });
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.5, 4), m); blade.rotation.z = -Math.PI / 2; blade.scale.z = 0.35; blade.position.x = 0.33; g.add(blade);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 14, Math.PI), m); guard.rotation.set(0, 0, -Math.PI / 2); guard.position.x = 0.07; g.add(guard);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), m); grip.rotation.z = Math.PI / 2; g.add(grip);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), m); pommel.position.x = -0.09; g.add(pommel);
  return g;
}
/** a party toothpick with a frill on the blunt end, point along +x, held at the origin */
function toothpick() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xf0d9a8, roughness: 0.8, emissive: 0x6a5020, emissiveIntensity: 0.4 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), wood); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.06; g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.1, 6), wood); tip.rotation.z = -Math.PI / 2; tip.position.x = 0.42; g.add(tip);
  const frillM = new THREE.MeshStandardMaterial({ color: 0xe23b35, roughness: 0.6, emissive: 0xe23b35, emissiveIntensity: 0.3 });
  for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 4), frillM); const a = i / 6 * Math.PI * 2; f.position.set(-0.25, Math.cos(a) * 0.035, Math.sin(a) * 0.035); f.rotation.set(a, 0, Math.PI / 2 + 0.5); g.add(f); }
  return g;
}
const SWORDS = [0xf5c531, 0x35b06a, 0x2f7fe0, 0xe23b35];
// Luke 2026-12-04: "The Lego guy, let's redo him. He doesn't have to be a zombie, he can even be a monster made out of
// several legos ... an opportunity to make something cool". THE BRICK MONSTER: built from a dozen toy bricks in two loud
// colours. Stompy dark feet, a wide body, a great hinged jaw full of white tooth bricks that never stops chomping, two
// round eye bricks up on top (one bigger than the other), yellow horns, and two brick arms that end in claws.
const MONSTER: [number, number][] = [[0x3fc24a, 0x9a4be0], [0xe8352e, 0xf5c531], [0x2f7fe0, 0xf7862a], [0x9a4be0, 0x35d0c0]];
function makeBrickMonster(p: Platform, armed: boolean): Hazard {
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const ci = Math.floor(Math.random() * MONSTER.length), [c, c2] = MONSTER[ci];
  const glossy = (col: number) => mat(col, { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, emissive: col, emissiveIntensity: 0.22 });
  const dark = glossy(0x2a2d36), tooth = glossy(0xfdfbf2), yellow = glossy(0xf5c531);
  const lit = (g: THREE.Group, col: number) => { g.traverse((o) => { const mm = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined; if (mm && 'emissive' in mm) { mm.emissive.set(col); mm.emissiveIntensity = 0.22; } }); return g; };
  // the body: one wide brick, and a plate of the other colour for a belt
  const torso = lit(brick(0.7, 0.22, 0.4, c, 4), c); torso.position.y = -0.12; body.add(torso);
  const belt = lit(brick(0.74, 0.06, 0.44, c2, 0), c2); belt.position.y = -0.24; body.add(belt);
  // the bottom jaw: a wider brick with a row of teeth standing on it
  const jawLo = lit(brick(0.86, 0.13, 0.48, c2, 0), c2); jawLo.position.y = 0.06; body.add(jawLo);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.08), tooth); t.position.set(-0.3 + i * 0.2, 0.17, 0.2); body.add(t); }
  const gullet = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.3, 0.3), flat(0x4a0c14)); gullet.position.set(0, 0.24, -0.02); body.add(gullet);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), flat(0xf0607a)); tongue.scale.set(1.3, 0.45, 1); tongue.position.set(0.02, 0.15, 0.1); body.add(tongue);
  // the top of the head: hinged at the back, so the whole lid chomps
  const top = new THREE.Group(); top.position.set(0, 0.3, -0.24); body.add(top);
  const lid = lit(brick(0.86, 0.24, 0.48, c, 4), c); lid.position.set(0, 0.12, 0.24); top.add(lid);
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.08), tooth); t.position.set(-0.36 + i * 0.18, -0.04, 0.44); top.add(t); }
  for (const [sx, r] of [[-0.2, 0.125], [0.2, 0.095]] as [number, number][]) {
    const e = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.15, 18), tooth); e.position.set(sx, 0.31, 0.3); top.add(e);
    const st = new THREE.Mesh(STUD, tooth); st.position.set(sx, 0.4, 0.3); top.add(st);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 10, 8), BLACK); pu.position.set(sx + (sx < 0 ? 0.02 : -0.02), 0.3, 0.3 + r * 0.9); pu.scale.z = 0.5; top.add(pu);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(r * 2.4, 0.05, 0.06), dark); brow.position.set(sx, 0.31 + r * 0.75, 0.3 + r * 0.95); brow.rotation.z = sx < 0 ? -0.4 : 0.4; top.add(brow);
  }
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 10), yellow); h.position.set(s * 0.36, 0.34, 0.1); h.rotation.z = -s * 0.35; top.add(h); }
  // stompy legs: a brick of the second colour and a wide dark foot
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.2, -0.25, 0);
    const l = lit(brick(0.2, 0.12, 0.24, c2, 0), c2); l.position.y = -0.07; piv.add(l);
    const f = new THREE.Mesh(new RoundedBoxGeometry(0.27, 0.09, 0.36, 2, 0.02), dark); f.position.set(0, -0.165, 0.04); piv.add(f);
    body.add(piv); legs.push(piv);
  }
  // arms: two bricks each, and three yellow claws
  const arms: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.47, -0.02, 0);
    const a = lit(brick(0.15, 0.2, 0.17, c2, 0), c2); a.position.y = -0.1; piv.add(a);
    const b2 = lit(brick(0.17, 0.14, 0.19, c, 0), c); b2.position.y = -0.27; piv.add(b2);
    for (let i = -1; i <= 1; i++) { const cl = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), yellow); cl.position.set(i * 0.055, -0.39, 0); cl.rotation.x = Math.PI; piv.add(cl); }
    body.add(piv); arms.push(piv);
  }
  const x = p.x, y = p.y + 0.17 + 0.46;
  m.position.set(x, y, 0.15);
  const parts: Record<string, THREE.Object3D> = { body, legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], head: lid, jaw: top };
  if (armed) { const sw = cocktailSword(SWORDS[ci]); sw.scale.setScalar(1.5); m.add(sw); parts.weapon = sw; }
  return { kind: 'brick', x, y, vx: (Math.random() < 0.5 ? -1 : 1) * 0.5, m, alive: true, t: Math.random() * 5, range: [-1, 1], plat: p, parts, armed, lift: 0.12 };
}
export function makeBrickMan(p: Platform, armed = false): Hazard {
  if (SOLO) return makeBrickMonster(p, armed);
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const ci = Math.floor(Math.random() * BRICK.length), c = BRICK[ci];
  const blk = brick(0.62, 0.46, 0.38, c, 4); blk.position.y = 0.02; body.add(blk);
  // the face: one eye bigger than the other, heavy lids, a slack open mouth
  const F = 0.2;
  for (const [sx, r] of [[-0.12, 0.062], [0.11, 0.048]] as [number, number][]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), WHITE); w.position.set(sx, 0.08, F); w.scale.z = 0.45; body.add(w);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 10, 8), BLACK); pu.position.set(sx + (sx < 0 ? -r * 0.25 : r * 0.3), 0.08 - r * 0.2, F + r * 0.3); pu.scale.z = 0.5; body.add(pu);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(r * 2.3, r * 0.9, 0.03), mat(c, { roughness: 0.16, clearcoat: 1 })); lid.position.set(sx, 0.08 + r * 0.55, F + 0.012); lid.rotation.z = sx < 0 ? 0.12 : -0.2; body.add(lid);
  }
  const mouth = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.09, 0.03, 2, 0.02), BLACK); mouth.position.set(0.01, -0.09, F); mouth.rotation.z = -0.1; body.add(mouth);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.02), WHITE); tooth.position.set(-0.03, -0.06, F + 0.012); body.add(tooth);
  // stiff little legs with flat feet, in a darker plastic
  const legM = mat(0x2a2d36, { roughness: 0.2, clearcoat: 1 });
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.15, -0.21, 0);
    const l = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.2, 0.2, 2, 0.03), legM); l.position.y = -0.1; piv.add(l);
    const f = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.06, 0.26, 2, 0.025), legM); f.position.set(0, -0.2, 0.03); piv.add(f);
    body.add(piv); legs.push(piv);
  }
  // arms held straight out (they turn to point the way he walks), little C-shaped toy hands
  const arms: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.36, -0.03, 0);
    const a = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.3, 0.12, 2, 0.03), mat(c, { roughness: 0.16, clearcoat: 1 })); a.position.y = -0.15; piv.add(a);
    const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.022, 6, 12, Math.PI * 1.4), mat(c === 0xf5c531 ? 0xf7f1e3 : 0xf5c531, { roughness: 0.2, clearcoat: 1 })); hnd.position.y = -0.33; hnd.rotation.set(Math.PI / 2, 0, Math.PI * 0.8); piv.add(hnd);
    body.add(piv); arms.push(piv);
  }
  const x = p.x, y = p.y + 0.17 + 0.46;
  m.position.set(x, y, 0.15);
  const parts: Record<string, THREE.Object3D> = { body, legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], head: blk };
  if (armed) { const sw = cocktailSword(SWORDS[(ci + 1) % SWORDS.length]); sw.scale.setScalar(1.25); m.add(sw); parts.weapon = sw; }
  return { kind: 'brick', x, y, vx: (Math.random() < 0.5 ? -1 : 1) * 0.42, m, alive: true, t: Math.random() * 5, range: [-1, 1], plat: p, parts, armed };
}

// ---------- Crumb: a lump of old toast with skinny legs, running through the air ----------
const CRUMB_GEO = (() => {
  const g = new THREE.IcosahedronGeometry(0.34, 2);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 13.1 + v.y * 7.3) * Math.sin(v.y * 11.7 + v.z * 5.9) * 0.16 + Math.sin(v.z * 23 + v.x * 17) * 0.05;
    v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y * 0.86, v.z * 0.8);
  }
  g.computeVertexNormals();
  return g;
})();
export function makeCrumb(x: number, y: number, range: [number, number], armed = false): Hazard {
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const toast = new THREE.MeshPhysicalMaterial({ color: 0xe0a04c, roughness: 0.95, flatShading: true });
  body.add(new THREE.Mesh(CRUMB_GEO, toast));
  const crust = new THREE.MeshPhysicalMaterial({ color: 0x9a5a22, roughness: 1 });
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 3) * 0.015, 6, 5), crust); const a = i * 2.4; s.position.set(Math.cos(a) * 0.27, Math.sin(a * 1.3) * 0.22, 0.2 + Math.sin(a) * 0.08); s.scale.z = 0.5; body.add(s); }
  face(body, 0.07, 0.27, 0.11, 0.075);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 12, Math.PI), BLACK); mouth.position.set(0, -0.1, 0.29); body.add(mouth);
  const stick = new THREE.MeshPhysicalMaterial({ color: 0x5a3414, roughness: 0.8 });
  const parts: Record<string, THREE.Object3D> = { body };
  for (const s of [-1, 1]) {
    const leg = limb(0.2, 0.03, stick, s < 0 ? 'legL' : 'legR'); leg.position.set(s * 0.13, -0.24, 0); m.add(leg); parts[leg.name] = leg;
    const arm = limb(0.16, 0.026, stick, s < 0 ? 'armL' : 'armR'); arm.position.set(s * 0.3, 0.02, 0); arm.rotation.z = s * 1.9; m.add(arm); parts[arm.name] = arm;
  }
  // a few loose crumbs trailing behind
  const bits: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 - i * 0.01, 0), toast); m.add(b); bits.push(b); parts['bit' + i] = b; }
  m.position.set(x, y, 0);
  if (armed) { const tp = toothpick(); tp.scale.setScalar(1.2); m.add(tp); parts.weapon = tp; }
  return { kind: 'crumb', x, y, vx: 1.5 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, parts, armed };
}

// ---------- Crayon Guy: a stubby crayon with a pointy hat for a head, zigzags as he goes ----------
const WAX = [0xf0483e, 0x3b8cf0, 0x39b86a, 0xf7a928, 0x9a5be0, 0xf06aa8];
export function makeCrayon(x: number, y: number, range: [number, number]): Hazard {
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const c = WAX[Math.floor(Math.random() * WAX.length)];
  const wax = mat(c, { roughness: 0.5, clearcoat: 0.25 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 18), wax); body.add(barrel);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 18), wax); tip.position.y = 0.48; body.add(tip);
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.04, 18), wax); shoulder.position.y = 0.33; body.add(shoulder);
  const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.4, 18), mat(0xfbf3df, { roughness: 0.9, clearcoat: 0 })); paper.position.y = -0.02; body.add(paper);
  for (const yy of [0.15, -0.19]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.035, 18), wax); band.position.y = yy; body.add(band); }
  face(body, 0.02, 0.165, 0.07, 0.055);
  const grin = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12, Math.PI), BLACK); grin.rotation.z = Math.PI; grin.position.set(0, -0.09, 0.178); body.add(grin);
  const parts: Record<string, THREE.Object3D> = { body };
  const ink = new THREE.MeshPhysicalMaterial({ color: 0x241a2c, roughness: 0.7 });
  for (const s of [-1, 1]) {
    const leg = limb(0.16, 0.03, ink, s < 0 ? 'legL' : 'legR'); leg.position.set(s * 0.08, -0.3, 0); m.add(leg); parts[leg.name] = leg;
    const arm = limb(0.18, 0.026, ink, s < 0 ? 'armL' : 'armR'); arm.position.set(s * 0.18, 0.06, 0); arm.rotation.z = s * 2.2; m.add(arm); parts[arm.name] = arm;
  }
  m.position.set(x, y, 0);
  return { kind: 'crayon', x, y, vx: 2.0 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, parts };
}

/** per-frame motion for the three of them; returns true if it handled this hazard */
export function updateLost(h: Hazard, dt: number): boolean {
  const P = h.parts; if (!P) return false;
  if (h.kind === 'brick' && P.jaw) {
    // the brick monster: stomps from one end of his seat to the other without stopping, arms up, jaw going
    const pl = h.plat;
    if (pl) {
      if (pl.broken || !pl.alive) { h.alive = false; return true; }
      const half = Math.max(0.05, pl.w / 2 - 0.4);
      let off = h.x - pl.x + h.vx * dt;
      if (off > half) { off = half; h.vx = -Math.abs(h.vx); }
      if (off < -half) { off = -half; h.vx = Math.abs(h.vx); }
      h.x = pl.x + off; h.y = pl.y + 0.17 + 0.46;
    }
    const dir = Math.sign(h.vx) || 1, s = Math.sin(h.t * 6.5);
    P.legL.rotation.x = s * 0.5; P.legR.rotation.x = -s * 0.5;
    P.legL.position.y = -0.25 + Math.max(0, s) * 0.05; P.legR.position.y = -0.25 + Math.max(0, -s) * 0.05;
    // claws up beside his head, grabbing at the air
    P.armL.rotation.set(0, 0, -2.3 + Math.sin(h.t * 5) * 0.25); P.armR.rotation.set(0, 0, 2.3 + Math.sin(h.t * 5 + 1.6) * 0.25);
    P.jaw.rotation.x = -(0.22 + 0.2 * Math.max(0, Math.sin(h.t * 7)));          // chomp, chomp
    P.body.rotation.z = s * 0.07; P.body.rotation.x = 0.06;
    P.body.rotation.y += (dir * 0.5 - P.body.rotation.y) * Math.min(1, dt * 5);
    h.m.position.set(h.x, h.y + Math.abs(s) * 0.05, 0.15);
    if (P.weapon) { const w = P.weapon; w.scale.x = dir * Math.abs(w.scale.y); w.position.set(dir * 0.5, -0.12 + Math.sin(h.t * 5) * 0.03, 0.36); w.rotation.z = dir * (0.1 + Math.sin(h.t * 5) * 0.06); }
    return true;
  }
  if (h.kind === 'brick') {
    const pl = h.plat;
    if (pl) {
      if (pl.broken || !pl.alive) { h.alive = false; return true; }
      // marches from one end of his seat to the other, stiff-legged
      const half = Math.max(0.05, pl.w / 2 - 0.3);
      let off = h.x - pl.x + ((h.t % 4.3) < 3.2 ? h.vx * dt : 0);   // round 17: stops now and then
      if (off > half) { off = half; h.vx = -Math.abs(h.vx); }
      if (off < -half) { off = -half; h.vx = Math.abs(h.vx); }
      h.x = pl.x + off; h.y = pl.y + 0.17 + 0.46;
    }
    // a zombie shuffle: 3.2 s of slow stiff steps, then 1.1 s standing still, swaying, arms bobbing
    const cyc = h.t % 4.3, going = cyc < 3.2;
    const dir = Math.sign(h.vx) || 1, s = going ? Math.sin(h.t * 4.6) : 0, sway = Math.sin(h.t * 2.1);
    P.legL.rotation.x = s * 0.45; P.legR.rotation.x = -s * 0.45;
    P.legL.position.y = -0.21 + Math.max(0, s) * 0.03; P.legR.position.y = -0.21 + Math.max(0, -s) * 0.03;
    // arms straight out in front, bobbing a little out of step with each other; he turns side-on to the way he goes
    P.armL.rotation.x = -Math.PI / 2 + 0.1 + Math.sin(h.t * 3.1) * 0.12; P.armR.rotation.x = -Math.PI / 2 + 0.1 + Math.sin(h.t * 3.1 + 1.7) * 0.12;
    P.body.rotation.z = (going ? s * 0.06 : sway * 0.09);
    P.body.rotation.x = 0.08;
    P.body.rotation.y += (dir * 0.62 - P.body.rotation.y) * Math.min(1, dt * 4);
    h.m.position.set(h.x, h.y + Math.abs(s) * 0.035, 0.15);
    // the cocktail sword: out in front in his leading hand, jabbing a little as he shuffles
    if (P.weapon) { const w = P.weapon; w.scale.x = dir * Math.abs(w.scale.y); w.position.set(dir * (0.36 + (going ? Math.max(0, Math.sin(h.t * 4.6 + 1)) * 0.05 : 0)), -0.05 + Math.sin(h.t * 3.1) * 0.03, 0.34); w.rotation.z = dir * (0.12 + Math.sin(h.t * 3.1) * 0.06); }
    return true;
  }
  if (h.kind === 'crumb' || h.kind === 'crayon') {
    h.x += h.vx * dt;
    if (h.x > h.range[1]) { h.x = h.range[1]; h.vx = -Math.abs(h.vx); }
    if (h.x < h.range[0]) { h.x = h.range[0]; h.vx = Math.abs(h.vx); }
    const dir = Math.sign(h.vx) || 1, run = Math.sin(h.t * (h.kind === 'crumb' ? 14 : 11));
    P.legL.rotation.z = run * 0.9; P.legR.rotation.z = -run * 0.9;
    if (h.kind === 'crumb') {
      h.m.position.set(h.x, h.y + Math.abs(Math.sin(h.t * 7)) * 0.14, 0);
      P.body.rotation.z = -dir * 0.18 + Math.sin(h.t * 7) * 0.08;
      P.armL.rotation.z = -1.9 + run * 0.5; P.armR.rotation.z = 1.9 + run * 0.5;
      // the toothpick: levelled like a lance in his leading hand
      if (P.weapon) { const w = P.weapon, a = dir > 0 ? P.armR : P.armL; w.scale.x = dir * Math.abs(w.scale.y); w.position.set(dir * 0.4, -0.2 + run * 0.02, 0.34); w.rotation.z = dir * 0.06; a.rotation.z = dir * 0.95; }
      for (let i = 0; i < 3; i++) { const b = P['bit' + i], u = (h.t * 1.6 + i / 3) % 1; b.position.set(-dir * (0.3 + u * 0.5), -0.1 - u * u * 0.5 + Math.sin(i * 2.1) * 0.08, 0); b.scale.setScalar(1 - u); }
    } else {
      // the crayon scribbles a zigzag through the air, leaning into each stroke
      const zig = Math.asin(Math.sin(h.t * 3.2)) * (2 / Math.PI);
      h.m.position.set(h.x, h.y + zig * 0.32, 0);
      P.body.rotation.z = -dir * 0.3 - Math.cos(h.t * 3.2) * 0.2 * dir;
      P.armL.rotation.z = -2.2 + Math.sin(h.t * 6) * 0.4; P.armR.rotation.z = 2.2 - Math.sin(h.t * 6 + 1) * 0.4;
    }
    return true;
  }
  return false;
}
