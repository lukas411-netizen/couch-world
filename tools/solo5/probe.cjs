const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs');
(async () => {
  const init = `localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 }));` + fs.readFileSync('/home/user/cs/tools/solo5/full.js', 'utf8');
  const { browser, page, errors } = await open('?nohint&nointro', { init });
  await page.waitForTimeout(5000);
  console.log(await page.evaluate(() => { const G = window.__game, V = (o) => { const v = o.getWorldPosition(new o.position.constructor()); return v.toArray().map((x) => x.toFixed(3)).join(','); };
    return G.kids.map((k) => { const h = k.nodes.Head; const out = [k.name, 'head ' + V(h)]; for (const e of k.eyes) { out.push(e.name + ' ' + V(e) + ' local ' + h.worldToLocal(e.getWorldPosition(e.position.clone())).toArray().map((x) => x.toFixed(3)).join(',')); }
      for (const c of h.children) if (['readers','pony','bun','pearls'].includes(c.name)) out.push(c.name + ' ' + V(c.children[0]));
      const s = new h.position.constructor(); h.getWorldScale(s); out.push('headscale ' + s.toArray().map((x) => x.toFixed(3)));
      return out.join(' | '); }).join('\n'); }));
  console.log(errors.join('\n'));
  await browser.close();
})();
