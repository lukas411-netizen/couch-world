// Round 20 review: what the generator really lays down. 60 climbs to 1000 m, no drawing.
// Run with VITE_SOLO=1 vite on PORT (default 5174): node tools/solo20/platforms.cjs
const { chromium } = require('playwright');
(async () => {
  const port = process.env.PORT || 5174;
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto(`http://localhost:${port}/keira.html?nointro`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  const out = await p.evaluate(async () => {
    const { Level, PLAT_H, APEX } = await import('/src/world.ts');
    const { LIFE } = await import('/src/life.ts');
    const mid = Object.fromEntries(LIFE.map((d) => [d.id, d.mid * (d.k ?? 1) * 1.25]));
    const N = 60, TOP = 500, bands = [[0, 75], [75, 250], [250, 500]];
    const res = { solo: (await import('/src/solo.ts')).SOLO, bands: {} };
    for (const [lo, hi] of bands) {
      const kinds = {}, gaps = []; let seats = 0, riders = 0, noStomp = 0, tightStomp = 0, flyers = 0, riderByLife = {}, pennies = 0, puffs = 0, finds = 0, pennyNearFoe = 0, sameRow = 0, onScreen = [], riderAfterRider = 0, flyerPlusRider = 0, moving = 0, riderHalf = [], around = 0;
      for (let run = 0; run < N; run++) {
        const L = new Level({ add() {}, remove() {} }, () => 4.2); L.weird = true; L.reset(1.2); L.add('normal', 0, 1.2, 3); L.fill(TOP + 10);
        const ps = L.platforms.filter((q) => q.y >= lo && q.y < hi).sort((a, c) => a.y - c.y);
        const all = [...L.platforms].sort((a, c) => a.y - c.y);
        const riderOf = new Map(); for (const h of L.hazards) if (h.plat) riderOf.set(h.plat, h);
        for (const q of ps) { const k = q.look || (q.type === 'normal' ? 'plain' : q.type); kinds[k] = (kinds[k] || 0) + 1; seats++; if (q.type === 'moving') moving++; }
        for (let i = 1; i < ps.length; i++) { const g = ps[i].y - ps[i - 1].y; if (g < 0.75) sameRow++; else gaps.push(g); }
        // how many seats share one phone screen (about 15 units tall)
        for (let y = lo; y + 15 <= hi; y += 15) onScreen.push(ps.filter((q) => q.y >= y && q.y < y + 15).length);
        let prevRider = false;
        for (const q of ps) {
          const h = riderOf.get(q);
          if (h) {
            riders++; riderByLife[h.life] = (riderByLife[h.life] || 0) + 1; riderHalf.push(Math.max(0.05, q.w / 2 - 0.45));
            // the seat he must jump from: the highest solid seat below within a bounce
            const below = all.filter((s) => s !== q && s.y < q.y - 0.5 && s.y > q.y - 3.9 && s.type !== 'crumble');
            const from = below[below.length - 1];
            if (from) {
              const feetApex = from.y + PLAT_H / 2 + APEX, hazY = q.y + 0.17 + mid[h.life];
              const room = feetApex - (hazY - 0.3);   // STOMP_LOW -0.3: feet must be above this to stomp on the way down
              if (room <= 0) noStomp++; else if (room < 0.35) tightStomp++;
              if (all.some((s) => s !== q && s !== from && !riderOf.get(s) && s.type !== 'crumble' && s.y > from.y + 0.5 && s.y <= from.y + 3.25)) around++;
            }
            if (prevRider) riderAfterRider++;
            if (L.hazards.some((f) => !f.plat && Math.abs(f.y - (q.y - 1.3)) < 0.3)) flyerPlusRider++;
          }
          prevRider = !!h;
        }
        const foes = L.hazards.filter((h) => h.y >= lo && h.y < hi);
        flyers += foes.filter((h) => !h.plat).length;
        for (const c of L.bolts) if (c.y >= lo && c.y < hi) { pennies++; if (L.hazards.some((h) => Math.abs(h.y - c.y) < 1.2 && (!h.plat || Math.abs(h.x - c.x) < 1.6))) pennyNearFoe++; }
        puffs += L.powers.filter((w) => w.kind === 'puff' && w.y >= lo && w.y < hi).length;
        finds += L.finds.filter((w) => w.y >= lo && w.y < hi).length;
      }
      gaps.sort((a, c) => a - c); const q = (f) => +gaps[Math.floor((gaps.length - 1) * f)].toFixed(2);
      const share = Object.fromEntries(Object.entries(kinds).sort((a, c) => c[1] - a[1]).map(([k, v]) => [k, +(100 * v / seats).toFixed(1)]));
      res.bands[`${lo * 2}-${hi * 2} m`] = { seatsPerClimb: +(seats / N).toFixed(1), kindsPct: share, differentKinds: Object.keys(kinds).length, gap: { min: q(0), median: q(0.5), p90: q(0.9), max: q(1) },
        seatsPerScreen: { avg: +(onScreen.reduce((a, c) => a + c, 0) / onScreen.length).toFixed(1), max: Math.max(...onScreen) },
        ridersPerClimb: +(riders / N).toFixed(1), flyersPerClimb: +(flyers / N).toFixed(1), riderByLife,
        riderNoStompPct: +(100 * noStomp / Math.max(1, riders)).toFixed(0), riderTightStompPct: +(100 * tightStomp / Math.max(1, riders)).toFixed(0), riderWalkHalfAvg: +(riderHalf.reduce((a, c) => a + c, 0) / Math.max(1, riderHalf.length)).toFixed(2),
        riderWithWayAroundPct: +(100 * around / Math.max(1, riders)).toFixed(0), riderRightAfterRider: riderAfterRider, flyerUnderRider: flyerPlusRider,
        penniesPerClimb: +(pennies / N).toFixed(1), pennyNearFoePct: +(100 * pennyNearFoe / Math.max(1, pennies)).toFixed(0), puffsPerClimb: +(puffs / N).toFixed(1), findsPerClimb: +(finds / N).toFixed(1) };
    }
    return res;
  });
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
