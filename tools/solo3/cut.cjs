// close-up of the fork and spoon, frozen: node cut.cjs name
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const N = process.argv[2] || 'cut';
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro', { w: 390, h: 844, dpr: 2, init });
  await page.waitForTimeout(2500); await page.evaluate(() => window.__game.play(0, false, true));
  await page.waitForTimeout(600);
  await page.evaluate(() => { const G = window.__game, L = G.level, B = G.B; L.reset(1.2); L.topY = 1e9;
    L.add('normal', 0, 2, 3); L.add('fork', 3.2, 5.6, 1.7, 'fork', 1); L.add('fork', -3.2, 8.6, 1.7, 'fork', -1); L.add('spoon', -1.2, 5.2, 1.05, 'spoon', 1);
    B.x = 0; B.y = 2.2; B.vy = 3; });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `/home/user/shots/${N}.png` });
  console.log(errors.join('\n'));
  await browser.close();
})();
