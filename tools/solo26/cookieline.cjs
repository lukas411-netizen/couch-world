// round 30: a kicked hassle is knocked the way of the kick, falls, and is removed. Logs where it is every 0.2 s.
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&autopilot&god', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(1500); await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  const place = (ox, oy) => page.evaluate(([ox, oy]) => { const h = window.__h, B = window.__r21.B; const dx = B.x + ox - h.x, dy = B.y + oy - h.y; h.x += dx; h.y += dy; if (h.home) { h.home[0] += dx; h.home[1] += dy; } h.m.position.x = h.x; h.m.position.y = h.y; }, [ox, oy]);
  let ok = false; for (let i = 0; i < 6 && !ok; i++) { ok = await page.evaluate(() => { const h = window.__r19.spawn('cookie', false, 3); window.__h = h; return !!h; }); if (!ok) await page.clock.runFor(600); }
  await page.keyboard.down('ArrowRight'); await page.clock.runFor(100); await page.keyboard.up('ArrowRight');
  await place(0.95, 0.3); await page.mouse.click(195, 500);
  for (let i = 0; i < 6; i++) { await place(0.95, 0.3); await page.clock.runFor(30); if (!(await page.evaluate(() => window.__h.alive))) break; }
  await page.clock.runFor(60); console.log('bubbles:', await page.evaluate(() => [...document.querySelectorAll('.pop.say')].map((o) => o.textContent).join(' / '))); await page.screenshot({ path: 'tools/local/out/round35/1-cookie-line.png' });
  const log = [];
  for (let i = 0; i < 25; i++) { await page.clock.runFor(200); const s = await page.evaluate(() => { const h = window.__h, r = window.__r21; return { x: +h.x.toFixed(1), belowDad: +(r.B.y - h.y).toFixed(1), there: r.level.hazards.includes(h) }; }); log.push(s.there ? `x${s.x} ${s.belowDad > 0 ? s.belowDad + ' below' : -s.belowDad + ' above'}` : 'REMOVED'); if (!s.there) break; }
  console.log(log.join(' | '));
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
