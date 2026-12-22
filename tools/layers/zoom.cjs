// node zoom.cjs out.jpg query "js@@js@@..." [cols] [box]  -> every step is one tile cropped around the hero
const { chromium } = require('playwright');
(async () => {
  const [out, q, js, cols = 6, box = 230] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5189/layers.html?shot' + q); await p.waitForFunction('window.LY && window.LY.ready', null, { timeout: 30000 });
  const steps = js.split('@@'), imgs = [];
  for (const s of steps) { const r = await p.evaluate(s); if (r !== undefined) console.log(JSON.stringify(r)); imgs.push(await p.evaluate((B) => { const c = document.getElementById('c'), [x, y] = LY.at(), o = document.createElement('canvas'); o.width = o.height = B; const g = o.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, B, B); g.drawImage(c, x - B / 2, y - B * 0.72, B, B, 0, 0, B, B); return o.toDataURL('image/jpeg', 0.88); }, +box * 2)); }
  const rows = Math.ceil(imgs.length / cols), W = Math.min(1500, cols * 250);
  await p.setViewportSize({ width: W / 2, height: Math.ceil(W / cols * rows / 2) });
  await p.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(' + cols + ',1fr)">' + imgs.map((u) => '<img style="width:100%;display:block" src="' + u + '">').join('') + '</body>');
  await p.screenshot({ path: out, type: 'jpeg', quality: 85 }); await b.close();
})();
