const { open } = require('./lib.cjs');
(async () => {
  const seed = +process.argv[2] || 11;
  const { browser, page, errors } = await open('?autopilot', { seed });
  await page.evaluate(() => { window.__h = []; let l = performance.now(), np = 0; const seen = new Set(); const path = (o) => { const a = []; while (o && a.length < 4) { a.push(o.name || o.type); o = o.parent; } return a.join('<'); };
    const f = (t) => { const g = __game, r = g.renderer; const d = t - l; l = t; const p = r.info.programs.length; const fresh = []; g.scene.traverse(o => { if (o.material && !seen.has(o.uuid)) { seen.add(o.uuid); let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; fresh.push(path(o) + (vis ? '' : '(hid)')); } });
      if (d > 250 || p - np > 2) __h.push({ d: Math.round(d), y: Math.round(g.maxY * 2), s: g.state, prog: p - np, fresh: [...new Set(fresh)].slice(0, 40).join(' | ') }); np = p; requestAnimationFrame(f); }; requestAnimationFrame(f); window.__game.play(1); });
  for (let i = 0; i < 9; i++) { await page.waitForTimeout(10000); await page.evaluate(() => { if (__game.state === 'over') __game.play(1); }); }
  const h = await page.evaluate(() => __h);
  for (const x of h) console.log(JSON.stringify(x).slice(0, 1500));
  await browser.close();
})();
