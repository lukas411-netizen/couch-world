// round 19: how the creatures read in a real climb. Puts one of each just above him, a seat apart. W H DPR SHOTS
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots19'; fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), tag = W > H ? 'tab' : 'ph', DPR = +(process.env.DPR || 2);
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&autopilot', { w: W, h: H, init: save, clock: true, dpr: DPR, seed: +(process.env.SEED || 7) });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(5200);
  await page.evaluate((m) => { window.__r6.H.came = true; window.__r9.sim(m); }, +(process.env.SIM || 6));
  for (let n = 0; n < 4; n++) {
    console.log(await page.evaluate(([SETS, N]) => JSON.parse(SETS)[N].map((k, i) => { const h = window.__r19.spawn(k, false, 1.2 + i * 3.2); return h && [h.life, h.y.toFixed(1)]; }), [JSON.stringify([['sock','bill','honeyDo'],['phone','vacuum','garbage'],['alarm','chirper','dishes'],['engine','bill','sock']]), n]));
    await page.clock.runFor(350);
    await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.playState === 'running') a.pause(); })); await page.screenshot({ path: `${SH}/${tag}-life-${n}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.playState === 'paused') a.play(); }));
    await page.evaluate(() => window.__r9.sim(9));
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
