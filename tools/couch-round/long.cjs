const { open } = require('./lib.cjs');
(async () => {
  const seed = +process.argv[2] || 11;
  const { browser, page, errors } = await open('?autopilot', { seed });
  await page.evaluate(() => { window.__ft = []; let l = performance.now(); const f = (t) => { __ft.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); window.__game.play(1); });
  for (let i = 0; i < 9; i++) {
    await page.waitForTimeout(10000);
    const st = await page.evaluate(() => { let n = 0; __game.scene.traverse(() => n++); const ft = __ft.splice(0).sort((a, b) => a - b); return { s: __game.state, y: Math.round(__game.maxY * 2), c: __game.runBolts, nodes: n, plats: __game.level.platforms.length, haz: __game.level.hazards.length, fr: ft.length, med: Math.round(ft[ft.length >> 1]), p95: Math.round(ft[Math.floor(ft.length * 0.95)]), max: Math.round(ft[ft.length - 1]) }; });
    console.log(seed, i, JSON.stringify(st));
    if (st.s !== 'playing' && st.s !== 'play') await page.evaluate(() => window.__game.play(1));
  }
  console.log('errors', errors.slice(0, 8));
  await browser.close();
})();
