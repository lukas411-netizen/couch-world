// round 18: a Dad bubble and a Mom bubble on the title couch. W H SHOTS
const { open } = require('../couch-round/lib.cjs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots18', W = +(process.env.W || 390), H = +(process.env.H || 844), tag = W > H ? 'tab' : 'ph';
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, clock: true, dpr: 2, seed: 3, init: `try{const s=(k,v)=>localStorage.setItem('cw.'+k,typeof v==='string'?v:JSON.stringify(v));s('km.intros.v1',{family:1});s('ung_runs','24');s('keiramila.save.v1',{bolts:0,best:1320,owned:['emerald'],skin:'emerald',muted:false})}catch(e){}` });
  const freeze = () => page.evaluate(() => { const el = document.querySelector('.pop.row'); for (const a of el.getAnimations()) { a.pause(); a.currentTime = 900; } });
  await page.clock.runFor(3000);
  await page.evaluate(() => window.__r17.roomSay('Did you find the remote? I found a raisin.', -0.73, 0.4, 2600, 'dad')); await freeze(); await page.screenshot({ path: `${SH}/${tag}-bubble-dad.png` });
  await page.evaluate(() => window.__r17.roomSay('Take your hat off your eyes, dear.', 0.76, 0.27, 2600, 'mom')); await freeze(); await page.screenshot({ path: `${SH}/${tag}-bubble-mom.png` });
  console.log(errors.slice(0, 3).join('\n') || 'no errors'); await browser.close();
})();
