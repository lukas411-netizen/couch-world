// node tools/story/sound.cjs [gas] : opens the stop, taps once, and reports whether the tune and the recorded sounds are really running (vite dev on 5183)
const { chromium } = require('playwright');
(async () => { const at = process.argv[2] ? `&at=${process.argv[2]}` : '';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 664 } }); const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`http://localhost:5183/story.html?manual&f=intro${at}`); await page.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  await page.mouse.click(200, 400); await page.waitForTimeout(6000);
  const r = await page.evaluate(async () => { const E = __story.E, ctx = E.audio.ctx, an = ctx.createAnalyser(); E.audio.master.connect(an); await new Promise((r) => setTimeout(r, 1500)); const b = new Float32Array(an.fftSize); an.getFloatTimeDomainData(b); let pk = 0; for (const v of b) pk = Math.max(pk, Math.abs(v));
    return { ctx: ctx.state, tune: E.mu.cur && E.mu.cur.name, sfxLoaded: E.sx.takes.size, click: E.sx.play('click'), peak: +pk.toFixed(4), musBtn: document.querySelector('#mus').textContent }; });
  console.log(JSON.stringify(r), errs.slice(0, 5)); await page.screenshot({ path: '/tmp/snd.jpg', type: 'jpeg' }); await browser.close(); })();
