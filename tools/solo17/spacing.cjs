// Counts seats per 20 m in the first 300 m of a climb (normal start and the kinder start), 40 climbs each.
// Run with a vite dev server on PORT (default 5174): node tools/solo17/spacing.cjs
const { chromium } = require('playwright');
(async () => {
  const port = process.env.PORT || 5174;
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto(`http://localhost:${port}/keira.html`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  const out = await p.evaluate(async () => {
    const { Level } = await import('/src/world.ts');
    const res = {};
    for (const kind of [false, true]) {
      const bins = new Array(15).fill(0); let minGap = 99, close = 0, total = 0;
      for (let run = 0; run < 40; run++) {
        const L = new Level({ add() {}, remove() {} }, () => 4.2); L.weird = true; L.kind = kind; L.reset(1.2); L.fill(152);
        const ys = L.platforms.map((q) => q.y).sort((a, c) => a - c);
        for (const y of ys) { const m = y * 2; if (m < 300) bins[Math.floor(m / 20)]++; }
        for (let i = 1; i < ys.length; i++) { if (ys[i] * 2 > 300) break; const g = ys[i] - ys[i - 1]; total++; if (g < minGap) minGap = g; if (g < 1.9) close++; }
      }
      res[kind ? 'kinder' : 'normal'] = { perTwenty: bins.map((n) => +(n / 40).toFixed(1)), minGap: +minGap.toFixed(2), closeShare: +(close / total).toFixed(2) };
    }
    return res;
  });
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
