// The Big Clog: fly the bot to 30 without drawing, then picture the drain and the win card. node tools/flap/win.cjs <out>
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/flw';
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&flap', { w: 390, h: 844, clock: true, dpr: 1, seed: 5 });
  await page.clock.runFor(2000);
  await page.evaluate(() => { document.getElementById('bossGo')?.remove(); window.__flap.start(); const f = window.__flap.f; f.render(); f.auto = true; f.tapNow(); let t = 0; while (t < 120 && f.debug().score < 6) { f.update(1 / 60); t += 1 / 60; } });
  await page.clock.runFor(300); await page.screenshot({ path: out + '/w0-mid.png' });
  await page.evaluate(() => { const f = window.__flap.f; let t = 0; while (t < 120 && f.debug().phase === 'fly') { f.update(1 / 60); t += 1 / 60; } });
  for (const [i, ms] of [[1, 500], [2, 900], [3, 1200], [4, 1500]]) { await page.clock.runFor(ms); await page.screenshot({ path: `${out}/w${i}.png` }); }
  console.log(JSON.stringify(await page.evaluate(() => window.__flap.f.debug().phase)));
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
