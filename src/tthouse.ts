/**
 * Toy-town houses built in code (Luke 2026-12-15: "lets give the houses a try in coded").
 * Made to match the chunky toy town mock-up (art/pipeline/world/src/mock-c.png):
 *  - walls one solid colour, no siding
 *  - a belly band between the floors, corner boards
 *  - chunky window trim with a sill, a cross in the glass
 *  - roofs flat colour with just a few chunky raised shingles, thick eaves and a cream fascia
 *  - painted-on shading: the wall darkens under the eaves, under the belly band and down at the ground
 * One merged mesh per house, coloured by vertex, so each house is one draw call however many times it's on the street.
 * The front (door, gable) faces +z, the house stands on y = 0, centred on x/z.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// colours picked off the mock-up
const WALLS = [0xf4c95d, 0x86b8e6, 0xe2705e, 0xa3d4a6, 0xbfa9de, 0xf4ad7c, 0xf7e3a8, 0x8fd0cf];
const TRIMS = [0x8e5b3a, 0xd98c3e, 0xf6eedb, 0xa8683e, 0xf6eedb, 0x7a4c34];
const ROOFS = [0x6d5b92, 0x4d6cab, 0x8c4b52, 0xa45b4a, 0x5b6784, 0x7a5a8e];
const GLASS = 0x5c80b4, FOUND = 0xb9aec4, DOOR = [0x5d7fb8, 0xc0503e, 0x3f7a5a, 0x8a5a3a];

type Paint = (y: number, n: THREE.Vector3) => number;   // how much darker at this height (painted shading), 0 = none

export function codeHouse(seed: number): THREE.BufferGeometry {
  let s = seed * 9301 + 49297; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pick = <T,>(l: T[]) => l[Math.floor(rnd() * l.length) % l.length];
  const wall = new THREE.Color(pick(WALLS)), trim = new THREE.Color(pick(TRIMS)), roof = new THREE.Color(pick(ROOFS));
  if (Math.abs(trim.getHSL({ h: 0, s: 0, l: 0 }).l - wall.getHSL({ h: 0, s: 0, l: 0 }).l) < 0.08) trim.set(0x8e5b3a);
  const fascia = new THREE.Color(0xf6eedb), shingle = roof.clone().offsetHSL(0, 0.02, 0.07), glass = new THREE.Color(GLASS), door = new THREE.Color(pick(DOOR));
  const parts: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, col: THREE.Color, paint?: Paint) => {
    const geo = g.index ? g.toNonIndexed() : g; if (geo !== g) g.dispose();
    geo.deleteAttribute('uv'); const p = geo.attributes.position, nrm = geo.attributes.normal, c = new Float32Array(p.count * 3), n = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(nrm, i); const k = 1 - (paint ? paint(p.getY(i), n) : 0); c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(geo);
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, col: THREE.Color, paint?: Paint, segY = 1, rx = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d, 1, segY, 1); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); put(g, col, paint);
  };

  const floors = rnd() < 0.78 ? 2 : 1, FH = 3.5, base = 0.6, W = 8.5 + rnd() * 2.5, D = 7.5 + rnd() * 2, top = base + floors * FH;
  const pitch = 0.62 + rnd() * 0.18, rise = (W / 2) * Math.tan(pitch);
  // painted shading on the walls: dark under the eaves, a soft shadow under the belly band, darker at the ground
  const band = base + FH;
  const wallPaint: Paint = (y) => {
    let k = 0; k += 0.3 * Math.max(0, 1 - (top - y) / 1.1);                          // under the eaves
    if (floors > 1 && y < band && y > band - 0.9) k += 0.2 * (1 - (band - y) / 0.9);  // under the belly band
    k += 0.18 * Math.max(0, 1 - (y - base) / 1.4);                                      // at the ground
    return Math.min(k, 0.4);
  };
  // the body: foundation, walls (cut in rows so the shading can follow the height), belly band, corner boards
  box(W + 0.3, base, D + 0.3, 0, base / 2, 0, new THREE.Color(FOUND), (y) => (y < 0.2 ? 0.15 : 0));
  box(W, floors * FH, D, 0, base + (floors * FH) / 2, 0, wall, wallPaint, floors * 8);
  if (floors > 1) box(W + 0.36, 0.42, D + 0.36, 0, band + 0.1, 0, trim, (y, n) => (n.y < -0.5 ? 0.35 : 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.42, floors * FH, 0.42, sx * (W / 2 - 0.1), base + (floors * FH) / 2, sz * (D / 2 - 0.1), trim, (y) => 0.25 * Math.max(0, 1 - (top - y) / 1.1));

  // the gable ends (front and back), the wall colour, a triangle on top of the box
  const tri = new THREE.Shape(); tri.moveTo(-W / 2, 0); tri.lineTo(W / 2, 0); tri.lineTo(0, rise); tri.closePath();
  for (const sz of [-1, 1]) { const g = new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: false }); g.translate(0, top, sz > 0 ? D / 2 - 0.3 : -D / 2); put(g, wall, (y) => 0.32 * Math.max(0, 1 - (top + rise - y) / 1.6) + 0.12 * Math.max(0, 1 - (y - top) / 0.6)); }
  // the roof: two thick slabs with an overhang, a cream fascia along the gable edges and the eaves
  const over = 0.75, slope = (W / 2 + over) / Math.cos(pitch), RT = 0.45, RD = D + 1.4;
  for (const sx of [-1, 1]) {
    const cx = (sx * (W / 2 + over)) / 2 + sx * Math.sin(pitch) * RT * 0.5, cy = top + rise - Math.tan(pitch) * ((W / 2 + over) / 2) + Math.cos(pitch) * RT * 0.5;
    box(slope, RT, RD, cx, cy, 0, roof, (_y, n) => (n.y < -0.3 ? 0.42 : 0), 1, 0, -sx * pitch);
    for (const sz of [-1, 1]) box(slope, RT + 0.12, 0.22, cx, cy - 0.04, sz * (RD / 2 + 0.06), fascia, (_y, n) => (n.y < -0.3 ? 0.3 : 0), 1, 0, -sx * pitch);
    box(0.24, 0.5, RD + 0.4, sx * (W / 2 + over - 0.05), top - Math.tan(pitch) * over + 0.05, 0, fascia, (_y, n) => (n.y < -0.3 ? 0.3 : 0));   // the eave board
    // a few chunky shingles, raised off the slab, a lighter tone, never too many
    const nS = 4 + Math.floor(rnd() * 4), up = new THREE.Vector3(sx * Math.sin(pitch), Math.cos(pitch), 0), along = new THREE.Vector3(sx * Math.cos(pitch), -Math.sin(pitch), 0);
    for (let i = 0; i < nS; i++) {
      const t = (0.15 + rnd() * 0.7) * slope - slope / 2, z = (rnd() - 0.5) * (RD - 1.6), w = 1.0 + rnd() * 0.5;
      const p = new THREE.Vector3(cx, cy, z).addScaledVector(along, t).addScaledVector(up, RT / 2 + 0.07);
      box(0.8, 0.16, w, p.x, p.y, p.z, rnd() < 0.5 ? shingle : roof.clone().offsetHSL(0, 0, -0.05), (_y, n) => (n.y < 0.2 ? 0.25 : 0), 1, 0, -sx * pitch);
    }
  }
  // a chimney on some
  if (rnd() < 0.5) { const cx = (rnd() < 0.5 ? -1 : 1) * W * 0.22, ch = top + rise * (1 - Math.abs(cx) / (W / 2)) + 1.2; box(1.1, ch - top, 1.1, cx, top + (ch - top) / 2, -D * 0.2, new THREE.Color(0xb2645a), (y) => 0.2 * Math.max(0, 1 - (ch - y) / 0.4)); box(1.4, 0.3, 1.4, cx, ch + 0.15, -D * 0.2, fascia); }

  // a window: a chunky frame, dark glass set in, a cross, a sill below. f = which face: +z front, +x / -x sides
  const win = (face: 'z' | 'x+' | 'x-', a: number, y: number, w = 1.5, h = 1.9) => {
    const fr = 0.3, out = 0.16;
    const P = (along: number, up: number, o: number, ww: number, hh: number, dd: number, col: THREE.Color, paint?: Paint) => {
      if (face === 'z') box(ww, hh, dd, along, up, D / 2 + o, col, paint);
      else { const sx = face === 'x+' ? 1 : -1; box(dd, hh, ww, sx * (W / 2 + o), up, -along * sx, col, paint); }
    };
    P(a, y, out / 2 - 0.02, w + fr * 2, h + fr * 2, out + 0.04, trim, (yy, n) => (n.y < -0.5 ? 0.3 : 0));
    P(a, y, out + 0.01, w, h, 0.04, glass, (yy) => 0.25 * Math.max(0, (yy - (y - h / 2)) / h));           // glass darker at the top, in the frame's shadow
    P(a, y, out + 0.04, 0.14, h, 0.04, trim); P(a, y + 0.1, out + 0.04, w, 0.14, 0.04, trim);           // the cross
    P(a, y - h / 2 - fr - 0.1, out + 0.1, w + fr * 2 + 0.4, 0.24, 0.42, trim, (yy, n) => (n.y < -0.5 ? 0.35 : 0));   // the sill
  };
  // front: a door with a little roof and steps on the ground floor, windows beside it, upstairs two windows
  const dx = (rnd() < 0.5 ? -1 : 1) * W * 0.22;
  box(1.5, 2.6, 0.2, dx, base + 1.3, D / 2 + 0.06, door, (y) => 0.2 * Math.max(0, 1 - (base + 2.6 - y) / 0.8));
  box(2.1, 2.95, 0.16, dx, base + 1.475, D / 2 + 0.02, trim);
  box(2.7, 0.3, 1.3, dx, base + 3.05, D / 2 + 0.6, roof, (_y, n) => (n.y < -0.5 ? 0.4 : 0)); box(2.8, 0.18, 1.36, dx, base + 2.9, D / 2 + 0.6, fascia, (_y, n) => (n.y < -0.5 ? 0.3 : 0));
  for (let i = 0; i < 2; i++) box(2.2 + (1 - i) * 0.4, 0.3, 0.6 + (1 - i) * 0.6, dx, 0.15 + i * 0.3, D / 2 + 0.55 + (1 - i) * 0.25, new THREE.Color(0xd8d0c4), (_y, n) => (n.y > 0.5 ? 0 : 0.18));
  win('z', -dx * 1.05, base + FH * 0.55);
  if (floors > 1) { win('z', -W * 0.24, band + FH * 0.55); win('z', W * 0.24, band + FH * 0.55); }
  // a round window in the gable on some, a square one on the others
  if (rnd() < 0.5) { const g = new THREE.CylinderGeometry(0.75, 0.75, 0.3, 20).rotateX(Math.PI / 2).translate(0, top + rise * 0.42, D / 2 + 0.05); put(g, trim); const gg = new THREE.CylinderGeometry(0.5, 0.5, 0.1, 20).rotateX(Math.PI / 2).translate(0, top + rise * 0.42, D / 2 + 0.21); put(gg, glass); }
  else if (rise > 2.4) win('z', 0, top + rise * 0.36, 1.0, 1.1);
  // the sides: two windows a floor
  for (const f of ['x+', 'x-'] as const) for (let k = 0; k < floors; k++) for (const a of [-0.24, 0.24]) win(f, a * D, base + k * FH + FH * 0.55, 1.4, 1.9);

  // a lower side wing on some (a garage or a sunroom), its own little gable
  if (rnd() < 0.45) {
    const sx = -Math.sign(dx) || 1, ww = 4.5 + rnd(), wd = D * 0.75, wh = FH + 0.2, wx = sx * (W / 2 + ww / 2), col = wall.clone().offsetHSL(0, 0, rnd() < 0.5 ? 0.04 : -0.04);
    box(ww, base, wd + 0.3, wx, base / 2, D / 2 - wd / 2, new THREE.Color(FOUND));
    box(ww, wh, wd, wx, base + wh / 2, D / 2 - wd / 2, col, (y) => 0.3 * Math.max(0, 1 - (base + wh - y) / 1) + 0.15 * Math.max(0, 1 - (y - base) / 1.2), 6);
    const r2 = (wd / 2) * 0.55, t2 = new THREE.Shape(); t2.moveTo(-wd / 2 - 0.5, 0); t2.lineTo(wd / 2 + 0.5, 0); t2.lineTo(0, r2); t2.closePath();
    const g = new THREE.ExtrudeGeometry(t2, { depth: ww + 0.6, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(wx - (ww + 0.6) / 2, base + wh, D / 2 - wd / 2); put(g, roof, (_y, n) => (n.y < -0.3 ? 0.4 : 0));
    box(ww * 0.62, 2.6, 0.14, wx, base + 1.3, D / 2 + 0.03, rnd() < 0.5 ? fascia : trim, (y) => ((Math.floor((y - base) / 0.65) % 2) ? 0.08 : 0));   // garage door, painted panels
  }
  const geo = mergeGeometries(parts)!; for (const p of parts) p.dispose();
  geo.computeBoundingBox(); const b = geo.boundingBox!; geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  return geo;
}

let mat: THREE.MeshStandardMaterial | null = null;
/** the shared look of the code houses: flat colour, a little soft sheen, no texture */
export const houseMat = () => (mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }));

// ---- trees, the mock-up way: a slender trunk, a cluster of big soft balls for the leaves, shaded darker underneath ----
const LEAF = [0x8cc65a, 0x6fb64e, 0xf2c65a, 0xf0a05a, 0xe88a8a, 0xf2b4c0, 0xb8d65a, 0xe8c84a];
/** a toy tree, about 10 tall. swing = a tire swing hangs off its lowest branch */
export function codeTree(seed: number, swing = false): THREE.BufferGeometry {
  let s = seed * 7717 + 3301; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const parts: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, col: THREE.Color, paint?: (p: THREE.Vector3, n: THREE.Vector3) => number) => {
    const geo = g.index ? g.toNonIndexed() : g; if (geo !== g) g.dispose(); geo.deleteAttribute('uv');
    const P = geo.attributes.position, N = geo.attributes.normal, c = new Float32Array(P.count * 3), p = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const k = 1 - (paint ? paint(p, n) : 0); c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(geo);
  };
  const bark = new THREE.Color(0x8a5a3c), leaf = new THREE.Color(LEAF[Math.floor(rnd() * LEAF.length) % LEAF.length]);
  const H = 4.2 + rnd() * 1.6, R = 2.4 + rnd() * 0.8;
  // the trunk: thin, a little taper, one or two short branches up into the balls
  put(new THREE.CylinderGeometry(0.2, 0.32, H + 1, 8).translate(0, (H + 1) / 2, 0), bark, (p) => 0.25 * Math.max(0, (p.y - H + 1.2) / 2));
  for (const a of [rnd() * 6.28, rnd() * 6.28]) { const b = new THREE.CylinderGeometry(0.1, 0.15, 2, 6).translate(0, 1, 0).rotateZ(0.7).rotateY(a).translate(0, H - 0.8, 0); put(b, bark); }
  // the balls: a big one up top, a ring of smaller ones round it, all shaded darker underneath (painted), lighter on top
  const balls: [number, number, number, number][] = [[0, H + R * 0.9, 0, R]];
  const n = 4 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rnd() * 0.5, r = R * (0.62 + rnd() * 0.2); balls.push([Math.cos(a) * R * 0.85, H + R * 0.45 + rnd() * R * 0.6, Math.sin(a) * R * 0.85, r]); }
  if (rnd() < 0.6) balls.push([(rnd() - 0.5) * R, H + R * 1.6, (rnd() - 0.5) * R, R * 0.65]);
  for (const [x, y, z, r] of balls) {
    const tone = leaf.clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.06);
    put(new THREE.IcosahedronGeometry(r, 3).translate(x, y, z), tone, (p, nn) => Math.max(0, -nn.y) * 0.32 + Math.max(0, (H + R * 0.4 - p.y) / R) * 0.12 - Math.max(0, nn.y) * 0.06);
  }
  if (swing) {   // a rope down from the low branch and a black tire on its side... the mock-up has one
    const bx = 1.6, rope = new THREE.Color(0xe8dcc0);
    put(new THREE.CylinderGeometry(0.05, 0.05, H - 2.2, 5).translate(bx, 1.4 + (H - 2.2) / 2, 0), rope);
    put(new THREE.TorusGeometry(0.62, 0.26, 10, 18).translate(bx, 1.05, 0), new THREE.Color(0x2c2c34), (_p, nn) => (nn.y < 0 ? 0.2 : 0));
  }
  const geo = mergeGeometries(parts)!; for (const p of parts) p.dispose();
  return geo;
}
