// node tools/dabbler/mock.cjs : the loading screen takes as pictures (out/take-*.png)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const [n, img, logo] of JSON.parse(process.argv[2])) {
    await p.goto(`http://localhost:4173/tools/dabbler/mock.html?img=${img}&logo=${logo}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: `out/take-${n}.png` });
  }
  await b.close();
})();
