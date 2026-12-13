// renders each goo belly to a transparent PNG: OUT/<key>-<n>.png
const { chromium } = require('playwright'); const fs = require('fs');
const OUT = process.env.OUT || '/tmp/belly'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 600, height: 600 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CON', m.text()));
  await p.goto('http://localhost:' + (process.env.PORT || 4173) + '/tools/belly/view.html?s=' + (process.env.S || 512)); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
  for (const k of (process.env.KEYS || 'gold,jack,porc,zap').split(',')) for (const [i, t] of (process.env.TS || '1.2').split(',').map(Number).entries()) {
    const d = await p.evaluate(([k, t, i]) => window.show(k, t, 0.3 + i * 0.9), [k, t, i]); fs.writeFileSync(`${OUT}/${k}-${i}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(k, i); }
  await b.close();
})();
