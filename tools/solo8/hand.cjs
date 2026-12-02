// hand fix (Luke 2026-12-02): at several heights, force the hand, and check that it lets go right over a solid seat and she lands on it
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 9900, owned: [], skin: '', muted: false })); localStorage.setItem('cw.shop.v1', JSON.stringify({ lift: 1 })); } catch (e) {}`;
  let bad = 0, n = 0;
  for (const start of (process.env.STARTS || '0,1500,4000,7000').split(',').map(Number)) {
    const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init, clock: true });
    await page.clock.runFor(2500);
    for (let i = 0; i < 40; i++) { const t = await page.evaluate(() => document.getElementById('liftBtn')?.textContent || ''); if (t.includes('at ' + start.toLocaleString() + ' m') || (!start && !/at [\d,]+ m/.test(t))) break; await page.click('#liftBtn'); await page.clock.runFor(60); }
    await page.evaluate((w) => window.__game.play(w, false, true), +(process.env.WHO || 0));
    await page.clock.runFor(3500);
    for (let k = 0; k < 3; k++) {
      await page.evaluate(() => { window.__r8.H.nextM = 0; });
      let seen = false, rel = null;
      for (let i = 0; i < 160 && !rel; i++) {
        await page.clock.runFor(100);
        const r = await page.evaluate(() => { const H = window.__r8.H, B = window.__r8.B, g = window.__game; return { st: H.st, s: g.state, x: B.x, y: B.y, to: !!H.to }; });
        if (r.s !== 'play') { rel = { dead: true }; break; }
        if (r.st === 'haul') seen = true;
        if (seen && r.st !== 'haul') rel = r;
      }
      if (!rel || rel.dead) { console.log(start, k, 'no grab or run ended', JSON.stringify(rel)); if (rel) break; continue; }
      if (k === 0 && process.env.SHOT) await page.screenshot({ path: `/home/user/shots/hand_${start}.png` });
      // 3 s later: still playing, and not below where she was let go
      let ok = true, low = 0;
      for (let i = 0; i < 30; i++) { await page.clock.runFor(100); const r = await page.evaluate(() => ({ s: window.__game.state, y: window.__r8.B.y })); low = Math.min(low, r.y - rel.y); if (r.s !== 'play') { ok = false; break; } }
      n++; if (!ok || low < -2.5) bad++;
      console.log(start, k, ok && low >= -2.5 ? 'landed' : 'FELL', 'lowest after release', low.toFixed(2));
      await page.clock.runFor(2500);
    }
    if (errors.length) console.log(errors.slice(0, 3).join('|'));
    await browser.close();
  }
  console.log(`${n - bad} of ${n} drops landed`);
})();
