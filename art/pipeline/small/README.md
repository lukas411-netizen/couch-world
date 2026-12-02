# Art pipeline, asset 3: the small house things and the finds (2026-11-30)

Meshy shapes and paint, finished in Blender (pip `bpy` 5.3), like the boat (art/boat/README.md) and the furniture
(art/furniture/README.md). Models in the house's public/small/*.glb, loaded by src/small.ts. `?oldsmall` shows the old ones.

## Pieces
Carried things: sneakerP, sneakerB (one shape, two grades), slipper, pillow, backpack, dogBed (George's bed).
Lamps: floorLamp, tableLamp (the AI's base; the shade is a clean drum built by script, node/material 'shade', it glows).
Finds: sock6, sock, jam, oldBottle, oddRoot, bunTin (bent by script), loaf13, loafLast, picnicTin, flashlight, fish,
bigFish (fish shape, darker, 1.45x), tar and paint (one tin, lid painted by script), squeak (frog), crumbs.
Dropped: feather (the AI feather was ragged; the code one stays). Code fix: the die's spots were inside the cube.

## Steps
1. tools/make_previews_p.py holds the prompts. Previews use ai_model meshy-6-lite: 5 credits (meshy-6 is 20). Refine 10.
   tools/runq.py preview|refine names... submits as Meshy's queue frees (10 pending max), polls, downloads to meshy/.
   Texture prompts in tools/refine_p.py. Rejected results in meshy/rejected and meshy/dogBed-rejected-pug.glb (it put a pug in it).
2. tools/finish_small.py <piece>: weld, turn (rot), bend, thin to ~2500 tris, fit to the old size (old-sizes.json, measured
   from the code-built make() by house tools/small/sizes.cjs), squash (George's cushion pressed to 0.215, GEORGE_Y 0.212),
   grade onto the palette (furniture grade2.py families), paint faces by position (tin lids), lamps: shade rebuilt,
   JPEG 512 inside the GLB. Writes out/<name>.glb.
3. Copy out/*.glb to the house's public/small/.
## Checking
tools/sheet.py renders GLBs (Cycles CPU). In the house (vite dev on 4190): tools/small/sheet.cjs (bag icons, OLD=1 for
before), close.cjs (close-ups), george.cjs (George in his bed), rooms.cjs, show.cjs, bag.cjs, taps.cjs (compare with OLD=1),
fresh.cjs (brand new game, phone and desktop; needs vite preview on 4173). Pictures for Luke in pictures/.
## Game side
src/small.ts `smallize(group, name)` swaps a group's drawn parts for the model (keeps userData.hitbox children). Used in
things.ts (shoes, slipper, pillow, backpack, dog bed), style.ts (the room's shoes, backpack, floor pillow), room.ts (lamps),
main.ts (George's bed), bag.ts (every SMALL id's make()). main.ts waits on smallReady with the furniture before the first
picture, and clears the lamp shade cache when the models arrive.
Credits: 350 used (630 -> 280). Left this month: 280 (resets 29 Dec 2026).
