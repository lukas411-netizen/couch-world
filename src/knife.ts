// The cheese spreader off the Christmas board (Luke 2026-12-05: "he picks up the knife to spread the cheese. maybe it
// looks a little big for him"). One unit long, handle down, blade up the +Y, flat face to the camera (+Z).
import * as THREE from 'three';
import { gloss } from './boss';

export function makeKnife(): THREE.Group {
  const g = new THREE.Group(); g.name = 'spreadKnife';
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, metalness: 0.85, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 1.6, emissive: 0x66727e });
  const red = gloss(0xd4222a), green = gloss(0x1f9a4c), gold = new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, metalness: 1, roughness: 0.25, envMapIntensity: 1.3 });
  // blade: a stubby paddle, narrow at the neck, fat and round at the tip, one edge straighter than the other
  const s = new THREE.Shape();
  s.moveTo(-0.022, 0); s.lineTo(-0.03, 0.08);
  s.bezierCurveTo(-0.1, 0.14, -0.12, 0.34, -0.1, 0.44);
  s.bezierCurveTo(-0.08, 0.56, 0.09, 0.58, 0.125, 0.44);
  s.bezierCurveTo(0.15, 0.32, 0.12, 0.14, 0.03, 0.08);
  s.lineTo(0.022, 0); s.closePath();
  const bg = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.012, bevelSegments: 3, curveSegments: 24 });
  bg.translate(0, 0.03, -0.01);
  const blade = new THREE.Mesh(bg, steel); g.add(blade);
  const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.26, 4, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); sh.position.set(-0.055, 0.33, 0.006); sh.rotation.z = 0.05; sh.scale.z = 0.2; g.add(sh);
  // handle: fat glossy red, a green band, gold collar and gold end knob
  const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 8, 20), red); h.position.y = -0.17; h.scale.set(1, 1, 0.8); g.add(h);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 24), green); band.position.y = -0.1; band.scale.set(1, 1, 0.8); g.add(band);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.062, 0.06, 24), gold); col.position.y = 0.015; col.scale.set(1, 1, 0.8); g.add(col);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), gold); knob.position.y = -0.36; knob.scale.set(1, 0.7, 0.8); g.add(knob);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
  return g;
}
