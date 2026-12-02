// Creatures made from the things that get lost down a couch: a little man built of toy
// bricks, a crumb with legs, a crayon that has learned to walk.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Hazard, Platform } from './world';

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
export function makeBrickMan(p: Platform): Hazard {
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const ci = Math.floor(Math.random() * BRICK.length);
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const l = brick(0.2, 0.22, 0.3, BRICK[(ci + 1) % 4], 1); l.position.set(s * 0.12, -0.34, 0); body.add(l); legs.push(l); }
  const torso = brick(0.5, 0.3, 0.32, BRICK[ci], 4); torso.position.y = -0.06; body.add(torso);
  const head = brick(0.36, 0.28, 0.3, BRICK[2] === BRICK[ci] ? 0xf7f1e3 : BRICK[2], 2); head.position.y = 0.24; body.add(head);
  face(head, 0.02, 0.15, 0.085, 0.05);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.02), BLACK); mouth.position.set(0, -0.08, 0.155); head.add(mouth);
  const arms: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.29, 0.04, 0);
    const b = brick(0.12, 0.26, 0.16, BRICK[ci], 1); b.position.y = -0.1; a.add(b); a.rotation.z = s * 0.35; body.add(a); arms.push(a);
  }
  const x = p.x, y = p.y + 0.17 + 0.46;
  m.position.set(x, y, 0.15);
  return { kind: 'brick', x, y, vx: (Math.random() < 0.5 ? -1 : 1) * 0.7, m, alive: true, t: Math.random() * 5, range: [-1, 1], plat: p, parts: { body, legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], head } };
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
export function makeCrumb(x: number, y: number, range: [number, number]): Hazard {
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
  return { kind: 'crumb', x, y, vx: 1.5 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, parts };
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
  if (h.kind === 'brick') {
    const pl = h.plat;
    if (pl) {
      if (pl.broken || !pl.alive) { h.alive = false; return true; }
      // marches from one end of his seat to the other, stiff-legged
      const half = Math.max(0.05, pl.w / 2 - 0.3);
      let off = h.x - pl.x + h.vx * dt;
      if (off > half) { off = half; h.vx = -Math.abs(h.vx); }
      if (off < -half) { off = -half; h.vx = Math.abs(h.vx); }
      h.x = pl.x + off; h.y = pl.y + 0.17 + 0.46;
    }
    const s = Math.sin(h.t * 9);
    P.legL.position.y = -0.34 + Math.max(0, s) * 0.07; P.legR.position.y = -0.34 + Math.max(0, -s) * 0.07;
    P.armL.rotation.x = s * 0.7; P.armR.rotation.x = -s * 0.7;
    P.body.rotation.z = s * 0.07; P.body.rotation.y += ((h.vx > 0 ? 0.55 : -0.55) - P.body.rotation.y) * Math.min(1, dt * 8);
    h.m.position.set(h.x, h.y + Math.abs(s) * 0.03, 0.15);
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
