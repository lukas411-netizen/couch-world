// Before/after of the hassles with the red button's shine (life.ts shine). view.html?ids=sock,trex,...
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LIFE, shine, shineStep } from '../../src/life';
const ids = (new URLSearchParams(location.search).get('ids') ?? 'phone,garbage,vacuum,alarm,dishes').split(',');
const W = 300 * ids.length, H = 760;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(W, H); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x4a3426);
const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
sc.add(new THREE.HemisphereLight(0xe4f0ff, 0xf2e6e0, 1.3)); const sun = new THREE.DirectionalLight(0xfff1d6, 2.6); sun.position.set(4, 8, 9); sc.add(sun);
const rim = new THREE.DirectionalLight(0xdbeeff, 1.1); rim.position.set(-6, 3, -6); sc.add(rim);
const cam = new THREE.OrthographicCamera(-ids.length * 0.8, ids.length * 0.8, 1.7, -1.7, 0.1, 50); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
const after: THREE.Object3D[] = [];
ids.forEach((id, i) => {
  const d = LIFE.find((x) => x.id === id)!; const x = (i - (ids.length - 1) / 2) * 1.6;
  for (const row of [0, 1]) { const t = d.make(); t.g.rotation.y = 0.25; t.g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(t.g), sz = b.getSize(new THREE.Vector3()), k = Math.min(1.35 / sz.y, 1.35 / sz.x), cy = (b.min.y + b.max.y) / 2, cx = (b.min.x + b.max.x) / 2;
    if (row) { shine(t.g); after.push(t.g); }
    const hold = new THREE.Group(); hold.add(t.g); t.g.position.set(-cx, -cy, 0); hold.scale.setScalar(k); hold.position.set(x, row ? -1.0 : 1.0, 0); sc.add(hold); }
});
(window as any).glint = () => { for (const g of after) { const st = g.getObjectByName('star'); if (st) st.userData.t = 2.3 * 7 - 0.0001; } (window as any).go(0.22); };
(window as any).go = (dt: number) => { for (const g of after) shineStep(g, dt); r.render(sc, cam); };
(window as any).go(0.2);
(window as any).ready = true;
