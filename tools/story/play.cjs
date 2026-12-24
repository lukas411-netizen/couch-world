// node tools/story/play.cjs [outdir] : plays THE HOUSE start to finish by using things in order, and checks the quest state after each step.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const out = process.argv[2] || '/tmp/storyplay', GAS = process.argv[3] === 'gas';   // node tools/story/play.cjs <outdir> gas [items] = the gas station (items = what Dad brings, e.g. goo,coins) fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${process.env.PORT || 5183}/story.html?manual&reset&dpr=1&noshadow${GAS ? '&at=gas' + (process.argv[4] ? '&items=plunger,' + process.argv[4] : '') : ''}`); await page.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  const settle = async (shot) => { let lines = []; for (let i = 0; i < 400; i++) { const st = await page.evaluate(() => { __story.step(0.05, 10); const s = __story.state(); if (s.talking) { const l = s.line; __story.skip1?.(); return { ...s, l }; } return s; });
      if (st.talking) { if (shot && !lines.length) await page.screenshot({ path: `${out}/${shot}.jpg`, type: 'jpeg', quality: 80 }); lines.push(st.line); await page.evaluate(() => { const s = __story; s.tap(5, 5); s.tap(5, 5); }); continue; }
      const moving = await page.evaluate(() => __story.moving());
      if (!st.busy && !moving) return lines; await page.waitForTimeout(st.busy ? 120 : 0); } return ['TIMEOUT']; };
  await page.waitForTimeout(700); console.log('intro:', (await settle('00-intro')).join(' | '));
  const steps = GAS ? (process.env.STEPS || 'truck,pump1,pump2,dot,sis,dot,sis,sis2,dale,deer,bro,capsule,payphone,capsule,deer,bro2,dale,dot,dale,slush,coon,green,pump1,pump1,orange,slush,orange,radio,board,ice,payphone,truck,truck').split(',') : ['gary', 'bro', 'fridge', 'sis', 'couch', 'couch', 'couch', 'sis', 'fridge', 'jar', 'table', 'phone', 'tv', 'plant', 'gary', 'goo', 'truck', 'bro', 'sis', 'truck', 'bench', 'truck'];
  let n = 1; for (const id of steps) { const ok = await page.evaluate((id) => { const it = __story.its.find((i) => i.id === id); if (!it || (it.on && !it.on())) return false; __story.useIt(it); return true; }, id);
    const lines = ok ? await settle(String(n).padStart(2, '0') + '-' + id) : ['(not there)']; const st = await page.evaluate(() => __story.state()); console.log(`${id}: ${lines.join(' | ')}\n   -> items [${st.items}] flags [${Object.keys(st.f)}]`); n++; }
  await page.waitForTimeout(2500); console.log('end:', (await settle('99-end')).join(' | ')); await page.evaluate(() => __story.step(0.05, 30)); await page.screenshot({ path: `${out}/99-endcard.jpg`, type: 'jpeg', quality: 80 });
  console.log('final', JSON.stringify(await page.evaluate(() => __story.state()))); if (errors.length) console.log('errors', errors.slice(0, 8)); await browser.close();
})();
