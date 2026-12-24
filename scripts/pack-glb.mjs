// Shrinks the windshield game's 3D models in the BUILT site (dist/), so phones download far less (2026-12-14: the bugs were
// 42 MB of plain floats). The files in public/ stay as they were, so every tool that reads them still works and a new bug
// dropped into public/plunge/ gets packed by the next build without anyone remembering to.
//  - shape: Draco (positions 14 bit, normals 10, texture coords 12: the same on screen, about a quarter of the size)
//  - skin: never bigger than the game shows it (bugs and world props are cut to 512 px in the game anyway, gltex.ts)
// The game decodes Draco with three.js's own decoder (public/draco/, src/gltf.ts).
// Packed files are kept in node_modules/.cache/pack-glb by content, so a second build only packs what changed.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { createHash } from 'crypto';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { draco, textureCompress } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';

const DIST = 'dist';
// folder -> the largest skin it needs (px). Dad's skin stays 1024 (the game draws him at that)
const RULES = [
  { dir: 'plunge', px: 512, skip: /^dadbob/ },
  { dir: 'plunge', px: 1024, only: /^dadbob2\.glb$/ },
  { dir: 'plunge/bob', px: 512 },
  { dir: 'plunge/world', px: 512 },
  { dir: 'plunge/raw', px: 1024 },
  { dir: 'story/props', px: 1024 },   // STORY MODE furniture and the truck
  { dir: 'story/cast', px: 1024, skip: /-/ },   // STORY MODE people (the bones-only move files have nothing to pack)   // Luke's own Rodin bugs, shown as he imported them (road.ts RAW): a bigger skin
];
const VERSION = 'v1-d14-512';
const CACHE = 'node_modules/.cache/pack-glb';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.encoder': await draco3d.createEncoderModule(),
  'draco3d.decoder': await draco3d.createDecoderModule(),
});
mkdirSync(CACHE, { recursive: true });

let before = 0, after = 0, n = 0, hits = 0;
const t0 = Date.now();
for (const r of RULES) {
  const dir = join(DIST, r.dir); if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) {
    const p = join(dir, f); if (!f.endsWith('.glb') || !statSync(p).isFile() || r.skip?.test(f) || (r.only && !r.only.test(f))) continue;
    const src = readFileSync(p); before += src.length; n++;
    const key = createHash('sha1').update(VERSION + r.px).update(src).digest('hex'), cp = join(CACHE, key + '.glb');
    let out;
    if (existsSync(cp)) { out = readFileSync(cp); hits++; }
    else {
      const doc = await io.readBinary(new Uint8Array(src));
      if (doc.getRoot().listExtensionsUsed().some((e) => e instanceof KHRDracoMeshCompression)) out = src;   // packed already
      else {
        const big = doc.getRoot().listTextures().some((t) => { const s = t.getSize(); return !!s && Math.max(s[0], s[1]) > r.px; });
        if (big) await doc.transform(textureCompress({ encoder: sharp, resize: [r.px, r.px], quality: 90 }));
        await doc.transform(draco({ method: 'edgebreaker', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
        out = Buffer.from(await io.writeBinary(doc));
        if (out.length >= src.length) out = src;   // never make one bigger
      }
      writeFileSync(cp, out);
    }
    writeFileSync(p, out); after += out.length;
  }
}
console.log(`pack-glb: ${n} models ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB (${hits} from cache) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
