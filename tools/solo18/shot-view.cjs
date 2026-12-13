// node tools/solo18/shot-view.cjs out.png "await window.dad('upper', 1, [60,140,240,380])"   (needs `npx vite --port 5174`)
const { chromium } = require('playwright');
(async () => {
  const [out, code] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] }); const p = await b.newPage({ viewport: { width: 1200, height: 520 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5174/tools/solo18/view.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  await p.evaluate('(async () => { ' + code + ' })()'); await p.screenshot({ path: out }); await b.close();
})();
