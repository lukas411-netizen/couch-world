const { chromium } = require('playwright');
// env GPU=1: the real graphics card (new headless, ANGLE on D3D11 on Windows) instead of software GL. env CHANNEL picks an
// installed browser (on Windows it defaults to the installed Chrome, there is no downloaded Chromium there).
const GPU = process.env.GPU === '1', WIN = process.platform === 'win32';
exports.GPU = GPU;
exports.open = async (query = '', opts = {}) => {
  const channel = process.env.CHANNEL || (WIN ? 'chrome' : undefined);
  const args = GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(WIN ? ['--use-angle=d3d11'] : [])]
    : WIN ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
      : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ args, ...(channel ? { channel } : {}) });
  const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, deviceScaleFactor: opts.dpr || 1, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  if (opts.seed !== undefined) await page.addInitScript((seed) => { let s = seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, opts.seed);
  if (opts.init) await page.addInitScript(opts.init);
  if (opts.clock) await page.clock.install({ time: new Date('2026-11-28T10:00:00') });
  await page.goto('http://localhost:' + (process.env.PORT || 4173) + (opts.page || '/keira.html') + query);
  if (opts.clock) { await page.waitForFunction((n) => !!window[n], opts.ready || '__game', { timeout: 60000 }); await page.clock.pauseAt(new Date('2026-11-28T10:05:00')); await page.clock.runFor(200); }
  else await page.waitForFunction((n) => !!window[n], opts.ready || '__game', { timeout: 60000 });
  return { browser, page, errors };
};
