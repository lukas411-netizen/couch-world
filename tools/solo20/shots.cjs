// Round 20 review pictures in the real game. VITE_SOLO=1 vite on PORT, then:
// PORT=5174 OUT=/tmp/shots20 TAG=now Q='&plat=a' SEED=7 SIMS=5,30 node tools/solo20/shots.cjs
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.OUT || '/tmp/shots20'; fs.mkdirSync(SH, { recursive: true });
const tag = process.env.TAG || 'now', sims = (process.env.SIMS || '5,30').split(',').map(Number);
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: [], skin: '', muted: true }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro' + (process.env.Q || ''), { w: 390, h: 844, init: VET, clock: true, dpr: 2, seed: +(process.env.SEED || 7) });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(5200);
  for (let i = 0; i < 80 && (await page.evaluate(() => window.__game.state)) !== 'play'; i++) await page.evaluate(() => window.__r9.sim(0.5));   // step through the couch entry scene (round 20)
  for (let i = 0; i < 6 && (await page.evaluate(() => !!window.__r14.pit)); i++) { await page.evaluate(() => window.__r14.pitEnd()); await page.clock.runFor(400); }   // skip the first-time-inside scene
  await page.evaluate(() => window.__r9.sim(1.5)); await page.clock.runFor(2500);
  let i = 0;
  for (const s of sims) {
    const r = await page.evaluate((s) => window.__r9.sim(s), s); await page.clock.runFor(250);
    await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
    await page.screenshot({ path: `${SH}/${tag}-${++i}.png` }); console.log('shot', tag, i, JSON.stringify(r).slice(0, 120));
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
