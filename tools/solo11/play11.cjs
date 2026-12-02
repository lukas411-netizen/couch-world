const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const D = '/home/user/shots/r11/play'; require('fs').mkdirSync(D, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all&skill=0.6', { w: 390, h: 844, dpr: 1, init: `localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 400, owned: [], skin: '', muted: true }));` });
  await page.waitForTimeout(3000);
  await page.evaluate(() => window.__game.play(1, false, true));
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(2500); await page.screenshot({ path: `${D}/${i}.png` }); }
  console.log(errors.join('\n') || 'ok');
  await browser.close();
})();
