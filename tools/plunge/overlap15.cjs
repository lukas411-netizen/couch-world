// 2026-12-15 overlap + layering audit for the Road Trip game: the busy run (ZAP + SWIPE held, Dad talking, warn/stop/goal up),
// the win card, the lose card and the map, on a tall and a short phone. Writes pictures and prints every pair of visible UI boxes that overlap.
// Also sweeps Dad's head over the whole screen and counts where his line lands under a power button.
// env OUT (/tmp/overlap15), SIZES ("390x844,375x667"), DPR (1), Q (query), PORT
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/overlap15'; fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.env.SIZES || '390x844,375x667').split(',').map((s) => s.split('x').map(Number));
// the UI pieces that matter; pairs listed in OK are meant to sit on top of each other
const SEL = ['.hud', '.goal', '.stop', '.warn', '.say', '.car', '.zpb', '.sqb', '.pzb', '.gobig', '.over', '.over .snap', '.over .rp', '.over .q', '.over .b', '.over .k', '.over .n', '.over .t', '.shout', '.pts', '.hint', '.ready'];
(async () => {
  for (const [w, h] of SIZES) {
    const tag = `${w}x${h}`;
    const { browser, page, errors } = await open('', { page: '/plunger.html' + (process.env.Q || ''), ready: '__phone', w, h, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
    await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
    const P = (f, a) => page.evaluate(f, a);
    await P(() => { const p = window.__phone.p; p.__render = p.render; });
    const run = async (ms) => { await P(() => { window.__phone.p.render = () => {}; }); await page.clock.runFor(ms); await P(() => { const p = window.__phone.p; p.render = p.__render; p.render(); }); };
    const boxes = () => P((SEL) => {
      const root = document.getElementById('rd'), out = [];
      for (const s of SEL) for (const e of root.querySelectorAll(s)) {
        const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) continue;
        let a = e.parentElement, hid = false; while (a && a !== root) { const c = getComputedStyle(a); if (c.display === 'none' || +c.opacity < 0.05) hid = true; a = a.parentElement; } if (hid) continue;
        const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
        out.push({ s, x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), z: cs.zIndex });
      }
      return out;
    }, SEL);
    const report = async (name) => {
      const bx = await boxes(), hits = [];
      for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) {
        const a = bx[i], b = bx[j]; if (a.s.startsWith('.over') && b.s.startsWith('.over')) { if (!(a.s === '.over .snap' || b.s === '.over .snap' || a.s === '.over .rp' || b.s === '.over .rp')) continue; }
        const ox = Math.min(a.r, b.r) - Math.max(a.x, b.x), oy = Math.min(a.b, b.b) - Math.max(a.y, b.y);
        if (ox > 4 && oy > 4) hits.push(`${a.s} x ${b.s} (${ox}x${oy})`);
      }
      // the GO button against the card's last line
      console.log(`[${tag}] ${name}:`, hits.length ? hits.join(' | ') : 'clean');
      await P(() => document.getAnimations().forEach((a) => { try { a.currentTime = 4000; a.pause(); } catch (e) {} }));
      await page.screenshot({ path: `${OUT}/${tag}-${name}.png` });
      await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }));
    };
    await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.save.plays = 9; p.save.spare = 0; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(2); });
    await page.waitForTimeout(3000); await run(600);
    await P(() => { const p = window.__phone.p; p.goPress(); }); await run(900);
    await P(() => { const p = window.__phone.p; p.flickNow(0.6, 0.5); }); await run(800);
    await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; if (p.sy.spr) p.sy.spr.next = 1e9; p.zapT = 1; p.ui.zpb.classList.add('on'); p.sqHave = true; p.ui.sqb.classList.add('on'); });
    await run(300);
    // Dad's line swept over the screen: how often does it end up under a power button?
    const sweep = await P(() => {
      const p = window.__phone.p, s = p.ui.say, keep = p.scr, kz = s.textContent; s.textContent = 'This voids the warranty.'; s.classList.add('on');
      const bt = [p.ui.zpb, p.ui.sqb, p.el.querySelector('.pzb'), p.el.querySelector('.hud')].filter(Boolean).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
      let n = 0, bad = 0; const badAt = [];
      for (let y = 60; y < innerHeight - 60; y += 20) for (let x = 20; x < innerWidth - 20; x += 20) {
        p.scr = () => ({ x, y }); p.placeSay(); const r = s.getBoundingClientRect(); n++;
        if (bt.some((b) => Math.min(r.right, b.right) - Math.max(r.left, b.left) > 2 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 2)) { bad++; if (badAt.length < 4) badAt.push([x, y]); }
      }
      p.scr = keep; s.textContent = kz; return { n, bad, badAt };
    });
    console.log(`[${tag}] Dad's line under a button/HUD: ${sweep.bad} of ${sweep.n} head spots`, JSON.stringify(sweep.badAt));
    // a real frame: Dad low on the right, talking, beside the buttons
    await P(() => { const p = window.__phone.p; p.say('This voids the warranty.', 30); });
    await run(60); await report('1-run-talk');
    await P(() => { const p = window.__phone.p; p.ui.stop.innerHTML = '<small>THE WIPER</small>HOLD ON!'; p.ui.stop.classList.add('on'); p.ui.goal.textContent = '12 BUGS TO GO'; p.ui.goal.classList.add('on'); });
    await run(60); await report('2-run-busy');
    await P(() => { const p = window.__phone.p; p.ui.stop.classList.remove('on'); p.zapOff?.(); p.sqHave = false; p.ui.sqb.classList.remove('on'); p.got = 999; p.snapAt = 0.05; });
    await run(200);
    await P(() => { const p = window.__phone.p; p.win(); }); await run(3500); await page.waitForTimeout(400); await report('3-win-card');
    await P(() => { const p = window.__phone.p; p.ui.over.querySelector('.b').scrollTop = 9999; });
    // lose: start again and fall
    await P(() => { const p = window.__phone.p; p.ui.over.classList.remove('on'); p.startLevel(2); });
    await page.waitForTimeout(2500); await run(600);
    await P(() => { const p = window.__phone.p; p.goPress(); }); await run(900);
    await P(() => { const p = window.__phone.p; p.flickNow(0.6, 0.5); }); await run(1500);
    await P(() => { const p = window.__phone.p; p.lives = 1; p.cause = 'wiper'; p.lose(); }); await run(3000); await page.waitForTimeout(400); await report('4-lose-card');
    console.log(`[${tag}] errors`, errors.slice(0, 4));
    await browser.close();
  }
})();
