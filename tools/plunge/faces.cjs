const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 3 });
  await page.clock.runFor(2500); await page.waitForTimeout(3000);
  const P = (f, a) => page.evaluate(f, a);
  await P(() => { const p = window.__phone.p; p.startLevel(2); }); await page.clock.runFor(300);
  await P(() => { const p = window.__phone.p; p.flickNow(0.2, 1.0); }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.spawnT = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; for (const k of p.things) k.pop = 0;
    const at = [[-2.2, 4.6], [0, 4.6], [2.2, 4.6], [-2.2, 2.2], [2.2, 2.2], [-2.2, -1.5], [2.2, -1.5]];
    [0, 1, 2, 3].forEach((ci, i) => p.addBug(true, false, undefined, { ci, at: { x: at[i][0], y: at[i][1] } }));
    p.addBug(true, false, 'bee', { at: { x: at[4][0], y: at[4][1] } }); p.addBug(true, false, 'spider', { at: { x: at[5][0], y: at[5][1] } }); p.addBug(true, false, 'frog');
    window.__f = (bl, bu, jw) => { for (const k of p.things) if (k.face) { k.face.uBlink.value.setScalar(bl); k.face.uBulge.value = bu; k.face.uJaw.value = jw; k.blT = 99; k.talkT = 99; } }; });
  await page.clock.runFor(2600);
  const poses = [['rest', 0, 0, 0.1], ['blink', 1, 0, 0.1], ['scared', 0, 1, 1], ['talk', 0, 0, 0.8]];
  for (const [n, bl, bu, jw] of poses) {
    // freeze the drive by overriding each frame for a few frames
    for (let i = 0; i < 3; i++) { await P(([bl, bu, jw]) => window.__f(bl, bu, jw), [bl, bu, jw]); await page.clock.runFor(8); }
    await P(([bl, bu, jw]) => window.__f(bl, bu, jw), [bl, bu, jw]); await page.clock.runFor(8); await page.screenshot({ path: `/tmp/fc/${n}.png` });
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
