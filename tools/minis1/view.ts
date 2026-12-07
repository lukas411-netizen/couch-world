// Level 1 minis close up: view.html?m=hamper,can,rack  each model from three sides, with the game's light, next to Dad's size hassle (the old garbage can)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const Q = new URLSearchParams(location.search); const ms = (Q.get('m') ?? 'hamper').split(','); const CLEAR = Q.has('clear');  // clear: see-through background, front view only
const W = 1200, H = 420 * ms.length;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: CLEAR }); r.setSize(W, H); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); if (!CLEAR) sc.background = new THREE.Color(0x3a2a3a);
sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
sc.add(new THREE.HemisphereLight(0xe4f0ff, 0xf2e6e0, 1.3)); const sun = new THREE.DirectionalLight(0xfff1d6, 2.6); sun.position.set(4, 8, 9); sc.add(sun);
const rim = new THREE.DirectionalLight(0xdbeeff, 1.1); rim.position.set(-6, 3, -6); sc.add(rim);
const cam = new THREE.OrthographicCamera(-W / H * 0.75 * ms.length, W / H * 0.75 * ms.length, 0.75 * ms.length, -0.75 * ms.length, 0.1, 50); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
(async () => {
  for (const [row, m] of ms.entries()) {
    const y = (ms.length - 1) / 2 * 1.5 - row * 1.5 - 0.6;
    const g = (await new GLTFLoader().loadAsync(m.includes('/') ? '/' + m : '/art/pipeline/minis/out/' + m + '.glb')).scene;
    (CLEAR ? [-0.25] : [-0.5, 0, 0.7]).forEach((ry, i) => { const c = g.clone(); c.scale.setScalar(1.15); c.rotation.y = ry; c.position.set(-1.45 + i * 1.45, y, 0); sc.add(c); });
  }
  r.render(sc, cam); (window as any).ready = true;
})();
