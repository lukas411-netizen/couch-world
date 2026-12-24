// node tools/story/shot.cjs <out.png> [query] [js to run in the page before the shot] [w] [h]
// STORY MODE pictures. The page runs with ?manual (no draw loop): the script steps the clock by hand with __story.step(dt, n).
// Needs vite dev on PORT (default 5183).
const { chromium } = require('playwright');
(async () => {
  const [out = '/tmp/story.png', q = '', js = '', w = '390', h = '844'] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR || 2) });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${process.env.PORT || 5183}/story.html?manual&dpr=2&${q}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  for (const part of (js || '__story.step(0.05, 4)').split(';;')) { const r = await page.evaluate(part); if (r !== undefined && r !== null) console.log(JSON.stringify(r)); await page.waitForTimeout(+(process.env.WAIT || 150)); }
  await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { a.pause(); } }));
  await page.screenshot({ path: out, type: out.endsWith('.jpg') ? 'jpeg' : 'png', quality: out.endsWith('.jpg') ? 88 : undefined });
  if (errors.length) console.log('errors', errors.slice(0, 6)); await browser.close();
})();
