// node tools/story/packchar.mjs <name> <fal multi-animation result.json> : downloads the rigged toy + its moves and writes
// public/story/cast/<name>.glb (body, light skin) and public/story/cast/<name>-<move>.glb (bones only) for the story mode.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune, textureCompress, simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import { readFileSync, statSync, mkdirSync } from 'fs';
const NAMES = { 118: 'run', 0: 'idle', 30: 'walk', 115: 'quick', 276: 'pick', 313: 'talk', 317: 'shrug', 36: 'scratch', 285: 'door', 308: 'talk2', 311: 'angry', 49: 'cheer', 39: 'hop', 363: 'sitfloor', 32: 'sit', 33: 'sit', 124: 'phone', 50: 'call', 310: 'talk3', 333: 'look', 59: 'win' };
const [name, res] = process.argv.slice(2); const r = JSON.parse(readFileSync(res, 'utf8')); const out = 'public/story/cast'; mkdirSync(out, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const get = async (u) => new Uint8Array(await (await fetch(u)).arrayBuffer());
{ const doc = await io.readBinary(await get(r.rigged_character_glb.url)), root = doc.getRoot();
  for (const a of root.listAnimations()) a.dispose();
  for (const m of root.listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setMetallicFactor(0); m.setRoughnessFactor(0.3); }
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) if (p.getAttribute('TANGENT')) p.setAttribute('TANGENT', null);
  await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 86, resize: [1024, 1024] }));
  await io.write(`${out}/${name}.glb`, doc); console.log(name, statSync(`${out}/${name}.glb`).size); }
const clips = (r.animations || []).map((a) => [NAMES[a.action_id] || 'a' + a.action_id, a.animation_glb.url]);
await Promise.all(clips.map(async ([n, u]) => {
  const doc = await io.readBinary(await get(u)), root = doc.getRoot();
  for (const nd of root.listNodes()) { nd.setMesh(null); nd.setSkin(null); } for (const s of root.listSkins()) s.dispose();
  for (const a of root.listAnimations()) for (const c of a.listChannels()) if (c.getTargetPath() === 'scale') c.dispose();
  await doc.transform(prune({ keepLeaves: true })); await io.write(`${out}/${name}-${n}.glb`, doc); console.log(' ', n, statSync(`${out}/${name}-${n}.glb`).size);
}));
