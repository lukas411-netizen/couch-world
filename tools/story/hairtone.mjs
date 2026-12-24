// node tools/story/hairtone.mjs <in.glb> <out.glb> : deepens Dad's hair, beard and brows to a darker brown (Luke 2026-12-23: "a deeper brown").
// Works on the skin picture: only pixels the Head bone moves, and only the brown ones (skin is lighter and pinker, so it is left alone).
// DEEP = how far (default 0.55 = brightness kept; lower is darker). Prints the before and after shade.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import sharp from 'sharp';
const [inp, out] = process.argv.slice(2); const DEEP = +(process.env.DEEP || 0.55); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(inp), root = doc.getRoot();
const mat = root.listMaterials()[0], tex = mat.getBaseColorTexture(); const { data, info } = await sharp(tex.getImage()).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const W = info.width, H = info.height; const mask = new Uint8Array(W * H);
for (const node of root.listNodes()) { const mesh = node.getMesh(), skin = node.getSkin(); if (!mesh || !skin) continue; const names = skin.listJoints().map((j) => j.getName());
  for (const p of mesh.listPrimitives()) { const uv = p.getAttribute('TEXCOORD_0'), J = p.getAttribute('JOINTS_0'), Wt = p.getAttribute('WEIGHTS_0'), idx = p.getIndices(); const n = idx ? idx.getCount() : uv.getCount();
    const head = (v) => { const j = J.getElement(v, []), w = Wt.getElement(v, []); let s = 0, t = 0; for (let k = 0; k < 4; k++) { t += w[k]; if (/Head/i.test(names[j[k]] || '')) s += w[k]; } return s / (t || 1) > 0.6; };
    for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map((k) => (idx ? idx.getScalar(i + k) : i + k)); if (v.filter(head).length < 3) continue;
      const P = v.map((q) => { const e = uv.getElement(q, []); return [e[0] * W, e[1] * H]; }); const x0 = Math.max(0, Math.floor(Math.min(...P.map((a) => a[0])) - 1)), x1 = Math.min(W - 1, Math.ceil(Math.max(...P.map((a) => a[0])) + 1)), ya = Math.max(0, Math.floor(Math.min(...P.map((a) => a[1])) - 1)), yb = Math.min(H - 1, Math.ceil(Math.max(...P.map((a) => a[1])) + 1));
      const E = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); const A = E(P[0], P[1], P[2][0], P[2][1]); if (!A) continue; const m = -(1.5 * Math.sqrt(Math.abs(A)) + 2) / Math.abs(A);
      for (let y = ya; y <= yb; y++) for (let x = x0; x <= x1; x++) { const a = E(P[1], P[2], x, y) / A, b = E(P[2], P[0], x, y) / A, c = E(P[0], P[1], x, y) / A; if (a >= m && b >= m && c >= m) mask[y * W + x] = 1; } } } }
// hair = clearly darker than skin. The blend is soft between the two so there is no hard line at the hairline or round the beard.
const SK = +(process.env.SKIN || 205), HR = +(process.env.HAIR || 165); let n = 0; const bf = [0, 0, 0], af = [0, 0, 0];
for (let i = 0; i < W * H; i++) { if (!mask[i]) continue; const o = i * 4, r = data[o], g = data[o + 1], b = data[o + 2]; if (r < g + 12 || g < b - 12) continue;   // not whites of the eyes, not grey
  const k = Math.max(0, Math.min(1, (SK - r) / (SK - HR))); if (!k) continue; const e = k * k * (3 - 2 * k);
  const nr = r * (1 - e * (1 - DEEP * 0.98)), ng = g * (1 - e * (1 - DEEP * 0.9)), nb = b * (1 - e * (1 - DEEP * 0.8));
  if (e > 0.9) { bf[0] += r; bf[1] += g; bf[2] += b; af[0] += nr; af[1] += ng; af[2] += nb; n++; } data[o] = nr; data[o + 1] = ng; data[o + 2] = nb; }
console.log('hair pixels', n, 'before', bf.map((v) => Math.round(v / n)), 'after', af.map((v) => Math.round(v / n)));
tex.setImage(await sharp(data, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 90 }).toBuffer()).setMimeType('image/webp'); await io.write(out, doc);
