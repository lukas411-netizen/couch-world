const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro', { init: `localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 }));` });
  await page.waitForTimeout(5000);
  console.log(await page.evaluate(() => { const G = window.__game; return G.kids.map((k) => { const s = {}; k.root.traverse((o) => { if (o.isMesh) { const m = o.material; s[o.name + ':' + (m.name||'') ] = (m.map ? 'map ' : '') + (m.color ? m.color.getHexString() : ''); } }); return k.name + ' ' + JSON.stringify(s); }).join('\n'); }));
  console.log(errors.join('\n'));
  await browser.close();
})();
