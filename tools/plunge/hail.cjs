const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(2500);
  await page.evaluate(() => { window.__phone.p.showMap(); }); await page.clock.runFor(300);
  await page.evaluate(() => document.querySelectorAll('*').forEach(e => e.getAnimations && e.getAnimations().forEach(a => { try { a.finish(); } catch (e) {} })));
  await page.screenshot({ path: '/tmp/hl/map.png' });
  await page.evaluate(() => { window.__phone.p.startLevel(3); }); await page.clock.runFor(300);
  await page.screenshot({ path: '/tmp/hl/ready.png' });
  await page.evaluate(() => { window.__phone.p.flickNow(0.2, 1.5); });
  const dodge = process.argv[2] !== 'hit';
  let shot = 0, lastVol = -1;
  for (let i = 0; i < 400; i++) {
    await page.clock.runFor(100);
    const d = await page.evaluate((dodge) => { const p = window.__phone.p; const h = p.hl;
      if (dodge && h.phase === 'warn' && h.t > 0.5 && h.t < 0.62 && (p.phase === 'hang')) p.jumpTo(h.safe.x, h.safe.y);
      return { ph: p.phase, hp: h.phase, t: +h.t.toFixed(2), w: h.wave, v: h.vol, n: h.dots.length, got: p.got, lives: p.lives, res: p.result }; }, dodge);
    const W = [2.4, 2.0, 1.7, 1.4][Math.min(3, d.w)];
    if (d.hp === 'warn' && ((d.t > 0.3 && d.t < 0.42) || (d.t > W - 0.1 && d.t < W + 0.02) || (d.t > W + 0.15 && d.t < W + 0.27))) { await page.screenshot({ path: `/tmp/hl/s${String(shot++).padStart(2, '0')}_w${d.w}v${d.v}_${d.t}.png` }); }
    if (d.hp === 'calm' && d.t > 0.25 && d.t < 0.37 && d.got > 0) await page.screenshot({ path: `/tmp/hl/c${d.got}_${i}.png` });
    if (i % 10 === 0) console.log(i, JSON.stringify(d));
    if (d.res) { await page.clock.runFor(900); await page.screenshot({ path: `/tmp/hl/end_${d.res}.png` }); console.log('END', JSON.stringify(d)); break; }
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
