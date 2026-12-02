const { open } = require('./lib.cjs');
(async () => {
  const { browser, page, errors } = await open('', { seed: 4 });
  await page.evaluate(() => { const b = __game.book; for (const id of ['peeper','moth','flytrap','brick','crumb','crayon','lantern','golden','ghost','sockworm','lolly','ball','teeth','bunny','home','breath','kernel','fork','spoon','comb','oldremote','king','puff','tvdinner','carkeys','overdue','jelly','pencil','wisp','door','stairs','eye','whale']) b.see(id); });
  await page.evaluate(() => document.querySelector('#bookBtn').click());
  await page.waitForTimeout(2500);
  const h = await page.evaluate(() => { const g = document.querySelector('#bookGrid'); return [g.scrollHeight, g.clientHeight]; });
  console.log(h);
  for (let i = 0; i < 6; i++) { await page.screenshot({ path: `out/book${i}.png` }); await page.evaluate(() => { const g = document.querySelector('#bookGrid'); g.scrollTop += g.clientHeight - 40; }); await page.waitForTimeout(500); }
  console.log('errors', errors.slice(0, 8));
  await browser.close();
})();
