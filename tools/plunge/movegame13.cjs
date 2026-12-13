// moving bugs in the normal game (no ?move): driveway still, gas station moving, highway moving + Bert
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/movegame13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 11 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  for (const lv of (process.env.LV || '0,2').split(',').map(Number)) {
    await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2]; p.save.sg = [3, 3, 3]; p.save.stars = [3, 3, 3]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, spider: 2, frog: 2, jack: 2 }; p.save.seen = Array.from({ length: 30 }, (_, i) => i); p.startLevel(lv); }, lv); await page.clock.runFor(600);
    await page.click('#rd .gobig', { force: true }).catch(() => {}); await page.clock.runFor(500);
    await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.jackNext = 0; p.got = Math.max(p.got, 3); window.__seen = {}; });
    for (let i = 0; i < +(process.env.N || 16); i++) { await page.clock.runFor(500); await P(() => { for (const k of window.__phone.p.things) if (k.ci !== undefined) window.__seen[k.gait || 'still'] = (window.__seen[k.gait || 'still'] || 0) + 0; for (const k of window.__phone.p.things) if (k.ci !== undefined && !k.__c) { k.__c = 1; window.__seen[k.gait || 'still'] = (window.__seen[k.gait || 'still'] || 0) + 1; } }); }
    console.log('stop', lv + 1, JSON.stringify(await P(() => window.__seen)), 'cracks', await P(() => window.__phone.p.cracks));
    await page.screenshot({ path: `${OUT}/stop${lv + 1}.png` });
  }
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
