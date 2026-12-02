// round 8 quick check: a brand new player. Story skipped, title, jump in, the teaching picture, climb, fall, ticket, share button, again, home.
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'new', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?nointro&autopilot&teach', { w: +(process.env.W || 390), h: +(process.env.H || 844) });
  let n = 0; const shot = async (name) => page.screenshot({ path: `${D}/${String(n++).padStart(2, '0')}_${name}.png` });
  const st = () => page.evaluate(() => ({ s: window.__game.state, m: Math.floor(window.__game.maxY * 2), teach: !document.getElementById('teach').classList.contains('hidden'), share: !document.getElementById('shareBtn').classList.contains('hidden'), marks: window.__r8.LM.on.length }));
  await page.waitForTimeout(3500); await shot('title');
  await page.click(process.env.PLAY || '#startBtn'); await page.waitForTimeout(4200); await shot('teach'); console.log('start', JSON.stringify(await st()));
  await page.waitForTimeout(1500); await shot('teach2');
  await page.waitForTimeout(9000); await shot('climb'); console.log('climb', JSON.stringify(await st()));
  await page.evaluate(() => { if (window.__game.state === 'play') window.__r7.startSpit(); });
  await page.waitForTimeout(1500); await shot('spit'); await page.waitForTimeout(3500); await shot('recap'); console.log('recap', JSON.stringify(await st()));
  await page.evaluate(() => document.getElementById('recap')?.classList.add('skip')); await page.waitForTimeout(400); await shot('recap2');
  await page.click('#again'); await page.waitForTimeout(5000); await shot('again'); console.log('again', JSON.stringify(await st()));
  await page.evaluate(() => { if (window.__game.state === 'play') window.__r7.startSpit(); });
  await page.waitForTimeout(5000); await page.evaluate(() => document.getElementById('recap')?.classList.add('skip'));
  await page.click('#home'); await page.waitForTimeout(2000); await shot('home'); console.log('home', JSON.stringify(await st()));
  console.log('saves', await page.evaluate(() => Object.keys(localStorage).sort().join(' ')));
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 5x -geometry ${process.env.GEO || '390x844'}+2+2 -background '#222' ${D}.png`);
})();
