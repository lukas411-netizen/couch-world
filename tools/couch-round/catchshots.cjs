const { open } = require('./lib.cjs');
(async () => {
  const W = Number(process.env.W || 390), H = Number(process.env.H || 844);
  const { browser, page, errors } = await open('', { w: W, h: H });
  for (const short of [1.5, 1.9]) {
    await page.evaluate(async () => { const G = window.__game; if (G.state === 'play') { G.gameOver(); await new Promise((r) => setTimeout(r, 1500)); } G.play(); for (let i = 0; i < 100 && G.state !== 'play'; i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 600)); });
    await page.evaluate((short) => {
      const G = window.__game, L = G.level, B = G.B; L.reset(1.2); L.topY = 1e9;
      const by = G.camY - 4.5; window.__by = by; const top0 = by + 0.17, apex = top0 + 15.5 * 15.5 / 64;
      L.add('normal', 0, by, 3.5); L.add('normal', 0.2, apex + short - 0.17, 1.3);
      B.x = 0; B.y = top0 + 0.02; B.vy = -0.5; B.vx = 0;
    }, short);
    for (let i = 0; i < 12; i++) { await page.screenshot({ path: `/home/user/shots/c${short}_${i}_${W}.png` }); await page.waitForTimeout(60); }
  }
  console.log(errors.length ? errors.join('\n') : 'no errors'); await browser.close();
})();
