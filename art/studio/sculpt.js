// sculpt.js — the Art Studio's modelling kernel.
// Shapes are described as signed-distance "clay" (spheres, ellipsoids, tapered
// tubes, rounded boxes) blended together with soft unions and carved with soft
// subtractions, like sculpting. Each part is then meshed with surface nets,
// snapped onto the true surface, given smooth normals from the field, painted
// with vertex colours, and skinned to a skeleton by distance to its clay.
// Units are metres, +Y up, characters face +Z, feet on y = 0.
import * as THREE from 'three';

const D2R = Math.PI / 180;

function invRot(r) {
  if (!r) return null;
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r[0] * D2R, r[1] * D2R, r[2] * D2R, r[3] || 'XYZ'));
  const e = m.elements; // column-major; inverse of a rotation = transpose
  return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]];
}
function local(p, c, R) {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  if (!R) return [x, y, z];
  return [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z];
}

// ---------- primitives: each has d(p) and a world bounding sphere ----------
export const sphere = (c, r) => ({
  d: (p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r,
  bc: c, br: r,
});

export const ell = (c, rad, rot) => {
  const R = invRot(rot);
  return {
    d(p) {
      const q = local(p, c, R);
      const a = q[0] / rad[0], b = q[1] / rad[1], cc = q[2] / rad[2];
      const k0 = Math.sqrt(a * a + b * b + cc * cc);
      const a2 = a / rad[0], b2 = b / rad[1], c2 = cc / rad[2];
      const k1 = Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2);
      return k1 < 1e-9 ? -Math.min(...rad) : k0 * (k0 - 1) / k1;
    },
    bc: c, br: Math.max(...rad),
  };
};

// tapered capsule from a (radius r1) to b (radius r2)
export const cone = (a, b, r1, r2 = r1) => {
  const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2];
  const rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  return {
    d(p) {
      const pa0 = p[0] - a[0], pa1 = p[1] - a[1], pa2 = p[2] - a[2];
      const y = pa0 * ba[0] + pa1 * ba[1] + pa2 * ba[2];
      const z = y - l2;
      const q0 = pa0 * l2 - ba[0] * y, q1 = pa1 * l2 - ba[1] * y, q2 = pa2 * l2 - ba[2] * y;
      const x2 = q0 * q0 + q1 * q1 + q2 * q2;
      const y2 = y * y * l2, z2 = z * z * l2;
      const k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
      if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
      return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
    },
    bc: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], br: Math.sqrt(l2) / 2 + Math.max(r1, r2),
  };
};

// a tube through a list of points with matching radii
export const tube = (pts, radii) => {
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) segs.push(cone(pts[i], pts[i + 1], radii[i], radii[i + 1]));
  let bmin = [1e9, 1e9, 1e9], bmax = [-1e9, -1e9, -1e9];
  pts.forEach((p, i) => { for (let k = 0; k < 3; k++) { bmin[k] = Math.min(bmin[k], p[k] - radii[i]); bmax[k] = Math.max(bmax[k], p[k] + radii[i]); } });
  const bc = bmin.map((v, k) => (v + bmax[k]) / 2);
  return { d: (p) => { let d = 1e9; for (const s of segs) d = Math.min(d, s.d(p)); return d; }, bc, br: Math.hypot(bmax[0] - bmin[0], bmax[1] - bmin[1], bmax[2] - bmin[2]) / 2 };
};

export const box = (c, half, r = 0, rot) => {
  const R = invRot(rot);
  return {
    d(p) {
      const q = local(p, c, R);
      const x = Math.abs(q[0]) - half[0] + r, y = Math.abs(q[1]) - half[1] + r, z = Math.abs(q[2]) - half[2] + r;
      return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r;
    },
    bc: c, br: Math.hypot(...half),
  };
};

// torus lying in the local XZ plane
export const torus = (c, R0, r, rot) => {
  const R = invRot(rot);
  return {
    d(p) { const q = local(p, c, R); return Math.hypot(Math.hypot(q[0], q[2]) - R0, q[1]) - r; },
    bc: c, br: R0 + r,
  };
};

// half-space: inside where dot(p, n) < h  (use with 'and' to cut)
export const half = (n, h) => {
  const l = Math.hypot(...n); const m = n.map((v) => v / l);
  return { d: (p) => p[0] * m[0] + p[1] * m[1] + p[2] * m[2] - h, bc: [0, 0, 0], br: 0, unbounded: true };
};

// intersection of two prims (e.g. half a sphere)
export const inter = (a, b, k = 0) => ({ d: (p) => smax(a.d(p), b.d(p), k), bc: a.bc, br: a.br });

// generic field from a function
export const field = (fn, bc, br) => ({ d: fn, bc, br });

// ---------- blending ----------
export function smin(a, b, k) {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
export function smax(a, b, k) { return -smin(-a, -b, k); }

// A part = one mesh with one material.
//   ops: [{ add|sub|and: prim, k, bone }]   applied in order
//   h: cell size (metres), displace(p, d) -> d, color(p) -> [r,g,b] (linear 0..1)
export function evalPart(part, p) {
  let d = 1e9;
  for (const op of part.ops) {
    if (op.add) d = smin(d, op.add.d(p), op.k || 0);
    else if (op.sub) d = smax(d, -op.sub.d(p), op.k || 0);
    else if (op.and) d = smax(d, op.and.d(p), op.k || 0);
  }
  if (part.displace) d = part.displace(p, d);
  return d;
}

function bounds(part) {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const op of part.ops) {
    if (!op.add) continue;
    const { bc, br } = op.add;
    for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], bc[k] - br); mx[k] = Math.max(mx[k], bc[k] + br); }
  }
  const pad = part.h * 2 + (part.pad || 0.01);
  if (part.clip) for (let k = 0; k < 3; k++) { mn[k] = Math.max(mn[k], part.clip[0][k]); mx[k] = Math.min(mx[k], part.clip[1][k]); }
  return [mn.map((v) => v - pad), mx.map((v) => v + pad)];
}

function grad(part, p, e = 0.0007) {
  const f = (x, y, z) => evalPart(part, [x, y, z]);
  const gx = f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]);
  const gy = f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]);
  const gz = f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e);
  const l = Math.hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
}

// Surface nets: one vertex per surface cell, quads across sign-changing edges.
export function meshPart(part) {
  const h = part.h;
  const [mn, mx] = bounds(part);
  const nx = Math.ceil((mx[0] - mn[0]) / h) + 1, ny = Math.ceil((mx[1] - mn[1]) / h) + 1, nz = Math.ceil((mx[2] - mn[2]) / h) + 1;
  const N = nx * ny * nz;
  const vals = new Float32Array(N);
  const id = (i, j, k) => i + nx * (j + ny * k);
  // coarse pass: skip far-from-surface blocks
  const B = 4, cs = h * B;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    vals[id(i, j, k)] = NaN;
  }
  const bx = Math.ceil(nx / B), by = Math.ceil(ny / B), bz = Math.ceil(nz / B);
  for (let K = 0; K < bz; K++) for (let J = 0; J < by; J++) for (let I = 0; I < bx; I++) {
    const cx = mn[0] + (I + 0.5) * cs, cy = mn[1] + (J + 0.5) * cs, cz = mn[2] + (K + 0.5) * cs;
    const dc = evalPart(part, [cx, cy, cz]);
    const far = Math.abs(dc) > cs * 1.35;
    for (let k = K * B; k <= Math.min(nz - 1, K * B + B); k++) for (let j = J * B; j <= Math.min(ny - 1, J * B + B); j++) for (let i = I * B; i <= Math.min(nx - 1, I * B + B); i++) {
      const n = id(i, j, k);
      if (far) { if (Number.isNaN(vals[n])) vals[n] = dc > 0 ? h : -h; }
      else vals[n] = Infinity; // mark: needs exact
    }
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const n = id(i, j, k);
    if (vals[n] === Infinity || Number.isNaN(vals[n])) vals[n] = evalPart(part, [mn[0] + i * h, mn[1] + j * h, mn[2] + k * h]);
  }

  const cellV = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1);
  const cid = (i, j, k) => i + (nx - 1) * (j + (ny - 1) * k);
  const pos = [];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { const o = corners[c]; cv[c] = vals[id(i + o[0], j + o[1], k + o[2])]; if (cv[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (const [a, b] of edges) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      const oa = corners[a], ob = corners[b];
      sx += oa[0] + (ob[0] - oa[0]) * t; sy += oa[1] + (ob[1] - oa[1]) * t; sz += oa[2] + (ob[2] - oa[2]) * t; cnt++;
    }
    cellV[cid(i, j, k)] = pos.length;
    pos.push([mn[0] + (i + sx / cnt) * h, mn[1] + (j + sy / cnt) * h, mn[2] + (k + sz / cnt) * h]);
  }
  // snap to the true surface
  for (const p of pos) {
    for (let it = 0; it < 3; it++) {
      const d = evalPart(part, p);
      if (Math.abs(d) < 1e-5) break;
      const g = grad(part, p);
      const step = Math.max(-h * 0.7, Math.min(h * 0.7, d));
      p[0] -= g[0] * step; p[1] -= g[1] * step; p[2] -= g[2] * step;
    }
  }
  const nrm = pos.map((p) => grad(part, p, part.ne || 0.0007)); // part.ne: wider sampling = softer, clay-like shading
  const idx = [];
  const addQuad = (a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // split along the shorter diagonal
    const P = pos;
    const dac = (P[a][0] - P[c][0]) ** 2 + (P[a][1] - P[c][1]) ** 2 + (P[a][2] - P[c][2]) ** 2;
    const dbd = (P[b][0] - P[d][0]) ** 2 + (P[b][1] - P[d][1]) ** 2 + (P[b][2] - P[d][2]) ** 2;
    const tris = dac < dbd ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
    for (const t of tris) {
      const [p0, p1, p2] = t.map((v) => P[v]);
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      const n0 = nrm[t[0]], n1 = nrm[t[1]], n2 = nrm[t[2]];
      const dot = cx * (n0[0] + n1[0] + n2[0]) + cy * (n0[1] + n1[1] + n2[1]) + cz * (n0[2] + n1[2] + n2[2]);
      if (dot >= 0) idx.push(t[0], t[1], t[2]); else idx.push(t[0], t[2], t[1]);
    }
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if ((vals[id(i, j, k)] < 0) === (vals[id(i + 1, j, k)] < 0)) continue;
    addQuad(cellV[cid(i, j - 1, k - 1)], cellV[cid(i, j, k - 1)], cellV[cid(i, j, k)], cellV[cid(i, j - 1, k)]);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if ((vals[id(i, j, k)] < 0) === (vals[id(i, j + 1, k)] < 0)) continue;
    addQuad(cellV[cid(i - 1, j, k - 1)], cellV[cid(i, j, k - 1)], cellV[cid(i, j, k)], cellV[cid(i - 1, j, k)]);
  }
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if ((vals[id(i, j, k)] < 0) === (vals[id(i, j, k + 1)] < 0)) continue;
    addQuad(cellV[cid(i - 1, j - 1, k)], cellV[cid(i, j - 1, k)], cellV[cid(i, j, k)], cellV[cid(i - 1, j, k)]);
  }
  return { pos, nrm, idx };
}

// ---------- painting, skinning, assembly ----------
export function hex(c) { const col = new THREE.Color(c); return [col.r, col.g, col.b]; } // linear
export function mix(a, b, t) { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
export function smooth(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

function skinWeights(part, p, boneIndex) {
  let list;
  if (part.weights) list = part.weights(p);
  else if (part.bone) list = [[part.bone, 1]];
  else {
    // soft nearest-clay: each 'add' op votes for its bone by closeness
    const acc = {};
    let dmin = 1e9;
    const ds = [];
    for (const op of part.ops) if (op.add && op.bone) { const d = op.add.d(p); ds.push([op.bone, d]); dmin = Math.min(dmin, d); }
    const s = part.blend || 0.018;
    for (const [b, d] of ds) acc[b] = (acc[b] || 0) + Math.exp(-(d - dmin) / s);
    list = Object.entries(acc);
  }
  list = list.filter((e) => boneIndex[e[0]] !== undefined).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const tot = list.reduce((s, e) => s + e[1], 0) || 1;
  const si = [0, 0, 0, 0], sw = [0, 0, 0, 0];
  list.forEach((e, i) => { si[i] = boneIndex[e[0]]; sw[i] = e[1] / tot; });
  if (!list.length) sw[0] = 1;
  return [si, sw];
}

// mesh -> (optional simplify) -> painted, skinned BufferGeometry
export function partGeometry(part, boneIndex, raw = null, simplify = null, targetTris = 0) {
  let { pos, nrm, idx } = raw || meshPart(part);
  if (simplify && targetTris && idx.length / 3 > targetTris * 1.1) {
    const P = new Float32Array(pos.length * 3); pos.forEach((p, i) => P.set(p, i * 3));
    let Cs = null;
    if (part.color) { Cs = new Float32Array(pos.length * 3); pos.forEach((p, i) => Cs.set(part.color(p, nrm[i]), i * 3)); }
    const out = simplify(new Uint32Array(idx), P, targetTris * 3, Cs);
    if (out && out.length > 0) {
      // compact unused vertices
      const remap = new Int32Array(pos.length).fill(-1); const np = [], nn = [];
      idx = Array.from(out, (v) => { if (remap[v] < 0) { remap[v] = np.length; np.push(pos[v]); nn.push(nrm[v]); } return remap[v]; });
      pos = np; nrm = nn;
    }
  }
  const n = pos.length;
  const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), C = new Float32Array(n * 3);
  const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  const base = part.colorHex ? hex(part.colorHex) : [1, 1, 1];
  for (let i = 0; i < n; i++) {
    const p = pos[i];
    P.set(p, i * 3); Nn.set(part.normal ? part.normal(p, nrm[i]) : nrm[i], i * 3); // part.normal: art-directed shading (e.g. a face that never goes grey underneath)
    C.set(part.color ? part.color(p, nrm[i]) : base, i * 3);
    if (boneIndex) { const [si, sw] = skinWeights(part, p, boneIndex); SI.set(si, i * 4); SW.set(sw, i * 4); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  if (boneIndex) { g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); }
  g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
  return g;
}

// march a ray against a part's surface: returns { p, n } or null
export function project(part, from, dir, maxT = 1) {
  let t = 0;
  for (let i = 0; i < 200 && t < maxT; i++) {
    const p = [from[0] + dir[0] * t, from[1] + dir[1] * t, from[2] + dir[2] * t];
    const d = evalPart(part, p);
    if (d < 1e-4) return { p, n: grad(part, p) };
    t += Math.max(d * 0.8, 1e-4);
  }
  return null;
}

// Materials: physical, vertex-coloured, with a few looks.
export function makeMaterial(spec = {}) {
  if (spec.flame) return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, name: spec.name || 'flame' });
  const m = new THREE.MeshPhysicalMaterial({
    name: spec.name || 'mat', color: 0xffffff, vertexColors: true,
    roughness: spec.rough ?? 0.6, metalness: spec.metal ?? 0,
    clearcoat: spec.coat ?? 0, clearcoatRoughness: spec.coatRough ?? 0.25,
    sheen: spec.sheen ?? 0, sheenRoughness: spec.sheenRough ?? 0.5,
    sheenColor: new THREE.Color(spec.sheenColor || '#ffffff'),
  });
  if (spec.emissive) { m.emissive = new THREE.Color(spec.emissive); m.emissiveIntensity = spec.ei ?? 1.5; }
  return m;
}

// ---------- skeleton + clips ----------
// bones: [[name, parent, [x,y,z] world bind position]]
export function makeSkeleton(defs) {
  const bones = {}, list = [], world = {};
  for (const [name, parent, wp] of defs) {
    const b = new THREE.Bone(); b.name = name; bones[name] = b; list.push(b); world[name] = wp;
    if (parent) { bones[parent].add(b); const pw = world[parent]; b.position.set(wp[0] - pw[0], wp[1] - pw[1], wp[2] - pw[2]); }
    else b.position.set(...wp);
  }
  const index = {}; list.forEach((b, i) => { index[b.name] = i; });
  return { bones, list, index, root: list[0], world };
}

// A clip from a pose function: pose(t01) -> { Bone: [rx,ry,rz] degrees | {r, p, s} }
export function clipFrom(name, duration, poseFn, bones, fps = 30, loop = true) {
  const frames = Math.max(2, Math.round(duration * fps) + 1);
  const tracks = {};
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  const touched = new Set();
  const samples = [];
  for (let f = 0; f < frames; f++) { const t = f / (frames - 1); samples.push(poseFn(loop ? t % 1 : t)); for (const k in samples[f]) touched.add(k); }
  const times = Array.from({ length: frames }, (_, f) => (f / (frames - 1)) * duration);
  const out = [];
  for (const bn of touched) {
    const b = bones[bn]; if (!b) continue;
    const rq = [], pv = [], sv = []; let hasR = false, hasP = false, hasS = false;
    for (const s of samples) {
      let v = s[bn] || [0, 0, 0];
      const r = Array.isArray(v) ? v : (v.r || [0, 0, 0]);
      if (!Array.isArray(v) && v.p) hasP = true;
      if (!Array.isArray(v) && v.s) hasS = true;
      if (Array.isArray(v) || v.r) hasR = true;
      e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R, r[3] || 'XYZ'); q.setFromEuler(e);
      rq.push(q.x, q.y, q.z, q.w);
      const pp = (!Array.isArray(v) && v.p) || [0, 0, 0];
      pv.push(b.position.x + pp[0], b.position.y + pp[1], b.position.z + pp[2]);
      const ss = (!Array.isArray(v) && v.s) || [1, 1, 1];
      sv.push(...(typeof ss === 'number' ? [ss, ss, ss] : ss));
    }
    // keep quaternions on one hemisphere for clean interpolation
    for (let i = 4; i < rq.length; i += 4) {
      if (rq[i] * rq[i - 4] + rq[i + 1] * rq[i - 3] + rq[i + 2] * rq[i - 2] + rq[i + 3] * rq[i - 1] < 0) for (let k = 0; k < 4; k++) rq[i + k] *= -1;
    }
    if (hasR) out.push(new THREE.QuaternionKeyframeTrack(bn + '.quaternion', times, rq));
    if (hasP) out.push(new THREE.VectorKeyframeTrack(bn + '.position', times, pv));
    if (hasS) out.push(new THREE.VectorKeyframeTrack(bn + '.scale', times, sv));
  }
  return new THREE.AnimationClip(name, duration, out);
}

export const ease = {
  inOut: (t) => t * t * (3 - 2 * t),
  out: (t) => 1 - (1 - t) * (1 - t),
  in: (t) => t * t,
  wave: (t) => Math.sin(t * Math.PI * 2),
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// A lofted sheet: rings of horizontal ellipses (sorted top to bottom), each
// { c:[x,y,z], ax, az }, joined into one smooth vertical shape with rounded
// edges r. Good for hair that falls, scarves, tails.
function ell2(x, z, ax, az) {
  const a = x / ax, b = z / az;
  const k0 = Math.hypot(a, b), k1 = Math.hypot(a / ax, b / az);
  return k1 < 1e-9 ? -Math.min(ax, az) : k0 * (k0 - 1) / k1;
}
export const loft = (rings, r = 0.01) => {
  const yTop = rings[0].c[1], yBot = rings[rings.length - 1].c[1];
  let bmin = [1e9, yBot, 1e9], bmax = [-1e9, yTop, -1e9];
  for (const g of rings) { bmin[0] = Math.min(bmin[0], g.c[0] - g.ax); bmax[0] = Math.max(bmax[0], g.c[0] + g.ax); bmin[2] = Math.min(bmin[2], g.c[2] - g.az); bmax[2] = Math.max(bmax[2], g.c[2] + g.az); }
  const bc = bmin.map((v, k) => (v + bmax[k]) / 2);
  return {
    d(p) {
      const y = Math.max(yBot, Math.min(yTop, p[1]));
      let i = 0; while (i < rings.length - 2 && rings[i + 1].c[1] > y) i++;
      const A = rings[i], B = rings[i + 1];
      const t = (A.c[1] - y) / (A.c[1] - B.c[1] || 1);
      const s = t * t * (3 - 2 * t) * 0.5 + t * 0.5;
      const cx = A.c[0] + (B.c[0] - A.c[0]) * s, cz = A.c[2] + (B.c[2] - A.c[2]) * s;
      const ax = A.ax + (B.ax - A.ax) * s, az = A.az + (B.az - A.az) * s;
      const de = ell2(p[0] - cx, p[2] - cz, ax, az) + r;
      const wy = Math.max(yBot - p[1], p[1] - yTop) + r;
      return Math.min(Math.max(de, wy), 0) + Math.hypot(Math.max(de, 0), Math.max(wy, 0)) - r;
    },
    bc, br: Math.hypot(bmax[0] - bmin[0], bmax[1] - bmin[1], bmax[2] - bmin[2]) / 2,
  };
};

// A flat plate: rounded rectangle (corner radius r) in local XY, extruded to
// half-thickness hz, with soft edges e. Good for lenses, signs, tiles.
export const plate = (c, half, r, rot, e = 0.0012) => {
  const R = invRot(rot);
  const rr = Math.min(r, half[0], half[1]);
  return {
    d(p) {
      const q = local(p, c, R);
      const qx = Math.abs(q[0]) - half[0] + rr + e, qy = Math.abs(q[1]) - half[1] + rr + e;
      const d2 = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
      const wz = Math.abs(q[2]) - half[2] + e;
      return Math.min(Math.max(d2, wz), 0) + Math.hypot(Math.max(d2, 0), Math.max(wz, 0)) - e;
    },
    bc: c, br: Math.hypot(...half),
  };
};

// A heart-shaped plate in local XY (point down), about 1.2*s wide and 1.1*s tall, centred on c.
// grow fattens (+) or shrinks (-) the outline; hz is the half-thickness, e the edge softness.
export const heartPlate = (c, s, hz, rot, grow = 0, e = 0.0012) => {
  const R = invRot(rot);
  return {
    d(p) {
      const q = local(p, c, R);
      const x = Math.abs(q[0]) / s, y = q[1] / s + 0.55;
      let d2;
      if (x + y > 1) d2 = Math.hypot(x - 0.25, y - 0.75) - Math.SQRT2 / 4;
      else { const m = 0.5 * Math.max(x + y, 0); d2 = Math.sqrt(Math.min(x * x + (y - 1) * (y - 1), (x - m) * (x - m) + (y - m) * (y - m))) * Math.sign(x - y); }
      d2 = d2 * s - grow + e;
      const wz = Math.abs(q[2]) - hz + e;
      return Math.min(Math.max(d2, wz), 0) + Math.hypot(Math.max(d2, 0), Math.max(wz, 0)) - e;
    },
    bc: c, br: s * 1.2,
  };
};
