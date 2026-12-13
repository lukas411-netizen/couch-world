// node tools/levels/film.cjs <file.glb> <outdir> [frames] [w] [h] : frames of every clip side by side (needs vite on 5174)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [file, outdir, frames = 24, w = 1500, h = 1300] = process.argv.slice(2); fs.mkdirSync(outdir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5174/tools/levels/view.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  const r = await p.evaluate(([f, n]) => (window.FPS = 10, window.film(f, +n)), [file, frames]);
  r.out.forEach((d, i) => fs.writeFileSync(`${outdir}/f${String(i).padStart(3, '0')}.png`, Buffer.from(d.split(',')[1], 'base64')));
  fs.writeFileSync(`${outdir}/names.json`, JSON.stringify(r.names)); console.log(r.names.join(', ')); await b.close();
})();
