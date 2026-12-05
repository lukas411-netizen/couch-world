// round 27: no seat right above a hassle's head. Lays three climbs and counts seats inside the clear air over each hassle.
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  for (const seed of [3, 7, 11, 19, 23, 42]) {
    const { browser, page, errors } = await open('?nohint&nointro&all&god', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed });
    await page.clock.runFor(1500); await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(6000);
    const r = await page.evaluate(() => { const L = window.__r21.level; L.fill(900); const hz = L.hazards.filter((h) => h.life); let over = 0, closest = 99;
      for (const h of hz) for (const p of L.platforms) { const dy = p.y - h.y; if (dy > 0.2 && dy < 3.6 && Math.abs(p.x - h.x) < p.w / 2 + 0.6) { over++; (window.__why = window.__why || []).push(h.life + (h.plat ? '' : '(float)') + ' ' + p.type + '/' + (p.look || '') + (p.drift ? ' drift' : '') + ' dy' + dy.toFixed(1) + ' dx' + (p.x - h.x).toFixed(1) + ' w' + p.w.toFixed(1) + ' pi' + L.platforms.indexOf(p) + ' hpi' + L.platforms.indexOf(h.plat) + ' hx' + h.x.toFixed(1) + ' hplatx' + (h.plat ? h.plat.x.toFixed(1) : '-') + ' py' + p.y.toFixed(1) + ' rows:' + L.platforms.slice(L.platforms.indexOf(h.plat), L.platforms.indexOf(p) + 1).map((q) => q.type + '@' + q.x.toFixed(1) + ',' + q.y.toFixed(1)).join(';')); closest = Math.min(closest, dy); } }
      return { hassles: hz.length, seatsOverAHassle: over, closest: over ? +closest.toFixed(2) : null, why: (window.__why || []).join(' | ') }; });
    console.log('seed', seed, JSON.stringify(r), errors.filter((e) => !/404/.test(e)).slice(0, 3).join('\n'));
    await browser.close();
  }
})();
