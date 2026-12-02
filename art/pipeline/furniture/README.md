# Art pipeline, asset 2: the big furniture (2026-11-30)

Meshy shapes and paint, finished in Blender (pip `bpy` 5.3), the same way as the rowboat (art/boat/README.md).
Pieces (house public/furniture/*.glb, loaded by src/furniture.ts): couch (nodes 'body' and 'lid'), armchair, armchairRust,
bookshelf (two cases side by side), fridge (nodes 'body' and 'door'), piano, bench, bedK, bedM, ktable, stool, dentable.
`?oldfurn` on the house shows the old code-built furniture.

## Steps
1. tools/make_previews.py: the Meshy preview prompts (20 credits each). Raw results in meshy/<name>.glb/.png/.json.
   Rejected: bookshelf2, bookshelf3 (torn triangles), bed2 (bloated), fridge2 (squat, made-up writing).
2. tools/refine.py name[=texture prompt]: refine with a texture prompt (10 credits), writes meshy/<name>r.*. tools/poll.sh waits.
3. tools/grade2.py: the shared palette finish made general. Each piece has colour families (soft hue/saturation/value mask
   and a target colour). Blend in RGB, never HSV (red next to green made green specks on the bench). 'neutral' greys a fabric
   that the game tints in code (the couch: its fabric choices tint the model).
4. tools/finish.py -- <piece>: weld (glTF splits vertices at UV seams; weld before any cut), fit to the old piece's size,
   floor at 0, a height remap through pinned points so seats, table tops and keys land where the old ones were (the kids'
   sitting heights did not move), cuts (the couch's middle cushion becomes the 'lid'; only cap the cut's own edges), `paint`
   rules (a UV mask; skip cap faces, their UVs are garbage), smooth shading with sharp edges, JPEG 1024 inside the GLB.
   Sizes per piece in its CFG. Writes out/<piece>.glb and out/<piece>.json (measured heights).
5. The fridge is BUILT, not AI (tools/build_fridge.py): the AI shell was cracked, so it is one soft block cut where the game
   hinges the door, with the AI's chrome handle kept, a grille and a badge. No texture, 56 KB.
6. Copy out/*.glb to the house's public/furniture/.

## Checking
tools/look2.py renders a GLB front, side, top, 3/4. tools/heights.py prints surface heights at points. In the house:
tools/art/furn.cjs (close-ups), sit.cjs (both kids on couch, bench, stool), rooms.cjs (game camera, OLD=1 for before),
lid.cjs (couch lid open with the portal), fridge.cjs (door open by its tap), taps.cjs (every tappable thing at each view,
compare with OLD=1). Pictures for Luke in pictures/.

## Game side
src/furniture.ts `swapIn` replaces the code-built parts after the files load (the loading screen waits), keeps tap targets as
invisible hitboxes (userData.hitbox). Sitting: Mila sits 9 cm lower than Keira, so pit.ts MILA_LIFT (0.09, 0.12 on stools and
the bench) lifts her; the couch seat is 0.24 forward of COUCH_AT so knees clear the cushion front; the couch never fades
(noFade) while somebody sits on it. The couch lid's hitbox is a little bigger than the lid so a tap finds it.
Credits used: about 330 (13 previews, 12 refines).
