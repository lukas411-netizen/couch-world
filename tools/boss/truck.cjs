// A picture of the truck stood in the boss arena.  GPU=1 PORT=5185 node tools/boss/truck.cjs
const { open } = require('../couch-round/lib.cjs'); const path = require('path');
const OUT = path.join(__dirname, '../local/out/boss');
(async () => {
  const { browser, page, errors } = await open('?boss=2&nohint', { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}')}catch(e){}`, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(1200); await page.click('#bossGo'); await page.clock.runFor(900); await page.evaluate(() => window.__boss.begin()); await page.clock.runFor(1500);
  await page.evaluate(() => { const f = window.__boss.fight; f.g.visible = false; f.shadow.visible = false; f.sayEl.style.display = 'none'; document.querySelectorAll('.bcard').forEach((e) => e.remove()); window.__r21.B.x = -3.9; window.__tk = window.__truck(1.0, +(new URLSearchParams(location.search).get('open') || 0)); });
  await page.clock.runFor(300); await page.evaluate(() => { window.__r21.B.x = -3.9; }); await page.clock.runFor(60);
  await page.screenshot({ path: path.join(OUT, 'truck.png') });
  await page.evaluate(() => { window.__tk.hood.rotation.z = -0.95; window.__tk.engine.visible = true; }); await page.clock.runFor(60); await page.screenshot({ path: path.join(OUT, 'truck-open.png') });
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
