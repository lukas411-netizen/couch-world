// Studio check: the Moves tab. node tools/studio/moves.cjs  (env CLIPS="idle,fall" picks which to picture, SET=1 the second set)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const PORT = process.env.PORT || 5199; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message)); page.on('console', (m) => { if (m.type() === 'warning' && m.text().includes('moves')) errors.push(m.text().slice(0, 300)); });
  await page.goto(`http://localhost:${PORT}/studio.html`);
  await page.locator('.tab', { hasText: 'Moves' }).click(); await page.waitForFunction(() => window.__moves.sets.length > 0, null, { timeout: 60000 }); await wait(1500);
  console.log(JSON.stringify(await page.evaluate(() => window.__moves.sets.map((s) => [s.name, s.clips.map((c) => c.name)]))));
  await page.screenshot({ path: path.join(OUT, 'studio-5-moves.png') });
  const want = (process.env.CLIPS || '').split(',').filter(Boolean);
  for (const name of want) { await page.evaluate((n) => { const b = [...document.querySelectorAll('#panel .opts .btn')].filter((x) => x.textContent === n.replace(/_/g, ' ')).pop(); b && b.click(); }, name); for (const t of [400, 900]) { await wait(t === 400 ? 400 : 500); await page.locator('#moveLook').screenshot({ path: path.join(OUT, `move-${name.replace(/\W+/g, '_')}-${t}.png`) }); } }
  console.log(JSON.stringify({ errors: errors.slice(0, 8) }));
  await browser.close();
})();
