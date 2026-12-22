// node shot.cjs out.jpg "js to run before the shot" [w h]
const { chromium } = require('playwright');
(async () => {
  const [out, js, w = 414, h = 896] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text()); });
  await p.goto('http://localhost:5188/suckers.html?shot' + (process.env.LOOK ? '&look=' + process.env.LOOK : '')); await p.waitForFunction('window.GS && window.GS.ready', null, { timeout: 30000 });
  const outs = out.split(','); const steps = (js || '').split('@@');
  for (let i = 0; i < outs.length; i++) { if (steps[i]) { const r = await p.evaluate(steps[i]); if (r !== undefined) console.log(JSON.stringify(r)); } await p.screenshot({ path: outs[i], type: 'jpeg', quality: 85 }); }
  await b.close();
})();
