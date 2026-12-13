const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(1500);
  console.log(await page.evaluate(() => { const g = window.__game; const out = g.kids.map((k) => ({ name: k.name, meshy: k.meshy, pic: !!k.nodes.Dad_pic, seat: k.seat, pos: k.root.position.toArray().map((v) => +v.toFixed(2)), bones: Object.keys(k.nodes).filter((n) => /Hand|Arm|Head|Neck|Spine|Chest/.test(n)).join(',') }));
    const lights = []; g.scene.traverse((o) => { if (o.isLight) lights.push(o.type + ':' + o.intensity.toFixed(2) + ':' + o.color.getHexString() + ':' + o.visible + ':' + o.name); });
    const dom = [...document.body.children].map((e) => e.tagName + '#' + e.id + '.' + e.className).join(' ');
    return JSON.stringify({ out, lights, dom, cam: g.camera.position.toArray(), fov: g.camera.fov }, null, 1); }));
  console.log(errors.slice(0, 5).join('\n')); await browser.close();
})();
