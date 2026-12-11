// LEVEL 2, CHEESE AND CRACKERS (Luke 2026-12-05: "maybe a charcuterie board that found its way into the couch one year at
// the christmas party"). The Big Cheese's crew: three mini bosses that are NOT cheese, and the crackers Dad climbs on.
// Pictures first: nothing here is in the game until Luke has seen it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Life } from './life';

const pm = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, clearcoat: 0.4, emissive: c, emissiveIntensity: 0.12, ...extra });
const shiny = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => pm(c, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, emissiveIntensity: 0.22, ...extra });
const flat = (c: number) => new THREE.MeshBasicMaterial({ color: c });
const INK = 0x15121a;

function eyes(g: THREE.Object3D, y: number, z: number, gap: number, r: number, look = 0) {
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), flat(0xffffff)); w.scale.z = 0.35; w.position.set(s * gap, y, z); g.add(w);
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 12, 8), flat(INK)); p.scale.z = 0.35; p.position.set(s * gap * 0.9 + look * r, y - r * 0.15, z + r * 0.3); g.add(p);
  }
}
function brows(g: THREE.Object3D, y: number, z: number, gap: number, w = 0.16, tilt = -0.3, thick = 0.034) {
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, thick, 0.02), flat(INK)); b.position.set(s * gap, y, z); b.rotation.z = s * tilt; g.add(b); }
}
function legs(body: THREE.Object3D, P: Record<string, THREE.Object3D>, gap: number, y: number, col = 0x2a2d36, shoe = col) {
  for (const [n, s] of [['legL', -1], ['legR', 1]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(s * gap, y, 0); body.add(piv); P[n] = piv;
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8), pm(col)); l.position.y = -0.09; piv.add(l);
    const f = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.07, 0.22, 2, 0.03), pm(shoe)); f.position.set(0, -0.2, 0.04); piv.add(f);
  }
}
function arm(body: THREE.Object3D, P: Record<string, THREE.Object3D>, n: string, x: number, y: number, rz: number, col = 0x2a2d36, len = 0.2) {
  const piv = new THREE.Group(); piv.position.set(x, y, 0.02); piv.rotation.z = rz; body.add(piv); P[n] = piv;
  const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, len, 4, 8), pm(col)); a.position.y = -len / 2 - 0.03; piv.add(a);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), flat(0xffffff)); h.position.y = -len - 0.07; piv.add(h);
  return piv;
}
/** a party pick: wooden stick with a frilly cellophane top */
function pick(len: number, frill = 0xe23b35) {
  const g = new THREE.Group();
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 6), pm(0xe8c9a0)); g.add(st);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.06, 6), pm(0xe8c9a0)); tip.position.y = -len / 2 - 0.03; tip.rotation.x = Math.PI; g.add(tip);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const f = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 4), shiny(i % 2 ? frill : 0xffd23f)); f.position.set(Math.cos(a) * 0.045, len / 2 + 0.02, Math.sin(a) * 0.045); f.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(f); }
  return g;
}

/** THE OLIVE: stuffed, on a party pick since the party, and carrying a spare one like a sword. Thinks he is the classy one. */
export function olive(sculpt = false): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const green = shiny(0x7f9a2c, { emissiveIntensity: 0.3 });
  const o = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), green); o.scale.set(1, 1.14, 0.92); o.position.y = 0.74; body.add(o);
  // the pimento, poking out of the top like a little red hat
  const pim = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), shiny(0xe0312b, { emissiveIntensity: 0.4 })); pim.scale.set(1, 0.6, 1); pim.position.set(0.02, 1.19, 0.03); body.add(pim);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.03, 8, 24), shiny(0x5c7420)); ring.rotation.x = Math.PI / 2; ring.position.set(0.02, 1.17, 0.03); body.add(ring);
  // shine
  const sh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); sh.scale.set(0.6, 1.5, 0.2); sh.position.set(-0.25, 0.95, 0.26); sh.rotation.z = 0.5; body.add(sh);
  if (sculpt) { const f = face3d({ skin: 0x7f9a2c, dark: 0x4f6418, gap: 0.14, eye: 0.1, iris: 0x4a3212, mood: 'snooty' }); f.position.set(0, 0.86, 0.365); body.add(f); P.face = f; } else {
  eyes(body, 0.84, 0.36, 0.14, 0.1); brows(body, 0.99, 0.37, 0.14, 0.18, -0.38, 0.04);
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI), flat(INK)); m.position.set(0, 0.56, 0.37); body.add(m);   // a frown
  }
  // skewered through since the party
  const sk = pick(1.25, 0x2f7de0); sk.rotation.z = 0.5; sk.position.set(0.02, 0.76, -0.05); body.add(sk);
  legs(body, P, 0.15, 0.3, 0x3d4a14, 0x2a2d36);
  arm(body, P, 'armL', -0.4, 0.72, -0.5, 0x3d4a14);
  const r = arm(body, P, 'armR', 0.4, 0.74, 2.2, 0x3d4a14);
  const sw = pick(0.8); sw.position.set(0, -0.64, 0.05); r.add(sw); P.weapon = sw;
  return { g, parts: P, h: 1.35 };
}

/** THE PEPPERONI: a greasy slice, the muscle of the board. Rolls at you like a wheel. */
export function pepperoni(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const R = 0.5;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!;
  x.fillStyle = '#b52a1c'; x.fillRect(0, 0, 512, 512);
  let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 225, r = 5 + rnd() * 9; x.fillStyle = rnd() < 0.6 ? '#cf5540' : '#e08a72'; x.beginPath(); x.ellipse(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, r, r * (0.6 + rnd() * 0.4), rnd() * 3, 0, 6.283); x.fill(); }
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 235; x.fillStyle = '#7c160f'; x.beginPath(); x.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 3 + rnd() * 6, 0, 6.283); x.fill(); }
  x.strokeStyle = '#6e120c'; x.lineWidth = 26; x.beginPath(); x.arc(256, 256, 243, 0, 6.283); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const face = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.28 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.12, 48), [shiny(0x6e120c), face, face]); disc.rotation.x = Math.PI / 2; disc.position.y = 0.78; body.add(disc); P.disc = disc;
  // grease: a shine and a drip
  const sh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); sh.scale.set(0.6, 1.6, 0.2); sh.position.set(-0.3, 1.02, 0.07); sh.rotation.z = 0.6; body.add(sh);
  const oil = new THREE.MeshPhysicalMaterial({ color: 0xffa51f, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85, emissive: 0xff8a00, emissiveIntensity: 0.4 });
  for (const [dx, dy, r] of [[0.36, 0.4, 0.05], [0.37, 0.28, 0.035], [-0.42, 0.6, 0.04]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), oil); d.scale.y = 1.5; d.position.set(dx, dy, 0.07); d.userData.soft = true; body.add(d); }
  // a tough face: one heavy brow, a toothy grin
  eyes(body, 0.88, 0.07, 0.15, 0.1);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.03), flat(INK)); brow.position.set(0, 1.0, 0.1); body.add(brow);
  for (const sd of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.03), flat(INK)); b.position.set(sd * 0.17, 0.985, 0.1); b.rotation.z = -sd * 0.35; body.add(b); }
  const mouth = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.13, 0.02, 2, 0.01), flat(INK)); mouth.position.set(0, 0.62, 0.07); body.add(mouth);
  for (let i = 0; i < 4; i++) { const th = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.02), flat(0xffffff)); th.position.set(-0.115 + i * 0.077, 0.648, 0.08); body.add(th); }
  legs(body, P, 0.17, 0.33, 0x5a0f0a, 0x2a2d36);
  // arms up, flexing
  for (const [n, sd] of [['armL', -1], ['armR', 1]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(sd * 0.48, 0.8, 0.02); body.add(piv); P[n] = piv;
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.12, 4, 8), pm(0x5a0f0a)); up.rotation.z = sd * 1.2; up.position.set(sd * 0.09, 0.03, 0); piv.add(up);
    const bi = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), pm(0x8a1a12)); bi.position.set(sd * 0.11, 0.07, 0); piv.add(bi);
    const fo = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.12, 4, 8), pm(0x5a0f0a)); fo.position.set(sd * 0.19, 0.16, 0); fo.rotation.z = -sd * 0.15; piv.add(fo);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), flat(0xffffff)); h.position.set(sd * 0.2, 0.28, 0); piv.add(h);
  }
  return { g, parts: P, h: 1.3 };
}

/** THE PICKLE: sour about everything. Bumpy, drips brine, a sprig of dill for hair. */
export function pickle(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const green = shiny(0x4f8a2a, { emissiveIntensity: 0.3 }), dark = shiny(0x356a1c), lite = shiny(0x86b84a);
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.62, 10, 28), green); b.position.y = 0.86; b.rotation.z = -0.06; body.add(b);
  let s = 5; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 26; i++) { const a = (rnd() - 0.5) * 2.6, y = 0.4 + rnd() * 0.95, r = 0.3 * Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0.12, (y - 0.25) / 1.22))) * 1.9);
    if (Math.abs(a) < 0.5 && y > 0.78 && y < 1.22) continue;   // keep the face clear
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.035 + rnd() * 0.02, 8, 6), rnd() < 0.5 ? dark : lite); w.position.set(Math.sin(a) * r, y, Math.cos(a) * r * 0.98); w.scale.z = 0.6; body.add(w); }
  // sour face: squinting, puckered
  eyes(body, 1.06, 0.27, 0.11, 0.085); brows(body, 1.17, 0.29, 0.11, 0.15, 0.32, 0.036);   // brows tipped up in the middle: worried and sour
  for (const sd of [-1, 1]) { const lid = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, 0.02), green); lid.position.set(sd * 0.11, 1.115, 0.3); body.add(lid); }
  const puck = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.018, 6, 14), flat(INK)); puck.position.set(0.01, 0.86, 0.3); body.add(puck);
  // dill
  for (const [dx, rz] of [[-0.05, 0.5], [0.0, 0.05], [0.06, -0.45]]) { const st = new THREE.Group(); st.position.set(dx, 1.46, 0); st.rotation.z = rz; body.add(st);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.22, 5), pm(0x7fc24a)); stem.position.y = 0.11; st.add(stem);
    for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.1, 4), pm(0x8fd455)); f.position.set((i % 2 ? 1 : -1) * 0.035, 0.08 + i * 0.03, 0); f.rotation.z = (i % 2 ? -1 : 1) * 1.0; st.add(f); } }
  // brine
  const brine = new THREE.MeshPhysicalMaterial({ color: 0xc8e86a, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8, emissive: 0x9acd32, emissiveIntensity: 0.4 });
  for (const [dx, dy, r] of [[0.34, 0.62, 0.04], [0.36, 0.48, 0.03], [-0.36, 0.9, 0.035]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), brine); d.scale.y = 1.5; d.position.set(dx, dy, 0.05); d.userData.soft = true; body.add(d); }
  legs(body, P, 0.13, 0.33, 0x2c5516, 0x2a2d36);
  arm(body, P, 'armL', -0.3, 0.84, -0.25, 0x2c5516, 0.16); arm(body, P, 'armR', 0.3, 0.84, 0.25, 0x2c5516, 0.16);   // arms folded down, sulking
  return { g, parts: P, h: 1.5 };
}

// --------------------------------------------------------------------------------------------------------------------
// THE CRACKERS: what Dad climbs on in level 2 (level 1 keeps the little couches).
export type CrackerKind = 'saltine' | 'round' | 'wheat' | 'jelly';
const topCache = new Map<CrackerKind, THREE.CanvasTexture>();
function crackerTop(kind: CrackerKind) {
  const had = topCache.get(kind); if (had) return had;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d')!;
  const base = kind === 'wheat' ? '#b9803f' : kind === 'round' ? '#eeb85c' : '#f1d9a0', edge = kind === 'wheat' ? '#8a5a26' : kind === 'round' ? '#c98428' : '#d9a85a';
  const gr = x.createRadialGradient(256, 256, 120, 256, 256, 330); gr.addColorStop(0, base); gr.addColorStop(1, edge); x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
  let s = 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  if (kind === 'wheat') { x.strokeStyle = '#8a5a26'; x.lineWidth = 7; for (let i = -512; i < 512; i += 46) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 512, 512); x.stroke(); x.beginPath(); x.moveTo(i + 512, 0); x.lineTo(i, 512); x.stroke(); } }
  else { x.fillStyle = kind === 'round' ? '#a86a1c' : '#b98a44'; const n = kind === 'round' ? 0 : 3;
    if (n) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.beginPath(); x.arc(110 + i * 146, 110 + j * 146, 15, 0, 6.283); x.fill(); }
    else for (let i = 0; i < 7; i++) { const a = (i / 6) * 6.283, d = i === 6 ? 0 : 120; x.beginPath(); x.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 14, 0, 6.283); x.fill(); } }
  x.fillStyle = '#ffffff'; for (let i = 0; i < (kind === 'wheat' ? 30 : 70); i++) { x.globalAlpha = 0.75; x.fillRect(rnd() * 512, rnd() * 512, 7, 7); } x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; topCache.set(kind, t); return t;
}
/** a cracker seat, w wide. Tipped toward the camera so its top reads. */
export function cracker(kind: CrackerKind, w = 1.7): THREE.Group {
  const g = new THREE.Group(), tip = new THREE.Group(); tip.rotation.x = 0.62; g.add(tip);
  const t = crackerTop(kind === 'jelly' ? 'round' : kind);
  const top = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3 });
  const sideC = kind === 'wheat' ? 0x9a6a30 : kind === 'saltine' ? 0xe2bf7a : 0xd89a3a, side = pm(sideC, { roughness: 0.8, clearcoat: 0 });
  const TH = 0.13, D = 1.0;
  if (kind === 'round' || kind === 'jelly') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, TH, 40), [side, top, side]); m.scale.z = D / w; tip.add(m);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; const sc = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.075, w * 0.075, TH, 10), side); sc.position.set(Math.cos(a) * w / 2, 0, Math.sin(a) * D / 2); tip.add(sc); }
    if (kind === 'jelly') {   // the springy one: a wobbly dollop of red pepper jelly
      const j = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16, 0, 6.283, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xe0262b, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9, emissive: 0xc0181c, emissiveIntensity: 0.45 })); j.scale.set(1.25, 0.6, 0.85); j.position.y = TH / 2; tip.add(j);
      const hi = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); hi.scale.set(1.8, 0.5, 0.5); hi.position.set(-0.18, TH / 2 + 0.2, 0.12); tip.add(hi);
    }
  } else {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, TH, D, 2, 0.04), [side, side, top, side, side, side]); tip.add(m);
    if (kind === 'saltine') for (let i = 0; i < 9; i++) for (const zz of [-1, 1]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, TH, 8), side); n.position.set(-w / 2 + (i + 0.5) * w / 9, 0, zz * D / 2); tip.add(n); }
  }
  return g;
}

// --------------------------------------------------------------------------------------------------------------------
// SECOND LOOK (Luke 2026-12-05: "the pepperoni should be a little pepperoni niblit like you get on those plates, not a
// slice. the pickle is the right shape and color but its not obvious its a pickle"). Options to pick from.
function speck(w: number, h: number, base: string, draw: (x: CanvasRenderingContext2D, rnd: () => number) => void, seed = 7) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.fillStyle = base; x.fillRect(0, 0, w, h);
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; draw(x, rnd);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t;
}
const texMat = (t: THREE.Texture, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25, ...o });

/** THE PEPPERONI NIB: a stubby end of a pepperoni stick. kind 'cut' = sliced flat on top so the meat shows; 'tied' = a whole little one, knotted casing both ends. */
export function pepperoniNib(kind: 'cut' | 'tied' = 'cut', sculpt = false): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const R = 0.34, Hh = kind === 'cut' ? 0.72 : 0.8, y0 = 0.3;
  // the casing: dark brick red, wrinkled lengthwise, the fat showing through as pale flecks
  const skin = speck(512, 512, '#8f2416', (x, rnd) => {
    for (let i = 0; i < 70; i++) { x.strokeStyle = rnd() < 0.5 ? 'rgba(60,10,6,.45)' : 'rgba(190,70,45,.35)'; x.lineWidth = 2 + rnd() * 5; const px = rnd() * 512; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 14 * (rnd() - 0.5), 170, px + 14 * (rnd() - 0.5), 340, px + 10 * (rnd() - 0.5), 512); x.stroke(); }
    for (let i = 0; i < 110; i++) { x.fillStyle = rnd() < 0.6 ? 'rgba(240,190,170,.75)' : 'rgba(255,225,210,.8)'; x.beginPath(); x.ellipse(rnd() * 512, rnd() * 512, 4 + rnd() * 8, 3 + rnd() * 5, rnd() * 3, 0, 6.283); x.fill(); }
  });
  const meat = speck(256, 256, '#c23a26', (x, rnd) => {
    for (let i = 0; i < 60; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 112; x.fillStyle = rnd() < 0.7 ? '#f6d9cc' : '#fff1ea'; x.beginPath(); x.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 5 + rnd() * 9, 4 + rnd() * 6, rnd() * 3, 0, 6.283); x.fill(); }
    x.strokeStyle = '#6e150c'; x.lineWidth = 14; x.beginPath(); x.arc(128, 128, 121, 0, 6.283); x.stroke();
  }, 23);
  const sk = texMat(skin, { roughness: 0.22, clearcoat: 1 });
  if (kind === 'cut') {
    // a rounded bottom end, a flat cut top tipped toward the camera so the meat shows
    const pts: THREE.Vector2[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * R, R * 0.8 - Math.cos(a) * R * 0.8)); } pts.push(new THREE.Vector2(R * 1.02, Hh * 0.6), new THREE.Vector2(R, Hh));
    const log = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), sk); log.position.y = y0; body.add(log);
    const top = new THREE.Mesh(new THREE.CircleGeometry(R, 40), texMat(meat, { roughness: 0.35 })); top.rotation.x = -Math.PI / 2; top.position.y = y0 + Hh + 0.001; body.add(top);
    body.rotation.x = 0.0; const tilt = new THREE.Group(); g.remove(body); tilt.add(body); tilt.rotation.x = 0.42; g.add(tilt); P.tilt = tilt;
    const nub = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), pm(0x5a120a)); nub.position.set(0, y0 - 0.02, 0); nub.scale.y = 0.7; body.add(nub);
  } else {
    const log = new THREE.Mesh(new THREE.CapsuleGeometry(R, Hh - R * 1.1, 12, 40), sk); log.position.y = y0 + Hh / 2 + 0.06; body.add(log);
    for (const sd of [-1, 1]) { const yy = y0 + Hh / 2 + 0.06 + sd * (Hh / 2 + 0.1);
      const kn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 10), pm(0x5a120a)); kn.position.y = yy + sd * 0.03; kn.rotation.x = sd > 0 ? Math.PI : 0; body.add(kn);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 14), pm(0xf2ead6)); tie.rotation.x = Math.PI / 2; tie.position.y = yy - sd * 0.03; body.add(tie); }
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 16), pm(0xf2ead6)); loop.position.y = y0 + Hh + 0.36; body.add(loop);
  }
  // grease
  const sh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); sh.scale.set(0.5, 2.2, 0.2); sh.position.set(-0.2, y0 + Hh * 0.55, R * 0.82); body.add(sh);
  const oil = new THREE.MeshPhysicalMaterial({ color: 0xffa51f, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85, emissive: 0xff8a00, emissiveIntensity: 0.4 });
  for (const [dx, dy, r] of [[0.3, 0.2, 0.045], [0.31, 0.09, 0.03]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), oil); d.scale.y = 1.5; d.position.set(dx, y0 + dy, R * 0.55); d.userData.soft = true; body.add(d); }
  // the tough face, on the side of the log
  const fy = y0 + Hh * 0.56, fz = R + 0.01;
  if (sculpt) { const f = face3d({ skin: 0x9a2a1a, dark: 0x5a120a, gap: 0.13, eye: 0.1, iris: 0x6b3a12, mood: 'tough' }); f.position.set(0, fy + 0.03, fz - 0.01); body.add(f); P.face = f; } else {
  eyes(body, fy, fz, 0.12, 0.085);
  for (const sd of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.065, 0.03), flat(INK)); b.position.set(sd * 0.12, fy + 0.11, fz + 0.02); b.rotation.z = -sd * 0.35; body.add(b); }
  const mouth = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.1, 0.02, 2, 0.01), flat(INK)); mouth.position.set(0, fy - 0.2, fz); body.add(mouth);
  for (let i = 0; i < 3; i++) { const th = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.02), flat(0xffffff)); th.position.set(-0.075 + i * 0.075, fy - 0.178, fz + 0.01); body.add(th); }
  }
  legs(body, P, 0.15, y0 + 0.04, 0x5a0f0a, 0x2a2d36);
  for (const [n, sd] of [['armL', -1], ['armR', 1]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(sd * (R + 0.01), y0 + Hh * 0.5, 0.02); body.add(piv); P[n] = piv;
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.1, 4, 8), pm(0x5a0f0a)); up.rotation.z = sd * 1.2; up.position.set(sd * 0.08, 0.03, 0); piv.add(up);
    const bi = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), pm(0x8a1a12)); bi.position.set(sd * 0.1, 0.07, 0); piv.add(bi);
    const fo = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.1, 4, 8), pm(0x5a0f0a)); fo.position.set(sd * 0.17, 0.15, 0); piv.add(fo);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8), flat(0xffffff)); h.position.set(sd * 0.18, 0.26, 0); piv.add(h);
  }
  return { g, parts: P, h: 1.3 };
}

/** THE PICKLE, second look: a bent dill gherkin with pale stripes down it and rows of bumps. kind 'whole' has a stem; 'bitten' has the top bitten off so the pale seedy inside shows. */
export function pickle2(kind: 'whole' | 'bitten' = 'whole', sculpt = false): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const L = 1.25, R = 0.3, y0 = 0.3, cutV = kind === 'bitten' ? 0.84 : 1;
  const skin = speck(512, 512, '#47801f', (x, rnd) => {
    for (let k = 0; k < 9; k++) { const px = (k + 0.5) * 512 / 9; const gr = x.createLinearGradient(px - 16, 0, px + 16, 0); gr.addColorStop(0, 'rgba(190,215,110,0)'); gr.addColorStop(0.5, 'rgba(185,212,105,.5)'); gr.addColorStop(1, 'rgba(190,215,110,0)'); x.fillStyle = gr;
      for (let y = 20; y < 500; y += 60 + rnd() * 50) x.fillRect(px - 16 + (rnd() - 0.5) * 8, y, 32, 40 + rnd() * 70); }
    for (let i = 0; i < 160; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(40,80,20,.5)' : 'rgba(150,190,80,.5)'; x.beginPath(); x.arc(rnd() * 512, rnd() * 512, 2 + rnd() * 5, 0, 6.283); x.fill(); }
    const e = x.createLinearGradient(0, 0, 0, 512); e.addColorStop(0, 'rgba(215,225,120,.75)'); e.addColorStop(0.14, 'rgba(215,225,120,0)'); e.addColorStop(0.88, 'rgba(215,225,120,0)'); e.addColorStop(1, 'rgba(215,225,120,.8)'); x.fillStyle = e; x.fillRect(0, 0, 512, 512);
  }, 9);
  const prof = (v: number) => R * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * v - 1), 3.2))) * (0.92 + 0.08 * Math.sin(v * 3.1));   // blunt ends, a touch fatter in the belly
  const bend = (v: number) => 0.13 * (v - 0.5) * (v - 0.5) * 4 - 0.065;   // a banana of a bend
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 40; i++) { const v = (i / 40) * cutV; pts.push(new THREE.Vector2(Math.max(0.001, prof(v)), v * L)); }
  const geo = new THREE.LatheGeometry(pts, 40); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + bend(pos.getY(i) / L)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, texMat(skin, { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 })); m.position.y = y0; body.add(m);
  // rows of warts down it
  const wart = shiny(0x3f7a1c), wartL = shiny(0x9cc455); let s = 5; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let row = 0; row < 7; row++) { const a = -1.5 + row * 0.5; for (let k = 0; k < 7; k++) { const v = 0.1 + k * 0.118 + (row % 2) * 0.05; if (v > cutV - 0.05) continue; if (Math.abs(a) < 0.62 && v > 0.42 && v < 0.82) continue;
    const r = prof(v); const w = new THREE.Mesh(new THREE.SphereGeometry(0.024 + rnd() * 0.012, 8, 6), rnd() < 0.75 ? wart : wartL); w.position.set(Math.sin(a) * r + bend(v), y0 + v * L, Math.cos(a) * r); w.scale.z = 0.7; body.add(w); } }
  const bx = (v: number) => bend(v);
  if (kind === 'whole') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 0.13, 6), pm(0x8a7a3a)); st.position.set(bx(1) + 0.03, y0 + L + 0.03, 0); st.rotation.z = -0.5; body.add(st); }
  else {   // the bitten top: pale inside, a ring of seeds, tooth scallops round the edge
    const r = prof(cutV), cy = y0 + cutV * L, cx = bx(cutV);
    const cut = new THREE.Group(); cut.position.set(cx, cy, 0); cut.rotation.set(0.75, 0, -0.25); body.add(cut);
    const inT = speck(256, 256, '#cfe09a', (x) => { x.strokeStyle = '#4f8a22'; x.lineWidth = 16; x.beginPath(); x.arc(128, 128, 120, 0, 6.283); x.stroke(); x.strokeStyle = '#b7cf78'; x.lineWidth = 5; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(k * 2.094 - 1.57) * 100, 128 + Math.sin(k * 2.094 - 1.57) * 100); x.stroke(); }
      x.fillStyle = '#f3f0c8'; for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283 + 0.26; x.beginPath(); x.ellipse(128 + Math.cos(a) * 62, 128 + Math.sin(a) * 62, 14, 7, a, 0, 6.283); x.fill(); } });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 1.04, 32), new THREE.MeshBasicMaterial({ map: inT, side: THREE.DoubleSide })); disc.rotation.x = -Math.PI / 2; cut.add(disc);
    for (let k = 0; k < 5; k++) { const a = Math.PI * 0.15 + k * 0.42; const b = new THREE.Mesh(new THREE.SphereGeometry(r * 0.3, 10, 8), flat(0x12261c)); b.position.set(Math.cos(a) * r * 1.05, 0.0, -Math.sin(a) * r * 1.05); b.scale.y = 0.5; b.visible = false; cut.add(b); }
  }
  // brine
  const brine = new THREE.MeshPhysicalMaterial({ color: 0xc8e86a, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8, emissive: 0x9acd32, emissiveIntensity: 0.4 });
  for (const [dx, v, r] of [[0.33, 0.3, 0.04], [0.34, 0.2, 0.028], [-0.35, 0.5, 0.035]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), brine); d.scale.y = 1.5; d.position.set(dx + bx(v), y0 + v * L, 0.05); d.userData.soft = true; body.add(d); }
  // sour face
  const fv = 0.64, fy = y0 + fv * L, fz = prof(fv) + 0.005, fx = bx(fv);
  const face = new THREE.Group(); face.position.x = fx; body.add(face);
  if (sculpt) { const f = face3d({ skin: 0x4f8a22, dark: 0x2f5f14, gap: 0.115, eye: 0.095, iris: 0x7a4a16, mood: 'sour' }); f.position.set(0, fy, fz - 0.012); face.add(f); P.face = f; } else {
  eyes(face, fy, fz, 0.105, 0.08); brows(face, fy + 0.11, fz + 0.02, 0.105, 0.15, 0.32, 0.036);
  for (const sd of [-1, 1]) { const lid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.02), pm(0x4f8a22)); lid.position.set(sd * 0.105, fy + 0.055, fz + 0.025); face.add(lid); }
  const puck = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.017, 6, 14), flat(INK)); puck.position.set(0.01, fy - 0.2, fz); face.add(puck);
  }
  legs(body, P, 0.12, y0 + 0.05, 0x2c5516, 0x2a2d36); P.legL.position.x += bx(0.03); P.legR.position.x += bx(0.03);
  arm(body, P, 'armL', -0.29 + bx(0.45), y0 + 0.45 * L, -0.25, 0x2c5516, 0.16); arm(body, P, 'armR', 0.29 + bx(0.45), y0 + 0.45 * L, 0.25, 0x2c5516, 0.16);
  return { g, parts: P, h: 1.6 };
}

// --------------------------------------------------------------------------------------------------------------------
// SCULPTED FACES (Luke 2026-12-05: "can we make their faces look better, not like they're painted on"). Eyeballs set into
// the body with lids of its own skin, brow ridges that stick out, lips round a real mouth. Built on the face's own group:
// +z is out of the face, the group sits on the surface.
export interface FaceLook { skin: number; dark: number; gap: number; eye: number; iris: number; mood: 'tough' | 'sour' | 'snooty' }
export function face3d(o: FaceLook): THREE.Group {
  const f = new THREE.Group(), skin = shiny(o.skin, { emissiveIntensity: 0.25 }), dark = shiny(o.dark, { emissiveIntensity: 0.2 });
  const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 0.35 });
  const r = o.eye;
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * o.gap, 0, -r * 0.3); f.add(e);
    // the socket rim, the ball, iris, pupil, a glint
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.2, 10, 28), dark); rim.position.z = r * 0.3; e.add(rim);
    e.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), white));
    const look = new THREE.Group(); look.rotation.set(o.mood === 'sour' ? 0.12 : 0.05, -s * 0.16, 0); e.add(look);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.56, 20, 14), shiny(o.iris)); iris.scale.z = 0.3; iris.position.z = r * 0.86; look.add(iris);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(r * 0.32, 16, 12), flat(INK)); pup.scale.z = 0.3; pup.position.z = r * 0.98; look.add(pup);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 8, 6), flat(0xffffff)); gl.position.set(-r * 0.2, r * 0.22, r * 1.03); look.add(gl);
    // the upper lid: a cap of skin over the top of the ball. Tough = low and slanted in; sour = half shut
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 24, 14, 0, Math.PI * 2, 0, Math.PI * (o.mood === 'tough' ? 0.3 : 0.4)), skin);
    lid.rotation.set(o.mood === 'tough' ? 0.1 : 0.22, 0, s * (o.mood === 'sour' ? -0.25 : o.mood === 'snooty' ? 0 : 0.5)); e.add(lid);
    const low = new THREE.Mesh(new THREE.SphereGeometry(r * 1.07, 24, 10, 0, Math.PI * 2, Math.PI * (o.mood === 'sour' ? 0.76 : 0.84), Math.PI * 0.3), skin); low.rotation.x = -0.1; e.add(low);
    // the brow: a ridge of the body itself
    const br = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.3, r * 1.5, 6, 12), dark); br.rotation.z = Math.PI / 2 + s * (o.mood === 'sour' ? 0.38 : o.mood === 'snooty' ? 0.12 : -0.42);
    br.position.set(s * (o.gap + r * 0.1), r * (o.mood === 'sour' ? 1.5 : o.mood === 'snooty' ? (s > 0 ? 1.85 : 1.4) : 1.3), r * 0.55); br.scale.z = 0.8; f.add(br);
  }
  if (o.mood === 'tough') {
    // a wide scowl: lips round a dark mouth, a row of rounded teeth, a jaw bump under it
    const my = -r * 2.7, mw = o.gap * 1.25;
    const hole = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), flat(0x2a0806)); hole.scale.set(mw, r * 0.62, r * 0.3); hole.position.set(0, my, -r * 0.05); f.add(hole);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 10, 36), dark); lip.scale.set(mw * 1.02, r * 0.7, r * 0.75); lip.position.set(0, my, r * 0.05); f.add(lip);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new RoundedBoxGeometry(mw * 0.4, r * 0.6, r * 0.3, 2, r * 0.1), white); t.position.set((i - 1.5) * mw * 0.43, my + r * 0.22, r * 0.12); f.add(t); }
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 12, 10), skin); c.scale.z = 0.5; c.position.set(s * mw * 1.25, my + r * 0.35, -r * 0.05); f.add(c); }
  } else if (o.mood === 'snooty') {
    // a thin turned-down mouth with a proper bottom lip, nose in the air
    const my = -r * 2.5;
    const fr = new THREE.Mesh(new THREE.TorusGeometry(r * 0.95, r * 0.17, 8, 20, Math.PI), flat(0x1c2408)); fr.position.set(0, my - r * 0.5, r * 0.1); f.add(fr);
    const lp = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 12, 10), dark); lp.scale.set(1.5, 0.55, 0.6); lp.position.set(0, my - r * 0.2, r * 0.12); f.add(lp);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 14, 10), skin); nose.scale.set(0.9, 1.1, 1); nose.position.set(0, -r * 1.05, r * 0.5); f.add(nose);
  } else {
    // puckered: a little ring of lip, pulled to one side, and a wrinkle each side of it
    const my = -r * 2.5;
    const hole = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 14, 10), flat(0x16300c)); hole.scale.z = 0.4; hole.position.set(r * 0.25, my, r * 0.0); f.add(hole);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.5, r * 0.26, 10, 22), dark); lip.position.set(r * 0.25, my, r * 0.12); lip.scale.z = 0.9; f.add(lip);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.1, r * 0.5, 4, 8), dark); w.position.set(r * 0.25 + s * r * 1.15, my - r * 0.05, -r * 0.02); w.rotation.z = s * 0.5; f.add(w); }
    for (const s of [-1, 1]) { const bag = new THREE.Mesh(new THREE.TorusGeometry(r * 0.8, r * 0.1, 6, 16, Math.PI), dark); bag.rotation.z = Math.PI; bag.position.set(s * o.gap, -r * 0.75, r * 0.2); f.add(bag); }
  }
  return f;
}
