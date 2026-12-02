// How a made-up kid looks (ship round 6b, styles and shapes in the wardrobe round): hair colour and style, skin, and
// body shape, put onto one of the two studio bodies. Nothing is baked: every change is made from a kept copy of how the
// model came, so the maker can try one thing after another and "as drawn" always gets back to exactly the ready-made kid.
//
// The studio paints its colours into the points of each mesh (COLOR_0), with the strands and the blush in them, so a
// new colour is worked out point by point from the old one: hair keeps its light and dark strands, skin keeps its blush.
// Hair styles: each body keeps the hair it was drawn with; the other body's hair is borrowed for it (the two skeletons
// are the same, so the borrowed hair is moved by the difference between the two heads and bound to this body's bones);
// a bob is the straight hair cut off below the chin; the short cut comes from its own file; and the ponytail, buns,
// braids, curls and puffs are pieces made in code (hair.ts) sitting on the short cut.
// The same file is used by the house and by Couch World (keep the two copies the same).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { unpackModel } from './unpack';
import { HAIRS, SKINS, OWN, MADE_SKIN, hairOf, skinNow, NATIVE, styleOf, shapeOf, type Kid, type Slot } from './kids';
import { stylePieces, paintPieces } from './hair';

/** the colours the studio used for each body, which the points are measured against */
const DRAWN: Record<Slot, { hair: string; hi: string; skin: string }> = {
  keira: { hair: '#3a2216', hi: '#6a4430', skin: '#f1c6a6' },
  mila: { hair: '#b98f57', hi: '#e6c88f', skin: '#eab995' },
};
/** Body shape (wardrobe round), from -1 very slim to 1 heavy. The whole body narrows or widens from the hips; a heavier
 *  kid is also rounder in the middle (the spine) than across the shoulders (the chest), and the arms do not swell as much
 *  as the body. The head always stays its own size. Answers the scale for each bone, in its parent's space. */
function shapeScales(sh: number) {
  const hips = sh < 0 ? 1 + sh * 0.2 : 1 + sh * 0.3, b = Math.max(0, sh);
  return { hips, spine: new THREE.Vector3(1 + b * 0.2, 1, 1 + b * 0.42), chest: new THREE.Vector3(1 / (1 + b * 0.1), 1, 1 / (1 + b * 0.3)), arm: 1 / (1 + b * 0.1) };
}
/** the older look (ship round 7): the whole body grows to a teenager's height while the head hardly grows at all, which is
 *  what makes somebody read as older, and the body is a touch narrower for its height. Each studio body needs its own numbers. */
const TEEN: Record<Slot, { tall: number; head: number; slim: number }> = { keira: { tall: 1.2, head: 1.05, slim: 0.96 }, mila: { tall: 1.3, head: 1.05, slim: 0.95 } };

interface Kept {
  hair: THREE.Mesh | null; crop: THREE.Mesh | null; cropFor: boolean; skins: THREE.Mesh[]; features: THREE.Mesh | null;
  colors: Map<THREE.BufferAttribute, Float32Array>; mats: Map<THREE.MeshPhysicalMaterial, { emissive: THREE.Color; sheen: THREE.Color }>;
  hips: THREE.Object3D | null; head: THREE.Object3D | null; size: THREE.Vector3; token: number; hairTo: { hex: string; hi: string } | null;
  shine: Map<THREE.MeshPhysicalMaterial, { color: THREE.Color; sheen: number; coat: number }>;
  spine: THREE.Object3D | null; chest: THREE.Object3D | null; arms: THREE.Object3D[]; feet: THREE.Object3D[];
  /** other bodies' hair, borrowed for this one ('long', 'wavy', 'bob'), and the pieces made in code for the current style */
  lent: Map<string, THREE.SkinnedMesh>; pieces: THREE.Mesh | null; piecesFor: string;
}
const kept = new WeakMap<THREE.Object3D, Kept>();
const matName = (m: THREE.Mesh) => (m.material as THREE.Material)?.name;
const colorOf = (m: THREE.Mesh | null) => (m?.geometry.attributes.color as THREE.BufferAttribute | undefined) || null;

function keep(model: THREE.Object3D): Kept {
  let k = kept.get(model); if (k) return k;
  k = { hair: null, crop: null, cropFor: false, skins: [], features: null, colors: new Map(), mats: new Map(), hips: null, head: null, size: model.scale.clone(), token: 0, hairTo: null, shine: new Map(), spine: null, chest: null, arms: [], feet: [], lent: new Map(), pieces: null, piecesFor: '' };
  model.traverse((o) => {
    if (o.name === 'Hips') k!.hips = o; else if (o.name === 'Head') k!.head = o; else if (o.name === 'Spine') k!.spine = o; else if (o.name === 'Chest') k!.chest = o; else if (o.name === 'UpperArm_L' || o.name === 'UpperArm_R') k!.arms.push(o); else if (o.name === 'Foot_L' || o.name === 'Foot_R') k!.feet.push(o);
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const n = matName(m);
    if (n === 'hair' && !k!.hair) k!.hair = m; else if (n === 'skin') k!.skins.push(m); else if (n === 'features') k!.features = m;
  });
  kept.set(model, k); return k;
}
/** the colours a mesh came with (taken the first time it is touched) */
function first(k: Kept, a: THREE.BufferAttribute): Float32Array { let o = k.colors.get(a); if (!o) { o = new Float32Array(a.array as ArrayLike<number>); k.colors.set(a, o); } return o; }
const lin = (hex: string) => new THREE.Color(hex);   // three keeps colours in linear light, which is what the points are in
const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** hair: each point sits somewhere between the drawn dark and the drawn highlight; put it the same way between the new two */
function tintHair(k: Kept, mesh: THREE.Mesh | null, base: Slot, to: { hex: string; hi: string } | null) {
  const a = colorOf(mesh); if (!a) return; const o = first(k, a);
  if (!to) { (a.array as Float32Array).set(o); a.needsUpdate = true; return; }
  const d0 = lin(DRAWN[base].hair), d1 = lin(DRAWN[base].hi), t0 = lin(to.hex), t1 = lin(to.hi);
  const l0 = lum(d0.r, d0.g, d0.b), span = Math.max(1e-4, lum(d1.r, d1.g, d1.b) - l0);
  for (let i = 0; i < a.count; i++) {
    const t = Math.max(-0.6, Math.min(1.3, (lum(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]) - l0) / span));
    a.setXYZ(i, Math.max(0, t0.r + (t1.r - t0.r) * t), Math.max(0, t0.g + (t1.g - t0.g) * t), Math.max(0, t0.b + (t1.b - t0.b) * t));
  }
  a.needsUpdate = true;
}
/** skin, and the lips and brows drawn on it */
function tintSkin(k: Kept, base: Slot, skin: string | null, brow: string | null) {
  const d = lin(DRAWN[base].skin), t = skin ? lin(skin) : d, r = [t.r / d.r, t.g / d.g, t.b / d.b];
  for (const m of k.skins) {
    const a = colorOf(m); if (a) { const o = first(k, a); for (let i = 0; i < a.count; i++) a.setXYZ(i, o[i * 3] * r[0], o[i * 3 + 1] * r[1], o[i * 3 + 2] * r[2]); a.needsUpdate = true; }
    const mat = (m.userData.__skinMat || m.material) as THREE.MeshPhysicalMaterial;   // the skin's own, even while it wears cloth (house wardrobe)
    if (mat?.isMeshPhysicalMaterial) {
      let was = k.mats.get(mat); if (!was) { was = { emissive: mat.emissive.clone(), sheen: mat.sheenColor.clone() }; k.mats.set(mat, was); }
      mat.emissive.setRGB(was.emissive.r * r[0], was.emissive.g * r[1], was.emissive.b * r[2]); mat.sheenColor.setRGB(was.sheen.r * r[0], was.sheen.g * r[1], was.sheen.b * r[2]);
    }
  }
  const f = k.features, a = colorOf(f); if (!f || !a) return;
  const o = first(k, a), P = f.geometry.attributes.position; let lo = 1e9, hi = -1e9;
  for (let i = 0; i < P.count; i++) { lo = Math.min(lo, P.getY(i)); hi = Math.max(hi, P.getY(i)); }
  const mid = (lo + hi) / 2, b = brow ? lin(brow) : null, h = (x: number) => 0.45 + 0.55 * x;   // lips go only part of the way with the skin
  for (let i = 0; i < a.count; i++) {
    if (P.getY(i) > mid) { if (b) a.setXYZ(i, b.r, b.g, b.b); else a.setXYZ(i, o[i * 3], o[i * 3 + 1], o[i * 3 + 2]); }
    else a.setXYZ(i, o[i * 3] * h(r[0]), o[i * 3 + 1] * h(r[1]), o[i * 3 + 2] * h(r[2]));
  }
  a.needsUpdate = true;
}

const gltf = new GLTFLoader(), crops: Partial<Record<Slot, Promise<THREE.Mesh | null>>> = {};
/** the short cut for one body: its own little file, fetched the first time a boy is made */
function loadCrop(base: Slot, url: string | Promise<string>): Promise<THREE.Mesh | null> {
  return crops[base] ||= Promise.resolve(url).then((u) => gltf.loadAsync(u)).then((g) => { unpackModel(g.scene); let m: THREE.Mesh | null = null; g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && !m) m = o as THREE.Mesh; }); return m; }).catch(() => { delete crops[base]; return null; });
}

// ---------- borrowed hair ----------
/** the two kids' models as they were loaded, so either one can lend its hair to the other */
const bodies: Partial<Record<Slot, THREE.Object3D>> = {};
/** tell the look maker which model is which body, before applyLook (the house and Couch World both do, once) */
export function meetBodies(b: Partial<Record<Slot, THREE.Object3D>>) { Object.assign(bodies, b); }
/** where a skinned mesh's Head bone was when it was bound */
function headAt(m: THREE.SkinnedMesh): THREE.Vector3 {
  const i = m.skeleton.bones.findIndex((b) => b.name === 'Head');
  return new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(m.skeleton.boneInverses[i]).invert());
}
/** a copy of `from`'s drawn hair, bound to this body's bones. A bob is the straight hair cut off below the chin. */
function borrow(model: THREE.Object3D, k: Kept, base: Slot, from: Slot, bob: boolean): THREE.SkinnedMesh | null {
  const donor = from === base ? model : bodies[from]; const mine = k.hair as THREE.SkinnedMesh | null;
  if (!donor || !mine?.isSkinnedMesh) return null;
  const dk = keep(donor), src = dk.hair as THREE.SkinnedMesh | null; if (!src?.isSkinnedMesh) return null;
  const g = src.geometry.clone();
  const ca = g.attributes.color as THREE.BufferAttribute | undefined, sa = src.geometry.attributes.color as THREE.BufferAttribute | undefined;
  if (ca && sa) (ca.array as Float32Array).set(first(dk, sa));   // the colours it was drawn with, whatever the donor wears now
  const d = headAt(mine).sub(headAt(src)); g.translate(d.x, d.y, d.z);
  // the two skeletons have the same bones; match them by name to be safe
  const idx = src.skeleton.bones.map((b) => mine.skeleton.bones.findIndex((x) => x.name === b.name));
  const si = g.attributes.skinIndex as THREE.BufferAttribute;
  for (let i = 0; i < si.count; i++) for (let c = 0; c < 4; c++) si.setComponent(i, c, Math.max(0, idx[si.getComponent(i, c)] ?? 0));
  if (bob) {
    // everything below the chin comes up to it, a little tucked in, so the ends make a blunt line round the jaw
    const P = g.attributes.position as THREE.BufferAttribute, h = headAt(mine), cut = h.y - 0.085;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i); if (y >= cut) continue;
      const u = Math.min(1, (cut - y) / 0.35), x = P.getX(i), z = P.getZ(i) - h.z;
      P.setXYZ(i, x * (1 - u * 0.12), cut - (cut - y) * 0.06, h.z + z * (1 - u * 0.2) + (z < 0 ? 0.01 * u : 0));
    }
    g.computeVertexNormals();
  }
  const m = new THREE.SkinnedMesh(g, mine.material); m.name = 'hair-' + (bob ? 'bob' : from);
  m.castShadow = mine.castShadow; m.receiveShadow = mine.receiveShadow; m.frustumCulled = false; m.layers.mask = mine.layers.mask;
  m.userData = { ...mine.userData, noFuse: true };
  mine.parent!.add(m); m.bind(mine.skeleton, mine.bindMatrix);
  return m;
}

/** Put a look on a kid's model. `base` is whose body it is; `kid` null (or with nothing chosen) is the ready-made kid.
 *  `cropUrl` says where the short cut for that body lives. Safe to call again and again. */
export function applyLook(model: THREE.Object3D, base: Slot, kid: Kid | null | undefined, cropUrl: (base: Slot) => string | Promise<string>): Promise<void> {
  const k = keep(model), token = ++k.token;
  const hairId = kid?.hair && kid.hair !== OWN[base].hair ? kid.hair : null, skinId = kid ? skinNow(kid.skin) || MADE_SKIN : null;   // a made kid is never the drawn pale skin (2026-11-29)
  const hair = hairOf(hairId || undefined), skin = skinId ? SKINS.find((s) => s.id === skinNow(skinId))?.hex || null : null;
  const hairNow = hair || HAIRS.find((h) => h.id === OWN[base].hair)!;
  const style = styleOf(base, kid), capped = !['long', 'wavy', 'bob'].includes(style);
  // brows follow the hair: as dark as dark hair, a good deal darker than fair hair
  let brow: string | null = null;
  if (hair) { const c = new THREE.Color(hair.hex), l = { h: 0, s: 0, l: 0 }; c.getHSL(l); if (l.l > 0.3) c.setHSL(l.h, l.s * 0.9, 0.3 + (l.l - 0.3) * 0.25); brow = '#' + c.getHexString(); }
  k.hairTo = hair; tintHair(k, k.hair, base, hair); if (k.crop) tintHair(k, k.crop, base, hair);
  // borrowed hair: the other body's, or the bob
  let lent: THREE.SkinnedMesh | null = null;
  if (!capped && style !== NATIVE[base]) {
    lent = k.lent.get(style) || null;
    if (!lent) { const from: Slot = style === 'wavy' ? 'mila' : 'keira'; lent = borrow(model, k, base, from, style === 'bob'); if (lent) k.lent.set(style, lent); }
  }
  for (const [st, m] of k.lent) { const from: Slot = st === 'wavy' ? 'mila' : 'keira'; tintHair(k, m, from, hairNow.id === OWN[from].hair ? null : hairNow); }
  // pieces made in code (ponytail, buns, braids, curls, puffs)
  if (k.piecesFor !== style) {
    if (k.pieces) { k.pieces.removeFromParent(); k.pieces.geometry.dispose(); k.pieces = null; }
    const g = capped && k.head && k.hair ? stylePieces(style) : null;
    if (g) { const m = new THREE.Mesh(g, k.hair!.material); m.name = 'hairdo'; m.castShadow = true; m.frustumCulled = false; m.userData = { ...k.hair!.userData, noFuse: true }; m.layers.mask = k.hair!.layers.mask; k.head!.add(m); k.pieces = m; }
    k.piecesFor = style;
  }
  if (k.pieces) paintPieces(k.pieces.geometry, lin(hairNow.hex), lin(hairNow.hi));
  // the shine on the hair is drawn in the drawn hair's colour: pale gold on fair hair would turn black hair grey
  const hm = k.hair?.material as THREE.MeshPhysicalMaterial | undefined;
  if (hm?.isMeshPhysicalMaterial) {
    let was = k.shine.get(hm); if (!was) { was = { color: hm.sheenColor.clone(), sheen: hm.sheen, coat: hm.clearcoat }; k.shine.set(hm, was); }
    if (hair) { const hi = lin(hair.hi), l = lum(hi.r, hi.g, hi.b); hm.sheenColor.copy(hi); hm.sheen = was.sheen * Math.min(1, 0.3 + l * 2.2); hm.clearcoat = was.coat * Math.min(1, l * 3); }
    else { hm.sheenColor.copy(was.color); hm.sheen = was.sheen; hm.clearcoat = was.coat; }
  }
  tintSkin(k, base, skin, brow);
  // height and shape
  const teen = kid?.teen ? TEEN[base] : null, sc = shapeScales(shapeOf(kid)), w = sc.hips * (teen ? teen.slim : 1), hs = teen ? teen.head / teen.tall : 1;
  model.scale.copy(k.size).multiplyScalar(teen ? teen.tall : 1);
  if (k.hips) k.hips.scale.set(w, 1, w);
  if (k.spine) k.spine.scale.copy(sc.spine);
  if (k.chest) k.chest.scale.copy(sc.chest);
  for (const a of k.arms) a.scale.set(sc.arm, 1, sc.arm);
  const fs = (1 + shapeOf(kid) * 0.05) / w; for (const f of k.feet) f.scale.set(fs, 1, fs);   // shoes stay shoe-sized whatever the shape
  const cx = w * sc.spine.x * sc.chest.x, cz = w * sc.spine.z * sc.chest.z;   // how wide the chest is now, which the neck and head must undo
  if (k.head) k.head.scale.set(hs / cx, hs, hs / cz);
  const show = () => {
    const cut = capped && !!k.crop;
    if (k.hair) k.hair.visible = style === NATIVE[base] || (!lent && !cut);   // nothing else to show: better the drawn hair than none
    for (const [st, m] of k.lent) m.visible = st === style && m === lent;
    if (k.crop) k.crop.visible = cut;
    if (k.pieces) k.pieces.visible = cut;
  };
  if (!capped || k.crop || !k.head || !k.hair) { show(); return Promise.resolve(); }
  show();
  return loadCrop(base, cropUrl(base)).then((src) => {
    if (!src || k.crop) { if (token === k.token) show(); return; }
    const m = new THREE.Mesh(src.geometry.clone(), k.hair!.material); m.name = 'crop'; m.castShadow = true; m.frustumCulled = false;
    m.userData = { ...k.hair!.userData, noFuse: true }; m.layers.mask = k.hair!.layers.mask; k.head!.add(m); k.crop = m;
    tintHair(k, m, base, k.hairTo);
    if (token !== k.token) { m.visible = false; return; }   // something newer was asked for while the file was on its way: it has already been applied, bar the cut
    show();
  });
}
