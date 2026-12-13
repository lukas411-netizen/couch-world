// round 14: pictures. env W, H, SHOTS, PART (title|fits|play|quotes|room)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots14';
fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), tag = W > H ? 'tab' : 'ph';
const PART = (process.env.PART || 'title').split(',');
(async () => {
  if (PART.includes('title')) {
    // a brand new player: only the story seen
    const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); } catch (e) {}`;
    const { browser, page, errors } = await open('?nohint', { w: W, h: H, init, clock: true, dpr: +(process.env.DPR || 2) });
    await page.clock.runFor(5000);
    await page.screenshot({ path: `${SH}/${tag}-title-new.png` });
    console.log('locked:', await page.evaluate(() => [...document.querySelectorAll('.fam')].map((b) => b.querySelector('b').textContent + (b.classList.contains('locked') ? ':locked' : '') + (b.classList.contains('sel') ? ':sel' : '')).join(' ')));
    console.log(errors.slice(0, 5).join('\n') || 'no errors');
    await browser.close();
    // an old player (before round 14): the girls stay
    const init2 = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','5'); localStorage.setItem('cw.ung_hero','lulu'); } catch (e) {}`;
    const o = await open('?nohint', { w: W, h: H, init: init2, clock: true });
    await o.page.clock.runFor(1500);
    console.log('old player:', await o.page.evaluate(() => [...document.querySelectorAll('.fam')].map((b) => b.querySelector('b').textContent + (b.classList.contains('locked') ? ':locked' : '') + (b.classList.contains('sel') ? ':sel' : '')).join(' ')));
    await o.browser.close();
  }
  if (PART.includes('fits')) {
    for (const fit of ['usual-4', 'dad-football', 'dad-beach', 'dad-wedding', 'dad-ski']) {
      const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.ung_hero','dad'); localStorage.setItem('cw.fits.v1', JSON.stringify(['dad-football','dad-beach','dad-wedding','dad-ski'])); localStorage.setItem('cw.wear.v1', JSON.stringify({ 4: { fit: '${fit}' } })); } catch (e) {}`;
      const { browser, page, errors } = await open('?nohint&all', { w: W, h: H, init, clock: true, dpr: +(process.env.DPR || 2) });
      await page.clock.runFor(1500);
      await page.evaluate(() => window.__r11.openSpot('looks'));
      await page.clock.runFor(2500);
      await page.screenshot({ path: `${SH}/${tag}-fit-${fit}.png` });
      console.log(fit, errors.slice(0, 3).join('\n') || 'ok');
      await browser.close();
    }
  }
  if (PART.includes('play')) {
    const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
    const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, init, clock: true, dpr: +(process.env.DPR || 2), seed: 7 });
    await page.clock.runFor(1500);
    await page.evaluate(() => window.__game.play(4));
    await page.clock.runFor(4500);
    // CSS animations run on the real clock, the game on the test clock: hold every bubble at its fully-shown frame
    await page.addStyleTag({ content: '.pop { animation-delay: -0.3s !important; animation-play-state: paused !important; }' });
    await page.evaluate(() => window.__r14.kick());
    await page.clock.runFor(120);
    await page.screenshot({ path: `${SH}/${tag}-sneeze.png` });
    const F = +(process.env.FLOOR || 3);
    await page.evaluate((f) => window.__r14.arm(f), F);
    for (let i = 0; i < 40 && !(await page.evaluate(() => !!window.__r14.pit)); i++) await page.clock.runFor(150);
    await page.clock.runFor(700); await page.waitForTimeout(450);
    const n = await page.evaluate(() => window.__r14.pit.lines.length);
    for (let k = 0; k < n; k++) {
      await page.screenshot({ path: `${SH}/${tag}-scene-${k + 1}.png` }); console.log(await page.evaluate(() => { const e = document.querySelector('#fsc .fs-me'), r = e.getBoundingClientRect(), f = document.getElementById('fsc').getBoundingClientRect(); return JSON.stringify({ top: e.style.top, left: e.style.left, r: [r.x, r.y, r.width, r.height], f: [f.x, f.y, f.width, f.height], cls: e.className }); }));
      await page.evaluate(() => window.__r14.pitTap()); await page.clock.runFor(120); await page.waitForTimeout(400);
    }
    await page.clock.runFor(1500); await page.waitForTimeout(400);
    await page.screenshot({ path: `${SH}/${tag}-scene-after.png` });
    console.log('after scene:', await page.evaluate(() => window.__r14.state + ' pit=' + !!window.__r14.pit));
    console.log(errors.slice(0, 5).join('\n') || 'no errors');
    await browser.close();
  }
  if (PART.includes('quotes')) {
    const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.quotes.v1', JSON.stringify(['h-25','h-50','d-lint','p-dad-0','p-dad-3','idle-pop','u-iris'])); } catch (e) {}`;
    const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, init, clock: true, dpr: +(process.env.DPR || 2) });
    await page.clock.runFor(1500);
    await page.screenshot({ path: `${SH}/${tag}-title-old.png` });
    await page.evaluate(() => window.__r14.openSheet('quotes'));
    await page.clock.runFor(800);
    await page.screenshot({ path: `${SH}/${tag}-quotes.png` });
    console.log(errors.slice(0, 5).join('\n') || 'no errors');
    await browser.close();
  }
})();
