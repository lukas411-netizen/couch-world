// Dad bouncing on a plain seat, frames around him
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const D = '/home/user/shots/dad'; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 390, h: 844, dpr: 2, init, clock: true, seed: 3 });
  await page.clock.runFor(2500); await page.evaluate(() => window.__game.play(4, false, true)); await page.clock.runFor(600);
  await page.evaluate(() => { const G = window.__game, L = G.level, B = G.B; L.reset(1.2); L.topY = 1e9; L.add('normal', 0, 2, 3.5); B.x = 0; B.y = 2.2; B.vy = 10; });
  for (let i = 0; i < 14; i++) { await page.clock.runFor(70); await page.screenshot({ path: `${D}/${String(i).padStart(2, '0')}.png`, clip: { x: 95, y: 330, width: 200, height: 300 } }); }
  console.log(errors.join('\n') || 'no errors'); await browser.close();
  execSync(`montage ${D}/*.png -tile 7x -geometry 200x300+2+2 -background '#222' ${D}.png`);
})();
