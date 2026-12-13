// The boss fight, start to finish, with pictures. Start the game first (VITE_SOLO=1 npx vite --port 5185), then:
//   GPU=1 PORT=5185 node tools/boss/fight.cjs        (env OUT = where the pictures go, W/H = screen size)
const { open } = require('../couch-round/lib.cjs');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, '../local/out/boss'); fs.mkdirSync(OUT, { recursive: true });
const W = +process.env.W || 390, H = +process.env.H || 844, tag = process.env.TAG || '';
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?boss&nohint' + (process.env.Q || ''), { w: W, h: H, init: save, clock: true, dpr: 2, seed: 7 });
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + tag + '.png') });
  const st = () => page.evaluate(() => { const b = window.__boss, f = b.fight, B = window.__r21.B; return { state: window.__game.state, y: +B.y.toFixed(2), x: +B.x.toFixed(2), arena: b.arena && { y: b.arena.y, over: b.arena.over, done: b.arena.done }, fight: f && { phase: f.phase, hp: f.hp, dad: f.dadHp, ...f.debug }, cp: b.cp }; });
  await page.clock.runFor(1200); await shot('0-link');
  await page.click('#bossGo'); await page.clock.runFor(900);
  console.log('start', JSON.stringify(await st())); await shot('1-below');
  // climb to it by itself? no autopilot here: put him on the cushion
  await page.evaluate(() => window.__boss.begin()); await page.clock.runFor(700); await shot('2-no-bounce');
  console.log('begun', JSON.stringify(await st()));
  await page.clock.runFor(1800); await shot('3-laugh');
  await page.clock.runFor(1500); await shot('4-card');
  for (let i = 0; i < 8; i++) { await page.mouse.click(200, 400); await page.clock.runFor(350); }
  await page.clock.runFor(600); console.log('fight', JSON.stringify(await st())); await shot('5-fight');
  // run right, jump, kick
  const close = async (n) => { const q = await page.evaluate(() => { const B = window.__r21.B, v = new (window.__game.camera.position.constructor)(B.x, B.y + 0.7, 0).project(window.__game.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; }); await page.screenshot({ path: path.join(OUT, n + tag + '.png'), clip: { x: Math.max(0, Math.min(W - 180, q.x - 90)), y: Math.max(0, q.y - 110), width: 180, height: 180 } }); };
  await page.clock.runFor(900); await close('6a-stand');
  await page.keyboard.down('ArrowRight'); await page.clock.runFor(300); await close('6b-run'); await page.clock.runFor(110); await close('6c-run'); await shot('6-run');
  await page.keyboard.press('Space'); await page.clock.runFor(260); await page.keyboard.press('Space'); await page.clock.runFor(80); await close('7a-kick'); await shot('7-jump-kick'); await page.keyboard.up('ArrowRight');
  // watch its moves for a while, standing still: log what happens
  const log = [];
  for (let i = 0; i < 46; i++) { await page.clock.runFor(250); const s = await st(); log.push(`${s.fight.mode}${s.fight.stuck > 0 ? '*' : ''} n${s.fight.notes} w${s.fight.waves} dad${s.fight.dad}`);
    if (s.fight.notes && !fs.existsSync(path.join(OUT, '8-notes' + tag + '.png'))) await shot('8-notes');
    if (s.fight.stuck > 0.5 && !fs.existsSync(path.join(OUT, '9-stuck' + tag + '.png'))) { await shot('9-stuck'); await page.evaluate(() => window.__boss.hit(1)); await page.clock.runFor(120); await shot('9b-ticked'); }
    if (s.fight.waves && !fs.existsSync(path.join(OUT, '10-line' + tag + '.png'))) await shot('10-line');
    if (s.fight.mode === 'swoop' && s.fight.mt > 1 && !fs.existsSync(path.join(OUT, '11-gloat' + tag + '.png'))) await shot('11-gloat');
    if (s.fight.phase !== 'fight') break; }
  console.log(log.join(' | ')); console.log('after watching', JSON.stringify(await st()));
  if (process.env.LOSE) { for (let i = 0; i < 60; i++) { await page.clock.runFor(500); const s = await st(); if (!s.fight || s.state !== 'play') break; } await page.clock.runFor(2500); console.log('lost', JSON.stringify(await st())); await shot('L-over'); }
  else {
    await page.evaluate(() => window.__boss.hit(5)); await page.clock.runFor(2600); await shot('12-page-two'); console.log('p2', JSON.stringify(await st()));
    await page.clock.runFor(2500); await page.evaluate(() => window.__boss.hit(9)); await page.clock.runFor(900); await shot('13-impossible');
    await page.clock.runFor(1400); await shot('14-done'); await page.clock.runFor(2500); await shot('15-cheer'); console.log('win', JSON.stringify(await st()));
    await page.clock.runFor(6000); console.log('after', JSON.stringify(await st())); await shot('16-climbing-on');
    await page.clock.runFor(3000); console.log('later', JSON.stringify(await st())); await shot('17-later');
  }
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
