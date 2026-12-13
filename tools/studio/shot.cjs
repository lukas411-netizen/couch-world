// Studio check: opens the Studio with the real graphics card, starts a climb, changes the bill, saves, and takes pictures.
// Start the Studio first (Couch World Studio.bat, or VITE_SOLO=1 npx vite --port 5199), then: node tools/studio/shot.cjs
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const PORT = process.env.PORT || 5199, W = +(process.env.W || 1400), H = +(process.env.H || 900);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: W < 600 ? 2 : 1, hasTouch: W < 600 });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)); }); page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.addInitScript(`try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.removeItem('cw.studio.draft.v1'); if ('SEATS' in window === false) localStorage.setItem('cw.studio.seats', ${JSON.stringify(process.env.SEATS || '')}); } catch (e) {}`);
  await page.goto(`http://localhost:${PORT}/studio.html`);
  const game = () => page.frames().find((f) => f.url().includes('keira.html'));
  await page.waitForFunction(() => !!document.getElementById('game').contentWindow.__game, null, { timeout: 120000 });
  await wait(1500);
  await game().evaluate(() => window.__game.play(+(new URLSearchParams(location.search).get('who') || 4)));
  await wait(5000);
  for (let i = 0; i < 6 && (await game().evaluate(() => window.__game.state)) !== 'play'; i++) { const b = await page.locator('#game').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.6); await wait(1200); }
  const state = await game().evaluate(() => window.__game.state);
  const spawn = async () => { await page.click('#stagebar .go'); return 'sent'; };
  console.log('state', state, 'spawn', await spawn());
  await wait(700);
  await page.screenshot({ path: path.join(OUT, `studio-1-before-${W}.png`) });
  if (process.env.STEP !== '1') {
    // change the bill through the real controls
    const setRange = async (label, v) => page.evaluate(([label, v]) => { const row = [...document.querySelectorAll('.row')].find((r) => r.querySelector('label')?.textContent === label); const i = row.querySelector('input'); i.value = String(v); i.dispatchEvent(new Event('input', { bubbles: true })); }, [label, v]);
    await setRange('Top word', 'PAY'); await setRange('Bottom word', 'UP!'); await setRange('Writing size', 1.25); await setRange('Writing tilt', 0.18); await setRange('Stamp colour', '#2f7fe0'); await setRange('Size', 1.1); await setRange('Writing left / right', 0.04);
    // pick a part by tapping the picture (an eye, top left of the envelope) and colour it
    const box = await page.locator('#look').boundingBox();
    await page.mouse.click(box.x + box.width * 0.47, box.y + box.height * 0.39); await wait(300);
    console.log('picked', await page.evaluate(() => [...document.querySelectorAll('.card h3')].map((h) => h.textContent)));
    console.log('spawn2', await spawn()); await wait(900);
    await page.screenshot({ path: path.join(OUT, `studio-2-after-${W}.png`) });
    await page.locator('#look').screenshot({ path: path.join(OUT, `studio-2-look-${W}.png`) });
    if (process.env.SAVE) { await page.click('#save'); await wait(800); console.log('status', await page.textContent('#status')); }
    console.log('tune', JSON.stringify(await page.evaluate(() => window.__studio.tune)));
  }
  console.log(JSON.stringify({ errors: errors.slice(0, 8) }));
  await browser.close();
})();
