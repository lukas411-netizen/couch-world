// round 26: the first garbage can of a climb: Dad's line, then a kid shouts back.
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&autopilot&god', { w: 390, h: 844, init: save, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(1500); await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  await page.evaluate(() => { window.__h = window.__r19.spawn('garbage', false, 2.5); });
  const said = new Set();
  for (let i = 0; i < 30; i++) { await page.clock.runFor(200); const t = await page.evaluate(() => { const e = document.querySelector('.hsay.on span'); return e ? e.textContent : ''; }); if (t && !said.has(t)) { said.add(t); console.log((i * 0.2).toFixed(1) + 's', t); if (said.size === 2) await page.screenshot({ path: 'tools/local/out/round26/2-kids-shout-back.png' }); } }
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
