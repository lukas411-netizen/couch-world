// 2026-12-14 art-direction mock-ups: one frozen frame of a stop, split into layers so a mock-up can swap ONE layer and keep the rest real.
// out: <OUT>/lv<N>-{full,world,truckW,truckB,bugsW,bugsB,dadW,dadB,ui}.png   (W/B = over white / over black: alpha comes from the pair)
// env ZOOM=x,y,w (canvas px) draws only that part of the view, big. env CLEAN=1 hides the too-many-bugs warning and talk for art comparisons. env LV (default "0,1,2,3,4"), OUT, DPR (2), RUN ms of play before the frame (6000), Q query
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/layers'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html' + (process.env.Q || ''), ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 2), seed: +(process.env.SEED || 7) });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  await P(() => { const p = window.__phone.p; p.host.renderer.setPixelRatio(window.devicePixelRatio); window.dispatchEvent(new Event('resize')); p.__render = p.render; });
  // software GL is slow: the game's clock runs with drawing switched off, and only the frames we keep are drawn
  const run = async (ms) => { await P(() => { window.__phone.p.render = () => {}; }); await page.clock.runFor(ms); await P(() => { const p = window.__phone.p; p.render = p.__render; p.render(); }); };
  const save = (name, url) => fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  for (const lv of (process.env.LV || '0,1,2,3,4').split(',').map(Number)) {
    await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3, 4].slice(0, lv); p.save.sg = [7, 7, 7, 7, 7]; p.save.stars = [3, 3, 3, 3, 3]; p.save.plays = 9; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, hail: 2, wiper: 3, spr: 3, blind: 2, power: 2, bee: 2, frog: 2, spider: 2, hot: 2, dark: 2, howto: 1, flick: 1 }; p.startLevel(lv); }, lv);
    await page.waitForTimeout(4000); await run(800); await page.waitForTimeout(1500);
    await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await run(700);
    await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; });
    await run(+(process.env.RUN || 6000)); await page.waitForTimeout(800); await run(50);
    if (process.env.CLEAN) await P(() => { const p = window.__phone.p; p.ui.vig.classList.remove('on', 'hi'); p.ui.goal.textContent = ''; p.ui.car.classList.remove('on'); for (const k of ['say', 'bub']) if (p.ui[k]) p.ui[k].style.display = 'none'; });
    await P(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} }));
    await page.screenshot({ path: `${OUT}/lv${lv}-full.png` });
    const shots = await P((zoom) => {
      const p = window.__phone.p; if (zoom) { const cv0 = p.host.renderer.domElement; p.cam.setViewOffset(cv0.width, cv0.height, zoom[0], zoom[1], zoom[2], zoom[2] * cv0.height / cv0.width); }
      const T = p.scene.children[0].constructor, cv = p.host.renderer.domElement, out = {};
      const Color = p.scene.fog.color.constructor;
      const dadSet = new Set([p.cup, p.handle, p.hold]), truckSet = new Set([p.dash, p.dog].filter(Boolean)), never = new Set([p.gauge, p.ghost]);
      const keepS = p.scene.children.map((c) => c.visible), keepB = p.bg.children.map((c) => c.visible), bgWas = p.bg.background, softWas = p.soft ? p.soft.on : false, midWas = p.soft ? p.soft.mid.visible : true;
      const go = (name, world, mid, pick, flat) => {
        p.bg.children.forEach((c, i) => { c.visible = world ? keepB[i] : (c.isLight ? keepB[i] : false); });
        p.bg.background = world ? bgWas : new Color(flat);
        if (p.soft) { p.soft.on = world ? softWas : false; p.soft.mid.visible = mid; }
        p.scene.children.forEach((c, i) => { c.visible = c.isLight ? keepS[i] : keepS[i] && pick(c); });
        p.render(); out[name] = cv.toDataURL('image/png');
      };
      go('world', true, false, () => false);
      for (const [k, col] of [['W', 0xffffff], ['B', 0x000000]]) {
        go('truck' + k, false, true, (c) => truckSet.has(c), col);
        go('bugs' + k, false, false, (c) => !dadSet.has(c) && !truckSet.has(c) && !never.has(c), col);
        go('dad' + k, false, false, (c) => dadSet.has(c), col);
      }
      p.bg.children.forEach((c, i) => { c.visible = keepB[i]; }); p.bg.background = bgWas; if (p.soft) { p.soft.on = softWas; p.soft.mid.visible = midWas; }
      p.scene.children.forEach((c, i) => { c.visible = keepS[i]; }); p.render();
      cv.style.visibility = 'hidden'; document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';
      return out;
    }, process.env.ZOOM ? process.env.ZOOM.split(',').map(Number) : null);
    for (const k in shots) save(`lv${lv}-${k}`, shots[k]);
    await page.screenshot({ path: `${OUT}/lv${lv}-ui.png`, omitBackground: true });
    await P(() => { window.__phone.p.host.renderer.domElement.style.visibility = ''; document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }); });
    console.log('lv', lv, 'done');
  }
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
