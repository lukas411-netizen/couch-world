// close-up check of the code-built toy-town houses: a row of them in the low morning sun from the left
import * as THREE from 'three';
import { codeHouse, codeTree, houseMat } from '../../src/tthouse';
const q = new URLSearchParams(location.search), n = +(q.get('n') ?? 4), seed0 = +(q.get('s') ?? 1);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; document.body.appendChild(r.domElement);
const sc = new THREE.Scene(); sc.background = new THREE.Color(0xcfe3f2);
sc.add(new THREE.HemisphereLight(0xdfe8ff, 0xc4b08a, 1.15));
const k = new THREE.DirectionalLight(0xffe2b4, 2.5); k.position.set(-40, 32, 26); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.camera.left = k.shadow.camera.bottom = -40; k.shadow.camera.right = k.shadow.camera.top = 40; k.shadow.bias = -0.0006; k.shadow.normalBias = 0.04; sc.add(k);
const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9cc86a, roughness: 1 })); g.receiveShadow = true; sc.add(g);
for (let i = 0; i < n; i++) { const m = new THREE.Mesh(codeHouse(seed0 + i), houseMat()); m.castShadow = m.receiveShadow = true; m.position.x = (i - (n - 1) / 2) * 17; m.rotation.y = 0.35; sc.add(m); }
const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 1, 500); cam.position.set(+(q.get("cx")??0), +(q.get("cy")??22), +(q.get("cz")??70)); cam.lookAt(0, 6, 0);
r.render(sc, cam); (window as any).done = true;
for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(codeTree(i + 1, i === 1), houseMat()); m.castShadow = m.receiveShadow = true; m.position.set((i - 2.5) * 9, 0, 14); sc.add(m); }
r.render(sc, cam);
