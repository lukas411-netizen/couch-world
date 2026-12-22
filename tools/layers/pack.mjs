// node pack.mjs <dir with base.glb + clip glbs> <out dir> : the rigged body with a light texture, and every move as a tiny bones-only file
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp'; import { readdirSync, mkdirSync, statSync } from 'fs';
const [src, dst] = process.argv.slice(2); mkdirSync(dst, { recursive: true }); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of readdirSync(src).filter((n) => n.endsWith('.glb'))) {
  const doc = await io.read(src + '/' + f), root = doc.getRoot();
  if (f === 'base.glb') {
    for (const a of root.listAnimations()) a.dispose();
    for (const m of root.listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setMetallicFactor(0); m.setRoughnessFactor(0.8); }
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { const t = p.getAttribute('TANGENT'); if (t) { p.setAttribute('TANGENT', null); } }
    await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 88 }));
  } else {
    for (const n of root.listNodes()) { n.setMesh(null); n.setSkin(null); }
    for (const s of root.listSkins()) s.dispose();
    await doc.transform(prune({ keepLeaves: true }));
  }
  await io.write(dst + '/' + f, doc); console.log(f, statSync(dst + '/' + f).size);
}
