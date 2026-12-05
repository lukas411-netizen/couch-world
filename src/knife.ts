// The cheese spreader off the Christmas board (Luke 2026-12-05: "he picks up the knife to spread the cheese. maybe it
// looks a little big for him"). One unit long, handle down, blade up the +Y, flat face to the camera (+Z).
import * as THREE from 'three';
import { gloss } from './boss';

export function makeKnife(): THREE.Group {
  const g = new THREE.Group(); g.name = 'spreadKnife';
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, metalness: 0.85, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 1.6, emissive: 0x66727e });
  const red = gloss(0xd4222a), green = gloss(0x1f9a4c), gold = new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, metalness: 1, roughness: 0.25, envMapIntensity: 1.3 });
  // blade: a real spreader (Luke: "people might think its a nice pickleball racket"): long, a straight back, a curved belly, a blunt round tip
  const s = new THREE.Shape();
  s.moveTo(-0.03, 0); s.lineTo(-0.045, 0.62);                       // the straight back
  s.bezierCurveTo(-0.045, 0.7, 0.03, 0.71, 0.055, 0.64);              // blunt round tip
  s.bezierCurveTo(0.09, 0.52, 0.095, 0.26, 0.06, 0.12);               // the belly
  s.bezierCurveTo(0.05, 0.07, 0.03, 0.04, 0.03, 0); s.closePath();
  const bg = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.008, bevelSegments: 3, curveSegments: 24 });
  bg.translate(0, 0.03, -0.008);
  const blade = new THREE.Mesh(bg, steel); g.add(blade);
  // the ground edge: a brighter strip along the belly, and a shine line by the back
  const e = new THREE.Shape(); e.moveTo(0.03, 0.14); e.bezierCurveTo(0.06, 0.28, 0.058, 0.5, 0.03, 0.62); e.bezierCurveTo(0.075, 0.52, 0.08, 0.28, 0.05, 0.14); e.closePath();
  const edge = new THREE.Mesh(new THREE.ShapeGeometry(e, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); edge.position.set(0, 0.03, 0.0045); g.add(edge);
  const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.36, 4, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); sh.position.set(-0.02, 0.36, 0.004); sh.scale.z = 0.2; g.add(sh);
  // a dab of soft cheese left on the tip
  const dab = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), gloss(0xfff0b8)); dab.position.set(0.012, 0.62, 0.006); dab.scale.set(1, 1.5, 0.3); g.add(dab);
  // handle: slim glossy red with three gold rivets, a green band, gold collar and end cap
  const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.3, 8, 20), red); h.position.y = -0.2; h.scale.set(1, 1, 0.7); g.add(h);
  for (const y of [-0.12, -0.2, -0.28]) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), gold); r.position.set(0, y, 0.03); r.scale.z = 0.5; g.add(r); }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.035, 24), green); band.position.y = -0.045; band.scale.set(1, 1, 0.7); g.add(band);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.05, 24), gold); col.position.y = 0.005; col.scale.set(1, 1, 0.7); g.add(col);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.044, 20, 14), gold); knob.position.y = -0.4; knob.scale.set(1, 0.6, 0.7); g.add(knob);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
  return g;
}
