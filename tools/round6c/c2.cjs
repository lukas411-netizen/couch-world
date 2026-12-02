// Round 6c, Couch World: the speaker button is gone when you come from the house (the house Settings decide), it stays when the
// game is opened on its own, and the Book's found pages are left for the house notebook.
// Needs `npx vite preview --port 4175` on a VITE_STAGE=1 build.   node tools/round6c/c2.cjs [outdir]
const { chromium } = require('playwright');
const OUT = process.argv[2] || '/home/user/r6c/shots/cw/';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (query, ls = {}) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.addInitScript((ls) => { for (const [k, v] of Object.entries(ls)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, ls); await page.goto('http://localhost:4175/keira.html' + query); await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 }); return { ctx, page, errors }; };
  let fail = 0; const ok = (name, v) => { console.log(v ? 'ok  ' : 'FAIL', name); if (!v) fail++; };
  // from the house, with the house's sound off and music on
  let { ctx, page, errors } = await open('?from=house&hero=mila', { 'kmhouse.sound.off': '1', 'kmhouse.music.off': '0' });
  await page.evaluate(() => { const s = [...document.querySelectorAll('button')].find((b) => /skip/i.test(b.textContent)); if (s) s.click(); });
  await page.waitForTimeout(1500); await page.screenshot({ path: OUT + 'house-title.png' });
  ok('from the house: no speaker button', await page.evaluate(() => getComputedStyle(document.getElementById('soundBtn')).display === 'none'));
  await page.evaluate(() => window.__game.play(1)); await page.waitForTimeout(2500); await page.screenshot({ path: OUT + 'house-play.png' });
  await page.evaluate(() => { __game.book.see('peeper'); __game.book.see('bunny'); __game.gameOver(); }); await page.waitForTimeout(2500); await page.screenshot({ path: OUT + 'house-over.png' });
  const pages = await page.evaluate(() => JSON.parse(localStorage.getItem('ung_book.next.pages') || 'null'));
  ok('book pages left for the house', !!pages && pages.total > 40 && pages.pages.some((p) => p[0] === 'peeper' && p[1] === 'Lint Peeper' && p[4] >= 1));
  console.log('pages', pages && pages.pages.length, 'of', pages && pages.total, 'errors', errors.slice(0, 5));
  ok('no page errors (house)', errors.length === 0); await ctx.close();
  // on its own
  ({ ctx, page, errors } = await open(''));
  await page.waitForTimeout(1500); await page.screenshot({ path: OUT + 'alone-title.png' });
  ok('on its own: the speaker button is there', await page.evaluate(() => getComputedStyle(document.getElementById('soundBtn')).display !== 'none'));
  ok('no page errors (alone)', errors.length === 0); await ctx.close();
  await browser.close(); console.log(fail ? 'FAILED ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0);
})();
