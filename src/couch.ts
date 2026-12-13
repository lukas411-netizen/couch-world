import { SOLO, FLOORS, REMOTE_M } from './solo';
// Inside the couch: the jumper world you reach through the portal under the cushion.
// Furniture to bounce on, lost things to find, and the dim, fabric-walled space down
// between the cushions where something is not quite right.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Platform, PType } from './world';
import { cracker, type CrackerKind } from './board';
/** which seats the level climbs on: '' the little couches (level 1), 'cracker' level 2's crackers. main.ts sets it before each climb. */
export const SEATS = { theme: '' as '' | 'cracker', fork: false };

// ---------- fabric ----------
function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}
// a fine woven upholstery weave, used as a bump map so the furniture reads as cloth
const weave = canvasTex(128, (g, s) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 4) for (let x = 0; x < s; x += 4) {
    const v = 110 + ((x / 4 + y / 4) % 2) * 40 + Math.random() * 30;
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 3, 3);
  }
}, 3);

// bright, happy upholstery that pops off the dark wall: coral, lime, sunflower, teal, violet, sky blue, tangerine, pink
const FABRICS = [0xe23f32, 0x55b028, 0xf0a010, 0x0c9f94, 0x7a44dc, 0x2470e4, 0xee6c10, 0xe4408c];
const fabricCache = new Map<number, THREE.MeshPhysicalMaterial>();
export function fabric(c: number, worn = false) {
  const key = c + (worn ? 0.5 : 0);
  if (!fabricCache.has(key)) {
    const col = new THREE.Color(c); if (worn) col.lerp(new THREE.Color(0xb8aea4), 0.3);
    fabricCache.set(key, new THREE.MeshPhysicalMaterial({
      color: col, roughness: 0.85, metalness: 0, sheen: 0.25, sheenRoughness: 0.5,
      sheenColor: col.clone().lerp(new THREE.Color(0xffffff), 0.2), bumpMap: weave, bumpScale: 0.6, envMapIntensity: 0.5,
      emissive: col, emissiveIntensity: 0.08,   // a little of its own colour, so it never goes muddy in the dim couch
    }));
  }
  return fabricCache.get(key)!;
}
const wood = new THREE.MeshPhysicalMaterial({ color: 0x9a6236, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 });
const brass = new THREE.MeshPhysicalMaterial({ color: 0xf0c060, metalness: 0.8, roughness: 0.3 });
const steel = new THREE.MeshPhysicalMaterial({ color: 0xc8d0dc, metalness: 0.8, roughness: 0.3 });
const stuffing = new THREE.MeshPhysicalMaterial({ color: 0xe8e2d6, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xffffff) });
const darkHole = new THREE.MeshBasicMaterial({ color: 0x0a0608 });

const geo = new Map<string, THREE.BufferGeometry>();
const rb = (w: number, h: number, d: number, r: number) => {
  const k = `${w.toFixed(2)}|${h.toFixed(2)}|${d.toFixed(2)}|${r.toFixed(2)}`;
  if (!geo.has(k)) geo.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)));
  return geo.get(k)!;
};
const BUTTON = new THREE.SphereGeometry(0.035, 8, 6);
const LEG = new THREE.CylinderGeometry(0.035, 0.022, 0.22, 8);
const WHEEL = (() => { const g = new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12); g.rotateX(Math.PI / 2); return g; })();
const D = 0.9;          // seat depth (towards the camera)
const TOP = 0.17;       // the seat top: what you land on (PLAT_H / 2)

function legs(g: THREE.Group, w: number, y: number, mat = wood) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const l = new THREE.Mesh(LEG, mat); l.position.set(sx * (w / 2 - 0.1), y, sz * (D / 2 - 0.12)); g.add(l);
  }
}
function tufts(g: THREE.Group, w: number, y: number, z: number, mat: THREE.Material, rows = 2) {
  const n = Math.max(2, Math.round(w / 0.32));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(BUTTON, mat);
    b.position.set(-w / 2 + (i + 0.5 + (r % 2) * 0.5) * (w / n) - (r % 2 ? w / n / 2 : 0), y + r * 0.2, z);
    if (Math.abs(b.position.x) < w / 2 - 0.05) g.add(b);
  }
}

function sofa(w: number, c: number) {
  const g = new THREE.Group(); const f = fabric(c);
  const base = new THREE.Mesh(rb(w, 0.2, D, 0.06), f); base.position.y = -0.07; g.add(base);
  const n = w > 1.6 ? 3 : 2, cw = w / n;
  for (let i = 0; i < n; i++) { const cu = new THREE.Mesh(rb(cw - 0.02, 0.16, D - 0.04, 0.07), f); cu.position.set(-w / 2 + cw * (i + 0.5), TOP - 0.08, 0.01); g.add(cu); }
  const back = new THREE.Mesh(rb(w + 0.1, 0.62, 0.24, 0.1), f); back.position.set(0, TOP + 0.2, -D / 2 + 0.04); g.add(back);
  tufts(g, w, TOP + 0.12, -D / 2 + 0.165, f);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(rb(0.2, 0.46, D + 0.02, 0.09), f); arm.position.set(s * (w / 2 + 0.08), TOP - 0.02, 0); g.add(arm);
  }
  legs(g, w + 0.1, -0.27);
  return g;
}
function armchair(w: number, c: number) {
  const g = new THREE.Group(); const f = fabric(c);
  const base = new THREE.Mesh(rb(w, 0.24, D, 0.08), f); base.position.y = -0.05; g.add(base);
  const cu = new THREE.Mesh(rb(w - 0.04, 0.14, D - 0.06, 0.07), f); cu.position.set(0, TOP - 0.07, 0.02); g.add(cu);
  const back = new THREE.Mesh(rb(w + 0.16, 0.9, 0.26, 0.14), f); back.position.set(0, TOP + 0.32, -D / 2 + 0.03); g.add(back);
  for (const s of [-1, 1]) {   // wings and rolled arms
    const wing = new THREE.Mesh(rb(0.16, 0.7, 0.36, 0.08), f); wing.position.set(s * (w / 2 + 0.1), TOP + 0.3, -D / 2 + 0.16); g.add(wing);
    const arm = new THREE.Mesh(rb(0.18, 0.36, D, 0.09), f); arm.position.set(s * (w / 2 + 0.09), TOP - 0.03, 0.02); g.add(arm);
  }
  tufts(g, w, TOP + 0.2, -D / 2 + 0.17, f, 2);
  legs(g, w + 0.16, -0.27);
  return g;
}
// a beanbag chair: a fat squashy sack, flat enough on top to land on, with a little knot
const BEAN = (() => {
  const g = new THREE.SphereGeometry(1, 28, 18);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const y = v.y > 0.55 ? 0.55 + (v.y - 0.55) * 0.25 : v.y < -0.5 ? -0.5 + (v.y + 0.5) * 0.3 : v.y;   // sat-on top, flat bottom
    const bulge = 1 + (v.y < 0 ? 0.12 * (1 + v.y) : 0) + Math.sin(Math.atan2(v.z, v.x) * 5) * 0.025;       // sags wider low down, soft folds
    p.setXYZ(i, v.x * bulge, y, v.z * bulge);
  }
  g.computeVertexNormals();
  return g;
})();
function beanbag(w: number, c: number) {
  const g = new THREE.Group(); const f = fabric(c);
  const H = 0.62, top = 0.55 + 0.45 * 0.25;   // the mesh's top in its own units
  const body = new THREE.Mesh(BEAN, f); body.scale.set(w / 2 / 1.12, H / (top + 0.65), D / 2 / 1.12);
  body.position.y = TOP - top * body.scale.y; g.add(body);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 36), fabric(c, true)); seam.rotation.x = Math.PI / 2;
  seam.scale.set(w / 2 * 0.93, D / 2 * 0.93, 1); seam.position.y = TOP - 0.2; g.add(seam);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), f); knot.position.set(w * 0.3, TOP - 0.05, D * 0.2); g.add(knot);
  return g;
}
// a chaise longue: one long cushion, a low back, and a tall curled headrest at one end
function chaise(w: number, c: number, flip: boolean) {
  const g = new THREE.Group(); const f = fabric(c);
  const base = new THREE.Mesh(rb(w, 0.2, D, 0.06), f); base.position.y = -0.07; g.add(base);
  const cu = new THREE.Mesh(rb(w - 0.04, 0.16, D - 0.04, 0.07), f); cu.position.set(0, TOP - 0.08, 0.01); g.add(cu);
  const back = new THREE.Mesh(rb(w * 0.62, 0.34, 0.2, 0.09), f); back.position.set(-w * 0.19, TOP + 0.1, -D / 2 + 0.04); g.add(back);
  const head = new THREE.Mesh(rb(0.24, 0.66, D + 0.02, 0.11), f); head.position.set(-w / 2 - 0.06, TOP + 0.12, 0); head.rotation.z = 0.16; g.add(head);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, D + 0.04, 16), f); roll.rotation.x = Math.PI / 2; roll.position.set(-w / 2 - 0.13, TOP + 0.46, 0); g.add(roll);
  const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, D * 0.8, 14), fabric(FABRICS[(FABRICS.indexOf(c) + 3) % FABRICS.length])); bolster.rotation.x = Math.PI / 2; bolster.position.set(-w / 2 + 0.2, TOP + 0.1, 0.02); g.add(bolster);
  tufts(g, w * 0.55, TOP + 0.08, -D / 2 + 0.145, f, 1);
  legs(g, w + 0.06, -0.27, brass);
  if (flip) g.scale.x = -1;
  return g;
}
function footstool(w: number, c: number, castors = false) {
  const g = new THREE.Group(); const f = fabric(c);
  const pad = new THREE.Mesh(rb(w, 0.18, D * 0.8, 0.08), f); pad.position.y = TOP - 0.09; g.add(pad);
  const apron = new THREE.Mesh(rb(w - 0.06, 0.1, D * 0.74, 0.02), wood); apron.position.y = TOP - 0.22; g.add(apron);
  const props: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const l = new THREE.Mesh(LEG, wood); l.position.set(sx * (w / 2 - 0.1), -0.2, sz * (D * 0.4 - 0.1)); g.add(l);
    if (castors) { const wh = new THREE.Mesh(WHEEL, brass); wh.position.set(sx * (w / 2 - 0.1), -0.35, sz * (D * 0.4 - 0.1)); g.add(wh); props.push(wh); }
  }
  return { g, props };
}
function pillow(w: number, c: number) {
  const g = new THREE.Group(); const f = fabric(c);
  // a fat scatter cushion lying flat, button in the middle
  const p = new THREE.Mesh(rb(w, 0.34, D * 0.85, 0.16), f); p.position.y = TOP - 0.17; g.add(p);
  const btn = new THREE.Mesh(BUTTON, f); btn.position.set(0, TOP - 0.005, 0); g.add(btn);
  const piping = new THREE.Mesh(rb(w + 0.03, 0.05, D * 0.85 + 0.03, 0.02), f); piping.position.y = TOP - 0.17; g.add(piping);
  for (const sx of [-1, 1]) {   // corner tassels
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), brass); t.position.set(sx * (w / 2 - 0.02), TOP - 0.2, D * 0.38); t.rotation.z = sx * 0.6; g.add(t);
  }
  return g;
}

// the coil spring that pokes out of a torn cushion: lands you sky high
const SPRING_GEO = (() => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 5; pts.push(new THREE.Vector3(Math.cos(a) * 0.2, i / 120 * 0.5, Math.sin(a) * 0.2)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.025, 6);
})();
function springSeat(w: number, c: number) {
  const g = new THREE.Group(); const f = fabric(c, true);
  const cu = new THREE.Mesh(rb(w, 0.2, D, 0.09), f); cu.position.y = -0.18; g.add(cu);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20), darkHole); hole.rotation.x = -Math.PI / 2; hole.position.y = -0.075; g.add(hole);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.08 + Math.random() * 0.05, 8, 6), stuffing); const a = i / 5 * Math.PI * 2; s.position.set(Math.cos(a) * 0.3, -0.07, Math.sin(a) * 0.25); g.add(s); }
  const coil = new THREE.Group();
  const sp = new THREE.Mesh(SPRING_GEO, steel); sp.position.y = -0.33; coil.add(sp);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 20), steel); cap.position.y = TOP - 0.015; coil.add(cap);
  g.add(coil);
  return { g, coil };
}
// worn-out seat cushion in three tired pieces, stuffing poking out: gives way under you
function wornPieces(w: number, c: number) {
  const f = fabric(c, true);
  const out: THREE.Mesh[] = []; const n = 3, pw = w / n;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(rb(pw - 0.05, 0.3, D * 0.9, 0.1), f);
    m.position.x = -w / 2 + pw * (i + 0.5); m.rotation.z = (Math.random() - 0.5) * 0.06;
    for (let k = 0; k < 2; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.06 + Math.random() * 0.04, 8, 6), stuffing); s.position.set((Math.random() - 0.5) * pw * 0.5, 0.14, (Math.random() - 0.5) * 0.4); m.add(s); }
    out.push(m);
  }
  return out;
}

// the TV remote: press its glowing button for a super boost
export function makeRemote() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(rb(0.32, 0.9, 0.1, 0.05), new THREE.MeshPhysicalMaterial({ color: 0x1c1c22, roughness: 0.4, clearcoat: 0.6 }));
  g.add(body);
  const red = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14), new THREE.MeshBasicMaterial({ color: 0xff3a4a }));
  red.rotation.x = Math.PI / 2; red.position.set(0, 0.32, 0.055); g.add(red);
  const btnM = new THREE.MeshPhysicalMaterial({ color: 0x6a6a74, roughness: 0.5 });
  for (let r = 0; r < 4; r++) for (let cI = 0; cI < 3; cI++) {
    const b = new THREE.Mesh(rb(0.06, 0.04, 0.03, 0.012), btnM); b.position.set((cI - 1) * 0.085, 0.12 - r * 0.1, 0.055); g.add(b);
  }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3a4a, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.set(0, 0.32, 0.06); glow.name = 'glow'; g.add(glow);
  return g;
}

// ---------- round 20 review (Luke: "do we have the right platforms? the right look? colour?"): picture options only.
// ?plat=a  every plain seat is a cushion off the family's own couch (one colour); colour tells you what a seat does
// ?plat=c  the couch's insides: pine slats, a webbing strap that slides, a cracked slat, a spring on a slat
// (?plat=b is Dad's stuff standing in for seats: world.ts add). Nothing here is on unless the address asks for it.
export const PLAT_STYLE = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('plat') ?? '' : '';   // Luke 2026-12-05 (later): "we go back to the original couches as platforms. it was just cooler". ?plat=a&cush=7 is the plaid cushions
let COUCH_TAN = 0xb5713a, SLIDE_TEAL = 0x4d8a84;   // the living room couch's own rust (Luke 2026-12-05: "Couch Now over the Dusty Brown")
/** round 20 pictures: try another pair of colours (safe, sliding) */
export function setTone(tan: number, teal: number) { COUCH_TAN = tan; SLIDE_TEAL = teal; }
/** which cushion (?cush=1..9, the viewer sets it): 1 corduroy like the family couch, 2 plump with a button, 3 boxed with piping,
 *  4 striped, 5 tufted, 6 two seats, 7 plaid, 8 patched, 9 quilted. flat (?flat=1): seen straight on, a little lower. */
const q20 = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
export const CUSH = { n: +(q20.get('cush') ?? 7) || 7,   /* Luke 2026-12-05: "plaid a little top down wins" */ flat: q20.get('flat') === '1', wale: +(q20.get('wale') ?? 0) || 0 };
/** ?ang=1..3: every seat is seen from the same side, a little from above and from one end (1 slight, 2 middle, 3 full three-quarter).
 *  The game's camera has depth, so without this a seat high on the screen shows its underside and a low one its top. */
export const ANG = +(q20.get('ang') ?? 4) || 0;
const TILT = [0, 0.2, 0.38, 0.6, 0.3, 0], YAW = [0, 0.12, 0.25, 0.45, 0, 0];   // 4: a little top down, no side (Luke: "angled is a no go"); 5: dead straight on
export function faceSeat(g: THREE.Object3D, x: number, y: number, camX: number, camY: number, camD: number) {
  if (!ANG || PLAT_STYLE !== 'a') return;
  g.rotation.x = TILT[ANG] + Math.atan2(y - camY, camD); g.rotation.y = YAW[ANG] - Math.atan2(x - camX, camD);
}
// corduroy: `wale` 0 as first shown, 1 calmer (softer ribs), 2 wide wale (half as many, soft), 3 barely there
const cordTex = (n: number, lo: string) => { const t = canvasTex(64, (g, s) => { const gr = g.createLinearGradient(0, 0, s, 0); gr.addColorStop(0, lo); gr.addColorStop(0.3, '#ffffff'); gr.addColorStop(0.7, '#ffffff'); gr.addColorStop(1, lo); g.fillStyle = gr; g.fillRect(0, 0, s, s); }); t.repeat.set(n, 1); t.colorSpace = THREE.SRGBColorSpace; return t; };
const cordCache = new Map<string, THREE.Material>();
function cord(c: number, w: number) {
  const wl = CUSH.wale, n = Math.max(3, Math.round(w / (wl === 2 ? 0.23 : 0.115))), k = c + '|' + n + '|' + wl;
  if (!cordCache.has(k)) { const m = fabric(c).clone(); m.map = cordTex(n, ['#9a9a9a', '#c4c4c4', '#bcbcbc', '#dedede'][wl] ?? '#9a9a9a'); m.bumpMap = null; cordCache.set(k, m); }
  return cordCache.get(k)!;
}
const flat = (c: number, k = 1) => { const key = c * 10 + Math.round(k * 4); if (!pipeCache.has(key)) pipeCache.set(key, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); return pipeCache.get(key)!; };
// a pattern painted in the cushion's own colour, a lighter and a darker shade of it
const patCache = new Map<string, THREE.Material>();
function pattern(c: number, kind: 'stripe' | 'plaid' | 'quilt', w: number) {
  const rep = kind === 'stripe' ? 1 : Math.max(2, Math.round(w / (kind === 'plaid' ? 0.42 : 0.36))), key = kind + c + '|' + rep;
  if (!patCache.has(key)) {
    const hex = (v: THREE.Color) => '#' + v.getHexString(), base = new THREE.Color(c), lite = base.clone().lerp(new THREE.Color(0xfff2d8), 0.55), dark = base.clone().multiplyScalar(0.5);
    const t = canvasTex(128, (g, s) => {
      g.fillStyle = hex(base); g.fillRect(0, 0, s, s);
      if (kind === 'stripe') for (const x0 of [0.2, 0.68]) { g.fillStyle = hex(lite); g.fillRect(s * x0, 0, s * 0.09, s); g.fillStyle = hex(dark); g.fillRect(s * (x0 + 0.105), 0, s * 0.035, s); }
      else if (kind === 'plaid') {
        g.globalAlpha = 0.55; g.fillStyle = hex(dark); g.fillRect(s * 0.1, 0, s * 0.3, s); g.fillRect(0, s * 0.1, s, s * 0.3);
        g.fillStyle = hex(lite); g.fillRect(s * 0.62, 0, s * 0.1, s); g.fillRect(0, s * 0.62, s, s * 0.1);
        g.globalAlpha = 0.9; g.fillStyle = hex(dark); g.fillRect(s * 0.84, 0, s * 0.03, s); g.fillRect(0, s * 0.84, s, s * 0.03); g.globalAlpha = 1;
      } else { g.strokeStyle = hex(dark); g.lineWidth = 5; g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s, s / 2); g.lineTo(s / 2, s); g.lineTo(0, s / 2); g.closePath(); g.stroke(); }
    });
    t.repeat.set(rep, 1); t.colorSpace = THREE.SRGBColorSpace;
    const m = fabric(c).clone(); m.color.set(0xffffff); m.map = t; m.emissive.set(0x000000); m.sheenColor.set(0x000000); if (kind !== 'quilt') m.bumpMap = null; patCache.set(key, m);
  }
  return patCache.get(key)!;
}
function cushion(w: number, c: number) {
  const g = new THREE.Group(); const f = fabric(c), dz = D * 0.88, n = CUSH.n, zf = dz / 2;
  const mid = TOP - 0.18, welt = (y = mid, h = 0.04) => { const p = new THREE.Mesh(rb(w + 0.035, h, dz + 0.035, 0.018), pipeM(c)); p.position.y = y; g.add(p); };
  const btn = (x: number, k = 1.8) => { const b = new THREE.Mesh(BUTTON, pipeM(c)); b.scale.setScalar(k); b.position.set(x, mid, zf + 0.005); g.add(b); };
  const soft = (mat: THREE.Material, r = 0.13, ww = w, x = 0) => { const body = new THREE.Mesh(rb(ww, 0.36, dz, r), mat); body.position.set(x, mid, 0); g.add(body); };
  if (n === 2) {          // plump: a fat soft pillow of a cushion, pinched by one button
    const body = new THREE.Mesh(rb(w, 0.44, dz, 0.21), f); body.position.y = TOP - 0.22; g.add(body);
    const seam = new THREE.Mesh(rb(w + 0.02, 0.022, dz + 0.02, 0.01), pipeM(c)); seam.position.y = TOP - 0.22; g.add(seam);
    const b = new THREE.Mesh(BUTTON, pipeM(c)); b.scale.setScalar(2.2); b.position.set(0, TOP - 0.2, zf + 0.005); g.add(b);
  } else if (n === 3) {   // boxed: square shoulders, a flat top, piping round the top and bottom edge
    const body = new THREE.Mesh(rb(w, 0.34, dz, 0.05), f); body.position.y = TOP - 0.17; g.add(body);
    welt(TOP - 0.035, 0.045); welt(TOP - 0.305, 0.045);
    const top = new THREE.Mesh(rb(w - 0.06, 0.02, dz - 0.06, 0.008), flat(c, 1.12)); top.position.y = TOP - 0.008; g.add(top);
  } else if (n === 4) { soft(pattern(c, 'stripe', w)); welt(mid, 0.035); }                 // striped
  else if (n === 5) {     // tufted: three buttons, each pulling a little crease
    soft(f, 0.16);
    for (const x of [-w * 0.28, 0, w * 0.28]) { btn(x); for (const sy of [-1, 1]) { const cr = new THREE.Mesh(rb(0.016, 0.1, 0.01, 0.005), pipeM(c)); cr.position.set(x, mid + sy * 0.1, zf + 0.004); g.add(cr); } }
  } else if (n === 6) {   // two seats: the couch's two seat cushions, side by side
    for (const sx of [-1, 1]) { soft(f, 0.12, w / 2 - 0.015, sx * w / 4); const p = new THREE.Mesh(rb(w / 2 + 0.01, 0.04, dz + 0.035, 0.018), pipeM(c)); p.position.set(sx * w / 4, mid, 0); g.add(p); }
  } else if (n === 7) { soft(pattern(c, 'plaid', w)); welt(mid, 0.035); }                  // plaid
  else if (n === 8) {     // patched: mended more than once
    soft(f); welt();
    const edge = new THREE.Mesh(rb(0.46, 0.3, 0.02, 0.02), pipeM(c)); edge.position.set(w * 0.16, mid + 0.005, zf + 0.0); edge.rotation.z = -0.12; g.add(edge);
    const patch = new THREE.Mesh(rb(0.4, 0.24, 0.02, 0.02), flat(0x6f8fa8)); patch.position.set(w * 0.16, mid + 0.005, zf + 0.006); patch.rotation.z = -0.12; g.add(patch);
    const p2 = patch.clone(); p2.rotation.set(-Math.PI / 2, 0, 0.2); p2.scale.set(0.8, 1.1, 1); p2.position.set(-w * 0.2, TOP + 0.002, 0.05); g.add(p2);   // and one on top, seen from above
    for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(rb(0.012, 0.05, 0.01, 0.004), pipeM(c)); st.position.set(-w * 0.22 + i * 0.045, mid + 0.02, zf + 0.004); st.rotation.z = i % 2 ? 0.5 : -0.5; g.add(st); }
  } else if (n === 9) { soft(pattern(c, 'quilt', w), 0.14); }                             // quilted
  else { soft(cord(c, w)); welt(); }                                                      // corduroy: the family couch's own cushion
  if (!CUSH.flat) return g;
  const o = new THREE.Group(); g.scale.set(1, 0.86, 0.22); g.position.y = TOP * (1 - 0.86); o.add(g); return o;   // straight on: no top to see, a little lower
}
/** round 20 (Luke: "lose the white fluff around the springs ... the spring should be bigger, sometimes you land beside the
 *  spring but still get the enhanced bounce"): one wide spring across most of the cushion, nothing else on it */
/** how far from the middle of a spring cushion still counts as landing on the spring (main.ts): beside it is a plain bounce */
export const SPRING_HALF = 0.5;
function bigSpring(w: number, c: number) {
  const g = new THREE.Group(); const cu = cushion(w, c); cu.position.y = -0.25; g.add(cu);
  // the coil stands on the cushion (its top is at -0.08) and comes up to the landing height
  // Luke 2026-12-05: "the spring is too wide now ... put it back to not as wide": about the old size (SPRING_HALF is what counts as landing on it)
  const coil = new THREE.Group(), k = 1.3, kz = CUSH.flat ? 0.3 : 1.3; void w;
  const sp = new THREE.Mesh(SPRING_GEO, steel); sp.position.y = -0.1; sp.scale.set(k, 0.5, kz); coil.add(sp);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.04, 24), steel); cap.scale.set(k, 1, kz); cap.position.y = TOP - 0.02; coil.add(cap);
  g.add(coil); return { g, coil };
}
const pipeCache = new Map<number, THREE.MeshBasicMaterial>();
const pipeM = (c: number) => { if (!pipeCache.has(c)) pipeCache.set(c, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.55) })); return pipeCache.get(c)!; };
const pine = new THREE.MeshPhysicalMaterial({ color: 0xd9a25e, roughness: 0.7, emissive: 0x4a3010, emissiveIntensity: 0.3 });
const pineDark = new THREE.MeshBasicMaterial({ color: 0x8a5f34 });
const jute = new THREE.MeshPhysicalMaterial({ color: 0xcdb98a, roughness: 0.95, bumpMap: weave, bumpScale: 0.9, emissive: 0x3a3020, emissiveIntensity: 0.25 });
const juteRed = new THREE.MeshBasicMaterial({ color: 0xb8443a });
function slat(w: number, cracked = false) {
  const g = new THREE.Group();
  const pl = new THREE.Mesh(rb(w, 0.28, D * 0.72, 0.035), pine); pl.position.y = TOP - 0.14; g.add(pl);
  for (const [gx, gw] of [[-w * 0.18, w * 0.42], [w * 0.2, w * 0.3], [-w * 0.05, w * 0.2]]) {   // grain
    const l = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.012, 0.01), pineDark); l.position.set(gx, TOP - 0.06 - Math.abs(gx) * 0.12, D * 0.36 + 0.004); g.add(l);
  }
  if (!cracked) for (const sx of [-1, 1]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), steel); n.position.set(sx * (w / 2 - 0.12), TOP + 0.005, 0.1); g.add(n); }
  return g;
}
function strap(w: number) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(rb(w, 0.2, D * 0.6, 0.05), jute); b.position.y = TOP - 0.1; g.add(b);
  for (const z of [-0.14, 0.14]) { const s = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.012, 0.05), juteRed); s.position.set(0, TOP + 0.002, z); g.add(s); }
  const fr = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.06, 0.012), juteRed); fr.position.set(0, TOP - 0.1, D * 0.3 + 0.004); g.add(fr);
  const props: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, D * 0.62, 12), steel); t.rotation.x = Math.PI / 2; t.position.set(sx * (w / 2 + 0.03), TOP - 0.1, 0); g.add(t); }
  return { g, props };
}
// LEVEL 2 (Luke 2026-12-05, "looking good" on the picture): crackers off the party tray. Saltine, round and wheat to stand on,
// a wheat cracker that slides, a saltine that snaps in three when you land, and a round one with a dollop of red pepper jelly
// for the spring. Sat a little low so the cracker's top is where Dad lands.
// level 2's fondue flood (Luke 2026-12-09): the sliding seats are bread cubes on long fondue forks poking in from the side wall.
// Second pass (Luke: "i cant tell those are bread" on forks): a big toasted cube, its bottom half dipped in gold cheese with
// drips, a two-pronged fork through it and the fork's red-tipped wooden handle on screen
const BREAD = { crumb: new THREE.MeshStandardMaterial({ color: 0xeccb85, roughness: 0.95 }), crust: new THREE.MeshStandardMaterial({ color: 0xb8702c, roughness: 0.8 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xe4e8ee, metalness: 0.9, roughness: 0.22 }), grip: new THREE.MeshStandardMaterial({ color: 0x6b3d1e, roughness: 0.55 }),
  tip: new THREE.MeshStandardMaterial({ color: 0xc8352f, roughness: 0.45 }),
  cheese: new THREE.MeshStandardMaterial({ color: 0xffc22e, roughness: 0.3, emissive: 0x7a4300, emissiveIntensity: 0.35 }) };
function breadFork(w: number, side: number) {
  const g = new THREE.Group(), cw = Math.min(Math.max(w, 1.15), 1.4), h = 0.95;
  // the crust is the cube; the front face shows the pale soft crumb inside
  const cube = new THREE.Mesh(rb(cw, h, 0.9, 0.16), BREAD.crust); cube.position.y = -h / 2 + 0.05; g.add(cube);
  const face = new THREE.Mesh(rb(cw - 0.16, h - 0.18, 0.06, 0.06), BREAD.crumb); face.position.set(0, -h / 2 + 0.07, 0.44); g.add(face);
  // dipped: the bottom half coated in cheese, with drips hanging off
  const coat = new THREE.Mesh(rb(cw + 0.06, h * 0.46, 0.96, 0.18), BREAD.cheese); coat.position.y = -h + 0.05 + h * 0.23; g.add(coat);
  for (const [dx, len] of [[-0.32, 0.32], [0.05, 0.5], [0.36, 0.24]] as const) {
    const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, len, 4, 8), BREAD.cheese); d.position.set(dx * cw, -h + 0.05 - len / 2, 0.36); g.add(d);
  }
  // the fork: two prongs through the cube, a steel shaft out toward the wall, a wooden handle with a red tip
  const fy = -h * 0.42;
  for (const z of [-0.12, 0.12]) { const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, cw + 0.4, 8), BREAD.steel); prong.rotation.z = Math.PI / 2; prong.position.set(-side * 0.15, fy, z); g.add(prong); }
  const L = 2.6, shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, L, 10), BREAD.steel);
  shaft.rotation.z = Math.PI / 2; shaft.position.set(side * (cw / 2 + L / 2), fy, 0); g.add(shaft);
  const HL = 6, handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, HL, 12), BREAD.grip);
  handle.rotation.z = Math.PI / 2; handle.position.set(side * (cw / 2 + L + HL / 2), fy, 0); g.add(handle);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), BREAD.tip); tip.position.set(side * (cw / 2 + L - 0.02), fy, 0); tip.scale.set(0.7, 1, 1); g.add(tip);
  return g;
}
function crackerSeat(type: PType, w: number, group: THREE.Group, p: Platform) {
  const put = (m: THREE.Object3D, x = 0) => { m.position.set(x, TOP - 0.12, 0); group.add(m); return m; };
  if (type === 'crumble') {
    const n = 3, pw = w / n;
    p.pieces = [0, 1, 2].map((i) => { const h = new THREE.Group(); h.add(cracker('saltine', pw - 0.03)); put(h, -w / 2 + pw * (i + 0.5)); h.rotation.z = (i - 1) * 0.05; return { m: h, vx: 0, vy: 0, vr: 0 }; });
  } else if (type === 'moving' && SEATS.fork) {
    const m = put(breadFork(w, p.x > 0 ? 1 : -1)); m.position.y = TOP; p.body = m;
  } else if (type === 'spring') {
    const m = put(cracker('jelly', Math.max(w, 1.3))); p.body = m;
  } else {
    const kinds: CrackerKind[] = type === 'moving' ? ['wheat'] : w > 1.85 ? ['saltine', 'wheat'] : ['saltine', 'round', 'wheat'];
    const k = kinds[Math.abs(Math.floor(p.y * 1.7 + p.x * 3)) % kinds.length];
    const m = put(cracker(k, w)); p.body = m;
  }
  return true;
}
function styled(type: PType, w: number, group: THREE.Group, p: Platform): boolean {
  if (SEATS.theme === 'cracker' && type !== 'star') return crackerSeat(type, w, group, p);
  const a = PLAT_STYLE === 'a', c = PLAT_STYLE === 'c';
  if (!a && !c) return false;
  if (type === 'crumble') {
    if (a) {   // Luke 2026-12-05: the patched cushion is the one that gives a single bounce and goes up in a puff of fluff
      const keep = CUSH.n; CUSH.n = 8; const m = cushion(w, COUCH_TAN); CUSH.n = keep; group.add(m); p.pieces = [{ m, vx: 0, vy: 0, vr: 0 }]; p.body = m;
    }
    else { const n = 3, pw = w / n; p.pieces = [0, 1, 2].map((i) => { const m = slat(pw - 0.06, true); const h = new THREE.Group(); h.add(m); h.position.set(-w / 2 + pw * (i + 0.5), (i - 1) * 0.03, 0); h.rotation.z = (i - 1) * 0.14 + 0.05; group.add(h); return { m: h, vx: 0, vy: 0, vr: 0 }; }); }
  } else if (type === 'moving') {
    if (a) { const g = cushion(w, SLIDE_TEAL); group.add(g); p.body = g; }
    else { const s = strap(w); group.add(s.g); p.body = s.g; p.props = s.props; }
  } else if (type === 'spring') {
    const s = a ? bigSpring(Math.max(w, 1.1), COUCH_TAN) : springSeat(Math.max(w, 1.1), 0xdcb07a);
    if (c) { const cu = s.g.children[0] as THREE.Mesh; cu.geometry = rb(Math.max(w, 1.1), 0.2, D * 0.72, 0.035); cu.material = pine; }
    group.add(s.g); p.body = s.g; p.spring = s.coil;
  } else {
    const body = a ? cushion(w, COUCH_TAN) : slat(w);
    group.add(body); p.body = body;
    if (type === 'star') { const rm = makeRemote(); rm.position.y = 0.95; group.add(rm); p.star = rm; }
  }
  return true;
}

export function makeFurniture(type: PType, x: number, y: number, w: number, ci: number): Platform {
  const group = new THREE.Group();
  const p: Platform = { type, x, y, w, vx: 0, group, alive: true, broken: false, t: Math.random() * 10, bounce: 0, props: [] };
  const c = FABRICS[ci % FABRICS.length];
  if (styled(type, w, group, p)) { /* round 20 picture options */ }
  else if (type === 'crumble') {
    p.pieces = wornPieces(w, c).map((m) => { group.add(m); return { m, vx: 0, vy: 0, vr: 0 }; });
  } else if (type === 'moving') {
    const fs = footstool(w, c, true); group.add(fs.g); p.body = fs.g; p.props = fs.props;
  } else if (type === 'spring') {
    const s = springSeat(Math.max(w, 1.1), c); group.add(s.g); p.body = s.g; p.spring = s.coil;
  } else {
    // a mix of furniture: sofas for the long ones, chairs, poufs, stools and pillows otherwise
    const r = (ci * 7 + Math.floor(Math.abs(y) * 3)) % 10;
    const body = w > 1.75 && r < 4 ? sofa(w, c) : w > 1.75 && r < 6 ? chaise(w, c, ci % 2 === 0)
      : w > 1.75 ? (r < 7 ? footstool(w, c).g : pillow(w, c))
      : r < 3 ? armchair(w, c) : r < 5 ? beanbag(w, c) : r < 6 ? pillow(w, c) : r < 8 ? (w > 1.25 ? chaise(w, c, ci % 2 === 0) : sofa(w, c)) : footstool(w, c).g;
    // something is off: now and then a piece sits at a slightly wrong angle
    if (r === 9) body.rotation.y = 0.35;
    group.add(body); p.body = body;
    if (type === 'star') { const rm = makeRemote(); rm.position.y = 0.95; group.add(rm); p.star = rm; }
    if (type === 'boostgap') {
      // loose threads drifting upward hint that there's a long way to go
      for (let i = 0; i < 3; i++) {
        const ch = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.18, 3), new THREE.MeshBasicMaterial({ color: 0xe8dcc8, transparent: true, opacity: 0.7 }));
        ch.position.set(0, 0.45 + i * 0.28, 0.3); group.add(ch); p.props!.push(ch);
      }
    }
  }
  group.position.set(x, y, 0);
  return p;
}

// ---------- couch finds: lost things you bring back to the house ----------
/** Bertram's brass key (Luke, 2026-11-29: "let's make it appear at 400"). The whole story waits on it, so it is not left to
 *  luck: once Bertram has asked for it, it is waiting on the first free seat past this height on every climb until it has
 *  come home (world.ts `wantKey`). Before he has asked it can still turn up by luck, but only above this height. */
export const KEY_M = 300;   // was 400; Luke 2026-11-30: nobody in the family could reach 400
export interface FindDef { id: string; name: string; text: string; minM: number; weight: number; worth: number; make: () => THREE.Object3D }
const M = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, ...extra });
export const FINDS: FindDef[] = [
  { id: 'cheese', name: 'Old Block of Cheese', minM: 0, weight: 5, worth: 5, text: 'Nobody remembers putting it there. It has been there a long time.', make: () => {
    const g = new THREE.Group();
    const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 3, 1), M(0xe8c15a, { roughness: 0.7 })); wedge.rotation.y = Math.PI / 6; g.add(wedge);
    const holeM = M(0xb08a30);
    for (const [hx, hy] of [[0.05, 0.03], [-0.08, -0.04], [0.12, -0.05]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), holeM); h.position.set(hx, hy, 0.13); g.add(h); }
    const mold = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M(0x7a9a6a)); mold.scale.set(1, 0.3, 1); mold.position.set(-0.05, 0.11, 0.02); g.add(mold);
    return g; } },
  { id: 'bone', name: "George's Hidden Bone", minM: 0, weight: 4, worth: 6, text: 'George hid this. He knows you found it. He is not happy.', make: () => {
    const g = new THREE.Group(); const m = M(0xefe6d2, { roughness: 0.5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10), m); shaft.rotation.z = Math.PI / 2; g.add(shaft);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), m); k.position.set(sx * 0.22, sy * 0.05, 0); g.add(k); }
    return g; } },
  { id: 'button', name: 'Lost Button', minM: 0, weight: 6, worth: 3, text: 'Four holes. It came off something. Nobody can work out what.', make: () => {
    const g = new THREE.Group(); const m = M(0x8a3a4a, { roughness: 0.3, clearcoat: 1 });
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24), m); d.rotation.x = Math.PI / 2; g.add(d);
    for (const [hx, hy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.025, 8), darkHole); h.position.set(hx * 0.05, hy * 0.05, 0.027); g.add(h); }
    return g; } },
  { id: 'crayon', name: 'Purple Crayon', minM: 40, weight: 4, worth: 4, text: 'Worn down to a nub. Someone drew something with it, somewhere.', make: () => {
    const g = new THREE.Group(); const m = M(0x7a4ac8, { roughness: 0.55 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 10), m); g.add(b);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 10), m); tip.position.y = 0.24; g.add(tip);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.063, 0.2, 10), M(0xe8e0d0)); wrap.position.y = -0.04; g.add(wrap);
    g.rotation.z = 0.9; return g; } },
  { id: 'marble', name: 'Swirly Marble', minM: 60, weight: 3, worth: 6, text: 'If you look into it long enough, the swirl looks back.', make: () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.62, roughness: 0.05, clearcoat: 1 })   /* round 7: see-through, not real glass: real glass made the whole view draw twice */));
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 20), new THREE.MeshBasicMaterial({ color: 0xff6a8a })); sw.rotation.set(0.6, 0.4, 0); g.add(sw);
    return g; } },
  { id: 'sock', name: 'The Odd Sock', minM: 80, weight: 3, worth: 6, text: 'So this is where they all go. This one is not like the others, though. Count the toes.', make: () => {
    const g = new THREE.Group(); const m = M(0x5a8a9a, { roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xb8e0e8) });
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 10), m); leg.position.y = 0.1; g.add(leg);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 4, 10), m); foot.rotation.z = Math.PI / 2; foot.position.set(0.12, -0.12, 0); g.add(foot);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 16), M(0xe8e0d0)); band.rotation.x = Math.PI / 2; band.position.y = 0.3; g.add(band);
    // six toes, knitted one at a time
    const toeM = M(0x86b4c2, { roughness: 0.95 });
    for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), toeM); const a = (i - 2.5) / 2.5; t.position.set(0.335 - Math.abs(a) * 0.035, -0.12 + a * 0.085, 0.03); g.add(t); }
    return g; } },
  { id: 'bobbypin', name: 'Bobby Pins', minM: 0, weight: 5, worth: 2, text: 'There are always more of these. Nobody has ever bought any.', make: () => {
    const g = new THREE.Group(); const m = M(0x3a3038, { roughness: 0.3, metalness: 0.8 });
    for (const [rz, px, py] of [[0.5, -0.04, 0.03], [-0.35, 0.05, -0.03]]) {
      const pin = new THREE.Group();
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.46, 6), m); a.position.x = -0.022;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.4, 6), m); b.position.set(0.022, 0.03, 0);
      const bend = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.013, 6, 10, Math.PI), m); bend.position.y = 0.23;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), M(0xe8c15a)); tip.position.set(-0.022, -0.23, 0);
      pin.add(a, b, bend, tip); pin.rotation.z = rz; pin.position.set(px, py, 0); g.add(pin);
    }
    return g; } },
  { id: 'earring', name: 'One Lonely Earring', minM: 20, weight: 3, worth: 6, text: 'The other one is still in the jewellery box, waiting for it.', make: () => {
    const g = new THREE.Group();
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 24), brass); hoop.position.y = 0.06; g.add(hoop);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xfbf3ea, roughness: 0.2, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(0xffd8e8) })); pearl.position.y = -0.17; g.add(pearl);
    return g; } },
  { id: 'pick', name: 'Guitar Pick', minM: 30, weight: 3, worth: 4, text: 'Worn thin at the tip. Nobody in this house plays the guitar. So whose is it?', make: () => {
    const g = new THREE.Group();
    const s = new THREE.Shape(); s.moveTo(0, -0.21); s.bezierCurveTo(0.1, -0.12, 0.22, 0.04, 0.17, 0.14); s.bezierCurveTo(0.1, 0.22, -0.1, 0.22, -0.17, 0.14); s.bezierCurveTo(-0.22, 0.04, -0.1, -0.12, 0, -0.21);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), M(0xd8563a, { roughness: 0.25, clearcoat: 1 })); m.position.z = -0.01; g.add(m);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), M(0xfbe6c8)); dot.position.set(0, 0.06, 0.012); g.add(dot);
    g.rotation.z = 0.3; return g; } },
  { id: 'die', name: 'A Single Die', minM: 50, weight: 3, worth: 5, text: 'It has been sitting on the same number for years. Nobody rolled it. It just likes that one.', make: () => {
    const g = new THREE.Group();
    const c = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.3, 0.3, 3, 0.05), M(0xf6f1e6, { roughness: 0.3, clearcoat: 0.6 })); g.add(c);
    const pip = (x: number, y: number, z: number, ax: 'x' | 'y' | 'z') => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), darkHole); d.position.set(x, y, z); if (ax === 'x') d.rotation.y = Math.PI / 2; if (ax === 'y') d.rotation.x = -Math.PI / 2; g.add(d); };
    for (const [x, y] of [[-0.08, 0.08], [0, 0], [0.08, -0.08]]) pip(x, y, 0.152, 'z');                       // three
    for (const [z, y] of [[-0.08, 0.08], [0.08, 0.08], [-0.08, -0.08], [0.08, -0.08], [0, 0]]) pip(0.152, y, z, 'x');   // five
    for (const [x, z] of [[-0.08, -0.08], [0.08, 0.08]]) pip(x, 0.152, z, 'y');                                // two
    g.rotation.set(0.5, -0.6, 0); return g; } },
  { id: 'jigsaw', name: 'The Last Jigsaw Piece', minM: 60, weight: 2, worth: 8, text: 'The puzzle on the shelf has been one piece short since before you were born. It is a piece of sky.', make: () => {
    const g = new THREE.Group(); const sky = M(0x7fb8e8, { roughness: 0.5 }), cloud = M(0xf4f8ff, { roughness: 0.6 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.32, 0.04, 2, 0.015), sky); g.add(body);
    for (const [x, y] of [[0, 0.2], [0.2, 0]]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14), sky); k.rotation.x = Math.PI / 2; k.position.set(x, y, 0); g.add(k); }
    for (const [x, y] of [[0, -0.12], [-0.12, 0]]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.06, 14), darkHole); h.position.set(x, y, 0.022); g.add(h); }
    const cl = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), cloud); cl.scale.set(1.5, 0.8, 1); cl.position.set(0.04, 0.05, 0.022); g.add(cl);
    g.rotation.z = -0.25; return g; } },
  { id: 'remote', name: 'The TV Remote', minM: 120, weight: 2, worth: 10, text: 'Everyone in the house has been looking for this for weeks.', make: () => { const r = makeRemote(); r.scale.setScalar(0.55); r.rotation.z = 0.5; return r; } },
  { id: 'key', name: 'Old Brass Key', minM: KEY_M, weight: 1, worth: 15, text: 'Too old for any lock in the house. So what does it open?', make: () => {
    const g = new THREE.Group();
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 20), brass); bow.position.x = -0.22; g.add(bow);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), brass); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.04; g.add(shaft);
    for (const [bx, bh] of [[0.18, 0.1], [0.12, 0.07]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, bh, 0.03), brass); b.position.set(bx, -bh / 2, 0); g.add(b); }
    return g; } },
];
/** one-of-a-kind finds (Luke 2026-11-30): once one is in the house it stops turning up, unless it is lost again.
 *  The rest (cheese, bones, buttons, pins, crayons, marbles) are common and keep coming. */
export const SPECIAL = ['sock', 'earring', 'pick', 'die', 'jigsaw', 'remote', 'key'];
// The standalone app has no house story: no Bertram's key, the sock is just an odd one, and the TV remote is Dad's
if (SOLO) {
  const at = FINDS.findIndex((f) => f.id === 'key'); if (at >= 0) FINDS.splice(at, 1);
  for (const f of FINDS) {
    // Dad's remote is the one thing the whole family is after: it waits up in The Lining (world.ts `sure`)
    if (f.id === 'remote') { f.name = "Dad's TV Remote"; f.minM = REMOTE_M; f.weight = 0; f.text = 'Dad lost it down the couch weeks ago. He has been watching the same channel ever since.'; }
    if (f.id === 'sock') { f.name = 'The Odd Sock'; }
    if (f.id === 'button') f.weight = 0;   // Luke 2026-12-07: one button only, the red money button (the maroon find looked like a second one)
    if (f.id === 'bone') f.weight = 0;   // the pug is gone from the game (Luke's v1 answers), so no George's bone
    if (f.id === 'earring') f.text = 'Mom has been looking for this one. The other is still in her jewellery box, waiting.';
    if (f.id === 'bone') f.text = 'George hid this. He knows you found it. He is not happy.';
  }
  const white = M(0xf4f1ea, { roughness: 0.35, clearcoat: 0.6 }), steel = M(0xc8ccd2, { roughness: 0.3, metalness: 0.85 });
  FINDS.push(
    { id: 'hairtie', name: 'Hair Tie', minM: 0, weight: 5, worth: 2, text: 'There were forty in the pack. This is the only one anybody has seen since.', make: () => {
      const g = new THREE.Group(); const m = M(0x2f8f86, { roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0xa8e8dc) });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 28), m); ring.scale.set(1, 0.86, 1); g.add(ring);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), steel); knot.scale.set(1, 0.7, 0.7); knot.position.set(0.15, -0.05, 0.01); g.add(knot);
      g.rotation.z = 0.3; return g; } },
    { id: 'brick', name: 'Toy Brick', minM: 0, weight: 5, worth: 3, text: 'Dad stepped on its brother once. He still talks about it.', make: () => {
      const g = new THREE.Group(); const m = M(0xd8402f, { roughness: 0.28, clearcoat: 0.7 });
      g.add(new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.2, 0.22, 2, 0.02), m));
      for (const x of [-0.1, 0.1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14), m); st.position.set(x, 0.125, 0); g.add(st); }
      g.rotation.set(0.25, -0.5, 0.12); return g; } },
    { id: 'granola', name: 'Half a Granola Bar', minM: 20, weight: 4, worth: 4, text: 'Somebody was saving the other half. It is still good. Probably.', make: () => {
      const g = new THREE.Group();
      const bar = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.3, 0.09, 2, 0.025), M(0xb8823e, { roughness: 0.95 })); bar.position.y = 0.08; g.add(bar);
      for (const [x, y, c] of [[-0.05, 0.14, 0x5a3418], [0.04, 0.05, 0xe8d8a8], [-0.02, -0.02, 0x5a3418], [0.06, 0.18, 0xe8d8a8]] as const) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), M(c)); b.position.set(x, y, 0.05); g.add(b); }
      const wrap = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.22, 0.12, 2, 0.02), M(0x3d7a4a, { roughness: 0.35, metalness: 0.3 })); wrap.position.y = -0.14; g.add(wrap);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.05, 0.125), M(0xf2e6c2)); band.position.y = -0.12; g.add(band);
      g.rotation.z = -0.35; return g; } },
    { id: 'candle', name: 'Birthday Candle', minM: 40, weight: 3, worth: 4, text: 'Blown out once. Whatever was wished for, it has not happened yet.', make: () => {
      const g = new THREE.Group();
      for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 10), M(i % 2 ? 0xf4f1ea : 0xe8608a, { roughness: 0.5 })); seg.position.y = -0.175 + i * 0.07; g.add(seg); }
      const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 6), M(0x2a2420)); wick.position.y = 0.245; wick.rotation.z = 0.25; g.add(wick);
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), M(0xe8608a)); drip.scale.set(1, 1.6, 1); drip.position.set(0.035, 0.14, 0.02); g.add(drip);
      g.rotation.z = 0.5; return g; } },
    { id: 'earbud', name: 'One Earbud', minM: 70, weight: 2, worth: 6, text: 'Still playing something, very quietly. Nobody knows the song.', make: () => {
      const g = new THREE.Group();
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), white); head.scale.set(1, 0.9, 0.8); head.position.y = 0.1; g.add(head);
      const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.24, 4, 10), white); stem.position.set(0.03, -0.1, 0); g.add(stem);
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), darkHole); mesh.position.set(-0.03, 0.12, 0.078); g.add(mesh);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 10), steel); tip.position.set(0.03, -0.255, 0); g.add(tip);
      g.rotation.z = -0.3; return g; } },
    { id: 'carkeys', name: "Mom's Car Keys", minM: 130, weight: 2, worth: 9, text: 'Mom has been late three times because of these. She blamed Dad.', make: () => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 22), steel); ring.position.y = 0.14; g.add(ring);
      const fob = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.24, 0.06, 2, 0.03), M(0x26262c, { roughness: 0.4 })); fob.position.set(-0.09, -0.08, 0); fob.rotation.z = 0.3; g.add(fob);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), M(0xc8352f)); dot.position.set(-0.1, -0.06, 0.032); g.add(dot);
      const key = new THREE.Group();
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.012), steel); blade.position.y = -0.13; key.add(blade);
      const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 14), steel); bow.rotation.x = Math.PI / 2; key.add(bow);
      key.position.set(0.09, 0.0, 0); key.rotation.z = -0.4; g.add(key);
      const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 6), M(0xf2c14e, { roughness: 0.4 })); tag.rotation.x = Math.PI / 2; tag.position.set(0.02, -0.12, 0.02); g.add(tag);
      return g; } },
    { id: 'glasses', name: "Dad's Reading Glasses", minM: 190, weight: 2, worth: 9, text: "He has been holding the paper at arm's length since March.", make: () => {
      const g = new THREE.Group(); const fr = M(0x3a2a20, { roughness: 0.35, clearcoat: 0.8 });
      const lens = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, depthWrite: false });
      for (const sx of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 22), fr); rim.scale.set(1, 0.82, 1); rim.position.x = sx * 0.13; g.add(rim);
        const gl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), lens); gl.scale.set(1, 0.82, 1); gl.position.x = sx * 0.13; g.add(gl);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.22), fr); arm.position.set(sx * 0.235, 0.02, -0.11); arm.rotation.y = sx * -0.2; g.add(arm);
      }
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.016), fr); br.position.y = 0.03; g.add(br);
      g.rotation.set(0.15, 0.45, -0.12); return g; } },
    { id: 'five', name: 'Five Dollar Bill', minM: 450, weight: 1, worth: 25, text: 'Folded four times, very small. Somebody hid it and forgot where. Finders keepers.', make: () => {
      const g = new THREE.Group();
      const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d')!;
      x.fillStyle = '#5f9a7a'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#e4f0e2'; x.lineWidth = 3; x.strokeRect(6, 6, 116, 52);
      x.fillStyle = '#e4f0e2'; x.beginPath(); x.ellipse(64, 32, 17, 21, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#3f7258'; x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('5', 64, 34);
      x.font = 'bold 15px Georgia, serif'; x.fillStyle = '#e4f0e2'; for (const [tx, ty] of [[19, 19], [109, 19], [19, 47], [109, 47]]) x.fillText('5', tx, ty);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.PlaneGeometry(0.52, 0.26, 8, 1); const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 12) * 0.025);   // it has been folded: it will not lie flat
      geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide })));
      g.rotation.z = 0.25; return g; } },
  );
  SPECIAL.push('earbud', 'carkeys', 'glasses', 'five');
}
export function pickFind(metres: number, rand: () => number, skip: string | Set<string> = '') {
  const no = (id: string) => (typeof skip === 'string' ? id === skip : skip.has(id));
  const ok = FINDS.filter((f) => metres >= f.minM && !no(f.id));
  const tot = ok.reduce((s, f) => s + f.weight, 0);
  let r = rand() * tot;
  for (const f of ok) { r -= f.weight; if (r <= 0) return f; }
  return ok[0];
}
// a soft ring of light under each find so it reads as special
const findGlow = new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
export function makeFindMesh(f: FindDef) {
  const g = new THREE.Group();
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), findGlow); halo.position.z = -0.1; g.add(halo);
  const m = f.make(); m.name = 'item'; g.add(m);
  return g;
}

// ---------- the climb has places: each stretch of the couch has its own cloth ----------
export const ZONES = SOLO ? FLOORS.map((f) => ({ m: f.m, name: f.name, wall: f.wall })) : [
  { m: 0, name: 'Under the Cushions', wall: 0x6a3c50 },
  { m: 150, name: 'The Springs', wall: 0x2c5660 },
  { m: 400, name: 'The Lining', wall: 0x3e3a7c },
  { m: 700, name: 'The Back of the Couch', wall: 0x60401f },
  { m: 1100, name: 'Where the Light Stops', wall: 0x1a1722 },
];
const zc = new THREE.Color(), zc2 = new THREE.Color();
/** which zone a height is in, and the wall colour there (blended over 40 m at each border) */
export function zoneAt(metres: number) {
  let i = 0; while (i < ZONES.length - 1 && metres >= ZONES[i + 1].m) i++;
  zc.set(ZONES[i].wall);
  if (i < ZONES.length - 1) { const t = (metres - (ZONES[i + 1].m - 40)) / 40; if (t > 0) zc.lerp(zc2.set(ZONES[i + 1].wall), t * t * (3 - 2 * t)); }
  return { index: i, name: ZONES[i].name, color: zc };
}

// ---------- the walls: deep-buttoned upholstery going up forever ----------
export function makeCouchWall() {
  const tex = canvasTex(512, (g, s) => {
    const grad = g.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#8a8a8a'); grad.addColorStop(1, '#6c6c6c');
    g.fillStyle = grad; g.fillRect(0, 0, s, s);
    const n = 4, step = s / n;
    // diamond pleats: shaded folds running between the buttons
    g.lineWidth = 10;
    for (let i = -n; i <= n * 2; i++) {
      for (const dir of [1, -1]) {
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step + dir * s, s); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 4; g.beginPath(); g.moveTo(i * step + 6, 0); g.lineTo(i * step + 6 + dir * s, s); g.stroke(); g.lineWidth = 10;
      }
    }
    // puffy diamonds: soft highlights in the middle of each
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
      const cx = (x + 0.5) * step, cy = (y + 0.5) * step;
      const rg = g.createRadialGradient(cx - 10, cy - 14, 4, cx, cy, step * 0.55);
      rg.addColorStop(0, 'rgba(255,255,255,0.2)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(cx - step, cy - step, step * 2, step * 2);
    }
    // the buttons where the folds meet
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
      const bx = x * step, by = y * step;
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(bx, by + 3, 11, 0, Math.PI * 2); g.fill();
      const bg = g.createRadialGradient(bx - 3, by - 3, 1, bx, by, 9);
      bg.addColorStop(0, '#c8c8c8'); bg.addColorStop(1, '#5a5a5a');
      g.fillStyle = bg; g.beginPath(); g.arc(bx, by, 9, 0, Math.PI * 2); g.fill();
    }
    // a little lint and grime
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,240,230,${Math.random() * 0.05})`; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  const W = 140, H = 140;
  tex.repeat.set(W / 9, H / 9);
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: ZONES[0].wall, fog: false });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
  wall.position.z = -48;
  wall.renderOrder = -8;
  return { wall, tex, tileH: 9, mat };
}

// ---------- things looming in the dark between the cushions ----------
const iron = new THREE.MeshStandardMaterial({ color: 0x4a4650, metalness: 0.8, roughness: 0.5 });
export function giantSpring() {
  const g = new THREE.Group();
  const s = new THREE.Mesh(SPRING_GEO, iron); s.scale.set(5, 9, 5); g.add(s);
  g.rotation.z = (Math.random() - 0.5) * 0.5;
  return g;
}
const lintM = new THREE.MeshStandardMaterial({ color: 0x7a7280, roughness: 1 });
export function dustClump() {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + Math.random() * 0.4, 1), lintM);
    b.position.set((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8); g.add(b);
  }
  g.name = 'clump';
  return g;
}
// Lost things, far back in the dark. Kept dim so the furniture in front stays the brightest thing.
const dim = (c: number, rough = 0.85) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.55), roughness: rough });
const LM = { yellow: dim(0xd9a531), pink: dim(0xd98a9a), wood: dim(0xc9a070), lead: dim(0x2a2a30), white: dim(0xe8e2d6), red: dim(0xb03a3a), blue: dim(0x3a5a9a), green: dim(0x4a7a52), cream: dim(0xe9dcae), slat: new THREE.MeshStandardMaterial({ color: 0x3c281d, roughness: 0.8 }), slatEnd: new THREE.MeshStandardMaterial({ color: 0x5e4430, roughness: 0.8 }) };
export function lostPencil() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 7, 6), LM.yellow);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 6), LM.wood); tip.position.y = -4.05; tip.rotation.x = Math.PI;
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 6), LM.lead); lead.position.y = -4.45; lead.rotation.x = Math.PI;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.5, 12), LM.white); band.position.y = 3.7;
  const rub = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.7, 12), LM.pink); rub.position.y = 4.3;
  g.add(body, tip, lead, band, rub); g.rotation.z = 0.5 + Math.random() * 1.6; g.rotation.x = 0.3;
  return g;
}
export function lostCard() {
  const g = new THREE.Group();
  const card = new THREE.Mesh(new RoundedBoxGeometry(3.2, 4.6, 0.06, 2, 0.2), LM.white);
  const pip = new THREE.Mesh(new THREE.CircleGeometry(0.75, 4), LM.red); pip.position.z = 0.04; pip.scale.y = 1.35;
  const p2 = pip.clone(); p2.scale.set(0.3, 0.4, 1); p2.position.set(-1.15, 1.75, 0.04);
  const p3 = p2.clone(); p3.position.set(1.15, -1.75, 0.04);
  g.add(card, pip, p2, p3); g.rotation.set(0.3, 0.5 - Math.random(), Math.random() * 2 - 1);
  return g;
}
export function toyBrick() {
  const g = new THREE.Group();
  const m = [LM.red, LM.blue, LM.green, LM.yellow][Math.floor(Math.random() * 4)];
  g.add(new THREE.Mesh(new RoundedBoxGeometry(3.4, 1.3, 1.7, 2, 0.08), m));
  for (let i = 0; i < 4; i++) for (const z of [-0.42, 0.42]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 14), m); st.position.set(-1.27 + i * 0.85, 0.78, z); g.add(st); }
  g.rotation.set(0.5, Math.random() * 3, Math.random() - 0.5);
  return g;
}
export function lostSock() {
  const g = new THREE.Group();
  const m = Math.random() < 0.5 ? LM.cream : LM.blue;
  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.8, 2.6, 6, 14), m); leg.position.y = 1.2;
  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.78, 1.7, 6, 14), m); foot.rotation.z = Math.PI / 2 - 0.25; foot.position.set(0.95, -0.75, 0);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.6, 16), LM.red); cuff.position.y = 2.75;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.83, 0.83, 0.22, 16), LM.red); stripe.position.y = 1.9;
  g.add(leg, foot, cuff, stripe); g.scale.z = 0.5; g.rotation.z = Math.random() * 1.4 - 0.7;
  return g;
}
export function popcorn() {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + Math.random() * 0.35, 2), i === 0 ? LM.wood : LM.cream);
    b.position.set((Math.random() - 0.5) * 1.3, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 1.0); g.add(b);
  }
  return g;
}
export function bigButton() {
  const g = new THREE.Group();
  const m = [LM.blue, LM.cream, LM.green][Math.floor(Math.random() * 3)];   // never red: the red button is the money (Luke 2026-12-07)
  const d = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.28, 32), m); d.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.16, 8, 32), m); rim.position.z = 0.12;
  g.add(d, rim);
  for (const [x, y] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.17, 12), LM.lead); h.position.set(x, y, 0.15); g.add(h); }
  g.rotation.set(0.3, 0.6 - Math.random() * 1.2, Math.random() * 3);
  return g;
}
// a board of the couch's wooden frame, reaching in from one side
export function frameSlat(side: number) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(40, 1.7, 1.2), LM.slat); b.position.x = side * 20;
  const end = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 1.0), LM.slatEnd); end.position.x = -side * 0.02;
  g.add(b, end); g.rotation.z = side * (0.04 + Math.random() * 0.05);
  return g;
}
export function giantCoin() {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.3, 36), dim(0xb87333, 0.5));
  c.rotation.x = Math.PI / 2; c.rotation.y = 0.5; g.add(c);
  return g;
}
const threadM = new THREE.MeshBasicMaterial({ color: 0xc8b8a8, transparent: true, opacity: 0.5 });
export function thread() {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.7) * 0.4, -i * 1.6, Math.cos(i * 0.5) * 0.3));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.03, 4), threadM));
  return g;
}
// The Eye in the Seam: a rip in the fabric wall that tears open when something wants to look
// in. Closed, there is nothing to see. `open` 0..1 drives it: the seam splits, then the eye
// behind it opens and glows.
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
export function seamEye() {
  const g = new THREE.Group();
  const W = 4.6, H = 1.9;
  const almond = (w: number, h: number, jag: number) => {
    const s = new THREE.Shape(); const N = 28;
    for (let i = 0; i <= N * 2; i++) {
      const up = i <= N, t = up ? i / N : (i - N) / N, x = (up ? -1 + 2 * t : 1 - 2 * t) * w;
      const y = (up ? 1 : -1) * h * Math.pow(Math.max(0, 1 - (x / w) * (x / w)), 0.75) + (i % 2 ? jag : -jag) * (0.5 + Math.sin(i * 1.7) * 0.5);
      i ? s.lineTo(x, y) : s.moveTo(x, y);
    }
    return new THREE.ShapeGeometry(s);
  };
  const flat = (c: number, o = 1) => new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true, opacity: o, depthWrite: false });
  const rip = new THREE.Group(); rip.name = 'rip';
  const lip = new THREE.Mesh(almond(W + 0.35, H + 0.3, 0.12), flat(0x5a3448)); lip.position.z = -0.02;   // the torn edge catches a little light
  const hole = new THREE.Mesh(almond(W, H, 0.09), flat(0x040205));
  rip.add(lip, hole);
  // frayed threads around the edge
  const threadM = flat(0xd9c7b4, 0.75);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + Math.sin(i * 5.1) * 0.08, x = Math.cos(a) * W, y = Math.sin(a) * H * Math.pow(Math.abs(Math.sin(a)), 0.3);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.35 + (i * 37 % 10) * 0.05), threadM);
    t.position.set(x * 0.98, y * 0.98, 0.01); t.rotation.z = a - Math.PI / 2 + Math.sin(i * 3.3) * 0.7;
    rip.add(t);
  }
  g.add(rip);
  const eye = new THREE.Group(); eye.name = 'eye';
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xff5a4a, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); glow.name = 'glow';
  const ball = new THREE.Mesh(new THREE.CircleGeometry(1.75, 40), flat(0xe9dfd0)); ball.name = 'ball';
  const iris = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), flat(0xd9862e)); iris.name = 'iris'; iris.position.z = 0.01;
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.15, 40), flat(0x5a1a12, 0.8)); ring.position.z = 0.015; iris.add(ring);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), flat(0x0a0408)); pupil.name = 'pupil'; pupil.position.z = 0.02; pupil.scale.x = 0.3; iris.add(pupil);
  const glint = new THREE.Mesh(new THREE.CircleGeometry(0.17, 12), flat(0xffffff, 0.9)); glint.position.set(0.4, 0.45, 0.03); iris.add(glint);
  eye.add(ball, iris); eye.position.z = 0.03;
  g.add(glow, eye);
  g.userData.setOpen = (open: number, lookX = 0, lookY = 0) => {
    const o = THREE.MathUtils.clamp(open, 0, 1);
    const tearT = Math.min(1, o / 0.4), e = tearT * tearT * (3 - 2 * tearT);
    g.visible = o > 0.005;
    rip.scale.set(0.35 + 0.65 * e, Math.max(0.02, e), 1);
    const lid = THREE.MathUtils.clamp((o - 0.3) / 0.5, 0, 1);
    eye.visible = lid > 0.01;
    eye.scale.set(1, Math.max(0.05, lid), 1);
    iris.position.set(lookX * 0.5, lookY * 0.35, 0.01);
    (pupil as THREE.Mesh).scale.x = 0.3 + 0.25 * lid;
    (glow.material as THREE.MeshBasicMaterial).opacity = lid * 0.5;
  };
  g.traverse((o) => { o.renderOrder = -10; (o as THREE.Mesh).frustumCulled = false; });
  g.userData.setOpen(0);
  return g;
}
