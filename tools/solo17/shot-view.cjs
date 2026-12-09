const { chromium } = require('playwright');
(async () => {
  const [out, code] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] }); const p = await b.newPage({ viewport: { width: 900, height: 600 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5174/tools/solo17/view.html'); await p.waitForFunction(() => window.setup, null, { timeout: 60000 });
  await p.evaluate(code); await p.screenshot({ path: out }); await b.close();
})();
