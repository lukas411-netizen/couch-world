// round 15: pictures of every screen for the polish audit. env W, H, SHOTS, PART, DPR
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots15';
fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), tag = W > H ? 'tab' : 'ph';
const PART = (process.env.PART || 'new,vet,sheets,spot,play,over').split(',');
const DPR = +(process.env.DPR || 1);
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320 / 1, owned: ['emerald'], skin: 'emerald', muted: false });
  s('pennies.v1', 140); s('box.v1', ['remote','hairtie','brick','granola','candle','earbud','glasses','five','remote']);
  s('quotes.v1', ['h-25','h-50','d-lint','idle-pop','u-iris']); s('old14.v1', '0'); } catch (e) {}`;
const NEW = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); } catch (e) {}`;
const freeze = '.pop { animation-delay: -0.3s !important; animation-play-state: paused !important; } *{caret-color:transparent}';
async function shot(page, name) { await page.screenshot({ path: `${SH}/${tag}-${name}.png` }); console.log('shot', name); }
(async () => {
  if (PART.includes('new')) {
    const { browser, page, errors } = await open('?nohint', { w: W, h: H, init: NEW, clock: true, dpr: DPR });
    await page.clock.runFor(5000); await shot(page, 'title-new');
    console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
  }
  if (PART.includes('vet')) {
    const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, init: VET, clock: true, dpr: DPR });
    await page.clock.runFor(5000); await shot(page, 'title-vet');
    console.log(await page.evaluate(() => [...document.querySelectorAll('#menu button, #calBtn, #noteBtn, #askCard')].filter((b) => b.offsetParent || getComputedStyle(b).display !== 'none').map((b) => b.id + ':' + b.textContent.trim().slice(0, 30)).join(' | ')));
    console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
  }
  if (PART.includes('sheets')) {
    const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, init: VET, clock: true, dpr: DPR });
    await page.clock.runFor(2000);
    for (const k of ['floors', 'box', 'shop', 'settings', 'grown', 'secrets', 'quotes']) {
      await page.evaluate((k) => window.__r14.openSheet(k), k); await page.clock.runFor(800); await shot(page, 'sheet-' + k);
    }
    console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
  }
  if (PART.includes('spot')) {
    const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, init: VET, clock: true, dpr: DPR });
    await page.clock.runFor(1500);
    await page.evaluate(() => window.__r11.openSpot('looks')); await page.clock.runFor(2500); await shot(page, 'spot-looks');
    await page.evaluate(() => document.querySelectorAll('#spWho .sp-p')[2]?.click()); await page.clock.runFor(2500); await shot(page, 'spot-mom');
    console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
  }
  if (PART.includes('play')) {
    const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, init: VET, clock: true, dpr: DPR, seed: 7 });
    await page.clock.runFor(1500); await page.addStyleTag({ content: freeze });
    await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(1200); await shot(page, 'dive');
    await page.clock.runFor(4000); await shot(page, 'play-start');
    await page.evaluate(() => window.__r9.sim(25)); await page.clock.runFor(300); await shot(page, 'play-mid');
    await page.evaluate(() => document.getElementById('pauseBtn').click()); await page.clock.runFor(500); await shot(page, 'paused');
    await page.evaluate(() => document.getElementById('resume').click()); await page.clock.runFor(300);
    await page.evaluate(() => window.__game.gameOver()); await page.clock.runFor(2500); await shot(page, 'over-1');
    await page.clock.runFor(9000); await page.waitForTimeout(500); await shot(page, 'over-2');
    console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
  }
})();
