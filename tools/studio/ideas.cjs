// Checks the Studio's Ideas tab: a game photo, a Dad photo, a note, a drawn line, and Send to Claude (writes ideas/<day>-<n>/).
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const OUT = path.join(__dirname, 'out');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu'] }); const errors = [];
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }); const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('PAGE ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
  await page.addInitScript(`try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); if (!sessionStorage.getItem('once')) { localStorage.removeItem('cw.studio.draft.v1'); localStorage.removeItem('cw.studio.ideas.v1'); sessionStorage.setItem('once', '1'); } } catch {}`);
  await page.goto('http://localhost:5199/studio.html'); await page.waitForTimeout(7000);
  await page.locator('#stagebar .btn', { hasText: 'Photo to idea board' }).click(); await page.waitForTimeout(400);
  await page.locator('.tab', { hasText: 'Dad' }).click(); await page.waitForTimeout(400); await page.waitForFunction(() => !window.__dad.busy, null, { timeout: 60000 }); await page.waitForTimeout(800);
  await page.locator('.tab', { hasText: 'Ideas' }).click(); await page.waitForTimeout(500);
  await page.locator('.tile', { hasText: 'Dad photo' }).click(); await page.waitForTimeout(500);
  const bb = await page.locator('#ideaboard').boundingBox(); const at = (fx, fy) => [bb.x + bb.width * fx, bb.y + bb.height * fy];
  let [x, y] = at(0.2, 0.5); await page.mouse.move(x, y); await page.mouse.down(); [x, y] = at(0.48, 0.5); await page.mouse.move(x, y, { steps: 6 }); await page.mouse.up();   // drag the top photo (Dad) to the right
  await page.locator('.tile', { hasText: 'Note' }).click(); await page.keyboard.type('Make the hat huge and have it fall off when he lands'); await page.waitForTimeout(200);
  await page.locator('.tile', { hasText: 'Draw' }).click(); [x, y] = at(0.62, 0.3); await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; await page.mouse.move(bb.x + bb.width * (0.55 + 0.07 * Math.cos(a)), bb.y + bb.height * (0.3 + 0.12 * Math.sin(a))); } await page.mouse.up();
  await page.fill('.ideatext', 'Test idea from the check script'); await page.screenshot({ path: path.join(OUT, 'ideas-1.png') });
  await page.locator('.sendbig').click(); await page.waitForTimeout(2500);
  const root = path.join(__dirname, '../../ideas'), last = fs.readdirSync(root).sort().pop();
  console.log('idea', last, fs.readdirSync(path.join(root, last)).join(','), fs.readFileSync(path.join(root, last, 'idea.txt'), 'utf8').replace(/\n/g, ' / '));
  fs.copyFileSync(path.join(root, last, 'board.png'), path.join(OUT, 'ideas-2-board.png')); fs.rmSync(path.join(root, last), { recursive: true });
  await page.screenshot({ path: path.join(OUT, 'ideas-3-sent.png') });
  console.log(JSON.stringify({ errors })); await b.close();
})();
