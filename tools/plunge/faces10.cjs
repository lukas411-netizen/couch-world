// face poses on chosen bugs, big: SOLO=ci list (4 max). Shots rest/blink/scared/talk to OUT
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/f10'; fs.mkdirSync(OUT, { recursive: true }); const TAG = process.env.TAG || 'f';
(async () => {
  const { browser, page, errors } = await open('?sharp', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000);
  const P = (f, a) => page.evaluate(f, a);
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; });
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(2); });
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2.6, -4.2); }); await page.clock.runFor(700); await safe();
  const list = (process.env.SOLO || '7,8,9,10').split(',').map(Number);
  await P((list) => { const p = window.__phone.p; list.forEach((ci, i) => { const k = p.addBug(true, false, undefined, { at: { x: 0, y: 3.2 - i * 4.6 }, ci }); k.sc = 2.2; k.born = 1; });
    window.__f = (bl, bu, jw) => { for (const k of p.things) if (k.face) { k.face.uBlink.value.setScalar(bl); k.face.uBulge.value = bu; k.face.uJaw.value = jw; k.blT = 99; k.talkT = 99; } }; }, list);
  await page.clock.runFor(3000); await safe();
  for (const [n, bl, bu, jw] of [['rest', 0, 0, 0.1], ['blink', 1, 0, 0.1], ['scared', 0, 1, 1], ['talk', 0, 0, 0.8]]) {
    for (let i = 0; i < 3; i++) { await P(([bl, bu, jw]) => window.__f(bl, bu, jw), [bl, bu, jw]); await page.clock.runFor(8); }
    await P(([bl, bu, jw]) => window.__f(bl, bu, jw), [bl, bu, jw]); await page.clock.runFor(8); await page.screenshot({ path: `${OUT}/${TAG}-${n}.png`, clip: { x: 0, y: 60, width: 390, height: 700 } }); console.log('shot', n);
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
