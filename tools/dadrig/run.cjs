// node tools/dadrig/run.cjs <out.glb> : builds the game Dad from the Meshy files (needs vite on 5174)
const { chromium } = require('playwright'); const fs = require('fs');
const M = '/art/pipeline/minis/meshy/';
const WANT = { Idle: 'idle', Regular_Jump: 'jump', Jump_with_Arms_Open: 'jumpopen', Fall1: 'fall', Simple_Kick: 'kick', Angry_Stomp: 'stomp', Hit_Reaction: 'hit',
  Chair_Sit_Idle_M: 'sit', Sit_and_Drink: 'sitdrink', Stand_and_Drink: 'drink', Sit_and_Doze_Off: 'doze', Kneel_on_One_Knee_and_Stand: 'kneel', Look_Around_Dumbfounded: 'lost',
  Heavy_Hammer_Swing: 'swing', Stand_Dodge: 'dodge', Male_Bend_Over_Pick_Up: 'pickup', Shrug: 'shrug' };
(async () => {
  const [out, opt = '{}'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => console.log('CON', m.text()));
  await p.goto('http://localhost:5174/tools/dadrig/index.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  const r = await p.evaluate(([m, w, o, mesh]) => window.build(m + mesh, [m + 'dadF-mA.glb', m + 'dadF-mB.glb', m + 'dadF-mC.glb'], w, JSON.parse(o)), [M, WANT, opt, process.env.MESH || 'dadG-30k.glb']);
  console.log(r.log.join('\n')); fs.writeFileSync(out, Buffer.from(r.b64, 'base64')); console.log('WROTE', out, fs.statSync(out).size); await b.close();
})();
