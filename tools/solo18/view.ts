// Round 18 close-up viewer (vite dev): Dad mid-move, and the cheese ball. window.dad(move, dir, ms[]) draws him at each
// time in a row; window.ball() draws the pickup; window.air(vy[]) draws his plain jump at each vertical speed.
import * as THREE from 'three';
import { CastHero } from '../../src/cast';
import { DAD_GLB, MILA_GLB } from '../../src/cast_glb';
import { makePower } from '../../src/world';
const W = 1200, H = 520;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x4a3350);
sc.add(new THREE.HemisphereLight(0xfff4e0, 0x403050, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 5); sc.add(d);
const cam = new THREE.OrthographicCamera(-6, 6, 2.6, -2.6, 0.1, 100); cam.position.set(0, 1, 10); cam.lookAt(0, 1, 0);
const mk = async (glb: string, x: number) => { const h = await CastHero.load(glb); h.showRockets = false; for (const [n, o] of Object.entries(h.nodes)) if (/_(shades|lenses|nozzles|jets|flame_[LR])$/.test(n)) o.visible = false; h.root.position.set(x, 0, 0); sc.add(h.root); return h; };
(window as any).dad = async (move: string, dir: number, ms: number[]) => {
  for (const [i, t] of ms.entries()) {
    const h = await mk(DAD_GLB, (i - (ms.length - 1) / 2) * (12 / ms.length));
    h.steady = 1; h.play('jump', 0); h.airVy = 6; for (let k = 0; k < 30; k++) h.update(1 / 60);
    (h as any).move(move, 0.5, dir); for (let k = 0; k < Math.round(t / 1000 * 120); k++) h.update(1 / 120);
  }
  r.render(sc, cam);
};
(window as any).air = async (vys: number[], who = 'dad') => {
  for (const [i, vy] of vys.entries()) {
    const h = await mk(who === 'dad' ? DAD_GLB : MILA_GLB, (i - (vys.length - 1) / 2) * (12 / vys.length));
    h.play(vy > 0 ? 'jump' : 'fall', 0); h.airVy = vy; for (let k = 0; k < 60; k++) h.update(1 / 60);
  }
  r.render(sc, cam);
};
(window as any).ball = () => {
  for (let i = 0; i < 2; i++) { const pw = makePower('puff', i ? 1.2 : -1.2, 1); pw.m.scale.setScalar(3); pw.m.getObjectByName('wob')!.rotation.y = i ? 0.9 : -0.3; sc.add(pw.m); }
  r.render(sc, cam);
};
(window as any).ready = true;
// ---- close-ups for Luke's second note: armpits with the arms up, the can, the swig
import { makeCan } from '../../src/family';
(window as any).zoom = (cx: number, cy: number, half: number, ry = 0) => { cam.left = -half * W / H; cam.right = half * W / H; cam.top = half; cam.bottom = -half; cam.updateProjectionMatrix(); cam.position.set(cx + Math.sin(ry) * 10, cy, Math.cos(ry) * 10); cam.lookAt(cx, cy, 0); r.render(sc, cam); };
const withCan = (h: CastHero) => { const can = makeCan(); can.scale.setScalar(1.45); can.position.set(0.012, -0.095, 0.055); can.rotation.set(1.35, 0, 0.1); h.nodes.Hand_R?.add(can); h.can = can; return h; };
/** Dad in a row: each entry is [what, value, turn]. what: 'air' (value = vy), 'sit' (value = sip 0..1) */
(window as any).row = async (items: [string, number, number, number[]?][], gap = 1.6) => {
  const S0 = (window as any).__sip;
  for (const [i, [what, v, ry, S]] of items.entries()) {
    (window as any).__sip = S ?? S0;
    const h = withCan(await mk(DAD_GLB, (i - (items.length - 1) / 2) * gap));
    if (what === 'air') { h.play(v > 0 ? 'jump' : 'fall', 0); h.airVy = v; }
    else if (what.startsWith('clip:')) { h.play(what.slice(5), 0); h.twirl = ry; for (let k = 0; k < Math.round(v * 60); k++) h.update(1 / 60); h.root.position.x = (i - (items.length - 1) / 2) * gap; continue; }
    else { h.seat = 'dad'; h.sip = v; }
    h.twirl = ry; for (let k = 0; k < 60; k++) h.update(1 / 60);
  }
  r.render(sc, cam);
};
(window as any).meshes = async () => { const h = await mk(DAD_GLB, 0); const out: string[] = []; h.root.traverse((o: any) => { if (o.isMesh) out.push([o.name, o.isSkinnedMesh ? 'skinned' : 'rigid', o.parent?.name, o.geometry.attributes.position.count, o.material?.name, '#' + o.material?.color?.getHexString(), o.material?.map ? 'map' : '', o.material?.side, o.visible].join(' | ')); }); return out.join('\n'); };
(window as any).hide = (names: string[]) => sc.traverse((o: any) => { if (names.includes(o.name)) o.visible = false; });

/** where his mouth is (a green dot) and where the can is (a white one): for fitting the swig. Returns the gap. */
const MOUTH = new THREE.Vector3(0, -0.008, 0.105);
(window as any).MOUTH = MOUTH;
(window as any).fit = async (iters = 400) => {
  const h = withCan(await mk(DAD_GLB, 0)); h.seat = 'dad'; h.sip = 1;
  const S = [-1.35, 0.9, 0.1, -1.85, 0, 0.5, 0, 0, 0]; (window as any).__sip = S;
  const tgt = new THREE.Vector3(), cp = new THREE.Vector3(), el = new THREE.Vector3(), ch = new THREE.Vector3();
  const err = () => {
    h.update(0); h.update(0); h.root.updateWorldMatrix(true, true);
    const head = h.nodes.Head; tgt.copy(MOUTH).set(MOUTH.x, MOUTH.y, MOUTH.z); head.localToWorld(tgt);
    // the can's middle belongs in front of and a little under his lips (it is tipped back toward them)
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(h.root.getWorldQuaternion(new THREE.Quaternion()));
    tgt.addScaledVector(fwd, 0.085 * 1.7).y -= 0.04 * 1.7;
    h.can!.getWorldPosition(cp); h.nodes.LowerArm_R.getWorldPosition(el); h.nodes.Chest.getWorldPosition(ch);
    // keep the elbow out to his side and no higher than his shoulder, so the arm does not go through his chest
    const elbowIn = Math.max(0, 0.42 - Math.abs(el.x - ch.x)), elbowUp = Math.max(0, el.y - ch.y - 0.05);
    return cp.distanceTo(tgt) + elbowIn * 0.6 + elbowUp * 0.6;
  };
  let best = err(), step = 0.3;
  for (let it = 0; it < iters; it++) { let moved = false; for (let k = 0; k < 6; k++) for (const sg of [1, -1]) { S[k] += sg * step; const e2 = err(); if (e2 < best - 1e-5) { best = e2; moved = true; } else S[k] -= sg * step; } if (!moved) step *= 0.6; if (step < 0.002) break; }
  err(); const dot = (p: THREE.Vector3, col: number) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.02), new THREE.MeshBasicMaterial({ color: col, depthTest: false })); s.position.copy(p); s.renderOrder = 9; sc.add(s); };
  if ((window as any).dots) { const mw = MOUTH.clone(); h.nodes.Head.localToWorld(mw); dot(mw, 0x00ff00); }
  r.render(sc, cam);
  return JSON.stringify({ S: S.map((x) => +x.toFixed(3)), best });
};
// ---- the couch on its own
import { COUCH_GLB } from '../../src/cast_glb';
import { loadCouch } from '../../src/family';
(window as any).couch = async (ry = 0.35, hide: string[] = []) => {
  const g = await loadCouch(COUCH_GLB); (window as any).__couch = g; sc.add(g); g.rotation.y = ry;
  const out: string[] = []; g.traverse((o: any) => { if (hide.includes(o.name)) o.visible = false; const b = new THREE.Box3().setFromObject(o); out.push(`${'  '.repeat((() => { let d = 0, p = o; while (p.parent && p !== g) { d++; p = p.parent; } return d; })())}${o.name || '(none)'} ${o.isMesh ? 'mesh ' + o.material.name + ' v' + o.geometry.attributes.position.count : ''} y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)} x ${b.min.x.toFixed(2)}..${b.max.x.toFixed(2)} z ${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)}`); });
  cam.left = -2.6 * W / H * 0.5; cam.right = 2.6 * W / H * 0.5; cam.top = 1.9; cam.bottom = -0.7; cam.updateProjectionMatrix(); cam.position.set(0, 2.2, 10); cam.lookAt(0, 0.6, 0); r.render(sc, cam);
  return out.join('\n');
};
import { KEIRA_GLB } from '../../src/cast_glb';
(window as any).kidsit = async () => { let i = 0; for (const [glb, ry] of [[KEIRA_GLB, 0], [MILA_GLB, 0], [KEIRA_GLB, -1.3], [KEIRA_GLB, 1.3]] as const) { const h = await mk(glb, (i++ - 1.5) * 1.5); h.seat = 'kid'; h.twirl = ry; for (let k = 0; k < 60; k++) h.update(1 / 60); } r.render(sc, cam); };
/** 2026-12-06 refit for the picture Dad (Luke: hand over his face, elbow in front of his chest, can bottom showing).
 *  Fits the swig so the can's TOP rim meets his lips, the hand stays out beside and under his mouth, the elbow out to his
 *  side and below the shoulder. Starts from S0; returns the S to paste into SIP_PIC. */
(window as any).fit2 = async (S0: number[], iters = 300, W2 = { side: 0.09, under: 0.03, elbowOut: 0.2 }) => {
  const h = withCan(await mk(DAD_GLB, 0));
  // his lips, found on the standing model (Dad node units = the sculpt's), then carried in the Head bone's own frame
  h.update(0); h.root.updateWorldMatrix(true, true);
  const lipLocal = h.nodes.Head.worldToLocal(h.nodes.Dad.localToWorld(new THREE.Vector3(0, 1.640, 0.145)));
  h.seat = 'dad'; h.sip = 1;
  const S = S0.slice(); (window as any).__sip = S;
  const lip = new THREE.Vector3(), top = new THREE.Vector3(), hd = new THREE.Vector3(), el = new THREE.Vector3(), ch = new THREE.Vector3(), sh = new THREE.Vector3();
  const err = () => {
    h.update(0); h.update(0); h.root.updateWorldMatrix(true, true);
    lip.copy(lipLocal); h.nodes.Head.localToWorld(lip);
    top.set(0, 0.061, 0); h.can!.localToWorld(top);
    h.nodes.Hand_R.getWorldPosition(hd); h.nodes.LowerArm_R.getWorldPosition(el); h.nodes.Chest.getWorldPosition(ch); h.nodes.UpperArm_R.getWorldPosition(sh);
    const side = Math.sign(sh.x - ch.x);   // which way is his right, in the world
    const handIn = Math.max(0, W2.side - (hd.x - lip.x) * side), handUp = Math.max(0, hd.y - (lip.y - W2.under));
    const elbowIn = Math.max(0, W2.elbowOut - (el.x - ch.x) * side), elbowUp = Math.max(0, el.y - sh.y), elbowLow = Math.max(0, (sh.y - 0.45) - el.y);
    const tip = h.nodes.Hand_R.localToWorld(new THREE.Vector3(0, -0.16, 0.02));   // his fingertips stay off his face
    const tipUp = Math.max(0, tip.y - (lip.y + 0.02)), tipIn = Math.max(0, 0.06 - (tip.x - lip.x) * side) + Math.max(0, 0.1 - (tip.z - hd.z)) * 2;   // fingers point at the camera, wrapped round the can
    return top.distanceTo(lip) * 2 + handIn + handUp + elbowIn + elbowUp + elbowLow + tipUp + tipIn;
  };
  let best = err(), step = 0.25;
  for (let it = 0; it < iters; it++) { let moved = false; for (let k = 0; k < 9; k++) for (const sg of [1, -1]) { S[k] += sg * step; const e2 = err(); if (e2 < best - 1e-5) { best = e2; moved = true; } else S[k] -= sg * step; } if (!moved) step *= 0.6; if (step < 0.002) break; }
  err(); if ((window as any).dots) { const m2 = new THREE.Mesh(new THREE.SphereGeometry(0.012), new THREE.MeshBasicMaterial({ color: 0x00ff00, depthTest: false })); m2.position.copy(lip); m2.renderOrder = 9; sc.add(m2); for (const [v, c] of [[[0, -0.16, 0.02], 0xff0000], [[0, -0.08, 0], 0xffff00], [[0.08, 0, 0], 0x00ffff], [[0, 0, 0.08], 0xff00ff]] as const) { const d2 = new THREE.Mesh(new THREE.SphereGeometry(0.01), new THREE.MeshBasicMaterial({ color: c, depthTest: false })); d2.position.copy(h.nodes.Hand_R.localToWorld(new THREE.Vector3(...v))); d2.renderOrder = 9; sc.add(d2); } } r.render(sc, cam);
  return JSON.stringify({ S: S.map((x) => +x.toFixed(3)), best: +best.toFixed(4), hand: hd.toArray().map((x) => +x.toFixed(3)), lip: lip.toArray().map((x) => +x.toFixed(3)), top: top.toArray().map((x) => +x.toFixed(3)) });
};
/** the boss-win nap: Dad sat on the floor cushion, slumped, legs out. items: [ov pose, twirl, seat] */
(window as any).nap = async (items: [Record<string, [number, number, number]>, number, string][], gap = 1.6) => {
  for (const [i, [ov, ry, seat]] of items.entries()) {
    const h = await mk(DAD_GLB, (i - (items.length - 1) / 2) * gap);
    h.seat = seat; h.eyeShut = 0.1; h.ov = ov; h.ovW = 1; h.twirl = ry;
    for (let k = 0; k < 60; k++) h.update(1 / 60);
  }
  const fl = new THREE.Mesh(new THREE.BoxGeometry(12, 0.05, 2), new THREE.MeshStandardMaterial({ color: 0xc77a4a })); fl.position.y = -0.025; sc.add(fl);
  r.render(sc, cam);
};
// ---- Luke 2026-12-06 "dad's head looks so much bigger than mom's ... like a bobblehead": Dad (head scale per entry) beside Mom
// and the girls, all stood idle; returns each one's head share of their height (top of head to the neck joint / height)
import { MOM_GLB } from '../../src/cast_glb';
(window as any).lineup = async (scales: number[], gap = 1.25) => {
  const items: [string, number][] = [...scales.map((s) => [DAD_GLB, s] as [string, number]), [MOM_GLB, 1], [KEIRA_GLB, 1], [MILA_GLB, 1]];
  const out: string[] = [];
  for (const [i, [glb, s]] of items.entries()) {
    const h = await mk(glb, (i - (items.length - 1) / 2) * gap); h.play('idle', 0); (window as any).__headS = s;
    if (h.nodes.Head && glb === DAD_GLB) h.nodes.Head.scale.setScalar(s);
    for (let k = 0; k < 30; k++) { h.update(1 / 60); if (h.nodes.Head && glb === DAD_GLB) h.nodes.Head.scale.setScalar(s); }
    h.root.updateMatrixWorld(true);
    const box = new THREE.Box3(); h.root.traverse((o: any) => { if (o.isSkinnedMesh) { const g = o.geometry, v = new THREE.Vector3(); for (let j = 0; j < g.attributes.position.count; j += 7) { o.getVertexPosition(j, v); v.applyMatrix4(o.matrixWorld); box.expandByPoint(v); } } else if (o.isMesh && o.visible) box.expandByObject(o); });
    const n = h.nodes.Neck?.getWorldPosition(new THREE.Vector3()).y ?? NaN;
    out.push(`${glb === DAD_GLB ? 'dad' + s : glb === MOM_GLB ? 'mom' : glb === KEIRA_GLB ? 'keira' : 'mila'} h=${(box.max.y - box.min.y).toFixed(2)} head=${((box.max.y - n) / (box.max.y - box.min.y)).toFixed(3)}`);
  }
  r.render(sc, cam); return out.join(' | ');
};
// ---- Mom's sculpted hand (Luke 2026-12-06: "make it look like a real hand and feminine ... nail polish and a wedding ring")
import { MOMHAND_GLB } from '../../src/cast_glb';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
(window as any).momhand = async (rys: number[]) => {
  const out: string[] = [];
  for (const [i, ry] of rys.entries()) {
    const g = (await new GLTFLoader().loadAsync(MOMHAND_GLB)).scene; g.rotation.y = ry; g.position.x = (i - (rys.length - 1) / 2) * 1.4; sc.add(g);
    const b = new THREE.Box3().setFromObject(g); out.push(b.min.toArray().map((v) => v.toFixed(2)) + ' / ' + b.max.toArray().map((v) => v.toFixed(2)));
  }
  r.render(sc, cam); return out.join(' | ');
};
