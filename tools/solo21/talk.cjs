// round 21: after a fall, a tap goes to the family's next line (not straight to the ticket), and the ticket comes after the last.
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed: +(process.env.SEED || 7) });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  await page.evaluate(() => { window.__r21.B.y -= 60; });
  const st = () => page.evaluate(() => ({ state: window.__game.state, ticket: !document.getElementById('over').classList.contains('hidden'), bubbles: [...document.querySelectorAll('.rsay, .pop.say, .roomsay')].map((e) => e.textContent).slice(-2), all: document.body.innerText.split('\n').filter((l) => l.length > 12).slice(-3) }));
  for (let i = 0; i < 40; i++) { await page.clock.runFor(500); const s = await st(); if (s.state === 'over') break; if (i % 4 === 0) await page.mouse.click(195, 300); }
  console.log('reached', JSON.stringify(await st()));
  for (let k = 0; k < 6; k++) { await page.clock.runFor(400); await page.mouse.click(195, 300); await page.clock.runFor(120); const s = await st(); console.log('tap', k + 1, JSON.stringify(s)); if (s.ticket) break; }
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
