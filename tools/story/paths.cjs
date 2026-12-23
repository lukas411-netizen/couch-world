// node tools/story/paths.cjs <out.png> [gas] : a floor plan of everything solid (red) so doorways and walking paths can be checked for things in the way.
const { chromium } = require('playwright');
(async () => {
  const [out = '/tmp/paths.png', at = ''] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1500, height: 420 } });
  await page.goto(`http://localhost:${process.env.PORT || 5183}/story.html?manual&f=intro${at ? '&at=' + at : ''}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  await page.evaluate(() => { __story.step(0.05, 4); const E = __story.E, d = E.def, S = 1480 / (d.x1 - d.x0 + 2), c = document.createElement('canvas'); c.width = 1500; c.height = 420; c.style.cssText = 'position:fixed;left:0;top:0;z-index:999;background:#fff'; document.body.appendChild(c);
    const g = c.getContext('2d'), X = (x) => (x - d.x0 + 1) * S, Z = (z) => (z - d.z0 + 1) * S; g.fillStyle = '#e8f0e0'; g.fillRect(X(d.x0), Z(d.z0), (d.x1 - d.x0) * S, (d.z1 - d.z0) * S);
    // walkable cells by the game's own test: green dot = Dad can stand there
    for (let x = d.x0; x <= d.x1; x += 0.2) for (let z = d.z0; z <= d.z1; z += 0.2) { g.fillStyle = E.hit(x, z) ? '#e2553f' : '#9fd49a'; g.fillRect(X(x) - 2, Z(z) - 2, 4, 4); }
    g.fillStyle = '#1d2a4d'; g.font = '11px sans-serif'; for (const it of E.its) { if (it.x === undefined) continue; g.fillText(it.id, X(it.x) - 10, Z(it.z)); }
    for (let x = Math.ceil(d.x0); x <= d.x1; x += 1) g.fillText(String(x), X(x), 12); });
  await page.screenshot({ path: out }); await browser.close();
})();
