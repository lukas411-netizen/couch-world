// Round 8 (2026-12-02): ONE BIG ODD THING PER FLOOR. Each of the 27 floors has a landmark that goes by once, far back:
// something a house loses, grown to the size of a building. They are background only: greyed, hazed, behind every seat,
// never the shape of anything you can land on or pick up. Some of them do one small thing (the VCR blinks 12:00).
// Built from plain shapes like the other far things (looks.ts), in the order of FLOORS (solo.ts).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type G = THREE.Group;
const mats = new Map<string, THREE.Material>();
const grey = new THREE.Color(0x6a5a66);
// round 10: a landmark keeps this share of its own colour whatever the floor's light does, so it still reads on the dark walls
const LIFT = 0.42;
/** a far-away colour: the real colour pulled toward the haze. Landmarks keep a little more of themselves than the small far things. */
function M(c: number, glow = 0): THREE.Material {
  const k = c + ':' + glow; let m = mats.get(k);
  if (!m) {
    const col = new THREE.Color(c);
    m = glow ? new THREE.MeshBasicMaterial({ color: col.multiplyScalar(glow) }) : (() => { const c2 = col.lerp(grey, 0.4).multiplyScalar(0.62); return new THREE.MeshLambertMaterial({ color: c2, emissive: c2.clone().multiplyScalar(LIFT) }); })();
    mats.set(k, m);
  }
  return m;
}
const add = (g: THREE.Object3D, m: THREE.Mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
const box = (g: THREE.Object3D, c: number, w: number, h: number, d: number, x = 0, y = 0, z = 0, rz = 0) => add(g, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)), x, y, z, 0, 0, rz);
const cyl = (g: THREE.Object3D, c: number, rt: number, rb: number, h: number, x = 0, y = 0, z = 0, rx = 0, rz = 0, seg = 16) => add(g, new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c)), x, y, z, rx, 0, rz);
const sph = (g: THREE.Object3D, c: number, r: number, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = add(g, new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), M(c)), x, y, z); m.scale.set(sx, sy, sz); return m; };
const tor = (g: THREE.Object3D, c: number, r: number, t: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) => add(g, new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 24, arc), M(c)), x, y, z, rx, ry, rz);
const tube = (g: THREE.Object3D, c: number, pts: number[][], r: number, closed = false) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2] ?? 0)), closed), pts.length * 8, r, 6, closed), M(c)); g.add(m); return m; };
const flat = (g: THREE.Object3D, c: number, pts: number[][], depth: number, x = 0, y = 0, z = 0, rz = 0) => {
  const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); geo.translate(0, 0, -depth / 2);
  return add(g, new THREE.Mesh(geo, M(c)), x, y, z, 0, 0, rz);
};
/** words or a picture on a card: drawn bright, then dimmed like everything else back here */
const card = (g: THREE.Object3D, w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, x = 0, y = 0, z = 0, dim = 0.62) => {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.max(32, Math.round(256 * h / w));
  draw(cv.getContext('2d')!, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, color: new THREE.Color(dim, dim * 0.96, dim * 0.98) }));
  return add(g, m, x, y, z);
};
let haloT: THREE.Texture | null = null;
function haloTex() {
  if (!haloT) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d')!, g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); haloT = new THREE.CanvasTexture(cv); }
  return haloT;
}
const halo = (g: THREE.Object3D, c: number, r: number, op: number, x = 0, y = 0, z = -0.4) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ color: c, map: haloTex(), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); g.add(m); return m; };
const MARK = "'Permanent Marker','Comic Sans MS',cursive", SLAB = "'Alfa Slab One','Abril Fatface',Georgia,serif";

// ---------------------------------------------------------------- the 27
/** 0 Under the Cushions: the cushion's own zip, half undone */
function zipper() {
  const g = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const y = -5 + i * 0.4, open = Math.max(0, y - 0.6) * 0.3;
    for (const s of [-1, 1]) { box(g, 0xb89a50, 0.42, 0.2, 0.2, s * (0.1 + open) + (i % 2 ? 0.06 : -0.06) * (open ? 0 : 1), y, 0, s * -Math.atan(open ? 0.3 : 0)); }
  }
  for (const s of [-1, 1]) { flat(g, 0xb88a6a, [[0.25, -5.2], [0.8, -5.2], [0.8, 0.6], [0.8 + 1.45, 5.4], [0.25 + 1.45, 5.4], [0.25, 0.6]], 0.08, 0, 0, -0.1).scale.x = s; }
  box(g, 0xc8a85a, 1.0, 1.2, 0.36, 0, 0.6, 0.1);
  tor(g, 0xc8a85a, 0.34, 0.09, 0, -0.25, 0.25);
  box(g, 0xc8a85a, 0.42, 1.5, 0.1, 0.12, -1.2, 0.3, 0.12);
  g.rotation.z = 0.12;
  return g;
}
/** 1 The Crumb Layer: most of a cookie */
function cookie() {
  const g = new THREE.Group(), pts: number[][] = [];
  // round 17 (Luke: "the bite in the cookie in the background looks too jaggedly"): the bite is three round tooth-shaped
  // scoops out of the rim, drawn with plenty of points, so the edge is smooth curves meeting in two small cusps
  const BITES = [[0.42, 3.55, 1.05], [0.86, 3.5, 1.15], [1.3, 3.55, 1.0]];   // angle round the rim, how far out, how big
  for (let i = 0; i < 240; i++) {
    const a = i / 240 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let r = 3.4 + Math.sin(a * 7) * 0.06;
    for (const [ba, bd, br] of BITES) {
      const cx = Math.cos(ba) * bd, cy = Math.sin(ba) * bd, dc = dx * cx + dy * cy, disc = br * br - (cx * cx + cy * cy) + dc * dc;
      if (dc > 0 && disc > 0) r = Math.min(r, dc - Math.sqrt(disc));
    }
    pts.push([dx * r, dy * r]);
  }
  flat(g, 0xc89a5a, pts, 0.8);
  const chips = [[-1.6, 1.4], [-0.3, -1.9], [1.5, -1.2], [-2.1, -0.8], [0.2, 0.5], [-0.6, 2.4], [1.9, -2.3], [-1.2, -2.6], [2.5, -0.2]];
  for (const [x, y] of chips) sph(g, 0x4a2c20, 0.42, x, y, 0.4, 1, 1, 0.6);
  for (let i = 0; i < 6; i++) sph(g, 0xc89a5a, 0.16 + (i % 3) * 0.08, 3.0 + (i % 2) * 0.9, 1.2 - i * 0.75, 0.2 - i * 0.1);
  g.rotation.set(-0.25, 0.35, 0.3);
  return g;
}
/** 2 The Springs: a toy spring, walking down by itself */
function slinky() {
  const g = new THREE.Group();
  for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI; tor(g, i % 2 ? 0x8ab0b8 : 0xa8c8cc, 1.15, 0.075, Math.cos(a) * 3, Math.sin(a) * 3.4 - 1.2, 0, Math.PI / 2, 0, 0).rotation.set(Math.PI / 2, a + Math.PI / 2, 0, 'ZYX'); }
  box(g, 0x8a6a4a, 3.4, 0.5, 2.6, 3.2, -1.7, 0); box(g, 0x8a6a4a, 3.4, 0.5, 2.6, -3.2, -3.4, 0);
  box(g, 0x7a5a3e, 0.4, 2.2, 2.6, 1.7, -2.6, 0);
  return g;
}
/** 3 Sock Country: a washing line of odd socks */
function sockLine() {
  const g = new THREE.Group(), pts: number[][] = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([-6 + u * 12, 3 - Math.sin(u * Math.PI) * 1.1 + u * 0.9, 0]); }
  tube(g, 0xd8d0b8, pts, 0.045);
  const cols = [[0xc8544c, 0xe8e0d0], [0x4c74b8, 0xe8c85a], [0x5a9a70, 0xe8e0d0], [0xd89a4a, 0x7a4a6a], [0x8a6ab8, 0xe8e0d0]];
  cols.forEach(([a, b], i) => {
    const u = 0.14 + i * 0.18, s = new THREE.Group(); s.position.set(-6 + u * 12, 3 - Math.sin(u * Math.PI) * 1.1 + u * 0.9, 0); s.rotation.z = (i % 2 ? 1 : -1) * 0.07; s.name = 'sway' + i; s.userData.live = true;
    for (let k = 0; k < 4; k++) box(s, k % 2 ? a : b, 0.86, 0.55, 0.3, 0, -0.45 - k * 0.55, 0);
    box(s, a, 1.5, 0.8, 0.3, (i % 2 ? 0.32 : -0.32), -2.75, 0); sph(s, b, 0.42, (i % 2 ? 1.0 : -1.0), -2.75, 0, 1, 0.95, 0.4);
    box(s, 0xb89a6a, 0.16, 0.5, 0.2, 0, 0.05, 0.1);
    g.add(s);
  });
  g.userData.tick = (t: number) => { for (let i = 0; i < 5; i++) { const s = g.getObjectByName('sway' + i); if (s) s.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.09; } };
  return g;
}
/** 4 The Coin Seam: somebody's piggy bank */
function piggy() {
  const g = new THREE.Group(), P = 0xd89aa0, D = 0xb87a84;
  sph(g, P, 2.7, 0, 0, 0, 1.25, 1, 1);
  cyl(g, D, 0.85, 0.95, 0.9, 3.5, 0.1, 0, 0, Math.PI / 2); sph(g, 0x5a3440, 0.16, 3.97, 0.35, 0.3); sph(g, 0x5a3440, 0.16, 3.97, 0.35, -0.3);
  sph(g, 0x2a2024, 0.2, 2.5, 1.2, 1.5);
  for (const z of [-1, 1]) { const e = add(g, new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 4), M(D)), 1.7, 2.6, z * 1.0, 0, 0, -0.5); e.scale.z = 0.4; }
  for (const x of [-1.6, 1.6]) for (const z of [-1, 1]) cyl(g, D, 0.55, 0.45, 1.3, x, -2.5, z * 1.1);
  box(g, 0x3a2428, 1.5, 0.12, 0.3, -0.2, 2.68, 0);
  tor(g, D, 0.45, 0.12, -3.5, 0.6, 0, 0, Math.PI / 2, 0, Math.PI * 1.6);
  flat(g, 0xb8a060, [[0, 0], [1.3, 0], [1.3, 0.14], [0, 0.14]], 1.3, -0.85, 2.9, 0, 1.25);   // a coin that never went in: a plain disc on edge
  g.rotation.set(0.1, -0.5, -0.12);
  return g;
}
/** 5 The Lining: the good scissors */
function scissors() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); h.rotation.z = s * 0.3;
    flat(h, 0xa8acb4, [[-0.32, 0], [0.32, 0], [0.04, 6.2], [-0.04, 6.2]], 0.1, 0, 0, s * 0.06);
    box(h, 0xa8acb4, 0.34, 1.6, 0.1, 0, -0.8, s * 0.06);
    tor(h, 0xb8443c, 1.0, 0.24, s * -0.5, -2.5, s * 0.06).scale.set(0.8, 1.15, 1);
    g.add(h);
  }
  cyl(g, 0x6a6e76, 0.2, 0.2, 0.34, 0, 0, 0, Math.PI / 2);
  g.rotation.z = 2.6;
  return g;
}
/** 6 Channel 13: a television nobody turned off */
function oldTV() {
  const g = new THREE.Group();
  box(g, 0x7a5a3a, 6.4, 4.6, 2.6);
  box(g, 0x2a2a2e, 4.5, 3.7, 0.2, -0.75, 0, 1.3);
  const scr = add(g, new THREE.Mesh(new THREE.PlaneGeometry(4.0, 3.2), new THREE.MeshBasicMaterial({ color: 0x9ab8a8 })), -0.75, 0, 1.42);
  const bars = card(g, 4.0, 3.2, (c, W, H) => { c.fillStyle = '#8a9a92'; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 6) { c.fillStyle = `rgba(20,30,26,${0.15 + (y % 18 ? 0 : 0.2)})`; c.fillRect(0, y, W, 3); } c.fillStyle = '#1c2420'; c.font = `92px ${SLAB}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('13', W / 2, H / 2 + 6); }, -0.75, 0, 1.43, 1);
  (bars.material as THREE.MeshLambertMaterial).emissive = new THREE.Color(0x5a6a62);
  cyl(g, 0xc8b88a, 0.36, 0.36, 0.3, 2.45, 1.1, 1.35, Math.PI / 2); cyl(g, 0xc8b88a, 0.36, 0.36, 0.3, 2.45, 0.0, 1.35, Math.PI / 2);
  for (let i = 0; i < 5; i++) box(g, 0x3a2e22, 1.1, 0.07, 0.1, 2.45, -1.0 - i * 0.2, 1.32);
  for (const s of [-1, 1]) { cyl(g, 0x5a4028, 0.12, 0.2, 1.8, s * 2.5, -3.1, 0, 0, s * 0.25); cyl(g, 0x9a9ea6, 0.03, 0.05, 4.2, s * 1.1, 4.3, 0, 0, s * -0.45, 6); }
  sph(g, 0x3a3a40, 0.5, 0, 2.4, 0, 1, 0.6, 1);
  const gl = halo(g, 0xa8f0d0, 5.2, 0.16, -0.75, 0, 1.5);
  g.userData.tick = (t: number) => { const f = 0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 3.1) + (Math.sin(t * 0.7) > 0.96 ? 0.5 : 0); (scr.material as THREE.MeshBasicMaterial).color.setScalar(0.5 * f); (gl.material as THREE.MeshBasicMaterial).opacity = 0.13 * f; bars.position.y = Math.sin(t * 0.7) > 0.96 ? 0.12 : 0; };
  g.rotation.set(0, 0.35, -0.06);
  return g;
}
/** 7 The Back of the Couch: the tag */
function lawTag() {
  const g = new THREE.Group();
  const tg = new THREE.Group(); tg.position.y = 3.6; tg.userData.live = true; g.add(tg);
  box(tg, 0xd8d2c0, 4.4, 6.4, 0.06, 0, -3.4, 0);
  card(tg, 4.2, 6.2, (c, W, H) => {
    c.fillStyle = '#e8e2d0'; c.fillRect(0, 0, W, H); c.fillStyle = '#1c1a18'; c.textAlign = 'center';
    c.font = `34px ${SLAB}`; c.fillText('DO NOT', W / 2, 62); c.fillText('REMOVE', W / 2, 104);
    c.fillRect(22, 122, W - 44, 4);
    c.font = `17px ${SLAB}`; c.fillText('UNDER PENALTY OF LAW', W / 2, 156); c.fillText('THIS TAG', W / 2, 180);
    c.fillRect(22, 196, W - 44, 2);
    c.font = '13px monospace'; ['ALL NEW MATERIAL', 'consisting of', 'STUFFING 61%', 'CRUMBS 22%', 'PENNIES 9%', 'ONE REMOTE', 'OTHER: DO NOT ASK'].forEach((s, i) => c.fillText(s, W / 2, 226 + i * 20));
    c.font = `15px ${SLAB}`; c.fillText('REG. No. 0013', W / 2, H - 16);
  }, 0, -3.4, 0.04, 0.72);
  cyl(g, 0xd8d0b8, 0.04, 0.04, 2.4, 0, 4.8, 0, 0, 0, 5);
  g.userData.tick = (t: number) => { tg.rotation.z = Math.sin(t * 0.8) * 0.07; tg.rotation.y = Math.sin(t * 0.5) * 0.25; };
  return g;
}
/** 8 The Fold-Out Bed: a bear, one eye short */
function bear() {
  const g = new THREE.Group(), B = 0xa87a50, L = 0xd8b890;
  sph(g, B, 2.2, 0, -1.2, 0, 1, 1.1, 0.9); sph(g, L, 1.3, 0, -1.1, 1.3, 1, 1.1, 0.5);
  sph(g, B, 1.7, 0, 2.2, 0.1); sph(g, L, 0.75, 0, 1.8, 1.4, 1, 0.8, 0.8); sph(g, 0x2a2020, 0.24, 0, 2.05, 2.0);
  for (const s of [-1, 1]) { sph(g, B, 0.7, s * 1.35, 3.5, 0, 1, 1, 0.5); sph(g, L, 0.38, s * 1.35, 3.5, 0.25, 1, 1, 0.4); sph(g, B, 0.85, s * 2.3, -0.4, 0.5, 0.8, 1.6, 0.8).rotation.z = s * 0.5; sph(g, B, 0.95, s * 1.5, -3.2, 1.3, 0.9, 0.9, 1.5); sph(g, L, 0.55, s * 1.5, -3.2, 2.6, 1, 1, 0.3); }
  sph(g, 0x2a2020, 0.24, -0.65, 2.7, 1.5);
  box(g, 0x3a2a24, 0.5, 0.07, 0.07, 0.65, 2.7, 1.6, 0.8); box(g, 0x3a2a24, 0.5, 0.07, 0.07, 0.65, 2.7, 1.6, -0.8);   // where the other eye was: a stitched cross
  tube(g, 0xb8443c, [[-1.3, 0.75, 1.2], [0, 0.55, 1.75], [1.3, 0.75, 1.2]], 0.14);
  g.rotation.set(0.1, -0.35, 0.3);
  return g;
}
/** 9 Where the Light Stops: a flashlight, still on */
function flashlight() {
  const g = new THREE.Group();
  cyl(g, 0xb8443c, 0.75, 0.75, 4.6, 0, 0, 0, 0, Math.PI / 2); cyl(g, 0xd8dce4, 1.35, 0.78, 1.5, 3.0, 0, 0, 0, -Math.PI / 2); cyl(g, 0x6a6e76, 0.8, 0.8, 0.5, -2.5, 0, 0, 0, Math.PI / 2);
  box(g, 0x2a2a2e, 0.9, 0.24, 0.5, 0.4, 0.8, 0);
  const lens = add(g, new THREE.Mesh(new THREE.CircleGeometry(1.25, 24), new THREE.MeshBasicMaterial({ color: 0xfff0b8 })), 3.76, 0, 0, 0, Math.PI / 2, 0);
  const s = new THREE.Shape(); s.moveTo(0, 0.9); s.lineTo(24, 6.5); s.lineTo(24, -6.5); s.lineTo(0, -0.9);
  const geo = new THREE.ShapeGeometry(s), n = geo.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = Math.max(0, 1 - geo.attributes.position.getX(i) / 24); col.set([k, k * 0.92, k * 0.6], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const beam = add(g, new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })), 3.8, 0, 0);
  g.userData.tick = (t: number) => { const f = Math.sin(t * 0.9) > 0.93 ? 0.35 + 0.3 * Math.sin(t * 40) : 1; (beam.material as THREE.MeshBasicMaterial).opacity = 0.3 * f; (lens.material as THREE.MeshBasicMaterial).color.setScalar(0.45 + 0.55 * f); };
  g.userData.side = -1; g.rotation.z = 0.2;
  return g;
}
/** 10 The Stuffing: the bath duck, a long way from the bath */
function duck() {
  const g = new THREE.Group(), Y = 0xe8c85a;
  sph(g, Y, 2.5, 0, 0, 0, 1.25, 0.9, 1); sph(g, Y, 1.5, 1.7, 2.3, 0);
  add(g, new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.2, 5), M(Y)), -3.1, 1.0, 0, 0, 0, 0.9).scale.z = 0.5;
  sph(g, 0xd8763a, 0.7, 3.1, 2.05, 0, 1.2, 0.38, 0.9); sph(g, 0x2a2020, 0.2, 2.3, 2.85, 1.15);
  sph(g, 0xd8b84a, 1.5, -0.4, 0.2, 2.0, 1.2, 0.6, 0.3);
  for (let i = 0; i < 7; i++) sph(g, 0xe8e2d4, 1.1 + (i % 3) * 0.4, -3.6 + i * 1.2, -2.2 - (i % 2) * 0.5, 0.6 - (i % 3) * 0.6);
  g.rotation.set(0, -0.4, -0.08);
  g.userData.tick = (t: number) => { g.rotation.z = -0.08 + Math.sin(t * 0.7) * 0.05; };
  return g;
}
/** 11 The Lint Clouds: a toy boat, under sail */
function boat() {
  const g = new THREE.Group();
  flat(g, 0xb8443c, [[-3.2, 0], [3.6, 0], [2.6, -1.4], [-2.4, -1.4]], 1.7);
  box(g, 0xe8e0c8, 6.6, 0.22, 1.8, 0.2, 0.05, 0);
  cyl(g, 0x8a6a4a, 0.1, 0.12, 7, 0.2, 3.5, 0, 0, 0, 6);
  flat(g, 0xfffaf0, [[0.45, 0.6], [3.6, 0.6], [0.45, 6.6]], 0.05); flat(g, 0xf4ecdc, [[0, 1.0], [-2.6, 1.0], [0, 5.4]], 0.05);
  flat(g, 0x4c74b8, [[0.2, 6.6], [1.4, 6.95], [0.2, 7.3]], 0.05);
  for (let i = 0; i < 8; i++) sph(g, 0xb8b4c4, 1.2 + (i % 3) * 0.45, -4.4 + i * 1.25, -2.0 - (i % 2) * 0.5, 0.9 - (i % 3) * 0.7);
  g.userData.tick = (t: number) => { g.rotation.z = Math.sin(t * 0.8) * 0.07; g.position.y += Math.sin(t * 0.8 + 1) * 0.004; };
  g.rotation.y = 0.3;
  return g;
}
/** 12 The Loose Threads: the spool it all came off */
function spool() {
  const g = new THREE.Group();
  cyl(g, 0xc8a878, 2.1, 2.1, 0.4, 0, 2.2, 0); cyl(g, 0xc8a878, 2.1, 2.1, 0.4, 0, -2.2, 0); cyl(g, 0xb8443c, 1.5, 1.5, 4.0, 0, 0, 0);
  for (let i = 0; i < 9; i++) tor(g, 0x9a342c, 1.52, 0.05, 0, -1.8 + i * 0.45, 0, Math.PI / 2 + 0.05);
  cyl(g, 0x4a3424, 0.5, 0.5, 0.42, 0, 2.2, 0);
  const pts: number[][] = [[1.5, -1.6, 0.3]]; for (let i = 1; i <= 14; i++) pts.push([1.5 + i * 0.55 + Math.sin(i * 1.1) * 0.8, -1.6 - i * 0.55 + Math.cos(i * 0.9) * 0.7, Math.sin(i) * 0.4]);
  tube(g, 0xb8443c, pts, 0.07);
  const th = cyl(g, 0xa8acb4, 0.7, 0.95, 1.6, -3.6, -2.4, 0.5, 0, 0.5); void th; tor(g, 0x8a8e96, 0.95, 0.08, -3.22, -3.1, 0.5, Math.PI / 2, 0.5, 0);
  g.rotation.set(0.35, 0, -0.45);
  return g;
}
/** 13 The Old Coin Hoard: a shop till, drawer open, NO SALE */
function till() {
  const g = new THREE.Group(), B = 0x9a7a3a;
  box(g, B, 5.2, 2.2, 3.6, 0, -0.6, 0); box(g, 0x5a4428, 5.6, 0.9, 3.9, 0, -2.15, 0); box(g, 0x4a3820, 4.8, 0.7, 2.2, 0, -2.15, 2.3);
  flat(g, B, [[-1.8, 0], [1.8, 0], [1.8, 2.3], [-0.2, 2.3]], 5.2, 0, 0.5, 0).rotation.y = -Math.PI / 2;
  for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) cyl(g, k % 3 ? 0xe8e0c8 : 0x2a2a2e, 0.2, 0.2, 0.22, -1.9 + k * 0.76, 0.75 + r * 0.42, 1.55 - r * 0.42, 0.75, 0, 10);
  box(g, 0x2a2420, 3.6, 1.3, 0.6, 0, 3.4, -1.3);
  card(g, 3.3, 1.05, (c, W, H) => { c.fillStyle = '#e8e2d0'; c.fillRect(0, 0, W, H); c.fillStyle = '#8a2a24'; c.font = `50px ${SLAB}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NO SALE', W / 2, H / 2 + 3); }, 0, 3.4, -0.98, 0.7);
  cyl(g, 0x6a6e76, 0.09, 0.09, 1.6, 2.9, 0.2, 0, 0, 0, 6); sph(g, 0x2a2a2e, 0.26, 2.9, 1.0, 0);
  g.rotation.set(0.2, -0.5, 0.06);
  return g;
}
/** 14 The Upholstery Tacks: the tack hammer */
function hammer() {
  const g = new THREE.Group();
  cyl(g, 0xa8824e, 0.26, 0.34, 8, 0, -1, 0, 0, 0, 10);
  cyl(g, 0x7a5a34, 0.38, 0.36, 2.2, 0, -4.2, 0, 0, 0, 10);
  box(g, 0x7a7e86, 3.4, 0.9, 0.9, 0.2, 3.3, 0); cyl(g, 0x8a8e96, 0.6, 0.6, 0.5, 2.1, 3.3, 0, 0, Math.PI / 2);
  flat(g, 0x7a7e86, [[-1.5, 2.85], [-1.5, 3.75], [-3.0, 3.2], [-3.2, 2.5]], 0.9);
  g.rotation.z = -0.75;
  return g;
}
/** 15 The Draughty Gap: a pinwheel that has found the wind */
function pinwheel() {
  const g = new THREE.Group();
  cyl(g, 0xd8d0b8, 0.12, 0.12, 9.5, 0, -4.2, -0.3, 0, 0, 6);
  const w = new THREE.Group(); w.position.set(0, 0.4, 0); w.userData.live = true; g.add(w);
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = i * Math.PI / 2; flat(b, i % 2 ? 0x4c9a9a : 0xd8763a, [[0, 0], [3.0, 0], [1.5, 1.5]], 0.06); flat(b, i % 2 ? 0x8ac8c8 : 0xe8b08a, [[0, 0], [1.5, 1.5], [0, 3.0]], 0.06, 0, 0, -0.12); w.add(b); }
  sph(w, 0xe8e0c8, 0.3, 0, 0, 0.2);
  g.userData.tick = (t: number) => { w.rotation.z = -t * (2.2 + Math.sin(t * 0.5) * 1.2); };
  g.rotation.z = 0.12;
  return g;
}
/** 16 The Button Hollow: the pincushion */
function pincushion() {
  const g = new THREE.Group();
  sph(g, 0xb8443c, 3.0, 0, 0, 0, 1, 0.72, 1);
  for (let i = 0; i < 6; i++) tor(g, 0x8a2a24, 3.0, 0.05, 0, 0, 0, 0, i * Math.PI / 6, 0).scale.y = 0.72;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; add(g, new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.5, 4), M(0x5a8a50)), Math.cos(a) * 0.7, 2.05, Math.sin(a) * 0.7, Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25).scale.z = 0.3; }
  const heads = [0xe8e0c8, 0xe8c85a, 0x4c74b8, 0xe8e0c8, 0x5a9a70, 0xe8c85a, 0xe8e0c8];
  heads.forEach((c, i) => { const p = new THREE.Group(); p.rotation.set(0.25 + (i % 3) * 0.2, 0, -1.0 + i * 0.34); cyl(p, 0x9a9ea6, 0.03, 0.03, 3.2, 0, 3.2, 0, 0, 0, 5); sph(p, c, 0.24, 0, 4.9, 0); g.add(p); });
  tube(g, 0x5a8a50, [[1.8, 1.6, 0.8], [3.4, 1.8, 0.8], [4.4, 0.4, 0.8], [4.5, -1.2, 0.8]], 0.05);
  add(g, new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.3, 10), M(0xb8443c)), 4.5, -1.9, 0.8, Math.PI, 0, 0);
  g.rotation.set(0.25, 0, -0.15);
  return g;
}
/** 17 Halfway Up: somebody put up a sign */
function signpost() {
  const g = new THREE.Group();
  cyl(g, 0x8a6a4a, 0.22, 0.26, 11, 0, -1.5, 0, 0, 0, 8);
  const arrow = (y: number, dir: number, word: string, rz: number) => {
    const a = new THREE.Group(); a.position.set(dir * 0.4, y, 0.3); a.rotation.z = rz; g.add(a);
    flat(a, 0xd8c8a0, [[-2.6, -0.75], [2.0, -0.75], [3.0, 0], [2.0, 0.75], [-2.6, 0.75]], 0.16).scale.x = dir;
    card(a, 4.4, 1.2, (c, W, H) => { c.fillStyle = '#d8c8a0'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a2018'; c.font = `30px ${MARK}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, W / 2, H / 2 + 2, W - 16); }, dir * -0.35, 0, 0.1, 0.7);
  };
  arrow(3.2, 1, 'OUT 5,000 m', 0.07); arrow(1.2, -1, 'COUCH 5,000 m', 0.05);
  arrow(-0.9, 1, 'SNACKS ?', -0.12);
  return g;
}
/** 18 The Crumb Mountains: where the crumbs come from */
function toaster() {
  const g = new THREE.Group(), C = 0xb8bcc4;
  box(g, C, 5.0, 3.2, 2.6, 0, -0.6, 0); cyl(g, C, 1.3, 1.3, 5.0, 0, 1.0, 0, 0, Math.PI / 2, 20).scale.z = 1;
  box(g, 0x2a2a2e, 5.3, 0.4, 2.8, 0, -2.3, 0);
  for (const z of [-0.6, 0.6]) box(g, 0x2a2a2e, 3.6, 0.1, 0.42, 0, 2.31, z);
  const toast: THREE.Mesh[] = [];
  for (const z of [-0.6, 0.6]) { const t = flat(g, 0xc8965a, [[-1.5, -1.5], [1.5, -1.5], [1.5, 0.9], [1.1, 1.5], [-1.1, 1.5], [-1.5, 0.9]], 0.34, 0, 2.6, z); t.userData.live = true; toast.push(t); }
  box(g, 0x2a2a2e, 0.3, 0.5, 0.9, 2.65, 0.2, 0); box(g, 0x2a2a2e, 0.12, 1.8, 0.3, 2.55, -0.4, 0);
  tube(g, 0x2a2a2e, [[-2.5, -2.0, -0.8], [-3.6, -2.6, -0.6], [-4.2, -4.0, -0.3], [-3.4, -5.4, 0]], 0.09);
  g.userData.tick = (t: number) => { const u = (t % 5) / 5, y = u < 0.08 ? u / 0.08 : u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3); const hop = u < 0.2 ? Math.max(0, Math.sin(u / 0.2 * Math.PI)) * 0.7 : 0; toast.forEach((m) => (m.position.y = 1.2 + y * 1.4 + hop)); };
  g.rotation.set(0.3, -0.45, 0.05);
  return g;
}
/** 19 The Remote Graveyard: a video recorder. It is 12:00. It has always been 12:00. */
function vcr() {
  const g = new THREE.Group();
  box(g, 0x3a3a40, 7.2, 1.6, 4.0); box(g, 0x1c1c20, 3.2, 0.5, 0.1, -1.6, 0.25, 2.0); box(g, 0x1c1c20, 2.3, 0.6, 0.1, 2.0, 0.2, 2.0);
  const clock = card(g, 2.1, 0.5, (c, W, H) => { c.fillStyle = '#0c1410'; c.fillRect(0, 0, W, H); c.fillStyle = '#7affc8'; c.font = `bold ${H * 0.9}px monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('12:00', W / 2, H / 2 + 2); }, 2.0, 0.2, 2.07, 1);
  (clock.material as THREE.MeshLambertMaterial).emissive = new THREE.Color(0x3a7a60);
  const gl = halo(g, 0x7affc8, 2.4, 0.14, 2.0, 0.2, 2.1);
  for (let i = 0; i < 5; i++) box(g, 0x5a5a62, 0.42, 0.2, 0.1, -2.8 + i * 0.6, -0.45, 2.0);
  const remote = (x: number, y: number, rz: number, c: number) => { const r = new THREE.Group(); r.position.set(x, y, 0.4); r.rotation.set(-0.3, 0.2, rz); box(r, c, 1.0, 3.2, 0.36); for (let i = 0; i < 8; i++) sph(r, i ? 0x8a8e96 : 0xb8443c, 0.12, -0.22 + (i % 2) * 0.44, 1.2 - Math.floor(i / 2) * 0.5, 0.2); g.add(r); };
  remote(-1.8, 2.2, 0.5, 0x2a2a2e); remote(0.3, 1.5, 1.45, 0x4a4a52); remote(1.9, 2.3, -0.4, 0x8a7a5a); remote(-0.3, 3.3, -1.1, 0x2a2a2e);
  g.userData.tick = (t: number) => { const on = (t % 1.1) < 0.6; clock.visible = on; gl.visible = on; };
  g.rotation.set(0.3, -0.4, 0.07);
  return g;
}
/** 20 The Flickering Lamp: the lamp itself */
function floorLamp() {
  const g = new THREE.Group();
  cyl(g, 0x9a7a3a, 1.3, 1.5, 0.3, 0, -6, 0); cyl(g, 0x9a7a3a, 0.1, 0.1, 9.4, 0, -1.3, 0, 0, 0, 8);
  const sh = add(g, new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.3, 2.6, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xd8b070, side: THREE.DoubleSide })), 0, 4.2, 0);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; cyl(g, 0xb89a50, 0.04, 0.04, 0.5, Math.cos(a) * 2.3, 2.7, Math.sin(a) * 2.3, 0, 0, 4); }
  cyl(g, 0xc8b88a, 0.02, 0.02, 1.7, 0.7, 2.2, 0.8, 0, 0, 4); sph(g, 0xc8b88a, 0.1, 0.7, 1.3, 0.8);
  const gl = halo(g, 0xffc070, 6.5, 0.22, 0, 3.6, -0.6);
  g.userData.tick = (t: number) => { const f = Math.sin(t * 1.3) > 0.8 ? 0.3 + 0.5 * Math.abs(Math.sin(t * 31)) : 1; (sh.material as THREE.MeshBasicMaterial).color.setRGB(0.6 * f, 0.47 * f, 0.28 * f); (gl.material as THREE.MeshBasicMaterial).opacity = 0.2 * f; };
  g.rotation.z = -0.1;
  return g;
}
/** 21 The Fading Fabric: an old photograph. Of a couch. Of this couch. */
function portrait() {
  const g = new THREE.Group();
  const f = new THREE.Group(); f.position.y = 3.6; f.userData.live = true; g.add(f);
  box(f, 0x9a7a3a, 7.0, 5.4, 0.3, 0, -3.3, 0);
  card(f, 6.2, 4.6, (c, W, H) => {
    c.fillStyle = '#b8a888'; c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 22) { c.fillStyle = 'rgba(90,76,56,.18)'; c.fillRect(x, 0, 3, H * 0.7); }
    c.fillStyle = '#8a745a'; c.fillRect(0, H * 0.7, W, H * 0.3);
    c.fillStyle = '#9a6a48'; const r = (x: number, y: number, w: number, h: number, q: number) => { c.beginPath(); c.roundRect(x, y, w, h, q); c.fill(); };
    r(52, 78, 152, 62, 12); c.fillStyle = '#a87850'; r(40, 100, 30, 52, 9); r(186, 100, 30, 52, 9); c.fillStyle = '#b08058'; r(68, 112, 60, 30, 7); r(128, 112, 60, 30, 7);
    c.fillStyle = '#5a4634'; c.fillRect(54, 150, 6, 12); c.fillRect(196, 150, 6, 12);
    c.fillStyle = 'rgba(232,220,196,.35)'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#5a4634'; c.font = `15px ${MARK}`; c.textAlign = 'right'; c.fillText('1974', W - 12, H - 10);
  }, 0, -3.3, 0.17, 0.74);
  tube(g, 0x6a6e76, [[-2.2, 3.4, 0], [0, 5.0, 0], [2.2, 3.4, 0]], 0.03); sph(g, 0x6a6e76, 0.14, 0, 5.0, 0);
  f.rotation.z = 0.09;
  g.userData.tick = (t: number) => { f.rotation.z = 0.09 + Math.sin(t * 0.6) * 0.025; };
  return g;
}
/** 22 The Spring Forest: a pogo stick */
function pogo() {
  const g = new THREE.Group();
  cyl(g, 0xb8443c, 0.22, 0.22, 7, 0, 1.2, 0, 0, 0, 10); cyl(g, 0x9a9ea6, 0.14, 0.14, 3.6, 0, -3.6, 0, 0, 0, 8);
  cyl(g, 0x2a2a2e, 0.2, 0.2, 3.4, 0, 4.5, 0, 0, Math.PI / 2, 8); for (const s of [-1, 1]) cyl(g, 0x3a3a40, 0.3, 0.3, 0.9, s * 1.5, 4.5, 0, 0, Math.PI / 2, 10);
  box(g, 0x3a3a40, 3.0, 0.3, 0.9, 0, -2.2, 0);
  const pts: number[][] = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 12; pts.push([Math.cos(a) * 0.55, -2.4 - i * 0.045, Math.sin(a) * 0.55]); }
  tube(g, 0x9a9ea6, pts, 0.07);
  sph(g, 0x2a2a2e, 0.4, 0, -5.5, 0, 1, 0.8, 1);
  g.rotation.z = 0.42;
  return g;
}
/** 23 The Dust Storm: the vacuum. This is what the dust is running from. */
function vacuum() {
  const g = new THREE.Group();
  box(g, 0x6a3a40, 5.6, 1.5, 3.0, 0, -5.0, 0.6); box(g, 0x3a3a40, 5.9, 0.5, 3.2, 0, -5.9, 0.6);
  const bag = sph(g, 0x7a4448, 1.9, 0, -0.6, -0.4, 1, 1.9, 0.85); bag.userData.live = true;
  cyl(g, 0x9a9ea6, 0.14, 0.14, 7.5, 0, 2.2, -1.3, 0, 0, 8); tor(g, 0x2a2a2e, 0.6, 0.15, 0, 6.4, -1.3).scale.set(0.8, 1.2, 1);
  box(g, 0x2a2a2e, 1.6, 0.5, 0.5, 0, -3.9, 0.3);
  const lamp = add(g, new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), new THREE.MeshBasicMaterial({ color: 0xffe8a8 })), 0, -4.8, 2.12);
  const gl = halo(g, 0xffe0a0, 3.6, 0.2, 0, -4.8, 2.2);
  card(g, 1.5, 0.9, (c, W, H) => { c.fillStyle = '#d8d0b8'; c.fillRect(0, 0, W, H); c.fillStyle = '#6a2a30'; c.font = `60px ${SLAB}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1974', W / 2, H / 2 + 4); }, 0, 0.6, 1.25, 0.6);
  tube(g, 0x2a2a2e, [[1.2, 4.0, -1.3], [2.6, 2.0, -1], [2.0, -1.0, -0.8], [3.2, -3.4, -0.4], [2.7, -5.2, 0]], 0.07);
  g.userData.tick = (t: number) => { bag.scale.set(1 + Math.sin(t * 2.2) * 0.05, 1.9, 0.85 + Math.sin(t * 2.2) * 0.05); const f = 0.85 + 0.15 * Math.sin(t * 17); (lamp.material as THREE.MeshBasicMaterial).color.setRGB(f, f * 0.9, f * 0.66); (gl.material as THREE.MeshBasicMaterial).opacity = 0.18 * f; g.position.x += Math.sin(t * 0.45) * 0.003; };
  g.rotation.set(0.12, 0.3, 0.05);
  return g;
}
/** 24 The Seam: the safety pin that is holding it all shut */
function safetyPin() {
  const g = new THREE.Group();
  tube(g, 0xa8acb4, [[-0.9, 4.3, 0], [-1.0, 0, 0], [-0.9, -4.2, 0], [-0.5, -5.0, 0.3], [0, -4.6, 0.5], [0.3, -5.0, 0], [0.8, -4.2, -0.2], [1.0, 0, 0], [0.9, 4.6, 0]], 0.13);
  const cap = sph(g, 0x9a9ea6, 1.0, -0.2, 4.9, 0, 1.25, 0.85, 0.5); void cap;
  for (let i = 0; i < 7; i++) { box(g, 0xb8443c, 0.9, 0.1, 0.1, -2.6, -3.6 + i * 1.2, -0.3, 0.5); box(g, 0xb8443c, 0.9, 0.1, 0.1, 2.6, -3.6 + i * 1.2, -0.3, -0.5); }
  g.rotation.z = Math.PI / 2 + 0.2;
  return g;
}
/** 25 The Last Cushion: the good cushion nobody is allowed to sit on */
function goodCushion() {
  const g = new THREE.Group(), s = new THREE.Shape(), R = 3.0, q = 0.9;
  s.moveTo(-R + q, -R); s.quadraticCurveTo(0, -R + 0.35, R - q, -R); s.quadraticCurveTo(R, -R, R, -R + q); s.quadraticCurveTo(R - 0.35, 0, R, R - q); s.quadraticCurveTo(R, R, R - q, R); s.quadraticCurveTo(0, R - 0.35, -R + q, R); s.quadraticCurveTo(-R, R, -R, R - q); s.quadraticCurveTo(-R + 0.35, 0, -R, -R + q); s.quadraticCurveTo(-R, -R, -R + q, -R);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.45, bevelSegments: 5 }); geo.translate(0, 0, -0.25);
  g.add(new THREE.Mesh(geo, M(0xc8a868)));
  card(g, 4.6, 4.6, (c, W, H) => {
    c.fillStyle = '#c8a868'; c.fillRect(0, 0, W, H); c.strokeStyle = '#8a3a34'; c.lineWidth = 4; c.setLineDash([7, 5]); c.strokeRect(14, 14, W - 28, H - 28); c.setLineDash([]);
    c.fillStyle = '#8a3a34'; c.textAlign = 'center'; c.font = `40px ${SLAB}`; c.fillText('HOME', W / 2, 92); c.font = `24px ${SLAB}`; c.fillText('sweet', W / 2, 132); c.font = `40px ${SLAB}`; c.fillText('HOME', W / 2, 184);
    c.fillStyle = '#5a7a58'; for (const x of [44, W - 44]) for (const y of [44, H - 44]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
  }, 0, 0, 0.87, 0.66);
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cyl(g, 0x8a3a34, 0.08, 0.3, 1.3, x * 3.45, y * 3.45 - 0.5, 0, 0, 0, 8); sph(g, 0x8a3a34, 0.24, x * 3.3, y * 3.3, 0); }
  g.rotation.set(-0.15, 0.3, -0.2);
  return g;
}
/** 26 The Way Out: the same cardboard, the same marker, the other way round */
function outSign() {
  const g = new THREE.Group();
  cyl(g, 0x8a6a4a, 0.14, 0.14, 8, 0, -4.6, -0.1, 0, 0, 6);
  box(g, 0xb89a6a, 6.0, 4.2, 0.12);
  card(g, 5.9, 4.1, (c, W, H) => {
    c.fillStyle = '#c4a26a'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(90,60,25,.25)'; c.lineWidth = 1; for (let y = 6; y < H; y += 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.fillStyle = '#17120e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `62px ${MARK}`; c.fillText('HOME', W / 2 - 30, 70);
    c.font = `30px ${MARK}`; c.fillText('nearly', W / 2 + 26, 136);
    c.lineWidth = 9; c.strokeStyle = '#17120e'; c.lineCap = 'round'; c.beginPath(); c.moveTo(W - 34, 96); c.lineTo(W - 34, 30); c.moveTo(W - 52, 50); c.lineTo(W - 34, 28); c.lineTo(W - 16, 50); c.stroke();
  }, 0, 0, 0.07, 0.8);
  box(g, 0xd8d0b8, 1.2, 0.4, 0.14, 0, -2.0, 0.02, 0.1);
  g.rotation.z = -0.06;
  return g;
}

const MAKERS: (() => G)[] = [zipper, cookie, slinky, sockLine, piggy, scissors, oldTV, lawTag, bear, flashlight, duck, boat, spool, till, hammer, pinwheel, pincushion, signpost, toaster, vcr, floorLamp, portrait, pogo, vacuum, safetyPin, goodCushion, outSign];

/** Tablets: a landmark is dozens of little shapes, and every one is a separate draw. Everything that never moves by
 *  itself is welded into one mesh per colour, so a landmark costs a handful of draws instead of fifty. */
function bake(g: G) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), by = new Map<THREE.Material, THREE.BufferGeometry[]>(), gone: THREE.Mesh[] = [];
  const shared = new Set(mats.values());
  g.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !shared.has(m.material as THREE.Material)) return;
    for (let p: THREE.Object3D | null = m; p && p !== g; p = p.parent) if (p.userData.live) return;
    const mx = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    geo.applyMatrix4(mx);
    if (mx.determinant() < 0) { const a = geo.attributes.position.array as Float32Array, n = geo.attributes.normal.array as Float32Array; for (const arr of [a, n]) for (let i = 0; i < arr.length; i += 9) for (let k = 0; k < 3; k++) { const t = arr[i + 3 + k]; arr[i + 3 + k] = arr[i + 6 + k]; arr[i + 6 + k] = t; } }
    const list = by.get(m.material as THREE.Material) ?? []; list.push(geo); by.set(m.material as THREE.Material, list); gone.push(m);
  });
  for (const m of gone) { m.parent?.remove(m); m.geometry.dispose(); }
  for (const [mat, list] of by) { const geo = mergeGeometries(list); for (const l of list) l.dispose(); if (geo) g.add(new THREE.Mesh(geo, mat)); }
  return g;
}
export const LANDMARKS: (() => G)[] = MAKERS.map((f) => () => bake(f()));

/** free what a landmark made for itself (the shared colours stay) */
export function dropLandmark(o: THREE.Object3D) {
  const shared = new Set(mats.values());
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const mat = m.material as THREE.Material & { map?: THREE.Texture | null }; if (!shared.has(mat)) { if (mat.map && mat.map !== haloT) mat.map.dispose(); mat.dispose(); } });
}

// ---------------------------------------------------------------- the light coming down the last floor
/** shafts of warm light from above, for The Way Out: a fan of soft additive slats that follow the camera */
export function makeShafts() {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const c = cv.getContext('2d')!, gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.55, 'rgba(255,220,160,.35)'); gr.addColorStop(1, 'rgba(255,210,150,0)');
  c.fillStyle = gr; c.fillRect(0, 0, 64, 256);
  const side = c.createLinearGradient(0, 0, 64, 0); side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.5, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = side; c.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const slats: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const geo = new THREE.PlaneGeometry(0.9 + (i % 3) * 0.7, 30); geo.translate(0, -15, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.position.set(-5.4 + i * 1.8 + (i % 2) * 0.5, 0, -6 - (i % 3) * 3); m.userData.rz = -0.16 + i * 0.05; m.renderOrder = -5;
    slats.push(m); g.add(m);
  }
  const top = new THREE.Mesh(new THREE.PlaneGeometry(60, 14), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  (top.material as THREE.MeshBasicMaterial).map = (() => { const c2 = document.createElement('canvas'); c2.width = 8; c2.height = 128; const x = c2.getContext('2d')!, q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,240,200,1)'); q.addColorStop(1, 'rgba(255,220,160,0)'); x.fillStyle = q; x.fillRect(0, 0, 8, 128); const tt = new THREE.CanvasTexture(c2); tt.colorSpace = THREE.SRGBColorSpace; return tt; })();
  top.position.set(0, -7, -12); top.renderOrder = -5; g.add(top);
  g.visible = false;
  /** k 0..1 = how near the top; topY = where the top of the picture is */
  const set = (k: number, topY: number, x: number, time: number) => {
    g.visible = k > 0.002; if (!g.visible) return;
    g.position.set(x * 0.3, topY + 2, 0);
    slats.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = k * (0.34 + 0.14 * Math.sin(time * 0.5 + i * 1.7)); m.rotation.z = m.userData.rz + Math.sin(time * 0.23 + i) * 0.025; });
    (top.material as THREE.MeshBasicMaterial).opacity = k * k * 0.28;
  };
  return { group: g, set };
}
