// close-up review shots (2026-12-15): every bug in the manual card, front glow/no glow, 3/4, from above. PORT= BUGS=0,1,2 OUT= Q='?hd=simple' node tools/plunge/bugreview15.cjs
const { open } = require('../couch-round/lib.cjs');
const OUT = process.env.OUT || '/tmp/rv/out'; const LIST = (process.env.BUGS || '0').split(',').map(Number);
const ANG = [[0,0,1,'front'],[0,0,0,'front-noglow'],[-0.8,0,0,'side'],[0,-0.4,0,'top']];
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const { browser, page, errors } = await open(process.env.Q || '', { page: '/plunger.html', ready: '__phone', w: 430, h: 900, dpr: 2 });
  const P = (f, a) => page.evaluate(f, a);
  await page.waitForFunction(() => window.__phone.p.crit?.[0]?.calm, null, { timeout: 180000 });
  await P(() => { const p = window.__phone.p; p.save.taught.howto = 1; p.howto.show(); p.howto.page(4); });
  await page.waitForTimeout(800);
  for (const ci of LIST) {
    const t0 = Date.now();
    await P(async (ci) => { const p = window.__phone.p; p.bugCard.hide(); await p.loadKind(p.constructor && window.__CRIT ? '' : undefined).catch(()=>{}); }, ci).catch(()=>{});
    const key = await P(async (ci) => { const p = window.__phone.p; const info = p.bugCard.h.info(ci); await p.loadKind(info.key); p.bugCard.stepped = true; p.bugCard.show(ci, [ci]); p.bugCard.stepped = true; return info.key; }, ci);
    await page.waitForTimeout(2500);
    await page.addStyleTag({ content: '#rd .bcd .hn,#rd .bcd .bsay{display:none!important}' });
    for (const [yaw, pitch, glow, nm] of ANG) {
      await P(([yaw,pitch,glow]) => { const c = window.__phone.p.bugCard; c.glowOn = !!glow; c.glowK = glow; c.yaw = yaw; c.pitch = pitch; c.vy = 0; c.idle = 0; c.poke = 9; c.fx = 0; c.fy = 0; for (let i = 0; i < 4; i++) { c.yaw = yaw; c.idle = 0; c.step(0.02); } }, [yaw,pitch,glow]);
      const st = await page.$('#rd .bcd .st'); await st.screenshot({ path: `${OUT}/${String(ci).padStart(2,'0')}-${key}-${nm}.png` });
    }
    console.log(ci, key, ((Date.now()-t0)/1000).toFixed(1)+'s');
  }
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
