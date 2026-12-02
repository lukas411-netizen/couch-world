// background survey: warp up to several heights with the autopilot on, phone-size frames
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const W = +(process.env.W||390), H = +(process.env.H||844), OUT = process.env.OUT || '/home/user/shots/bg', N = process.env.N || 'p';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); } catch (e) {}`;
  const { browser, page, errors } = await open('?autopilot&all&nointro', { w: W, h: H, dpr: 1, init });
  await page.waitForTimeout(2500);
  await page.evaluate(`__game.play(0, false, true)`);
  await page.waitForTimeout(1500);
  for (const m of (process.env.MS || '20,130,240,330,450,600,800,1000').split(',').map(Number)) {
    await page.evaluate((m) => { const G = window.__game; G.level.add('normal', 0, m / 2 - 0.4, 6); G.B.x = 0; G.B.y = m / 2; G.B.vy = 15; G.B.hurt = 0; }, m);
    await page.waitForTimeout(+(process.env.WAIT || 2600));
    await page.screenshot({ path: `${OUT}/${N}_${m}.png` });
    console.log(m, await page.evaluate('__game.state + " " + Math.round(__game.maxY/2)'));
  }
  console.log(errors.join('\n'));
  await browser.close();
})();
