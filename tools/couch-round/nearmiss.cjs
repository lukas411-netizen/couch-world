// counts seats hanging just out of reach straight above another seat, with and without the generator's guard
const { open } = require('./lib.cjs');
(async () => {
  const { browser, page, errors } = await open('', {});
  const res = await page.evaluate(({ seeds, top }) => {
    const G = window.__game, L = G.level, own = L.nearMiss.bind(L);
    const mul = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const out = {};
    for (const guard of [false, true]) {
      L.nearMiss = guard ? own : () => false;
      let miss = 0, caught = 0, seats = 0;
      for (let sd = 1; sd <= seeds; sd++) {
        L.reset(1.2); L.rand = mul(sd * 7919);
        for (let y = 40; y <= top; y += 40) L.fill(y);
        const ps = L.platforms.filter((p) => !p.broken);
        for (const c of ps) {
          if (c.type === 'moving') continue; seats++;
          let m = false, k = false;
          for (const a of ps) {
            if (a === c || a.type === 'moving') continue;
            const dy = c.y - a.y; if (Math.abs(c.x - a.x) >= a.w / 2 + c.w / 2 + 0.56) continue;
            if (dy > 5.35 && dy < 6.45) m = true; else if (dy > 3.75 && dy <= 5.35) k = true;
          }
          if (m) miss++; if (k) caught++;
        }
      }
      out[guard ? 'new' : 'old'] = { seats, justOutOfReach: miss, nowCaught: caught };
    }
    L.nearMiss = own; L.reset(1.2);
    return out;
  }, { seeds: Number(process.argv[2] || 8), top: Number(process.argv[3] || 1500) });
  console.log(JSON.stringify(res)); console.log(errors.length ? errors.join('\n') : 'no errors'); await browser.close();
})();
