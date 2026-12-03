// Round 14 (Luke: "object clashes seem to be common, for example the couch arm showing through dad's body, or not quite
// sitting right on the couch. is there anything we can do to address that in a general way so it stops happening?").
//
// The general answer: measure, don't eyeball. This is the measuring tape. It turns the couch into a solid (a grid of
// little cubes, filled in by casting rays through the model), poses each family member exactly as the game draws them,
// and checks every point of their skin and clothes. A point more than DEEP inside the couch is a clash: a body part
// through an arm, a leg through the front, a back through the back. A cushion is soft, so a little sinking (less than
// DEEP) is allowed. It also measures the fit: where the hips are against the seat top and where the feet are against
// the floor. tools/solo14/clash.cjs runs it on every seat and pose and fails the build if anything pokes through.
import * as THREE from 'three';

export interface Solid { box: THREE.Box3; n: [number, number, number]; c: number; cells: Uint8Array }
const CELL = 0.02;

/** fill a grid of cubes from a closed-ish model: a cube is solid when a ray along x AND a ray along y both say inside */
export function solidOf(obj: THREE.Object3D): Solid {
  obj.updateMatrixWorld(true);
  const tris: number[] = [];
  const a = new THREE.Vector3();
  obj.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return;
    const g = m.geometry, pos = g.getAttribute('position'), idx = g.getIndex();
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i++) { a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m.matrixWorld); tris.push(a.x, a.y, a.z); }
  });
  const box = new THREE.Box3(); for (let i = 0; i < tris.length; i += 3) box.expandByPoint(a.set(tris[i], tris[i + 1], tris[i + 2]));
  box.expandByScalar(CELL * 2);
  const nx = Math.ceil((box.max.x - box.min.x) / CELL), ny = Math.ceil((box.max.y - box.min.y) / CELL), nz = Math.ceil((box.max.z - box.min.z) / CELL);
  const votes = new Uint8Array(nx * ny * nz);
  // cast rays along one axis through the middle of every cell row and count crossings
  const cast = (ax: 0 | 1, other: 1 | 0) => {
    const [na, nb] = ax === 0 ? [nx, ny] : [ny, nx];
    const rows = new Map<number, number[]>();
    const lo = [box.min.x, box.min.y, box.min.z];
    for (let t = 0; t < tris.length; t += 9) {
      let b0 = 1e9, b1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let k = 0; k < 3; k++) { const vb = tris[t + k * 3 + other], vz = tris[t + k * 3 + 2]; b0 = Math.min(b0, vb); b1 = Math.max(b1, vb); z0 = Math.min(z0, vz); z1 = Math.max(z1, vz); }
      const ib0 = Math.max(0, Math.floor((b0 - lo[other]) / CELL - 0.5)), ib1 = Math.min(nb - 1, Math.ceil((b1 - lo[other]) / CELL - 0.5));
      const iz0 = Math.max(0, Math.floor((z0 - lo[2]) / CELL - 0.5)), iz1 = Math.min(nz - 1, Math.ceil((z1 - lo[2]) / CELL - 0.5));
      for (let ib = ib0; ib <= ib1; ib++) for (let iz = iz0; iz <= iz1; iz++) { const k = ib * nz + iz; let r = rows.get(k); if (!r) rows.set(k, (r = [])); r.push(t); }
    }
    for (const [k, list] of rows) {
      const ib = Math.floor(k / nz), iz = k % nz, pb = lo[other] + (ib + 0.5) * CELL, pz = lo[2] + (iz + 0.5) * CELL;
      const hits: number[] = [];
      for (const t of list) {
        // 2D point-in-triangle in the (other, z) plane, then where along the ray axis it crosses
        const P = (q: number, c: number) => tris[t + q * 3 + c];
        const x1 = P(0, other), y1 = P(0, 2), x2 = P(1, other), y2 = P(1, 2), x3 = P(2, other), y3 = P(2, 2);
        const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3); if (Math.abs(d) < 1e-12) continue;
        const l1 = ((y2 - y3) * (pb - x3) + (x3 - x2) * (pz - y3)) / d, l2 = ((y3 - y1) * (pb - x3) + (x1 - x3) * (pz - y3)) / d, l3 = 1 - l1 - l2;
        if (l1 < 0 || l2 < 0 || l3 < 0) continue;
        hits.push(l1 * P(0, ax) + l2 * P(1, ax) + l3 * P(2, ax));
      }
      hits.sort((p, q) => p - q);
      for (let h = 0; h + 1 < hits.length; h += 2) {
        const i0 = Math.max(0, Math.ceil((hits[h] - lo[ax]) / CELL - 0.5)), i1 = Math.min(na - 1, Math.floor((hits[h + 1] - lo[ax]) / CELL - 0.5));
        for (let i = i0; i <= i1; i++) { const ix = ax === 0 ? i : ib, iy = ax === 0 ? ib : i; votes[(ix * ny + iy) * nz + iz]++; }
      }
    }
  };
  cast(0, 1); cast(1, 0);
  const cells = new Uint8Array(nx * ny * nz); for (let i = 0; i < cells.length; i++) cells[i] = votes[i] >= 2 ? 1 : 0;
  return { box, n: [nx, ny, nz], c: CELL, cells };
}

/** how deep a point is inside the solid, in metres (0 = outside), measured to the nearest open cube, up to 0.12 */
export function depthIn(s: Solid, p: THREE.Vector3) {
  const [nx, ny, nz] = s.n, ix = Math.floor((p.x - s.box.min.x) / s.c), iy = Math.floor((p.y - s.box.min.y) / s.c), iz = Math.floor((p.z - s.box.min.z) / s.c);
  const at = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : s.cells[(x * ny + y) * nz + z]);
  if (!at(ix, iy, iz)) return 0;
  for (let r = 1; r <= 6; r++) {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) !== r) continue;
      if (!at(ix + dx, iy + dy, iz + dz)) return (r - 0.5) * s.c;
    }
  }
  return 6.5 * s.c;
}

export interface Report { who: string; pose: string; deep: number; worst: number; parts: Record<string, number>; hipsY: number; feetY: number; where: string }
const v = new THREE.Vector3();
/** every skin and cloth point of one posed person, against a solid; also the hips and the lowest point */
export function check(who: string, pose: string, root: THREE.Object3D, s: Solid, DEEP: number, soft?: (p: THREE.Vector3) => number): Report {
  root.updateMatrixWorld(true);
  const parts: Record<string, number> = {}; let deep = 0, worst = 0, feetY = 1e9; const at = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh || !m.visible) return;
    let vis = true; for (let q: THREE.Object3D | null = m; q; q = q.parent) if (!q.visible) { vis = false; break; }
    if (!vis) return;
    const pos = m.geometry.getAttribute('position'); if (!pos) return;
    const step = pos.count > 6000 ? 3 : 1;
    for (let i = 0; i < pos.count; i += step) {
      if (m.isSkinnedMesh) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); } else v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      feetY = Math.min(feetY, v.y);
      const d = depthIn(s, v);
      if (d > (soft ? Math.max(DEEP, soft(v)) : DEEP)) { deep++; parts[m.name] = (parts[m.name] || 0) + 1; if (d > worst) { worst = d; at.copy(v); } }
    }
  });
  const hips = root.getObjectByName('Hips'); const hp = new THREE.Vector3(); if (hips) hips.getWorldPosition(hp);
  return { who, pose, deep, worst: +worst.toFixed(3), parts, hipsY: +hp.y.toFixed(3), feetY: +feetY.toFixed(3), where: deep ? `${at.x.toFixed(2)},${at.y.toFixed(2)},${at.z.toFixed(2)}` : '' };
}
