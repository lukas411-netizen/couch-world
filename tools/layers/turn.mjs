// node turn.mjs in.glb out.glb : bake a quarter turn so the model faces +Z (Tripo's models face +X), feet on y = 0
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [src, dst] = process.argv.slice(2); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(src);
let minY = Infinity; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) minY = Math.min(minY, a.getElement(i, [])[1]); }
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const n of ['POSITION', 'NORMAL', 'TANGENT']) {
  const a = p.getAttribute(n); if (!a) continue;
  for (let i = 0; i < a.getCount(); i++) { const v = a.getElement(i, []); const x = v[0], z = v[2]; v[0] = -z; v[2] = x; if (n === 'POSITION') v[1] -= minY; a.setElement(i, v); }
}
await io.write(dst, doc); console.log('turned', dst, 'lifted by', -minY);
