import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document, NodeIO } from '@gltf-transform/core';
const parts = []; const R = 0.5, T = 0.055, CX = 0.6;
for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(R, T, 12, 40); g.translate(s * CX, 0, 0); parts.push(g);
  // arm: from the outer rim straight back, with a small hook down at the ear
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(s * (CX + R), 0.05, 0), new THREE.Vector3(s * (CX + R + 0.06), 0.08, -0.5), new THREE.Vector3(s * (CX + R + 0.06), 0.08, -1.25), new THREE.Vector3(s * (CX + R + 0.04), -0.12, -1.5)]);
  parts.push(new THREE.TubeGeometry(curve, 20, T * 0.85, 8, false)); }
const bridge = new THREE.CatmullRomCurve3([new THREE.Vector3(-(CX - R), 0.1, 0), new THREE.Vector3(0, 0.2, 0.04), new THREE.Vector3(CX - R, 0.1, 0)]);
parts.push(new THREE.TubeGeometry(bridge, 10, T, 8, false));
const g = mergeGeometries(parts.map((p) => { const q = p.toNonIndexed(); q.deleteAttribute('uv'); return q; })); const k = 1 / (2 * (CX + R + 0.06)); g.scale(k, k, k); g.computeVertexNormals();
const doc = new Document(), buf = doc.createBuffer();
const pos = doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.attributes.position.array)).setBuffer(buf);
const nor = doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.attributes.normal.array)).setBuffer(buf);
const mat = doc.createMaterial('frame').setBaseColorFactor([0.03, 0.27, 0.29, 1]).setMetallicFactor(0).setRoughnessFactor(0.4);
const prim = doc.createPrimitive().setAttribute('POSITION', pos).setAttribute('NORMAL', nor).setMaterial(mat);
doc.createScene().addChild(doc.createNode('glasses').setMesh(doc.createMesh('glasses').addPrimitive(prim)));
await new NodeIO().write('/home/user/story/out/sis-glasses.glb', doc); console.log('ok', g.attributes.position.count);
