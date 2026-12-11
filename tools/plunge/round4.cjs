// staged pictures: the world behind the glass at each stop, the bosses' own moves, the hailstorm's last one
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
(async () => {
  const lv = +process.argv[2];
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 5 + lv });
  await page.clock.runFor(2500); await page.waitForTimeout(3500);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.screenshot({ path: `/tmp/r4/${lv}-${String(n++).padStart(2, '0')}-${name}.png` }); console.log(lv, name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.got, d.lives, d.result, p.sy.bossPh, p.sy.bossHp, p.hl.fin]; }))); };
  const safe = () => P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.lives = 99; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; });
  await P((lv) => { window.__phone.p.startLevel(lv); }, lv); await page.clock.runFor(500); await shot('ready');
  await P(() => { const p = window.__phone.p; p.flickNow(0.3, 1.2); }); await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; p.spawnT = 1e9; p.got = Math.floor(p.debug().got + 6); }); await page.clock.runFor(2500); await safe(); await shot('world1'); await page.clock.runFor(2200); await shot('world2'); await page.clock.runFor(1700); await shot('world3');
  if (lv === 1 || lv === 2) {
    await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.got = p.lv === 1 ? 26 : 29; p.spawnT = 0; }); await page.clock.runFor(30);
    await P(() => { const p = window.__phone.p; p.spawnT = 1e9; }); await safe(); await page.clock.runFor(1500); await shot('bossshadow'); await page.clock.runFor(1250); await shot('bosstip'); await page.clock.runFor(700); await shot('bossslam'); await page.clock.runFor(1500); await safe(); await shot('after');
  }
  if (lv === 3) {
    await P(() => { const p = window.__phone.p; p.hl.gap = 1e9; p.hailClear(); p.hl.phase = 'calm'; p.hl.t = 0; p.got = 21; const b = p.addBug(true); p.jumpTo(b.x, b.y + 0.3); }); await page.clock.runFor(600); await shot('lastbug');
    await page.clock.runFor(1500); await shot('bigwarn'); for (let i = 0; i < 40; i++) { const t = await P(() => { const p = window.__phone.p, d = p.hl.dots[0]; return d ? d.at - p.hl.t : -1; }); if (t >= 0 && t < 0.3 && t > 0) { await P(() => { const p = window.__phone.p; p.jumpTo(p.ax, p.ay, 0.52); }); break; } await page.clock.runFor(100); } await page.clock.runFor(450); await shot('bigland'); await page.clock.runFor(1500); await page.waitForTimeout(1200); await shot('after');
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
