// autopilot climb in real time. env: W H N WHO SHOTS GAP BEST BOX FLOORS END(1 = force game over and shoot the recap)
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const W = +(process.env.W||390), H = +(process.env.H||844);
  const init = `try {
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: ${+(process.env.BEST||90)}, owned: ['emerald'], skin: 'emerald', muted: false }));
    localStorage.setItem('cw.box.v1', '${process.env.BOX||'[]'}');
    localStorage.setItem('cw.floors.v1', '${process.env.FLOORS||'[38,2,4,0,0,0,0,0,0,0]'}');
    localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 }));
  } catch (e) {}`;
  const { browser, page, errors } = await open(process.env.Q||'?autopilot', { w: W, h: H, dpr: 1, init });
  await page.waitForTimeout(2500);
  await page.evaluate(`__game.play(${+(process.env.WHO||0)}, false, true)`);
  let i = 0;
  for (let k = 0; k < +(process.env.SHOTS||5); k++) {
    await page.waitForTimeout(+(process.env.GAP||3000));
    await page.screenshot({ path: `/home/user/shots/${process.env.N||'a'}${i++}.png` });
    if (await page.evaluate('__game.state') === 'over') break;
  }
  console.log(JSON.stringify(await page.evaluate(`({ state: __game.state, m: Math.round(__game.maxY / 2), ls: Object.fromEntries(Object.entries(localStorage)) })`)));
  if (process.env.END) {
    if (await page.evaluate('__game.state') !== 'over') await page.evaluate('__game.gameOver()');
    await page.waitForTimeout(4500);
    await page.screenshot({ path: `/home/user/shots/${process.env.N||'a'}${i++}.png` });
    await page.waitForTimeout(5000);
    await page.screenshot({ path: `/home/user/shots/${process.env.N||'a'}${i++}.png` });
    console.log(JSON.stringify(await page.evaluate(`Object.fromEntries(Object.entries(localStorage).filter(([k]) => !/book|save/.test(k)))`)));
    await page.evaluate(`document.querySelector('#againBtn, #menuBtn, #homeBtn')?.click()`);
  }
  console.log(errors.join('\n'));
  await browser.close();
})();
