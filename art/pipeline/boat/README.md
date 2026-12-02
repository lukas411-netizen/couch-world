# Art pipeline, asset 1: Grandpa's rowboat and the pier (2026-11-29)

Pipeline (Luke picked option A): Meshy makes the shape and paint, Blender (pip `bpy`, Blender 5.3 as a Python module) finishes it.

## Rowboat (public/rowboat.glb in the house)
1. Meshy text-to-3D preview (20 credits each, two tried: meshy/boat1 broken, meshy/boat2 good), then refine boat2 with a
   texture prompt (10 credits): red hull, cream rim, honey wood inside. Raw files in meshy/. Prompts in meshy/*.json.
2. tools/grade.py: THE SHARED FINISH for every AI texture. Pulls each colour family the AI painted onto the game palette
   (red 9b3a2c, cream e9e1cc, wood a47a4e; add families to PALETTE as new assets need them), keeps the grain, shrinks to 1024.
3. tools/finish_boat.py: bow to three.js -z, scale 1.08 (x 1.17 taller) so the thwarts are 24.5 cm above the floorboards
   (the kids' feet reach the floor), origin on the waterline with the floorboards 1.2 cm above it (the lake can never show
   inside), the AI's tall block on the transom pressed flat, roughness 0.78, JPEG texture inside the GLB. Adds Grandpa's oar
   (node 'oar': pivot at the rowlock, shaft along +x, handle end -0.275, blade tip +1.255, red tip). Writes out/rowboat.json:
   measured seats, rim heights, length (2.05 m).
   Run: python tools/finish_boat.py -- meshy/boat2r.glb out/rowboat-texture-graded.png out/rowboat.glb out/rowboat.json
## Pier (public/pier.glb)
The Meshy pier (meshy/pier1) had a flat slab deck and no posts, so the pier is built plank by plank by tools/build_pier.py
(option B): ramp from the ground (z 0) to the deck (0.22) at z -0.9, matching main.ts laneSync, deck to z -3.1, posts into the
water, rope rails, a cleat. The lamp stays in code (street.ts) because it carries a light.
## Checking
tools/look.py renders any GLB from side, front, top and 3/4 (Cycles, CPU). In the game: house tools/art/boatpier.cjs (close-ups
moored, rowing, pier, game camera) and tools/art/feet.cjs (feet and hands numbers, cut-away with the hull hidden).
Credits used: 70 of 1,100 this month.
