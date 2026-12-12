const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 3 });
  await page.clock.runFor(2500); await page.waitForTimeout(2500);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.screenshot({ path: `/tmp/st/${String(n++).padStart(2, '0')}-${name}.png` }); console.log(name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.got, d.lives, p.sy.bossPh, p.sy.bossHp, p.sy.spr.phase, p.crit.map(c => (c.calm ? 1 : 0) + (c.hit ? 1 : 0)).join('')]; }))); };
  await P(() => { window.__phone.p.startLevel(0); }); await page.clock.runFor(600); await shot('ready');
  await P(() => { const p = window.__phone.p; const k = p.things[0]; p.flickNow((k.x - p.ax) * 0.5, (k.y - p.ay) * 0.5); }); await page.clock.runFor(450); await shot('first');
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.spawnT = 0; }); await page.clock.runFor(900); 
  await P(() => { const p = window.__phone.p; p.spawnT = 0; }); await page.clock.runFor(1000); await shot('bugs');
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.addGold(); }); await page.clock.runFor(1500); await shot('gold');
  await P(() => { const p = window.__phone.p; const k = p.things.find(t => t.gold); p.jumpTo(k.x, k.y); }); await page.clock.runFor(420); await shot('goldgot'); await page.clock.runFor(300);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.got = 6; p.sy.spr.next = 0; p.spawnT = 1e9; }); await page.clock.runFor(900); await shot('sprwarn');
  await page.clock.runFor(900); await shot('spr1'); await page.clock.runFor(300); await shot('spr2'); await page.clock.runFor(1500);
  await P(() => { const p = window.__phone.p; if (p.phase !== 'hang') p.jumpTo(-1.5, 0); }); await page.clock.runFor(600);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.got = 18; p.spawnT = 0; p.sy.spr.next = 1e9; }); await page.clock.runFor(900); await shot('bossshadow');
  await page.clock.runFor(450); await shot('bossfly'); await page.clock.runFor(250); await shot('bossslam'); await page.clock.runFor(900); await shot('bosson');
  for (let h = 0; h < 3; h++) {
    await P(() => { const p = window.__phone.p; const k = p.sy.boss; p.jumpTo(k.x, k.y + 0.3); }); await page.clock.runFor(420); await shot('hit' + h);
    if (h < 2) { await page.clock.runFor(700); await shot('leave' + h); await P(() => { const p = window.__phone.p; p.gripMax = 1e9; }); await page.clock.runFor(700); await shot('shadow' + h);
      await P(() => { const p = window.__phone.p; p.jumpTo(p.sy.tx > 0 ? p.sy.tx - 3.3 : p.sy.tx + 3.3, p.sy.ty + 1.5); }); await page.clock.runFor(1500); await shot('reslam' + h); }
  }
  await page.clock.runFor(1200); await page.waitForTimeout(1200); await shot('win');
  await P(() => { window.__phone.p.showMap(); }); await page.clock.runFor(300); await shot('map');
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
