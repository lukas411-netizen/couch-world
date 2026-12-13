// round 30: no spring within 8 units (16 m) of a hassle. Lays six climbs and counts the pairs that are closer.
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  for (const seed of [3, 7, 11, 19, 23, 42]) {
    const { browser, page, errors } = await open('?nohint&nointro&all&god', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed });
    await page.clock.runFor(1500); await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(6000);
    const r = await page.evaluate(() => { const L = window.__r21.level; L.fill(900); const hz = L.hazards.filter((h) => h.life), sp = L.platforms.filter((p) => p.type === 'spring'); let close = 0, nearest = 99;
      for (const h of hz) for (const p of sp) { const d = Math.abs(p.y - h.y); nearest = Math.min(nearest, d); if (d < 7) close++; }
      return { hassles: hz.length, springs: sp.length, tooClose: close, nearestMetres: +(nearest * 2).toFixed(1) }; });
    console.log('seed', seed, JSON.stringify(r), errors.filter((e) => !/404/.test(e)).slice(0, 3).join('\n'));
    await browser.close();
  }
})();
