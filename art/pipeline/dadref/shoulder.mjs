// node shoulder.mjs in.glb out.glb : give Dad collarbones and soft shoulders (Luke 2026-12-06: "when he puts his hands up his
// armpits look off or contorted ... tackle stuff like that at the root").
// 1. Shoulder_L/R bones between the Chest and each UpperArm (pivot near the breastbone). The game lifts them when an arm goes
//    up past shoulder height, the way a real shoulder blade and collarbone rise (src/limits.ts shoulderRhythm).
// 2. The top of each shoulder, the deltoid and the armpit follow the Shoulder bone instead of the Chest.
// 3. The weights round the shoulder and armpit are smoothed over the surface, so raising an arm stretches the cloth evenly
//    instead of folding it at the hard arm/body cut merge.mjs made for hanging arms.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [inf, outf] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inf), root = doc.getRoot();
const node = (n) => root.listNodes().find((x) => x.getName() === n);
const skin = root.listSkins()[0], chest = node('Chest');
const PIV = +(process.env.PIVX ?? 0.05), PY = +(process.env.PIVY ?? 1.43);
const ibm = skin.getInverseBindMatrices(), oldN = skin.listJoints().length;
const ib = new Float32Array((oldN + 2) * 16); ib.set(ibm.getArray());
for (const [k, s] of [[0, 'L'], [1, 'R']]) {
  const sg = s === 'L' ? 1 : -1, ua = node('UpperArm_' + s), t = ua.getTranslation();   // UpperArm sits at chest + t
  const sh = doc.createNode('Shoulder_' + s).setTranslation([sg * PIV, PY - 1.385, -0.01]);
  chest.removeChild(ua); chest.addChild(sh); sh.addChild(ua);
  ua.setTranslation([t[0] - sg * PIV, t[1] - (PY - 1.385), t[2] + 0.01]);
  skin.addJoint(sh);
  ib.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -sg * PIV, -PY, 0.01, 1], (oldN + k) * 16);
}
ibm.setArray(ib);
const names = skin.listJoints().map((j) => j.getName()), J = (n) => names.indexOf(n), NJ = names.length;
for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
  const Pa = prim.getAttribute('POSITION'), Ja = prim.getAttribute('JOINTS_0'), Wa = prim.getAttribute('WEIGHTS_0'); if (!Ja) continue;
  const N = Pa.getCount(), P = new Float32Array(N * 3), W = new Float32Array(N * NJ), a = [], b = [], p = [];
  for (let i = 0; i < N; i++) { Pa.getElement(i, p); P.set(p, i * 3); Ja.getElement(i, a); Wa.getElement(i, b); for (let k = 0; k < 4; k++) W[i * NJ + a[k]] += b[k]; }
  // neighbours over the surface, with the duplicate verts along UV seams welded
  const key = new Map(), rep = new Int32Array(N);
  for (let i = 0; i < N; i++) { const kk = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]].map((v) => Math.round(v * 2e4)).join(','); if (!key.has(kk)) key.set(kk, i); rep[i] = key.get(kk); }
  const nb = Array.from({ length: N }, () => new Set()), ix = prim.getIndices().getArray();
  for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) { const u = rep[ix[t + e]], v = rep[ix[t + (e + 1) % 3]]; if (u !== v) { nb[u].add(v); nb[v].add(u); } }
  const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const zone = new Float32Array(N);   // how much each vert belongs to the shoulder (0 outside, 1 in the middle of it)
  for (let i = 0; i < N; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1];
    zone[i] = ss(0.08, 0.13, x) * ss(1.2, 1.28, y) * (1 - ss(1.53, 1.58, y)) * (1 - ss(0.36, 0.4, x)); }
  // shoulder bone: the chest part of the weight there moves to it
  const ch = J('Chest');
  for (let i = 0; i < N; i++) { if (rep[i] !== i || zone[i] <= 0) continue; const x = P[i * 3], y = P[i * 3 + 1], s = x >= 0 ? 'L' : 'R';
    const f = zone[i] * ss(0.09, 0.17, Math.abs(x)) * ss(1.3, 1.4, y), m = W[i * NJ + ch] * f; W[i * NJ + ch] -= m; W[i * NJ + J('Shoulder_' + s)] += m; }
  // smooth over the surface inside the zone (verts outside it stay put and anchor the edges)
  const IT = +(process.env.SMOOTH ?? 14), tmp = new Float32Array(NJ);
  for (let it = 0; it < IT; it++) for (let i = 0; i < N; i++) { if (rep[i] !== i || zone[i] <= 0 || !nb[i].size) continue;
    tmp.fill(0); for (const v of nb[i]) for (let k = 0; k < NJ; k++) tmp[k] += W[v * NJ + k];
    const z = zone[i] * 0.6, n = nb[i].size; for (let k = 0; k < NJ; k++) W[i * NJ + k] = W[i * NJ + k] * (1 - z) + tmp[k] / n * z; }
  // the side of the body never follows the other arm
  const out = new Uint16Array(N * 4), ow = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const r = rep[i] * NJ, side = P[i * 3] >= 0 ? 'R' : 'L';
    for (const n of ['UpperArm_', 'LowerArm_', 'Hand_', 'Shoulder_']) W[r + J(n + side)] = 0;
    const order = [...Array(NJ).keys()].sort((u, v) => W[r + v] - W[r + u]).slice(0, 4); let s = 0; for (const k of order) s += W[r + k];
    order.forEach((k, q) => { out[i * 4 + q] = k; ow[i * 4 + q] = s > 0 ? W[r + k] / s : 0; }); }
  Ja.setArray(out); Wa.setArray(ow);
  let moved = 0; for (let i = 0; i < N; i++) if (zone[i] > 0) moved++; console.log('shoulder zone verts', moved, 'of', N);
}
await io.write(outf, doc); console.log('WROTE', outf, names.join(' '));
