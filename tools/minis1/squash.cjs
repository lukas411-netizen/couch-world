const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await p.route('http://g.local/**', r => { const u=new URL(r.request().url()); let f=path.join('/home/user/cw/dist', decodeURIComponent(u.pathname.replace(/^\/couch-world/,''))); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()) return r.fulfill({status:404,body:''});
    const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.json')?'application/json':'application/octet-stream'; r.fulfill({body:fs.readFileSync(f),contentType:ct}); });
  await p.goto('http://g.local/keira.html?nointro&nohint&from=400&god&autopilot&nominis');
  await p.waitForTimeout(15000); await p.click('#play').catch(()=>{});
  await p.waitForTimeout(62000);
  for (let k = 0; k < 60; k++) { const ok = await p.evaluate(() => { const c = window.__cam(); return window.__world.hazards.some(h => h.alive && h.life && Math.abs(h.y - c) < 3); }); if (ok) break; await p.waitForTimeout(500); }
  console.log(await p.evaluate(() => { window.__world.hzSpeed = 0.12; const c = window.__cam(), out = []; for (const h of window.__world.hazards) if (h.alive && h.life && Math.abs(h.y - c) < 3) { h.alive = false; out.push(h.life); } return out.join(','); }));
  for (let i = 0; i < 8; i++) { await p.screenshot({ path: `/tmp/cut/sq${i}.png` }); await p.waitForTimeout(250); }
  await b.close();
})();
