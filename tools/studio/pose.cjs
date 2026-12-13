// Checks Dad's posture dials one at a time (a strip of small pictures), then all together in the game.
const { chromium } = require('playwright'); const path = require('path'); const OUT = path.join(__dirname, 'out');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu'] }); const errors = [];
  const page = await b.newPage({ viewport: { width: 1000, height: 760 } });
  page.on('pageerror', (e) => errors.push('PAGE ' + e.message));
  await page.addInitScript(`try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); if (!sessionStorage.getItem('once')) { localStorage.removeItem('cw.studio.draft.v1'); sessionStorage.setItem('once', '1'); } } catch {}`);
  await page.goto('http://localhost:5199/studio.html'); await page.waitForTimeout(2500);
  await page.locator('.tab', { hasText: 'Dad' }).click(); await page.waitForTimeout(400); await page.waitForFunction(() => !window.__dad.busy, null, { timeout: 60000 });
  await page.locator('.tile', { hasText: 'Pose' }).click(); await page.waitForTimeout(900);
  const labels = await page.locator('.dial input').evaluateAll((l) => l.map((i) => i.getAttribute('aria-label')));
  const box = await page.locator('#dadLook').boundingBox(); const clip = { x: box.x + box.width / 2 - 170, y: box.y + 40, width: 340, height: box.height - 60 };
  for (const [n, l] of labels.entries()) for (const f of (process.env.BOTH ? [0, 1] : [1])) {
    await page.evaluate(([l, f]) => { for (const i of document.querySelectorAll('.dial input')) { const on = i.getAttribute('aria-label') === l; const v = on ? +i.min + (+i.max - +i.min) * f : 0; if (+i.value !== v) { i.value = String(v); i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); } } }, [l, f]);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `pose-${n}-${f}.png`), clip }); }
  console.log(labels.join(' | '), JSON.stringify({ errors })); await b.close();
})();
