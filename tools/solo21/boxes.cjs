// round 21: every hassle in a real climb with its collider drawn (?boxes), to check the outlines follow the shape.
// GPU=1 PORT=4173 node tools/solo21/boxes.cjs   (W H DPR SEED; pictures in the temp folder, s21/boxes)
const { open } = require('../couch-round/lib.cjs');
const { outDir } = require('../solo20/util.cjs');
const fs = require('fs');
const SH = outDir('boxes').replace('s20', 's21'); fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), DPR = +(process.env.DPR || 2);
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
const SETS = [['sock', 'bill', 'honeyDo'], ['phone', 'vacuum', 'garbage'], ['alarm', 'chirper', 'dishes'], ['engine', 'vacuum', 'sock']];
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&autopilot&boxes' + (process.env.Q || ''), { w: W, h: H, init: save, clock: true, dpr: DPR, seed: +(process.env.SEED || 7) });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  await page.evaluate((m) => { window.__r6.H.came = true; window.__r9.sim(m); }, +(process.env.SIM || 6));
  for (let n = 0; n < SETS.length; n++) {
    console.log(await page.evaluate(([S, N]) => JSON.parse(S)[N].map((k, i) => { const h = window.__r19.spawn(k, false, 1.2 + i * 3.2); return h && [h.life, h.y.toFixed(1), (h.shape || []).length]; }), [JSON.stringify(SETS), n]));
    await page.clock.runFor(+(process.env.WAIT || 350));
    await page.screenshot({ path: `${SH}/boxes-${n}.png` });
    await page.evaluate(() => window.__r9.sim(9));
  }
  console.log(SH, errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
