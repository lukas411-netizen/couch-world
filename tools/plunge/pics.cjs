// pictures for Luke: node tools/plunge/pics.cjs <out>
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/plq', dpr = +(process.env.DPR || 2);
const log = async (page, n) => console.log(n, JSON.stringify(await page.evaluate(() => window.__plunge.p.debug())));
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&plunge', { w: 390, h: 844, clock: true, dpr, seed: 11 });
  await page.clock.runFor(2500);
  await page.evaluate(() => { document.getElementById('bossGo')?.remove(); window.__plunge.start(); });
  await page.clock.runFor(900); await page.screenshot({ path: out + '/a-ready.png' });
  // let the bot play a while
  await page.evaluate(() => { const p = window.__plunge.p; p.tapNow(); p.auto = true; });
  await page.clock.runFor(2600);
  // wait till he is in the air, then take over: plunge by hand
  await page.evaluate(() => { window.__plunge.p.auto = false; });
  const until = async (f) => { for (let i = 0; i < 80; i++) { if (await page.evaluate(f)) return; await page.clock.runFor(25); } };
  await until(() => window.__plunge.p.debug().phase === 'hang');
  await page.clock.runFor(200); await page.evaluate(() => window.__plunge.p.tapNow());
  await until(() => { const d = window.__plunge.p.debug(); const p = window.__plunge.p; return d.phase === 'air' && d.vy < -1 && p.cool <= 0 && !p.onFrame(d.x + Math.sin(0.52) * 2.15); });
  await page.evaluate(() => { window.__plunge.p.forceSmoosh = true; window.__plunge.p.tapNow(); }); await log(page, 'tap'); console.log(await page.evaluate(() => { const p = window.__plunge.p; return [p.cool, p.active, p.phase]; })); await page.clock.runFor(55);
  await page.screenshot({ path: out + '/b-incoming.png' }); await log(page, 'b');
  await page.clock.runFor(170); await page.screenshot({ path: out + '/c-smoosh.png' }); await log(page, 'c');
  await page.evaluate(() => { window.__plunge.p.forceSmoosh = false; });
  await page.clock.runFor(750); await page.screenshot({ path: out + '/d-hang.png' }); await log(page, 'd');
  await page.clock.runFor(4000); await page.screenshot({ path: out + '/e-lawn.png' }); await log(page, 'e');
  console.log(errors.slice(0, 4).join('\n') || 'ok'); await browser.close();
})();
