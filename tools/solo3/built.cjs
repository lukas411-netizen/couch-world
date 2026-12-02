// open the built test copy (served from the repo clone on :4180) as a brand new game, phone and desktop
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, h, n] of [[390, 844, 'phone'], [1280, 800, 'desk']]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true })).newPage(); const e = [];
    p.on('pageerror', (x) => e.push(x.message));
    await p.goto('http://localhost:4180/couch-solo/'); await p.waitForTimeout(9000);
    await p.screenshot({ path: `/home/user/shots/built_${n}.png` });
    console.log(n, e.join(' | ') || 'no errors');
  }
  await b.close();
})();
