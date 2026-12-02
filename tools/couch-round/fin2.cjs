const { open } = require('./lib.cjs');
(async () => {
  let { browser, page, errors } = await open('?from=house&hero=mila', { seed: 3 });
  await page.evaluate(() => { const s = [...document.querySelectorAll('button')].find(b => /skip/i.test(b.textContent)); if (s) s.click(); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'out/fin_title.png' });
  await page.evaluate(() => window.__game.play(1));
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'out/fin_play.png' });
  await page.evaluate(() => { __game.runBolts; __game.gameOver(); });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'out/fin_over.png' });
  console.log('errors', errors.slice(0, 8));
  await browser.close();
  // the Book with everything met
  ({ browser, page, errors } = await open('', { seed: 4 }));
  await page.evaluate(() => { const b = __game.book; for (const id of Object.keys(b.pics || {})) b.see(id); });
  const n = await page.evaluate(() => { const b = __game.book; return [b.found, Object.keys(b.log).length]; });
  console.log('book', n);
  await page.evaluate(() => document.querySelector('#bookBtn').click());
  await page.waitForTimeout(1500);
  if (n[0] < 10) { await page.evaluate(() => { const b = __game.book; document.querySelectorAll('#bookGrid > *').length; }); }
  await page.screenshot({ path: 'out/book0.png' });
  for (let i = 1; i < 6; i++) { await page.evaluate(() => { document.querySelector('#bookGrid').scrollTop += 700; }); await page.waitForTimeout(400); await page.screenshot({ path: `out/book${i}.png` }); }
  console.log('errors', errors.slice(0, 8));
  await browser.close();
})();
