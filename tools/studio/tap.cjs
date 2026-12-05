// Checks "Tap to change": tapping Dad in the game opens the Dad tab; a sent-in hassle is found under a tap.
const { chromium } = require('playwright'); const path = require('path'); const OUT = path.join(__dirname, 'out');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu'] }); const errors = [];
  const page = await b.newPage({ viewport: { width: 1400, height: 900 } }); page.on('pageerror', (e) => errors.push('PAGE ' + e.message));
  await page.addInitScript(`try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); if (!sessionStorage.getItem('once')) { localStorage.removeItem('cw.studio.draft.v1'); sessionStorage.setItem('once', '1'); } } catch {}`);
  await page.goto('http://localhost:5199/studio.html'); await page.waitForTimeout(7000);
  const game = () => page.frames().find((f) => /keira\.html/.test(f.url()));
  const scan = () => game().evaluate(() => { const out = {}; for (let y = 0.95; y >= -0.95; y -= 0.1) for (let x = -0.9; x <= 0.9; x += 0.15) { const h = window.__pick(x, y); if (h) (out[h.kind + ':' + h.id] ??= []).push([+x.toFixed(2), +y.toFixed(2)]); } return out; });
  const title = await scan(); console.log('on the title screen:', Object.entries(title).map(([k, v]) => k + ' x' + v.length).join(', '));
  const dadAt = title['who:Dad']?.[Math.floor((title['who:Dad']?.length ?? 0) / 2)]; if (!dadAt) throw new Error('Dad not found');
  await page.locator('#stagebar .btn', { hasText: 'Tap to change' }).click(); await page.screenshot({ path: path.join(OUT, 'tap-1-on.png') });
  const bb = await page.locator('#tapper').boundingBox(); await page.mouse.click(bb.x + (dadAt[0] + 1) / 2 * bb.width, bb.y + (1 - dadAt[1]) / 2 * bb.height); await page.waitForTimeout(1500);
  console.log('after tapping Dad, tab is:', await page.locator('.tab.on').textContent());
  await page.locator('.tab', { hasText: 'Hassles' }).click(); await page.waitForTimeout(500);
  for (let i = 0; i < 14 && (await game().evaluate(() => window.__game.state)) !== 'play'; i++) { const f = await page.locator('#game').boundingBox(); await page.mouse.click(f.x + f.width / 2, f.y + f.height * (i % 2 ? 0.6 : 0.92)); await page.waitForTimeout(1200); }
  await page.waitForTimeout(1500); const fl = await game().evaluate(() => window.__r20.LIFE.find((d) => d.mode === 'float' || d.mode === 'hang').id); console.log('sending in', fl); await page.evaluate((id) => window.__studio.pick(id), fl); await page.locator('#stagebar .btn', { hasText: 'Send in' }).click(); await page.waitForTimeout(1100);
  console.log('state', await game().evaluate(() => window.__game.state)); await page.screenshot({ path: path.join(OUT, 'tap-2-play.png') });
  const play = await scan(); console.log('in play:', Object.entries(play).map(([k, v]) => k + ' x' + v.length).join(', '));
  console.log(JSON.stringify({ errors })); await b.close();
})();
