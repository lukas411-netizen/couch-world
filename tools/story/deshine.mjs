// node tools/story/deshine.mjs <in.glb> <out.glb> [preview.png] : takes the baked white glare off a character's red plaid shirt.
// The sculpting service paints its studio highlights into the skin as pale grey-pink streaks (Luke 2026-12-23: "a weird gray thing on the front
// and back"). Only skin pixels that belong to the torso and arms (found by which bones move them) and are in the red family are un-washed.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import sharp from 'sharp';
const [inp, out, prev] = process.argv.slice(2); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(inp), root = doc.getRoot();
const tex = root.listTextures()[0]; const { data, info } = await sharp(tex.getImage()).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const W = info.width, H = info.height;
const mask = new Uint8Array(W * H); const part = new Uint8Array(W * H); const SHIRT = /Spine|Shoulder|Arm/i, PARTS = [/Hand/i, /Head|Neck/i, /Foot|Toe/i];   // part: 1 hand, 2 head, 3 foot
for (const node of root.listNodes()) { const mesh = node.getMesh(), skin = node.getSkin(); if (!mesh || !skin) continue; const names = skin.listJoints().map((j) => j.getName());
  for (const p of mesh.listPrimitives()) { const uv = p.getAttribute('TEXCOORD_0'), J = p.getAttribute('JOINTS_0'), Wt = p.getAttribute('WEIGHTS_0'), idx = p.getIndices(); const n = idx ? idx.getCount() : uv.getCount();
    const shirt = (v) => { const j = J.getElement(v, []), w = Wt.getElement(v, []); let s = 0, t = 0; for (let k = 0; k < 4; k++) { t += w[k]; if (SHIRT.test(names[j[k]] || '')) s += w[k]; } return s / (t || 1) > 0.5; };
    const partOf = (v) => { const j = J.getElement(v, []), w = Wt.getElement(v, []); const sc = [0, 0, 0]; let t = 0; for (let k = 0; k < 4; k++) { t += w[k]; PARTS.forEach((re, q) => { if (re.test(names[j[k]] || '')) sc[q] += w[k]; }); } const q = sc.indexOf(Math.max(...sc)); return sc[q] / (t || 1) > 0.5 ? q + 1 : 0; };
    for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map((k) => (idx ? idx.getScalar(i + k) : i + k)); const isShirt = v.filter(shirt).length >= 2, ps = v.map(partOf), pt = ps[0] === ps[1] || ps[0] === ps[2] ? ps[0] : ps[1] === ps[2] ? ps[1] : 0; if (!isShirt && !pt) continue; const dst = isShirt ? mask : part, val = isShirt ? 1 : pt;
      const P = v.map((q) => { const e = uv.getElement(q, []); return [e[0] * W, e[1] * H]; }); const x0 = Math.max(0, Math.floor(Math.min(...P.map((a) => a[0])) - 2)), x1 = Math.min(W - 1, Math.ceil(Math.max(...P.map((a) => a[0])) + 2)), y0 = Math.max(0, Math.floor(Math.min(...P.map((a) => a[1])) - 2)), y1 = Math.min(H - 1, Math.ceil(Math.max(...P.map((a) => a[1])) + 2));
      const E = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); const A = E(P[0], P[1], P[2][0], P[2][1]); if (!A) continue; const pad = (isShirt ? 2.5 : 1.2) * Math.sqrt(Math.abs(A)) + (isShirt ? 3 : 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const a = E(P[1], P[2], x, y) / A, b = E(P[2], P[0], x, y) / A, c = E(P[0], P[1], x, y) / A; const m = -pad / Math.abs(A) * 1.0; if (a >= m && b >= m && c >= m) dst[y * W + x] = val; } } } }
let fixed = 0; const pv = Buffer.from(data);
const BOOTS = process.env.BOOTS === '1';
for (let i = 0; i < W * H; i++) { const o = i * 4, r = data[o], g = data[o + 1], b = data[o + 2], lo = Math.min(g, b), hi = Math.max(r, g, b), sat = hi ? (hi - Math.min(r, g, b)) / hi : 0;
  if (!mask[i]) { const pt = part[i];
    if (pt === 1 && r - g > 60 && b > g - 6 && b - g < 30) { const a = Math.min(0.9, Math.max(0, (lo - 34) / 221)); data[o] = Math.min(255, (r - a * 255) / (1 - a)); data[o + 1] = Math.max(0, (g - a * 255) / (1 - a)); data[o + 2] = Math.max(0, (b - a * 255) / (1 - a)); }   // the rolled cuffs
    else if (pt === 2 && sat < 0.045 && hi > 150) { const k = (v) => 255 - (255 - v) * 0.35; data[o] = k(r); data[o + 1] = k(g); data[o + 2] = k(b); }   // eye whites (and the cap's white front) were grey
    else if (pt === 3 && BOOTS && sat < 0.22) { const l = (r + g + b) / 765; data[o] = 60 + l * 150; data[o + 1] = 34 + l * 92; data[o + 2] = 16 + l * 44; }   // grey socks become tan work boots
    continue; }
  if (r < g + 18 || r < b + 18 || Math.abs(g - b) > 26) { if (!(r > 150 && g > 150 && b > 150 && Math.abs(r - g) < 40)) continue; }   // red family, or the near-white core of a glare streak
  const base = 34, a = Math.min(0.97, Math.max(0, (lo - base) / (255 - base))); if (a < 0.04) continue;
  let R = (r - a * 255) / (1 - a), G = (g - a * 255) / (1 - a), B = (b - a * 255) / (1 - a);
  if (a > 0.8) { R = 196; G = 34; B = 40; }   // glare so strong the cloth colour is gone: plain shirt red
  data[o] = Math.max(0, Math.min(255, R)); data[o + 1] = Math.max(0, Math.min(255, G)); data[o + 2] = Math.max(0, Math.min(255, B)); fixed++; pv[o] = 0; pv[o + 1] = 255; pv[o + 2] = 0; }
// last sweep: lone white specks that sit in red cloth (wherever they fell in the skin picture)
{ const src = Buffer.from(data); const red = (o) => src[o] > src[o + 1] + 60 && src[o] > src[o + 2] + 60;
  for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) { const i = y * W + x, o = i * 4; if (part[i]) continue; const lo = Math.min(src[o], src[o + 1], src[o + 2]), hi = Math.max(src[o], src[o + 1], src[o + 2]); if (lo < 150 || (hi - lo) / hi > 0.28) continue;
    let n = 0, R = 0, G = 0, B = 0; for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const q = ((y + dy) * W + x + dx) * 4; if (red(q)) { n++; R += src[q]; G += src[q + 1]; B += src[q + 2]; } }
    if (n > 55) { data[o] = R / n; data[o + 1] = G / n; data[o + 2] = B / n; fixed++; } } }
console.log('shirt pixels', mask.reduce((a, b) => a + b, 0), 'un-washed', fixed);
tex.setImage(await sharp(data, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 90 }).toBuffer()).setMimeType('image/webp'); await io.write(out, doc);
if (prev) { await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toFile(prev); await sharp(pv, { raw: { width: W, height: H, channels: 4 } }).png().toFile(prev.replace('.png', '-mask.png')); }
