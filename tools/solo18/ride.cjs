// round 18: a bubble rides with a bouncing girl on the title couch (two frames a moment apart). W H SHOTS
const { open } = require('../couch-round/lib.cjs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots18', W = +(process.env.W || 390), H = +(process.env.H || 844);
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, clock: true, dpr: 1, seed: 3, init: `try{const s=(k,v)=>localStorage.setItem('cw.'+k,typeof v==='string'?v:JSON.stringify(v));s('km.intros.v1',{family:1});s('ung_runs','24');s('keiramila.save.v1',{bolts:0,best:1320,owned:['emerald'],skin:'emerald',muted:false})}catch(e){}` });
  await page.clock.runFor(3000);
  await page.evaluate(() => { window.__r17.roomSay('I can see the ceiling!', -0.15, 0.3, 6000, 'iris'); const el = document.querySelector('.pop.row'); for (const a of el.getAnimations()) { a.pause(); a.currentTime = 900; } });
  const out = [];
  for (let i = 0; i < 4; i++) { await page.clock.runFor(220); out.push(await page.evaluate(() => { const el = document.querySelector('.pop.row'); return el.style.left + ' ' + el.style.top; })); await page.screenshot({ path: `${SH}/ride-${i}.png` }); }
  console.log(out.join(' | ')); console.log(errors.slice(0, 3).join('\n') || 'no errors'); await browser.close();
})();
