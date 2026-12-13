// screenshot an option sheet: node sheet.cjs in.html out.png
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1300, height: 900 } });
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(600); await p.screenshot({ path: process.argv[3], fullPage: true }); await b.close(); })();
