// node tools/plunge/glb14.cjs <out.png> </path/from/repo/root.glb> [query]  : a model from four sides (needs vite on 5174)
const { chromium } = require('playwright');
(async () => {
  const [out, f, extra = ''] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1800, height: 800 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5174/tools/plunge/glb14.html?f=' + f + (extra ? '&' + extra : '')); await p.waitForFunction(() => window.ready, null, { timeout: 180000 });
  console.log(JSON.stringify(await p.evaluate(() => window.info))); await p.screenshot({ path: out }); await b.close();
})();
