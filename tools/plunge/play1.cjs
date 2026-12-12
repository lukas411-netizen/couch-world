const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
(async () => {
  const out = process.argv[2] || '/tmp/l1';
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 3 });
  await page.clock.runFor(2500); await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__phone.p.startLevel(0); }); await page.clock.runFor(300);
  await page.screenshot({ path: out + '/00.png' });
  await page.evaluate(() => { const p = window.__phone.p; p.auto = true; p.flickNow(0.2, 1.5); });
  for (let i = 1; i < 60; i++) {
    await page.clock.runFor(1500);
    const d = await page.evaluate(() => window.__phone.p.debug());
    await page.screenshot({ path: `${out}/${String(i).padStart(2, '0')}.png` });
    console.log(i, d.phase, 'got', d.got, 'bugs', d.bugs, 'lives', d.lives, 'chain', d.chain, d.result);
    if (d.result) { await page.clock.runFor(1500); await page.screenshot({ path: out + '/end.png' }); break; }
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
