// Round 19, take four (Luke sent photos of little toy monster people: ghosts, vampires, zombies, some glow in the dark:
// "Try something like this. Glow in the dark would be cool"). Couch World's own toy figure: a block head with a printed
// face, a tapered body with a printed front, round arms with mitten hands, block legs with toes. It is our own design on
// purpose (the proportions, the head and the hands are not any real brand's figure), dressed up as three monsters.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const GLOW = 0x8dffb4;      // glow-in-the-dark green
const plastic = (c: number, glow = 0) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15, emissive: glow ? GLOW : c, emissiveIntensity: glow || 0.12 });
const glowM = () => new THREE.MeshPhysicalMaterial({ color: 0xd8ffe4, roughness: 0.35, clearcoat: 0.5, emissive: GLOW, emissiveIntensity: 0.85 });
function print(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, glow = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const g = c.getContext('2d')!; draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: t, transparent: true }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.15 }));
}
export interface Toy { g: THREE.Group; parts: Record<string, THREE.Object3D>; h: number }
interface Look { legs: number; hips: number; body: number; arms: number; hands: number; head: number; headGlow?: boolean; handGlow?: boolean; face: (g: CanvasRenderingContext2D, W: number, H: number) => void; front?: (g: CanvasRenderingContext2D, W: number, H: number) => void }

function figure(L: Look): Toy {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  // legs: a block and a toe
  for (const [n, s] of [['legL', -1], ['legR', 1]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.115, 0.36, 0); body.add(piv); P[n] = piv;
    const l = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.3, 0.2, 2, 0.02), plastic(L.legs)); l.position.y = -0.17; piv.add(l);
    const toe = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.3, 2, 0.03), plastic(L.legs)); toe.position.set(0, -0.31, 0.04); piv.add(toe);
  }
  const hips = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.09, 0.22, 2, 0.02), plastic(L.hips)); hips.position.y = 0.39; body.add(hips);
  // the body: wider at the hips than the shoulders
  const sh = new THREE.Shape(); sh.moveTo(-0.23, 0); sh.lineTo(0.23, 0); sh.lineTo(0.175, 0.36); sh.lineTo(-0.175, 0.36); sh.closePath();
  const tg = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); tg.translate(0, 0, -0.1);
  const torso = new THREE.Mesh(tg, plastic(L.body)); torso.position.y = 0.44; body.add(torso); P.torso = torso;
  if (L.front) { const f = print(0.36, 0.34, L.front); f.position.set(0, 0.62, 0.114); body.add(f); }
  // arms: round, a little bent out, mitten hands
  for (const [n, s] of [['armL', -1], ['armR', 1]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.215, 0.75, 0); piv.rotation.z = s * 0.28; body.add(piv); P[n] = piv;
    const sho = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), plastic(L.arms)); piv.add(sho);
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 10), plastic(L.arms)); a.position.y = -0.14; piv.add(a);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), L.handGlow ? glowM() : plastic(L.hands)); hand.scale.set(0.85, 1.1, 1); hand.position.y = -0.31; piv.add(hand);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), L.handGlow ? glowM() : plastic(L.hands)); thumb.position.set(0, -0.29, 0.06); piv.add(thumb);
  }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), plastic(L.head)); neck.position.y = 0.83; body.add(neck);
  const head = new THREE.Group(); head.position.y = 0.85; body.add(head); P.head = head;
  const hm = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.29, 0.3, 4, 0.07), L.headGlow ? glowM() : plastic(L.head)); hm.position.y = 0.145; head.add(hm);
  const face = print(0.3, 0.26, L.face, true); face.position.set(0, 0.145, 0.153); head.add(face);
  return { g, parts: P, h: 1.15 };
}
const eye = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col = '#15121a') => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r * 1.15, 0, 0, 7); g.fill(); };
const brow = (g: CanvasRenderingContext2D, x: number, y: number, w: number, tilt: number) => { g.save(); g.translate(x, y); g.rotate(tilt); g.fillStyle = '#15121a'; g.fillRect(-w / 2, -6, w, 12); g.restore(); };

/** THE VAMPIRE: black suit, red waistcoat, a cape with a tall collar, slick hair, and a glow-in-the-dark head with fangs */
export function vampire(): Toy {
  const t = figure({ legs: 0x18181d, hips: 0x18181d, body: 0x18181d, arms: 0x18181d, hands: 0xf2f2ee, head: 0xf2f2ee, headGlow: true,
    face: (g, W, H) => { brow(g, W * 0.3, H * 0.3, 70, 0.4); brow(g, W * 0.7, H * 0.3, 70, -0.4); eye(g, W * 0.31, H * 0.46, 15, '#c81e1e'); eye(g, W * 0.69, H * 0.46, 15, '#c81e1e');
      g.strokeStyle = '#15121a'; g.lineWidth = 8; g.beginPath(); g.moveTo(W * 0.3, H * 0.74); g.quadraticCurveTo(W * 0.5, H * 0.66, W * 0.7, H * 0.74); g.stroke();
      g.fillStyle = '#ffffff'; g.strokeStyle = '#15121a'; g.lineWidth = 4; for (const x of [0.38, 0.62]) { g.beginPath(); g.moveTo(W * x - 11, H * 0.73); g.lineTo(W * x + 11, H * 0.73); g.lineTo(W * x, H * 0.92); g.closePath(); g.fill(); g.stroke(); } },
    front: (g, W, H) => { g.fillStyle = '#b0191e'; g.beginPath(); g.moveTo(W * 0.3, 0); g.lineTo(W * 0.7, 0); g.lineTo(W * 0.62, H); g.lineTo(W * 0.38, H); g.closePath(); g.fill();
      g.fillStyle = '#f2f2ee'; g.beginPath(); g.moveTo(W * 0.4, 0); g.lineTo(W * 0.6, 0); g.lineTo(W * 0.5, H * 0.3); g.closePath(); g.fill();
      g.fillStyle = '#f6c21c'; for (const y of [0.45, 0.62, 0.79]) { g.beginPath(); g.arc(W * 0.5, H * y, 9, 0, 7); g.fill(); } } });
  // cape: a flat sheet behind him that flares to the hem, and a tall collar
  const capeM = new THREE.MeshPhysicalMaterial({ color: 0x18181d, roughness: 0.5, side: THREE.DoubleSide, emissive: 0x18181d, emissiveIntensity: 0.1 });
  const cs = new THREE.Shape(); cs.moveTo(-0.2, 0.8); cs.lineTo(0.2, 0.8); cs.lineTo(0.42, 0.12); cs.lineTo(0.2, 0.2); cs.lineTo(0, 0.1); cs.lineTo(-0.2, 0.2); cs.lineTo(-0.42, 0.12); cs.closePath();
  const cape = new THREE.Mesh(new THREE.ShapeGeometry(cs), capeM); cape.position.z = -0.125; t.parts.body.add(cape); t.parts.cape = cape;
  const lin = new THREE.Mesh(new THREE.ShapeGeometry(cs), new THREE.MeshBasicMaterial({ color: 0xa0161b, side: THREE.DoubleSide })); lin.scale.set(0.93, 0.95, 1); lin.position.set(0, 0.03, -0.12); t.parts.body.add(lin);
  for (const s of [-1, 1]) { const col = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.22, 0.03, 2, 0.01), capeM); col.position.set(s * 0.2, 0.92, -0.08); col.rotation.set(0, s * 0.5, -s * 0.3); t.parts.body.add(col); }
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), plastic(0x121216)); hair.scale.set(0.95, 0.75, 0.9); hair.position.set(0, 0.2, -0.02); t.parts.head.add(hair);
  const peak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 3), plastic(0x121216)); peak.rotation.x = Math.PI; peak.scale.z = 0.3; peak.position.set(0, 0.24, 0.15); t.parts.head.add(peak);
  return t;
}

/** THE ZOMBIE: torn brown suit and a loose tie, grey trousers, one sleeve gone, and a glow-in-the-dark head with stitches */
export function zombie(): Toy {
  const t = figure({ legs: 0x55585e, hips: 0x55585e, body: 0x8a3a2c, arms: 0x8a3a2c, hands: 0xd8ffe4, head: 0xd8ffe4, headGlow: true, handGlow: true,
    face: (g, W, H) => { eye(g, W * 0.3, H * 0.44, 26, '#ffffff'); eye(g, W * 0.7, H * 0.46, 17, '#ffffff'); g.strokeStyle = '#15121a'; g.lineWidth = 6; g.beginPath(); g.ellipse(W * 0.3, H * 0.44, 26, 30, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(W * 0.7, H * 0.46, 17, 20, 0, 0, 7); g.stroke();
      eye(g, W * 0.32, H * 0.46, 9); eye(g, W * 0.69, H * 0.47, 7);
      g.beginPath(); g.moveTo(W * 0.28, H * 0.78); g.lineTo(W * 0.72, H * 0.74); g.stroke(); for (let i = 0; i < 5; i++) { const x = W * (0.32 + i * 0.09); g.beginPath(); g.moveTo(x, H * 0.7); g.lineTo(x, H * 0.84); g.stroke(); }
      g.lineWidth = 5; g.beginPath(); g.moveTo(W * 0.55, H * 0.08); g.lineTo(W * 0.8, H * 0.2); g.stroke(); for (let i = 0; i < 3; i++) { const x = W * (0.6 + i * 0.07); g.beginPath(); g.moveTo(x, H * 0.06 + i * 8); g.lineTo(x - 6, H * 0.2 + i * 8); g.stroke(); } },
    front: (g, W, H) => { g.fillStyle = '#e9e6dc'; g.beginPath(); g.moveTo(W * 0.34, 0); g.lineTo(W * 0.66, 0); g.lineTo(W * 0.5, H * 0.55); g.closePath(); g.fill();
      g.fillStyle = '#3a5fa8'; g.beginPath(); g.moveTo(W * 0.46, H * 0.04); g.lineTo(W * 0.56, H * 0.04); g.lineTo(W * 0.66, H * 0.6); g.lineTo(W * 0.56, H * 0.72); g.lineTo(W * 0.48, H * 0.58); g.closePath(); g.fill();
      g.fillStyle = '#4d1d15'; for (const [x, y] of [[0.14, 0.5], [0.8, 0.7], [0.22, 0.86]]) { g.beginPath(); g.moveTo(W * x, H * y); g.lineTo(W * x + 34, H * y + 10); g.lineTo(W * x + 8, H * y + 30); g.closePath(); g.fill(); } } });
  // arms out in front, the way they walk
  t.parts.armL.rotation.set(-1.45, 0, -0.1); t.parts.armR.rotation.set(-1.25, 0, 0.1);
  return t;
}

/** THE GHOST: a toy figure under a glow-in-the-dark sheet. Two hollow eyes, a wobbly mouth, hands poking out at the sides. */
export function ghost(): Toy {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * 0.21, 1.14 - (1 - Math.cos(a)) * 0.2)); }
  pts.push(new THREE.Vector2(0.24, 0.7), new THREE.Vector2(0.29, 0.35), new THREE.Vector2(0.34, 0.06));
  const geo = new THREE.LatheGeometry(pts, 28); const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), a = Math.atan2(pos.getZ(i), pos.getX(i)); const k = y < 0.5 ? 1 + Math.sin(a * 6) * 0.07 * (0.5 - y) * 2 : 1; pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k * 0.82); if (y < 0.1) pos.setY(i, y + Math.sin(a * 6) * 0.04); }
  geo.computeVertexNormals();
  const sheet = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xd8ffe4, roughness: 0.45, emissive: GLOW, emissiveIntensity: 0.9, side: THREE.DoubleSide })); body.add(sheet);
  const black = new THREE.MeshBasicMaterial({ color: 0x15121a });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), black); e.scale.set(0.85, 1.35, 0.3); e.position.set(s * 0.085, 0.98, 0.165); e.rotation.z = s * 0.25; body.add(e); }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), black); mouth.scale.set(1, 1.3, 0.3); mouth.position.set(0, 0.86, 0.175); body.add(mouth);
  const P: Record<string, THREE.Object3D> = { body };
  for (const [n, s] of [['armL', -1], ['armR', 1]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.22, 0.7, 0.02); piv.rotation.z = s * 0.7; body.add(piv); P[n] = piv;
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 4, 10), plastic(0xbfc2c4)); a.position.y = -0.1; piv.add(a);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), plastic(0xbfc2c4)); hand.scale.set(0.85, 1.1, 1); hand.position.y = -0.22; piv.add(hand);
  }
  for (const s of [-1, 1]) { const toe = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.08, 0.24, 2, 0.03), plastic(0xbfc2c4)); toe.position.set(s * 0.1, 0.04, 0.12); body.add(toe); }
  return { g, parts: P, h: 1.15 };
}
