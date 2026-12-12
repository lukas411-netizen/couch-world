// Checks the Studio's Dad tab: each group, a few changes, and (SAVE=1) saving him into the game and putting him back.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu'] }); const errors = [];
  const page = await b.newPage({ viewport: { width: +(process.env.W || 1400), height: +(process.env.H || 900) } });
  page.on('pageerror', (e) => errors.push('PAGE ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
  await page.addInitScript(`try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); if (!sessionStorage.getItem('once')) { localStorage.removeItem('cw.studio.draft.v1'); sessionStorage.setItem('once', '1'); } } catch {}`);
  await page.goto('http://localhost:5199/studio.html'); await page.waitForTimeout(2500);
  const built = async () => { await page.waitForTimeout(300); await page.waitForFunction(() => !window.__dad.busy, null, { timeout: 60000 }); await page.waitForTimeout(500); };
  const shot = async (n) => { await page.screenshot({ path: path.join(OUT, `dad-${n}.png`) }); console.log('shot', n); };
  const dial = async (label, frac) => { await page.evaluate(([label, frac]) => { const i = document.querySelector(`.dial input[aria-label="${label}"]`); i.value = String(+i.min + (+i.max - +i.min) * frac); i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); }, [label, frac]); await built(); };
  const tile = async (name) => { await page.locator('.tile', { hasText: name }).click(); await built(); };
  await page.locator('.tab', { hasText: 'Dad' }).click(); await built(); await shot('1-body');
  if (process.env.EXTREME) {
    for (const [g, list] of [['Body', ['Height', 'Build', 'Belly', 'Head', 'Arms and legs']], ['Face', ['Face', 'Jaw', 'Chin', 'Nose', 'Eyes', 'Eyes apart', 'Eyebrows', 'Eyebrow tilt', 'Smile', 'Rosy cheeks']], ['Hat', ['Size', 'Tilt', 'Sits', 'Turned']], ['Shirt', ['Length']], ['Jeans and socks', ['Jeans end']]])
      for (const f of [0, 1]) { await tile(g); for (const l of list) await dial(l, f); await shot(`x-${g.split(' ')[0]}-${f}`); await page.locator('text=Put Dad back how he was').click(); await built(); }
  } else {
    await dial('Belly', 1); await dial('Height', 0.2); await shot('2-body-changed');
    await tile('Face'); await dial('Nose', 0.9); await dial('Smile', 1); await shot('3-face');
    await tile('Hat'); await page.locator('.paint', { hasText: 'Hat' }).first().locator('.dot').nth(4).click(); await built(); await dial('Size', 0.9); await dial('Tilt', 0.2); await shot('4-hat');
    await tile('Shirt'); await page.locator('.paint', { hasText: 'Shirt' }).first().locator('.dot').nth(6).click(); await built(); await shot('5-shirt');
    await tile('Jeans and socks'); await dial('Jeans end', 0.8); await shot('6-legs');
    await page.locator('.tile', { hasText: 'Body' }).click(); await built(); await page.locator('#stagebar .btn', { hasText: 'Jump' }).click(); await page.waitForTimeout(500); await shot('7-jump');
  }
  if (process.env.SAVE) {
    await page.click('#save'); await page.waitForFunction(() => /Saved/.test(document.getElementById('status').textContent), null, { timeout: 90000 }); await page.waitForTimeout(6000);
    await page.locator('.tab', { hasText: 'Hassles' }).click(); await page.waitForTimeout(6000); await shot('8-in-game');
    console.log('tuning', fs.readFileSync(path.join(__dirname, '../../src/tuning.json'), 'utf8').replace(/\s+/g, ' '), 'glb', fs.statSync(path.join(__dirname, '../../public/cast/dad.glb')).size);
    await page.locator('.tab', { hasText: 'Dad' }).click(); await built(); await page.locator('text=Put Dad back how he was').click(); await built();
    await page.click('#save'); await page.waitForFunction(() => /Saved/.test(document.getElementById('status').textContent), null, { timeout: 90000 }); await page.waitForTimeout(3000);
    console.log('after put back: tuning', fs.readFileSync(path.join(__dirname, '../../src/tuning.json'), 'utf8').replace(/\s+/g, ' '), 'glb', fs.statSync(path.join(__dirname, '../../public/cast/dad.glb')).size);
  }
  console.log(JSON.stringify({ errors })); await b.close();
})();
