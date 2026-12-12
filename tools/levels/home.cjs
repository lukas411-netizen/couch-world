// The start screen as it is now, then with whatever MOCK (a js file path) injects.  PORT=5174 node tools/levels/home.cjs out.png [mock.js]
const { open } = require('../couch-round/lib.cjs'); const fs = require('fs');
(async () => {
  const [out, mock] = process.argv.slice(2);
  const { browser, page, errors } = await open('?nohint', { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}')}catch(e){}`, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500);
  await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
  if (!mock) await page.screenshot({ path: out });
  else { const d = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
    await page.evaluate((i) => { window.__img = i; window.__home = [document.getElementById('climb').outerHTML]; }, { l1: d(process.env.L1), l2: d(process.env.L2) });
    for (const m of ['A', 'B', 'B2']) { await page.evaluate((mm) => { window.__mode = mm; }, m); await page.evaluate(fs.readFileSync(mock, 'utf8')); await page.screenshot({ path: out.replace('.png', '-' + m + '.png') });
      await page.evaluate(() => { document.getElementById('climb').outerHTML = window.__home[0]; document.querySelectorAll('#who .lvfam').forEach((e) => e.remove()); }); } }
  if (process.env.DUMP) console.log(await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 14 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && r.top < 844 && e.children.length < 3 && e.id; }).map((e) => { const r = e.getBoundingClientRect(); return e.tagName + '#' + e.id + '.' + e.className + ' ' + [r.left, r.top, r.width, r.height].map(Math.round).join(',') + ' ' + (e.textContent || '').slice(0, 30); }).join('\n')));
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
