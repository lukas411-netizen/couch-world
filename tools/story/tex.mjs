import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { writeFileSync, readFileSync } from 'fs';
const [mode, glb, img, out] = process.argv.slice(2); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(glb); const t = doc.getRoot().listTextures()[0];
if (mode === 'get') { writeFileSync(img, t.getImage()); console.log(t.getMimeType(), t.getSize()); } else { t.setImage(readFileSync(img)).setMimeType('image/webp'); await io.write(out, doc); }
