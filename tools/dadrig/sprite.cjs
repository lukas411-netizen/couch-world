// node tools/dadrig/sprite.cjs out.png /path/dad.glb "setup js" [px] [ry] : one posed Dad on a see-through background (needs vite on 5174)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [out, file, setup, px = 900, ry = 0.25] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5174/tools/dadrig/index.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  const d = await p.evaluate(([f, s, x, r]) => window.sprite(f, s, +x, +r), [file, setup, px, ry]);
  fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); console.log('WROTE', out); await b.close();
})();
