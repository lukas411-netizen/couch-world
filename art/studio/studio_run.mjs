// Drives the studio page headless: renders shots and exports GLBs.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs'; import path from 'path';
const root = path.resolve('.');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const vp = JSON.parse(process.env.VP || '{"width":1300,"height":820}');
const p = await b.newPage({ viewport: vp, deviceScaleFactor: +(process.env.DPR || 1) });
p.on('pageerror', (e) => console.log('ERR', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
await p.route('https://cdn.jsdelivr.net/npm/**', (r) => { const u = new URL(r.request().url()); const m = u.pathname.match(/^\/npm\/([^@]+)@[^/]+\/(.*)$/); r.fulfill({ path: path.join(root, 'node_modules', m[1], m[2]), contentType: 'text/javascript' }); });
await p.route('https://fonts.**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
await p.route('http://local/**', (r) => {
  const u = new URL(r.request().url()); const f = path.join(root, 'studio', u.pathname.replace(/^\//, '') || 'index.html');
  if (f.endsWith('index.html')) return r.fulfill({ body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}[hidden]{display:none!important}</style></head><body>' + fs.readFileSync(f, 'utf8') + '</body></html>', contentType: 'text/html' });
  r.fulfill({ path: f, contentType: 'text/javascript' });
});
await p.goto('http://local/index.html'); await p.waitForFunction(() => window.studioReady, null, { timeout: 120000 });
const jobs = JSON.parse(process.argv[2]);
for (const j of jobs) {
  if (j.proj) {   // 2026-12-06: a front picture to paint onto Dad's clothes (look.proj), loaded once into window.PROJ
    const url = 'data:image/png;base64,' + fs.readFileSync(j.proj).toString('base64');
    await p.evaluate(async (url) => { const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      window.PROJ = { w: c.width, h: c.height, d, x0, x1, y0, y1 }; }, url);
  }
  if (j.export) {
    const b64 = await p.evaluate(async (j) => {
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
      const S = window.studio; const c = S.build(j.export, j.look || {}, { budget: j.budget || 30000, simplify: S.simplify() });
      const ab = await new GLTFExporter().parseAsync(c.root, { binary: true, animations: c.clips });
      let s = ''; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      return { b64: btoa(s), tris: c.tris, h: c.height_m };
    }, j);
    fs.writeFileSync(j.out, Buffer.from(b64.b64, 'base64')); console.log(j.out, Math.round(b64.tris), b64.h.toFixed(3), fs.statSync(j.out).size); continue;
  }
  await p.evaluate(async (j) => {
    const S = window.studio; await S.set({ overrides: j.overrides, who: j.who, backdrop: j.backdrop || 'dusk', spin: false, flames: !!j.flames, detail: j.detail || 'game' });
    if (j.cam) { S.controls.enableDamping = false; S.camera.position.set(...j.cam); S.controls.target.set(...j.look); S.controls.update(); }
    if (j.clip) { S.play(j.clip); }
    if (j.ui) { for (const id of j.ui) document.getElementById(id)?.click(); }
    await new Promise((r) => setTimeout(r, j.wait || 400));
  }, j);
  if (j.stageOnly) { await p.evaluate(() => { document.getElementById('panel').style.display = 'none'; document.querySelector('.hud').style.display='none'; document.querySelector('.hint').style.display='none'; window.dispatchEvent(new Event('resize')); }); await new Promise((r) => setTimeout(r, 500)); }
  await p.screenshot({ path: j.out });
  if (j.stageOnly) await p.evaluate(() => { document.getElementById('panel').style.display = ''; document.querySelector('.hud').style.display=''; document.querySelector('.hint').style.display=''; });
  console.log('shot', j.out);
}
await b.close();
