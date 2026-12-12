// node tools/dadrig/reel.cjs <outdir> <glb url> <secs> <fps> <script file> : frames of window.reel (needs vite on 5174)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [dir, file, secs, fps, sf] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text()); });
  await p.goto('http://localhost:5174/tools/dadrig/index.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  const fr = await p.evaluate(([f, a, c, s]) => window.reel(f, +a, +c, s), [file, secs, fps, fs.readFileSync(sf, 'utf8')]);
  fr.forEach((u, i) => fs.writeFileSync(`${dir}/${String(i).padStart(3, '0')}.png`, Buffer.from(u.split(',')[1], 'base64'))); console.log('frames', fr.length); await b.close();
})();
