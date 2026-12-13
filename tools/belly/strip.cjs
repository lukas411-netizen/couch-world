// the goo belly sprite strips the game plays: public/plunge/belly/<key>.webp, N frames of S px side by side (a gentle sway + slosh loop)
const { chromium } = require('playwright'); const fs = require('fs'); const { execFileSync } = require('child_process');
const N = +(process.env.N || 24), S = +(process.env.S || 256), TMP = '/tmp/bstrip'; fs.mkdirSync(TMP, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: S + 20, height: S + 20 } });
  await p.goto(`http://localhost:${process.env.PORT || 4173}/tools/belly/view.html?s=${S}`); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
  for (const k of (process.env.KEYS || 'gold,jack,porc,zap').split(',')) {
    for (let i = 0; i < N; i++) { const f = i / N, d = await p.evaluate(([k, t, ry]) => window.show(k, t, ry), [k, f * (2 * Math.PI / 2.6) * 2, 0.3 + 0.55 * Math.sin(f * 2 * Math.PI)]); fs.writeFileSync(`${TMP}/${k}-${String(i).padStart(2, '0')}.png`, Buffer.from(d.split(',')[1], 'base64')); }
    execFileSync('python3', ['-I', '-c', `import sys,glob\nfrom PIL import Image\nfs=sorted(glob.glob('${TMP}/${k}-*.png'));o=Image.new('RGBA',(${S}*len(fs),${S}))\nfor i,f in enumerate(fs): o.paste(Image.open(f),(i*${S},0))\no.save('public/plunge/belly/${k}.webp',quality=86,method=6)`]); console.log(k);
  }
  await b.close();
})();
