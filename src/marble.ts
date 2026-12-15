// SWIRLY MARBLE BELLIES (Luke 2026-12-15: "the bug goo balls look great in the original 2Ds. They never really translated
// well into the game... I think a swirly marble is the look we should be going for"). Meshy's paint of the belly is a muddle
// up close, so the belly is found on the sculpt itself (grown out from its middle over the belly-coloured skin) and drawn in
// the shader as a glassy marble: deep goo, bright goo and pale ribbons swirling slowly through it, seam-free in 3D.
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
/** ?marble = swirly marble bellies (test). ?marble=mask paints the found belly red, to check what was found */
export const MARBLE: false | 'on' | 'mask' = !Q.has('marble') ? false : Q.get('marble') === 'mask' ? 'mask' : 'on';

/** where to start looking for the belly, as a fraction of the bug's half-height below its middle (most sit low and centre) */
const SEED: Record<string, [number, number]> = { puff: [0, -0.45], beetle: [0, -0.3], gobeetle: [0, -0.25], moth: [0, -0.35], grub: [0, -0.4], fuzz: [0, -0.35] };
/** how far the belly colour may stray from the seed's (0..255 RGB distance) and how far out it may grow (bug units) */
const TOL: Record<string, number> = { fuzz: 45, grub: 55 };

/** finds the belly on a freshly loaded sculpt (top = unrotated top group) and gives its mesh an aBelly attribute (0..1, soft
 *  edge). Returns the belly's own colour, a little richer, or null if nothing belly-like was found */
export function findBelly(top: THREE.Object3D, key: string): THREE.Color | null {
  let mesh: THREE.Mesh | undefined; top.traverse((m) => { if (!mesh && (m as THREE.Mesh).isMesh && !m.userData.eye) mesh = m as THREE.Mesh; }); if (!mesh) return null;
  const g = mesh.geometry, pos = g.attributes.position, uv = g.attributes.uv, idx = g.index, mat = mesh.material as THREE.MeshStandardMaterial;
  const img = mat.map?.image as CanvasImageSource & { width: number; height: number } | undefined; if (!img || !uv || !idx) return null;
  top.updateMatrixWorld(true);
  // the seed: straight in from the front, low and centre
  const box = new THREE.Box3().setFromObject(top), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), sd = SEED[key] ?? [0, -0.35];
  const rc = new THREE.Raycaster(new THREE.Vector3(c.x + sd[0] * sz.x * 0.5, c.y + sd[1] * sz.y * 0.5, box.max.z + 5), new THREE.Vector3(0, 0, -1));
  const hit = rc.intersectObject(mesh, false)[0]; if (!hit || !hit.face) return null;
  // the colour at every corner, off the sculpt's own picture
  const S = 512, cv = document.createElement('canvas'); cv.width = S; cv.height = S; const cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(img, 0, 0, S, S);
  const px = cx.getImageData(0, 0, S, S).data, n = pos.count, col = new Float32Array(n * 3), fy = mat.map!.flipY;
  for (let i = 0; i < n; i++) { const x = Math.min(S - 1, Math.max(0, Math.floor(uv.getX(i) * S))), y = Math.min(S - 1, Math.max(0, Math.floor((fy ? 1 - uv.getY(i) : uv.getY(i)) * S))), o = (y * S + x) * 4; col[i * 3] = px[o]; col[i * 3 + 1] = px[o + 1]; col[i * 3 + 2] = px[o + 2]; }
  // corners at the same spot are one (the picture's seams split them), then who touches whom
  const weld = new Int32Array(n), keyOf = new Map<string, number>(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); const k = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`; let w = keyOf.get(k); if (w === undefined) { w = i; keyOf.set(k, i); } weld[i] = w; }
  const nb = new Map<number, Set<number>>(), a = idx.array, link = (p: number, q: number) => { let s = nb.get(p); if (!s) nb.set(p, s = new Set()); s.add(q); };
  for (let t = 0; t + 2 < a.length; t += 3) { const p = weld[a[t]], q = weld[a[t + 1]], r = weld[a[t + 2]]; link(p, q); link(q, p); link(q, r); link(r, q); link(r, p); link(p, r); }
  // grow from the seed over skin of the belly's colour, staying in a ball round it
  const seed = weld[hit.face.a], tol = TOL[key] ?? 70, sp = new THREE.Vector3().fromBufferAttribute(pos, seed);
  const k = new THREE.Vector3().setFromMatrixScale(mesh.matrixWorld).x, maxR = (sz.y * 0.36) / k;
  const mean = [col[seed * 3], col[seed * 3 + 1], col[seed * 3 + 2]]; let cnt = 1;
  const inB = new Uint8Array(n); inB[seed] = 1; const stack = [seed];
  while (stack.length) {
    const p = stack.pop()!; for (const q of nb.get(p) ?? []) {
      if (inB[q]) continue; v.fromBufferAttribute(pos, q); if (v.distanceTo(sp) > maxR) continue;
      const d = Math.hypot(col[q * 3] - mean[0], col[q * 3 + 1] - mean[1], col[q * 3 + 2] - mean[2]); if (d > tol) continue;
      inB[q] = 1; stack.push(q); if (cnt < 400) { for (let j = 0; j < 3; j++) mean[j] = (mean[j] * cnt + col[q * 3 + j]) / (cnt + 1); cnt++; }
    }
  }
  // soft edge: a few passes of each corner taking its neighbours' average, then share it back to every copy of the corner
  let f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = inB[weld[i]];
  for (let pass = 0; pass < 3; pass++) { const nf = new Float32Array(n); for (let i = 0; i < n; i++) { if (weld[i] !== i) continue; const s = nb.get(i); let sum = f[i], m = 1; if (s) for (const q of s) { sum += f[q]; m++; } nf[i] = sum / m; } f = nf; }
  const out = new Float32Array(n); let got = 0; for (let i = 0; i < n; i++) { out[i] = Math.min(1, f[weld[i]] * 1.6); if (out[i] > 0.5) got++; }
  if (got < 30) return null;
  g.setAttribute('aBelly', new THREE.BufferAttribute(out, 1));
  const cc = new THREE.Color().setRGB(mean[0] / 255, mean[1] / 255, mean[2] / 255, THREE.SRGBColorSpace), hsl = { h: 0, s: 0, l: 0 }; cc.getHSL(hsl);
  return cc.setHSL(hsl.h, Math.max(0.75, Math.min(1, hsl.s * 1.2)), THREE.MathUtils.clamp(hsl.l * 0.8, 0.28, 0.42));
}

export const MARBLE_V_DECL = 'attribute float aBelly; varying float vBelly;\n';
export const MARBLE_V = 'vBelly = aBelly;\n';
export const MARBLE_F_DECL = 'uniform vec3 uMarble; uniform float uMarbleOn; varying float vBelly; float gMarb = 0.0;\n' + `
float mN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float n000 = fract(sin(dot(i, vec3(127.1, 311.7, 74.7))) * 43758.5453), n100 = fract(sin(dot(i + vec3(1, 0, 0), vec3(127.1, 311.7, 74.7))) * 43758.5453),
        n010 = fract(sin(dot(i + vec3(0, 1, 0), vec3(127.1, 311.7, 74.7))) * 43758.5453), n110 = fract(sin(dot(i + vec3(1, 1, 0), vec3(127.1, 311.7, 74.7))) * 43758.5453),
        n001 = fract(sin(dot(i + vec3(0, 0, 1), vec3(127.1, 311.7, 74.7))) * 43758.5453), n101 = fract(sin(dot(i + vec3(1, 0, 1), vec3(127.1, 311.7, 74.7))) * 43758.5453),
        n011 = fract(sin(dot(i + vec3(0, 1, 1), vec3(127.1, 311.7, 74.7))) * 43758.5453), n111 = fract(sin(dot(i + vec3(1, 1, 1), vec3(127.1, 311.7, 74.7))) * 43758.5453);
  return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z); }
float mF(vec3 p) { return mN(p) * 0.55 + mN(p * 2.03 + 7.1) * 0.3 + mN(p * 4.1 + 3.3) * 0.15; }
`;
/** the marble itself: two layers of warped swirl, deep and bright goo with pale ribbons, turning slowly */
export const MARBLE_COL = `
if (uMarbleOn > 0.5 && vBelly > 0.01) {
  vec3 mp = vOP * 2.6 + vec3(0.0, uGT2 * 0.05, uGT2 * 0.035);
  vec3 w = vec3(mF(mp + vec3(1.7, 9.2, 0.3)), mF(mp + vec3(8.3, 2.8, 5.1)), mF(mp + vec3(4.4, 6.6, 1.9)));
  vec3 w2 = vec3(mF(mp * 1.7 + w * 3.0 + 2.1), mF(mp * 1.7 + w * 3.0 + 6.7), 0.0);
  float sw = mF(mp + w * 2.6 + vec3(w2.xy, 0.0) * 1.4);
  float band = 0.5 + 0.5 * sin(sw * 24.0 + mp.y * 2.0);
  float band2 = 0.5 + 0.5 * sin(sw * 11.0 - mp.x * 1.3 + 1.7);
  float rib = smoothstep(0.9, 0.985, band);                 // thin pale ribbons
  float glow = smoothstep(0.55, 0.95, band2);              // wide bright goo streams
  vec3 deep = uMarble * 0.14, mid = uMarble * 0.85, hot = mix(uMarble, vec3(1.0), 0.12) * 1.15, pale = mix(uMarble, vec3(1.0, 0.98, 0.95), 0.6);
  vec3 mc = mix(deep, mid, smoothstep(0.1, 0.8, band2)); mc = mix(mc, hot, glow * 0.6); mc = mix(mc, pale, rib * 0.7);
  float mb = smoothstep(0.0, 1.0, vBelly);
  diffuseColor.rgb = mix(diffuseColor.rgb, uMarbleOn > 1.5 ? vec3(1.0, 0.0, 0.0) : mc, mb);
  gMarb = mb * (0.1 + 0.45 * glow + 0.4 * rib);
}
`;
export const MARBLE_ROUGH = 'roughnessFactor = mix(roughnessFactor, 0.12, gMarb > 0.0 ? smoothstep(0.0, 1.0, vBelly) : 0.0);\n';
export const MARBLE_EM = 'totalEmissiveRadiance += mix(uMarble, vec3(1.0), 0.3) * gMarb * 0.45;\n';
/** a glassy marble wants a hard bright window highlight on top of the swirl */
export const MARBLE_WET = `
if (gMarb > 0.0) { vec3 mN2 = normalize(normal), mV = normalize(vViewPosition); float hs = pow(max(dot(mN2, normalize(normalize(vec3(-0.5, 0.8, 0.6)) + mV)), 0.0), 140.0);
  float mbb = smoothstep(0.0, 1.0, vBelly), fr = 1.0 - max(dot(mN2, mV), 0.0);
  outgoingLight *= 1.0 - mbb * 0.5 * fr;   // a glass ball: darker round its edge, so it looks deep
  outgoingLight += vec3(1.0) * hs * 1.8 * mbb + mix(uMarble, vec3(1.0), 0.6) * pow(fr, 4.0) * 0.5 * mbb; }
`;

/** the marble on its own, for a ball laid over a belly (a toy bug without a found belly): col = the goo colour.
 *  Animate with mat.userData.tick(dt) each frame */
export function marbleMat(col: THREE.ColorRepresentation) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const u = { uMarble: { value: new THREE.Color(col) }, uMarbleOn: { value: 1 }, uGT2: { value: Math.random() * 9 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vOP; varying float vBelly;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vBelly = 1.0;');
    sh.fragmentShader = 'uniform float uGT2; varying vec3 vOP;\n' + MARBLE_F_DECL + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + MARBLE_COL).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + MARBLE_ROUGH).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + MARBLE_EM).replace('#include <opaque_fragment>', MARBLE_WET + '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'marbleBall';
  m.userData.tick = (dt: number) => { u.uGT2.value += dt; };
  return m;
}
