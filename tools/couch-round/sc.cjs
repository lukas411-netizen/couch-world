// scenario runner: node sc.cjs <name> ; frames go to out/<name>/, a contact sheet to out/<name>.png
const { open } = require('./lib.cjs');
const { execSync } = require('child_process');
const fs = require('fs');
const PRE = `
  const G = window.__game, L = G.level, B = G.B;
  window.clearLevel = () => { L.reset(1.2); L.topY = 1e9; };
  window.floor = (y = 2, w = 3.5, x = 0) => L.add('normal', x, y, w);
  window.hazard = (h) => { L.hazards.push(h); L.scene.add(h.m); return h; };
`;
const S = {
  punchR: { hero: 1, setup: `clearLevel(); floor(2, 3); const p = floor(6.2, 1.2, 2.6); hazard(G.hz.makePeeper(1.3, 5.6, [1.3, 1.3])); B.x = 0; B.y = 2.2; B.vy = 15.5; B.vx = 2;`, pre: 400, acts: { 0: `G.kick()` }, n: 14, dt: 33, clip: [40, 330, 310, 330] },
  punchL: { hero: 1, setup: `clearLevel(); floor(2, 3); hazard(G.hz.makeMoth(-1.3, 5.6, [-1.3, -1.3])); B.x = 0; B.y = 2.2; B.vy = 15.5; B.vx = -2; `, pre: 400, acts: { 0: `G.B.vx = -3; G.kick()` }, n: 14, dt: 33, clip: [40, 330, 310, 330] },
  kick: { hero: 0, setup: `clearLevel(); floor(2, 3); hazard(G.hz.makePeeper(1.3, 5.6, [1.3, 1.3])); B.x = 0; B.y = 2.2; B.vy = 15.5; B.vx = 2;`, pre: 400, acts: { 0: `G.kick()` }, n: 14, dt: 33, clip: [40, 330, 310, 330] },
};
for (const k of ['kite', 'umbrella', 'plane']) for (const h of [0, 1])
  S['ride_' + k + h] = { hero: h, setup: `clearLevel(); floor(2, 3); const pw = G.hz.makePower('home', 0.3, 4.4, '${k}'); L.powers.push(pw); L.scene.add(pw.m); B.x = 0; B.y = 2.2; B.vy = 15.5;`, pre: 0, n: 18, dt: 180 };
S.breath = { hero: 0, setup: `clearLevel(); floor(2, 3); L.add('star', 0.4, 4.4, 1.8, 'breath'); B.x = 0.3; B.y = 2.2; B.vy = 15.5;`, pre: 0, n: 24, dt: 150 };
S.spoon = { hero: 1, setup: `clearLevel(); floor(2, 3); L.add('spoon', 0.6, 4.2, 1.05, 'spoon', -1); B.x = 0.6; B.y = 2.2; B.vy = 15.5;`, pre: 500, n: 24, dt: 50 };
S.comb = { hero: 0, setup: `clearLevel(); floor(2, 3); const c = G.hz.makeComb(1.6, 4.4, 4.3, -1); L.combs.push(c); L.scene.add(c.m); floor(10.6, 1.6, 0.2); B.x = 1.35; B.y = 2.2; B.vy = 15.5;`, pre: 250, n: 18, dt: 66, clip: [120, 150, 270, 560] };
S.bunny = { hero: 1, setup: `clearLevel(); floor(2, 3); L.add('bunny', 0.5, 4.3, 1.15, 'bunny'); B.x = 0.5; B.y = 2.2; B.vy = 15.5;`, pre: 400, n: 12, dt: 100 };
S.kernel = { hero: 0, setup: `clearLevel(); floor(2, 3); L.add('popcorn', 0.5, 4.3, 0.85, 'kernel'); B.x = 0.5; B.y = 2.2; B.vy = 15.5;`, pre: 500, n: 18, dt: 50 };
S.fork = { hero: 0, setup: `clearLevel(); floor(2, 2, -1.5); L.add('fork', 3.2, 4.3, 1.7, 'fork', 1); B.x = 2.6; B.y = 2.2; B.vy = 15.5;`, pre: 500, n: 18, dt: 50 };
S.keys = { hero: 1, setup: `clearLevel(); floor(2, 3); const k = G.hz.makeKeys(0.2, 5.6); L.keys.push(k); L.scene.add(k.m); B.x = 0; B.y = 2.2; B.vy = 15.5;`, pre: 150, n: 18, dt: 66 };
S.lolly = { hero: 0, setup: `clearLevel(); floor(2, 3); const p = floor(4.4, 2.2, 0.3); const h = hazard(G.hz.makeLolly(p)); B.x = h.x; B.y = 2.2; B.vy = 15.5;`, pre: 400, n: 24, dt: 66 };
S.sock = { hero: 0, setup: `clearLevel(); floor(2, 3); const p = floor(4.4, 2.2, 0.3); const h = hazard(G.hz.makeSockWorm(p)); B.x = 0.3; B.y = 2.2; B.vy = 15.5;`, pre: 400, n: 18, dt: 66 };
S.ball = { hero: 1, setup: `clearLevel(); floor(2, 3); hazard(G.hz.makeBall(-2, 5.2, [-3.4, 3.4])); hazard(G.hz.makeTeeth(2.5, 7.6, [-3.4, 3.4])); B.x = 0.3; B.y = 2.2; B.vy = 15.5;`, pre: 0, n: 24, dt: 100 };
S.zoo = { hero: 1, setup: `clearLevel(); floor(2, 3); const p = floor(4.4, 2.2, -1.8); hazard(G.hz.makeLolly(p)); const q = floor(4.4, 2.2, 1.9); hazard(G.hz.makeSockWorm(q)); hazard(G.hz.makeBall(-2, 6.6, [-2.5, -1.5])); hazard(G.hz.makeTeeth(1.6, 6.6, [1, 2.4])); const k = G.hz.makeKeys(0, 9); L.keys.push(k); L.scene.add(k.m); L.addBolt(-1.2, 10.6, 1); L.addBolt(0, 10.6, 10); L.addBolt(1.2, 10.6, 25); const m = G.hz.makePower('magnet', -2.6, 9, undefined, true); L.powers.push(m); L.scene.add(m.m); for (const [i, kd] of ['kite', 'umbrella', 'plane'].entries()) { const pw = G.hz.makePower('home', 1.4 + i * 1.0, 8.6 + (i % 2), kd); L.powers.push(pw); L.scene.add(pw.m); } B.x = 0; B.y = 2.2; B.vy = 20;`, pre: 0, n: 5, dt: 160 };
S.eye = { hero: 0, setup: `clearLevel(); floor(50, 3.5); floor(47, 3.5, -2); B.x = 0; B.y = 50.2; B.vy = 15.5; G.gaze.next = 0.05;`, pre: 1500, n: 18, dt: 110 };
S.coins = { hero: 0, setup: `clearLevel(); floor(2, 3); L.addBolt(-1.2, 4.6, 1); L.addBolt(0, 4.6, 10); L.addBolt(1.2, 4.6, 25); L.addBolt(-1.2, 6, 1); L.addBolt(0, 6, 10); L.addBolt(1.2, 6, 25); B.x = -2.4; B.y = 2.2; B.vy = 15.5;`, pre: 0, n: 4, dt: 120 };
S.coins2 = { hero: 0, setup: `clearLevel(); floor(2, 3); L.addBolt(-1.2, 4.6, 1); L.addBolt(0, 4.6, 10); L.addBolt(1.2, 4.6, 25); B.x = -2.6; B.y = 2.2; B.vy = 15.5;`, pre: 0, n: 10, dt: 130 };
S.seats = { hero: 0, setup: `clearLevel(); floor(2, 3); L.add('normal', -1.6, 4.6, 2.3, 'remote'); L.add('normal', 1.7, 6.4, 2.5, 'tray'); L.add('crumble', -2, 8.2, 1.4, 'puff'); const c = L.add('moving', 1.5, 9.6, 1.5, 'card'); c.vx = 0.01; L.add('popcorn', 2.6, 4.4, 0.85, 'kernel'); L.add('spoon', 0.6, 8.0, 1.05, 'spoon', 1); L.add('bunny', -2.4, 10.4, 1.15, 'bunny'); B.x = 0; B.y = 2.2; B.vy = 22;`, pre: 0, n: 4, dt: 150 };

(async () => {
  const name = process.argv[2], sc = S[name];
  if (!sc) { console.log(Object.keys(S).join(' ')); return; }
  const dpr = Number(process.argv[3] || 1);
  const { browser, page, errors } = await open('?nohint', { clock: true, seed: 3, dpr });
  await page.evaluate(PRE);
  await page.evaluate((h) => window.__game.play(h), sc.hero);
  await page.clock.runFor(450);
  await page.evaluate(`(() => { const G = window.__game, L = G.level, B = G.B; ${sc.setup} })()`);
  if (sc.pre) await page.clock.runFor(sc.pre);
  const dir = `out/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const log = [];
  for (let i = 0; i < sc.n; i++) {
    if (sc.acts && sc.acts[i]) await page.evaluate(`(() => { const G = window.__game; ${sc.acts[i]} })()`);
    await page.clock.runFor(sc.dt);
    const f = `${dir}/${String(i).padStart(2, '0')}.png`;
    await page.screenshot(sc.clip ? { path: f, clip: { x: sc.clip[0], y: sc.clip[1], width: sc.clip[2], height: sc.clip[3] } } : { path: f });
    log.push(await page.evaluate(() => { const G = window.__game, B = G.B; return `${G.state} y${B.y.toFixed(2)} vy${B.vy.toFixed(1)} x${B.x.toFixed(2)} c${G.runBolts}${G.hold ? ' hold:' + G.hold.kind : ''}${B.rush > 0 ? ' rush' : ''}`; }));
  }
  console.log(log.join('\n'));
  const pops = await page.evaluate(() => [...document.querySelectorAll('#pops .pop')].map((e) => e.textContent).join(' | '));
  console.log('pops:', pops, '| toast:', await page.evaluate(() => document.getElementById('toast').textContent));
  if (errors.length) console.log(errors.slice(0, 5));
  await browser.close();
  const cols = sc.cols || 6;
  execSync(`montage ${dir}/*.png -tile ${cols}x -geometry ${sc.clip ? '' : '260x'}+2+2 -background '#222' out/${name}.png`);
})();
