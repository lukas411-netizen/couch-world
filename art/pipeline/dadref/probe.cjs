const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  await p.goto('http://localhost:5174/tools/levels/view.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  const r = await p.evaluate(async (f) => {
    const THREE = await import('/node_modules/.vite/deps/three.js'); const { GLTFLoader } = await import('/node_modules/.vite/deps/three_examples_jsm_loaders_GLTFLoader__js.js');
    const gl = await new GLTFLoader().loadAsync('/art/pipeline/minis/meshy/' + f); const g = gl.scene; const clip = gl.animations.find((a) => a.name === 'cheer');
    const mx = new THREE.AnimationMixer(g); mx.clipAction(clip).play(); mx.setTime(clip.duration * 0.5); g.updateMatrixWorld(true);
    let m; g.traverse((o) => { if (o.isSkinnedMesh) m = o; });
    const pa = m.geometry.attributes.position, sk = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, v = new THREE.Vector3(), out = [];
    const names = m.skeleton.bones.map((b) => b.name);
    // the hands are up: shards = vertices that stay low and out at the side (posed x beyond the body, posed height 1.1-1.45)
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); const rest = v.clone(); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld);
      if (Math.abs(v.x) > 0.25 && v.y > 0.9 && v.y < 1.4) out.push({ rest: rest.toArray().map((x) => +x.toFixed(3)), pose: v.toArray().map((x) => +x.toFixed(3)), w: [0,1,2,3].map((k) => names[sk.getComponent(i, k)] + ':' + sw.getComponent(i, k).toFixed(2)).filter((s) => !s.endsWith(':0.00')) }); }
    return out;
  }, process.argv[2]);
  console.log(r.length); for (const x of r.slice(0, 40)) console.log(JSON.stringify(x));
  await b.close();
})();
