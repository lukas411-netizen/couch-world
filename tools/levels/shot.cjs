// node tools/levels/shot.cjs out.png "await window.lineup()" [w] [h] [dpr]   (needs `npx vite --port 5174`)
const { chromium } = require('playwright');
(async () => {
  const [out, code, w = 1200, h = 520, dpr = 1] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text()); });
  await p.goto('http://localhost:5174/tools/levels/view.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  await p.evaluate('(async () => { ' + code + ' })()'); await p.screenshot({ path: out }); await b.close();
})();
