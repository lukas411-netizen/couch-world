// node tools/dabbler/shot.cjs poses.json out/name.png [crop]  -> the living room with everybody on their phones
const fs = require('fs'); const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); } catch (e) {}`;
(async () => {
  const takes = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const { browser, page, errors } = await open('?nohint&nointro&dabbler', { w: +(process.env.W || 390), h: +(process.env.H || 844), init: save, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(1500);
  const fn = fs.readFileSync(__dirname + '/scene.js', 'utf8');
  for (const t of takes) {
    console.log(await page.evaluate(`(${fn})(${JSON.stringify(t)})`));
    await page.clock.runFor(+(process.env.RUN || 1500));
    await page.screenshot({ path: t.out, ...(t.clip ? { clip: t.clip } : {}) });
    console.log('shot', t.out);
  }
  console.log(errors.slice(0, 5).join('\n')); await browser.close();
})();
