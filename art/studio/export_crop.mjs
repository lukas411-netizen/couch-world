// Exports the short haircut alone, in the space of the Head bone, for each of the two kid bodies (ship round 6b).
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs'; import path from 'path';
const root = path.resolve('.');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 600, height: 600 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.route('https://cdn.jsdelivr.net/npm/**', (r) => { const u = new URL(r.request().url()); const m = u.pathname.match(/^\/npm\/([^@]+)@[^/]+\/(.*)$/); r.fulfill({ path: path.join(root, 'node_modules', m[1], m[2]), contentType: 'text/javascript' }); });
await p.route('https://fonts.**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
await p.route('http://local/**', (r) => { const u = new URL(r.request().url()); const f = path.join(root, 'studio', u.pathname.replace(/^\//, '') || 'index.html'); r.fulfill({ path: f, contentType: f.endsWith('.html') ? 'text/html' : 'text/javascript' }); });
await p.goto('http://local/index.html'); await p.waitForFunction(() => window.studioReady, null, { timeout: 180000 });
for (const [who, out] of [['keira', 'crop-keira.glb'], ['mila', 'crop-mila.glb']]) {
  const r = await p.evaluate(async (who) => {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const S = window.studio, THREE = S.THREE; const c = S.build(who, { hairStyle: 'crop' }, { budget: 30000, simplify: S.simplify() });
    c.root.updateMatrixWorld(true);
    let hair = null; c.root.traverse((o) => { if (o.isSkinnedMesh && /_hair$/.test(o.name)) hair = o; });
    const head = c.bones.Head || c.skeleton.bones.find((x) => x.name === 'Head');
    const g = new THREE.BufferGeometry(); g.setAttribute('position', hair.geometry.attributes.position.clone()); g.setAttribute('normal', hair.geometry.attributes.normal.clone()); g.setAttribute('color', hair.geometry.attributes.color.clone()); g.setIndex(hair.geometry.index.clone());
    g.applyMatrix4(new THREE.Matrix4().copy(head.matrixWorld).invert());
    const m = new THREE.Mesh(g, hair.material); m.name = 'crop';
    const sc = new THREE.Scene(); sc.add(m);
    const ab = await new GLTFExporter().parseAsync(sc, { binary: true });
    let s = ''; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return { b64: btoa(s), tris: g.index.count / 3, verts: g.attributes.position.count, head: head.matrixWorld.elements.slice(12, 15) };
  }, who);
  fs.writeFileSync('out/' + out, Buffer.from(r.b64, 'base64')); console.log(out, r.tris, r.verts, r.head, fs.statSync('out/' + out).size);
}
await b.close();
