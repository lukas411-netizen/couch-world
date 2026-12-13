// Goo bellies (Luke 2026-12-13): catch a special bug and you keep its glowing goo belly. They go on a shelf.
// One 3D toy per special bug: a wobbly see-through jelly ball full of that bug's swirling goo, sitting in a pop bottle cap.
import * as THREE from 'three';

export type BellyKey = 'gold' | 'jack' | 'porc' | 'zap';
export interface BellyDef { key: BellyKey; name: string; tag: string; who: string; col: number; cap: number; line: string; about: string; hint: string }
export const BELLIES: BellyDef[] = [
  { key: 'gold', name: 'GOLDEN GOO', tag: 'GOLDEN', who: 'the golden bug', col: 0xffc21a, cap: 0xd8a21c, line: 'That one’s going in the glovebox.', about: 'Your mother says it’s not real gold.', hint: 'Something shiny. It doesn’t stay long.' },
  { key: 'jack', name: 'BERT’S BELLY', tag: 'BERT', who: 'Bert, the glass breaker', col: 0x2f8cff, cap: 0x6a7380, line: 'Bert won’t be needing this.', about: 'Still hums a bit.', hint: 'Somebody keeps drilling the glass.' },
  { key: 'porc', name: 'GUS’S BELLY', tag: 'GUS', who: 'Gus, the porcupine', col: 0x56e04a, cap: 0x8a5a2a, line: 'Careful. It’s still pointy.', about: 'Do not shake it.', hint: 'Somebody spiky. Get him before he fires.' },
  { key: 'zap', name: 'ROD’S BELLY', tag: 'ROD', who: 'Rod, the zapper', col: 0x3fe6ff, cap: 0xc8ccd4, line: 'Don’t lick it.', about: 'The radio comes in better now.', hint: 'Something hops and crackles.' },
];
// the goo inside: deep colour, glowing cracks of light running through it (Luke's pick for the bugs: water balloon + glowing cracks + lit from inside), a bright heart, sparks drifting up
const GOO_V = 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }';
const GOO_F = `uniform vec3 uCol; uniform float uT; uniform float uBeat; uniform float uSeed;
varying vec3 vP; varying vec3 vN; varying vec3 vV;
vec3 h33(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
float cracks(vec3 p){ vec3 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++) for (int z=-1;z<=1;z++){ vec3 g = vec3(float(x),float(y),float(z)); vec3 o = h33(i+g+uSeed); o = 0.5+0.45*sin(uT*0.6+6.283*o); float d = length(g+o-f); if (d<d1){ d2=d1; d1=d; } else if (d<d2) d2=d; }
  return d2-d1; }
void main(){
  vec3 N = normalize(vN), V = normalize(vV); float ndv = max(dot(N,V),0.0), fr = pow(1.0-ndv,2.0);
  vec3 q = vP*2.6; float a = uT*0.35; q.xz = mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;
  float c1 = 1.0-smoothstep(0.0,0.045,cracks(q)), c2 = 1.0-smoothstep(0.0,0.09,cracks(q*0.55+vec3(0.0,uT*0.15,3.0)-V*0.3));
  float sw = sin(vP.x*5.0+uT*1.3+sin(vP.y*4.0-uT))*sin(vP.y*6.0-uT*1.1)*0.5+0.5;
  vec3 deep = uCol*0.22, mid = uCol*0.75, hot = mix(uCol, vec3(1.0), 0.55);
  vec3 col = mix(deep, mid, sw*0.55+ndv*0.35);
  col += hot*pow(ndv,3.0)*(0.55+0.5*uBeat);   // lit from inside
  col += hot*c1*(0.75+0.6*uBeat)*(0.3+0.7*ndv) + uCol*c2*0.4;   // glowing cracks
  col = mix(col, deep*0.6, fr*0.55);
  vec3 H = normalize(normalize(vec3(-0.45,0.8,0.55))+V); col += vec3(1.0)*pow(max(dot(N,H),0.0),70.0)*1.3;
  gl_FragColor = vec4(col, 0.86);
  #include <colorspace_fragment>
}`;
function gooMat(col: number) { return new THREE.ShaderMaterial({ vertexShader: GOO_V, fragmentShader: GOO_F, transparent: true, uniforms: { uCol: { value: new THREE.Color(col) }, uT: { value: 0 }, uBeat: { value: 0 }, uSeed: { value: 0 } } }); }
export const BELLY_BY = Object.fromEntries(BELLIES.map((b) => [b.key, b])) as Record<BellyKey, BellyDef>;

/** a goo belly toy, about 2 units tall, centre of the ball at y 1. userData.tick(t) makes it slosh. */
export function makeBelly(key: BellyKey, env?: THREE.Texture | null): THREE.Group {
  const d = BELLY_BY[key], g = new THREE.Group(), ball = new THREE.Group(); ball.position.y = 1.02; g.add(ball);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.82, 48, 32), gooMat(d.col)); core.renderOrder = 2; ball.add(core);
  const sm = core.material as THREE.ShaderMaterial; sm.uniforms.uSeed.value = { gold: 3, jack: 11, porc: 23, zap: 37 }[key];
  // the jelly skin: clear, wet, a touch of the goo's colour, catching the light
  const skin = new THREE.Mesh(new THREE.SphereGeometry(0.9, 48, 32), new THREE.MeshPhysicalMaterial({ color: new THREE.Color(d.col).lerp(new THREE.Color(0xffffff), 0.6), transparent: true, opacity: 0.08, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMap: env ?? null, envMapIntensity: 0.7, depthWrite: false, side: THREE.FrontSide }));
  skin.renderOrder = 3; ball.add(skin);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uCol: { value: new THREE.Color(d.col) }, uA: { value: 0.55 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float d = max(dot(normalize(vN), normalize(vV)), 0.0); float a = pow(d, 3.0) * uA; gl_FragColor = vec4(uCol, a); }' }));
  glow.renderOrder = 1; ball.add(glow);
  // the pop bottle cap it sits in
  const capM = new THREE.MeshStandardMaterial({ color: d.cap, metalness: key === 'gold' ? 1 : 0.75, roughness: key === 'gold' ? 0.22 : 0.3, envMap: env ?? null, envMapIntensity: 1.2 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.32, 21, 1, false), capM); cap.position.y = 0.16; g.add(cap);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.06), capM); f.position.set(Math.cos(a) * 0.66, 0.15, Math.sin(a) * 0.66); f.rotation.y = -a; g.add(f); }   // the crimps
  // what makes each one his
  const fx: THREE.Object3D[] = [];
  if (key === 'gold') {   // gold flakes drifting in there
    const fm = new THREE.MeshStandardMaterial({ color: 0xffd23c, metalness: 1, roughness: 0.15, emissive: 0x8a5a00, emissiveIntensity: 0.9, envMap: env ?? null, side: THREE.DoubleSide });
    for (let i = 0; i < 26; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), fm), r = 0.15 + Math.random() * 0.55, a = Math.random() * 6.28, y = (Math.random() - 0.5) * 1.1; f.position.set(Math.cos(a) * r, y, Math.sin(a) * r); f.rotation.set(Math.random() * 6, Math.random() * 6, 0); f.userData.s = Math.random() * 6; ball.add(f); fx.push(f); }
  } else if (key === 'jack') {   // his drill bit, plugged in the top like a cork
    const m = new THREE.MeshStandardMaterial({ color: 0xb8c0ca, metalness: 1, roughness: 0.25, envMap: env ?? null });
    const bit = new THREE.Group(); bit.position.y = 0.5; bit.scale.setScalar(1.15); ball.add(bit);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 10), m); sh.position.y = 0.12; bit.add(sh);
    for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.09 - i * 0.012, 0.022, 6, 14), m); t.position.y = 0.32 + i * 0.07; t.rotation.x = Math.PI / 2 + 0.35; t.rotation.z = i; bit.add(t); }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 10), m); tip.position.y = 0.72; bit.add(tip);
  } else if (key === 'porc') {   // quills poking out all over
    const m = new THREE.MeshStandardMaterial({ color: 0xf2e6cc, roughness: 0.5 }), tipM = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.5 });
    for (let i = 0; i < 34; i++) { const u = 0.25 + 0.75 * Math.random(), a = Math.random() * 6.28, n = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - u * u), u, Math.sin(a) * Math.sqrt(1 - u * u)); const q = new THREE.Group(), l = 0.28 + Math.random() * 0.22; const s = new THREE.Mesh(new THREE.ConeGeometry(0.025, l, 6), m); s.position.y = l / 2; q.add(s); const t = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.08, 5), tipM); t.position.y = l; q.add(t); q.position.copy(n).multiplyScalar(0.84); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); ball.add(q); }
  } else if (key === 'zap') {   // a battery terminal on top and sparks arcing about inside
    const m = new THREE.MeshStandardMaterial({ color: 0xd8dde4, metalness: 1, roughness: 0.25, envMap: env ?? null }), r = new THREE.MeshStandardMaterial({ color: 0xe8362c, roughness: 0.4 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.1, 18), r); ring.position.y = 0.86; ball.add(ring);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 14), m); post.position.y = 0.98; ball.add(post);
    for (let i = 0; i < 8; i++) { const pts: THREE.Vector3[] = []; let p = new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3); const dir = new THREE.Vector3().randomDirection(); for (let j = 0; j < 7; j++) { pts.push(p.clone()); p = p.clone().addScaledVector(dir, 0.11).add(new THREE.Vector3().randomDirection().multiplyScalar(0.07)); if (p.length() > 0.72) p.setLength(0.72); }
      const ln = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.022, 5), new THREE.MeshBasicMaterial({ color: 0xeaffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); ln.renderOrder = 4; ln.userData.s = i * 1.7; ball.add(ln); fx.push(ln); }
  }
  g.userData.tick = (t: number) => {
    sm.uniforms.uT.value = t; const b = Math.max(0, Math.sin(t * 3.2)) ** 6; sm.uniforms.uBeat.value = b;
    const s = 1 + 0.035 * Math.sin(t * 2.6); ball.scale.set(s, 2 - s, s);   // slosh
    (glow.material as THREE.ShaderMaterial).uniforms.uA.value = 0.5 + 0.25 * b;
    for (const f of fx) { if (key === 'gold') { f.rotation.y += 0.04; f.position.y += Math.sin(t * 1.3 + f.userData.s) * 0.002; } else f.visible = Math.sin(t * 13 + f.userData.s * 3) > 0.1; }
  };
  g.userData.def = d; return g;
}
