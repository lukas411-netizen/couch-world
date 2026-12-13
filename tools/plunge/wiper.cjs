// the wiper: warning, sweep, Dad wiped. node tools/plunge/wiper.cjs <out>
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/rd';
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 3 });
  await page.clock.runFor(2500);
  await page.evaluate(() => window.__phone.p.flickNow(-0.6, 1.6)); await page.clock.runFor(1500);
  await page.evaluate(() => { const p = window.__phone.p; p.wp.next = 0; }); await page.clock.runFor(600);
  await page.screenshot({ path: out + '/w1-warn.png' });
  await page.evaluate(() => window.__phone.p.flickNow(0.4, 0.3)); await page.clock.runFor(620);
  await page.screenshot({ path: out + '/w2-sweep.png' }); console.log(JSON.stringify(await page.evaluate(() => window.__phone.p.debug())));
  await page.clock.runFor(250); await page.screenshot({ path: out + '/w3-wiped.png' }); console.log(JSON.stringify(await page.evaluate(() => window.__phone.p.debug())));
  console.log(errors.slice(0, 4).join('\n') || 'ok'); await browser.close();
})();
