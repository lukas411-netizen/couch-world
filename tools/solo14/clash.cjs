// Round 14: the clash check. Every family member, in every way they sit or stand in the living room, against the couch
// made solid. Fails (exit 1) if any point of skin or clothes is more than DEEP (5 cm) inside the couch, if hips are not
// on the seat, or feet are under the floor. Run after `VITE_SOLO=1 npm run build` with `npx vite preview --port 4173`.
const { open } = require('../couch-round/lib.cjs');
const DEEP = +(process.env.DEEP || 0.05);
(async () => {
  const rows = [];
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 1280, h: 800, init, clock: true });
  await page.clock.runFor(2500);
  const take = async (pose) => { const r = await page.evaluate(([p, d]) => window.__r14.clash(p, d), [pose, DEEP]); rows.push(...r); };
  // the start screen: Dad sunk in his end (sipping now and then), Mom upright at hers, the girls bouncing
  const Q = !!process.env.QUICK;
  for (let i = 0; i < (Q ? 2 : 6); i++) { await take('title-' + i); await page.clock.runFor(1100); }
  // the Catwalk: one of them on the rug, the rest sit and watch
  for (const who of Q ? [4] : [4, 3, 0, 1]) {
    await page.evaluate((w) => { window.__r11.SP.who = w; window.__r11.openSpot('looks'); }, who);
    await page.clock.runFor(1500); await take('catwalk-' + who);
    await page.evaluate(() => window.__r11.closeSpot()); await page.clock.runFor(1200);
  }
  console.log('couch solid', JSON.stringify(await page.evaluate(() => window.__r14.solid)));
  await browser.close();
  if (!Q) {
  // the story's living room: everybody sitting, the girls on the edge with their legs swinging
  const s = await open('?nohint&intro&all', { w: 1280, h: 800, init: `try { localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`, clock: true });
  for (let i = 0; i < 30; i++) { await s.page.clock.runFor(1000); if (await s.page.evaluate(() => { const k = window.__game; return true; })) { } }
  const r = await s.page.evaluate((d) => window.__r14.clash('story', d), DEEP); rows.push(...r);
  await s.browser.close();
  }
  let bad = 0;
  for (const r of rows) {
    const seated = r.seat === 'dad' || r.seat === 'mom' || r.seat === 'kid';
    const why = [];
    if (r.deep > 0) why.push(`${r.deep} points through the couch (worst ${(r.worst * 100).toFixed(0)} cm at ${r.where}: ${Object.entries(r.parts).map(([k, v]) => k + ' ' + v).join(', ')})`);
    if (seated && (r.hipsOverSeat < -0.12 || r.hipsOverSeat > 0.16)) why.push(`hips ${(r.hipsOverSeat * 100).toFixed(0)} cm off the seat`);
    if (r.feetOverFloor < -0.02) why.push(`feet ${(-r.feetOverFloor * 100).toFixed(0)} cm under the floor`);
    if (why.length) bad++;
    console.log(`${why.length ? 'FAIL' : 'ok  '} ${r.pose.padEnd(10)} ${r.who.padEnd(5)} seat=${(r.seat || '-').padEnd(4)} hips ${(r.hipsOverSeat * 100).toFixed(0)} cm, low point ${(r.feetOverFloor * 100).toFixed(0)} cm ${why.join('; ')}`);
  }
  console.log(errors.slice(0, 5).join('\n') || 'no page errors');
  console.log(bad ? `CLASH CHECK FAILED: ${bad} of ${rows.length}` : `clash check passed: ${rows.length} poses`);
  process.exit(bad ? 1 : 0);
})();
