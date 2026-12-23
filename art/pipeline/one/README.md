# ONE LOOK (2026-12-23): the windshield game's single art direction

Luke handed over every look decision ("pick the background, bugs, ui, player, all of it"). The rules:

1. Outside the glass = glossy 3D vinyl toy set pieces (same material as the bugs: no ink outlines, no cream sticker rim), still flat boards in the game, sharp + vibrant, paler with distance. Luke rejected the flat ink-outline painted boards 2026-12-23 ("bugs vs background looks bad"). Sheets are re-rendered with nano-banana and cut by art/pipeline/world/dio/cut3.py (stops) and cut3d.py (Driveway).
   and it goes pale with distance (scene fog as painted haze) over a light calm road, so the world never out-shouts the glass.
2. **On the glass = glossy toys.** Dad, the other players, the plunger and the bugs are the richest, most contrasty things on screen,
   lit from where the painted sun hangs (top right), each with a soft shadow on the glass.
3. **One toy line for players.** Every player is sculpted from a T-pose picture drawn in Dad's style (`art/pipeline/dadbob/tpose.png` as the
   style + pose reference), same proportions, same skeleton, scaled to Dad's height (2.0).
4. **One bug family per stop.** The Driveway uses only the re-sculpted "new rules" bugs + the old tick; later stops use those plus
   Luke's 8+ rated bugs. Low-rated blobs are out of the rosters.
5. **Paper and signs** (map, cards, buttons) keep the navy-outline sticker kit; the road map is painted in the world's style.

`?oldlook` = everything as it was before.

## Make a new player
1. Outside the glass = glossy 3D vinyl toy set pieces (same material as the bugs: no ink outlines, no cream sticker rim), still flat boards in the game, sharp + vibrant, paler with distance. Luke rejected the flat ink-outline painted boards 2026-12-23 ("bugs vs background looks bad"). Sheets are re-rendered with nano-banana and cut by art/pipeline/world/dio/cut3.py (stops) and cut3d.py (Driveway).
2. `tools/who/char.sh <name>`: back/left/right views -> Tripo multiview on fal -> glb.
3. `tools/who/rig2.sh <name>`: turn the Tripo model to face +Z (it comes out facing +X; rigging it unturned gives garbage), Meshy rigging on fal.
4. `MESH=/art/pipeline/one/<name>/rig.glb node tools/plunge/bobrig14.cjs art/pipeline/one/<name>/bob.glb '{"hip":H,"rough":0.42}'` (vite on 5174);
   pick H so the log says height 2.0. Then `gltf-transform resize 1024` + `webp` -> `public/plunge/one-<name>.glb`.
5. `src/plunge.ts` CHARS (arm = upper-arm scale so the fists reach the stick over a big head), portrait `public/plunge/who/one-<id>.webp`.
Raw rigs and source pictures: /mnt/project-files/plunge/one-look/.

## Make a new painted stop
Sheets: `tools/who/sheets.sh` (nano-banana with the Driveway sheets as the style reference, magenta background), cut with
`art/pipeline/world/dio/cut2.py` (numbers the boards in reading order, forces the rim back to cream), build it in `roadart.ts dioStop()`,
palette in `DIOPAL`.
