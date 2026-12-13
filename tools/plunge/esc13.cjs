// GET THEM ALL pictures: a bug about to leave, flying off, the HUD count, the win card (got away / clean sweep), the locked pin on the map
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/esc'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?x', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(2000);
  const P = (f, a) => page.evaluate(f, a);
  const fast = (on) => P((on) => { const p = window.__phone.p; if (on) { p._r ??= p.render; p.render = () => {}; } else if (p._r) p.render = p._r; }, on);
  const shot = async (name) => { await fast(false); await page.clock.runFor(34); await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png` }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); await fast(true); console.log(name, JSON.stringify(await P(() => { const q = window.__phone.p; return { esc: q.escN, got: q.got, ph: q.phase, r: q.result }; }))); };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0]; p.save.clean = []; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]; p.save.spare = 0; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(1); });
  await page.clock.runFor(400); await P(() => { const p = window.__phone.p; for (const k of ['ready', 'hint', 'tut']) p.ui[k].style.display = 'none'; p.flickNow(0.2, 1.0); p.bugHit = () => {}; p.lives = 99; p.gripMax = 1e9; p.knock = () => {}; p.wipe = () => {}; p.wp.next = 1e9; p.sw.next = 1e9; p.spawnT = 1e9; });
  await fast(true); await page.clock.runFor(1500);
  await P(() => { const p = window.__phone.p; p.spawnT = 1e9; for (const k of p.things) if (k.kind === 'small') { k.esc = 9.5; } });
  await page.clock.runFor(700); await shot('1-bye');
  await page.clock.runFor(2000); await shot('2-got-away');
  await page.clock.runFor(300); await shot('3-gone');
  await P(() => { const p = window.__phone.p; p.got = 999; p.win(); }); await page.clock.runFor(3500); await shot('4-win-card');
  await P(() => { const p = window.__phone.p; p.showMap(1); }); await page.clock.runFor(2500); await shot('5-map');
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
