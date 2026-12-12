// round 7 pictures: talk before/after, the bug jar, coffee, new frog + bee, slow-mo win + holiday snap, the drawn map
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/r7'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const lv = +(process.argv[2] || 0), only = process.argv[3] || 'all';
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 11 + lv });
  await page.clock.runFor(2500); await page.waitForTimeout(3000);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${lv}-${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(lv, name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.got, d.result, p.run, p.cause, p.joe]; }))); };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; });
  if (only === 'all' || only === 'map') { await P(() => { const p = window.__phone.p; p.save.beaten = [0]; p.save.stars = [2]; p.save.bugs = 63; p.save.spare = 1; p.showMap(); }); await page.clock.runFor(800); await shot('map'); }
  await P((lv) => { window.__phone.p.startLevel(lv); }, lv); await page.clock.runFor(600); await shot('ready-talk');
  await P(() => { window.__phone.p.flickNow(0.3, 1.2); }); await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; p.spawnT = 1e9; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2.2, -2.4); }); await page.clock.runFor(600); await safe();
  // a few bugs, plunge one: blobs fly to the jar
  await P(() => { const p = window.__phone.p; p.save.bugs = 63; [[1.4, 2.8], [-1.6, 3.2], [0.4, 0.6]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 3, 1][i] })); }); await page.clock.runFor(1600); await safe();
  await P(() => { const p = window.__phone.p; const k = p.things.find(k => k.kind === 'small' && k.pop === undefined); p.jumpTo(k.x, k.y); }); await page.clock.runFor(520); await shot('jar-blobs'); await page.clock.runFor(700); await shot('jar-after');
  // coffee
  await P(() => { const p = window.__phone.p; p.addCup(); const c = p.things.find(k => k.kind === 'cup'); c.y = 1.2; c.v = 0; }); await page.clock.runFor(700); await shot('coffee-on-glass');
  await P(() => { const p = window.__phone.p; const c = p.things.find(k => k.kind === 'cup'); p.jumpTo(c.x, c.y); }); await page.clock.runFor(700); await shot('coffee-drunk'); await page.clock.runFor(1500); await safe();
  // new bee and frog close up
  if (lv >= 1) {
    await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.addBug(false, false, 'bee'); const b = p.things[p.things.length - 1]; b.x = 1.2; b.y = 3; p.addBug(false, false, 'frog'); const f = p.things[p.things.length - 1]; f.y = 0.4; }); await page.clock.runFor(450); await shot('bee-frog-landing'); await page.clock.runFor(1500); await shot('bee-frog-on-glass');
    await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.sp === 'bee') k.tm = -99; }); await page.clock.runFor(1400); await shot('frog-tongue');
  }
  // win: a stop's last plunge in slow motion, then the card with the holiday snap
  await safe(); await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.sy.bossPh = 'dead'; p.run = 34; p.sy.gold = 2; p.sy.big = 5; window.__wb = p.addBug(false, false, undefined, { at: { x: 1.2, y: 2.4 }, ci: 0 }); }); await page.clock.runFor(1300);
  await P(() => { const p = window.__phone.p; const need = [24, 34, 38, 26][p.lv]; p.got = need; const k = window.__wb; p.jumpTo(k.x, k.y); }); await page.clock.runFor(420); await shot('slowmo'); await page.clock.runFor(2600); await page.waitForTimeout(400); await shot('win-card');
  await P(() => { window.__phone.p.tapNow(0, 0); }); await page.clock.runFor(900); await shot('map-driving'); await page.clock.runFor(2500); await shot('map-parked');
  // lose: knocked off by a bee, out of plungers
  await P((lv) => { const p = window.__phone.p; p.startLevel(lv); p.save.spare = 0; }, lv); await page.clock.runFor(400); await P(() => { window.__phone.p.flickNow(0.3, 1.2); }); await page.clock.runFor(600);
  await P(() => { const p = window.__phone.p; p.run = 12; p.knock('Right in the flannel.', 4, 'bee'); }); await page.clock.runFor(2500); await page.waitForTimeout(400); await shot('lose-card');
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
