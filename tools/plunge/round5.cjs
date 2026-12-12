// staged pictures for round 5: the puffer (pop it in a crowd / too late), witnesses, the hothead, laughing, the cards and the map
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); fs.mkdirSync('/tmp/r5', { recursive: true });
(async () => {
  const lv = +(process.argv[2] || 0);
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 7 + lv });
  await page.clock.runFor(2500); await page.waitForTimeout(3500);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `/tmp/r5/${lv}-${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(lv, name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.got, d.lives, d.result, p.sy.big, p.run, p.things.filter(k => k.kind === 'small' && k.pop === undefined).map(k => (k.ci ?? k.sp) + (k.mood ? ':' + k.mood : '') + (k.swell !== undefined ? '~' + k.swell.toFixed(2) : '')).join(' ')]; }))); };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; });
  await P((lv) => { window.__phone.p.startLevel(lv); }, lv); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.flickNow(0.3, 1.2); }); await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; p.spawnT = 1e9; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2.4, -2.6); }); await page.clock.runFor(600); await safe();
  // 1. a puffer with a crowd around it
  await P(() => { const p = window.__phone.p; const pf = p.addBug(false, false, undefined, { ci: 4, at: { x: 0.6, y: 2.4 } }); p.makePuffer && 0; [[-1.2, 3.6], [2.3, 3.4], [-1.0, 1.0], [2.0, 0.9], [-2.6, 2.3]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 3, 1, 0, 3][i] })); }); await page.clock.runFor(1500); await safe();
  await P(() => { const p = window.__phone.p; const pf = p.things.find(k => k.swell !== undefined); pf.swell = 0.55; }); await page.clock.runFor(1200); await shot('puffer-crowd');
  await P(() => { const p = window.__phone.p; const pf = p.things.find(k => k.swell !== undefined); pf.swell = 0.85; }); await page.clock.runFor(300); await shot('puffer-red');
  await P(() => { const p = window.__phone.p; const pf = p.things.find(k => k.swell !== undefined); p.jumpTo(pf.x, pf.y); }); await page.clock.runFor(380); await shot('pop-start'); await page.clock.runFor(250); await shot('pop-mid'); await page.clock.runFor(300); await shot('pop-end');
  await page.clock.runFor(1500); await safe();
  // 2. witnesses: plunge one next to its friends
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; [[-1.8, 3.4], [0, 3.6], [1.8, 3.4], [-0.6, 1.4], [1.5, 1.2]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: (p.lv ? [0, 5, 1, 3, 6] : [0, 3, 1, 0, 3])[i] })); }); await page.clock.runFor(1800); await safe(); await shot('calm-pals');
  await P(() => { const p = window.__phone.p; const k = p.things.filter(k => k.kind === 'small' && k.pop === undefined)[p.lv ? 0 : 1]; p.jumpTo(k.x, k.y); }); await page.clock.runFor(420); await shot('witness'); await page.clock.runFor(450); await shot('witness2');
  await page.clock.runFor(900); await shot('hothead-charge');
  // 3. Dad gets knocked: they laugh
  await P(() => { const p = window.__phone.p; p.addBug(false, false, undefined, { aim: true }); }); await page.clock.runFor(1250); await shot('laugh');
  await page.clock.runFor(2500); await safe();
  // 4. a puffer that goes off on its own
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.addBug(false, false, undefined, { ci: 4, at: { x: -1.5, y: 3.2 } }); p.addBug(false, false, undefined, { at: { x: 0.4, y: 4.2 }, ci: 0 }); }); await page.clock.runFor(1500); await safe();
  await P(() => { const p = window.__phone.p; const pf = p.things.find(k => k.swell !== undefined); pf.swell = 0.97; p.puffNext = 1e9; }); await page.clock.runFor(700); await shot('too-late');
  await page.clock.runFor(1500);
  // 5. lose card (bugs lost), then win card, then the map
  await P(() => { const p = window.__phone.p; p.run = 17; p.lives = 1; p.save.spare = 0; p.gripMax = 0.01; }); await page.clock.runFor(2500); await page.waitForTimeout(500); await shot('lose-card');
  await P(() => { const p = window.__phone.p; p.reset(); p.flickNow(0.3, 1.2); }); await page.clock.runFor(600); await safe();
  await P(() => { const p = window.__phone.p; p.run = 31; p.sy.big = 5; p.sy.gold = 3; p.sy.bossPh = 'dead'; p.got = 99; }); await page.clock.runFor(2600); await page.waitForTimeout(500); await shot('win-card');
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.save.stars = [2, 0]; p.showMap(); }); await page.clock.runFor(400); await shot('map');
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
