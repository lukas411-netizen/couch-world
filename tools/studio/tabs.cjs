// Studio check, part two: the Sounds and Jump feel tabs. Start the Studio first, then: node tools/studio/tabs.cjs
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const PORT = process.env.PORT || 5199; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  await page.addInitScript(`try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.removeItem('cw.studio.draft.v1'); localStorage.removeItem('sfxpicks.v1'); localStorage.removeItem('cw.sfxpicks.v1'); } catch (e) {}`);
  await page.goto(`http://localhost:${PORT}/studio.html`);
  const game = () => page.frames().find((f) => f.url().includes('keira.html'));
  await page.waitForFunction(() => !!document.getElementById('game').contentWindow.__game, null, { timeout: 120000 });
  await wait(1000); await game().evaluate(() => window.__game.play(4)); await wait(5000);
  for (let i = 0; i < 6 && (await game().evaluate(() => window.__game.state)) !== 'play'; i++) { const b = await page.locator('#game').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.6); await wait(1200); }
  const setRange = async (label, v) => page.evaluate(([label, v]) => { const row = [...document.querySelectorAll('.row')].find((r) => r.querySelector('label')?.textContent === label); const i = row.querySelector('input,select'); i.value = String(v); i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [label, v]);
  await page.locator('.tab', { hasText: 'Sounds' }).click(); await wait(300);
  // play every sound once, in every group, to catch any that break
  const cats = await page.locator('#panel .chip').count(); let played = 0;
  for (let c = 0; c < cats; c++) { await page.locator('#panel .chip').nth(c).click(); const n = await page.locator('#soundList .card h3 .go').count(); for (let i = 0; i < n; i++) { await page.locator('#soundList .card h3 .go').nth(i).click(); played++; await wait(30); } }
  console.log('played', played, 'groups in', cats, 'categories');
  await page.locator('#panel .chip', { hasText: 'Hassles' }).click(); await page.locator('#soundList .card', { hasText: 'The bill' }).locator('text=Change').click(); await page.click('text=Ka-ching'); await setRange('Loudness', 1.4); await wait(300);
  await page.locator('#panel .chip', { hasText: 'Seats' }).click(); await page.locator('#soundList .card', { hasText: 'Spring' }).first().locator('text=Change').click(); await setRange('Swap for', 'Kazoo'); await setRange('Style', 'echo'); await setRange('Pitch', 1.2); await wait(500);
  await page.screenshot({ path: path.join(OUT, 'studio-3-sounds.png') });
  console.log('game sound', JSON.stringify(await game().evaluate(() => { const a = window.__game.audio; a.unlock(); a.spring(); a.click(); a.boing(1.1); a.life('bill', 0.6); a.snore(); return [window.__tune.get().sounds, a.pickOf('bill'), a.ctx.state]; })));
  await page.locator('.tab', { hasText: 'Jump feel' }).click(); await wait(900);
  await page.click('text=Floaty'); await wait(200); await setRange('Sideways speed', 1.3); await setRange('Grip', 0.6); await wait(400);
  await page.screenshot({ path: path.join(OUT, 'studio-4-jump.png') });
  console.log('game feel', JSON.stringify(await game().evaluate(() => window.__r21.feel)));
  console.log('tune', JSON.stringify(await page.evaluate(() => window.__studio.tune)));
  console.log(JSON.stringify({ errors: errors.slice(0, 8) }));
  await browser.close();
})();
