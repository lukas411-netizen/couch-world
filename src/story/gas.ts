// STORY MODE, place 2: THE GAS STATION ("Last Chance Gas"). Same cut-away toy playset as the house, walked west to east:
// the forecourt with the pumps and the family truck, the little shop, and the back lot where Dale's tanker is parked.
import * as THREE from 'three';
import { Kit } from './kit';
import { Prop, loadProps } from './props';
import type { Box } from './engine';

export const Z0 = -3.4, Z1 = 3.4, WH = 3.0, WT = 0.22, XMIN = -11.5, XMAX = 14.5;
export const ZONES = { lot: [-11.5, -1.0], shop: [-0.8, 6.2], back: [6.4, 14.5] } as const;
const DOOR: [number, number] = [0.7, 2.5];

export const PROPS: Record<string, Prop> = {
  truck: { rough: 0.45, file: 'truck', x: -6.3, z: 1.0, h: 2.4, yaw: Math.PI / 2 },
  pump1: { rough: 0.42, file: 'pump', x: -7.7, z: -1.6, h: 2.3, yaw: -Math.PI / 2, pad: 0.12 },
  pump2: { rough: 0.42, file: 'pump', x: -4.9, z: -1.6, h: 2.3, yaw: -Math.PI / 2, pad: 0.12 },
  sign: { file: 'sign', x: -10.5, z: -2.7, h: 4.3, yaw: -Math.PI / 2, pad: 0.5 },
  ice: { level: true, file: 'ice', x: -2.0, z: -2.8, h: 1.2, yaw: -Math.PI / 2 },
  payphone: { file: 'payphone', x: -3.6, z: -2.9, h: 2.05, yaw: -Math.PI / 2, pad: 0.15 },
  counter: { file: 'counter', x: 4.3, z: -1.75, h: 1.3, yaw: -Math.PI / 2 },
  slush: { rough: 0.3, file: 'slush', x: 0.0, z: -2.8, h: 1.75, yaw: -Math.PI / 2 },
  capsule: { rough: 0.3, file: 'capsule', x: 5.75, z: -2.9, h: 1.4, yaw: -Math.PI / 2, pad: 0.1 },
  shelf: { file: 'shelf', x: 1.7, z: 0.0, h: 1.45, yaw: -Math.PI / 2 },
  tanker: { rough: 0.22, file: 'tanker', x: 11.0, z: -1.5, h: 2.5, yaw: -Math.PI / 2 },
  picnic: { file: 'picnic', x: 8.4, z: 2.3, h: 1.05, yaw: 0 },
  dumpster: { file: 'dumpster', x: 13.6, z: 2.3, h: 1.6, yaw: Math.PI },
  coon: { file: 'coon', x: 12.45, z: 2.55, h: 0.95, yaw: -Math.PI / 2 - 0.4, solid: false },
  deer: { file: 'deer', x: 8.1, z: -0.6, h: 1.35, yaw: 0, solid: false },
};

const label = (text: string, w: number, h: number, bg: string, fg: string, font = 'Alfa Slab One') => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * h) / w); const g = c.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = c.height * 0.62; g.font = `${px}px "${font}", Georgia, serif`; while (g.measureText(text).width > c.width * 0.9) { px *= 0.94; g.font = `${px}px "${font}", Georgia, serif`; } g.fillText(text, c.width / 2, c.height * 0.54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
};

export async function buildGas(scene: THREE.Scene) {
  const set = new THREE.Group(); scene.add(set);
  const blockers: Box[] = [], k = new Kit();
  const block = (x0: number, x1: number, z0: number, z1: number) => blockers.push({ x0, x1, z0, z1 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0, clearcoat: 1, emissive: 0x9ad4ff, emissiveIntensity: 0.25, depthWrite: false });
  try { await (document as any).fonts?.load('40px "Alfa Slab One"'); } catch { /* the sign falls back to a plain face */ }

  // --- the base slab and the ground ---
  k.box(XMAX - XMIN + 0.8, 0.35, Z1 - Z0 + 0.5, (XMIN + XMAX) / 2, -0.37, (Z0 + Z1) / 2 - 0.1, 0xf6eedb, 0.12);
  const floor = (x0: number, x1: number, col: number) => k.box(x1 - x0 + 0.24, 0.06, Z1 - Z0, (x0 + x1) / 2, -0.06, 0, col, 0.02);
  { const [a, b] = ZONES.lot; floor(a, b, 0x8d93a6); k.box(1.7, 0.02, Z1 - Z0, a + 0.85, -0.012, 0, 0x5b6075, 0.01); for (let i = 0; i < 5; i++) k.box(0.14, 0.012, 0.8, a + 0.85, 0.004, Z0 + 0.8 + i * 1.4, 0xffd23f, 0.01);
    k.box(5.0, 0.16, 1.0, -6.3, 0, -1.6, 0xd9d4c6, 0.08); block(-8.8, -3.8, -2.1, -1.1);                       // the pump island
    k.cyl(0.7, 0.012, -5.6, 0, 1.2, 0x6f7488); k.cyl(0.4, 0.014, -8.9, 0, 2.3, 0x6f7488);                         // old oil spots
    for (const x of [-9.2, -3.4]) { k.cyl(0.12, 0.7, x, 0, -1.6, 0xffd23f); k.ball(0.12, x, 0.7, -1.6, 0xffd23f); block(x - 0.14, x + 0.14, -1.74, -1.46); }
    for (let i = 0; i < 3; i++) k.cyl(0.36, 0.22, -9.6, i * 0.22, -3.0, 0x3b4252, 0.36); k.cyl(0.17, 0.67, -9.6, 0, -3.0, 0xcfd6e4); block(-9.95, -9.25, -3.35, -2.65);
  }
  { const [a, b] = ZONES.shop; floor(a, b, 0xfbf3df); const n = Math.round((b - a) / 0.7); for (let i = 0; i < n; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) k.box(0.68, 0.02, 0.68, a + 0.35 + i * 0.7, -0.012, Z0 + 0.35 + j * 0.7, 0xe2553f, 0.03);
    k.box(1.3, 0.03, 0.8, a + 0.75, 0, 1.6, 0x3d6fd9, 0.06); }
  { const [a, b] = ZONES.back; floor(a, b, 0xd8c39a); for (let i = 0; i < 40; i++) { const x = a + 0.3 + ((i * 2.37) % (b - a - 0.6)), z = Z0 + 0.3 + ((i * 1.61) % (Z1 - Z0 - 0.8)); k.ball(0.06 + (i % 3) * 0.02, x, 0.0, z, i % 2 ? 0xc2ab7d : 0xe9d8b4, 0.5); }
    for (let i = 0; i < 6; i++) { const x = [7.0, 9.6, 12.9, 14.1, 10.4, 13.9][i], z = [3.0, 3.05, -3.0, 0.9, 3.0, -2.6][i]; k.ball(0.16, x, 0.12, z, 0x58c76a, 1.6); k.ball(0.12, x + 0.15, 0.1, z + 0.05, 0x3fae5a, 1.5); } }

  // --- the shop: back wall, two side walls with doorways, a big sign on the roof ---
  { const [a, b] = ZONES.shop; k.box(b - a + WT, WH, WT, (a + b) / 2, 0, Z0 - WT / 2, 0xfff1c9, 0.04); k.box(b - a + WT, 0.95, WT + 0.04, (a + b) / 2, 0, Z0 - WT / 2 + 0.02, 0x35b6a8, 0.03); k.box(b - a + WT + 0.06, 0.1, WT + 0.08, (a + b) / 2, WH, Z0 - WT / 2, 0xe2553f, 0.04);
    k.box(b - a + 0.6, 0.9, 0.2, (a + b) / 2, WH + 0.1, Z0 - 0.1, 0xe2553f, 0.08); const s = label('LAST CHANCE GAS', b - a + 0.1, 0.66, '#fff6e0', '#e2553f'); s.position.set((a + b) / 2, WH + 0.55, Z0 + 0.012); set.add(s); }
  const divider = (x: number, col: number, d: [number, number] = DOOR, top = 2.1) => {
    k.box(WT, WH, d[0] - Z0, x, 0, (Z0 + d[0]) / 2, col, 0.04); k.box(WT, WH, Z1 - d[1], x, 0, (d[1] + Z1) / 2, col, 0.04); k.box(WT, WH - top, d[1] - d[0] + 0.1, x, top, (d[0] + d[1]) / 2, col, 0.04);
    k.box(WT + 0.08, top, 0.1, x, 0, d[0], 0xf6eedb, 0.03); k.box(WT + 0.08, top, 0.1, x, 0, d[1], 0xf6eedb, 0.03); k.box(WT + 0.08, 0.1, d[1] - d[0] + 0.2, x, top, (d[0] + d[1]) / 2, 0xf6eedb, 0.03);
    block(x - WT / 2, x + WT / 2, Z0, d[0]); block(x - WT / 2, x + WT / 2, d[1], Z1);
  };
  divider(-0.9, 0xffe7a8); divider(6.3, 0xffe7a8);
  block(XMIN - 1, XMIN, Z0, Z1); block(XMAX, XMAX + 1, Z0, Z1); block(XMIN, XMAX, Z0 - 1, Z0); block(XMIN, XMAX, Z1 - 0.15, Z1 + 1);
  // the shop window (bugs on the outside of it), the notice board, a drinks cooler, a wall clock
  const windows: [number, number, number, number][] = [];
  { const x = 1.75, y = 1.3, w = 1.7, h = 1.05, z = Z0 + 0.02, trim = 0xf6eedb; windows.push([x, y, w, h]);
    k.box(w + 0.24, 0.12, 0.14, x, y - 0.12, z, trim, 0.04); k.box(w + 0.24, 0.12, 0.14, x, y + h, z, trim, 0.04); k.box(0.12, h + 0.12, 0.14, x - w / 2 - 0.06, y - 0.06, z, trim, 0.04); k.box(0.12, h + 0.12, 0.14, x + w / 2 + 0.06, y - 0.06, z, trim, 0.04); k.box(0.06, h, 0.1, x, y, z, trim, 0.02);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x8fd3ff })); sky.position.set(x, y + h / 2, Z0 + 0.012); set.add(sky);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat); g.position.set(x, y + h / 2, Z0 + 0.1); g.renderOrder = 3; set.add(g); }
  k.box(1.25, 0.9, 0.06, 3.35, 1.3, Z0 + 0.03, 0xb9763c, 0.04); k.box(1.1, 0.75, 0.04, 3.35, 1.375, Z0 + 0.06, 0xd9a066, 0.02);
  { const cols = [0xffffff, 0xffe066, 0xff8fb3, 0xffffff, 0x9be8ff]; [[-0.32, 0.38, 0.1], [0.05, 0.42, -0.08], [0.36, 0.36, 0.06], [-0.18, 0.05, -0.05], [0.28, 0.03, 0.12]].forEach(([dx, dy, r], i) => { k.box(0.3, 0.3, 0.02, 3.35 + dx, 1.42 + dy, Z0 + 0.09, cols[i], 0.01, 0, 0, r); k.ball(0.025, 3.35 + dx, 1.42 + dy + 0.27, Z0 + 0.11, 0xe2553f); }); }
  k.box(0.95, 2.0, 0.6, 1.15, 0, Z0 + 0.32, 0x3d6fd9, 0.06); k.box(0.8, 1.6, 0.04, 1.15, 0.25, Z0 + 0.63, 0xbfe6ff, 0.03); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) k.cyl(0.07, 0.24, 0.86 + c * 0.19, 0.32 + r * 0.38, Z0 + 0.52, [0xe2553f, 0x58c76a, 0xffd23f, 0xf2a93b][(r + c) % 4]); block(0.65, 1.65, Z0, Z0 + 0.66);
  k.cyl(0.26, 0.05, 5.0, 2.2, Z0 + 0.03, 0x1d2a4d, 0.26, Math.PI / 2); k.cyl(0.21, 0.06, 5.0, 2.2, Z0 + 0.04, 0xfff6e0, 0.21, Math.PI / 2); k.box(0.03, 0.15, 0.02, 5.0, 2.42, Z0 + 0.08, 0x1d2a4d, 0.01); k.box(0.12, 0.03, 0.02, 5.05, 2.4, Z0 + 0.08, 0xe2553f, 0.01);
  // a bit of back wall on the back lot with the restroom door in it
  k.box(2.3, WH, WT, 7.55, 0, Z0 - WT / 2, 0xffe7a8, 0.04); k.box(2.36, 0.1, WT + 0.08, 7.55, WH, Z0 - WT / 2, 0xe2553f, 0.04);
  k.box(0.95, 2.1, 0.1, 7.5, 0, Z0 + 0.05, 0x35b6a8, 0.04); for (const sx of [-0.52, 0.52]) k.box(0.1, 2.15, 0.14, 7.5 + sx, 0, Z0 + 0.05, 0xf6eedb, 0.03); k.box(1.14, 0.1, 0.14, 7.5, 2.1, Z0 + 0.05, 0xf6eedb, 0.03); k.ball(0.06, 7.84, 1.0, Z0 + 0.14, 0xffd23f);
  { const s = label('RESTROOM', 0.7, 0.18, '#fff6e0', '#1d2a4d'); s.position.set(7.5, 1.72, Z0 + 0.105); set.add(s); }
  // back lot dressing: a fence along the back, crates, a lamp post
  for (let i = 0; i < 8; i++) { const x = 9.0 + i * 0.75; k.box(0.56, 1.5 + (i % 2) * 0.08, 0.08, x, 0, Z0 + 0.1, 0xc98f5a, 0.04); } k.box(6.0, 0.1, 0.06, 11.6, 0.9, Z0 + 0.06, 0xa9703f, 0.02);
  k.box(0.7, 0.6, 0.6, 9.7, 0, -2.95, 0xd9a066, 0.05, 0.2); block(9.3, 10.1, -3.3, -2.6);   // crate by the fence, clear of the shop's back door
  // forecourt back edge: guard rail and a hedge
  for (let i = 0; i < 8; i++) k.cyl(0.07, 0.6, -8.7 + i * 0.95, 0, Z0 + 0.12, 0xcfd6e4); k.box(7.2, 0.2, 0.06, -5.4, 0.42, Z0 + 0.12, 0xe9edf5, 0.03);
  set.add(k.mesh());

  // --- outside, behind it all: dry hills, a few trees, clouds ---
  { const o = new Kit(); for (let i = 0; i < 8; i++) { const x = XMIN - 2 + i * 4.4; o.ball(3.3 + (i % 3) * 0.8, x, -1.2, Z0 - 5.5 - (i % 2) * 1.5, i % 2 ? 0xe6c77a : 0xd9b566, 0.8); }
    for (let i = 0; i < 8; i++) { const x = XMIN + i * 3.9 + (i % 2), z = Z0 - 2.6 - (i % 3) * 0.6; o.cyl(0.16, 1.5, x, 0, z, 0x8a5a3a, 0.12); o.ball(0.95, x, 2.2, z, [0x3fae5a, 0x58c76a, 0x6fd97c][i % 3]); o.ball(0.65, x + 0.5, 2.75, z + 0.1, [0x58c76a, 0x6fd97c, 0x3fae5a][i % 3]); }
    for (let i = 0; i < 7; i++) { const x = XMIN + i * 4.6 + (i % 2) * 1.5, y = 5.6 + (i % 3) * 0.9, z = Z0 - 6; o.ball(0.9, x, y, z, 0xffffff, 0.7); o.ball(0.65, x + 0.9, y - 0.1, z, 0xffffff, 0.7); o.ball(0.6, x - 0.85, y - 0.12, z, 0xffffff, 0.7); }
    o.box(XMAX - XMIN + 14, 0.2, 9, (XMIN + XMAX) / 2, -0.6, Z0 - 4.6, 0xe9d8b4, 0.05); o.box(XMAX - XMIN + 60, 0.2, 40, (XMIN + XMAX) / 2, -0.9, 2, 0xe9d8b4, 0.05); set.add(o.mesh(false)); }

  const props = await loadProps(PROPS, set, block);
  return { set, blockers, props, windows };
}
