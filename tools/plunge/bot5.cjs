// the bot plays a stop start to finish (lives topped up), to check it runs and how a run goes
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
(async () => {
  const lv = +(process.argv[2] || 0);
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 200, h: 430, clock: true, dpr: 1, seed: 11 + lv });
  await page.clock.runFor(2500); await page.waitForTimeout(2500);
  await page.evaluate((lv) => { const p = window.__phone.p; p.startLevel(lv); window.__knocks = 0; const k = p.knock.bind(p); p.knock = (...a) => { window.__knocks++; return k(...a); }; }, lv); await page.clock.runFor(300);
  await page.evaluate(() => { const p = window.__phone.p; p.auto = true; p.flickNow(0.2, 1.5); });
  for (let i = 1; i < 120; i++) {
    await page.clock.runFor(2000);
    const d = await page.evaluate(() => { const p = window.__phone.p; p.lives = Math.max(p.lives, 5); const d = p.debug(); return [d.phase, d.got, d.bugs, p.sy.big, p.sy.bossPh, p.run, window.__knocks, d.result, p.things.filter(k => k.swell !== undefined).length, p.things.filter(k => k.mad).length]; });
    console.log(lv, i * 2 + 's', JSON.stringify(d));
    if (d[7]) break;
  }
  await page.screenshot({ path: `/tmp/r5/bot-${lv}-end.png` });
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
