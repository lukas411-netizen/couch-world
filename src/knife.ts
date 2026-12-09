// The cheese spreader off the Christmas board (Luke 2026-12-05: "he picks up the knife to spread the cheese. maybe it
// looks a little big for him"). One unit long, handle down, blade up the +Y, flat face to the camera (+Z).
import * as THREE from 'three';
import { gloss } from './boss';

export function makeKnife(): THREE.Group {
  const g = new THREE.Group(); g.name = 'cheeseKnife';
  // Luke 2026-12-05 sent a cheese knife guide, all gold: this is the "open blade knife" off it, the one for soft sticky
  // cheese like Brie: holes down the blade, a curved belly and a forked tip. Gold all over, one piece.
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xf6c343, metalness: 0.9, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.6, emissive: 0x5a3c06 });
  const s = new THREE.Shape();
  s.moveTo(-0.028, 0); s.lineTo(-0.04, 0.2);
  s.bezierCurveTo(-0.06, 0.34, -0.03, 0.5, 0.045, 0.6);            // the back, sweeping up to the fork
  s.lineTo(0.1, 0.7); s.lineTo(0.085, 0.615); s.lineTo(0.125, 0.665); // two prongs
  s.bezierCurveTo(0.13, 0.56, 0.12, 0.3, 0.07, 0.14);              // the belly (the edge)
  s.bezierCurveTo(0.055, 0.08, 0.03, 0.04, 0.028, 0); s.closePath();
  for (const [x, y, rx, ry, a] of [[0.02, 0.2, 0.022, 0.04, -0.1], [0.032, 0.31, 0.024, 0.042, -0.15], [0.05, 0.42, 0.024, 0.04, -0.3], [0.072, 0.52, 0.02, 0.034, -0.45]] as number[][]) { const h = new THREE.Path(); h.absellipse(x, y, rx, ry, 0, Math.PI * 2, true, a); s.holes.push(h); }
  const bg = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.006, bevelSegments: 3, curveSegments: 24 });
  bg.translate(0, 0.03, -0.009);
  g.add(new THREE.Mesh(bg, gold));
  // handle: a fat gold teardrop, like the set in the guide
  const pts: THREE.Vector2[] = []; for (let k = 0; k <= 20; k++) { const u = k / 20; pts.push(new THREE.Vector2(0.024 + 0.04 * Math.sin(Math.PI * Math.pow(u, 0.7)) * (1 - 0.35 * u), 0.04 - 0.42 * (1 - u))); }
  pts.unshift(new THREE.Vector2(0, pts[0].y));
  const h = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), gold); h.scale.z = 0.75; g.add(h);
  const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.2, 4, 10), new THREE.MeshBasicMaterial({ color: 0xfff6cf, transparent: true, opacity: 0.85 })); sh.position.set(-0.03, -0.2, 0.05); sh.scale.z = 0.2; g.add(sh);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
  return g;
}
