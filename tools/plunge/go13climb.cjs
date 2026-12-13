// the big green GO in the couch climb (2026-12-13): a fall, GO there at once, a tap anywhere goes straight back in
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/go13c'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&all', { page: '/keira.html', w: 390, h: 844, init, dpr: +(process.env.DPR || 1) });
  let n = 0; const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); };
  const st = () => page.evaluate(() => ({ s: window.__game.state, go: document.getElementById('goBig')?.className, over: !document.getElementById('over').classList.contains('hidden') }));
  await page.waitForTimeout(3000);
  await page.evaluate(() => window.__game.play(4, false, true)); await page.waitForTimeout(4000);
  await page.evaluate(() => window.__r7.startSpit()); await page.waitForTimeout(300);
  console.log('just fell', JSON.stringify(await st())); await shot('fell');
  await page.waitForTimeout(2600); console.log('landed', JSON.stringify(await st())); await shot('family-talking');
  // tap anywhere
  await page.mouse.click(200, 300); await page.waitForTimeout(800); console.log('tap anywhere', JSON.stringify(await st())); await shot('back-in');
  // second fall, tap right away mid-tumble
  await page.waitForTimeout(2000); await page.evaluate(() => window.__r7.startSpit()); await page.waitForTimeout(150);
  await page.mouse.click(100, 200); await page.waitForTimeout(800); console.log('tap mid-tumble', JSON.stringify(await st()));
  // third fall: wait for the whole talk, the ticket
  await page.waitForTimeout(2000); await page.evaluate(() => window.__r7.startSpit()); await page.waitForTimeout(12000); await page.waitForTimeout(500);
  console.log('waited', JSON.stringify(await st())); await shot('ticket');
  await page.click('#goBig', { force: true }); await page.waitForTimeout(800); console.log('GO on ticket', JSON.stringify(await st()));
  console.log(errors.slice(0, 6).join('\n') || 'no errors');
  await browser.close();
})();
