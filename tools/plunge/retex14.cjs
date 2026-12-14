// node tools/plunge/retex14.cjs <in.glb> <picture.png> <out.glb> : the same model with a new colour picture (then: npx gltf-transform webp out.glb out.glb)
const { NodeIO } = require('@gltf-transform/core'); const { ALL_EXTENSIONS } = require('@gltf-transform/extensions'); const fs = require('fs');
(async () => {
  const [a, png, out] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(a);
  const t = doc.getRoot().listMaterials()[0].getBaseColorTexture(); t.setImage(fs.readFileSync(png)).setMimeType('image/png');
  await io.write(out, doc); console.log('wrote', out);
})();
