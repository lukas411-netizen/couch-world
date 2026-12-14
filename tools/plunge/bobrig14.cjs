// node tools/plunge/bobrig14.cjs <out.glb> ['{"hip":0.5}']  : the bobblehead Dad from Meshy's rig -> the game's Dad rig (bones renamed, arms down,
// every bone at rotation zero, so the plunger game's code poses work on him). env MESH (path from the repo root). Needs vite on 5174.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [out, opt = '{}'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5174/tools/dadrig/index.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  const r = await p.evaluate(([mesh, o]) => window.build(mesh, [], {}, JSON.parse(o)), [process.env.MESH || '/art/pipeline/minis/meshy/dadbob2-rig.glb', opt]);
  console.log(r.log.join('\n')); fs.writeFileSync(out, Buffer.from(r.b64, 'base64')); console.log('WROTE', out, fs.statSync(out).size); await b.close();
})();
