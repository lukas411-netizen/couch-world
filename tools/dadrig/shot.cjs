// node tools/dadrig/shot.cjs out.png /path/dad.glb "setup js" "setup js" ... : CastHeroes side by side (needs vite on 5174)
const { chromium } = require('playwright');
(async () => {
  const [out, file, ...setups] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1600, height: 700 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text()); });
  await p.goto('http://localhost:5174/tools/dadrig/index.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  console.log(await p.evaluate(([f, s]) => window.show(f, s), [file, setups])); await p.screenshot({ path: out }); await b.close();
})();
