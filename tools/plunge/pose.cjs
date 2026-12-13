// try hang poses close up: node tools/plunge/pose.cjs <out>
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/plp';
const V = JSON.parse(process.argv[3] || '[]');
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&plunge', { w: 390, h: 844, clock: true, dpr: 1, seed: 5 });
  await page.clock.runFor(2500);
  await page.evaluate(() => { document.getElementById('bossGo')?.remove(); window.__plunge.start(); document.querySelector('#pl .ready').style.display = 'none'; });
  for (let i = 0; i < V.length; i++) {
    await page.evaluate((o) => window.__plunge.p.tryPose(o), V[i]);
    await page.clock.runFor(100);
    await page.screenshot({ path: `${out}/p${i}.png`, clip: { x: 0, y: 120, width: 390, height: 480 } });
  }
  console.log(errors.slice(0, 4).join('\n') || 'ok'); await browser.close();
})();
