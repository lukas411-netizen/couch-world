// round 12: no pillow catch (old save with Caught You! level 3 and a kinder start), and the pause card's tilt row
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    localStorage.setItem('cw.shop.v1', JSON.stringify({ catch: 3, spring: 1 })); localStorage.setItem('cw.warm.v1', '5'); localStorage.setItem('cw.pennies.v1', '500'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&all&tiltrow', { w: 390, h: 844, init, dpr: 2 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.__game.play(0, false, true));
  await page.waitForTimeout(800);
  await page.evaluate(() => { const g = window.__game; g.B.y = g.camY - 30; g.B.vy = -20; });
  await page.waitForTimeout(1500);
  console.log('after a fall with Caught You! 3 and a kind start:', await page.evaluate(() => window.__game.state), await page.evaluate(() => document.body.innerText.includes('CAUGHT YOU')) ? 'CAUGHT' : 'no pillow');
  await page.evaluate(() => { const g = window.__game; if (g.state !== 'over') g.gameOver(); });
  await page.waitForTimeout(500);
  // pause card
  await page.goto(page.url()); await page.waitForFunction(() => !!window.__game); await page.waitForTimeout(2500);
  await page.evaluate(() => window.__game.play(4, false, true)); await page.waitForTimeout(1200);
  await page.click('#pauseBtn'); await page.waitForTimeout(400);
  await page.click('#tiltRow button:nth-child(3)'); await page.waitForTimeout(200);
  console.log('saved feel', await page.evaluate(() => localStorage.getItem('tiltfeel.v1')));
  await page.screenshot({ path: '/home/user/shots/r12-pause.png' });
  console.log(errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
})();
