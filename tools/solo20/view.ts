// Round 20 cushion close-ups: open /tools/solo20/view.html?plat=a (VITE_SOLO=1 vite on 5174). Four rows (the four
// cushions), four columns (safe, slides, breaks, spring).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeFurniture, CUSH } from '../../src/couch';
const q = new URLSearchParams(location.search), ROWS = +(q.get('rows') ?? 9), straight = q.get('flat') === '1';
const W = 1100, H = 110 + ROWS * 250;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(W, H); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x24121c);
sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.5;
sc.add(new THREE.HemisphereLight(0xfff0dc, 0x3a2030, 1.3)); const d = new THREE.DirectionalLight(0xffffff, 2.0); d.position.set(2, 5, 6); sc.add(d);
const U = 1.4 / 250, halfH = H * U / 2, halfW = W * U / 2, cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 100); cam.position.set(0, straight ? 0 : 1.6, 12); cam.lookAt(0, 0, 0);
const types = ['normal', 'moving', 'crumble', 'spring'] as const;
const first = +(q.get('first') ?? 1);
const wales = q.get('wales') === '1';
for (let row = 0; row < ROWS; row++) { if (wales) { CUSH.n = 1; CUSH.wale = row; } else CUSH.n = first + row; types.forEach((t, i) => { const p = makeFurniture(t as any, (i - 1.5) * 1.5, halfH - 1.05 - row * 1.4, t === 'spring' ? 1.25 : 1.25, 0); sc.add(p.group); }); }
r.render(sc, cam); (window as any).ready = true;
