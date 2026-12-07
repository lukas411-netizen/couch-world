const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 780, height: 600 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => console.log(m.text()));
  await p.route('http://m1.local/**', async (route) => {
    const u = new URL(route.request().url()); let f;
    if (u.pathname === '/flat.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body><script type="module" src="/flat.js"></script></body></html>' });
    if (u.pathname === '/flat.js') f = '/tmp/m1/flat.js'; else f = path.join('/home/user/cw/public', u.pathname);
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'image/png' });
  });
  await p.goto('http://m1.local/flat.html' + (process.env.LV ? '?lv=' + process.env.LV : '')); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
  const out = process.argv[2], N = Number(process.argv[3] || 250); fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < N; i++) { await p.evaluate(() => window.go(1 / 25)); await p.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.png` }); }
  console.log(await p.evaluate(() => JSON.stringify(globalThis.__mlog)));
  await b.close();
})();
