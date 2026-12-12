const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
(async () => {
  const lv = +process.argv[2];
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 3 + lv });
  await page.clock.runFor(2500); await page.waitForTimeout(3500);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.screenshot({ path: `/tmp/r3/${lv}-${String(n++).padStart(2, '0')}-${name}.png` }); console.log(lv, name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.got, d.lives, p.sy.bossPh, p.sy.bossHp, p.crit.map(c => (c.calm ? 1 : 0) + (c.hit ? 1 : 0)).join(''), Object.keys(p.sp3).map(k => (p.sp3[k].calm ? 1 : 0) + (p.sp3[k].hit ? 1 : 0)).join('')]; }))); };
  const safe = () => P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; });
  await P((lv) => { window.__phone.p.startLevel(lv); }, lv); await page.clock.runFor(500); await shot('ready');
  await P(() => { const p = window.__phone.p; p.flickNow(0.3, 1.2); }); await page.clock.runFor(500); await safe();
  // the whole roster for this stop, one after another
  await P(() => { const p = window.__phone.p; p.spawnT = 1e9; for (const k of p.things) k.pop = 0; const ros = [0, 3, 1, 4, 6, 5, 2].filter((c) => (p.lv === 0 ? [0, 3, 1] : p.lv === 1 ? [0, 3, 1, 4, 6] : [0, 3, 1, 4, 6, 5, 2]).includes(c)); const at = [[-2.3, 4.4], [0, 4.6], [2.3, 4.4], [-2.3, 2.2], [2.3, 2.2], [-2.3, -1.6], [2.3, -1.6]]; ros.forEach((ci, i) => p.addBug(false, false, undefined, { ci, at: { x: at[i][0], y: at[i][1] } })); });
  await page.clock.runFor(850); await shot('land'); await page.clock.runFor(1600); await safe(); await shot('roster'); await page.clock.runFor(1500); await shot('roster2');
  await P(() => { const p = window.__phone.p; p.addGold(); }); await page.clock.runFor(1500); await shot('gold');
  // the boss
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.got = p.constructor.name ? 999 : 0; }); 
  await P(() => { const p = window.__phone.p; const d = p.debug(); p.got = 0; p.spawnT = 0; }); 
  await P(() => { const p = window.__phone.p; p.got = 30 - 4 + (p.lv === 2 ? 3 : 0) - (p.lv === 0 ? 8 : 0); p.spawnT = 0; }); await page.clock.runFor(30);
  await P(() => { const p = window.__phone.p; p.spawnT = 1e9; }); await safe(); await page.clock.runFor(1000); await shot('bossshadow'); await page.clock.runFor(700); await shot('bossslam'); await page.clock.runFor(1200); await shot('bosson');
  for (let h = 0; h < 6; h++) {
    const hp = await P(() => window.__phone.p.sy.bossHp); if (hp <= 0) break;
    await P(() => { const p = window.__phone.p; const k = p.sy.boss; p.jumpTo(k.x, k.y + 0.3); }); await page.clock.runFor(420); await shot('hit' + h);
    if (hp > 1) { await page.clock.runFor(1200); await safe(); await P(() => { const p = window.__phone.p; p.jumpTo(p.sy.tx > 0 ? p.sy.tx - 3.3 : p.sy.tx + 3.3, p.sy.ty + 1.5); }); await page.clock.runFor(1600); await safe(); }
  }
  await page.clock.runFor(1300); await page.waitForTimeout(1300); await shot('win');
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
