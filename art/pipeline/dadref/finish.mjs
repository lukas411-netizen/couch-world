import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const [a, b, hs] = process.argv.slice(2); const S = await io.read(a);
for (const n of S.getRoot().listNodes()) if (n.getName() === 'DadWork') { n.setName('Dad'); const H = n.getExtras().height_m, k = +hs / H; n.setScale([k, k, k]); n.setExtras({ ...n.getExtras(), height_m: +hs, sculpt_height_m: H }); }
await io.write(b, S); console.log('ok');
