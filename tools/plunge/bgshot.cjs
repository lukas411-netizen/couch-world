// backdrop for GO mockups: ready card + lose card with the GO hidden
const { open } = require('../couch-round/lib.cjs');
const OUT = process.env.OUT || '/tmp/mk';
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await P(() => { document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} }); const g = document.querySelector('#rd .gobig'); window.__gr = JSON.stringify(g.getBoundingClientRect()); g.style.visibility = 'hidden'; }); console.log(name, await P(() => window.__gr)); await page.screenshot({ path: `${OUT}/${name}.png` }); await P(() => { document.querySelector('#rd .gobig').style.visibility = ''; document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }); }); };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0]; p.save.sg = [3]; p.save.stars = [2]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, howto: 1, flick: 1 }; p.startLevel(1); }); await page.clock.runFor(600);
  await shot('ready');
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(1300);
  await P(() => { const p = window.__phone.p; p.lives = 1; p.save.spare = 0; p.run = 3; p.got = 3; p.letGo(); }); await page.clock.runFor(4500); await page.waitForTimeout(300);
  await shot('lose');
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
