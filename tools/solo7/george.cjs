// round 7: George falls in after you. env OUT
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'george', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init, clock: true });
  await page.clock.runFor(3000);
  await page.evaluate((w) => window.__game.play(w, false, true), +(process.env.WHO || 0));
  await page.clock.runFor(5000);
  await page.evaluate(() => { window.__r7.GEO.nextM = 0; window.__r6.H.nextM = 99999; });
  let at = 0;
  for (const ms of [400, 900, 1500, 2500, 4000, 6000, 9000, 12000, 15800, 16200, 16600, 17400]) {
    await page.clock.runFor(ms - at); at = ms;
    await page.screenshot({ path: `${D}/${String(ms).padStart(5, '0')}.png` });
    console.log(ms, JSON.stringify(await page.evaluate(() => ({ s: window.__game.state, g: window.__r7.GEO.st, p: window.__game.runBolts }))));
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 6x -geometry 300x650+2+2 -background '#222' ${D}.png`);
})();
