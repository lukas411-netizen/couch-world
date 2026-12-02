const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const D = '/home/user/shots/r11/talk'; require('fs').mkdirSync(D, { recursive: true });
(async () => {
  const who = +(process.env.WHO || 0);
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all&skill=0.05', { w: 390, h: 844, dpr: 1, init: `localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 400, owned: [], skin: '', muted: true }));` });
  await page.waitForTimeout(3000);
  const r = await page.evaluate((w) => { window.__game.play(w, false, true); return window.__r9.sim(60); }, who);
  console.log(JSON.stringify(r).slice(0, 120));
  for (let i = 0; i < 16; i++) { await page.waitForTimeout(700); await page.screenshot({ path: `${D}/${who}-${String(i).padStart(2, '0')}.png` }); }
  console.log(errors.join('\n') || 'ok');
  await browser.close();
})();
