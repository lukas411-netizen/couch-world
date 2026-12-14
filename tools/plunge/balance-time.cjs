// balancing pass (2026-12-12): a human-ish bot plays a stop N times and reports wins, stars, bugs on the glass, what got him. env LV, N, SKILL=good|avg|kid, Q='?wipe2'
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const LV = +(process.env.LV || 0), N = +(process.env.N || 4), SK = process.env.SKILL || 'avg';
const SKL = { good: { lag: 0.18, jit: 0.07, miss: 0.04, think: 0.25 }, avg: { lag: 0.3, jit: 0.13, miss: 0.1, think: 0.45 }, kid: { lag: 0.45, jit: 0.2, miss: 0.2, think: 0.7 } }[SK];
(async () => {
  const { browser, page, errors } = await open(process.env.Q || '', { page: '/plunger.html', ready: '__phone', w: 200, h: 430, clock: true, dpr: 1, seed: 11 + LV + (+process.env.SEED || 0) });
  await page.clock.runFor(2500); await page.waitForTimeout(1500);
  const res = [];
  for (let run = 0; run < N; run++) {
    await page.evaluate(([lv, S]) => {
      const p = window.__phone.p; p._r ??= p.render; p.render = () => {};
      p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.spare = 0; p.save.taught = new Proxy({}, { get: () => 9 });
      p.startLevel(lv);
      for (const k of ['ready', 'hint', 'tut']) if (p.ui[k]) p.ui[k].style.display = 'none';
      // human-ish: decisions only every `think` s, and the timed pops come late/early by jitter, sometimes missed
      const L = 1.75, POP = 0.52; const LEVELS_MOVE = ['', 'track', 'quake', ''];
      p.__h = { nextT: 0, wpPlan: null, sprPlan: null };
      p.auto = true;
      p.autoStep = function () {
        if (this.phase !== 'hang' && this.phase !== 'fall') return;
        const h = this.__h, now = this.time;
        const w = this.wp;
        // wiper: plan one tap per sweep, at the right moment +- jitter, sometimes not at all
        if (w.phase === 'warn' || w.phase === 'sweep') {
          if (!h.wpPlan || h.wpPlan.id !== w.dir) { const at = this.wiperAt ? this.wiperAt() : 0.3; h.wpPlan = { id: w.dir, off: -0.12 + (Math.random() * 2 - 1) * S.jit, miss: Math.random() < S.miss, done: false }; }
          const tt = w.phase === 'warn' ? w.t - 1.4 : w.t;
          if (this.phase === 'hang' && !h.wpPlan.done && !h.wpPlan.miss && tt >= this.wiperAt() + h.wpPlan.off) { h.wpPlan.done = true; this.jumpTo(this.ax, this.ay, POP); return; }
          if (w.phase === 'sweep') return;
        } else h.wpPlan = null;
        const sw = this.sw;
        if (sw.phase !== 'rest') { if (!h.swPlan) h.swPlan = { miss: Math.random() < S.miss, at: S.lag + Math.random() * S.jit * 3 }; const tt = sw.phase === 'warn' ? sw.t : 9; if (this.phase === 'hang' && !h.swPlan.miss && tt >= h.swPlan.at && !this.drag) { const r = this.el.getBoundingClientRect(); this.drag = { id: 7, x: 100, y: 200, cx: 100, cy: 200, t0: performance.now() - 500 }; } return; }
        else { h.swPlan = null; if (this.drag && this.drag.id === 7) this.drag = null; }
        { const b = this.sy, mv = b.bossPh === 'shadow' ? (LEVELS_MOVE[this.lv] || '') : '';
          if (b.bossPh === 'shadow' && b.launched) { if (!h.bPlan) h.bPlan = { t: this.time, miss: Math.random() < S.miss, lag: S.lag * 0.8 + Math.random() * S.jit * 2 };
            if (this.phase === 'hang' && !h.bPlan.miss && !h.bPlan.done && this.time - h.bPlan.t >= h.bPlan.lag) { h.bPlan.done = true;
              if (mv === 'quake') { this.jumpTo(this.ax, this.ay, POP); return; }
              if (Math.hypot(this.ax - b.tx, this.ay - b.ty) < 2.6) { this.jumpTo(b.tx + (b.tx > 0 ? -3.4 : 3.4), b.ty + 1); return; } } }
          else h.bPlan = null; }
        const sp = this.sy.spr;
        if (sp.phase === 'go' && this.phase === 'hang') { const x = sp.dir * (-(this.gw + 2) + sp.t / 1.15 * (2 * this.gw + 4)); if (!h.sprPlan) h.sprPlan = { miss: Math.random() < S.miss, d: 2.2 + (Math.random() * 2 - 1) * S.jit * 8 }; if (!h.sprPlan.miss && (this.ax - x) * sp.dir > 0 && Math.abs(this.ax - x) < h.sprPlan.d) { this.jumpTo(this.ax, this.ay, POP); return; } } else if (sp.phase !== 'go') h.sprPlan = null;
        if (now < h.nextT) return;
        h.nextT = now + S.think * (0.7 + Math.random() * 0.6);
        // curve: hold if we notice
        if (this.phase === 'hang' && this.hl && this.hl.phase === 'warn' && this.hl.dots.some((d) => d.at - this.hl.t < 0.6 + S.lag && Math.hypot(d.x - this.ax, d.y - this.ay + 0.5) < d.r + 1.1) && Math.random() > S.miss) { const far = this.things.find((k) => k.kind === 'small' && this.live(k) && !this.hl.dots.some((d) => Math.hypot(d.x - k.x, d.y - k.y + 0.5) < d.r + 1.1)); if (far) this.jumpTo(far.x, far.y); else this.jumpTo(this.hl.safe.x, this.hl.safe.y); return; }
        if (this.phase === 'hang' && this.things.some((k) => k.fly && k.born < k.fly && k.fly - k.born < 0.3 + S.lag && Math.hypot(k.x - this.ax, k.y - this.ay + 0.4) < 1.3) && Math.random() > S.miss) { this.jumpTo(this.ax, this.ay, POP); return; }

        const danger = (px, py, look) => this.things.some((k) => k.kind === 'wide' && Math.abs(k.x - px) < k.w / 2 + 0.95 && k.y - k.h / 2 < py + 1.2 + look && k.y + k.h / 2 > py - L - 1);
        const u = this.grip / this.gripMax;
        const bx = this.phase === 'hang' ? this.ax : this.x, by = this.phase === 'hang' ? this.ay : this.y + L;
        let best = null, bd = 6.2;
        for (const k of this.things) if (k.kind !== 'wide' && (k.kind !== 'tox' || this.sq()) && this.live(k) && !danger(k.x, k.y, 4) && (k.swell === undefined || k.swell > 0.75 || this.crowd(k) >= 3)) { const d = Math.hypot(k.x - bx, k.y - by); if (d < bd && d > 0.3) { bd = d; best = k; } }
        // aim error: a sloppy flick lands off target sometimes
        const err = () => (Math.random() * 2 - 1) * S.jit * 4;
        if (best) this.jumpTo(best.x + err(), best.y + err());
        else if (this.phase === 'fall' || u > 0.6 || danger(this.ax, this.ay, 3)) this.jumpTo(-Math.sign(bx || 1) * 1.5, Math.min(by + 2, 2));
      };
      // curve brace: hold if noticed
      p.flickNow(0.2, 1.5);
    }, [LV, SKL]);
    let out = null, bs = 0, bn = 0;
    let bossAt = 0, i = 0; for (i = 0; i < 300000 / (+(process.env.STEP||2000)); i++) {
      await page.clock.runFor(2000);
      out = await page.evaluate(() => { const p = window.__phone.p; if (p.sw && p.sw.phase === 'go' && !p.__hold && Math.random() < 0.85) { p.__hold = 1; } if (p.sw && p.sw.phase !== 'go') p.__hold = 0; const d = p.debug(); return { r: d.result, t: d.time, got: d.got, need: 0, esc: p.escN, cause: p.cause, pts: p.pts, best: p.sy.best, bugs: d.bugs, stars: p.sy.stars, ph: p.sy.bossPh }; });
      bs += out.bugs; bn++;
      if (!bossAt && out.ph !== "none") bossAt = (i + 1) * 2; if (out.r) break;
    }
    out.wall = (i + 1) * 2; out.bossAt = bossAt; out.avgB = +(bs / Math.max(1, bn)).toFixed(1); res.push(out); console.log(JSON.stringify(out));
  }
  const w = res.filter((r) => r.r === 'win').length;
  const st=res.filter(r=>r.r==='win').map(r=>r.stars).join(''); console.log(`LV${LV} ${SK}: win ${w}/${N}; stars [${st}]; bugs on glass ${(res.reduce((a, r) => a + r.avgB, 0) / N).toFixed(1)}; avg time ${(res.reduce((a, r) => a + r.t, 0) / N).toFixed(0)}s; causes ${res.filter(r=>r.r!=='win').map(r => r.cause + '@' + r.got).join(',')}`);
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
