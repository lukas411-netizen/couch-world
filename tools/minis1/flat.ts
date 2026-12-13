// The three flat mini bosses on their own, acting out a fight with a stand-in Dad (red bar), frame by frame for a film.
// window.go(dt) steps everything, window.ready once loaded. Run by /home/user/t/flatfilm.cjs-style scripts (page.route serves the repo).
import * as THREE from 'three';
import { Minis, preloadMinis, miniOrder, type MiniEnv } from '../../src/minis';
const W = 780, H = 600;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.style.margin = '0'; document.body.appendChild(r.domElement);
r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x2b211b);
const cam = new THREE.OrthographicCamera(-6.5, 6.5, 5, -5, 0.1, 50); cam.position.set(0, 1.4, 10); cam.lookAt(0, 1.4, 0);
const seats = [-4.3, 0, 4.3].map((x) => ({ x, y: 0, w: 2.2, type: 'normal', alive: true, broken: false }));
for (const s of seats) { const m = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.34, 0.5), new THREE.MeshBasicMaterial({ color: 0xc97a4a })); m.position.set(s.x, s.y, -0.3); sc.add(m); }
const dadM = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.8, 4, 8), new THREE.MeshBasicMaterial({ color: 0xd8322e })); sc.add(dadM);
const D = { x: 0, y: -4, vx: 0, vy: 0 }; let kickOn = false;
const env: MiniEnv = {
  scene: sc, god: true, dad: () => D, kick: () => (kickOn ? { x: D.x, y: D.y + 0.7, r: 0.8 } : null), dead: () => false,
  camY: () => (minis.list.length < 3 && T < 1 ? -7.6 : 2.2), halfH: () => 5, halfW: () => 6.5, seats: () => seats as any, clearAround: () => {},
  stompBounce: () => { D.vy = 9; }, kickBack: () => {}, kill: () => {}, pop: () => {}, banner: () => {}, say: () => {}, sfx: () => {},
  shake: () => {}, hitStop: () => {}, vibrate: () => {}, emit: () => {}, reward: () => {},
};
const minis = new Minis(sc, [0.1, 0.1, 0.1], 1); preloadMinis(); minis.reset(-10, true, miniOrder(Number(new URLSearchParams(location.search).get('lv')) || 1));
let T = 0;
(window as any).go = (dt: number) => {
  T += dt;
  // the stand-in Dad wanders along the floor below them, so the eyes follow and the throws aim
  D.x = Math.sin(T * 0.7) * 5; D.y = -2.2 + Math.abs(Math.sin(T * 2.2)) * 1.2; dadM.position.set(D.x, D.y + 0.65, 0.5);
  minis.step(dt, env);
  // at set times each one takes a hit, then is knocked out
  for (const [i, m] of minis.list.entries()) { const hm = (minis as any); if (Math.abs(T - (4.2 + i * 0.4)) < dt / 2) hm.hurt(m, env, 'stomp'); if (Math.abs(T - (7.4 + i * 0.4)) < dt / 2) hm.hurt(m, env, 'kick'); }
  r.render(sc, cam);
};
(async () => { for (let i = 0; i < 200 && minis.list.length < 3; i++) { await new Promise((ok) => setTimeout(ok, 50)); (window as any).go(0.001); } (window as any).ready = true; })();
