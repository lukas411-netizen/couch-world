const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5189/layers.html'); await p.waitForFunction('window.LY && !document.getElementById("loading")');
  const st = () => p.evaluate('({s:LY.game.state,x:Math.round(LY.hero.x),l:LY.hero.l,y:Math.round(LY.hero.y),steer:LY.input.steer,hop:!!LY.hero.hop})');
  await p.mouse.click(400, 200); await p.waitForTimeout(300); console.log('start', await st());
  await p.mouse.move(200, 300); await p.mouse.down(); await p.mouse.move(250, 302, { steps: 4 }); await p.waitForTimeout(1500); console.log('walk', await st());
  await p.mouse.move(252, 210, { steps: 4 }); await p.waitForTimeout(120); console.log('flick up', await st()); await p.waitForTimeout(900); console.log('after', await st());
  await p.mouse.move(252, 300, { steps: 4 }); await p.waitForTimeout(900); console.log('flick down', await st());
  await p.mouse.up(); await p.waitForTimeout(300); const a = await st(); await p.mouse.click(600, 200); await p.waitForTimeout(150); console.log('tap', a, await st());
  // slow drift up should not hop
  await p.mouse.move(200, 300); await p.mouse.down(); for (let i = 0; i < 30; i++) { await p.mouse.move(200 + i * 2, 300 - i * 2); await p.waitForTimeout(40); } console.log('slow diagonal', await st()); await p.mouse.up();
  await b.close();
})();
