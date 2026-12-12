// round 8 staged pictures: every new clarity screen
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/r8'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const part = process.argv[2] || 'first';
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { if (a.animationName === 'rdTip') a.currentTime = 600; if (a.animationName === 'rdCue') a.currentTime = 200; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${part}-${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(part, name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.got, d.result, p.cause, d.map]; }))); };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; });
  const clear = () => P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; });
  if (part === 'first') {
    await shot('first-screen');
    await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await page.clock.runFor(450); await shot('first-plunge');
    await page.clock.runFor(1500); await shot('grip-tag'); await page.clock.runFor(300); await shot('grip-tag2');
    await safe(); await page.clock.runFor(3000);
    await P(() => { const p = window.__phone.p; p.got = 4; p.addGold(); }); await page.clock.runFor(1000); await shot('gold-tag'); await page.clock.runFor(3500);
    await P(() => { const p = window.__phone.p; const k = p.things.find(k => k.gold); if (k) p.jumpTo(k.x, k.y); }); await page.clock.runFor(500); await shot('gold-got'); await page.clock.runFor(2500);
    await P(() => { const p = window.__phone.p; p.addBug(false, false, undefined, { aim: true }); }); await page.clock.runFor(350); await shot('red-ring-tag'); await page.clock.runFor(1200); await shot('red-ring-tag2'); await page.clock.runFor(3000); await safe();
    await clear(); await page.clock.runFor(400);
    await P(() => { const p = window.__phone.p; p.jumpTo(-1.8, -2.6); }); await page.clock.runFor(600);
    await P(() => { const p = window.__phone.p; p.got = 10; const k = p.addBug(false, false, undefined, { ci: 4, at: { x: 0.4, y: 1.4 } }); window.__pf = k; [[1.7, 2.2], [-0.9, 2.4], [0.9, -0.1]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 3, 1][i] })); }); await page.clock.runFor(1050); await shot('puffer-tag'); await page.clock.runFor(4000); await shot('puffer-count');
    await P(() => { const p = window.__phone.p; p.sy.gold = 2; const k = window.__pf; p.jumpTo(k.x, k.y); }); await page.clock.runFor(650); await shot('puffer-popped'); await page.clock.runFor(700); await shot('star-earned'); await page.clock.runFor(2500);
    // slip on a splat
    await P(() => { const p = window.__phone.p; const k = p.things.find(k => k.kind === 'tox' && k.pop === undefined); if (k) { k.tm = 99; p.jumpTo(k.x + 2.2, k.y - 0.6); window.__sp = k; } }); await page.clock.runFor(600);
    await P(() => { const p = window.__phone.p; const k = window.__sp; if (k) p.jumpTo(k.x, k.y); }); await page.clock.runFor(420); await shot('splat-tag'); await page.clock.runFor(3500);
    await shot('after-splat');
  }
  if (part === 'red') {
    await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await page.clock.runFor(700); await safe();
    await P(() => { const p = window.__phone.p; p.got = 7; p.addBug(false, false, undefined, { aim: true }); }); await page.clock.runFor(450); await shot('red-ring-tag'); await page.clock.runFor(900); await shot('red-ring-tag2');
  }
  if (part === 'cards') {
    // lose card: a bug landed on him
    await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await page.clock.runFor(600);
    await P(() => { const p = window.__phone.p; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2 }; p.run = 9; p.got = 9; p.knock('Right in the flannel.', 4, 'bug'); }); await page.clock.runFor(2500); await page.waitForTimeout(300); await shot('lose-bug');
    await P(() => { window.__phone.p.tapNow(0, 0); }); await page.clock.runFor(700); await shot('ready-again');
    await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await page.clock.runFor(600);
    await P(() => { const p = window.__phone.p; p.run = 3; p.got = 3; p.letGo(); }); await page.clock.runFor(2500); await page.waitForTimeout(300); await shot('lose-grip');
    await P(() => { window.__phone.p.tapNow(0, 0); }); await page.clock.runFor(500);
    // win: first time, two stars
    await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await page.clock.runFor(600); await safe();
    await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.sy.bossPh = 'dead'; p.run = 31; p.sy.gold = 3; p.sy.big = 2; window.__wb = p.addBug(false, false, undefined, { at: { x: 1.2, y: 2.4 }, ci: 0 }); }); await page.clock.runFor(1300);
    await P(() => { const p = window.__phone.p; p.got = 24; const k = window.__wb; p.jumpTo(k.x, k.y); }); await page.clock.runFor(3200); await page.waitForTimeout(400); await shot('win-card');
    await P(() => { window.__phone.p.tapNow(0, 0); }); await page.clock.runFor(900); await page.waitForTimeout(500); await shot('map-driving'); await page.clock.runFor(2500); await page.waitForTimeout(2200); await shot('map-parked');
    await page.evaluate(() => document.querySelector('#rd .pin.no').click()); await page.clock.runFor(500); await shot('map-locked-tap');
    await page.evaluate(() => document.querySelector('#rd .ms').click()); await page.clock.runFor(400); await shot('guide');
    await page.evaluate(() => document.querySelector('#rd .guide').click()); await page.clock.runFor(300);
    await page.evaluate(() => document.querySelector('#rd .pin.ok').click()); await page.clock.runFor(700); await shot('ready-replay');
    await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.save.sg = [7, 1]; p.save.stars = [3, 1]; p.save.bugs = 163; p.save.spare = 1; p.save.tools = ['SQUEEGEE']; p.showMap(); }); await page.clock.runFor(600); await shot('map-star-gate');
    await page.evaluate(() => document.querySelector('#rd .pin.no').click()); await page.clock.runFor(500); await shot('map-star-gate-tap');
    await page.evaluate(() => document.querySelector('#rd .ms').click()); await page.clock.runFor(400); await shot('guide-more');
  }
  if (part === 'gate') {
    await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.save.sg = [1, 1]; p.save.stars = [1, 1]; p.save.bugs = 63; p.save.plays = 5; p.showMap(); }); await page.clock.runFor(600); await shot('map-star-gate');
    await page.evaluate(() => document.querySelector('#rd .pin.no').click()); await page.clock.runFor(500); await shot('map-star-gate-tap');
  }
  if (part === 'wiper') {
    await P(() => { const p = window.__phone.p; p.save.beaten = [0]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2 }; p.startLevel(1); }); await page.clock.runFor(500);
    await P(() => { window.__phone.p.flickNow(0.3, 1.2); }); await page.clock.runFor(600); await safe(); await clear(); await page.clock.runFor(400);
    await P(() => { const p = window.__phone.p; p.jumpTo(1.6, -1.5); }); await page.clock.runFor(600); await safe(); await P(() => { const p = window.__phone.p; p.wp.next = 0; }); await page.clock.runFor(900);
    for (let i = 0; i < 16; i++) { await page.clock.runFor(60); const c = await P(() => !!document.querySelector('#rd .cue')); if (c) { await shot('wiper-tap-cue'); await page.clock.runFor(250); await P(() => { window.__phone.p.flickNow(0, 0); }); break; } }
    await page.clock.runFor(200); await shot('wiper-over'); await page.clock.runFor(900); await shot('wiper-after');
  }
  if (part === 'stop2') {
    await P(() => { const p = window.__phone.p; p.save.beaten = [0]; p.save.sg = [3]; p.save.stars = [2]; p.save.bugs = 34; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2 }; p.startLevel(1); }); await page.clock.runFor(700); await shot('ready-new-here');
    await P(() => { window.__phone.p.flickNow(0.3, 1.2); }); await page.clock.runFor(600); await safe(); await clear(); await page.clock.runFor(400);
    await P(() => { const p = window.__phone.p; p.jumpTo(1.6, -1.5); }); await page.clock.runFor(600);
    await safe(); await P(() => { const p = window.__phone.p; p.wp.next = 0; }); await page.clock.runFor(700); await shot('wiper-banner');
    for (let i = 0; i < 12; i++) { await page.clock.runFor(100); const c = await P(() => !!document.querySelector('#rd .cue')); if (c) { await shot('wiper-tap-cue'); await P(() => { window.__phone.p.flickNow(0, 0); }); break; } }
    await page.clock.runFor(350); await shot('wiper-over'); await page.clock.runFor(1500); await safe();
    await P(() => { const p = window.__phone.p; p.addBug(false, false, undefined, { at: { x: -1.2, y: 2.2 }, ci: 5 }); p.addBug(false, false, undefined, { at: { x: 0.3, y: 2.6 }, ci: 0 }); }); await page.clock.runFor(1500);
    await P(() => { const p = window.__phone.p; const k = p.things.find(k => k.ci === 0 && k.pop === undefined && k.kind === 'small'); p.jumpTo(k.x, k.y); }); await page.clock.runFor(500); await shot('hothead-tag'); await page.clock.runFor(2500); await safe(); await clear(); await page.clock.runFor(500);
    await P(() => { const p = window.__phone.p; p.jumpTo(-1.5, -2.5); p.addBug(false, false, 'bee'); const b = p.things[p.things.length - 1]; b.x = 1.2; b.y = 2.4; }); await page.clock.runFor(1000); await shot('bee-tag'); await page.clock.runFor(3000);
    // too many bugs
    await clear(); await page.clock.runFor(300); await P(() => { const p = window.__phone.p; [[-2, 3], [0, 3.6], [2, 3], [-1.8, 0.8], [1.9, 0.6], [0.2, 1.6]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 3, 1][i % 3] })); }); await page.clock.runFor(1500); await P(() => window.__phone.p.goalText()); await page.clock.runFor(300); await shot('too-many-bugs'); await page.clock.runFor(2600);
    // boss: bar zone
    await clear(); await P(() => { const p = window.__phone.p; p.got = 30; p.bossStart(); }); await page.clock.runFor(900); await shot('boss-bar');
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
