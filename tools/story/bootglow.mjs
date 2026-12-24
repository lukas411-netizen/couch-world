// node tools/story/bootglow.mjs <in.glb> <out.glb> : makes the boots themselves glow (Luke 2026-12-23: "real glowing boots").
// Finds the boot leather in the skin picture (tan/brown pixels on the lower legs and feet, by which bones move them) and writes a glow map
// (glTF emissive texture) so the boots shine toxic green in any game that loads the model.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import sharp from 'sharp';
const [inp, out] = process.argv.slice(2); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(inp), root = doc.getRoot();
const mat = root.listMaterials()[0], tex = mat.getBaseColorTexture(); const { data, info } = await sharp(tex.getImage()).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const W = info.width, H = info.height;
const mask = new Uint8Array(W * H), mask2 = new Uint8Array(W * H), RE = /Leg|Foot|Toe/i;
for (const node of root.listNodes()) { const mesh = node.getMesh(), skin = node.getSkin(); if (!mesh || !skin) continue; const names = skin.listJoints().map((j) => j.getName());
  for (const p of mesh.listPrimitives()) { const uv = p.getAttribute('TEXCOORD_0'), J = p.getAttribute('JOINTS_0'), Wt = p.getAttribute('WEIGHTS_0'), idx = p.getIndices(); const n = idx ? idx.getCount() : uv.getCount();
    const low = (v) => { const j = J.getElement(v, []), w = Wt.getElement(v, []); let s = 0, t = 0; for (let k = 0; k < 4; k++) { t += w[k]; const nm = names[j[k]] || ''; if (RE.test(nm) && !/UpLeg/i.test(nm)) s += w[k]; } return s / (t || 1) > 0.5; };
    const leg = (v) => { const j = J.getElement(v, []), w = Wt.getElement(v, []); let s = 0, t = 0; for (let k = 0; k < 4; k++) { t += w[k]; if (/Leg|Hips/i.test(names[j[k]] || '')) s += w[k]; } return s / (t || 1) > 0.5; };
    for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map((k) => (idx ? idx.getScalar(i + k) : i + k)); const isLow = v.filter(low).length >= 2, isLeg = v.filter(leg).length >= 2; if (!isLow && !isLeg) continue; const dst = isLow ? mask : mask2;
      const P = v.map((q) => { const e = uv.getElement(q, []); return [e[0] * W, e[1] * H]; }); const x0 = Math.max(0, Math.floor(Math.min(...P.map((a) => a[0])) - 2)), x1 = Math.min(W - 1, Math.ceil(Math.max(...P.map((a) => a[0])) + 2)), y0 = Math.max(0, Math.floor(Math.min(...P.map((a) => a[1])) - 2)), y1 = Math.min(H - 1, Math.ceil(Math.max(...P.map((a) => a[1])) + 2));
      const E = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); const A = E(P[0], P[1], P[2][0], P[2][1]); if (!A) continue; const m = -(1.5 * Math.sqrt(Math.abs(A)) + 2) / Math.abs(A);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const a = E(P[1], P[2], x, y) / A, b = E(P[2], P[0], x, y) / A, c = E(P[0], P[1], x, y) / A; if (a >= m && b >= m && c >= m) { dst[y * W + x] = 1; if (isLeg) mask2[y * W + x] = 1; } } } } }
// JEANS=1: the sculpt greyed the denim; put the drawing's blue back on low-colour pixels of the legs (not the boots, not the shirt hem)
if (process.env.JEANS === '1') { let j = 0; for (let i = 0; i < W * H; i++) { if (!mask2[i]) continue; const o = i * 4, r = data[o], g = data[o + 1], b = data[o + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b); if ((hi - lo) / (hi || 1) > 0.3 || b < r - 6) continue; const v = Math.min(255, hi * 1.08); data[o] = v * 0.52; data[o + 1] = v * 0.71; data[o + 2] = v * 0.98; j++; }
  console.log('denim pixels', j); tex.setImage(await sharp(data, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 90 }).toBuffer()).setMimeType('image/webp'); }
const em = Buffer.alloc(W * H * 3); let n = 0;
for (let i = 0; i < W * H; i++) { if (!mask[i]) continue; const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2]; if (!(r > g + 12 && g > b + 8 && r - b > 45)) continue;   // boot leather, not denim
  const l = 0.55 + 0.45 * (r / 255); em[i * 3] = 95 * l; em[i * 3 + 1] = 255 * l; em[i * 3 + 2] = 70 * l; n++; }
console.log('boot pixels', n);
const t = doc.createTexture('bootglow').setImage(await sharp(em, { raw: { width: W, height: H, channels: 3 } }).blur(1.2).webp({ quality: 88 }).toBuffer()).setMimeType('image/webp');
mat.setEmissiveTexture(t).setEmissiveFactor([1, 1, 1]); await io.write(out, doc);
