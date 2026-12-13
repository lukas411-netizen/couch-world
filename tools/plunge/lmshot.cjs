const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 600, height: 600 } });
  const name = process.argv[2]; await p.goto('http://localhost:4173/tools/plunge/lm10.html?b=' + name); await p.waitForFunction(() => window.done, null, { timeout: 120000 });
  if (process.argv[3]) { const pts = JSON.parse(process.argv[3]); console.log(JSON.stringify(await p.evaluate((q) => window.pick(q), pts)), await p.evaluate(() => window.unit())); }
  else await p.screenshot({ path: '/tmp/lm-' + name.replace('/', '_') + '.png' }); await b.close(); })();
