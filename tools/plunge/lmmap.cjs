// carry face landmarks from a bug's old sculpt to its remake: project old FACE points to the front-view picture, pick the same pixels on the new one
// node lmmap.cjs key [faces.json = {key: old FACE}] -> FACE json for public/plunge/bob/<key>.glb
const { chromium } = require('playwright');
(async () => {
  const key = process.argv[2], nf = 'bob/' + key, lm = JSON.parse(require('fs').readFileSync(process.argv[3] || '/tmp/oldface.json', 'utf8'))[key];
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const load = async (n) => { const p = await b.newPage({ viewport: { width: 600, height: 600 } }); await p.goto('http://localhost:4173/tools/plunge/lm10.html?b=' + n); await p.waitForFunction(() => window.done, null, { timeout: 120000 }); return p; };
  const po = await load(key), pn = await load(nf);
  const pts = [...lm.eyes.map((e) => e.slice(0, 3)), lm.mouth.slice(0, 3)];
  const px = await po.evaluate((q) => window.proj(q), pts); const uo = await po.evaluate(() => window.unit()), un = await pn.evaluate(() => window.unit());
  const hit = await pn.evaluate((q) => window.pick(q), px); const k = un / uo;   // sizes: same pixels on screen
  const fb = (i, o) => hit[i] ?? (o ? hit[o] : null);
  const eyes = lm.eyes.map((e, i) => { const h = hit[i] ?? [0, 0, 0]; return [h[0], h[1], h[2], +(e[3] * k).toFixed(3)]; }).filter((e, i) => hit[i]);
  const m = hit[pts.length - 1] ?? [0, 0, -99]; const mo = [m[0], m[1], m[2], +(lm.mouth[3] * k).toFixed(3), +(lm.mouth[4] * k).toFixed(3)];
  console.log(JSON.stringify({ key, eyes, mouth: mo, miss: hit.map((h) => !h) })); await b.close();
})();
