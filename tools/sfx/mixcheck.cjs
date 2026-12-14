// Road Trip mix pass check (2026-12-14): renders every take of every sound through the game's real engine (src/roadsfx.ts)
// offline in Chromium, three ways: the old mix, the new mix on a laptop, the new mix on a phone (virtual bass on).
// Writes /tmp/mixcheck/<mode>.f32 + list.json; tools/sfx/mixcheck.py measures them.
// Needs vite dev on PORT (default 5312): npx vite --port 5312
const { chromium } = require('playwright');
const fs = require('fs');
const PORT = process.env.PORT || 5312, OUT = '/tmp/mixcheck';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const man = JSON.parse(fs.readFileSync(__dirname + '/../../public/sfx/road/manifest.json'));
  const list = Object.entries(man).flatMap(([n, k]) => Array.from({ length: k }, (_, i) => `${n}:${i}`));
  fs.writeFileSync(OUT + '/list.json', JSON.stringify(list));
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); p.on('console', (m) => m.type() === 'error' && console.log('page:', m.text()));
  await p.goto(`http://localhost:${PORT}/mix.html`); await p.waitForFunction(() => window.mixRender, null, { timeout: 60000 });
  for (const [mode, old, ph] of [['old', true, false], ['new', false, false], ['phone', false, true]]) {
    const t = Date.now();
    const b64 = await p.evaluate(([l, o, h]) => window.mixRender(l, o, h), [list, old, ph]);
    fs.writeFileSync(`${OUT}/${mode}.f32`, Buffer.from(b64, 'base64'));
    console.log(mode, ((Date.now() - t) / 1000).toFixed(1) + ' s');
  }
  await b.close();
})();
