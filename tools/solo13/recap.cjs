// round 13: the ticket after a fall on a short screen. Adds extra rows (EXTRA) to prove it scrolls and AGAIN stays on screen.
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots'; fs.mkdirSync(SH, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const W = +(process.env.W || 390), H = +(process.env.H || 600);
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: W, h: H, init, clock: true });
  await page.clock.runFor(3000);
  await page.evaluate(() => window.__game.play(0, false, true));
  await page.clock.runFor(5000);
  await page.evaluate(() => window.__r7.startSpit());
  await page.clock.runFor(3500);
  await page.mouse.click(W / 2, 40); await page.clock.runFor(1500);   // tap skips the scene
  for (let i = 0; i < 12 && !(await page.evaluate(() => !document.getElementById('over').classList.contains('hidden'))); i++) { await page.mouse.click(W / 2, 40); await page.clock.runFor(1500); }
  const n = +(process.env.EXTRA || 6);
  await page.evaluate((n) => { const r = document.getElementById('overRows'); for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.className = 'rrow'; d.innerHTML = `<span class="ic">${i}</span><span><b>Extra row ${i}</b><small>to make the ticket long</small></span>`; r.appendChild(d); } }, n);
  await page.clock.runFor(1500);
  await page.screenshot({ path: `${SH}/recap_${W}x${H}.png` });
  const info = await page.evaluate(() => { const r = document.getElementById('recap'), a = document.getElementById('again').getBoundingClientRect(); return { sh: r.scrollHeight, ch: r.clientHeight, againBottom: a.bottom, vh: innerHeight, rows: document.querySelectorAll('#overRows .rrow').length }; });
  await page.evaluate(() => { document.getElementById('recap').scrollTop = 9999; }); await page.clock.runFor(300);
  await page.screenshot({ path: `${SH}/recap_${W}x${H}_end.png` });
  console.log(JSON.stringify(info));
  console.log(errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
})();
