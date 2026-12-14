// node tools/plunge/facebake14.cjs <in.glb (path from the repo root, as vite serves it)> <out.png> : Dad's texture with the painted brows and mouth painted out.
// The spots come from tools/plunge/face14.cjs. Needs vite on 5174. Then: put the picture into the model with tools/plunge/retex14.cjs
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [f, out] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1100, height: 1100 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5174/tools/plunge/facebake14.html?f=' + f); await p.waitForFunction(() => window.ready, null, { timeout: 180000 });
  console.log(JSON.stringify(await p.evaluate(() => window.info)));
  // skin: between the brows and at his temple; beard: under and beside the mouth
  const [skinA, skinB, skinL, skinR, beardA, beardB] = await p.evaluate(() => window.colourAt([[0.0062, 1.6469, 0.3094], [0.0062, 1.60, 0.33], [-0.2555, 1.5736, 0.2179], [0.2655, 1.5736, 0.2179], [0.0062, 1.49, 0.37], [0.0062, 1.3434, 0.3709]]));
  console.log('skin', skinA, skinB, skinL, skinR, 'beard', beardA, beardB);
  const patches = [
    [-0.1299, 1.6553, 0.11, 0.048, skinA, skinA, 0], [0.1402, 1.6574, 0.11, 0.048, skinA, skinA, 0],   // the two brows
    [0.0062, 1.425, 0.125, 0.07, beardB, beardB, 0],                                                       // the mouth
  ];
  const url = await p.evaluate((q) => window.bake(q), patches);
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log('wrote', out); await b.close();
})();
