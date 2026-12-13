// serves the bundled viewer and the repo files through page.route (no dev server needed)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 420 * process.argv[2].split(',').length }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => { if (m.type()==='error') console.log(m.text()); });
  await p.route('http://m1.local/**', async (route) => {
    const u = new URL(route.request().url()); let f;
    if (u.pathname === '/view.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body style="margin:0"><script type="module" src="/view.js"></script></body></html>' });
    if (u.pathname === '/view.js') f = '/tmp/m1/view.js'; else f = path.join('/home/user/cw', u.pathname);
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
  });
  await p.goto('http://m1.local/view.html?m=' + process.argv[2]);
  await p.waitForFunction(() => window.ready, null, { timeout: 180000 }); await p.waitForTimeout(300);
  await p.screenshot({ path: process.argv[3] }); await b.close();
})();
