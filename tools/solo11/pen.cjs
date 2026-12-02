// round 9: bot statistics. N autopilot climbs from START (elevator) run without drawing; prints where and why each ended.
// env: N, START, BEST, WHO, SECS (cap per climb, game seconds), SHOP (json for cw.shop.v1), Q
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const N = +(process.env.N || 20), start = +(process.env.START || 0), best = +(process.env.BEST || start), who = +(process.env.WHO || 0), secs = +(process.env.SECS || 240);
  const shop = process.env.SHOP ? JSON.parse(process.env.SHOP) : {}; if (start) shop.lift = 1;
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: ${best}, owned: [], skin: '', muted: true }));
    localStorage.setItem('cw.shop.v1', '${JSON.stringify(shop)}'); localStorage.setItem('cw.warm.v1', '${process.env.WARM || 0}'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all' + (process.env.Q || ''), { w: 390, h: 844, init });
  await page.waitForTimeout(2500);
  if (start) for (let i = 0; i < 40; i++) { const t = await page.evaluate(() => document.getElementById('liftBtn')?.textContent || ''); if (new RegExp("(^|[^\\d,])" + start.toLocaleString() + " m").test(t)) break; await page.click('#liftBtn'); await page.waitForTimeout(60); }
  const out = [];
  for (let i = 0; i < N; i++) {
    const r = await page.evaluate(([w, s]) => { const g = window.__game; g.play(w, false, true); return window.__r9.sim(s); }, [who, secs]);
    r.bolts = await page.evaluate(() => window.__game.runBolts); r.pen0 = await page.evaluate(() => +JSON.parse(localStorage.getItem('pennies.v1') || '0')); out.push(r); console.log('bolts', r.bolts, String(i).padStart(2), String(r.m).padStart(5) + ' m', r.t.toFixed(0).padStart(4) + ' s', r.state, 'saves ' + r.saves, 'roll ' + r.roll, r.wind > 0.05 ? 'WIND' : '', (r.state === 'STUCK' ? r.last : r.last.slice(-5)).join(' '));
    await page.evaluate(() => { const g = window.__game; if (g.state !== 'over') g.gameOver(); }); await page.waitForTimeout(100); console.log('   src', JSON.stringify(await page.evaluate(() => { const p = window.__pen || {}; window.__pen = {}; return p; })));console.log('   jar', await page.evaluate(() => localStorage.getItem('pennies.v1')));
    await page.waitForTimeout(50);
  }
  const ms = out.map((r) => r.m - start).sort((a, b) => a - b), q = (p) => ms[Math.floor((ms.length - 1) * p)];
  console.log(`START ${start}: climbed median ${q(0.5)} m, quartiles ${q(0.25)}..${q(0.75)}, min ${ms[0]}, max ${ms[ms.length - 1]}; mean rate ${(out.reduce((a, r) => a + (r.m - start), 0) / out.reduce((a, r) => a + r.t, 0)).toFixed(1)} m/s`);
  const why = {}; for (const r of out) if (r.state !== 'play') { if (r.state === 'STUCK') { why.STUCK = (why.STUCK || 0) + 1; continue; } const k = r.last.some((e) => e.startsWith('handdrop')) ? 'after hand' : r.last.some((e) => e.startsWith('hurt')) ? 'after a bite' : r.last.some((e) => e.startsWith('lint')) ? 'after lint' : r.wind > 0.05 ? 'in a draft' : r.last.some((e) => e.startsWith('rushend')) ? 'after a ride' : 'plain miss'; why[k] = (why[k] || 0) + 1; }
  console.log('why', JSON.stringify(why)); console.log(errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
})();
