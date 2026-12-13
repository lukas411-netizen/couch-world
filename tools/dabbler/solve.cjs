// node tools/dabbler/solve.cjs cfg.json out.json : arm angles for everybody holding a phone (tools/dabbler/ik.js)
const fs = require('fs'); const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); } catch (e) {}`;
(async () => {
  const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const { browser, page } = await open('?nohint&nointro&dabbler', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(1500);
  const r = await page.evaluate(`(${fs.readFileSync(__dirname + '/ik.js', 'utf8')})(${JSON.stringify(cfg)})`);
  fs.writeFileSync(process.argv[3], JSON.stringify(r, null, 1)); console.log(JSON.stringify(r)); await browser.close();
})();
