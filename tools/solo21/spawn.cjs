// round 21: where the hassles come. Lays the climb far ahead and prints the height (m) and kind of each one, for a few seeds.
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  for (const seed of [3, 7, 11]) {
    const { browser, page, errors } = await open('?nohint&nointro&all&god', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed });
    await page.clock.runFor(1500);
    await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
    const r = await page.evaluate(() => { const L = window.__r21.level; L.fill(900); const hz = L.hazards.filter((h) => h.life).sort((a, b) => a.y - b.y);
      const ys = L.platforms.map((p) => p.y).sort((a, b) => a - b); const rowsBelow = (y) => ys.filter((v) => v < y).length;
      return { first: hz[0] && [Math.round(hz[0].y * 2), rowsBelow(hz[0].y)], n: hz.length, list: hz.map((h) => Math.round(h.y * 2) + ':' + h.life).join(' '), rows: L.rows }; });
    const ids = r.list.split(' ').map((s) => s.split(':')[1]); let rep = 0; for (let i = 1; i < ids.length; i++) if (ids[i] === ids[i - 1] || ids[i] === ids[i - 2]) rep++;
    console.log('seed', seed, 'first at', r.first, 'count', r.n, 'rows', r.rows, 'repeats within two:', rep, '\n', r.list, '\n', errors.filter((e) => !/404/.test(e)).slice(0, 3).join('\n'));
    await browser.close();
  }
})();
