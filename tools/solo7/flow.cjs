// round 7 quick check: brand new game, title, jump in, climb, fall (spat out), again, fall, home. env W, H, OUT
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'flow', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&autopilot', { w: +(process.env.W || 390), h: +(process.env.H || 844) });
  let n = 0; const shot = async (name) => page.screenshot({ path: `${D}/${String(n++).padStart(2, '0')}_${name}.png` });
  const st = () => page.evaluate(() => ({ s: window.__game.state, m: Math.floor(window.__game.maxY * 2), geo: window.__r7.GEO.st, over: !document.getElementById('over').classList.contains('hidden') }));
  await page.waitForTimeout(3500); await shot('title');
  await page.click(process.env.PLAY || '#playBtn'); await page.waitForTimeout(4500); await shot('start'); console.log('start', JSON.stringify(await st()));
  await page.waitForTimeout(9000); await shot('climb'); console.log('climb', JSON.stringify(await st()));
  await page.evaluate(() => { if (window.__game.state === 'play') window.__r7.startSpit(); });
  await page.waitForTimeout(900); await shot('spit'); await page.waitForTimeout(3200); await shot('recap'); console.log('recap', JSON.stringify(await st()));
  await page.evaluate(() => document.getElementById('recap')?.classList.add('skip'));
  await page.click('#again'); await page.waitForTimeout(5000); await shot('again'); console.log('again', JSON.stringify(await st()));
  await page.evaluate(() => { if (window.__game.state === 'play') window.__r7.startSpit(); });
  await page.waitForTimeout(500); await page.mouse.click(200, 400); await page.waitForTimeout(1500); await shot('skipped'); console.log('skipped', JSON.stringify(await st()));
  await page.waitForTimeout(2500); await page.evaluate(() => document.getElementById('recap')?.classList.add('skip'));
  await page.click('#home'); await page.waitForTimeout(2000); await shot('home'); console.log('home', JSON.stringify(await st()));
  console.log('saves', await page.evaluate(() => Object.keys(localStorage).sort().join(' ')));
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 7x -geometry ${process.env.GEO || '280x606'}+2+2 -background '#222' ${D}.png`);
})();
