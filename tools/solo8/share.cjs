// round 8: the share picture. env DAILY=1 for today's couch, WHO
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs');
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init, clock: true });
  await page.clock.runFor(3000);
  await page.evaluate(([w, d]) => window.__game.play(w, d, true), [+(process.env.WHO || 0), !!process.env.DAILY]);
  await page.clock.runFor(+(process.env.MS || 14000));
  await page.evaluate(() => window.__r7.startSpit());
  for (let i = 0; i < 30; i++) { await page.clock.runFor(250); if (await page.evaluate(() => window.__game.state) === 'over') break; }
  const url = await page.evaluate(async () => (await window.__r8.shareCard()).toDataURL('image/png'));
  fs.writeFileSync(`/home/user/shots/share_card${process.env.DAILY ? '_d' : ''}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
})();
