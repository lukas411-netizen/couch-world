// Going live: scores and saves written by the Couch World that is live TODAY (site root, served from the repo at :4180)
// must open in the new live build (no VITE_STAGE, `npx vite preview --port 4175`) with nothing lost.
//   python3 -m http.server 4180 --directory <repo>
const fs = require('fs');
const { chromium } = require('playwright');
const OUT = '/home/user/r3/shots/';
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const houseStore = JSON.parse(fs.readFileSync('/home/user/r3/old-store.json', 'utf8'));   // a house save the live house wrote
const dump = (p) => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
const run = async (p, tag) => {
  await p.evaluate(() => { const s = [...document.querySelectorAll('button')].find((b) => /skip/i.test(b.textContent)); if (s) s.click(); });
  await p.waitForTimeout(1500); await p.screenshot({ path: OUT + `couch-${tag}-title.png` });
  await p.evaluate(() => window.__game.play(1)); await p.waitForTimeout(6000);
  await p.screenshot({ path: OUT + `couch-${tag}-play.png` });
  await p.evaluate(() => { try { __game.gameOver(); } catch (e) { console.log('no gameOver', e.message); } }); await p.waitForTimeout(3000);
  await p.screenshot({ path: OUT + `couch-${tag}-over.png` });
};
(async () => {
  const b = await chromium.launch({ args });
  // ---- A: the Couch World that is live today
  let c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), p = await c.newPage();
  p.on('pageerror', (e) => console.log('A PAGEERR', e.message));
  await p.goto('http://localhost:4180/robots.txt').catch(() => {});
  await p.evaluate((hs) => { for (const k in hs) localStorage.setItem(k, hs[k]);
    localStorage.setItem('keiramila.save.v1', JSON.stringify({ bolts: 8765, best: 1097, owned: ['emerald'], skin: 'emerald', muted: true })); }, houseStore);
  await p.goto('http://localhost:4180/index.html?from=house&hero=mila'); await p.waitForFunction(() => !!window.__game, null, { timeout: 90000 });
  await run(p, 'old');
  // a second open the plain way, so the old build writes hero, runs and book the way it does for a real player
  await p.goto('http://localhost:4180/index.html'); await p.waitForFunction(() => !!window.__game, null, { timeout: 90000 }); await run(p, 'old2');
  const store = await dump(p); fs.writeFileSync('/home/user/r3/old-couch-store.json', JSON.stringify(store, null, 1));
  console.log('A keys:', Object.keys(store).sort().join(', '));
  for (const k of Object.keys(store).filter((k) => /^ung_|keiramila|couch/.test(k))) console.log('A', k, '=', store[k].slice(0, 160));
  await c.close();
  // ---- B: the new build on the same storage
  c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => { errs.push(e.message); console.log('B PAGEERR', e.message); });
  p.on('console', (m) => { if (m.type() === 'error') { errs.push(m.text()); console.log('B ERR', m.text().slice(0, 200)); } });
  const reqs = []; p.on('request', (r) => { if (!r.url().startsWith('http://localhost') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) reqs.push(r.url()); });
  await c.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); const s = ${JSON.stringify(store)}; for (const k in s) localStorage.setItem(k, s[k]); }`);
  await p.goto('http://localhost:4175/keira.html?from=house&hero=keira'); await p.waitForFunction(() => !!window.__game, null, { timeout: 90000 });
  const first = await dump(p);
  await run(p, 'new');
  const home = await p.evaluate(() => [...document.querySelectorAll('a,button')].filter((e) => /home|house/i.test(e.textContent + (e.getAttribute('aria-label') || '') + (e.id || ''))).map((e) => (e.id || e.textContent.trim().slice(0, 20)) + ' ' + (e.getAttribute('href') || '')));
  await p.goto('http://localhost:4175/keira.html'); await p.waitForFunction(() => !!window.__game, null, { timeout: 90000 }); await run(p, 'new2');
  const now = await dump(p);
  const J = (s) => { try { return JSON.parse(s); } catch { return s; } };
  let ok = true; const bad = (m) => { ok = false; console.log('  FAIL', m); };
  const oW = J(store['keiramila.save.v1']), nW = J(now['keiramila.save.v1']);
  console.log('B wallet/best: old', JSON.stringify(oW), 'new', JSON.stringify(nW));
  if (nW.bolts !== oW.bolts) bad('wallet changed'); if (nW.best < oW.best) bad('best went down'); if (JSON.stringify(nW.owned) !== JSON.stringify(oW.owned) || nW.skin !== oW.skin || nW.muted !== oW.muted) bad('owned/skin/muted changed');
  const oH = J(store['kmhouse.v1']), nH = J(now['kmhouse.v1']);
  for (const k of Object.keys(oH)) if (k !== 'inbox' && k !== 'lastRun' && JSON.stringify(oH[k]) !== JSON.stringify(nH[k])) bad('house field changed: ' + k);
  console.log('B house save: fields', Object.keys(nH).length, 'old', Object.keys(oH).length, '| inbox', JSON.stringify(nH.inbox), '| found', nH.found.length, 'old', oH.found.length);
  for (const k of Object.keys(store)) { if (!(k in now)) bad('key lost: ' + k); }
  for (const k of ['ung_book', 'ung_book_seen', 'ung_runs', 'ung_hero', 'ung_daily']) { const o = J(store[k] ?? 'null'), n = J(now[k] ?? 'null'); console.log('B', k, 'old', JSON.stringify(o)?.slice(0, 120), '| new', JSON.stringify(n)?.slice(0, 120));
    if (o && typeof o === 'object' && n && typeof n === 'object') for (const id of Object.keys(o)) if (!(id in n) && !Array.isArray(o)) bad(k + ' lost ' + id);
    if (Array.isArray(o) && Array.isArray(n)) for (const id of o) if (!n.includes(id)) bad(k + ' lost ' + id); }
  console.log('B new keys:', Object.keys(now).filter((k) => !(k in store)).join(', ') || 'none', '| staging keys:', Object.keys(now).filter((k) => /next/.test(k)).join(', ') || 'none');
  if (Object.keys(now).some((k) => /next/.test(k))) bad('live build wrote staging keys');
  console.log('B first open left storage alone:', Object.keys(store).every((k) => k === 'ung_runs' || k === 'ung_hero' || first[k] === store[k]));
  console.log('B home buttons:', JSON.stringify(home), '| outside requests:', reqs.length ? reqs.slice(0, 5) : 'none', '| errors:', errs.length);
  if (errs.length) bad('page errors');
  console.log(ok ? 'PASS' : 'FAIL');
  await b.close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
