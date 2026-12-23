// STORY MODE toy kit: chunky rounded shapes in flat vivid colours, merged into one glossy vinyl mesh per room (one draw call),
// so the walk-around places match the bug game's ONE LOOK (glossy toys, no ink lines) and stay light on phones.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let shared: THREE.MeshPhysicalMaterial | null = null;
export const toyMat = () => (shared ??= new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, clearcoat: 0.1, clearcoatRoughness: 0.5 }));

export class Kit {
  private parts: THREE.BufferGeometry[] = [];
  private put(g: THREE.BufferGeometry, col: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) {
    const geo = g.index ? g.toNonIndexed() : g; if (geo !== g) g.dispose();
    geo.deleteAttribute('uv'); if (rx) geo.rotateX(rx); if (rz) geo.rotateZ(rz); if (ry) geo.rotateY(ry); geo.translate(x, y, z);
    const c = new THREE.Color(col); { const h = { h: 0, s: 0, l: 0 }; c.getHSL(h); c.setHSL(h.h, h.s * 0.74, h.l * 0.95); }   // calmer than candy: the set sits back so the people, the goo and the bugs carry the colour
    const n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.parts.push(geo); return this;
  }
  /** a rounded box sitting on y (y = its underside), centred on x/z */
  box(w: number, h: number, d: number, x: number, y: number, z: number, col: number, r = 0.05, ry = 0, rx = 0, rz = 0) {
    const rr = Math.max(0.004, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
    return this.put(new RoundedBoxGeometry(w, h, d, 2, rr), col, x, y + h / 2, z, ry, rx, rz);
  }
  cyl(r: number, h: number, x: number, y: number, z: number, col: number, rTop = r, rx = 0, rz = 0) { return this.put(new THREE.CylinderGeometry(rTop, r, h, 20), col, x, y + h / 2, z, 0, rx, rz); }
  ball(r: number, x: number, y: number, z: number, col: number, sy = 1) { const g = new THREE.SphereGeometry(r, 18, 12); g.scale(1, sy, 1); return this.put(g, col, x, y, z); }
  mesh(shadow = true) { const m = new THREE.Mesh(mergeGeometries(this.parts), toyMat()); for (const p of this.parts) p.dispose(); this.parts = []; m.receiveShadow = true; m.castShadow = shadow; return m; }
}
