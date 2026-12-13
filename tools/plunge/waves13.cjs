// ?waves pictures: the buzz/dark build, the swarm landing, the calm (sun + one line), the bar bumps. LV= OUT= TAG=
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/wv'; fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'w', LV = +(process.env.LV || 1);
(async () => {
  const { browser, page, errors } = await open('?waves' + (process.env.Q || ''), { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(2000);
  const P = (f, a) => page.evaluate(f, a);
  const fast = (on) => P((on) => { const p = window.__phone.p; if (on) { p._r ??= p.render; p.render = () => {}; } else if (p._r) p.render = p._r; }, on);
  const st = () => P(() => { const q = window.__phone.p; return { wp: q.wp.phase, wpn: +(q.wp.next - q.time).toFixed(1), sw: q.sw.phase, live: q.things.filter((k) => k.kind === 'small' && q.live(k)).length, wv: { i: q.wv.i, st: q.wv.st, t: +q.wv.t.toFixed(2), dark: +q.wv.dark.toFixed(2), sun: +q.wv.sun.toFixed(2) }, got: q.got, bugs: q.bugs(), ph: q.phase, car: q.ui.car.classList.contains('on') ? q.ui.car.textContent : '' }; });
  const shot = async (name) => { await fast(false); await page.clock.runFor(34); await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${TAG}-${name}.png` }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); await fast(true); console.log(name, JSON.stringify(await st())); };
  const safe = () => P(() => { const p = window.__phone.p; p.bugHit = () => {}; p.lives = 99; p.gripMax = 1e9; p.knock = () => {}; p.wipe = () => {}; });
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.spare = 0; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, LV);
  await page.clock.runFor(400); await P(() => { const p = window.__phone.p; for (const k of ['ready', 'hint', 'tut']) p.ui[k].style.display = 'none'; p.flickNow(0.2, 1.0); });
  await safe(); await fast(true);
  // the flow, then the buzz before swarm 1, the swarm, the wiper ends it, the breath, the flow again
  await page.clock.runFor(2500); await shot('1-flow');
  await P(() => { const p = window.__phone.p; p.got = p.wvEnd(0) - 5; p.hudDraw(); });
  await page.clock.runFor(1300); await shot('2-build');
  await page.clock.runFor(1200); await shot('3-swarm-lands');
  await page.clock.runFor(2000); await shot('4-swarm');
  await P(() => { const p = window.__phone.p; p.got = p.wvEnd(0); p.hudDraw(); });
  if (process.env.TRACE) { for (let i = 0; i < 25; i++) { await page.clock.runFor(100); console.log(JSON.stringify(await P(() => { const q = window.__phone.p; return [+q.time.toFixed(2), q.wv.st, q.wv.swept, q.wp.phase, +(q.wp.next - q.time).toFixed(2), q.bugs()]; }))); } }
  for (const t of [1500, 500, 500]) { await page.clock.runFor(t); await shot('5-wipe-' + t + '-' + (Date.now() % 997)); }
  await page.clock.runFor(1000); await shot('6-breath');
  await page.clock.runFor(1500); await shot('7-flow-again');
  await page.clock.runFor(2500); await shot('8-flow-later');
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
