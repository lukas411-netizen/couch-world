// round 20: hold Dad in one pose of the couch entry (entry.ts POSES) and photograph it: the game's own camera, and close
// cameras from the front, the side and above. env POSES="kneel,reach", OUT, W, H, EDIT='{"reach":{"p":[..],"b":{"Hips":[..]}}}'
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const { outDir, montage, frames } = require('./util.cjs');
const D = outDir('pose');
fs.mkdirSync(D, { recursive: true });
(async () => {
  const W = +(process.env.W || 390), H = +(process.env.H || 844);
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, init, clock: true, dpr: 1 });
  const fast = async (ms) => { await page.evaluate(() => { const r = window.__game.renderer; if (!r.__real) { r.__real = r.render; } r.render = () => {}; }); await page.clock.runFor(ms); await page.evaluate(() => { const r = window.__game.renderer; r.render = r.__real; }); await page.clock.runFor(34); };
  await page.addStyleTag({ content: '#toast{display:none!important}' }); await fast(3000);
  await page.evaluate(() => window.__game.play(4));
  await fast(100);
  const edit = process.env.EDIT ? JSON.parse(process.env.EDIT) : {};
  await page.evaluate((ed) => { const P = window.__e20.E.POSES; for (const id in ed) { const e = ed[id]; if (!P[id]) P[id] = JSON.parse(JSON.stringify(P[e.like || 'kneel'])); if (e.p) P[id].p = e.p; if (e.yaw !== undefined) P[id].yaw = e.yaw; for (const k in (e.b || {})) P[id].b[k] = e.b[k]; for (const k of ['grope', 'kick', 'clip', 'bum', 'gap', 'eye']) if (e[k] !== undefined) P[id][k] = e[k]; } }, edit);
  if (process.env.TINT) console.log(await page.evaluate((t) => { const names = []; window.__e20.kids[4].root.traverse((o) => { if (o.isMesh) { names.push(o.name); if (o.name === t) { o.material = o.material.clone(); o.material.color.set(0xff00ff); if (o.material.map) o.material.map = null; o.material.needsUpdate = true; } } }); return names.join(' '); }, process.env.TINT));
  if (process.env.BUM) await page.evaluate((v) => { const e = window.__e20; for (let i = 0; i < 3; i++) { e.BUM_AT[i] = v[i]; e.BUM_R[i] = v[i + 3]; } }, process.env.BUM.split(',').map(Number));
  if (process.env.POCKET) await page.evaluate((v) => { const e = window.__e20; for (let i = 0; i < v.length; i++) e.BUM_POCKET[i] = v[i]; }, process.env.POCKET.split(',').map(Number));
  if (process.env.CAM) await page.evaluate(() => { const c = window.__r17.R17.can; if (c) c.visible = false; });   // the pop stands wherever his hand was when the pose was forced: out of the close-up
  const cams = process.env.CAM ? { close: process.env.CAM.split(',').map(Number) } : { front: [-0.6, 1.5, 3.0, -0.6, 0.95, 0, 34], side: [-3.6, 1.5, 0.5, -0.6, 0.85, 0.05, 30], top: [-0.6, 3.6, 1.2, -0.6, 0.6, 0.0, 30] };
  const info = [];
  for (const id of (process.env.POSES || 'kneel,reach,headin,legs').split(',')) {
    await page.evaluate((id) => window.__e20.hold(id), id);
    await fast(1600);
    await page.screenshot({ path: `${D}/${id}-game.png` });
    for (const [n, c] of Object.entries(cams)) {
      if (process.env.CAMS && !process.env.CAMS.split(',').includes(n)) continue;
      await page.evaluate((c) => { const g = window.__game, Y = window.__e20.ROOM_Y; g.camera.position.set(c[0], Y + c[1], c[2]); g.camera.fov = c[6]; g.camera.updateProjectionMatrix(); g.camera.lookAt(c[3], Y + c[4], c[5]); g.renderer.render(g.scene, g.camera); }, c);
      await page.screenshot({ path: `${D}/${id}-${n}.png` });
    }
    info.push(await page.evaluate((id) => { const h = window.__e20.kids[4], Y = window.__e20.ROOM_Y, o = { id }; const v = h.root.position.clone(); for (const b of ['Hips', 'Head', 'LowerLeg_L', 'Foot_L', 'Hand_L', 'Hand_R', 'UpperArm_L']) { h.nodes[b].getWorldPosition(v); o[b] = [v.x, v.y - Y, v.z].map((n) => +n.toFixed(2)); } return o; }, id));
  }
  console.log(info.map((o) => JSON.stringify(o)).join('\n'));
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  for (const id of (process.env.POSES || 'kneel,reach,headin,legs').split(',')) await montage(['game', 'front', 'side', 'top', 'close'].map((n) => `${D}/${id}-${n}.png`).filter((f) => fs.existsSync(f)), `${D}/${id}.png`, 4, 390, 844);
})();
