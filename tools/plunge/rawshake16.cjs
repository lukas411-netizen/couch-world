// how much does one of Luke's own bugs (road.ts RAW) move while it just sits on the glass? Numbers, beside a normal bug. PORT= KEY=doug node tools/plunge/rawshake16.cjs
const { open } = require('../couch-round/lib.cjs'); const KEY = process.env.KEY || 'doug';
(async () => {
  const { browser, page, errors } = await open('?sharp', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(3000);
  const P = (f, a) => page.evaluate(f, a);
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.hl && (p.hl.next = 1e9); });
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(0); });
  const ci = await P(async (key) => { const p = window.__phone.p; await p.loadKind(key); await p.loadKind('beetle'); return p.crit.findIndex((s) => s.calm && s.calm.userData.key === key); }, KEY);
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2.6, -3.6); }); await page.clock.runFor(700); await safe();
  await P((c) => { const p = window.__phone.p; window.__a = p.addBug(false, false, undefined, { at: { x: -1.5, y: 4.6 }, ci: c }); window.__b = p.addBug(false, false, undefined, { at: { x: 1.6, y: 4.6 }, ci: 3 }); }, ci); await safe();
  await page.clock.runFor(5000); await safe();
  const rows = { a: [], b: [] };
  for (let i = 0; i < 90; i++) { await page.clock.runFor(33); const r = await P(() => ['__a', '__b'].map((n) => { const b = window[n].body; return [b.rotation.z, b.position.x, b.position.y, b.scale.x, b.scale.y]; })); rows.a.push(r[0]); rows.b.push(r[1]); }
  const stat = (rs) => { const out = {}; ['rotZ', 'posX', 'posY', 'sclX', 'sclY'].forEach((n, j) => { const v = rs.map((r) => r[j]); let d = 0; for (let i = 1; i < v.length; i++) d = Math.max(d, Math.abs(v[i] - v[i - 1])); out[n] = `range ${(Math.max(...v) - Math.min(...v)).toFixed(3)} step ${d.toFixed(3)}`; }); return out; };
  console.log(KEY, stat(rows.a)); console.log('beetle', stat(rows.b));
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
