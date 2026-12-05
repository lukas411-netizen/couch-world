// Everything else that ends up down a couch: popcorn, cutlery, a comb, the old remote, the one
// card missing from every deck, a TV dinner that is still warm, and the things that have been
// down here long enough to start moving on their own. Each one has a job in the climb.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Hazard, Platform, PType } from './world';
import { fabric } from './couch';
import { coinMesh } from './coins';
import { BUILD_NEW, NEW_LOOKS, updateNew, zipperMesh } from './newthings';
import type { NewLook } from './newthings';

const TOP = 0.17, D = 0.9, TILT = 0.5;
const std = (c: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...extra });
const flat = (c: number, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 });
const lit = (c: number, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
function ctex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const rbx = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
/** lazily built, shared: geometry and textures are made the first time a thing appears */
function once<T>(f: () => T) { let v: T | undefined; return () => (v ??= f()); }

const steel = std(0xdde3ec, { metalness: 0.85, roughness: 0.26, emissive: 0x3a4250, emissiveIntensity: 0.55 });
const steelDark = std(0x9aa4b2, { metalness: 0.8, roughness: 0.35, emissive: 0x20262e, emissiveIntensity: 0.5 });
const brassM = std(0xf0c060, { metalness: 0.8, roughness: 0.3, emissive: 0x5a3a00, emissiveIntensity: 0.4 });
const WHITE = flat(0xffffff), BLACK = flat(0x14101a), CREAM = flat(0xfff3c4);
const ICO = new THREE.IcosahedronGeometry(1, 1);
const BALL = new THREE.SphereGeometry(1, 14, 10);

export type Look = 'kernel' | 'puff' | 'fork' | 'spoon' | 'remote' | 'tray' | 'book' | 'card' | 'bunny' | 'breath' | NewLook;

// ------------------------------------------------------------------ popcorn kernel
const kernelG = once(() => {
  const g = new THREE.SphereGeometry(1, 18, 12);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = v.x > 0 ? 1 - v.x * 0.5 : 1; p.setXYZ(i, v.x * (v.x > 0 ? 1.3 : 1), v.y * k, v.z * k); }
  g.computeVertexNormals(); return g;
});
const kernelM = std(0xf6b62e, { roughness: 0.3, emissive: 0x7a4200, emissiveIntensity: 0.45 });
const popM = std(0xfff6dc, { roughness: 0.95, emissive: 0x6a6048, emissiveIntensity: 0.5 });
function kernel(p: Platform) {
  const flip = Math.random() < 0.5 ? -1 : 1;
  const k = new THREE.Mesh(kernelG(), kernelM); k.scale.set(0.36 * flip, 0.26, 0.3); k.position.set(-0.05 * flip, TOP - 0.26, 0); k.rotation.z = flip * 0.08;
  const tip = new THREE.Mesh(BALL, popM); tip.scale.setScalar(0.07); tip.position.set(0.4 * flip, TOP - 0.24, 0);
  const kg = new THREE.Group(); kg.add(k, tip);
  const pop = new THREE.Group();
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(ICO, i === 5 ? kernelM : popM); const a = i * 1.25; b.scale.setScalar(i === 5 ? 0.12 : 0.2 + (i % 3) * 0.04); b.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.16 + (i === 5 ? -0.12 : 0), (i % 2 ? 0.12 : -0.1)); pop.add(b); }
  pop.visible = false;
  p.group.add(kg, pop); p.body = kg;
  p.parts = { k: kg, pop };
  p.pieces = [{ m: pop, vx: 0, vy: 0, vr: 0 }];
}
/** the kernel goes off under her: it is popcorn now, and it is leaving */
export function popKernel(p: Platform) {
  if (p.broken || !p.parts) return;
  p.broken = true; p.act = 0;
  p.parts.k.visible = false; p.parts.pop.visible = true;
  for (const pc of p.pieces!) { pc.vx = (Math.random() - 0.5) * 4; pc.vy = 6 + Math.random() * 2; pc.vr = (Math.random() - 0.5) * 9; }
}

// ------------------------------------------------------------------ stale cheese puff (a worn seat that gives way)
const puffG = once(() => {
  const g = new THREE.CapsuleGeometry(0.17, 0.3, 4, 12); g.rotateZ(Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + Math.sin(v.x * 31) * Math.sin(v.y * 37 + v.z * 29) * 0.09; p.setXYZ(i, v.x, v.y * n, v.z * n); }
  g.computeVertexNormals(); return g;
});
const puffM = std(0xff9420, { roughness: 0.95, emissive: 0x8a3800, emissiveIntensity: 0.45 });
const puffDust = std(0xffc060, { roughness: 1, emissive: 0x7a4000, emissiveIntensity: 0.4 });
function puff(p: Platform, w: number) {
  p.pieces = [];
  const n = 3, pw = w / n;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(puffG(), puffM); m.scale.set((pw + 0.04) / 0.64, 1, 1.5);
    m.position.set(-w / 2 + pw * (i + 0.5), i === 1 ? 0.03 : -0.01, 0); m.rotation.z = (i - 1) * -0.16;
    for (let k = 0; k < 2; k++) { const s = new THREE.Mesh(ICO, puffDust); s.scale.setScalar(0.035); s.position.set((Math.random() - 0.5) * 0.3, 0.15, (Math.random() - 0.5) * 0.3); m.add(s); }
    p.group.add(m); p.pieces.push({ m, vx: 0, vy: 0, vr: 0 });
  }
}

// ------------------------------------------------------------------ round 17: a fresh cheese puff (a pickup); round 18: a cheese ball
// Luke: "we also need cheese puffs". A fresh one, curly and bright, hangs in the air now and then. Grab it for a few
// big cheesy bounces. (The stale one above is the seat that gives way.)
const curlG = once(() => {
  const g = new THREE.SphereGeometry(1, 30, 26);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const t = Math.abs(v.y); v.set(v.x * 0.17 * (1 - t * t * 0.25), v.y * 0.5, v.z * 0.17 * (1 - t * t * 0.25));   // a fat sausage
    // knobbly all over, like the real thing
    const n = 1 + Math.sin(v.y * 17 + v.x * 9) * Math.sin(v.z * 15 + v.y * 6) * 0.12 + Math.sin(v.y * 41 + v.z * 23) * 0.05;
    const a = v.y * 2.5, r = 0.4 - v.x * n;   // bent round into a lazy C
    p.setXYZ(i, Math.cos(a) * r - 0.4, Math.sin(a) * r, v.z * n);
  }
  g.computeVertexNormals(); return g;
});
// round 18 (Luke: "round like a cheese ball and like fluorescent orange"): a ball now, lit from inside so it shows on any floor.
const ballG = once(() => {
  const g = new THREE.SphereGeometry(0.3, 36, 28);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // a little knobbly, like the real thing, but still plainly a ball
    const n = 1 + Math.sin(v.y * 31 + v.x * 23) * Math.sin(v.z * 27 + v.y * 19) * 0.035 + Math.sin(v.x * 53 + v.z * 47) * 0.012;
    p.setXYZ(i, v.x * n, v.y * n, v.z * n);
  }
  g.computeVertexNormals(); return g;
});
const freshM = std(0xff6a00, { roughness: 0.85, emissive: 0xff4a00, emissiveIntensity: 0.85 });
const ballDust = std(0xffa53a, { roughness: 1, emissive: 0xff6a00, emissiveIntensity: 0.6 });
export function freshPuff() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(ballG(), freshM); g.add(m);
  for (let k = 0; k < 7; k++) {
    const s = new THREE.Mesh(ICO, ballDust); s.scale.setScalar(0.018 + (k % 3) * 0.006);
    const a = k * 2.4, r = 0.4 + (k % 3) * 0.05; s.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.8 - 0.05, 0.1 + (k % 2) * 0.1); g.add(s);
  }
  return g;
}

// ------------------------------------------------------------------ the fork: a springy diving board
// Drawn as a real dinner fork seen from above: a rounded handle, a slim neck that flares into the head, four tines with
// rounded tips that curve up a little at the end, every edge bevelled so the steel catches the light like the spoon's.
const forkG = once(() => {
  const cache = new Map<string, THREE.BufferGeometry>();
  return (w: number, side: number, handle = 3.4) => {
    const key = `${w.toFixed(2)}|${side}|${handle}`;
    let g = cache.get(key); if (g) return g;
    const L = w + 1.6, TL = 0.78, HB = L - TL, NK = HB - 0.62;     // tip, base of the tines, narrowest point of the neck
    const sh = new THREE.Shape();
    const hw = (x: number) => x < 0 ? 0.15 - 0.03 * (-x / handle) : 0.12 - 0.045 * Math.min(1, x / NK);   // half widths
    // top edge from the handle end to the head
    sh.moveTo(-handle, 0);
    sh.quadraticCurveTo(-handle, 0.13, -handle + 0.14, 0.13);
    for (let i = 0; i <= 8; i++) { const x = -handle + 0.14 + (NK + handle - 0.14) * i / 8; sh.lineTo(x, hw(x)); }
    sh.bezierCurveTo(NK + 0.3, 0.075, HB - 0.18, 0.37, HB, 0.38);
    // the four tines, outer edge first, with three slots between them
    const tw = 0.1, gap = (0.76 - 4 * tw) / 3;
    for (let t = 0; t < 4; t++) {
      const zo = 0.38 - t * (tw + gap), zi = zo - tw;
      if (t === 0) sh.lineTo(L - 0.1, zo); else { sh.lineTo(HB + 0.08, zo); sh.lineTo(L - 0.1, zo); }
      sh.quadraticCurveTo(L + 0.01, zo - tw * 0.05, L, (zo + zi) / 2);
      sh.quadraticCurveTo(L + 0.01, zi + tw * 0.05, L - 0.1, zi);
      if (t < 3) { sh.lineTo(HB + 0.08, zi); sh.quadraticCurveTo(HB + 0.02, zi - gap / 2, HB + 0.08, zi - gap); }
    }
    sh.bezierCurveTo(HB - 0.18, -0.37, NK + 0.3, -0.075, NK, -hw(NK));
    for (let i = 8; i >= 0; i--) { const x = -handle + 0.14 + (NK + handle - 0.14) * i / 8; sh.lineTo(x, -hw(x)); }
    sh.quadraticCurveTo(-handle, -0.13, -handle, 0);
    g = new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.01, bevelSegments: 2, curveSegments: 6 });
    g.rotateX(Math.PI / 2); g.translate(0, 0.03, 0);
    // a real fork bends: the neck dips a touch and the tines curve up at the end
    const P = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), u = (x - (HB - 0.9)) / (L - HB + 0.9);
      if (u > 0) P.setY(i, P.getY(i) + 0.13 * u * u - (u < 0.5 ? 0.025 * Math.sin(u * Math.PI * 2) : 0));
    }
    if (side > 0) { g.scale(-1, 1, 1); const idx = g.index; if (idx) { const a = idx.array as Uint16Array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } } else { /* non-indexed: flip winding */ const pos = g.attributes.position.array as Float32Array; const nrm = g.attributes.normal.array as Float32Array; const uv = g.attributes.uv?.array as Float32Array | undefined;
      for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + k]; pos[i + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; const n = nrm[i + k]; nrm[i + k] = nrm[i + 6 + k]; nrm[i + 6 + k] = n; }
      if (uv) for (let i = 0; i < uv.length; i += 6) for (let k = 0; k < 2; k++) { const t = uv[i + k]; uv[i + k] = uv[i + 4 + k]; uv[i + 4 + k] = t; } } }
    g.computeVertexNormals();
    cache.set(key, g); return g;
  };
});
function fork(p: Platform, w: number, _ci: number, side: number) {
  const piv = new THREE.Group(); piv.position.set(side * (w / 2 + 1.6), TOP - 0.03, 0);
  const m = new THREE.Mesh(forkG()(w, side), steel); m.rotation.x = TILT;
  piv.add(m); p.group.add(piv); p.body = piv; p.parts = { piv };
}

// ------------------------------------------------------------------ the spoon: balanced on a thimble, it flings whoever lands in the bowl
const bowlG = once(() => { const g = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58); return g; });
function spoon(p: Platform, _w: number, _ci: number, dir: number) {
  const PX = dir * 1.15;
  const th = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.4, 14), brassM); th.position.set(PX, TOP - 0.3, 0);
  for (let i = 0; i < 3; i++) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.19 - i * 0.015, 0.012, 5, 16), steelDark); band.rotation.x = Math.PI / 2; band.position.set(PX, TOP - 0.44 + i * 0.1, 0); p.group.add(band); }
  const arm = new THREE.Group(); arm.position.set(PX, TOP - 0.08, 0);
  const tilt = new THREE.Group(); tilt.rotation.x = TILT * 0.8; arm.add(tilt);
  const bowl = new THREE.Mesh(bowlG(), steel); bowl.scale.set(0.52, 0.34, 0.42); bowl.position.set(-PX, 0.2, 0);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(1, 24), steelDark); inner.rotation.x = -Math.PI / 2; inner.scale.set(0.5, 0.4, 1); inner.position.set(-PX, 0.145, 0);
  const handle = new THREE.Mesh(box(1.75, 0.05, 0.13, -dir * 0.02), steel);
  const end = new THREE.Mesh(rbx(0.6, 0.05, 0.22, 0.02), steel); end.position.x = dir * 1.0;
  tilt.add(bowl, inner, handle, end);
  p.group.add(th, arm); p.body = arm; p.parts = { arm };
}
/** a whole fork, short in the handle, for the Book's picture */
export function forkPic() { const m = new THREE.Mesh(forkG()(0.6, 1, 0.5), steel); m.rotation.set(0.9, 0, 0.5); const g = new THREE.Group(); g.add(m); return g; }
/** how far the bowl has dipped (world units) a moment after she landed in it */
export const SPOON_HOLD = 0.22;
export function spoonDip(act: number) { return act < SPOON_HOLD ? 0.24 * Math.sin(act / SPOON_HOLD * Math.PI / 2) : 0; }

// ------------------------------------------------------------------ the old remote
const remoteTex = once(() => ctex(384, 128, (g) => {
  g.fillStyle = '#2a2a32'; g.fillRect(0, 0, 384, 128);
  g.fillStyle = '#ff3a4a'; g.beginPath(); g.arc(34, 64, 17, 0, 7); g.fill();
  g.font = "800 15px 'Nunito', Arial, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x = 70 + c * 36, y = 18 + r * 34; g.fillStyle = '#8c8c98'; g.beginPath(); (g as any).roundRect?.(x, y, 28, 24, 6); g.fill();
    g.fillStyle = '#1c1c22'; g.fillText(String((r * 4 + c + 1) % 10), x + 14, y + 13);
  }
  g.strokeStyle = '#a8a8b4'; g.lineWidth = 9; g.beginPath(); g.arc(262, 64, 34, 0, 7); g.stroke();
  g.fillStyle = '#c8c8d2'; g.beginPath(); g.arc(262, 64, 13, 0, 7); g.fill();
  ['#ff5a5a', '#5ad06a', '#ffd23f', '#4a9aff'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); (g as any).roundRect?.(318 + (i % 2) * 30, 30 + Math.floor(i / 2) * 40, 22, 26, 7); g.fill(); });
}));
const remoteBody = std(0x30303a, { roughness: 0.45, emissive: 0x14141c, emissiveIntensity: 0.8 });
const ledM = () => new THREE.MeshBasicMaterial({ color: 0x5a1018 });
function remote(p: Platform, w: number) {
  const tilt = new THREE.Group(); tilt.rotation.x = TILT; tilt.position.y = TOP - 0.13;
  tilt.add(new THREE.Mesh(rbx(w, 0.26, 0.78, 0.09), remoteBody));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.16, 0.66), new THREE.MeshBasicMaterial({ map: remoteTex() })); top.rotation.x = -Math.PI / 2; top.position.y = 0.132; tilt.add(top);
  const led = new THREE.Mesh(BALL, ledM()); led.scale.setScalar(0.06); led.position.set(-w / 2 + 0.02, 0.02, 0.36); tilt.add(led);
  p.group.add(tilt); p.body = tilt; p.parts = { led };
}

// ------------------------------------------------------------------ TV dinner, 1974, still warm
const trayTex = once(() => ctex(384, 128, (g) => {
  g.fillStyle = '#c9ced6'; g.fillRect(0, 0, 384, 128);
  const well = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = '#9aa2ae'; g.beginPath(); (g as any).roundRect?.(x - 3, y - 3, w + 6, h + 6, 12); g.fill(); g.fillStyle = c; g.beginPath(); (g as any).roundRect?.(x, y, w, h, 10); g.fill(); };
  well(12, 12, 170, 104, '#6a3a1c');          // gravy
  well(196, 12, 84, 46, '#3f8a3a');           // peas
  well(196, 70, 84, 46, '#e8dcc0');           // mash
  well(294, 12, 78, 104, '#4a2a16');          // brownie
  g.fillStyle = '#8a4a22'; g.beginPath(); g.ellipse(96, 62, 62, 34, 0, 0, 7); g.fill();
  g.fillStyle = '#5fc050'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(206 + (i % 6) * 13, 24 + Math.floor(i / 6) * 13, 5.5, 0, 7); g.fill(); }
  g.fillStyle = '#fff3d0'; g.beginPath(); g.ellipse(238, 93, 30, 16, 0, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(232, 86, 12, 9);
  g.fillStyle = '#6a3a1e'; g.fillRect(306, 26, 54, 76);
}));
const foilM = std(0xdfe4ea, { metalness: 0.9, roughness: 0.32, emissive: 0x3a4048, emissiveIntensity: 0.6 });
const steamM = flat(0xffffff, 0.3);
function tray(p: Platform, w: number) {
  const tilt = new THREE.Group(); tilt.rotation.x = TILT; tilt.position.y = TOP - 0.08;
  tilt.add(new THREE.Mesh(rbx(w, 0.16, 0.86, 0.05), foilM));
  const rim = new THREE.Mesh(rbx(w + 0.08, 0.035, 0.94, 0.015), foilM); rim.position.y = 0.07; tilt.add(rim);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, 0.8), new THREE.MeshBasicMaterial({ map: trayTex() })); top.rotation.x = -Math.PI / 2; top.position.y = 0.09; tilt.add(top);
  const u = (w - 0.06) / 384;   // texture pixels to world
  const mash = new THREE.Mesh(BALL, std(0xfff3d0, { emissive: 0x6a6040, emissiveIntensity: 0.5 })); mash.scale.set(0.19, 0.12, 0.11); mash.position.set((238 - 192) * u, 0.1, (93 - 64) * 0.8 / 128); tilt.add(mash);
  const steak = new THREE.Mesh(BALL, std(0x9a5426, { emissive: 0x3a1a08, emissiveIntensity: 0.5 })); steak.scale.set(0.4, 0.07, 0.2); steak.position.set((96 - 192) * u, 0.1, 0); tilt.add(steak);
  const brownie = new THREE.Mesh(box(0.3, 0.1, 0.42), std(0x6a3a1e, { emissive: 0x2a1408, emissiveIntensity: 0.5 })); brownie.position.set((333 - 192) * u, 0.12, 0); tilt.add(brownie);
  p.group.add(tilt); p.body = tilt;
  // still warm: three wisps of steam, rising for fifty years
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(BALL, steamM); s.scale.set(0.09, 0.13, 0.05); s.position.set((i - 1) * w * 0.26, 0.5, 0.1); p.group.add(s); p.props!.push(s); }
}

// ------------------------------------------------------------------ the overdue library book (its pages fell out on the way down)
const spineTex = once(() => ctex(512, 72, (g) => {
  g.fillStyle = '#1f6a4c'; g.fillRect(0, 0, 512, 72);
  g.fillStyle = '#e8c15a'; for (const x of [14, 22, 372, 380]) g.fillRect(x, 0, 4, 72);
  g.font = "400 25px 'Abril Fatface', Georgia, serif"; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('THE BOOK OF WEIRD THINGS', 198, 38, 336);
  g.fillStyle = '#f6f0e0'; g.fillRect(400, 12, 96, 48); g.fillStyle = '#2a2a2a'; g.font = "400 17px 'Special Elite', 'Courier New', monospace"; g.fillText('001.9', 448, 28); g.fillText('WEI', 448, 47);
}));
const coverTex = once(() => ctex(512, 200, (g) => {
  g.fillStyle = '#1f6a4c'; g.fillRect(0, 0, 512, 200);
  g.strokeStyle = '#e8c15a'; g.lineWidth = 5; g.strokeRect(14, 14, 484, 172);
  g.fillStyle = '#e8c15a'; g.font = "400 36px 'Abril Fatface', Georgia, serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('THE BOOK OF', 256, 66); g.fillText('WEIRD THINGS', 256, 118);
  g.beginPath(); g.ellipse(256, 160, 26, 11, 0, 0, 7); g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(256, 160, 6, 0, 7); g.fill();
}));
const clothM = std(0x1f6a4c, { roughness: 0.9, emissive: 0x0a2a1c, emissiveIntensity: 0.7 });
const pageM = std(0xf2ead6, { roughness: 0.9, emissive: 0x5a5444, emissiveIntensity: 0.5 });
function book(p: Platform, w: number) {
  const tilt = new THREE.Group(); tilt.rotation.x = 0.4; tilt.position.y = TOP - 0.14;
  const mats = [pageM, pageM, new THREE.MeshBasicMaterial({ map: coverTex() }), clothM, new THREE.MeshBasicMaterial({ map: spineTex() }), pageM];
  tilt.add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, 0.86), mats));
  const slip = new THREE.Mesh(box(0.34, 0.015, 0.5), pageM); slip.position.set(w * 0.3, 0.15, -0.28); slip.rotation.y = 0.3; tilt.add(slip);
  p.group.add(tilt); p.body = tilt;
}

// ------------------------------------------------------------------ the card missing from every deck in the house: always the king
const kingTex = once(() => ctex(256, 180, (g) => {
  g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, 256, 180);
  g.strokeStyle = '#c8243a'; g.lineWidth = 4; g.strokeRect(9, 9, 238, 162);
  const heart = (x: number, y: number, s: number) => { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.6, y - s, x, y - s * 0.3); g.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); g.fill(); };
  g.fillStyle = '#c8243a'; g.font = "400 44px 'Abril Fatface', Georgia, serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('K', 38, 42); heart(38, 82, 13);
  g.save(); g.translate(218, 138); g.rotate(Math.PI); g.fillText('K', 0, 0); heart(0, 40, 13); g.restore();
  heart(128, 104, 40);
  g.fillStyle = '#e8b030'; g.beginPath(); g.moveTo(92, 62); g.lineTo(92, 30); g.lineTo(110, 48); g.lineTo(128, 22); g.lineTo(146, 48); g.lineTo(164, 30); g.lineTo(164, 62); g.closePath(); g.fill();
}));
const cardEdge = std(0xfbf8f0, { emissive: 0x6a6860, emissiveIntensity: 0.6 });
const cardBack = std(0xc8243a, { emissive: 0x4a0a14, emissiveIntensity: 0.6 });
function card(p: Platform, w: number) {
  const tilt = new THREE.Group(); tilt.rotation.x = 0.62; tilt.position.y = TOP - 0.02;
  const mats = [cardEdge, cardEdge, new THREE.MeshBasicMaterial({ map: kingTex() }), cardBack, cardEdge, cardEdge];
  tilt.add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, w * 0.7), mats));
  p.group.add(tilt); p.body = tilt;
}

// ------------------------------------------------------------------ the dust bunny: round, soft, pleased to see you, and very bouncy
const fluffG = once(() => {
  const g = new THREE.SphereGeometry(0.5, 30, 22);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 27) * Math.sin(v.y * 25) * Math.sin(v.z * 29) * 0.035 + Math.sin(v.x * 8 + v.y * 6) * 0.02; v.multiplyScalar(1 + n / 0.5); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
});
const bunnyM = new THREE.MeshPhysicalMaterial({ color: 0xbdb6cc, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xffffff), emissive: 0x4a4458, emissiveIntensity: 0.55 });
const earG = once(() => { const g = new THREE.CapsuleGeometry(0.08, 0.36, 4, 10); g.translate(0, 0.24, 0); g.scale(1, 1, 0.5); return g; });
const pinkM = flat(0xf2a4b8);
export function bunnyMesh() {
  const g = new THREE.Group(), parts: Record<string, THREE.Object3D> = {};
  const body = new THREE.Mesh(fluffG(), bunnyM); body.scale.set(1.12, 0.84, 0.92); g.add(body);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earG(), bunnyM); ear.position.set(s * 0.24, 0.3, -0.06); ear.rotation.z = -s * 0.85; g.add(ear); parts[s < 0 ? 'earL' : 'earR'] = ear;
    const inner = new THREE.Mesh(earG(), pinkM); inner.scale.set(0.5, 0.8, 0.3); inner.position.z = 0.03; ear.add(inner);
    const eye = new THREE.Group(); eye.position.set(s * 0.2, 0.06, 0.44);
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), CREAM), pu = new THREE.Mesh(new THREE.CircleGeometry(0.055, 14), BLACK), sh = new THREE.Mesh(new THREE.CircleGeometry(0.02, 8), WHITE);
    pu.position.set(0, -0.01, 0.003); sh.position.set(0.025, 0.02, 0.006); eye.add(w, pu, sh); g.add(eye); parts[s < 0 ? 'eyeL' : 'eyeR'] = eye;
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), pinkM); cheek.position.set(s * 0.33, -0.07, 0.4); cheek.rotation.y = s * 0.5; g.add(cheek);
  }
  const nose = new THREE.Mesh(new THREE.CircleGeometry(0.035, 3), BLACK); nose.rotation.z = Math.PI; nose.position.set(0, -0.03, 0.47); g.add(nose);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 12, Math.PI), BLACK); smile.rotation.z = Math.PI; smile.position.set(0, -0.07, 0.46); g.add(smile);
  return { g, parts };
}
function bunny(p: Platform) {
  const b = bunnyMesh(); b.g.position.y = TOP - 0.42;
  const holder = new THREE.Group(); holder.add(b.g);
  p.group.add(holder); p.body = holder; p.parts = b.parts;
}

// ------------------------------------------------------------------ the warm breath: a worn seat over a hole that goes a very long way down
const columnTex = once(() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d')!;
  const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(255,200,120,0)'); v.addColorStop(0.55, 'rgba(255,200,120,.28)'); v.addColorStop(1, 'rgba(255,214,150,.75)');
  g.fillStyle = v; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
});
const moteTex = once(() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d')!;
  for (let i = 0; i < 16; i++) { const x = 8 + (i * 37) % 48, y = (i * 53) % 128, r = 1.5 + (i % 3); g.fillStyle = `rgba(255,236,190,${0.5 + (i % 4) * 0.12})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; return t;
});
const columnM = once(() => new THREE.MeshBasicMaterial({ map: columnTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
const moteM = once(() => new THREE.MeshBasicMaterial({ map: moteTex(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
const stuffingM = std(0xf2ece0, { roughness: 1, emissive: 0x5a564e, emissiveIntensity: 0.5 });
const holeM = flat(0x140a08);
function breath(p: Platform, w: number, ci: number) {
  const FAB = [0xe23f32, 0x55b028, 0xf0a010, 0x0c9f94, 0x7a44dc, 0x2470e4, 0xee6c10, 0xe4408c];
  const body = new THREE.Group();
  const cu = new THREE.Mesh(rbx(w, 0.36, D, 0.15), fabric(FAB[ci % FAB.length], true)); cu.position.y = TOP - 0.18; body.add(cu);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), holeM); hole.scale.y = 0.62; hole.position.set(0, TOP - 0.13, D / 2 + 0.012); body.add(hole);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), lit(0xffb050, 0.9)); glow.scale.y = 0.55; glow.position.set(0, TOP - 0.15, D / 2 + 0.016); body.add(glow);
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(BALL, stuffingM); const a = Math.PI * (0.05 + i * 0.15); s.scale.setScalar(0.07 + (i % 3) * 0.02); s.position.set(Math.cos(a) * 0.36, TOP - 0.11 + Math.sin(a) * 0.2, D / 2 + 0.02); body.add(s); }
  p.group.add(body); p.body = body;
  const col = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.2), columnM()); col.position.set(0, TOP + 2.0, -0.2);
  const motes = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.6), moteM()); motes.position.set(0, TOP + 1.8, -0.1);
  const swirl = new THREE.Group();
  for (let i = 0; i < 3; i++) { const c = coinMesh(1); c.scale.setScalar(0.8); swirl.add(c); }
  p.group.add(col, motes, swirl); p.parts = { glow, col, motes, swirl };
}

// ------------------------------------------------------------------ build and animate
const BUILD: Record<Look, (p: Platform, w: number, ci: number, side: number) => void> = { kernel, puff, fork, spoon, remote, tray, book, card, bunny, breath, ...BUILD_NEW };
export function makeThing(look: Look, type: PType, x: number, y: number, w: number, ci: number, side = 1): Platform {
  const group = new THREE.Group();
  const p: Platform = { type, look, side, x, y, w, vx: 0, group, alive: true, broken: false, t: Math.random() * 10, bounce: 0, props: [] };
  BUILD[look](p, w, ci, side);
  group.position.set(x, y, 0);
  return p;
}
/** per-frame life for the things above. Returns true when it has dealt with the body (so the seat-squish is skipped). */
export function updateThing(p: Platform, dt: number, time: number): boolean {
  if (NEW_LOOKS.includes(p.look as NewLook)) { updateNew(p, dt, time); return true; }
  const P = p.parts, wob = Math.sin(p.t * 26) * p.bounce;
  switch (p.look) {
    case 'kernel':
      if (p.broken && P && p.act !== undefined) { p.act += dt; const u = Math.min(1, p.act / 0.09); P.pop.scale.setScalar(u * (1.25 - 0.25 * Math.min(1, p.act / 0.3))); }
      else if (p.body) { p.body.rotation.z = Math.sin(p.t * 2.1) * 0.05; p.body.scale.setScalar(1 + Math.max(0, Math.sin(p.t * 7)) * 0.02); }   // it trembles: it wants to pop
      return true;
    case 'fork':
      if (P) P.piv.rotation.z = p.side! * (wob * 0.11 + p.bounce * 0.05);
      return true;
    case 'spoon': {
      if (!P) return true;
      let th = 0;
      if (p.act !== undefined) {
        p.act += dt;
        const tau = p.act - SPOON_HOLD;
        th = tau < 0 ? 0.2 * Math.sin(p.act / SPOON_HOLD * Math.PI / 2) : Math.exp(-5 * tau) * (0.55 * Math.cos(13 * tau) - 0.35);
        if (tau > 1.6) p.act = undefined;
      }
      P.arm.rotation.z = p.side! * th;
      return true;
    }
    case 'remote':
      if (P) ((P.led as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(p.bounce > 0.25 ? 0xff3a4a : 0x5a1018);
      if (p.body) p.body.position.y = TOP - 0.13 - wob * 0.05;
      return true;
    case 'tray': case 'book':
      if (p.body) p.body.position.y = (p.look === 'tray' ? TOP - 0.08 : TOP - 0.14) - wob * 0.05;
      return true;
    case 'card':
      if (p.body) { p.body.position.y = TOP - 0.02 - wob * 0.06; p.body.rotation.z = Math.sin(p.t * 3.1) * 0.03; }
      return true;
    case 'bunny': {
      if (!P || !p.body) return true;
      p.body.position.y = Math.sin(p.t * 1.7) * 0.06;
      p.body.scale.set(1 + wob * 0.2 + p.bounce * 0.12, 1 - wob * 0.3 - p.bounce * 0.2, 1 + wob * 0.15);
      const flop = Math.sin(p.t * 2.3) * 0.08 + wob * 0.6;
      P.earL.rotation.z = 0.85 + flop; P.earR.rotation.z = -0.85 - flop;
      const shut = (p.t % 3.4) < 0.13 || p.bounce > 0.5;
      P.eyeL.scale.y = P.eyeR.scale.y = shut ? 0.12 : 1;
      return true;
    }
    case 'breath': {
      if (!P) return false;
      const br = 0.5 + 0.5 * Math.sin(time * 1.3);   // breathing in, breathing out
      (P.glow as THREE.Mesh).scale.set(1 + br * 0.15, 0.55 + br * 0.1, 1);
      ((P.glow as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 + br * 0.4;
      (P.col as THREE.Mesh).scale.set(0.85 + br * 0.3, 1, 1);
      moteTex().offset.y = -time * 0.35;
      P.swirl.children.forEach((c, i) => { const a = time * 2.4 + i * 2.09; c.position.set(Math.cos(a) * 0.42, TOP + 0.75 + i * 0.55 + Math.sin(time * 1.5 + i) * 0.12, Math.sin(a) * 0.3); c.rotation.y = a * 1.7; });
      return false;
    }
  }
  return false;
}

// ------------------------------------------------------------------ the comb: a ladder of teeth
export interface Comb { x: number; y: number; h: number; dir: number; m: THREE.Group; t: number; shake: number; zip?: boolean }
/** the cushion zipper: a ride like the comb, but smooth, and the slider comes up with you */
export function makeZipper(x: number, y: number, h: number): Comb { const m = zipperMesh(h); m.position.set(x, y, 0); return { x, y, h, dir: 1, m, t: 0, shake: 0, zip: true }; }
const combM = std(0xf09a2c, { roughness: 0.25, emissive: 0x7a3a00, emissiveIntensity: 0.5 });
export const COMB_STEP = 0.36;
export function makeComb(x: number, y: number, h: number, dir: number): Comb {
  const m = new THREE.Group();
  const parts = [box(0.22, h + 0.3, 0.16, -dir * 0.44, h / 2)];
  const n = Math.floor(h / COMB_STEP);
  for (let i = 0; i <= n; i++) parts.push(box(0.74, 0.09, 0.13, -dir * 0.02, 0.06 + i * COMB_STEP));
  m.add(new THREE.Mesh(mergeGeometries(parts)!, combM));
  // a hair from everyone who ever lived here
  for (const [c, yy] of [[0xf2d98a, 0.62], [0x4a2c18, 0.3]] as const) {
    const pts = [0, 1, 2, 3, 4].map((i) => new THREE.Vector3(dir * (0.3 - i * 0.16), h * yy - i * i * 0.07, 0.09 + Math.sin(i) * 0.03));
    m.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.012, 4), flat(c)));
  }
  m.position.set(x, y, 0);
  return { x, y, h, dir, m, t: 0, shake: 0 };
}

// ------------------------------------------------------------------ Grandpa's car keys: not yet
export interface Keys { x: number; y: number; m: THREE.Group; t: number; alive: boolean; gone: number }
export function carKeys() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 20), steel); g.add(ring);
  const key = (mat: THREE.Material, rot: number, len: number) => {
    const k = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 16), mat); head.rotation.x = Math.PI / 2; head.position.y = -0.11;
    const parts = [box(0.055, len, 0.03, 0, -0.2 - len / 2)]; for (let i = 0; i < 3; i++) parts.push(box(0.05, 0.045, 0.03, 0.045, -0.3 - i * 0.1));
    k.add(head, new THREE.Mesh(mergeGeometries(parts)!, mat)); k.position.y = -0.17; k.rotation.z = rot; return k;
  };
  g.add(key(brassM, 0.35, 0.42), key(steel, -0.2, 0.36));
  const fob = new THREE.Mesh(rbx(0.2, 0.3, 0.05, 0.05), std(0x8a4a22, { roughness: 0.8, emissive: 0x3a1c08, emissiveIntensity: 0.6 })); fob.position.set(-0.2, -0.36, 0.02); fob.rotation.z = -0.5; g.add(fob);
  return g;
}
const threadM = flat(0xe8dcc8, 0.6);
export function makeKeys(x: number, y: number): Keys {
  const m = new THREE.Group();
  const swing = new THREE.Group(); swing.name = 'swing';
  const item = carKeys(); item.name = 'item'; item.scale.setScalar(1.25);
  const th = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 14, 4), threadM);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), lit(0xffe0a0, 0.2));
  swing.add(th, halo, item); swing.position.y = 14; item.position.y = -14; th.position.y = -7; halo.position.set(0, -14.35, -0.1);
  m.add(swing);
  m.position.set(x, y, 0.1);
  return { x, y, m, t: Math.random() * 6, alive: true, gone: 0 };
}

// ------------------------------------------------------------------ a lost thing going home: somebody upstairs has gone looking for it
export type HomeKind = 'kite' | 'umbrella' | 'plane';
export const HOME_KINDS: HomeKind[] = ['kite', 'umbrella', 'plane'];
const haloTex = once(() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
});
const dbl = (c: number, e: number) => std(c, { side: THREE.DoubleSide, roughness: 0.7, emissive: e, emissiveIntensity: 0.7 });
/** built with its grip (the bit you hold) at the origin, and the rest of it above */
export function homeThing(kind: HomeKind) {
  const g = new THREE.Group(); g.name = kind;
  let cy = 1.0;
  if (kind === 'kite') {
    const s = new THREE.Shape(); s.moveTo(0, 0.62); s.lineTo(0.44, 0.12); s.lineTo(0, -0.5); s.lineTo(-0.44, 0.12); s.closePath();
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(s), dbl(0xf0483e, 0x7a1410)); sail.position.y = 1.45; g.add(sail);
    const s2 = new THREE.Shape(); s2.moveTo(0, 0.62); s2.lineTo(0.44, 0.12); s2.lineTo(0, 0.12); s2.closePath();
    const q = new THREE.Mesh(new THREE.ShapeGeometry(s2), dbl(0xffd23f, 0x7a5a00)); q.position.set(0, 1.45, 0.005); g.add(q);
    const q2 = new THREE.Mesh(new THREE.ShapeGeometry(s2), dbl(0xffd23f, 0x7a5a00)); q2.scale.set(-1, -1.24, 1); q2.position.set(0, 1.45 + 0.12 + 0.12 * 1.24, 0.005); g.add(q2);
    g.add(new THREE.Mesh(mergeGeometries([box(0.025, 1.12, 0.02, 0, 1.51), box(0.88, 0.025, 0.02, 0, 1.57), box(0.014, 0.95, 0.014, 0, 0.475)])!, flat(0xfbf3df)));
    for (let i = 0; i < 3; i++) { const bow = new THREE.Mesh(box(0.16, 0.07, 0.02), flat([0x3b8cf0, 0xffd23f, 0x39b86a][i])); bow.position.set(0.1 + i * 0.09, 0.82 - i * 0.2, 0); bow.rotation.z = 0.5 + i * 0.4; bow.name = 'bow' + i; g.add(bow); }
    cy = 1.45;
  } else if (kind === 'umbrella') {
    const can = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 6, 0, Math.PI * 2, 0, Math.PI * 0.42), dbl(0x3b8cf0, 0x10306a)); can.scale.y = 0.75; can.position.y = 0.82; g.add(can);
    for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.785, 4, 6, i * Math.PI / 2, Math.PI / 4, 0, Math.PI * 0.42), dbl(0xfbf3df, 0x6a6458)); st.scale.y = 0.75; st.position.y = 0.821; g.add(st); }
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.32, 6), std(0x6a4a2e, { emissive: 0x2a1a0a, emissiveIntensity: 0.6 })); shaft.position.y = 0.77; g.add(shaft);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 6, 12, Math.PI), std(0xc8243a, { emissive: 0x5a0a14, emissiveIntensity: 0.6 })); hook.rotation.z = Math.PI; hook.position.set(0.09, 0.1, 0); g.add(hook);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 6), brassM); tip.position.y = 1.47; g.add(tip);
    cy = 1.05;
  } else {
    // a paper aeroplane, nose up: two wings and a keel folded from one sheet of homework
    const v = new Float32Array([0, 1.25, 0, -0.5, 0.15, -0.12, 0, 0.25, 0.02, 0, 1.25, 0, 0, 0.25, 0.02, 0.5, 0.15, -0.12, 0, 1.25, 0, 0, 0.25, 0.02, 0, 0.12, 0.3]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(v, 3)); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, dbl(0xfbf8f0, 0x7a766a)));
    for (let i = 0; i < 4; i++) { const ln = new THREE.Mesh(box(0.22, 0.012, 0.004), flat(0x8fb4e6)); ln.position.set(-0.2 + (i % 2) * 0.4, 0.4 + Math.floor(i / 2) * 0.14, -0.06); ln.rotation.z = (i % 2 ? -1 : 1) * 0.42; g.add(ln); }
    cy = 0.7;
  }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: haloTex(), color: 0xffe0a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.position.set(0, cy, -0.15); glow.name = 'glow'; g.add(glow);
  g.userData.cy = cy;
  return g;
}

// ------------------------------------------------------------------ creatures and trouble
const eyes = (g: THREE.Object3D, x: number, y: number, z: number, gap: number, r: number) => {
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(BALL, WHITE); w.scale.set(r, r, r * 0.5); w.position.set(x + s * gap, y, z); g.add(w);
    const p = new THREE.Mesh(BALL, BLACK); p.scale.set(r * 0.5, r * 0.5, r * 0.25); p.position.set(x + s * gap * 0.94, y - r * 0.1, z + r * 0.42); g.add(p);
  }
};

// The inchworm sock: lost its pair so long ago it learned to walk. Lives on a seat.
const SOCKS: [number, number][] = [[0xf2ead6, 0xe23b35], [0x4a8ad8, 0xfbf8f0], [0xf5c531, 0x39b86a]];
export function makeSockWorm(p: Platform): Hazard {
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const [c, st] = SOCKS[Math.floor(Math.random() * SOCKS.length)];
  const wool = std(c, { roughness: 1, emissive: c, emissiveIntensity: 0.18 }), stripe = std(st, { roughness: 1, emissive: st, emissiveIntensity: 0.2 });
  const L = 0.34, R = 0.13;
  const half = (front: boolean) => {
    const g = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CapsuleGeometry(R, L, 4, 10), wool); tube.rotation.z = Math.PI / 2; tube.position.x = (front ? -1 : 1) * L / 2; g.add(tube);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.07, 12), stripe); band.rotation.z = Math.PI / 2; band.position.x = (front ? -1 : 1) * L * 0.55; g.add(band);
    if (front) { const toe = new THREE.Mesh(BALL, stripe); toe.scale.set(R * 0.9, R * 1.02, R * 1.02); toe.position.x = 0.07; g.add(toe); eyes(g, -0.02, 0.1, R * 0.8, 0.07, 0.05); }
    else { const cuff = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.1, 12), stripe); cuff.rotation.z = Math.PI / 2; cuff.position.x = -0.06; g.add(cuff); }
    return g;
  };
  const back = half(false), front = half(true); body.add(back, front);
  const x = p.x, y = p.y + 0.17 + R;
  m.position.set(x, y, 0.2);
  return { kind: 'sock', x, y, vx: (Math.random() < 0.5 ? -1 : 1) * 0.3, m, alive: true, t: Math.random() * 5, range: [-1, 1], plat: p, parts: { body, back, front } };
}

// The fuzzy lollipop: cherry, once. Stuck to a seat. Step on it and you are going nowhere fast.
const lollyTex = once(() => ctex(128, 128, (g) => {
  g.fillStyle = '#e8344a'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#ffd0d8'; g.lineWidth = 9; g.beginPath();
  for (let a = 0; a < 20; a += 0.1) { const r = a * 3.1; const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; a ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
}));
const fuzzM = flat(0xb8b0c4);
export function makeLolly(p: Platform): Hazard {
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), std(0xfbf8f0, { emissive: 0x6a6860, emissiveIntensity: 0.5 })); stick.position.y = -0.3; body.add(stick);
  const candyM = new THREE.MeshStandardMaterial({ map: lollyTex(), roughness: 0.25, emissive: 0x5a0a14, emissiveIntensity: 0.6 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 22), [std(0xe8344a, { emissive: 0x5a0a14, emissiveIntensity: 0.6 }), candyM, candyM]); disc.rotation.x = Math.PI / 2; body.add(disc);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r = 0.1 + (i % 3) * 0.07; const h = new THREE.Mesh(box(0.012, 0.13 + (i % 2) * 0.06, 0.008), fuzzM); h.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.06); h.rotation.z = a * 2.3; body.add(h); }
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(ICO, std(0x8a8296, { roughness: 1 })); l.scale.setScalar(0.05 + i * 0.012); l.position.set(-0.15 + i * 0.14, 0.12 - i * 0.13, 0.07); body.add(l); }
  body.rotation.z = (Math.random() < 0.5 ? -1 : 1) * 0.3;
  const off = (Math.random() - 0.5) * Math.max(0, p.w - 0.9);
  const x = p.x + off, y = p.y + 0.17 + 0.5;
  m.position.set(x, y, 0.25);
  return { kind: 'lolly', x, y, vx: 0, m, alive: true, t: Math.random() * 5, range: [off, off], plat: p, parts: { body } };
}

// The empty hamster ball: it rolls back and forth, back and forth. Nobody is inside. Somebody was.
const ballShell = new THREE.MeshStandardMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.3, roughness: 0.1, metalness: 0.1, depthWrite: false, emissive: 0x2a6a8a, emissiveIntensity: 0.6 });
const ballTrim = std(0x2fb4e8, { roughness: 0.3, emissive: 0x0a4a6a, emissiveIntensity: 0.7 });
export function makeBall(x: number, y: number, range: [number, number]): Hazard {
  const m = new THREE.Group(); const roll = new THREE.Group(); m.add(roll);
  const R = 0.42;
  const sh = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 14), ballShell); roll.add(sh);
  // (one rim only: a band across the middle made it read as a 'no entry' sign as it rolled)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 6, 28), ballTrim); roll.add(rim);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 16), ballTrim); lid.rotation.x = Math.PI / 2; lid.position.set(0.17, 0.2, R * 0.72); roll.add(lid);
  const shine = new THREE.Mesh(new THREE.TorusGeometry(R * 0.72, 0.014, 4, 12, 1.1), flat(0xffffff, 0.7)); shine.rotation.z = 2.0; shine.position.z = 0.1; m.add(shine);
  for (let i = 0; i < 4; i++) { const a = 3.3 + i * 0.5; const slit = new THREE.Mesh(box(0.035, 0.12, 0.01), ballTrim); slit.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, R * 0.8); slit.rotation.z = a - Math.PI / 2; roll.add(slit); }
  // a few wood shavings tumbling about where somebody used to be
  const bits: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(ICO, std(0xe8c890, { roughness: 1, emissive: 0x5a4a20, emissiveIntensity: 0.5 })); b.scale.set(0.05, 0.02, 0.035); m.add(b); bits.push(b); }
  m.position.set(x, y, 0);
  return { kind: 'ball', x, y, vx: 2.1 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, parts: { roll, b0: bits[0], b1: bits[1], b2: bits[2] } };
}

// Grandpa's other teeth: he lost them laughing, and they are still laughing.
const gumM = std(0xf08a9a, { roughness: 0.5, emissive: 0x6a2030, emissiveIntensity: 0.5 });
const toothM = std(0xfffdf4, { roughness: 0.25, emissive: 0x6a6860, emissiveIntensity: 0.7 });
const jawG = once(() => {
  const gum = new THREE.TorusGeometry(0.3, 0.075, 8, 18, Math.PI); gum.rotateX(Math.PI / 2); gum.translate(0, 0, -0.08);
  const teeth: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) { const a = Math.PI * (0.06 + i * 0.125); const t = box(0.085, 0.15, 0.06); t.rotateY(Math.PI / 2 - a); t.translate(Math.cos(a) * 0.3, -0.11, Math.sin(a) * 0.3 - 0.08); teeth.push(t); }
  return { gum, teeth: mergeGeometries(teeth)! };
});
export function makeTeeth(x: number, y: number, range: [number, number]): Hazard {
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const jaw = (up: boolean) => { const g = new THREE.Group(); const J = jawG(); const a = new THREE.Mesh(J.gum, gumM), b = new THREE.Mesh(J.teeth, toothM); g.add(a, b); if (!up) g.scale.y = -1; g.position.set(0, up ? 0.14 : -0.14, 0); return g; };
  const hinge = new THREE.Group(); hinge.position.set(0, 0, -0.1);
  const top = jaw(true); top.position.z = 0.1; hinge.add(top);
  const bot = jaw(false);
  body.add(hinge, bot); body.rotation.x = 0.25;
  m.position.set(x, y, 0);
  return { kind: 'teeth', x, y, vx: 1.7 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, parts: { body, hinge } };
}

/** per-frame motion for these four; returns true if it handled this hazard */
export function updateStuff(h: Hazard, dt: number): boolean {
  const P = h.parts; if (!P) return false;
  if (h.kind === 'sock') {
    const pl = h.plat;
    // inch along: bunch up, reach out. It only gets anywhere while it is reaching.
    const ph = (h.t * 0.9) % 1, th = 0.95 * Math.sin(ph * Math.PI) ** 2, moving = ph > 0.5 ? 1.8 : 0.2;
    if (pl) {
      if (pl.broken || !pl.alive) { h.alive = false; return true; }
      const half = Math.max(0.05, pl.w / 2 - 0.42);
      let off = h.x - pl.x + h.vx * moving * dt;
      if (off > half) { off = half; h.vx = -Math.abs(h.vx); }
      if (off < -half) { off = -half; h.vx = Math.abs(h.vx); }
      h.x = pl.x + off; h.y = pl.y + 0.17 + 0.13;
    }
    const L = 0.34, c = Math.cos(th), dir = h.vx > 0 ? 1 : -1;
    P.back.position.set(-L * c, 0, 0); P.back.rotation.z = th;
    P.front.position.set(L * c, 0, 0); P.front.rotation.z = -th;
    P.body.scale.x += (dir - P.body.scale.x) * Math.min(1, dt * 10);
    h.m.position.set(h.x, h.y, 0.2);
    return true;
  }
  if (h.kind === 'lolly') {
    const pl = h.plat;
    if (pl) { if (pl.broken || !pl.alive) { h.alive = false; return true; } h.x = pl.x + h.range[0]; h.y = pl.y + 0.17 + 0.5; }
    h.m.position.set(h.x, h.y, 0.25);
    return true;
  }
  if (h.kind === 'ball') {
    h.x += h.vx * dt;
    if (h.x > h.range[1]) { h.x = h.range[1]; h.vx = -Math.abs(h.vx); }
    if (h.x < h.range[0]) { h.x = h.range[0]; h.vx = Math.abs(h.vx); }
    P.roll.rotation.z -= h.vx * dt / 0.42;
    for (let i = 0; i < 3; i++) { const b = P['b' + i], a = h.t * (2 + i * 0.7) * Math.sign(h.vx) + i * 2; b.position.set(Math.sin(a) * 0.16, -0.3 + Math.abs(Math.cos(a)) * 0.12, 0.05 * (i - 1)); b.rotation.z = a * 2; }
    h.m.position.set(h.x, h.y, 0);
    return true;
  }
  if (h.kind === 'teeth') {
    // hop, hop, hop, chattering the whole way
    const HOP = 0.5, ph = (h.t % HOP) / HOP, air = ph > 0.25;
    if (air) h.x += h.vx * dt * 1.33;
    if (h.x > h.range[1]) { h.x = h.range[1]; h.vx = -Math.abs(h.vx); }
    if (h.x < h.range[0]) { h.x = h.range[0]; h.vx = Math.abs(h.vx); }
    const up = air ? Math.sin((ph - 0.25) / 0.75 * Math.PI) : 0;
    h.m.position.set(h.x, h.y - 0.25 + up * 0.55, 0);
    P.hinge.rotation.x = -(0.28 + Math.sin(h.t * 34) * 0.26);
    P.body.rotation.y += ((h.vx > 0 ? 0.45 : -0.45) - P.body.rotation.y) * Math.min(1, dt * 8);
    P.body.rotation.z = air ? Math.sin(h.t * 34) * 0.05 : 0;
    P.body.scale.y = air ? 1 : 0.82 + ph * 0.7;
    return true;
  }
  return false;
}
