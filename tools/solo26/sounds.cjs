// round 33: every hassle's default sound plays without an error.   GPU=1 PORT=4173 node tools/solo26/sounds.cjs
const { open } = require('../couch-round/lib.cjs');
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 390, h: 844, clock: true, dpr: 1 });
  await page.clock.runFor(1500); await page.mouse.click(195, 400);
  const r = await page.evaluate(() => { const a = window.__r21.audio; return ['sock', 'trex', 'cookie', 'phone', 'garbage', 'vacuum', 'alarm', 'chirper', 'dishes', 'engine'].map((id) => { try { a.life(id, 1); return id + ':' + a.pickOf(id); } catch (e) { return id + ' FAILED ' + e; } }); });
  console.log(r.join(' '), errors.length ? errors : 'no errors'); await browser.close();
})();
