// round 13: a fall as anybody (WHO), frames of the spit-out and the landing, then the ticket. env WHO, OUT, W, H, TIMES
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const SH = process.env.SHOTS || '/tmp/claude-0/shots';
const OUT = process.env.OUT || 'spit', D = `${SH}/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const W = +(process.env.W || 390), H = +(process.env.H || 844);
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: W, h: H, init, clock: true });
  await page.clock.runFor(3000);
  await page.evaluate((w) => window.__game.play(w, false, true), +(process.env.WHO || 4));
  await page.clock.runFor(+(process.env.SKIP || 5000));
  await page.evaluate(() => window.__r7.startSpit());
  let at = 0;
  const times = (process.env.TIMES || '300,520,700,880,1000,1120,1240,1400,1600,2000,2600,3400').split(',').map(Number);
  for (const ms of times) {
    await page.clock.runFor(ms - at); at = ms;
    await page.screenshot({ path: `${D}/${String(ms).padStart(5, '0')}.png` });
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  const g = W > H ? '420x300' : '260x560';
  execSync(`montage ${D}/*.png -tile 6x -geometry ${g}+2+2 -background '#222' ${D}.png`);
})();
