// round 8: a frame of every landmark. env FROM, TO, OUT
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'marks', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init, clock: true });
  await page.clock.runFor(3000);
  await page.evaluate(() => window.__game.play(0, false, true));
  await page.clock.runFor(4000);
  for (let i = +(process.env.FROM || 0); i <= +(process.env.TO || 26); i++) {
    await page.evaluate((i) => { const r = window.__r8; r.lmReset(); for (let k = 0; k < 27; k++) r.LM.done.add(k); r.lmPut(i, r.camY + 2.5); }, i);
    await page.clock.runFor(+(process.env.MS || 500));
    await page.screenshot({ path: `${D}/${String(i).padStart(2, '0')}.png` });
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 7x -geometry 390x844+2+2 -background '#222' ${D}.png`);
})();
