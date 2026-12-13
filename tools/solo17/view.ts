// Close-up viewer for round 17 pieces: /tools/solo17/view.ts is imported by view.html?what=brick|puff
import * as THREE from 'three';
import { makeBrickMan, updateLost } from '../../src/lost';
const W = 900, H = 600;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x5a3b5e);
sc.add(new THREE.HemisphereLight(0xfff4e0, 0x403050, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 5); sc.add(d);
const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
const plat: any = { x: 0, y: 0, w: 4, alive: true, broken: false };
const seat = new THREE.Mesh(new THREE.BoxGeometry(4, 0.34, 1), new THREE.MeshStandardMaterial({ color: 0xb8683a })); seat.position.y = 0; sc.add(seat);
const men: any[] = [];
(window as any).setup = (n: number, t0: number[], dirs: number[], camZ = 5) => {
  for (let i = 0; i < n; i++) {
    const p = { ...plat, x: (i - (n - 1) / 2) * 1.3 }; const h = makeBrickMan(p); h.t = t0[i]; h.vx = Math.abs(h.vx) * dirs[i]; h.x = p.x;
    sc.add(h.m); men.push(h); updateLost(h, 0.001); h.x = p.x; updateLost(h, 0.0); (h.parts as any).body.rotation.y = dirs[i] * 0.62;
  }
  cam.position.set(0, 0.9, camZ); cam.lookAt(0, 0.5, 0); r.render(sc, cam);
};
(window as any).step = (dt: number) => { for (const h of men) { h.t += dt; updateLost(h, dt); } r.render(sc, cam); };
import { makePower } from '../../src/world';
(window as any).puffs = () => {
  for (let i = 0; i < 2; i++) { const pw = makePower('puff', i ? 0.9 : -0.9, 0.9); pw.m.getObjectByName('wob')!.rotation.y = i ? 0.5 : -0.3; sc.add(pw.m); }
  cam.position.set(0, 0.9, 4); cam.lookAt(0, 0.7, 0); r.render(sc, cam);
};
import { LANDMARKS } from '../../src/landmarks';
(window as any).landmark = (i: number, z = 22) => { const g = LANDMARKS[i](); sc.add(g); seat.visible = false; cam.position.set(0, 0, z); cam.lookAt(0, 0, 0); r.render(sc, cam); };
