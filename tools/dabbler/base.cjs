// Dabbler Games loading screen: a still of the living room for the first look
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); } catch (e) {}`;
(async () => {
  const t0 = Date.now();
  const { browser, page, errors } = await open('?nohint&nointro', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(2500);
  await page.screenshot({ path: 'out/base.png' });
  console.log('s', (Date.now() - t0) / 1000, errors.slice(0, 5).join('\n'));
  await browser.close();
})();
