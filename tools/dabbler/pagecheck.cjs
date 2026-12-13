// node tools/dabbler/pagecheck.cjs [w h] : stills of the /dabbler/ splash page at set moments (out/pg-*.png)
const { chromium } = require('playwright');
(async () => {
  const w = +(process.argv[2] || 390), h = +(process.argv[3] || 844);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:${process.env.PORT || 4173}/dabbler/index.html`);
  await p.waitForFunction(() => document.querySelector('#title i.on'), null, { timeout: 20000 });
  const t0 = Date.now() - 450;
  for (const t of [1.2, 2.3, 3.0, 3.5, 5.6, 6.4, 7.6, 8.6]) { const wait = t * 1000 - (Date.now() - t0); if (wait > 0) await p.waitForTimeout(wait);
    await p.screenshot({ path: `out/pg-${w}-${t}.png` }); console.log(t, await p.evaluate(() => { const v = [...document.querySelectorAll('video')].find((v) => getComputedStyle(v).display !== 'none'); return `vid ${v.currentSrc.split('/').pop()} t=${v.currentTime.toFixed(2)} rs=${v.readyState}`; })); }
  console.log(errs.join(' | ') || 'no errors'); await b.close();
})();
