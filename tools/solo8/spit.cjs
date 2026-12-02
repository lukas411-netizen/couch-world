// round 7: a fall. Frames of being spat back out onto the couch, then the ticket. env WHO, OUT, W, H
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'spit', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: +(process.env.W || 390), h: +(process.env.H || 844), init, clock: true });
  await page.clock.runFor(3000);
  await page.evaluate((w) => window.__game.play(w, false, true), +(process.env.WHO || 0));
  await page.clock.runFor(5000);
  await page.evaluate(() => window.__r7.startSpit());
  let at = 0;
  for (const ms of [1000, 1240, 1320, 1400, 1480, 1560, 1640, 1720, 1850, 2000, 2200, 2400, 3400]) {
    await page.clock.runFor(ms - at); at = ms;
    await page.screenshot({ path: `${D}/${String(ms).padStart(4, '0')}.png` });
  }
  console.log(JSON.stringify(await page.evaluate(() => ({ s: window.__game.state, over: !document.getElementById('over').classList.contains('hidden') }))));
  if (process.env.AGAIN) { await page.click('#again').catch((e) => console.log('no again', e.message.slice(0, 60))); await page.clock.runFor(2500); await page.screenshot({ path: `${D}/9000_again.png` }); console.log(JSON.stringify(await page.evaluate(() => ({ s: window.__game.state, m: Math.floor(window.__game.maxY * 2) })))); }
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 6x -geometry 390x844+2+2 -background '#222' ${D}.png`);
})();
