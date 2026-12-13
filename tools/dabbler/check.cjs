// node tools/dabbler/check.cjs : the loading screen on plunger.html, on a phone and a laptop, then the game behind it
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [n, w, h] of [['phone', 390, 844], ['laptop', 1280, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: n === 'phone' ? 2 : 1 });
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const t0 = Date.now(); await p.goto('http://localhost:' + (process.env.PORT || 4173) + '/plunger.html');
    await p.waitForTimeout(1200); await p.screenshot({ path: `out/check-${n}-1.png` });
    await p.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 120000 });
    console.log(n, 'loading gone after', (Date.now() - t0) / 1000, 's', errs.join(' | '));
    await p.waitForTimeout(500); await p.screenshot({ path: `out/check-${n}-2.png` });
    await p.close();
  }
  await b.close();
})();
