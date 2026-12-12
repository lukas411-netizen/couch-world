// plunger test 2 (phone screen): pictures + a bot run. node tools/plunge/phone.cjs <out>
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/ph', dpr = +(process.env.DPR || 1);
const log = async (page, n) => console.log(n, JSON.stringify(await page.evaluate(() => window.__phone.p.debug())));
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&phone', { w: 390, h: 844, clock: true, dpr, seed: +(process.env.SEED || 7) });
  await page.clock.runFor(2500);
  await page.evaluate(() => { document.getElementById('bossGo')?.remove(); window.__phone.start(); });
  await page.clock.runFor(700); await page.screenshot({ path: out + '/1-ready.png' }); await log(page, 1);
  await page.evaluate(() => { const p = window.__phone.p; p.flickNow(1.2, 1.0); });
  await page.clock.runFor(170); await page.screenshot({ path: out + '/2-jump.png' });
  await page.clock.runFor(200); await page.screenshot({ path: out + '/3-stuck.png' }); await log(page, 3);
  await page.evaluate(() => window.__phone.p.flickNow(0, 0)); await page.clock.runFor(260); await page.screenshot({ path: out + '/3b-pop.png' }); await log(page, 'pop'); await page.clock.runFor(400); await log(page, 'popped');
  await page.evaluate(() => { window.__phone.p.auto = true; });
  for (let i = 0; i < 9; i++) { await page.clock.runFor(1500); await log(page, 'bot'); if (i === 3) await page.screenshot({ path: out + '/4-busy.png' }); }
  await page.screenshot({ path: out + '/5-busy.png' });
  await page.evaluate(() => { window.__phone.p.auto = false; });
  for (let i = 0; i < 40; i++) { await page.clock.runFor(100); const d = await page.evaluate(() => window.__phone.p.debug()); if (d.phase === 'wiped') { await page.clock.runFor(180); await page.screenshot({ path: out + '/6-wiped.png' }); break; } if (d.phase === 'fall') { await page.screenshot({ path: out + '/6-fall.png' }); break; } }
  await page.clock.runFor(2500); await page.screenshot({ path: out + '/7-over.png' }); await log(page, 7);
  console.log(errors.slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
