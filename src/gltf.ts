// One model loader for the windshield game. The built site ships its models Draco-packed (scripts/pack-glb.mjs: about a
// quarter of the download), so the loader carries three.js's Draco decoder (public/draco/). Plain models still load as before.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

let one: GLTFLoader | null = null;
export function gltfLoader(): GLTFLoader {
  if (one) return one;
  const d = new DRACOLoader(); d.setDecoderPath('draco/'); d.setDecoderConfig({ type: 'wasm' }); d.setWorkerLimit(2); d.preload();
  one = new GLTFLoader(); one.setDRACOLoader(d); return one;
}
