// round 17: nobody flips going into the couch. Frames of the dive for WHO (4 Dad, 0 Iris, 1 Lulu, 3 Mom).
const { open } = require('../couch-round/lib.cjs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots17', WHO = +(process.env.WHO || 1);
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro', { w: 390, h: 844, init: VET, clock: true, seed: 5 });
  await page.clock.runFor(1500);
  await page.evaluate((w) => window.__game.play(w), WHO);
  for (let i = 0; i < 6; i++) { await page.clock.runFor(450); await page.screenshot({ path: `${SH}/dive-${WHO}-${i}.png`, clip: { x: 0, y: 200, width: 390, height: 440 } }); }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
