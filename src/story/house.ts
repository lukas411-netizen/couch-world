// STORY MODE, place 1: THE HOUSE. A cut-away toy playset: kids' room, living room, kitchen, garage, then the driveway and the truck,
// all one floor you walk along west to east. Walls, floors and small furniture are built from the toy kit; the hero pieces
// (couch, fridge, TV, bunk bed, freezer, table, workbench, bikes, truck) are sculpted toys in public/story/props.
import * as THREE from 'three';
import { Kit } from './kit';
import { gltfLoader } from '../gltf';

export type Box = { x0: number; x1: number; z0: number; z1: number };
export const Z0 = -3.4, Z1 = 3.4, WH = 3.0, WT = 0.22;
export const ROOMS = { kids: [-10.2, -4.2], living: [-4, 3], kitchen: [3.2, 8.6], garage: [8.8, 15], drive: [15.2, 24.5] } as const;
export const XMIN = -10.2, XMAX = 24.5;
const DOOR: [number, number] = [0.7, 2.5];   // the gap in the walls between rooms (z)

type Prop = { level?: boolean; file: string; x: number; z: number; h: number; yaw?: number; solid?: boolean; y?: number; pad?: number };
export const PROPS: Record<string, Prop> = {
  bunk: { file: 'bunk', x: -8.9, z: -2.45, h: 2.3, yaw: 0 },
  couch: { file: 'couch', x: -0.9, z: -2.6, h: 1.05, yaw: -Math.PI / 2 },
  tv: { file: 'tv', x: -3.3, z: -1.5, h: 1.45, yaw: Math.PI / 2 },
  fridge: { level: true, file: 'fridge', x: 7.8, z: -2.75, h: 2.25, yaw: 0 },
  table: { file: 'table', x: 5.6, z: 0.9, h: 1.3, yaw: 0 },
  freezer: { file: 'freezer', x: 10.3, z: -2.6, h: 1.25, yaw: 0 },
  bench: { file: 'bench', x: 13.4, z: -2.7, h: 1.95, yaw: 0 },
  bikes: { file: 'bikes', x: 13.8, z: 2.4, h: 1.1, yaw: 0 },
  truck: { file: 'truck', x: 20.0, z: -1.0, h: 2.4, yaw: Math.PI / 2 },
  gary: { file: 'gary', x: 11.9, z: -2.75, h: 0.95, yaw: 0.5 + Math.PI, solid: false, y: 0.16 },
};

const load = (u: string) => new Promise<any>((ok) => gltfLoader().load(u, ok, undefined, () => ok(null)));

export async function buildHouse(scene: THREE.Scene) {
  const house = new THREE.Group(); scene.add(house);
  const blockers: Box[] = [], k = new Kit(), glass: THREE.Mesh[] = [];
  const block = (x0: number, x1: number, z0: number, z1: number) => blockers.push({ x0, x1, z0, z1 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0, clearcoat: 1, emissive: 0x9ad4ff, emissiveIntensity: 0.25, depthWrite: false });

  // --- the base slab and the floors ---
  k.box(XMAX - XMIN + 0.8, 0.35, Z1 - Z0 + 0.5, (XMIN + XMAX) / 2, -0.37, (Z0 + Z1) / 2 - 0.1, 0xf6eedb, 0.12);
  const floor = (x0: number, x1: number, col: number) => k.box(x1 - x0 + 0.24, 0.06, Z1 - Z0, (x0 + x1) / 2, -0.06, 0, col, 0.02);
  { const [a, b] = ROOMS.kids; floor(a, b, 0x4fc3bd); k.cyl(1.75, 0.03, -6.6, 0, 0.3, 0xffd84d); k.cyl(1.2, 0.035, -6.6, 0, 0.3, 0xff8fb3); k.cyl(0.6, 0.04, -6.6, 0, 0.3, 0xfff6e0); }
  { const [a, b] = ROOMS.living; floor(a, b, 0xb9763c); for (let i = 0; i < 11; i++) k.box(b - a, 0.02, 0.52, (a + b) / 2, -0.012, Z0 + 0.31 + i * 0.62, i % 2 ? 0xd08f4f : 0xc5833f, 0.01); k.box(4.2, 0.035, 3.0, -0.7, 0.005, 0.1, 0x2f8f9a, 0.15); k.box(3.7, 0.04, 2.5, -0.7, 0.008, 0.1, 0xf7e7b6, 0.12); k.box(3.0, 0.045, 1.8, -0.7, 0.011, 0.1, 0xe2553f, 0.1); }
  { const [a, b] = ROOMS.kitchen; floor(a, b, 0xfbf3df); const n = Math.round((b - a) / 0.6); for (let i = 0; i < n; i++) for (let j = 0; j < 11; j++) if ((i + j) % 2) k.box(0.58, 0.02, 0.58, a + 0.3 + i * 0.6, -0.012, Z0 + 0.4 + j * 0.6, 0x6fb3ea, 0.03); }
  { const [a, b] = ROOMS.garage; floor(a, b, 0xc4c7d0); k.cyl(0.55, 0.012, 12.4, 0, 0.9, 0x9aa0b0); k.cyl(0.3, 0.014, 12.9, 0, 1.2, 0x9aa0b0); k.box(b - a - 0.4, 0.012, 0.08, (a + b) / 2, 0, 3.0, 0xffd23f, 0.01); }
  { const [a, b] = ROOMS.drive; floor(a, b, 0x7ed46a); k.box(5.8, 0.05, Z1 - Z0 - 0.1, 19.8, -0.04, 0, 0xa7abba, 0.04); k.box(b - a + 0.2, 0.05, 0.9, (a + b) / 2, -0.035, 2.9, 0xd9d4c6, 0.03);
    for (let i = 0; i < 7; i++) { const x = 22.9 + (i % 3) * 0.5, z = -2.9 + Math.floor(i / 3) * 0.5; k.ball(0.09, x, 0.05, z, [0xff6f91, 0xffd84d, 0xffffff][i % 3]); } }

  // --- walls: a back wall per room, dividers with a doorway, the west end wall ---
  const wall = (x0: number, x1: number, col: number, trim: number) => { k.box(x1 - x0 + WT, WH, WT, (x0 + x1) / 2, 0, Z0 - WT / 2, col, 0.04); k.box(x1 - x0 + WT, 0.16, WT + 0.06, (x0 + x1) / 2, 0, Z0 - WT / 2 + 0.03, trim, 0.03); k.box(x1 - x0 + WT + 0.06, 0.1, WT + 0.08, (x0 + x1) / 2, WH, Z0 - WT / 2, 0xf6eedb, 0.04); };
  wall(...ROOMS.kids, 0xb7a2ee, 0xf6eedb); wall(...ROOMS.living, 0x9bd8a4, 0xf6eedb); wall(...ROOMS.kitchen, 0xf9d45f, 0xf6eedb); wall(...ROOMS.garage, 0xa9b9d4, 0x7f8db0);
  const divider = (x: number, col: number, d: [number, number] = DOOR, top = 2.1) => {
    k.box(WT, WH, d[0] - Z0, x, 0, (Z0 + d[0]) / 2, col, 0.04); k.box(WT, WH, Z1 - d[1], x, 0, (d[1] + Z1) / 2, col, 0.04); k.box(WT, WH - top, d[1] - d[0] + 0.1, x, top, (d[0] + d[1]) / 2, col, 0.04);
    k.box(WT + 0.08, top, 0.1, x, 0, d[0], 0xf6eedb, 0.03); k.box(WT + 0.08, top, 0.1, x, 0, d[1], 0xf6eedb, 0.03); k.box(WT + 0.08, 0.1, d[1] - d[0] + 0.2, x, top, (d[0] + d[1]) / 2, 0xf6eedb, 0.03);
    block(x - WT / 2, x + WT / 2, Z0, d[0]); block(x - WT / 2, x + WT / 2, d[1], Z1);
  };
  divider(-4.1, 0xc9b8f2); divider(3.1, 0xb4e3b6); divider(8.7, 0xfbe08a); divider(15.1, 0xbccae0, [-2.7, 2.7], 2.5);
  k.box(WT, WH, Z1 - Z0 + WT, XMIN - WT / 2 - 0.01, 0, -WT / 2, 0xc9b8f2, 0.04);
  block(XMIN - 1, XMIN, Z0, Z1); block(XMAX, XMAX + 1, Z0, Z1); block(XMIN, XMAX, Z0 - 1, Z0); block(XMIN, XMAX, Z1 - 0.15, Z1 + 1);

  // --- windows (bugs get stuck on the outside of these) ---
  const windows: [number, number, number, number][] = [];   // x, y (sill), w, h
  const win = (x: number, y: number, w: number, h: number, trim = 0xf6eedb) => {
    windows.push([x, y, w, h]); const z = Z0 + 0.02;
    k.box(w + 0.24, 0.12, 0.14, x, y - 0.12, z, trim, 0.04); k.box(w + 0.24, 0.12, 0.14, x, y + h, z, trim, 0.04); k.box(0.12, h + 0.12, 0.14, x - w / 2 - 0.06, y - 0.06, z, trim, 0.04); k.box(0.12, h + 0.12, 0.14, x + w / 2 + 0.06, y - 0.06, z, trim, 0.04);
    k.box(0.06, h, 0.1, x, y, z, trim, 0.02); k.box(w + 0.36, 0.07, 0.3, x, y - 0.17, z + 0.1, trim, 0.03);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x8fd3ff })); sky.position.set(x, y + h / 2, Z0 + 0.012); house.add(sky);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat); g.position.set(x, y + h / 2, Z0 + 0.1); g.renderOrder = 3; house.add(g); glass.push(g);
  };
  win(-6.9, 1.15, 1.9, 1.25); win(-0.9, 1.35, 2.6, 1.15); win(4.7, 1.3, 1.6, 1.0); win(12.0, 1.6, 1.5, 0.8, 0x7f8db0);

  // --- kids' room ---
  k.box(1.5, 0.08, 0.7, -5.6, 0.72, Z0 + 0.45, 0xff8fb3, 0.03); for (const sx of [-0.65, 0.65]) k.box(0.1, 0.72, 0.6, -5.6 + sx, 0, Z0 + 0.45, 0xfff6e0, 0.03); block(-6.4, -4.8, Z0, Z0 + 0.85);
  k.cyl(0.12, 0.03, -5.1, 0.8, Z0 + 0.45, 0x3d6fd9); k.cyl(0.025, 0.4, -5.1, 0.83, Z0 + 0.45, 0x3d6fd9); k.ball(0.13, -5.02, 1.27, Z0 + 0.5, 0xffe066);
  k.box(0.9, 0.5, 0.6, -9.3, 0, 0.6, 0x3d6fd9, 0.08, 1.57); k.box(0.94, 0.1, 0.64, -9.3, 0.5, 0.6, 0xffd84d, 0.04, 1.57); block(-9.65, -8.95, 0.1, 1.1);
  k.ball(0.2, -8.4, 0.2, 2.3, 0xff6b5e); k.box(0.26, 0.26, 0.26, -9.2, 0, 2.2, 0x58c76a, 0.05, 0.5); k.box(0.26, 0.26, 0.26, -9.05, 0.26, 2.25, 0xffd84d, 0.05, 0.2);
  for (let i = 0; i < 3; i++) k.box(0.5, 0.42, 0.04, -9.2 + i * 0.62, 1.55, Z0 + 0.03, [0xff8fb3, 0x6fd3ff, 0xffe066][i], 0.02);
  // --- living room ---
  k.box(1.0, 2.15, 0.1, 2.0, 0, Z0 + 0.05, 0xe2553f, 0.04); k.box(1.16, 0.1, 0.14, 2.0, 2.15, Z0 + 0.05, 0xf6eedb, 0.03); for (const sx of [-0.55, 0.55]) k.box(0.1, 2.2, 0.14, 2.0 + sx, 0, Z0 + 0.05, 0xf6eedb, 0.03);
  k.box(0.45, 0.4, 0.04, 2.0, 1.45, Z0 + 0.11, 0xbfe6ff, 0.03); k.ball(0.06, 2.36, 1.05, Z0 + 0.14, 0xffd23f); k.box(1.0, 0.03, 0.6, 2.0, 0, Z0 + 0.5, 0x8a5a3a, 0.02);
  k.box(0.5, 0.12, 0.05, 1.0, 1.55, Z0 + 0.03, 0x8a5a3a, 0.02); for (let i = 0; i < 3; i++) k.cyl(0.02, 0.1, 0.84 + i * 0.16, 1.48, Z0 + 0.09, 0xd9dbe4, 0.02, Math.PI / 2);
  k.cyl(0.24, 0.42, 2.55, 0, -2.9, 0xe8804a, 0.3); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.ball(0.2, 2.55 + Math.cos(a) * 0.2, 0.75 + (i % 2) * 0.22, -2.9 + Math.sin(a) * 0.16, i % 2 ? 0x3fae5a : 0x58c76a, 1.5); } block(2.25, 2.85, -3.2, -2.6);
  k.cyl(0.2, 0.04, -3.4, 0, -2.95, 0x3b4252); k.cyl(0.025, 1.45, -3.4, 0.04, -2.95, 0x3b4252); k.cyl(0.28, 0.32, -3.4, 1.45, -2.95, 0xffe7a3, 0.17); block(-3.65, -3.15, -3.2, -2.7);
  for (let i = 0; i < 2; i++) k.box(0.42, 0.5, 0.04, 0.35 + i * 0.0, 1.5, Z0 + 0.03, 0xffd84d, 0.02);
  // --- kitchen: cabinets along the back wall, sink under the window, the wall phone ---
  k.box(3.6, 0.86, 0.62, 5.2, 0, Z0 + 0.31, 0x35b6a8, 0.04); k.box(3.7, 0.08, 0.7, 5.2, 0.86, Z0 + 0.33, 0xfff6e0, 0.03); block(3.35, 7.05, Z0, Z0 + 0.72);
  for (let i = 0; i < 4; i++) { k.box(0.78, 0.6, 0.03, 3.85 + i * 0.9, 0.14, Z0 + 0.625, 0x48cdbd, 0.04); k.ball(0.035, 3.85 + i * 0.9 + 0.26, 0.6, Z0 + 0.66, 0xfff6e0); }
  k.box(0.9, 0.03, 0.42, 4.7, 0.925, Z0 + 0.33, 0xcfd6e4, 0.02); k.cyl(0.03, 0.3, 4.7, 0.94, Z0 + 0.12, 0xcfd6e4); k.box(0.05, 0.05, 0.22, 4.7, 1.22, Z0 + 0.2, 0xcfd6e4, 0.02);
  k.box(1.5, 0.6, 0.34, 6.3, 1.65, Z0 + 0.17, 0x35b6a8, 0.04); k.box(1.5, 0.6, 0.34, 3.6 + 0.2, 1.65, Z0 + 0.17, 0x35b6a8, 0.04);
  k.box(0.3, 0.3, 0.22, 6.5, 0.94, Z0 + 0.3, 0xe2553f, 0.06); k.box(0.2, 0.04, 0.16, 6.5, 1.24, Z0 + 0.3, 0x3b4252, 0.02);
  k.box(0.26, 0.5, 0.1, 7.05, 1.25, Z0 + 0.05, 0xf2a93b, 0.05); k.box(0.1, 0.34, 0.09, 6.98, 1.34, Z0 + 0.12, 0xf7c873, 0.04);
  // --- garage: shelves, boxes, a tyre ---
  k.box(1.6, 0.06, 0.4, 9.7, 1.75, Z0 + 0.2, 0x8a5a3a, 0.02); k.box(0.4, 0.34, 0.3, 9.3, 1.81, Z0 + 0.2, 0xd9a066, 0.04); k.cyl(0.14, 0.3, 9.9, 1.81, Z0 + 0.2, 0x3d6fd9); k.cyl(0.14, 0.26, 10.25, 1.81, Z0 + 0.2, 0xffd23f);
  k.cyl(0.36, 0.22, 14.4, 0, -2.9, 0x3b4252, 0.36, 0, 0); k.cyl(0.18, 0.23, 14.4, 0, -2.9, 0xcfd6e4); block(14.05, 14.75, -3.25, -2.55);
  k.box(0.7, 0.55, 0.55, 9.35, 0, -0.9, 0xd9a066, 0.05); k.box(0.5, 0.4, 0.45, 9.4, 0.55, -0.9, 0xcf9257, 0.05, 0.3); block(8.95, 9.75, -1.25, -0.55);
  // Gary's hoard: bottle caps, a spoon, coins, shiny junk
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.12 + (i % 5) * 0.07; k.cyl(0.05 + (i % 3) * 0.015, 0.025, 11.9 + Math.cos(a) * r, 0.02 + (i % 4) * 0.035, -2.72 + Math.sin(a) * r * 0.7, [0xffd23f, 0xd9dbe4, 0xf2a93b, 0xe2553f][i % 4]); }
  k.ball(0.3, 11.9, 0.02, -2.74, 0xd9a066, 0.5); block(11.45, 12.35, Z0, -2.4);
  // --- driveway: hedge, fence, mailbox, a tree, the garage door rolled up ---
  for (let i = 0; i < 12; i++) { const x = 15.6 + i * 0.75; k.box(0.5, 1.0 + (i % 2) * 0.06, 0.08, x, 0, Z0 + 0.1, 0xfff6e0, 0.04); } k.box(9.2, 0.1, 0.06, 19.9, 0.6, Z0 + 0.06, 0xfff6e0, 0.02);
  for (let i = 0; i < 7; i++) k.ball(0.55, 15.9 + i * 1.3, 0.3, Z0 - 0.5, i % 2 ? 0x3fae5a : 0x58c76a, 0.9);
  k.cyl(0.2, 1.6, 23.6, 0, -2.4, 0x8a5a3a, 0.16); k.ball(0.95, 23.6, 2.2, -2.4, 0x58c76a); k.ball(0.7, 23.1, 2.7, -2.3, 0x6fd97c); k.ball(0.65, 24.0, 2.8, -2.5, 0x3fae5a); block(23.3, 23.9, -2.7, -2.1);
  k.cyl(0.05, 0.9, 23.4, 0, 2.2, 0x8a5a3a); k.box(0.3, 0.24, 0.5, 23.4, 0.9, 2.2, 0xe2553f, 0.1); block(23.2, 23.6, 1.95, 2.45);
  k.box(0.2, 0.3, 5.5, 15.1, 2.55, 0, 0xf6eedb, 0.05);

  house.add(k.mesh());
  // --- outside, behind the house: toy hills, trees and clouds, so the top of an upright phone is the neighbourhood, not a blank ---
  { const o = new Kit(); for (let i = 0; i < 9; i++) { const x = XMIN - 2 + i * 4.6; o.ball(3.4 + (i % 3) * 0.7, x, -1.2, Z0 - 5.5 - (i % 2) * 1.5, i % 2 ? 0x6fd97c : 0x58c76a, 0.8); }
    for (let i = 0; i < 12; i++) { const x = XMIN - 1 + i * 3.3 + (i % 2), z = Z0 - 2.6 - (i % 3) * 0.6; o.cyl(0.16, 1.5, x, 0, z, 0x8a5a3a, 0.12); o.ball(0.95, x, 2.2, z, [0x3fae5a, 0x58c76a, 0x6fd97c][i % 3]); o.ball(0.65, x + 0.5, 2.75, z + 0.1, [0x58c76a, 0x6fd97c, 0x3fae5a][i % 3]); }
    for (let i = 0; i < 8; i++) { const x = XMIN + i * 5.2 + (i % 2) * 1.5, y = 5.2 + (i % 3) * 0.9, z = Z0 - 6; o.ball(0.9, x, y, z, 0xffffff, 0.7); o.ball(0.65, x + 0.9, y - 0.1, z, 0xffffff, 0.7); o.ball(0.6, x - 0.85, y - 0.12, z, 0xffffff, 0.7); }
    o.box(XMAX - XMIN + 14, 0.2, 9, (XMIN + XMAX) / 2, -0.6, Z0 - 4.6, 0x7ed46a, 0.05); const m = o.mesh(false); house.add(m); }

  // --- the sculpted hero pieces ---
  const props: Record<string, THREE.Object3D> = {};
  await Promise.all(Object.entries(PROPS).map(async ([id, p]) => {
    const g = await load(`story/props/${p.file}.glb`); if (!g) return;
    const o: THREE.Object3D = g.scene, piv = new THREE.Group();
    if (p.level) {   // a sculpt that came out leaning: stand it up by finding the small tilt that makes its box smallest
      const pts: THREE.Vector3[] = []; o.updateMatrixWorld(true); o.traverse((m: any) => { if (m.isMesh) { const a = m.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 1500)); for (let i = 0; i < a.count; i += st) pts.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); } });
      let best = [0, 0, 0], bv = 1e9; const e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), bb = new THREE.Box3();
      for (let ry = -0.5; ry <= 0.5; ry += 0.1) for (let rx = -0.3; rx <= 0.3; rx += 0.05) for (let rz = -0.3; rz <= 0.3; rz += 0.05) { q.setFromEuler(e.set(rx, ry, rz, 'YXZ')); bb.makeEmpty(); for (const pt of pts) bb.expandByPoint(v.copy(pt).applyQuaternion(q)); const vol = (bb.max.x - bb.min.x) * (bb.max.y - bb.min.y) * (bb.max.z - bb.min.z); if (vol < bv) { bv = vol; best = [rx, ry, rz]; } }
      const inner = new THREE.Group(); inner.rotation.set(best[0], best[1], best[2], 'YXZ'); inner.add(...o.children.slice()); o.add(inner);
    }
    o.rotation.y = p.yaw ?? 0; o.updateMatrixWorld(true);
    let b = new THREE.Box3().setFromObject(o); const s = p.h / (b.max.y - b.min.y); o.scale.setScalar(s); o.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(o);
    o.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); piv.add(o); piv.position.set(p.x, p.y ?? 0, p.z); house.add(piv); props[id] = piv;
    o.traverse((m: any) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.36; } } });
    const w = (b.max.x - b.min.x) / 2 - (p.pad ?? 0.06), d = (b.max.z - b.min.z) / 2 - (p.pad ?? 0.06); (piv as any).half = [w, d];
    if (p.solid !== false) block(p.x - w, p.x + w, p.z - d, p.z + d);
  }));
  if (!props.couch) {   // the sculpted couch isn't in yet: a kit-built plaid one stands in
    const c = new Kit(), P = PROPS.couch, cols = [0xe8742c, 0xf2b632, 0x9a4f22];
    c.box(2.9, 0.34, 1.1, 0, 0.14, 0, 0xb5571f, 0.12); c.box(2.9, 0.75, 0.32, 0, 0.3, -0.42, 0xe8742c, 0.14);
    for (const sx of [-1, 1]) c.box(0.36, 0.52, 1.1, sx * 1.36, 0.2, 0, 0xd9642a, 0.14);
    for (let i = 0; i < 3; i++) { c.box(0.7, 0.22, 0.72, -0.72 + i * 0.72, 0.44, 0.1, cols[i], 0.1); c.box(0.7, 0.5, 0.26, -0.72 + i * 0.72, 0.6, -0.3, cols[(i + 1) % 3], 0.12, 0, -0.15); }
    for (const sx of [-1.25, 1.25]) for (const sz of [-0.42, 0.42]) c.cyl(0.07, 0.14, sx, 0, sz, 0x6b3a1c);
    const m = c.mesh(), piv = new THREE.Group(); piv.add(m); piv.position.set(P.x, 0, P.z); (piv as any).half = [1.5, 0.52]; house.add(piv); props.couch = piv; block(P.x - 1.5, P.x + 1.5, P.z - 0.52, P.z + 0.52);
  }
  return { house, blockers, props, windows, glass };
}
