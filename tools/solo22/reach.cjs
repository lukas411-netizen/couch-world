// round 22: with the help-up gone, is every seat still within a plain bounce of one below it? And how high is a plain bounce?
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  for (const seed of [3, 7, 11]) {
    const { browser, page, errors } = await open('?nohint&nointro&all&god', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed });
    await page.clock.runFor(1500);
    await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(6000);
    let apex = 0, y0 = null;
    for (let i = 0; i < 200; i++) { await page.clock.runFor(16); const b = await page.evaluate(() => ({ y: window.__r21.B.y, vy: window.__r21.B.vy })); if (y0 === null || b.y < y0) y0 = b.y; apex = Math.max(apex, b.y - y0); }
    const r = await page.evaluate(() => { const L = window.__r21.level; L.fill(900); const ps = L.platforms.filter((p) => !p.broken && p.type !== 'crumble').sort((a, b) => a.y - b.y);
      let worst = 0, bad = 0, near = 0; const why = {}; for (let i = 1; i < ps.length; i++) { let best = 99; for (let j = i - 1; j >= 0 && ps[i].y - ps[j].y < 8; j--) { const d = ps[i].y - ps[j].y; if (d > 0.3 && d < best) best = d; if (d > 3.6 && d < 5.4 && Math.abs(ps[i].x - ps[j].x) < ps[j].w / 2 + ps[i].w / 2 + 0.5) near++; } if (best < 90) { worst = Math.max(worst, best); if (best > 3.6) { bad++; const below = ps.filter((q) => q.y < ps[i].y - 0.3).pop(); const k = below.type + '/' + (below.look || ''); why[k] = (why[k] || 0) + 1; } } }
      return { why: JSON.stringify(why), n: ps.length, worst: +worst.toFixed(2), bad, near }; });
    console.log('seed', seed, 'bounce height seen', apex.toFixed(2), r, errors.filter((e) => !/404/.test(e)).slice(0, 3).join('\n'));
    await browser.close();
  }
})();
