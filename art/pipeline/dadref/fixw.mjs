// node fixw.mjs in.glb out.glb k : body never follows the arms, hanging arms never follow the body (sizes scaled by k)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [inf, outf, ks] = process.argv.slice(2); const K = +ks;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const S = await io.read(inf); const sr = S.getRoot();
const node = sr.listNodes().find((n) => n.getSkin() && n.getMesh()); const names = node.getSkin().listJoints().map((j) => j.getName());
const armIdx = new Set(names.map((n, i) => /Arm|Hand|Shoulder/.test(n) ? i : -1).filter((i) => i >= 0));
let cut = 0;
for (const prim of node.getMesh().listPrimitives()) {
  const Pa = prim.getAttribute('POSITION'), Ja = prim.getAttribute('JOINTS_0'), Wa = prim.getAttribute('WEIGHTS_0'), N = Pa.getCount();
  const p = [], j = [], w = [];
  const jt = new Uint16Array(N * 4), wt = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { Ja.getElement(i, j); Wa.getElement(i, w); for (let k = 0; k < 4; k++) { jt[i * 4 + k] = j[k]; wt[i * 4 + k] = w[k]; } }
  for (let i = 0; i < N; i++) { Pa.getElement(i, p); const ax = Math.abs(p[0]), y = p[1]; let kill = null;
    if (ax < 0.12 * K) kill = (q) => armIdx.has(q);
    else if (ax < +(process.env.TORSO ?? 0.195) * K && y > 0.6 * K && y < 1.42 * K) kill = (q) => armIdx.has(q);
    else if (ax > +(process.env.ARMX ?? 0.235) * K && y < 1.3 * K && y > 0.6 * K) kill = (q) => !armIdx.has(q);
    if (!kill) continue; let s = 0;
    for (let k = 0; k < 4; k++) { if (kill(jt[i * 4 + k]) && wt[i * 4 + k] > 0) { cut++; wt[i * 4 + k] = 0; } s += wt[i * 4 + k]; }
    if (s > 1e-4) for (let k = 0; k < 4; k++) wt[i * 4 + k] /= s;
    else { const side = p[0] >= 0 ? 'L' : 'R'; jt[i * 4] = names.indexOf(ax < +(process.env.TORSO ?? 0.195) * K ? (y > 1.2 * K ? 'Chest' : y > 0.98 * K ? 'Spine' : 'Hips') : (y > 1.13 * K ? 'UpperArm_' : y > 0.9 * K ? 'LowerArm_' : 'Hand_') + side); wt[i * 4] = 1; for (let k = 1; k < 4; k++) wt[i * 4 + k] = 0; } }
  const buf = sr.listBuffers()[0];
  prim.setAttribute('JOINTS_0', S.createAccessor().setType('VEC4').setArray(jt).setBuffer(buf));
  prim.setAttribute('WEIGHTS_0', S.createAccessor().setType('VEC4').setArray(wt).setBuffer(buf));
}
console.log('arm/body weights cut', cut); await io.write(outf, S);
