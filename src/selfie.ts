// BIG LIPS BOBBLEHEAD TEST (2026-12-22, selfie.html). A photo of a face becomes a bobblehead with huge pouty lips that can
// smooch the glass. Everything runs on the phone: the photo is never uploaded. Once the head is built, the photo and
// the face measurements are thrown away; the bobblehead keeps only its painted face (a crop of the head) and its shape.
// Face points: MediaPipe Face Landmarker (478 points). Hair/skin/shirt: MediaPipe selfie multiclass segmenter.
import * as THREE from 'three';
import { FaceLandmarker, FilesetResolver, ImageSegmenter, type NormalizedLandmark } from '@mediapipe/tasks-vision';

const Q = new URLSearchParams(location.search);
const BASE = new URL('selfie/', location.href).href.replace(/[?#].*$/, '');
const canvas = document.getElementById('c') as HTMLCanvasElement;
const busy = document.getElementById('busy') as HTMLDivElement;
const note = document.getElementById('note') as HTMLDivElement;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: Q.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color('#f3ead8');
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
const rig = new THREE.Group(); scene.add(rig);           // the whole toy (turned by dragging)
const headPivot = new THREE.Group(); rig.add(headPivot); // the bobble spring sits at the neck
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- shading: one soft matte light for everything (Luke dislikes bright and shiny) ----------
const LIGHT = new THREE.Vector3(-0.35, 0.55, 0.75).normalize();
const VS = /* glsl */`
  attribute float edge; attribute float lip; attribute float squish;
  varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying float vEdge; varying float vLip; varying float vSq; varying vec3 vLocal;
  void main(){
    vUv = uv; vEdge = edge; vLip = lip; vSq = squish; vLocal = position;
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position,1.0); vP = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const LIGHTING = /* glsl */`
  uniform vec3 uL;
  uniform vec4 pRoll;  // cos, sin, face width px, -
  uniform vec4 pOrg;   // ox, oy (photo px of the nose), crop x0, crop y0
  uniform vec2 pSize;  // crop w, h
  vec2 photoUV(vec2 h){ // head space (face 1 wide, roll undone) -> crop uv
    float a = h.x*pRoll.x - h.y*pRoll.y, b = h.x*pRoll.y + h.y*pRoll.x;
    return vec2((a*pRoll.z + pOrg.x - pOrg.z)/pSize.x, 1.0 - ((-b*pRoll.z + pOrg.y) - pOrg.w)/pSize.y);
  }
  vec3 shade(vec3 c, vec3 n, vec3 p, float gloss){
    vec3 l = normalize((viewMatrix * vec4(uL,0.0)).xyz);
    float d = max(dot(n,l),0.0);
    vec3 v = normalize(-p);
    float s = pow(max(dot(reflect(-l,n),v),0.0), 28.0) * gloss;
    return c * (0.68 + 0.42*d) + vec3(s);
  }`;
function faceMat(photo: THREE.Texture, skin: THREE.Color) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: photo }, skin: { value: skin }, uL: { value: LIGHT }, ...PROJ },
    vertexShader: VS,
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform vec3 skin; ${LIGHTING}
      varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying float vEdge; varying float vLip; varying float vSq;
      void main(){
        vec3 c = texture2D(map, vUv).rgb;
        c = mix(c, skin, 0.0*vEdge);
        float g = dot(c, vec3(0.299,0.587,0.114));
        vec3 lipc = mix(vec3(g), c, 1.55) * vec3(1.1, 0.93, 0.98);   // richer, pinker lips
        c = mix(c, lipc, vLip);
        c = mix(c, c*1.18 + vec3(0.05,0.03,0.03), vSq);              // pressed on the glass = paler
        vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
        gl_FragColor = vec4(shade(c, n, vP, 0.55*vLip), 1.0);         // wet lips shine (Mom's "wet your lips")
        #include <colorspace_fragment>
      }`,
  });
}
function plainMat(col: THREE.Color | null, skullPhoto?: { map: THREE.Texture; mask: THREE.Texture; s: THREE.Vector3; c: THREE.Vector3 }) {
  return new THREE.ShaderMaterial({
    uniforms: { col: { value: col ?? new THREE.Color(1, 1, 1) }, uL: { value: LIGHT }, ...PROJ,
      map: { value: skullPhoto?.map ?? null }, mask: { value: skullPhoto?.mask ?? null }, hs: { value: skullPhoto?.s ?? new THREE.Vector3() }, hcen: { value: skullPhoto?.c ?? new THREE.Vector3() } },
    vertexShader: VS.replace('attribute float edge;', 'attribute float edge; attribute vec3 color; varying vec3 vCol;').replace('vUv = uv;', 'vUv = uv; vCol = color;'),
    vertexColors: false,
    defines: { ...(col ? {} : { VCOL: 1 }), ...(skullPhoto ? { PHOTO: 1 } : {}) },
    fragmentShader: /* glsl */`
      uniform vec3 col; uniform sampler2D map; uniform sampler2D mask; uniform vec3 hs; uniform vec3 hcen; ${LIGHTING}
      varying vec3 vN; varying vec3 vP; varying vec3 vCol; varying vec3 vLocal;
      void main(){
        #ifdef VCOL
        vec3 c = vCol;
        #else
        vec3 c = col;
        #endif
        #ifdef PHOTO
        vec2 uv = photoUV(vLocal.xy*hs.xy + hcen.xy);
        float inside = step(0.0, uv.x)*step(uv.x, 1.0)*step(0.0, uv.y)*step(uv.y, 1.0);
        vec4 m = texture2D(mask, uv);
        float use = smoothstep(0.35, 0.75, vLocal.z) * inside * clamp(m.r + m.g, 0.0, 1.0);
        c = mix(c, texture2D(map, uv).rgb, use);
        #endif
        gl_FragColor = vec4(shade(c, normalize(vN), vP, 0.0), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
// hair: the photo's own hair, projected from the front onto a shell around the head; the back is the hair colour
function hairMat(photo: THREE.Texture, mask: THREE.Texture, hair: THREE.Color, s: THREE.Vector3, cen: THREE.Vector3, backTop: number) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: photo }, mask: { value: mask }, hair: { value: hair }, hs: { value: s }, hcen: { value: cen }, backTop: { value: backTop }, uL: { value: LIGHT }, ...PROJ },
    vertexShader: VS,
    side: THREE.DoubleSide,
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform sampler2D mask; uniform vec3 hair; uniform vec3 hs; uniform vec3 hcen; uniform float backTop; ${LIGHTING}
      varying vec3 vN; varying vec3 vP; varying vec3 vLocal;
      void main(){
        vec2 uv = photoUV(vLocal.xy*hs.xy + hcen.xy);
        float inside = step(0.0, uv.x)*step(uv.x, 1.0)*step(0.0, uv.y)*step(uv.y, 1.0);
        float a = texture2D(mask, uv).r * inside;
        float front = smoothstep(-0.25, 0.35, vLocal.z);                       // vLocal.z: shell space, + toward the camera
        float back = 1.0 - front;
        a = max(a, back * step(backTop, vLocal.y));                             // the back of the skull is always hair
        if (a < 0.5) discard;
        vec3 c = mix(hair, texture2D(map, uv).rgb, front * inside);
        vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
        gl_FragColor = vec4(shade(c, n, vP, 0.0), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

const PROJ = { pRoll: { value: new THREE.Vector4() }, pOrg: { value: new THREE.Vector4() }, pSize: { value: new THREE.Vector2() } };
// ---------- MediaPipe, loaded from this site (no outside servers) ----------
let face: FaceLandmarker | null = null, seg: ImageSegmenter | null = null;
async function tools() {
  if (face && seg) return;
  const fs = await FilesetResolver.forVisionTasks(BASE + 'wasm');
  face = await FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: BASE + 'face_landmarker.task', delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 1 });
  seg = await ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: BASE + 'selfie_multiclass.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: false });
}

// triangles of the face mesh, worked out once from MediaPipe's edge list (every 3 points that join up)
let TRIS: number[] | null = null;
function tris(): number[] {
  if (TRIS) return TRIS;
  const adj: Set<number>[] = Array.from({ length: 478 }, () => new Set());
  for (const e of FaceLandmarker.FACE_LANDMARKS_TESSELATION) { adj[e.start].add(e.end); adj[e.end].add(e.start); }
  const out: number[] = [];
  for (let a = 0; a < 468; a++) for (const b of adj[a]) if (b > a) for (const c of adj[b]) if (c > b && adj[a].has(c)) out.push(a, b, c);
  return (TRIS = out);
}
const idx = (cs: { start: number; end: number }[]) => [...new Set(cs.flatMap((c) => [c.start, c.end]))];

// ---------- the character ----------
type Built = {
  base: Float32Array; geo: THREE.BufferGeometry; mc: THREE.Vector2; mcz: number; mouthW: number; lipZ: number;
};
let built: Built | null = null;
let lipScale = Q.has('lips') ? +Q.get('lips')! : 1.9, smooch = Q.get('view') === 'smooch';
// the window: faint blue with two shine streaks, so it reads as glass
const glassTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(200,228,255,0.22)'; g.fillRect(0, 0, 256, 256);
  g.save(); g.translate(128, 128); g.rotate(-0.6);
  for (const [x, w, a] of [[-70, 26, 0.55], [-30, 9, 0.45], [60, 14, 0.3]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x, -200, w, 400); }
  g.restore(); g.strokeStyle = 'rgba(120,150,170,0.6)'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 250);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false }));
glass.visible = false;

function avg(px: Uint8ClampedArray, cat: Uint8Array, want: number, step = 3) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < cat.length; i += step) if (cat[i] === want) { r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2]; n++; }
  return n ? { c: new THREE.Color().setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace), n } : { c: null, n: 0 };
}

async function make(src: CanvasImageSource & { width: number; height: number }) {
  busy.style.display = 'grid';
  await new Promise((r) => setTimeout(r, 30));
  await tools();
  // the photo, at most 1024 on its long side
  const k = Math.min(1, 1024 / Math.max(src.width, src.height));
  const W = Math.round(src.width * k), H = Math.round(src.height * k);
  let work: HTMLCanvasElement | null = document.createElement('canvas'); work.width = W; work.height = H;
  const wx = work.getContext('2d', { willReadFrequently: true })!; wx.drawImage(src, 0, 0, W, H);
  const fr = face!.detect(work);
  if (!fr.faceLandmarks.length) { busy.style.display = 'none'; note.innerHTML = '<b>No face found</b>Try again facing the camera, in good light.'; return; }
  let lm: NormalizedLandmark[] | null = fr.faceLandmarks[0];
  let cat: Uint8Array | null = null;
  await new Promise<void>((res) => seg!.segment(work!, (r) => {
    const m = r.categoryMask!; const raw = m.getAsUint8Array();
    // the mask can come back at another size: sample it at the photo's size
    cat = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cat[y * W + x] = raw[Math.floor(y * m.height / H) * m.width + Math.floor(x * m.width / W)];
    m.close(); res();
  }));
  let px: Uint8ClampedArray | null = wx.getImageData(0, 0, W, H).data;

  // world units: the face is 1 wide, nose tip at the origin, +y up, +z toward the camera
  const P = (i: number) => lm![i];
  const fw = Math.hypot((P(454).x - P(234).x) * W, (P(454).y - P(234).y) * H);
  const ox = P(1).x * W, oy = P(1).y * H, oz = P(1).z * W;
  const wxp = (x: number) => (x * W - ox) / fw, wyp = (y: number) => -(y * H - oy) / fw, wzp = (z: number) => -(z * W - oz) / fw;
  // a straight-on head: undo the roll so the eyes are level
  const roll = Math.atan2(wyp(P(263).y) - wyp(P(33).y), wxp(P(263).x) - wxp(P(33).x));
  const cr = Math.cos(-roll), sr = Math.sin(-roll);
  const N = 478, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const x = wxp(P(i).x), y = wyp(P(i).y);
    pos[i * 3] = x * cr - y * sr; pos[i * 3 + 1] = x * sr + y * cr; pos[i * 3 + 2] = wzp(P(i).z);
  }
  const X = (i: number) => pos[i * 3], Y = (i: number) => pos[i * 3 + 1], Z = (i: number) => pos[i * 3 + 2];

  // colours from the segmenter: 1 hair, 3 face skin, 4 clothes
  const skinA = avg(px, cat!, 3), hairA = avg(px, cat!, 1), shirtA = avg(px, cat!, 4);
  const skin = skinA.c ?? new THREE.Color('#e0b08f');
  const bald = hairA.n < skinA.n * 0.08;
  const hair = bald ? skin.clone() : hairA.c!;
  const shirt = shirtA.c ?? new THREE.Color('#c0392b');

  // keep only the head of the photo (crop around the face and hair), then the photo itself is dropped
  let hx0 = W, hx1 = 0, hy0 = H, hy1 = 0;
  for (let i = 0; i < N; i++) { const x = P(i).x * W, y = P(i).y * H; hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); hy0 = Math.min(hy0, y); hy1 = Math.max(hy1, y); }
  const fpx = hx1 - hx0;
  // hair box (in photo pixels), limited to near the head
  let ax0 = hx0 - fpx * 0.25, ax1 = hx1 + fpx * 0.25, ay0 = Math.max(0, hy0 - fpx * 0.9), ay1 = Math.min(H, hy1 + fpx * 0.9);
  ax0 = Math.max(0, ax0); ax1 = Math.min(W, ax1);
  let bx0 = hx0, bx1 = hx1, by0 = hy0, by1 = hy1;
  for (let y = Math.floor(ay0); y < ay1; y += 2) for (let x = Math.floor(ax0); x < ax1; x += 2) if (cat![y * W + x] === 1) {
    bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y);
  }
  const cx0 = Math.floor(Math.min(bx0, hx0) - 4), cy0 = Math.floor(Math.min(by0, hy0) - 4);
  const cw = Math.ceil(Math.max(bx1, hx1) + 4) - cx0, ch = Math.ceil(Math.max(by1, hy1) + 4) - cy0;
  const crop = document.createElement('canvas'); crop.width = cw; crop.height = ch;
  crop.getContext('2d')!.drawImage(work, cx0, cy0, cw, ch, 0, 0, cw, ch);
  const mcan = document.createElement('canvas'); mcan.width = cw; mcan.height = ch;
  const mctx = mcan.getContext('2d')!; const mid = mctx.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const sx = x + cx0, sy = y + cy0; const k2 = sx >= 0 && sy >= 0 && sx < W && sy < H ? cat![sy * W + sx] : 0;
    const o = (y * cw + x) * 4; mid.data[o] = k2 === 1 ? 255 : 0; mid.data[o + 1] = k2 === 3 ? 255 : 0; mid.data[o + 2] = 0; mid.data[o + 3] = 255;
  }
  mctx.putImageData(mid, 0, 0);
  const sm = document.createElement('canvas'); sm.width = cw; sm.height = ch;
  const smx = sm.getContext('2d')!; smx.filter = `blur(${Math.max(1, fpx * 0.006)}px)`; smx.drawImage(mcan, 0, 0);
  const photoTex = new THREE.CanvasTexture(crop); photoTex.colorSpace = THREE.SRGBColorSpace;
  const maskTex = new THREE.CanvasTexture(sm);
  PROJ.pRoll.value.set(Math.cos(roll), Math.sin(roll), fw, 0); PROJ.pOrg.value.set(ox, oy, cx0, cy0); PROJ.pSize.value.set(cw, ch);
  // photo pixel -> crop uv
  const U = (i: number) => (P(i).x * W - cx0) / cw, V = (i: number) => 1 - (P(i).y * H - cy0) / ch;

  // ---------- face mask ----------
  const T = tris().slice();
  // face the camera
  for (let t = 0; t < T.length; t += 3) {
    const [a, b, c] = [T[t], T[t + 1], T[t + 2]];
    const cz = (X(b) - X(a)) * (Y(c) - Y(a)) - (Y(b) - Y(a)) * (X(c) - X(a));
    if (cz < 0) { T[t + 1] = c; T[t + 2] = b; }
  }
  const lipIdx = idx(FaceLandmarker.FACE_LANDMARKS_LIPS);
  const inner = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
  const innerSet = new Set(inner);
  // the mouth hole (if the mesh leaves one) shows the teeth from the photo
  if (!T.some((_, t) => t % 3 === 0 && innerSet.has(T[t]) && innerSet.has(T[t + 1]) && innerSet.has(T[t + 2]))) {
    for (let i = 0; i < inner.length; i++) {
      const a = 13, b = inner[i], c = inner[(i + 1) % inner.length];
      if (b === a || c === a) continue;
      const cz = (X(b) - X(a)) * (Y(c) - Y(a)) - (Y(b) - Y(a)) * (X(c) - X(a));
      T.push(...(cz < 0 ? [a, c, b] : [a, b, c]));
    }
  }
  // eye holes: fan from the iris centre (468 / 473), set at the lids' depth
  const ring = (cs: { start: number; end: number }[]) => {
    const nx = new Map<number, number[]>(); for (const c of cs) { (nx.get(c.start) ?? nx.set(c.start, []).get(c.start)!).push(c.end); (nx.get(c.end) ?? nx.set(c.end, []).get(c.end)!).push(c.start); }
    const out = [cs[0].start]; let prev = -1;
    while (out.length < nx.size) { const cur = out[out.length - 1]; const nxt = nx.get(cur)!.find((v) => v !== prev && !out.includes(v)); if (nxt === undefined) break; prev = cur; out.push(nxt); }
    return out;
  };
  for (const [cs, ctr] of [[FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE, 468], [FaceLandmarker.FACE_LANDMARKS_LEFT_EYE, 473]] as const) {
    const r = ring(cs), rs = new Set(r);
    if (T.some((_, t) => t % 3 === 0 && rs.has(T[t]) && rs.has(T[t + 1]) && rs.has(T[t + 2]))) continue;
    let zz = 0; r.forEach((i) => (zz += Z(i))); pos[ctr * 3 + 2] = zz / r.length;
    for (let i = 0; i < r.length; i++) {
      const a = ctr, b = r[i], c = r[(i + 1) % r.length];
      const cz = (X(b) - X(a)) * (Y(c) - Y(a)) - (Y(b) - Y(a)) * (X(c) - X(a));
      T.push(...(cz < 0 ? [a, c, b] : [a, b, c]));
    }
  }
  const oval = idx(FaceLandmarker.FACE_LANDMARKS_FACE_OVAL);
  const adj: number[][] = Array.from({ length: N }, () => []);
  for (let t = 0; t < T.length; t += 3) for (let j = 0; j < 3; j++) { adj[T[t + j]].push(T[t + (j + 1) % 3]); }
  const hops = new Array(N).fill(99); const qq = [...oval]; oval.forEach((i) => (hops[i] = 0));
  while (qq.length) { const i = qq.shift()!; for (const j of adj[i]) if (hops[j] > hops[i] + 1) { hops[j] = hops[i] + 1; qq.push(j); } }
  const edge = new Float32Array(N), lip = new Float32Array(N), uv = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { edge[i] = Math.max(0, 1 - hops[i] / 2.5); uv[i * 2] = U(i); uv[i * 2 + 1] = V(i); }
  lipIdx.forEach((i) => (lip[i] = innerSet.has(i) ? 0.6 : 1));

  // ---------- the head behind the mask ----------
  const yF = Y(10), yC = Y(152), yT = yF + 0.42;
  const hc = new THREE.Vector3((X(234) + X(454)) / 2, (yT + yC) / 2 + 0.02, 0);
  const hr = new THREE.Vector3(0.57, (yT - yC) / 2 * 1.03, 0.64);
  let sumZ = 0;
  const surf = (x: number, y: number) => Math.sqrt(Math.max(0.04, 1 - ((x - hc.x) / hr.x) ** 2 - ((y - hc.y) / hr.y) ** 2));
  oval.forEach((i) => (sumZ += Z(i) - hr.z * surf(X(i), Y(i))));
  hc.z = sumZ / oval.length;
  for (let i = 0; i < N; i++) {
    const zs = hc.z + hr.z * surf(X(i), Y(i));
    if (edge[i] > 0) pos[i * 3 + 2] = THREE.MathUtils.lerp(Z(i), zs - 0.01, edge[i]);
    pos[i * 3 + 2] = Math.max(Z(i), zs + 0.004 * (1 - edge[i]));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('edge', new THREE.BufferAttribute(edge, 1));
  geo.setAttribute('lip', new THREE.BufferAttribute(lip, 1));
  geo.setAttribute('squish', new THREE.BufferAttribute(new Float32Array(N), 1));
  geo.setIndex(T);
  const mc = new THREE.Vector2((X(13) + X(14)) / 2, (Y(13) + Y(14)) / 2);
  const mouthW = Math.hypot(X(291) - X(61), Y(291) - Y(61));
  let lipZ = -9; lipIdx.forEach((i) => (lipZ = Math.max(lipZ, Z(i))));

  // ---------- build the toy ----------
  for (const o of [...headPivot.children, ...rig.children]) if (o !== headPivot && o !== glass) { o.parent!.remove(o); disposeDeep(o); }
  const headGroup = new THREE.Group(); headPivot.add(headGroup);
  const neckY = yC - 0.05;
  headGroup.position.set(-hc.x, -neckY, -hc.z); // neck (bobble spring) at the pivot

  const faceMesh = new THREE.Mesh(geo, faceMat(photoTex, skin)); headGroup.add(faceMesh);

  // skull: skin below the hairline, hair on top and round the back
  const sk = new THREE.SphereGeometry(1, 64, 48); const skc = new Float32Array(sk.attributes.position.count * 3);
  const sp = sk.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const wy = hc.y + y * hr.y;
    const top = THREE.MathUtils.smoothstep(wy, yF - 0.08, yF + 0.04);
    const backTop = (1 - THREE.MathUtils.smoothstep(z, 0.1, 0.55)) * THREE.MathUtils.smoothstep(wy, hc.y - 0.3, hc.y - 0.1);
    const h = bald ? 0 : Math.max(top, backTop);
    const c = skin.clone().lerp(hair, h);
    skc[i * 3] = c.r; skc[i * 3 + 1] = c.g; skc[i * 3 + 2] = c.b; void x;
  }
  sk.setAttribute('color', new THREE.BufferAttribute(skc, 3));
  sk.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(sp.count), 1));
  sk.setAttribute('lip', new THREE.BufferAttribute(new Float32Array(sp.count), 1));
  sk.setAttribute('squish', new THREE.BufferAttribute(new Float32Array(sp.count), 1));
  const skull = new THREE.Mesh(sk, plainMat(null, { map: photoTex, mask: maskTex, s: hr, c: hc })); skull.scale.copy(hr); skull.position.copy(hc); headGroup.add(skull);
  // ears
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), plainMat(skin.clone().multiplyScalar(0.95)));
    e.scale.set(0.07, 0.15, 0.1); e.position.set(hc.x + s * hr.x * 0.98, (Y(234) + Y(454)) / 2 - 0.05, hc.z + 0.02); headGroup.add(e);
  }

  // hair shell, sized to the hair in the photo
  if (!bald) {
    const toW = (x: number, y: number) => { const a = (x - ox) / fw, b = -(y - oy) / fw; return [a * cr - b * sr, a * sr + b * cr]; };
    const [hbx0] = toW(bx0, (by0 + by1) / 2), [hbx1] = toW(bx1, (by0 + by1) / 2);
    const [, hTop] = toW((bx0 + bx1) / 2, by0), [, hLow] = toW((bx0 + bx1) / 2, by1);
    const top = Math.max(yT + 0.06, hTop + 0.02), bot = Math.min(yC + 0.25, hLow - 0.02);
    const sc = new THREE.Vector3(Math.max(hr.x * 1.13, (hbx1 - hbx0) / 2 * 1.04), (top - bot) / 2, hr.z * 1.12);
    const hcx = Math.abs((hbx0 + hbx1) / 2 - hc.x) < 0.15 ? (hbx0 + hbx1) / 2 : hc.x;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 54), undefined);
    for (const n of ['edge', 'lip', 'squish']) shell.geometry.setAttribute(n, new THREE.BufferAttribute(new Float32Array(shell.geometry.attributes.position.count), 1));
    // shell space -> crop uv (the shell has no roll, the photo does: fine for small tilts)
    const sx = sc.x, sy = sc.y, scx = hcx, scy = (top + bot) / 2;
    // local -> world: x*sx+scx ; world -> photo px: undo roll then *fw + o
    void sx;
    shell.material = hairMat(photoTex, maskTex, hair, sc, new THREE.Vector3(scx, scy, 0), (yF - 0.1 - scy) / sy);
    shell.scale.copy(sc); shell.position.set(hcx, scy, hc.z - 0.02); headGroup.add(shell);
  }

  // tiny body: shirt, arms, jeans, shoes
  const body = new THREE.Group(); rig.add(body);
  const part = (g: THREE.BufferGeometry, c: THREE.Color, p: [number, number, number], s: [number, number, number] = [1, 1, 1]) => {
    for (const n of ['edge', 'lip', 'squish']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    const m = new THREE.Mesh(g, plainMat(c)); m.position.set(...p); m.scale.set(...s); body.add(m); return m;
  };
  part(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 20), skin, [0, -0.04, 0]);
  part(new THREE.CapsuleGeometry(0.27, 0.22, 8, 24), shirt, [0, -0.38, 0], [1, 1, 0.78]);
  for (const s of [-1, 1]) {
    const a = part(new THREE.CapsuleGeometry(0.075, 0.28, 6, 16), shirt, [s * 0.33, -0.36, 0.02]); a.rotation.z = s * 0.35;
    part(new THREE.SphereGeometry(0.075, 16, 12), skin, [s * 0.4, -0.55, 0.04]);
    part(new THREE.CapsuleGeometry(0.1, 0.24, 6, 16), new THREE.Color('#3c5a86'), [s * 0.12, -0.83, 0]);
    part(new THREE.SphereGeometry(1, 16, 12), new THREE.Color('#40332b'), [s * 0.13, -1.04, 0.06], [0.11, 0.07, 0.16]);
  }
  headPivot.position.set(0, 0.02, 0);
  headPivot.scale.setScalar(1);
  rig.add(glass);

  built = { base: pos, geo, mc, mcz: hc.z, mouthW, lipZ };
  pose();

  // THE FORGETTING: the photo, the face points and the hair map go now. Only the head crop (its paint) stays.
  wx.clearRect(0, 0, W, H); work.width = work.height = 0; work = null; px = null; lm = null; cat = null;
  mctx.clearRect(0, 0, cw, ch); mcan.width = mcan.height = 0;
  busy.style.display = 'none';
  note.innerHTML = '<b>Your bobblehead</b>Photo deleted. Drag to spin, tap the buttons to smooch.';
  (window as any).__ready = true;
}
function disposeDeep(o: THREE.Object3D) { o.traverse((m: any) => { m.geometry?.dispose?.(); m.material?.dispose?.(); }); }

// lips: grow around the mouth, pout forward; on the glass they flatten and spread
function pose() {
  if (!built) return;
  const { base, geo, mc, mouthW } = built;
  const p = geo.attributes.position as THREE.BufferAttribute, sq = geo.attributes.squish as THREE.BufferAttribute;
  const L = lipScale, n = p.count;
  const out = new Float32Array(base);
  let maxZ = -9, noseZ = -9; const ws = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = base[i * 3], y = base[i * 3 + 1];
    const dx = (x - mc.x) / (mouthW * 0.58), dy = (y - mc.y) / (mouthW * 0.36);
    const d = Math.hypot(dx, dy);
    const w = 1 - THREE.MathUtils.smoothstep(d, 0.75, 1.6);
    const s = 1 + (L - 1) * w;
    out[i * 3] = mc.x + (x - mc.x) * s;
    out[i * 3 + 1] = mc.y + (y - mc.y) * s * (1 + 0.12 * (L - 1) * w);
    out[i * 3 + 2] = base[i * 3 + 2] + (L - 1) * w * w * mouthW * 0.38 + (smooch ? w * w * mouthW * 0.25 : 0);
    ws[i] = w; if (w > 0.5) maxZ = Math.max(maxZ, out[i * 3 + 2]); else if (w < 0.05) noseZ = Math.max(noseZ, out[i * 3 + 2]);
  }
  sq.array.fill(0);
  glass.visible = smooch;
  if (smooch) {
    const g = Math.max(maxZ - mouthW * 0.22, noseZ + 0.03); // the glass sits just behind the front of the lips: they press flat on it
    for (let i = 0; i < n; i++) {
      const ex = out[i * 3 + 2] - g;
      if (ex > 0 && ws[i] > 0.05) {
        const s = 1 + ex * 2.6 / mouthW;
        out[i * 3] = mc.x + (out[i * 3] - mc.x) * s; out[i * 3 + 1] = mc.y + (out[i * 3 + 1] - mc.y) * s;
        out[i * 3 + 2] = g; (sq.array as Float32Array)[i] = Math.min(1, ex / (mouthW * 0.15));
      }
    }
    // glass in rig space: head is under the pivot, offset by the head group
    const hg = headPivot.children[0];
    glass.position.set(0, hg.position.y + mc.y + 0.02, hg.position.z + g + 0.002);
  }
  p.array.set(out); p.needsUpdate = true; sq.needsUpdate = true;
  geo.computeVertexNormals(); geo.computeBoundingSphere();
}

// ---------- view, drag to spin, bobble ----------
let yaw = Q.get('view') === 'side' ? 0.75 : Q.get('view') === 'three' ? 0.42 : 0, drag = -1, spin = 0;
canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; });
addEventListener('pointermove', (e) => { if (drag >= 0) { yaw += (e.clientX - drag) * 0.01; spin = (e.clientX - drag) * 0.004; drag = e.clientX; } });
addEventListener('pointerup', () => { drag = -1; });
let t = 0, last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  const still = Q.has('shot');
  rig.rotation.y = yaw;
  const bob = still ? 0 : 1;
  headPivot.rotation.z = bob * (Math.sin(t * 5.2) * 0.05 + spin * Math.sin(t * 9) * 3) * (smooch ? 0.3 : 1);
  headPivot.rotation.x = bob * Math.sin(t * 4.1 + 1) * 0.035 * (smooch ? 0.3 : 1);
  spin *= 0.95;
  const portrait = camera.aspect < 1;
  const dist = smooch ? (portrait ? 4.6 : 3.4) : (portrait ? 7.4 : 5.6);
  camera.position.set(0, smooch ? 0.85 : 0.35, dist);
  camera.lookAt(0, smooch ? 0.85 : 0.2, 0);
  renderer.render(scene, camera);
  if (!still) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
(window as any).__frame = () => frame(performance.now());

// ---------- buttons ----------
async function fromFile(f: File | undefined) {
  if (!f) return;
  const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  await make(bmp); bmp.close();
}
(document.getElementById('cam') as HTMLInputElement).onchange = (e) => { const i = e.target as HTMLInputElement; fromFile(i.files?.[0]); i.value = ''; };
(document.getElementById('pick') as HTMLInputElement).onchange = (e) => { const i = e.target as HTMLInputElement; fromFile(i.files?.[0]); i.value = ''; };
const poseBtn = document.getElementById('pose')!, lipsBtn = document.getElementById('lips')!;
const LIPS: [number, string][] = [[1, 'normal'], [1.9, 'big'], [2.6, 'HUGE']];
const label = () => { poseBtn.textContent = smooch ? 'Back off the glass' : 'Smooch the glass'; lipsBtn.textContent = 'Lips: ' + (LIPS.find((l) => l[0] === lipScale)?.[1] ?? lipScale); };
poseBtn.onclick = () => { smooch = !smooch; pose(); label(); };
lipsBtn.onclick = () => { const i = LIPS.findIndex((l) => l[0] === lipScale); lipScale = LIPS[(i + 1) % LIPS.length][0]; pose(); label(); };
label();

// test faces (made-up people, AI-made): ?test=1..3
const tf = Q.get('test');
if (tf) {
  const img = new Image(); img.src = BASE + `test/face${tf}.jpg`;
  img.onload = () => make(img);
}
(window as any).__make = (url: string) => new Promise<void>((res) => { const img = new Image(); img.src = url; img.onload = async () => { await make(img); res(); }; });
(window as any).__set = (o: { lips?: number; smooch?: boolean; yaw?: number }) => { if (o.lips) lipScale = o.lips; if (o.smooch !== undefined) smooch = o.smooch; if (o.yaw !== undefined) yaw = o.yaw; pose(); label(); };
