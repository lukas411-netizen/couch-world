// node tools/plunge/face14.cjs <out.png> ['[[px,py],...]'] [query] : Dad's head flat from the front; with pixel spots, prints where each one is on the model (needs vite on 5174)
const { chromium } = require('playwright');
(async () => {
  const [out, pts, extra = ''] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 800, height: 800 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5174/tools/plunge/face14.html?' + extra); await p.waitForFunction(() => window.ready, null, { timeout: 180000 });
  console.log(JSON.stringify(await p.evaluate(() => window.info)), await p.evaluate(() => window.unit()));
  if (pts && pts !== '-') console.log(JSON.stringify(await p.evaluate((q) => window.pick(q), JSON.parse(pts))));
  await p.screenshot({ path: out }); await b.close();
})();
