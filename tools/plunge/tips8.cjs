// a first-time run of a stop with the bot playing and the first-time tags on: a picture every 1.5 s
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/r8t'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const lv = +(process.argv[2] || 0), secs = +(process.argv[3] || 45);
  const { browser, page, errors } = await open('?new', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 21 + lv });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { if (a.animationName === 'rdTip') a.currentTime = 600; if (a.animationName === 'rdCue') a.currentTime = 200; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${lv}-${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); };
  if (lv) await P((lv) => { const p = window.__phone.p; p.save.beaten = [...Array(lv).keys()]; p.save.stars = p.save.beaten.map(() => 2); p.save.sg = p.save.beaten.map(() => 3); p.save.plays = 4; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, spr: 3 }; p.startLevel(lv); }, lv);
  await page.clock.runFor(500); await shot('ready');
  await P(() => { const p = window.__phone.p; p.auto = true; p.autoTips = true; p.flickNow(0.9, 0.2); });
  let log = [];
  for (let i = 1; i <= secs / 1.5; i++) {
    await page.clock.runFor(1500);
    const d = await P(() => { const p = window.__phone.p; p.lives = Math.max(p.lives, 5); const d = p.debug(); const t = document.querySelector('#rd .tip b'); return [d.phase, d.got, d.result, p.sy.bossPh, t ? t.textContent : '', JSON.stringify(p.save.taught)]; });
    if (d[4] || i % 4 === 0) await shot('t' + (i * 1.5) + (d[4] ? '-' + d[4].replace(/\W+/g, '') : '')); console.log(lv, i * 1.5, JSON.stringify(d));
    if (d[2]) { await page.clock.runFor(2500); await page.waitForTimeout(400); await shot('card'); break; }
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
