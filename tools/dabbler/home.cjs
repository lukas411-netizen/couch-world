// node tools/dabbler/home.cjs : the Dabbler loading screen = the Couch World home screen with the title reading DABBLER WORLD
// (Luke 2026-12-13). Writes public/dabbler/room.webp (no title), room-wide.webp and logo.webp (the title alone, see-through).
const { open } = require('../couch-round/lib.cjs'); const fs = require('fs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); } catch (e) {}`;
const L1 = `<i class="scr" data-n="3" style="--r:-7deg">D</i><i class="btn4" style="--r:4deg">A</i><i class="mag" style="color:#e2574c;--r:-3deg">B</i><i class="news" style="--r:6deg">B</i><i class="blk" style="--r:-5deg">L</i><i class="mag" style="color:#f2c14e;--r:5deg">E</i><i class="scr" data-n="7" style="--r:-4deg">R</i>`;
const L2 = `<i class="mag" style="color:#f2c14e;--r:5deg">W</i><i class="btn4 pink" style="--r:-6deg">O</i><i class="scr" data-n="1" style="--r:4deg">R</i><i class="news" style="--r:-4deg">L</i><i class="mag" style="color:#6fc3b6;--r:7deg">D</i>`;
(async () => {
  for (const [n, w, h, d] of [['', 390, 844, 2], ['-wide', 1280, 800, 1.5]]) {
    const { browser, page, errors } = await open('?nohint&nointro', { w, h, init: save, clock: true, dpr: d, seed: +(process.env.SEED || 7) });
    await page.clock.runFor(+(process.env.T || 2600));
    await page.evaluate(([a, b]) => {
      for (const el of document.body.children) if (el.id !== 'c' && el.id !== 'title' && el.tagName !== 'SCRIPT') el.style.display = 'none';
      const h1 = document.querySelector('#title h1'); h1.setAttribute('aria-label', 'Dabbler World'); h1.querySelector('.l1').innerHTML = a; h1.querySelector('.l2').innerHTML = b;
      for (const an of document.getAnimations()) { an.pause(); an.currentTime = 0;}
      document.querySelectorAll('#title i').forEach((i) => { i.style.animation = 'none'; });
      document.querySelectorAll('#title span').forEach((s) => { s.style.animation = 'none'; });
    }, [L1, L2]);
    await page.screenshot({ path: `out/home${n}-full.png` });
    await page.evaluate(() => { document.getElementById('title').style.visibility = 'hidden'; });
    await page.screenshot({ path: `out/home${n}-room.png` });
    await page.evaluate(() => { document.getElementById('title').style.visibility = ''; document.getElementById('c').style.visibility = 'hidden'; document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent'; });
    const bb = await (await page.$('#title h1')).boundingBox();
    await page.screenshot({ path: `out/home${n}-logo.png`, omitBackground: true, clip: { x: Math.max(0, bb.x - 16), y: Math.max(0, bb.y - 16), width: Math.min(w, bb.width + 32), height: bb.height + 40 } });
    console.log(n || 'phone', JSON.stringify(bb), 'title top', await page.evaluate(() => document.getElementById('title').getBoundingClientRect().top), errors.slice(0, 3).join(' | '));
    await browser.close();
  }
})();
