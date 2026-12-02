// Hair styles made in code (wardrobe round): the pieces that go on top of the short cut to make a ponytail, a bun, two
// buns, two braids, curls or two puffs. Everything is in the head's own space (the Head bone at 0,0,0, the face toward
// +z), measured against the studio's short cut, which fits both bodies. Each piece carries a shade per point (0 the dark
// of the hair, 1 its highlight) in `userData.t`, so the hair colour is painted on afresh every time it changes.
// The same file is used by the house and by Couch World (keep the two copies the same).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** a little steady randomness, so a style looks the same every time */
const rnd = (i: number, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** give a geometry its shades: `fn` gets the point and its normal and answers 0..1 */
function shade(g: THREE.BufferGeometry, fn: (p: THREE.Vector3, n: THREE.Vector3, i: number) => number): THREE.BufferGeometry {
  if (g.attributes.uv) g.deleteAttribute('uv');
  const P = g.attributes.position, N = g.attributes.normal, t = new Float32Array(P.count), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const v = fn(p, n, i); t[i] = v < -0.5 ? -1 : Math.max(0, Math.min(1, v)); }
  g.setAttribute('shade', new THREE.BufferAttribute(t, 1));
  return g;
}
/** light from above and a little in front, which is how the studio painted its hair */
const lit = (n: THREE.Vector3) => 0.35 + 0.45 * Math.max(0, n.y * 0.8 + n.z * 0.3);

/** a lock of hair: a tube along a curve, fat at the top and thin at the end, with strands drawn round it */
function lock(pts: THREE.Vector3[], r0: number, r1: number, seed: number, segs = 22, round = 12, full = 0): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curve, segs, 1, round, false);
  // TubeGeometry has one radius: shrink each ring toward the curve by how far along it is
  const P = g.attributes.position, c = new THREE.Vector3(), p = new THREE.Vector3();
  for (let s = 0; s <= segs; s++) {
    const u = s / segs, r = r0 + (r1 - r0) * Math.pow(u, 1.6) + full * Math.sin(Math.PI * Math.min(1, u * 1.25)); curve.getPointAt(u, c);
    for (let j = 0; j <= round; j++) { const i = s * (round + 1) + j; p.fromBufferAttribute(P, i).sub(c).multiplyScalar(r).add(c); P.setXYZ(i, p.x, p.y, p.z); }
  }
  // close the thin end with a little tuft
  g.computeVertexNormals();
  const tip = new THREE.SphereGeometry(Math.max(r1, 0.006) * 1.05, 8, 6); const end = curve.getPointAt(1); tip.translate(end.x, end.y, end.z);
  const top = new THREE.SphereGeometry(r0 * 1.02, 10, 8); const st = curve.getPointAt(0); top.translate(st.x, st.y, st.z);
  const all = mergeGeometries([g, tip, top].map((x) => { x.deleteAttribute('uv'); return x; }))!;
  return shade(all, (_p, n, i) => lit(n) + 0.28 * Math.sin(Math.atan2(n.x, n.z) * 9 + seed) * (rnd(i % 13, seed) * 0.5 + 0.5));
}
/** a round piece of hair (a bun, a puff) with strands wound round it */
function knot(at: THREE.Vector3, r: number, squash: THREE.Vector3, seed: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, 18, 14); g.scale(squash.x, squash.y, squash.z); g.translate(at.x, at.y, at.z);
  return shade(g, (p, n) => lit(n) + 0.22 * Math.sin((Math.atan2(p.z - at.z, p.x - at.x) * 3 + (p.y - at.y) / r * 5) + seed));
}
/** a cloud of little curls on a shell: the points of the shell that `keep` allows */
function curls(center: THREE.Vector3, rad: THREE.Vector3, n: number, size: number, seed: number, keep: (d: THREE.Vector3) => boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], d = new THREE.Vector3();
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), a = golden * i + seed;
    d.set(Math.cos(a) * r, y, Math.sin(a) * r);
    if (!keep(d)) continue;
    const s = size * (0.8 + rnd(i, seed) * 0.45), g = new THREE.IcosahedronGeometry(s, 1);
    g.translate(center.x + d.x * rad.x * (0.94 + rnd(i, seed + 3) * 0.1), center.y + d.y * rad.y * (0.94 + rnd(i, seed + 5) * 0.1), center.z + d.z * rad.z * (0.94 + rnd(i, seed + 7) * 0.1));
    parts.push(shade(g, (_p, nn) => lit(nn) * 0.9 + rnd(i, seed + 9) * 0.25));
  }
  return mergeGeometries(parts)!;
}
/** a hair tie: a little dark ring */
function tie(at: THREE.Vector3, r: number, dir: THREE.Vector3): THREE.BufferGeometry {
  const g = new THREE.TorusGeometry(r, r * 0.28, 6, 14); g.lookAt(dir); g.translate(at.x, at.y, at.z);
  return shade(g, () => -1);   // below 0: the tie, painted dark whatever the hair colour
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** a braid: plaits stacked down a curve, each tipped a little to the side it was crossed from */
function braid(side: number, seed: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const curve = new THREE.CatmullRomCurve3([V(side * 0.112, 0.03, -0.05), V(side * 0.128, -0.06, -0.025), V(side * 0.122, -0.16, 0.0), V(side * 0.112, -0.24, 0.012)]);
  const N = 9;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, at = curve.getPointAt(u), r = 0.03 - u * 0.011, g = new THREE.SphereGeometry(r, 10, 8);
    g.scale(1, 1.35, 0.85); g.rotateZ((i % 2 ? 1 : -1) * 0.45); g.translate(at.x, at.y, at.z);
    parts.push(shade(g, (_p, n) => lit(n) + 0.2 * Math.sin(n.x * 9 + i + seed)));
  }
  const end = curve.getPointAt(1);
  parts.push(tie(end.clone().add(V(0, 0.004, 0)), 0.011, V(0, 1, 0)));
  const tuft = new THREE.ConeGeometry(0.016, 0.05, 9); tuft.rotateX(Math.PI); tuft.translate(end.x, end.y - 0.027, end.z); parts.push(shade(tuft, (_p, n) => lit(n) + 0.1));
  return mergeGeometries(parts)!;
}

/** The pieces a style adds on top of the short cut (null for a style that has none). In head space. */
export function stylePieces(style: string): THREE.BufferGeometry | null {
  const parts: THREE.BufferGeometry[] = [];
  if (style === 'pony') {
    parts.push(lock([V(0, 0.155, -0.118), V(0, 0.14, -0.172), V(0, 0.07, -0.198), V(0, -0.04, -0.19), V(0, -0.15, -0.17)], 0.036, 0.014, 1, 22, 12, 0.03));
    parts.push(tie(V(0, 0.148, -0.13), 0.03, V(0, 0.4, -1)));
  } else if (style === 'bun') {
    parts.push(knot(V(0, 0.205, -0.075), 0.062, V(1.05, 0.86, 1), 2));
    parts.push(tie(V(0, 0.18, -0.068), 0.04, V(0, 1, -0.6)));
  } else if (style === 'buns') {
    for (const s of [-1, 1]) { parts.push(knot(V(s * 0.085, 0.192, -0.035), 0.05, V(1, 0.9, 1), 3 + s)); parts.push(tie(V(s * 0.075, 0.17, -0.032), 0.032, V(s * 0.6, 1, 0))); }
  } else if (style === 'braids') {
    for (const s of [-1, 1]) parts.push(braid(s, 5 + s));
  } else if (style === 'curly') {
    // a round cloud of curls over the whole head, leaving the face and the back of the neck clear
    parts.push(curls(V(0, 0.075, -0.012), V(0.152, 0.158, 0.152), 330, 0.029, 1.7, (d) => d.y > -0.15 && !(d.z > 0.2 && d.y < 0.5) && !(d.z > 0.05 && d.y < 0.05)));
    parts.push(curls(V(0, 0.07, -0.01), V(0.13, 0.144, 0.132), 190, 0.03, 4.1, (d) => d.y > -0.05 && !(d.z > 0.3 && d.y < 0.6)));
  } else if (style === 'puffs') {
    for (const s of [-1, 1]) { parts.push(curls(V(s * 0.1, 0.17, -0.04), V(0.07, 0.068, 0.07), 70, 0.03, 2 + s, () => true)); parts.push(tie(V(s * 0.072, 0.132, -0.03), 0.034, V(s * 0.7, 1, 0))); }
  } else return null;
  // all of one kind for the merge: the curls are loose triangles, the ties and knots are indexed (two puffs mixed them,
  // and the merge gave nothing)
  const g = mergeGeometries(parts.map((x) => (x.index ? x.toNonIndexed() : x)))!;
  g.userData.t = (g.attributes.shade as THREE.BufferAttribute).array as Float32Array;
  g.deleteAttribute('shade');
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  return g;
}
/** paint a piece made here in a hair colour (linear light, as three keeps colours) */
export function paintPieces(g: THREE.BufferGeometry, dark: THREE.Color, hi: THREE.Color) {
  const t = g.userData.t as Float32Array | undefined, a = g.attributes.color as THREE.BufferAttribute | undefined; if (!t || !a) return;
  const tieC = new THREE.Color(0x231a2a).convertSRGBToLinear();
  for (let i = 0; i < t.length; i++) {
    if (t[i] < 0) { a.setXYZ(i, tieC.r, tieC.g, tieC.b); continue; }
    const u = t[i]; a.setXYZ(i, dark.r + (hi.r - dark.r) * u, dark.g + (hi.g - dark.g) * u, dark.b + (hi.b - dark.b) * u);
  }
  a.needsUpdate = true;
}
