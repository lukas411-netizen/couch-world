// Round 6b: Couch World with a made-up pair from the house (names, looks, portraits). Needs `npx vite preview --port 4175`
// on a VITE_STAGE=1 build. node tools/round6b/c1.cjs [ready]   (ready: the family's own pair, nothing may change)
const { chromium } = require('playwright'); const fs = require('fs');
const OUT = '/home/user/r6b/shots/', OUT7 = process.env.OUT || OUT;
const KIDS = { keira: { name: 'Juniper', hair: 'red', skin: 'tan', build: 1 }, mila: { name: 'Otis', boy: true, hair: 'black', skin: 'brown', build: -1 } };
if (process.env.TEEN) { KIDS.keira.teen = true; KIDS.mila.teen = true; }
// wardrobe round: a hair style and a body shape from the new maker
if (process.env.STYLES) { delete KIDS.keira.build; delete KIDS.mila.build; Object.assign(KIDS.keira, { style: 'braids', shape: 0.9 }); Object.assign(KIDS.mila, { style: 'curly', shape: -0.9, hair: '#3f7fbf' }); KIDS.keira.skin = 'cocoa'; }
(async () => {
  const ready = process.argv.includes('ready'), tag = ready ? 'r' : 'm';
  const faces = { keira: 'data:image/jpeg;base64,' + fs.readFileSync(fs.existsSync(OUT + 'face0.jpg') ? OUT + 'face0.jpg' : '/home/user/w/m2/public/face-keira.jpg').toString('base64'), mila: 'data:image/jpeg;base64,' + fs.readFileSync(fs.existsSync(OUT + 'face1.jpg') ? OUT + 'face1.jpg' : '/home/user/w/m2/public/face-mila.jpg').toString('base64') };
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
  p.on('pageerror', (e) => { console.log('PAGEERR', e.message); fail++; });
  await p.addInitScript(([kids, faces, ready]) => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', '1');
    const h = { v: 1, found: ['opened', 'traveled'], got: [], hero: 'mila' }; if (!ready) h.kids = kids;
    localStorage.setItem('kmhouse.next.v1', JSON.stringify(h)); localStorage.setItem('kmhouse.v1', JSON.stringify(h));
    if (!ready) localStorage.setItem('kmhouse.kidfaces.next', JSON.stringify(faces));
    localStorage.setItem('km.intros.v1', JSON.stringify({ couch: 1 })); }, [KIDS, faces, ready]);
  await p.goto('http://localhost:4175/keira.html?hero=mila');
  await p.waitForFunction(() => !!window.__game, null, { timeout: 120000 }); await p.waitForTimeout(2500);
  await p.screenshot({ path: OUT7 + 'c1-title-' + tag + '.png' });
  const page = await p.evaluate(() => document.body.innerText);
  const BAD = /Keira|Mila|KEIRA|MILA|\{[KMBAO]:/;
  if (ready) ok(/Keira/.test(page) && /Mila/.test(page) && !/\{[KMBAO]:/.test(page), 'the ready-made pair are still Keira and Mila');
  else { ok(!BAD.test(page), 'the start screen never says Keira or Mila' + (BAD.test(page) ? ': ' + page.match(/.{0,30}(Keira|Mila|KEIRA|MILA|\{).{0,30}/)[0] : '')); ok(/Juniper/i.test(page) && /Otis/i.test(page), 'it says Juniper and Otis'); }
  const tags = await p.evaluate(() => [...document.querySelectorAll('.hero .face')].map((e) => getComputedStyle(e).backgroundImage.slice(0, 40)));
  console.log('faces', JSON.stringify(tags));
  const looks = await p.evaluate(() => window.__game.kids.map((k) => { let crop = false, hair = null; k.root.traverse((o) => { if (o.name === 'crop') crop = o.visible; if (/_hair$/.test(o.name)) hair = o.visible; }); return { crop, hair, hips: k.nodes.Hips.scale.x }; }));
  console.log('looks', JSON.stringify(looks));
  if (ready) ok(looks.every((l) => !l.crop && l.hair && l.hips === 1), 'and look exactly as drawn');
  else if (process.env.STYLES) ok(looks.every((l) => l.crop && !l.hair) && looks[0].hips > 1.2 && looks[1].hips < 0.86, 'both have their new hair styles and body shapes');
  else ok(looks[1].crop && !looks[1].hair && looks[0].hair && Math.abs(looks[0].hips - 1.09) < 1e-6 && Math.abs(looks[1].hips - 0.89) < 1e-6, 'the second kid has the short cut and both have their builds');
  await p.evaluate(() => window.__game.play()); await p.waitForTimeout(2500); await p.screenshot({ path: OUT7 + 'c1-play-' + tag + '.png' });
  await p.touchscreen.tap(200, 500); await p.waitForTimeout(260); await p.screenshot({ path: OUT7 + 'c1-punch-' + tag + '.png' });
  const page2 = await p.evaluate(() => document.body.innerText);
  if (!ready) ok(!BAD.test(page2), 'nor does the climb' + (BAD.test(page2) ? ': ' + page2.match(/.{0,30}(Keira|Mila|KEIRA|MILA|\{).{0,30}/)[0] : ''));
  console.log(fail ? fail + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fail ? 1 : 0);
})();
