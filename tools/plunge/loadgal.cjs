// 2026-12-14 load-size pass: every bug model of stops 1-5, alone and close, drawn from a build (PORT). Run on two builds and compare.
// node tools/plunge/loadgal.cjs <out.png>   env PORT (4173)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 7 });
  const P = (f, a) => page.evaluate(f, a);
  await P(() => { const p = window.__phone.p; if (p.loadStop) for (let i = 0; i < 5; i++) p.loadStop(i, false); });
  await page.waitForTimeout(15000);
  const url = await P(async (only) => {
    const p = window.__phone.p, THREE = window.__THREE; const r = p.host.renderer;
    const items = [...p.crit.map((c, i) => [i, c.calm]), ...Object.entries(p.sp3).map(([n, c]) => [n, c.calm])].filter(([k, o]) => o && (!only || only.includes(String(k)))); window.__names = items.map(([k]) => String(k)).join(',');
    const S = 200, C = 8, R = Math.ceil(items.length / C), cv = document.createElement('canvas'); cv.width = S * C; cv.height = S * R; const g = cv.getContext('2d'); g.fillStyle = '#9fb4c8'; g.fillRect(0, 0, cv.width, cv.height);
    r.setPixelRatio(1); r.setSize(S, S, false);
    const sc = p.icoSc, cam = p.icoCam;
    const keep = [...sc.children]; keep.forEach((o) => { if (!o.isLight) o.visible = false; });
    items.forEach(([k, o], i) => { const c = o.clone(); sc.add(c); r.setClearColor(0x9fb4c8, 1); r.render(sc, cam); g.drawImage(r.domElement, (i % C) * S, Math.floor(i / C) * S); g.fillStyle = '#000'; g.font = '14px sans-serif'; g.fillText(String(k), (i % C) * S + 4, Math.floor(i / C) * S + 16); sc.remove(c); });
    return cv.toDataURL('image/png');
  }, process.env.NAMES ? process.env.NAMES.split(',') : null);
  console.log('NAMES=' + await P(() => window.__names));
  fs.writeFileSync(process.argv[2] || '/tmp/gal.png', Buffer.from(url.split(',')[1], 'base64')); console.log('ok', errors.slice(0, 3));
  await browser.close();
})();
