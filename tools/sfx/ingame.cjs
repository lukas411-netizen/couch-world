// In-game sound check: plays a stop with the auto bot in real time, logs every sound the game asks for (and whether the
// foley file played), and records what came out of the speakers to OUT/run.webm.  PORT= (vite dev) LV= SECS= OUT=
const { chromium } = require('playwright');
const fs = require('fs');
const PORT = process.env.PORT || 5311, LV = +(process.env.LV || 0), SECS = +(process.env.SECS || 25), OUT = process.env.OUT || '/tmp/sfxtest';
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${PORT}/plunger.html`);
  await page.waitForFunction(() => window.__phone && window.__phone.p, null, { timeout: 120000 });
  await page.mouse.click(195, 500);
  await page.waitForTimeout(1500);
  const st = await page.evaluate(async ({ LV, SECS, FORCE }) => {
    const p = window.__phone.p, a = p.host.audio; a.unlock(); p.sx.init();
    for (let i = 0; i < 80 && !p.sx.ready; i++) await new Promise((r) => setTimeout(r, 100));
    const log = []; const t0 = performance.now();
    const orig = p.sx.play.bind(p.sx); p.sx.play = (n, o) => { const r = orig(n, o); log.push([Math.round(performance.now() - t0), n, r]); return r; };
    const dest = a.ctx.createMediaStreamDestination(); a.master.connect(dest);
    const rec = new MediaRecorder(dest.stream, { mimeType: 'audio/webm' }); const parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start();
    p.save.plays = 9; p.save.beaten = [0, 1, 2, 3]; p.save.taught = new Proxy({}, { get: () => 9 }); p.auto = true;
    p.startLevel(LV); await new Promise((r) => setTimeout(r, 300));
    const r0 = p.el.getBoundingClientRect(); p.tapAt(r0.left + r0.width / 2, r0.top + r0.height * 0.4);
    const W = (ms) => new Promise((r) => setTimeout(r, ms));
    if (FORCE) {   // every big moment once: wiper, curve, power, colour blast, fever, hail, then win
      await W(3000); p.wp.next = p.time; await W(5000);
      p.sw.next = p.time; await W(5000);
      p.pw = 99; p.power(); await W(3000);
      p.feverOn(); await W(2500);
      p.chain = 2; p.tierUp(2); await W(800); p.tierUp(3); await W(800); p.tierUp(4); await W(1000);
      p.sy.best = 12; p.pts = 99999; p.got = 999; p.win(); await W(5000);
    } else await W(SECS * 1000);
    rec.stop(); await new Promise((r) => setTimeout(r, 300));
    const blob = new Blob(parts); const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
    return { dropped: p.sx.dropped, ready: p.sx.ready, loaded: [...p.sx.takes.keys()].length, log, webm: btoa(s), phase: p.phase, result: p.result, got: p.got };
  }, { LV, SECS, FORCE: !!process.env.FORCE });
  fs.writeFileSync(`${OUT}/run.webm`, Buffer.from(st.webm, 'base64'));
  console.log('dropped', st.dropped, 'ready', st.ready, 'loaded', st.loaded, 'phase', st.phase, st.result, 'got', st.got);
  const c = {}; for (const [, n, r] of st.log) c[n + (r ? '' : '(FALLBACK)')] = (c[n + (r ? '' : '(FALLBACK)')] || 0) + 1; console.log(JSON.stringify(c));
  console.log(errors.slice(0, 6).join('\n') || 'no errors');
  await browser.close();
})();
