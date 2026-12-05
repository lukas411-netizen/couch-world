// Round 20 cushion close-ups: open /tools/solo20/view.html?plat=a (VITE_SOLO=1 vite on 5174). Four rows (the four
// cushions), four columns (safe, slides, breaks, spring).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeFurniture, CUSH, setTone } from '../../src/couch';
const W = 1100, H = 1180;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(W, H); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x24121c);
sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.5;
sc.add(new THREE.HemisphereLight(0xfff0dc, 0x3a2030, 1.3)); const d = new THREE.DirectionalLight(0xffffff, 2.0); d.position.set(2, 5, 6); sc.add(d);
const half = 3.3, cam = new THREE.OrthographicCamera(-half * W / H, half * W / H, half, -half, 0.1, 100); cam.position.set(0, 1.6, 12); cam.lookAt(0, 0, 0);
const types = ['normal', 'moving', 'crumble', 'spring'] as const;
const q = new URLSearchParams(location.search), TONES = [[0xd98a3a, 0x2f9c93], [0xb07f4c, 0x4d8a84], [0x8a6646, 0x47736f], [0xa89a84, 0x6c8a86]];
for (let row = 0; row < 4; row++) { if (q.get('tones')) { CUSH.n = +q.get('tones')!; setTone(TONES[row][0], TONES[row][1]); } else CUSH.n = row + 1; types.forEach((t, i) => { const p = makeFurniture(t as any, (i - 1.5) * 1.5, (1.5 - row) * 1.55, t === 'spring' ? 1.15 : 1.25, 0); sc.add(p.group); }); }
r.render(sc, cam); (window as any).ready = true;
