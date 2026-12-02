const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const { execSync } = require('child_process'); const fs = require('fs'); const D = '/home/user/shots/catch'; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D);
(async () => {
  const init = `localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.shop.v1', JSON.stringify({ catch: 1 }));`;
  const { browser, page, errors } = await open('?nohint&nointro', { init });
  await page.waitForTimeout(3500);
  await page.evaluate(() => window.__game.play(0, false, true)); await page.waitForTimeout(4000);
  await page.evaluate(() => { const G = window.__game; G.B.y = G.camY - 9; G.B.vy = -10; });
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(160); await page.screenshot({ path: `${D}/${i}.png` }); }
  console.log(await page.evaluate(() => window.__game.state));
  await page.evaluate(() => { const G = window.__game; G.B.y = G.camY - 9; G.B.vy = -10; }); await page.waitForTimeout(800);
  console.log('second fall', await page.evaluate(() => window.__game.state), errors.join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 6x -geometry 260x563+2+2 ${D}.png`);
})();
