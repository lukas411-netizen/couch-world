// round 28: the first kick of a climb always shouts (a big word by Dad's head). Counts shouts over 12 kicks and takes a picture.
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&autopilot&god', { w: 390, h: 844, init: save, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(1500); await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  await page.evaluate(() => { window.__said = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.textContent) window.__said.push(n.textContent); }).observe(document.getElementById('pops') || document.body, { childList: true, subtree: true }); });
  for (let i = 0; i < 12; i++) { await page.mouse.click(195, 500); await page.clock.runFor(120); if (i === 0) await page.screenshot({ path: 'tools/local/out/round26/2-kick-shout.png' }); await page.clock.runFor(600); }
  const said = await page.evaluate(() => window.__said.filter((t) => /!$/.test(t) && !/m!$/.test(t)));
  console.log('shouts in 12 kicks:', said.length, said.join(' '));
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
