// level 4 plunger test: pictures. node tools/plunge/shot.cjs <out dir> [w h]
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/pl', w = +(process.argv[3] || 390), h = +(process.argv[4] || 844);
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); } catch (e) {}`;
const log = async (page) => console.log(JSON.stringify(await page.evaluate(() => window.__plunge.p.debug())));
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&plunge', { w, h, init: save, clock: true, dpr: 1, seed: 5 });
  await page.clock.runFor(3000);
  await page.evaluate(() => { document.getElementById('bossGo')?.remove(); window.__plunge.start(); });
  await page.clock.runFor(700);
  await page.screenshot({ path: out + '/1-ready.png' }); await log(page);
  await page.evaluate(() => { const p = window.__plunge.p; p.tapNow(); });
  await page.clock.runFor(120); await page.screenshot({ path: out + '/2-push.png' }); await log(page);
  await page.clock.runFor(280); await log(page);
  await page.evaluate(() => { window.__plunge.p.tapNow(); });
  await page.clock.runFor(50); await page.screenshot({ path: out + '/3-thrust.png' }); await log(page);
  await page.clock.runFor(60); await page.screenshot({ path: out + '/4-stick.png' }); await log(page);
  await page.clock.runFor(500); await page.screenshot({ path: out + '/5-hang.png' }); await log(page);
  await page.evaluate(() => { window.__plunge.p.auto = true; });
  for (let i = 0; i < 6; i++) { await page.clock.runFor(1000); await log(page); }
  await page.screenshot({ path: out + '/6-auto.png' });
  await page.evaluate(() => { window.__plunge.p.auto = false; });
  await page.clock.runFor(4000); await log(page); await page.screenshot({ path: out + '/7-over.png' });
  console.log(errors.slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
