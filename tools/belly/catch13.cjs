// can a human-ish player catch the special bugs? A bot chases one special at a time on a busy glass and reports caught / got away / got him.
// env KEYS=gold,zap,jack,porc  N=trials each  SKILL=good|avg|kid  T=seconds allowed
const { open } = require('../couch-round/lib.cjs');
const N = +(process.env.N || 6), T = +(process.env.T || 14), SK = process.env.SKILL || 'avg';
const S = { good: { lag: 0.18, jit: 0.25, think: 0.25 }, avg: { lag: 0.3, jit: 0.4, think: 0.45 }, kid: { lag: 0.45, jit: 0.6, think: 0.7 } }[SK];
(async () => {
  const { browser, page, errors } = await open('?zap&porc&move', { page: '/plunger.html', ready: '__phone', w: 200, h: 430, clock: true, dpr: 1, seed: 5 + (+process.env.SEED || 0) });
  await page.clock.runFor(2500); await page.waitForTimeout(1500);
  const out = {};
  for (const key of (process.env.KEYS || 'gold,zap,jack,porc').split(',')) {
    const r = { caught: 0, away: 0, hurt: 0, secs: [] };
    for (let n = 0; n < N; n++) {
      await page.evaluate(([key, S]) => {
        const p = window.__phone.p; p._r ??= p.render; p.render = () => {};
        p.save.beaten = [0, 1, 2]; p.save.plays = 9; p.save.seen = Array.from({ length: 40 }, (_, i) => i); p.save.spare = 0; p.save.belly = {}; p.save.taught = new Proxy({}, { get: () => 9 });
        p.startLevel(1); for (const k of ['ready', 'hint', 'tut']) if (p.ui[k]) p.ui[k].style.display = 'none';
        p.phase = 'hang'; p.ui.ready?.classList.add('hide');
        p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.zapNext = 1e9; p.porcNext = 1e9; p.jackNext = 1e9; p.gripMax = 1e9;
        for (let i = 0; i < 5; i++) p.addBug(true, false, undefined, { at: { x: (Math.random() - 0.5) * 2 * (p.gw - 1), y: (Math.random() - 0.3) * p.gh }, ci: [0, 7, 11, 3, 1][i] });
        const at = { x: (Math.random() - 0.5) * 2 * (p.gw - 1.2), y: p.gh * (0.15 + Math.random() * 0.45) };
        if (key === 'gold') { const k = p.addBug(false, false, undefined, { gold: true, ci: 0, at }); k.gold = true; k.tm = p.GOLD_T ?? 5.2; }
        else if (key === 'zap') { p.zapNext = 0; p.zapSpawn(); }
        else p.addBug(false, false, undefined, { ci: key === 'jack' ? 25 : 23, at });
        p.__c = { t0: p.time, next: p.time + 1.2, seen: [] };
        p.auto = true;
        p.autoStep = function () {
          const c = this.__c, k = this.things.find((q) => q.pop === undefined && (q.gold || q.gait === 'jack' || q.qf !== undefined || q.zb));
          if (k) c.seen.push([this.time, k.x, k.y]); while (c.seen.length > 2 && c.seen[1][0] < this.time - S.lag) c.seen.shift();
          if (this.phase !== 'hang' || this.time < c.next || !k || !this.live(k)) return;
          const s = c.seen[0] || [0, k.x, k.y], a = Math.random() * 6.283, e = Math.random() * S.jit;
          c.next = this.time + S.think * (0.6 + Math.random() * 0.8);
          this.jumpTo(s[1] + Math.cos(a) * e, s[2] + Math.sin(a) * e);
        };
      }, [key, S]);
      let res = '', t = 0;
      for (; t < T * 1000; t += 250) {
        await page.clock.runFor(250);
        res = await page.evaluate((key) => { const p = window.__phone.p; if (p.save.belly?.[key]) return 'caught'; if (p.result) return 'hurt:' + p.result + ':' + (p.cause || ''); if (!p.things.some((q) => q.pop === undefined && (q.gold || q.gait === 'jack' || q.qf !== undefined || q.zb))) return p.cause && p.phase === 'fall' ? 'hurt:' + p.cause : 'away'; return ''; }, key);
        if (res) break;
      }
      if (!res) res = 'away';
      if (res === 'caught') { r.caught++; r.secs.push(+(t / 1000).toFixed(1)); } else if (res.startsWith('hurt')) r.hurt++; else r.away++;
      console.log(key, n, res, (t / 1000).toFixed(1));
    }
    out[key] = r;
  }
  console.log(JSON.stringify(out)); console.log('errors', errors.slice(0, 4)); await browser.close();
})();
