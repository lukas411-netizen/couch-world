// node shot.cjs out1.jpg,out2.jpg "js@@js" [w h] [query]   (vite dev on 5189)
const { chromium } = require('playwright');
(async () => {
  const [out, js, w = 844, h = 390, q = ''] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text()); });
  await p.goto('http://localhost:5189/layers.html?shot' + q); await p.waitForFunction('window.LY && window.LY.ready', null, { timeout: 30000 });
  const outs = out.split(','); const steps = (js || '').split('@@');
  for (let i = 0; i < outs.length; i++) { if (steps[i]) { const r = await p.evaluate(steps[i]); if (r !== undefined) console.log(JSON.stringify(r)); } await p.screenshot({ path: outs[i], type: 'jpeg', quality: 82 }); }
  await b.close();
})();
