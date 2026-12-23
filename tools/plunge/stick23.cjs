// bugs planted on the glass (Luke 2026-12-23): close-ups of the Driveway bugs walking, standing and hopping. SOLO=ci list, FR=frames, STEP=ms, PORT=, OUT=, Q=
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/st'; fs.mkdirSync(OUT, { recursive: true }); const TAG = process.env.TAG || 's';
(async () => {
  const { browser, page, errors } = await open('?sharp' + (process.env.Q || ''), { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000);
  const P = (f, a) => page.evaluate(f, a);
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; });
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(+(new URLSearchParams(location.search).get('shotlv') || 0)); });
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2.6, -4.2); }); await page.clock.runFor(700); await safe();
  const list = (process.env.SOLO || '53,54,56').split(',').map(Number), gaits = (process.env.GAIT || 'crawl,hop,crawl').split(',');
  await P(([list, gaits]) => { const p = window.__phone.p; list.forEach((ci, i) => { const k = p.addBug(true, false, undefined, { at: { x: i % 2 ? 1.2 : -1.2, y: 4.4 - i * 3.0 }, ci }); k.sc = 1.5; k.born = 1; k.gait = gaits[i % gaits.length]; k.hd = 0.4 + i * 2; k.gT = 0.5; k.gPh = 0; k.spT = 99; }); }, [list, gaits]); await safe();
  const n = +(process.env.FR || 6), step = +(process.env.STEP || 500);
  await page.clock.runFor(+(process.env.PRE || 900));
  for (let i = 0; i < n; i++) { await page.clock.runFor(step); await safe(); if (process.env.DBG) console.log(JSON.stringify(await P(() => window.__phone.p.things.filter((k) => k.body && k.pop === undefined).map((k) => [k.ci, !!k.hop, +(k.wga ?? -1).toFixed(2), !!k.wfx, k.wfx?.visible, +(k.stp ?? -1).toFixed(2), k.gs?.ph, +k.y.toFixed(2), +(k.face?.uWalk?.value ?? -1).toFixed(2)])))); await page.screenshot({ path: `${OUT}/${TAG}-${String(i).padStart(2, '0')}.jpg`, quality: 85, clip: { x: 0, y: 60, width: 390, height: 700 } }); }
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
