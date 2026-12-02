// reachability sweep: build many climbs and check every piece can be reached from the one before
const { open } = require('./lib.cjs');
(async () => {
  const { browser, page, errors } = await open('', {});
  const res = await page.evaluate(async ({ seeds, top }) => {
    const G = window.__game, L = G.level;
    const out = { worst: [], counts: {}, fail: [], silver: { 1: 0, 10: 0, 25: 0 }, haz: {}, powers: {}, finds: {}, keys: 0, combs: 0, total: 0 };
    const mul = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const APEX = { normal: 3.75, moving: 3.75, crumble: 3.75, spring: 10.5, bunny: 15, spoon: 9.35, popcorn: 5.4, fork: 3.75, star: 26 };
    for (let sd = 1; sd <= seeds; sd++) {
      L.reset(1.2); L.rand = mul(sd * 7919);
      for (let y = 40; y <= top; y += 40) L.fill(y);
      // sources: [top height, how high you can get from it]
      const src = [{ y: 0, up: 4.78, what: 'start' }];
      const items = [];
      for (const p of L.platforms) items.push({ y: p.y + 0.17, kind: p.look || p.type, type: p.type, p });
      for (const c of L.combs) items.push({ y: c.y - 0.5, kind: 'comb', type: 'comb', c });
      items.sort((a, b) => a.y - b.y);
      let worst = 0;
      for (const it of items) {
        out.counts[it.kind] = (out.counts[it.kind] || 0) + 1; out.total++;
        // best source below it
        let ok = false, margin = -99;
        for (let i = src.length - 1; i >= 0 && i >= src.length - 40; i--) { const s = src[i]; if (s.y > it.y + 0.01) continue; const m = s.y + s.up - it.y; if (m > margin) margin = m; }
        ok = margin >= 0.45;
        if (!ok) out.fail.push({ seed: sd, y: +it.y.toFixed(2), kind: it.kind, margin: +margin.toFixed(2) });
        else {
          worst = Math.max(worst, 0);
          if (it.type === 'comb') src.push({ y: it.c.y + it.c.h, up: 4.78, what: 'comb' });
          else if (it.type !== 'popcorn' && it.type !== 'crumble') src.push({ y: it.y, up: APEX[it.type] ?? 3.75, what: it.kind });
          src.sort((a, b) => a.y - b.y);
        }
      }
      // the tightest step on this climb, among plain sources only
      const solid = items.filter((i) => i.type !== 'popcorn' && i.type !== 'crumble');
      let tight = 0; for (let i = 1; i < solid.length; i++) { const prev = solid[i - 1]; if (['normal', 'moving', 'fork'].includes(prev.type)) tight = Math.max(tight, solid[i].y - prev.y); }
      out.worst.push(+tight.toFixed(2));
      for (const b of L.bolts) out.silver[b.v]++;
      for (const h of L.hazards) out.haz[h.kind] = (out.haz[h.kind] || 0) + 1;
      for (const p of L.powers) out.powers[p.kind + (p.home ? ':' + p.home : '')] = (out.powers[p.kind + (p.home ? ':' + p.home : '')] || 0) + 1;
      for (const f of L.finds) out.finds[f.def.id] = (out.finds[f.def.id] || 0) + 1;
      out.keys += L.keys.length; out.combs += L.combs.length;
    }
    L.reset(1.2);
    return out;
  }, { seeds: Number(process.argv[2] || 12), top: Number(process.argv[3] || 1500) });
  console.log('pieces', res.total, 'fails', res.fail.length, JSON.stringify(res.fail.slice(0, 12)));
  console.log('tightest plain step per climb', res.worst.join(' '));
  console.log('pieces', JSON.stringify(res.counts));
  console.log('coins', JSON.stringify(res.silver), 'worth', res.silver[1] + res.silver[10] * 10 + res.silver[25] * 25);
  console.log('creatures', JSON.stringify(res.haz));
  console.log('powers', JSON.stringify(res.powers), 'keys', res.keys, 'combs', res.combs);
  console.log('finds', JSON.stringify(res.finds));
  if (errors.length) console.log(errors.slice(0, 5));
  await browser.close();
})();
