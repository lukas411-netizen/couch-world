// A picture of the cheese stood in the boss arena.  GPU=1 PORT=5185 node tools/boss/cheese.cjs
const { open } = require('../couch-round/lib.cjs'); const path = require('path');
const OUT = path.join(__dirname, '../local/out/boss');
(async () => {
  const { browser, page, errors } = await open('?boss=2&nohint', { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}')}catch(e){}`, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(1200); await page.click('#bossGo'); await page.clock.runFor(900); await page.evaluate(() => window.__boss.begin()); await page.clock.runFor(1500);
  await page.evaluate((a) => { const f = window.__boss.fight; f.g.visible = false; f.shadow.visible = false; f.sayEl.style.display = 'none'; document.querySelectorAll('.bcard').forEach((e) => e.remove()); window.__ck = window.__cheese(a.x, a.sc); }, { x: +(process.env.X || 2.0), sc: +(process.env.SC || 1) });
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { window.__r21.B.x = -3.6; window.__r21.B.vx = 0; }); await page.clock.runFor(100); }
  await page.screenshot({ path: path.join(OUT, 'cheese.png'), clip: { x: 0, y: 330, width: 390, height: 460 } });
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
