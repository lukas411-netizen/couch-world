// node tools/solo20/shot-view.cjs out.png "plat=a&flat=1&rows=9"   (VITE_SOLO=1 npx vite --port 5174)
const { chromium } = require('playwright');
(async () => {
  const [out, query] = process.argv.slice(2), rows = +(new URLSearchParams(query).get('rows') ?? 9);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] }); const p = await b.newPage({ viewport: { width: 1100, height: 110 + rows * 250 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5174/tools/solo20/view.html?' + query); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  await p.screenshot({ path: out }); await b.close(); console.log('ok', out);
})();
