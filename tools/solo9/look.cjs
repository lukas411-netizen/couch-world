// round 9 look check: title + note, sheets, pokes, the roll chip, the best tag, new best, a sight, the ticket. env OUT, W, H
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs');
const OUT = process.env.OUT || 'r9', D = `/home/user/shots/${OUT}`; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 190, owned: [], skin: '', muted: true })); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: +(process.env.W || 390), h: +(process.env.H || 844), init });
  let n = 0; const shot = async (name) => { await page.screenshot({ path: `${D}/${String(n++).padStart(2, '0')}_${name}.png` }); };
  await page.waitForTimeout(3500); await shot('title');
  // pokes: find the screen spots by asking the page
  const spots = await page.evaluate(() => window.__r9.spots());
  console.log('spots', JSON.stringify(spots));
  for (let i = 0; i < 3; i++) { await page.mouse.click(spots.dad.x, spots.dad.y); await page.waitForTimeout(700); }
  await shot('dad3');
  await page.waitForTimeout(2800);
  for (let i = 0; i < 3; i++) { await page.mouse.click(spots.george.x, spots.george.y); await page.waitForTimeout(500); }
  await page.waitForTimeout(400); await shot('george3');
  await page.waitForTimeout(3000);
  await page.click('#noteBtn'); await page.waitForTimeout(500); await shot('secrets');
  await page.click('#sheetBack'); await page.waitForTimeout(300);
  // a climb: roll chip, best tag
  await page.evaluate(() => window.__game.play(0, false, true));
  await page.evaluate(() => { let x = 0; while (window.__game.maxY * 2 < 150 && x++ < 200) window.__r9.sim(0.25); });
  await page.waitForTimeout(900); await shot('tag');
  console.log('at', await page.evaluate(() => ({ m: Math.floor(window.__game.maxY * 2), s: window.__game.state, roll: document.getElementById('rollChip').textContent, tag: document.getElementById('bestTag').textContent })));
  await page.evaluate(() => { let x = 0; while (window.__game.maxY * 2 < 190.5 && x++ < 400) window.__r9.sim(0.05); });
  await page.waitForTimeout(350); await shot('newbest'); await page.waitForTimeout(700); await shot('newbest2');
  await page.evaluate(() => { let x = 0; while (window.__game.maxY * 2 < 262 && x++ < 400) window.__r9.sim(0.2); });
  for (let i = 0; i < 4; i++) { await page.waitForTimeout(500); await shot('sight' + i); }
  await page.evaluate(() => { if (window.__game.state === 'play') window.__r7.startSpit(); });
  await page.waitForTimeout(1500); await page.mouse.click(200, 300);
  await page.waitForFunction(() => !document.getElementById('over').classList.contains('hidden'), null, { timeout: 180000 });
  await page.evaluate(() => document.getElementById('recap')?.classList.add('skip')); await page.waitForTimeout(600); await shot('ticket');
  await page.click('#home'); await page.waitForTimeout(2500); await shot('home');
  await page.click('#floorsBtn'); await page.waitForTimeout(500); await page.evaluate(() => { document.getElementById('sheetBody').scrollTop = 99999; }); await page.waitForTimeout(200); await shot('floors');
  console.log('saves', await page.evaluate(() => ['roll.v1', 'sights.v1', 'secrets.v1', 'warm.v1', 'pennies.v1'].map((k) => k + '=' + localStorage.getItem(k)).join(' ')));
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
})();
