const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2];
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 600, height: 700 }, deviceScaleFactor: 1 });
  await page.goto(`http://localhost:5183/story.html?manual&f=intro&x=-1&z=1.5${process.env.QX || ""}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  await page.evaluate(() => { __story.step(0.05, 10); document.querySelector('#ui').style.display = 'none'; });
  for (const [n, yaw] of [['front', 0], ['back', Math.PI], ['left', Math.PI / 2], ['right', -Math.PI / 2]]) {
    await page.evaluate((yaw) => { const E = __story.E, c = E.cam; E.dad.root.rotation.y = yaw; c.aspect = 600 / 700; c.fov = 30; c.updateProjectionMatrix(); E.renderer.setSize(600, 700, false);
      c.position.set(-1, 1.3, 5.2); c.lookAt(-1, 0.85, 1.5); E.renderer.render(E.scene, c); }, yaw);
    await page.screenshot({ path: `${out}-${n}.jpg`, type: 'jpeg', quality: 88 });
  }
  await browser.close();
})();
