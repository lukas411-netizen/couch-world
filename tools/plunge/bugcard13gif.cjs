// frames for the bug close-up GIF, time stepped by hand (15 fps): open a bug, swipe, poke, glow off, glow on.
// Writes f###.jpg + touch.json (where a finger is, for the dot drawn on top). PORT= OUT= BUG= node tools/plunge/bugcard13gif.cjs
const { open } = require('../couch-round/lib.cjs');
const OUT = process.env.OUT || '/tmp/bcg', CI = +(process.env.BUG ?? 2), DT = 1 / 15, CLIP = { x: 8, y: 40, width: 374, height: 632 };
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, dpr: +(process.env.DPR || 1) });
  const P = (f, a) => page.evaluate(f, a);
  await page.waitForFunction((ci) => window.__phone.p.crit?.[ci]?.calm, CI, { timeout: 120000 });
  await P(() => { const p = window.__phone.p; p.save.seen = [0, 1, 2, 3, 4, 5, 6, 7, 9, 11, 23, 25, 26, 28, 30, 31, 32, 33, 34]; p.save.sq = { 0: 37, 2: 12, 34: 4 }; p.save.taught.howto = 1; p.howto.show(); p.howto.page(4); });
  await page.waitForTimeout(1500);
  const freeze = () => P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} }));
  await freeze();
  let n = 0; const touch = [];
  const frame = async (f, tch) => {
    await P(([dt, f]) => { const c = window.__phone.p.bugCard; if (f) eval('(' + f + ')')(c); if (c.open) c.step(dt);
      document.getAnimations().forEach((a) => { try { a.pause(); a.currentTime = (a.currentTime || 0) + dt * 1000; } catch (e) {} }); }, [DT, f ? f.toString() : null]);
    await page.screenshot({ path: `${OUT}/f${String(n).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 90, clip: CLIP }); touch.push(tch || null); n++;
  };
  const hold = async (s, tch) => { for (let i = 0; i < Math.round(s * 15); i++) await frame(null, tch); };
  const tile = await (await page.$(`#rd .hto .bg[data-bug="${CI}"]`)).boundingBox(), tx = tile.x + tile.width / 2 - CLIP.x, ty = tile.y + tile.height / 2 - CLIP.y;
  await hold(0.8); await hold(0.25, [tx, ty]);
  await P((ci) => { const p = window.__phone.p; p.bugCard.stepped = true; p.bugCard.show(ci, p.bugList); }, CI); await freeze();
  await hold(2.4);
  const b = await (await page.$('#rd .bcd .st')).boundingBox(), cx = b.x + b.width / 2 - CLIP.x, cy = b.y + b.height / 2 - CLIP.y;
  // the swipe: the finger drags right across him, lets go, he spins on
  for (let i = 0; i < 6; i++) await frame((c) => { c.held = true; c.yaw += 0.42; c.idle = 0; c.hn.classList.add('gone'); c.fx = 0.4; }, [cx - 90 + i * 32, cy + i * 3]);
  await frame((c) => { c.held = false; c.vy = 7; }, null);
  await hold(3.6);
  // the poke
  await hold(0.2, [cx, cy - 20]); await frame((c) => c.doPoke(), [cx, cy - 20]); await hold(1.9);
  // glow off, then on
  const sw = await (await page.$('#rd .bcd .sw')).boundingBox(), sx = sw.x + 28 - CLIP.x, sy = sw.y + sw.height / 2 - CLIP.y;
  await hold(0.2, [sx, sy]); await frame((c) => c.setGlow(false), [sx, sy]); await hold(1.8);
  await hold(0.2, [sx, sy]); await frame((c) => c.setGlow(true), [sx, sy]); await hold(1.8);
  require('fs').writeFileSync(`${OUT}/touch.json`, JSON.stringify(touch));
  console.log('frames', n, 'errors', errors.slice(0, 5));
  await browser.close();
})();
