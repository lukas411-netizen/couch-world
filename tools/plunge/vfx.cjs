// effects pass pictures. SCENE=burst|land|hail|power|wiper|win|pick  OUT= TAG= PORT=  frames at FR=ms,ms,... after the trigger
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/vfx'; fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'a', SCENE = process.env.SCENE || 'burst', FR = (process.env.FR || '60,140,260,500').split(',').map(Number);
const CLIP = process.env.FULL ? undefined : { x: 0, y: 60, width: 390, height: 560 };
(async () => {
  const { browser, page, errors } = await open('?sharp', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(3000);
  const P = (f, a) => page.evaluate(f, a);
  let last = 0; const frames = async () => { last = 0; for (const t of FR) { await page.clock.runFor(t - last); last = t; await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${TAG}-${SCENE}-${String(t).padStart(4, '0')}.png`, clip: CLIP }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log('shot', t); } };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; });
  const lv = { hail: 3 }[SCENE] ?? 2;
  const hang = async (x, y) => { await P(([x, y]) => { const p = window.__phone.p; p.jumpTo(x, y); }, [x, y]); await page.clock.runFor(600); await safe(); };
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, lv);
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe();
  if (SCENE !== 'hail') await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2.0, -2.6); });
  await page.clock.runFor(700); await safe();
  const bugs = () => P(() => { const p = window.__phone.p; [[-2.1, 4.6], [0.3, 5.2], [2.2, 4.3], [-1.9, 1.9], [0.1, 2.4], [2.1, 1.6]].forEach(([x, y], i) => { const k = p.addBug(false, false, undefined, { at: { x, y }, ci: i }); if (k && k.swell !== undefined) { k.swell = undefined; if (k.ring) k.ring.visible = false; } }); });
  if (SCENE === 'burst') { await bugs(); await page.clock.runFor(2600); await safe(); await P(() => { const p = window.__phone.p; const k = p.things.filter((k) => k.kind === 'small' && k.pop === undefined).sort((a, b) => Math.hypot(a.x - 0.1, a.y - 2.4) - Math.hypot(b.x - 0.1, b.y - 2.4))[0]; p.jumpTo(k.x, k.y); }); await page.clock.runFor(Math.max(0, +(process.env.JT || 300))); }
  if (SCENE === 'land') { await bugs(); }
  if (SCENE === 'power') { await bugs(); await page.clock.runFor(2600); await safe(); await hang(-1.2, -0.5); await P(() => { const p = window.__phone.p; p.pw = 99; p.power(); }); await page.clock.runFor(+(process.env.JT || 900)); }
  if (SCENE === 'wiper') { await hang(0.2, 0.6); await P(() => { const p = window.__phone.p; p.wp.next = p.time; }); await page.clock.runFor(1500); }
  if (SCENE === 'hail') { await hang(0.2, 0.8); await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.hl.phase = 'calm'; p.hl.t = 0; p.hl.gap = 0; }); await page.clock.runFor(+(process.env.JT || 1700)); }
  if (SCENE === 'win') { await bugs(); await page.clock.runFor(2000); await hang(0.2, 1.2); await P(() => { const p = window.__phone.p; p.got = 999; p.win(); }); await page.clock.runFor(+(process.env.JT || 0)); }
  if (SCENE === 'pick') { await P(() => { const p = window.__phone.p; p.addBugCoin(0, 1, 5); p.drink && p.drink(); }); }
  await frames();
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
