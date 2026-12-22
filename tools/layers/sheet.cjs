// node sheet.cjs out.jpg query "js@@js@@..."  -> every step is one tile
const { chromium } = require('playwright');
(async () => {
  const [out, q, js, cols = 3] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5189/layers.html?shot' + q); await p.waitForFunction('window.LY && window.LY.ready', null, { timeout: 30000 });
  const steps = js.split('@@'), imgs = [];
  for (const s of steps) { const r = await p.evaluate(s); if (r !== undefined) console.log(JSON.stringify(r)); imgs.push(await p.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.85))); }
  const rows = Math.ceil(imgs.length / cols);
  await p.setViewportSize({ width: 844 * cols / 1.5 | 0, height: 390 * rows / 1.5 | 0 });
  await p.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(' + cols + ',1fr)">' + imgs.map((u) => '<img style="width:100%;display:block" src="' + u + '">').join('') + '</body>');
  await p.screenshot({ path: out, type: 'jpeg', quality: 85 }); await b.close();
})();
