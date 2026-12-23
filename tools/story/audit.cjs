// node tools/story/audit.cjs <outdir> [gas]  : layout check. For each stretch of the place, a picture from the front (the player's side, lower and
// closer than the game camera) and one from straight above, so you can see which way every object faces. Needs vite dev on PORT (default 5183).
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [out = '/tmp/audit', at = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const xs = (process.env.XS || (at ? '-9,-5,-1,3,7,11' : '-8,-5,-1,2,6,10,13,19')).split(',').map(Number);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 700, height: 500 }, deviceScaleFactor: 1 });
  await page.goto(`http://localhost:${process.env.PORT || 5183}/story.html?manual&f=intro${at ? '&at=' + at : ''}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  await page.evaluate(() => { __story.step(0.05, 10); document.querySelector('#ui').style.display = 'none'; });
  for (const x of xs) for (const v of ['front', 'top']) {
    await page.evaluate(([x, v]) => { const E = __story.E, c = E.cam; c.aspect = 700 / 500; c.fov = 40; c.updateProjectionMatrix(); E.renderer.setSize(700, 500, false);
      if (v === 'front') { c.position.set(x, 3.2, 7.5); c.lookAt(x, 0.9, -1.5); } else { c.position.set(x, 12, 0.01); c.lookAt(x, 0, 0); }
      E.sun.target.position.set(x, 0, 0); E.sun.position.set(x + 4, 10, 6); E.renderer.render(E.scene, c); }, [x, v]);
    await page.screenshot({ path: `${out}/${at || 'house'}_${x}_${v}.jpg`, type: 'jpeg', quality: 85 });
  }
  await browser.close();
})();
