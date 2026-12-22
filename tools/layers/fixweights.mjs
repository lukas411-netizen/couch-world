// node fixweights.mjs in.glb out.glb : on the tiny body the arms hang right against the legs, so the sculpt is fused there and
// the auto-rig glued bits of boot and jeans to the hands: a lifted hand dragged a boot out into a spike. This hands every vertex
// to the limb it belongs to (by which bone it is nearest, and by colour: skin is hand, cloth is leg) and cuts the few triangles
// that still join an arm to a leg.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import sharp from 'sharp';
const [src, dst] = process.argv.slice(2); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(src), root = doc.getRoot();
const joints = root.listSkins()[0].listJoints(), names = joints.map((j) => j.getName()), pos = Object.fromEntries(joints.map((j) => [j.getName(), j.getWorldTranslation()]));
const ext = (a, b, k) => a.map((v, i) => b[i] + (b[i] - v) * k);
const chain = (s, kind) => kind === 'arm' ? [[s + 'Arm', pos[s + 'Arm'], pos[s + 'ForeArm']], [s + 'ForeArm', pos[s + 'ForeArm'], pos[s + 'Hand']], [s + 'Hand', pos[s + 'Hand'], ext(pos[s + 'ForeArm'], pos[s + 'Hand'], 0.8)]]
  : [[s + 'UpLeg', pos[s + 'UpLeg'], pos[s + 'Leg']], [s + 'Leg', pos[s + 'Leg'], pos[s + 'Foot']], [s + 'Foot', pos[s + 'Foot'], pos[s + 'ToeBase']], [s + 'ToeBase', pos[s + 'ToeBase'], ext(pos[s + 'Foot'], pos[s + 'ToeBase'], 1)]];
const segD = (p, a, b) => { const ab = b.map((v, i) => v - a[i]), ap = p.map((v, i) => v - a[i]), t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1))); return Math.hypot(...ap.map((v, i) => v - ab[i] * t)); };
const near = (p, ch) => { let best = [1e9, '']; for (const [n, a, b] of ch) { const d = segD(p, a, b); if (d < best[0]) best = [d, n]; } return best; };
const isArm = (n) => /Arm|Hand/.test(n), isLeg = (n) => /Leg|Foot|Toe/.test(n);
let moved = 0, cut = 0;
for (const m of root.listMeshes()) for (const pr of m.listPrimitives()) {
  const P = pr.getAttribute('POSITION'), J = pr.getAttribute('JOINTS_0'), W = pr.getAttribute('WEIGHTS_0'), UV = pr.getAttribute('TEXCOORD_0'), N = P.getCount();
  const tex = pr.getMaterial().getBaseColorTexture(), { data, info } = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const skin = (i) => { const [u, v] = UV.getElement(i, []), x = Math.min(info.width - 1, Math.max(0, Math.round(u * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.round(v * info.height))), o = (y * info.width + x) * 3, r = data[o], g = data[o + 1], b = data[o + 2]; return r > 130 && r - b > 45 && r > g && g > b; };
  const limb = new Int8Array(N);   // 1 = arm, 2 = leg or hips
  for (let i = 0; i < N; i++) {
    const v = P.getElement(i, []), j = J.getElement(i, []), w = W.getElement(i, []), s = v[0] > 0 ? 'Left' : 'Right'; let ch = false;
    const [da, an] = near(v, chain(s, 'arm')), [dl, ln] = near(v, chain(s, 'leg')), hand = skin(i) && da < 0.1 && v[1] > 0.075;
    for (let k = 0; k < 4; k++) {
      if (w[k] <= 0) continue; const n = names[j[k]];
      if (isArm(n) && !hand && (dl < da * 0.8 || (/Hand/.test(n) && dl < da * 1.6 && v[1] < pos[s + 'UpLeg'][1]))) { j[k] = names.indexOf(ln); ch = true; }
      else if ((isLeg(n) || n === 'Hips') && hand) { j[k] = names.indexOf(s + 'Hand'); ch = true; }
    }
    if (ch) { for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) if (w[b] > 0 && j[a] === j[b]) { w[a] += w[b]; w[b] = 0; j[b] = 0; } J.setElement(i, j); W.setElement(i, w); moved++; }
    let wa = 0, wl = 0; for (let k = 0; k < 4; k++) { const n = names[j[k]]; if (/ForeArm|Hand/.test(n)) wa += w[k]; else if (isLeg(n) || n === 'Hips') wl += w[k]; }
    limb[i] = wa > 0.5 ? 1 : wl > 0.5 ? 2 : 0;
  }
  const I = pr.getIndices(), src = I.getArray(), out = [];
  for (let t = 0; t < src.length; t += 3) { const a = limb[src[t]], b = limb[src[t + 1]], c = limb[src[t + 2]]; if ((a === 1 || b === 1 || c === 1) && (a === 2 || b === 2 || c === 2)) { cut++; continue; } out.push(src[t], src[t + 1], src[t + 2]); }
  I.setArray(new src.constructor(out));
}
await io.write(dst, doc); console.log('vertices fixed', moved, 'triangles cut', cut);
