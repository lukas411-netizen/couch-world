// close-ups of single bugs, big: SOLO=ci list e.g. 0,3,6. OUT=, TAG=
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/b9'; fs.mkdirSync(OUT, { recursive: true }); const TAG = process.env.TAG || 's';
(async () => {
  const { browser, page, errors } = await open('?sharp' + (process.env.Q || ''), { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 2), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000);
  const P = (f, a) => page.evaluate(f, a);
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; });
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(2); });
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2.6, -4.2); }); await page.clock.runFor(700); await safe();
  const list = (process.env.SOLO || '0,3,6').split(',').map((v) => isNaN(+v) ? v : +v);   // numbers = CRIT index, bee/spider/frog = the specials
  await P((list) => { const p = window.__phone.p; list.forEach((ci, i) => { const sp = typeof ci === 'string' ? ci : undefined; const k = p.addBug(true, false, sp, { at: { x: i % 2 ? 1.3 : -1.3, y: 4.6 - i * 3.1 }, ...(sp ? {} : { ci }) }); k.sc = 1.6; k.born = 1; }); }, list); await safe();
  for (const at of (process.env.AT || '3000,6000,12000').split(',').map(Number)) { await page.clock.runFor(at === 3000 ? 3000 : at - 3000); await safe(); await page.screenshot({ path: `${OUT}/${TAG}-${at}.png` }); console.log('shot', at); }
  if (process.env.GIF) for (let i = 0; i < +process.env.GIF; i++) { await page.clock.runFor(60); await safe(); await page.screenshot({ path: `${OUT}/${TAG}-f${String(i).padStart(3, '0')}.png`, clip: { x: 0, y: 40, width: 390, height: 720 } }); }
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
