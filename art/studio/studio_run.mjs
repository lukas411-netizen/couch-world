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
