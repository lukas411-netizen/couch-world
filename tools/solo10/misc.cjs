// round 10: pictures of the new things. OUT dir /home/user/shots/r10
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs');
const D = '/home/user/shots/r10'; fs.mkdirSync(D, { recursive: true });
const only = (process.env.ONLY || 'title,last,labels,light').split(',');
(async () => {
  const base = (extra = '') => `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 9900, owned: [], skin: '', muted: true }));
    localStorage.setItem('cw.shop.v1', JSON.stringify({ lift: 1 })); ${extra} } catch (e) {}`;
  if (only.includes('title')) {
    const { browser, page, errors } = await open('?nohint&nointro&all', { w: 390, h: 844, init: base(), dpr: 2 });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: `${D}/title0.png` });
    const sp = await page.evaluate(() => window.__r9.spots());
    const clip = { x: 0, y: 250, width: 390, height: 330 };
    await page.addStyleTag({ content: '.pop { animation-play-state: paused !important; animation-delay: -0.5s !important; }' });
    await page.evaluate(() => { const st = window.setTimeout; window.__st = st; window.setTimeout = (f, ms) => (ms === 1100 ? 0 : st(f, ms)); });
    await page.screenshot({ path: `${D}/title0.png`, clip });
    await page.mouse.click(sp.mom.x, sp.mom.y); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${D}/title-mom.png`, clip });
    await page.evaluate(() => document.querySelectorAll('#pops .pop').forEach((e) => e.remove()));
    await page.waitForTimeout(5000);
    await page.click('.fam[data-i="1"]'); await page.waitForTimeout(2200);
    await page.screenshot({ path: `${D}/title-pick.png`, clip });
    await page.waitForTimeout(5000);
    await page.evaluate(() => { window.__r9.fam.bestSay = 1240; });
    for (let i = 0; i < 80; i++) { await page.waitForTimeout(250); if (await page.evaluate(() => !!document.querySelector('#pops .pop.say'))) break; }
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${D}/title-best.png`, clip });
    console.log('title', JSON.stringify(sp.mom), errors.slice(0, 4).join(' | ') || 'no errors');
    await browser.close();
  }
  if (only.includes('last')) {
    const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init: `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 400, owned: [], skin: '', muted: true })); localStorage.setItem('cw.last.v1', '64'); } catch (e) {}`, dpr: 2 });
    await page.waitForTimeout(2500);
    await page.evaluate(() => window.__game.play(0, false, true));
    for (let i = 0; i < 60; i++) { await page.waitForTimeout(150); const s = await page.evaluate(() => ({ y: window.__game.B.y, ly: window.__r9.lastMark?.y })); if (s.ly && s.y > s.ly - 3.2) break; }
    await page.screenshot({ path: `${D}/last.png` });
    for (let i = 0; i < 40; i++) { await page.waitForTimeout(100); if (await page.evaluate(() => window.__r9.R10.lastDone)) break; }
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${D}/last-passed.png` });
    await page.addStyleTag({ content: '.pop { animation-play-state: paused !important; animation-delay: -0.5s !important; }' });
    await page.evaluate(() => { const st = window.setTimeout; window.setTimeout = (f, ms) => (ms === 1100 ? 0 : st(f, ms)); const g = window.__game; window.__r9.closeCall(g.level.platforms.find((p) => p.y > g.B.y - 1) || g.level.platforms[0]); });
    await page.waitForTimeout(100);
    await page.screenshot({ path: `${D}/close.png` });
    console.log('last', errors.slice(0, 4).join(' | ') || 'no errors');
    await browser.close();
  }
  if (only.includes('labels')) {
    const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init: base(), dpr: 2 });
    await page.waitForTimeout(2500);
    await page.evaluate(() => window.__game.play(0, false, true));
    await page.waitForTimeout(3500);
    await page.addStyleTag({ content: '.pop { animation-play-state: paused !important; animation-delay: -0.5s !important; }' });
    await page.evaluate(() => { const st = window.setTimeout; window.setTimeout = (f, ms) => (ms === 1100 || ms === 2600 ? 0 : st(f, ms)); const r = window.__r9, r8 = window.__r8; r.secret('round'); r.pop('FLOOR 2', 'zone', { x: 195, y: 844 * 0.38 }); r.newBest(); r8.lmReset(); for (let k = 0; k < 27; k++) r8.LM.done.add(k); r8.lmPut(5, r8.camY + 1); r.sightsStep(); r.pop('FOUND: MOM\'S CAR KEYS', 'find', { x: 370, y: 330 }); r.closeCall(window.__game.level.platforms[3]); });
    await page.waitForTimeout(300);
    const boxes = await page.evaluate(() => [...document.querySelectorAll('#pops .pop.zone, #pops .pop.sight, #pops .pop.say, #pops .pop.find, #toast.show')].map((e) => { const r = e.getBoundingClientRect(); return [e.className.slice(0, 14), e.style.top, Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }));
    await page.screenshot({ path: `${D}/labels.png` });
    console.log('labels', JSON.stringify(boxes), errors.slice(0, 4).join(' | ') || 'no errors');
    await browser.close();
  }
  if (only.includes('light')) {
    const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init: base(), dpr: 2 });
    await page.waitForTimeout(2500);
    for (let i = 0; i < 40; i++) { const t = await page.evaluate(() => document.getElementById('liftBtn')?.textContent || ''); if (/9,500 m/.test(t)) break; await page.click('#liftBtn'); await page.waitForTimeout(60); }
    await page.evaluate(() => window.__game.play(0, false, true));
    await page.waitForTimeout(3000);
    for (const k of [0.35, 1]) {
      await page.evaluate((k) => { window.__r8.LM.dbg = k; const f = window.__r9.flickObj; f.on = 1.2; f.next = 99; }, k);
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${D}/light-${k}.png` });
      await page.waitForTimeout(1500);
    }
    console.log('light', errors.slice(0, 4).join(' | ') || 'no errors');
    await browser.close();
  }
})();
