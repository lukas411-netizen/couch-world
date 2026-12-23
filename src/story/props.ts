// The sculpted hero pieces of a STORY MODE place (public/story/props/<file>.glb): each is sized to a height, stood on the floor
// at its spot, and fenced off so nobody walks through it.
import * as THREE from 'three';
import { loadG } from './engine';

export type Prop = { level?: boolean; file: string; x: number; z: number; h: number; yaw?: number; solid?: boolean; y?: number; pad?: number; rough?: number };   // rough: how matte (default 0.66; lower = shinier, for the few things that should pop)

export async function loadProps(PROPS: Record<string, Prop>, into: THREE.Object3D, block: (x0: number, x1: number, z0: number, z1: number) => void) {
  const props: Record<string, THREE.Object3D> = {};
  await Promise.all(Object.entries(PROPS).map(async ([id, p]) => {
    const g = await loadG(`story/props/${p.file}.glb`); if (!g) return;
    const o: THREE.Object3D = g.scene, piv = new THREE.Group();
    if (p.level) {   // a sculpt that came out leaning: stand it up by finding the small tilt that makes its box smallest
      const pts: THREE.Vector3[] = []; o.updateMatrixWorld(true); o.traverse((m: any) => { if (m.isMesh) { const a = m.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 1500)); for (let i = 0; i < a.count; i += st) pts.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); } });
      let best = [0, 0, 0], bv = 1e9; const e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), bb = new THREE.Box3();
      for (let ry = -0.5; ry <= 0.5; ry += 0.1) for (let rx = -0.3; rx <= 0.3; rx += 0.05) for (let rz = -0.3; rz <= 0.3; rz += 0.05) { q.setFromEuler(e.set(rx, ry, rz, 'YXZ')); bb.makeEmpty(); for (const pt of pts) bb.expandByPoint(v.copy(pt).applyQuaternion(q)); const vol = (bb.max.x - bb.min.x) * (bb.max.y - bb.min.y) * (bb.max.z - bb.min.z); if (vol < bv) { bv = vol; best = [rx, ry, rz]; } }
      const inner = new THREE.Group(); inner.rotation.set(best[0], best[1], best[2], 'YXZ'); inner.add(...o.children.slice()); o.add(inner);
    }
    o.rotation.y = p.yaw ?? 0; o.updateMatrixWorld(true);
    let b = new THREE.Box3().setFromObject(o); const s = p.h / (b.max.y - b.min.y); o.scale.setScalar(s); o.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(o);
    o.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); piv.add(o); piv.position.set(p.x, p.y ?? 0, p.z); into.add(piv); props[id] = piv;
    o.traverse((m: any) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = p.rough ?? 0.66; } } });
    const w = (b.max.x - b.min.x) / 2 - (p.pad ?? 0.06), d = (b.max.z - b.min.z) / 2 - (p.pad ?? 0.06); (piv as any).half = [w, d];
    if (p.solid !== false) block(p.x - w, p.x + w, p.z - d, p.z + d);
  }));
  return props;
}
