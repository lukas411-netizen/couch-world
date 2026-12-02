// the way out: warp to just under 1105 m and watch the outro and the recap. env WHO
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const WHO = +(process.env.WHO || 0), D = `/home/user/shots/outro${WHO}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.floors.v1', '[40,3,5,3,5,1,5,1,3,95]'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 390, h: 844, init });
  await page.waitForTimeout(2500); await page.evaluate((w) => window.__game.play(w, false, true), WHO); await page.waitForTimeout(1500);
  await page.evaluate(() => { const G = window.__game; const y = 1103 / 2; G.level.add('normal', 0, y - 0.4, 6); G.B.x = 0; G.B.y = y; G.B.vy = 15; });
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(450); await page.screenshot({ path: `${D}/${String(i).padStart(2, '0')}.png` }); }
  console.log(await page.evaluate('__game.state'));
  await page.evaluate(`document.querySelector('#again')?.click()`); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${D}/zz.png` });
  console.log(await page.evaluate('__game.state'), errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 7x -geometry 220x476+2+2 -background '#222' ${D}.png`);
})();
