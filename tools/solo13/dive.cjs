// round 13: the title, then the dive into the couch (JUMP IN) for WHO, frames. env WHO, OUT, W, H, TIMES, DPR
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const SH = process.env.SHOTS || '/tmp/claude-0/shots';
const OUT = process.env.OUT || 'dive', D = `${SH}/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const W = +(process.env.W || 1280), H = +(process.env.H || 800);
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: W, h: H, init, clock: true, dpr: +(process.env.DPR || 1) });
  await page.clock.runFor(4000);
  await page.screenshot({ path: `${D}/title.png` });
  await page.evaluate((w) => window.__game.play(w), +(process.env.WHO || 4));
  let at = 0;
  const times = (process.env.TIMES || '100,250,400,550,700,850,1000,1150,1300,1450').split(',').map(Number);
  for (const ms of times) {
    await page.clock.runFor(ms - at); at = ms;
    await page.screenshot({ path: `${D}/f${String(ms).padStart(5, '0')}.png` });
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  const g = W > H ? '480x300' : '260x560';
  execSync(`montage ${D}/f*.png -tile 5x -geometry ${g}+2+2 -background '#222' ${D}.png`);
})();
