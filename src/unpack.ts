// Ship round 7. The studio's models are packed small on disk (tools/round7/slim.py): normals and colours as 16-bit
// numbers, bone weights as 8-bit. Everything that reshapes or recolours a model in the game (the look maker, the sleeve
// and shoe fixes, the soft face) was written for plain floats, so as a model loads its packed numbers are widened back.
// Nothing else needs to know the file changed. The same file serves the house and Couch World.
import * as THREE from 'three';
const done = new WeakMap<THREE.BufferAttribute, THREE.BufferAttribute>();
function widen(a: THREE.BufferAttribute): THREE.BufferAttribute {
  if (!a.normalized || a.array instanceof Float32Array) return a;                  // packed ones arrive interleaved; getComponent reads those too
  let b = done.get(a); if (b) return b;
  const n = a.count * a.itemSize, f = new Float32Array(n);
  for (let i = 0, c = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[c++] = a.getComponent(i, k);   // getComponent hands back the real value
  b = new THREE.BufferAttribute(f, a.itemSize, false); b.name = a.name; done.set(a, b); return b;
}
export function unpackModel(root: THREE.Object3D) {
  root.traverse((o) => {
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (!g || !g.attributes) return;
    for (const k of ['normal', 'color', 'skinWeight']) { const a = g.attributes[k] as THREE.BufferAttribute | undefined; if (a) { const b = widen(a); if (b !== a) g.setAttribute(k, b); } }
  });
}
