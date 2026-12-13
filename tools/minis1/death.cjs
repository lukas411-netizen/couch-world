const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
(async () => {
  const st = process.argv[2], out = '/tmp/death-' + st; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.route('http://g.local/**', r => { const u=new URL(r.request().url()); let f=path.join('/home/user/cw/dist', decodeURIComponent(u.pathname.replace(/^\/couch-world/,''))); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()) return r.fulfill({status:404,body:''});
    const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.json')?'application/json':'application/octet-stream'; r.fulfill({body:fs.readFileSync(f),contentType:ct}); });
  await p.clock.install();
  await p.goto('http://g.local/keira.html?nointro&nohint&from=400&autopilot&nominis&nolvcard&death=' + st);
  await p.waitForTimeout(15000); await p.click('#play').catch(()=>{});
  await p.waitForTimeout(40000);
  const c0 = await p.evaluate(() => window.__cam()); for (let k = 0; k < 120; k++) { if (await p.evaluate(() => window.__climbing())) break; await p.waitForTimeout(500); }
  await p.waitForTimeout(2500);
  await p.clock.pauseAt(await p.evaluate(() => Date.now()) + 1500);
  await p.evaluate(() => window.__die());
  const t0 = Date.now();
  const pos = []; for (let i = 0; i < 70; i++) { await p.clock.runFor(40); pos.push(await p.evaluate(() => window.__dadAt())); await p.screenshot({ path: `${out}/f${String(i).padStart(3,'0')}.png` }); }
  fs.writeFileSync(out + '/pos.json', JSON.stringify(pos));
  console.log(st, 'frames in', (Date.now() - t0) / 1000, 's');
  await b.close();
})();
