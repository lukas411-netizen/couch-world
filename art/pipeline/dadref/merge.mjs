// node merge.mjs studio.glb picrig.glb joints.json out.glb : the picture-sculpted Dad on the studio Dad's skeleton + clips
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune } from '@gltf-transform/functions';
import fs from 'fs';
const [sf, pf, jf, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const S = await io.read(sf), P = await io.read(pf), J = JSON.parse(fs.readFileSync(jf));
const sr = S.getRoot();
const sSkin = sr.listSkins()[0], sJ = sSkin.listJoints(), names = sJ.map((n) => n.getName());
const oldMeshNodes = sr.listNodes().filter((n) => n.getMesh());
const holder = oldMeshNodes[0].getParentNode(), scene0 = sr.listScenes()[0];
const map = mergeDocuments(S, P);
const pNode = P.getRoot().listNodes().find((n) => n.getName() === 'DadPic'), nNode = map.get(pNode);
const pSkinJ = pNode.getSkin().listJoints().map((n) => n.getName());
const remap = pSkinJ.map((n) => names.indexOf(n));
const prim = nNode.getMesh().listPrimitives()[0];
const Na = prim.getAttribute('NORMAL'), nv = [0, 0, 0]; const Ja = prim.getAttribute('JOINTS_0'), Wa = prim.getAttribute('WEIGHTS_0'), Pa = prim.getAttribute('POSITION');
const N = Pa.getCount(), j = [], w = [], p = [];
const jt = new Uint16Array(N * 4), wt = new Float32Array(N * 4); const good = [], bad = [];
for (let i = 0; i < N; i++) { Ja.getElement(i, j); Wa.getElement(i, w); Pa.getElement(i, p); let s = 0;
  for (let k = 0; k < 4; k++) { const r = remap[j[k]]; if (w[k] > 0 && r >= 0) { jt[i * 4 + k] = r; wt[i * 4 + k] = w[k]; s += w[k]; } }
  if (s > 1e-4) { for (let k = 0; k < 4; k++) wt[i * 4 + k] /= s; good.push(i); } else bad.push(i); }
const pos = (i) => { Pa.getElement(i, p); return [...p]; };
const gp = good.map(pos);
for (const i of bad) { const q = pos(i); let best = 0, bd = 1e9; for (let g = 0; g < gp.length; g++) { const d = (gp[g][0] - q[0]) ** 2 + (gp[g][1] - q[1]) ** 2 + (gp[g][2] - q[2]) ** 2; if (d < bd) { bd = d; best = g; } }
  const src = good[best]; for (let k = 0; k < 4; k++) { jt[i * 4 + k] = jt[src * 4 + k]; wt[i * 4 + k] = wt[src * 4 + k]; } }
// clean up: the body never follows the arms, the hanging arms never follow the body
const armIdx = new Set(names.map((n, i) => /Arm|Hand/.test(n) ? i : -1).filter((i) => i >= 0));
const lim = +(process.env.TORSO ?? 0.195), out0 = +(process.env.ARMX ?? 0.235);
let fixed = 0;
for (let i = 0; i < N; i++) { const q = pos(i), ax = Math.abs(q[0]); let kill = null;
  const pit = +(process.env.PIT ?? 0); let armF = ax >= lim;
  if (ax < 0.12) kill = (k) => armIdx.has(k);   // the middle of him (neck, back of the hair, collar) never follows an arm
  else if (pit && q[1] > +(process.env.PITLO ?? 1.05) && q[1] < pit && ax >= +(process.env.PITX ?? 0.16)) { // below the armpit, arms hanging close: the inside of the sleeve faces the body
    Na.getElement(i, nv); const inward = nv[0] * Math.sign(q[0]) < -0.3; armF = inward || ax >= +(process.env.PITE ?? 0.185);
    kill = armF ? (k) => !armIdx.has(k) : (k) => armIdx.has(k); }
  else if (ax < lim && q[1] > 0.6 && q[1] < +(process.env.TTOP ?? 1.42)) kill = (k) => armIdx.has(k);
  else if (ax > out0 && q[1] < 1.3 && q[1] > 0.6) kill = (k) => !armIdx.has(k);
  else if (ax > +(process.env.ARM2 ?? 9) && q[1] >= 1.3 && q[1] < 1.47) kill = (k) => !armIdx.has(k);
  if (!kill) continue; let s = 0;
  for (let k = 0; k < 4; k++) { if (kill(jt[i * 4 + k])) { if (wt[i * 4 + k] > 0) fixed++; wt[i * 4 + k] = 0; } s += wt[i * 4 + k]; }
  if (s > 1e-4) for (let k = 0; k < 4; k++) wt[i * 4 + k] /= s;
  else { const side = q[0] >= 0 ? 'L' : 'R'; jt[i * 4] = names.indexOf(!armF ? (q[1] > 1.2 ? 'Chest' : q[1] > 0.98 ? 'Spine' : 'Hips') : (q[1] > 1.13 ? 'UpperArm_' : q[1] > 0.9 ? 'LowerArm_' : 'Hand_') + side); wt[i * 4] = 1; for (let k = 1; k < 4; k++) wt[i * 4 + k] = 0; } }
console.log('weights cut', fixed);
{ // the whole face and beard move as one with the head (a Head/Neck split across the mouth opened a line when he looks round)
  const hi = +(process.env.HEADY ?? 1.56), lo = hi - 0.05, hI = names.indexOf('Head'), nI = names.indexOf('Neck'); let n2 = 0;
  for (let i = 0; i < N; i++) { const q = pos(i); if (q[1] < lo || Math.abs(q[0]) > 0.2) continue; const f = Math.min(1, (q[1] - lo) / (hi - lo));
    let hw = 0; for (let k = 0; k < 4; k++) if (jt[i * 4 + k] === hI) hw += wt[i * 4 + k];
    const want = Math.max(hw, f); if (want <= hw + 1e-3) continue; n2++;
    const rest = 1 - hw, keep = rest > 1e-4 ? (1 - want) / rest : 0;
    let slot = -1; for (let k = 0; k < 4; k++) { if (jt[i * 4 + k] === hI) slot = k; else wt[i * 4 + k] *= keep; }
    if (slot < 0) { let m = 0; for (let k = 1; k < 4; k++) if (wt[i * 4 + k] < wt[i * 4 + m]) m = k; slot = m; jt[i * 4 + slot] = hI; }
    wt[i * 4 + slot] = want; let s4 = 0; for (let k = 0; k < 4; k++) s4 += wt[i * 4 + k]; for (let k = 0; k < 4; k++) wt[i * 4 + k] /= s4; }
  console.log('head verts set', n2); }
{ // small loose pieces (the thinning breaks the cloth into bits): each one follows the arm or the body as a whole, never both
  const ix = prim.getIndices().getArray(), par2 = new Int32Array(N).map((_, i) => i), f = (x) => { while (par2[x] !== x) x = par2[x] = par2[par2[x]]; return x; };
  const U = (u, v) => { const a4 = f(u), b4 = f(v); if (a4 !== b4) par2[a4] = b4; };
  for (let t = 0; t < ix.length; t += 3) { U(ix[t], ix[t + 1]); U(ix[t + 1], ix[t + 2]); }
  const seen = new Map(); for (let i = 0; i < N; i++) { const key = pos(i).map((v) => Math.round(v * 2e4)).join(','); if (seen.has(key)) U(i, seen.get(key)); else seen.set(key, i); }
  const grp = new Map(); for (let i = 0; i < N; i++) { const r = f(i); if (!grp.has(r)) grp.set(r, []); grp.get(r).push(i); }
  let rigid = 0; const big = +(process.env.RIGID ?? 400);
  for (const vs of grp.values()) { if (vs.length > big) continue; let aw = 0; for (const i of vs) for (let k = 0; k < 4; k++) if (armIdx.has(jt[i * 4 + k])) aw += wt[i * 4 + k]; aw /= vs.length;
    const toArm = aw >= 0.5; rigid++;
    for (const i of vs) { let s3 = 0; for (let k = 0; k < 4; k++) { if (armIdx.has(jt[i * 4 + k]) !== toArm) wt[i * 4 + k] = 0; s3 += wt[i * 4 + k]; }
      if (s3 > 1e-4) for (let k = 0; k < 4; k++) wt[i * 4 + k] /= s3; else { const q = pos(i), side = q[0] >= 0 ? 'L' : 'R'; jt[i * 4] = names.indexOf(toArm ? (q[1] > 1.13 ? 'UpperArm_' : q[1] > 0.9 ? 'LowerArm_' : 'Hand_') + side : (q[1] > 1.2 ? 'Chest' : q[1] > 0.98 ? 'Spine' : 'Hips')); wt[i * 4] = 1; for (let k = 1; k < 4; k++) wt[i * 4 + k] = 0; } } }
  console.log('pieces made rigid', rigid, 'of', grp.size); }
{ // soften the armpits and shoulders: average each vertex's weights with its neighbours a few times
  const nb = Array.from({ length: N }, () => new Set()), ix = prim.getIndices().getArray();
  for (let t = 0; t < ix.length; t += 3) for (const [u, v] of [[ix[t], ix[t + 1]], [ix[t + 1], ix[t + 2]], [ix[t + 2], ix[t]]]) { nb[u].add(v); nb[v].add(u); }
  const NJ = names.length; let W = new Float32Array(N * NJ); for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) W[i * NJ + jt[i * 4 + k]] += wt[i * 4 + k];
  const zone = (q) => q[1] > Math.max(1.1, +(process.env.PIT ?? 0) - 0.03) && q[1] < 1.55 && Math.abs(q[0]) > 0.1 && Math.abs(q[0]) < 0.32;
  const Z = []; for (let i = 0; i < N; i++) if (zone(pos(i))) Z.push(i);
  for (let it = 0; it < +(process.env.SMOOTH ?? 6); it++) { const W2 = W.slice(); for (const i of Z) { const n = [...nb[i]]; if (!n.length) continue; for (let j2 = 0; j2 < NJ; j2++) { let a2 = W[i * NJ + j2]; for (const m of n) a2 += W[m * NJ + j2]; W2[i * NJ + j2] = a2 / (n.length + 1); } } W = W2; }
  for (const i of Z) { const row = [...W.subarray(i * NJ, i * NJ + NJ)].map((v, j2) => [v, j2]).sort((a2, b2) => b2[0] - a2[0]).slice(0, 4); const s2 = row.reduce((a2, r) => a2 + r[0], 0); row.forEach(([v, j2], k) => { jt[i * 4 + k] = j2; wt[i * 4 + k] = v / s2; }); }
  console.log('smoothed', Z.length); }
{ // drop the web of triangles that ties the inside of the arm to the side of the body (it stretches into shards)
  const armW = (i) => { let a2 = 0; for (let k = 0; k < 4; k++) if (armIdx.has(jt[i * 4 + k])) a2 += wt[i * 4 + k]; return a2; };
  const ix = prim.getIndices().getArray(), keep = []; let cut = 0; const hi = +(process.env.WEBHI ?? 0.7), lo = +(process.env.WEBLO ?? 0.3);
  for (let t = 0; t < ix.length; t += 3) { const a3 = [armW(ix[t]), armW(ix[t + 1]), armW(ix[t + 2])]; if (Math.max(...a3) > hi && Math.min(...a3) < lo) { cut++; continue; } keep.push(ix[t], ix[t + 1], ix[t + 2]); }
  // and any small loose pieces (bits the thinning broke off): drop them
  const par2 = new Int32Array(N).map((_, i) => i), f = (x) => { while (par2[x] !== x) x = par2[x] = par2[par2[x]]; return x; };
  for (let t = 0; t < keep.length; t += 3) for (const [u, v] of [[keep[t], keep[t + 1]], [keep[t + 1], keep[t + 2]]]) { const a4 = f(u), b4 = f(v); if (a4 !== b4) par2[a4] = b4; }
  { const seen = new Map(); for (let i = 0; i < N; i++) { const q = pos(i), key = q.map((v) => Math.round(v * 2e4)).join(','); if (seen.has(key)) { const a4 = f(i), b4 = f(seen.get(key)); if (a4 !== b4) par2[a4] = b4; } else seen.set(key, i); } }
  const cnt = new Map(); for (let t = 0; t < keep.length; t++) { const r = f(keep[t]); cnt.set(r, (cnt.get(r) ?? 0) + 1); }
  const minT = +(process.env.ISLAND ?? 300), k2 = []; let gone = 0;
  for (let t = 0; t < keep.length; t += 3) { if (cnt.get(f(keep[t])) < minT * 3) { gone++; continue; } k2.push(keep[t], keep[t + 1], keep[t + 2]); }
  console.log('pieces', [...cnt.values()].sort((a5, b5) => b5 - a5).slice(0, 8).map((v) => v / 3).join(' '), 'count', cnt.size, 'loose tris dropped', gone);
  prim.setIndices(S.createAccessor().setType('SCALAR').setArray(new Uint32Array(k2))); console.log('web triangles cut', cut); }
const buf = sr.listBuffers()[0];
prim.setAttribute('JOINTS_0', S.createAccessor().setType('VEC4').setArray(jt).setBuffer(buf));
prim.setAttribute('WEIGHTS_0', S.createAccessor().setType('VEC4').setArray(wt).setBuffer(buf));
console.log('verts', N, 'filled', bad.length);
// move the studio joints to fit the sculpt (rest rotations stay identity), new bind matrices
const world = {}; for (const n of sJ) world[n.getName()] = J[n.getName()] ?? n.getWorldTranslation();
for (const n of sJ) { const par = n.getParentNode(), w0 = world[n.getName()], pw = par && world[par.getName()] ? world[par.getName()] : (par ? par.getWorldTranslation() : [0, 0, 0]);
  n.setTranslation([w0[0] - pw[0], w0[1] - pw[1], w0[2] - pw[2]]); }
const ibm = new Float32Array(16 * sJ.length);
sJ.forEach((n, i) => { const t = world[n.getName()]; ibm.set([1,0,0,0, 0,1,0,0, 0,0,1,0, -t[0],-t[1],-t[2],1], i * 16); });
sSkin.setInverseBindMatrices(S.createAccessor().setType('MAT4').setArray(ibm).setBuffer(buf));
// swap the meshes
nNode.setSkin(sSkin).setName('Dad_pic').setTranslation([0,0,0]).setRotation([0,0,0,1]).setScale([1,1,1]);
for (const sc of sr.listScenes()) if (sc !== scene0) sc.dispose();
const op = nNode.getParentNode(); if (op) op.removeChild(nNode); else for (const sc of sr.listScenes()) sc.removeChild(nNode);
holder.addChild(nNode);
for (const n of oldMeshNodes) n.dispose();
for (const sk of sr.listSkins()) if (sk !== sSkin) sk.dispose();
const mat = prim.getMaterial(); if (mat) { mat.setMetallicFactor(0).setRoughnessFactor(0.8).setMetallicRoughnessTexture(null); }
for (const n of P.getRoot().listNodes()) { const m = map.get(n); if (m && m !== nNode) m.dispose(); }
for (const n of sr.listNodes()) if (!n.getMesh() && !names.includes(n.getName()) && n !== holder && n.listChildren().length === 0 && !sJ.includes(n)) { const nm = n.getName(); if (pSkinJ.includes(nm) || nm === 'rig' || nm === 'neutral_bone') n.dispose(); }
sr.setDefaultScene(scene0);
for (const a of sr.listAccessors()) a.setBuffer(buf); for (const b of sr.listBuffers()) if (b !== buf) b.dispose();
await S.transform(prune());
await io.write(out, S);
console.log('nodes', sr.listNodes().map((n) => n.getName()).join(','), 'anims', sr.listAnimations().length);
