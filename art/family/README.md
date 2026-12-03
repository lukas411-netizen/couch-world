# Mom and Dad (standalone Couch World, 2026-12-01)

Sculpted in the Art Studio so they match the girls: same clay, same face dials, a grown-up frame.

- `../studio/characters.js`: LOOKS `dad` and `mom`, frames in `EXTRA`, and the new parts
  (beard, trucker hat, plaid layer, work socks, `momHair`, dress and belt, flats, lashes).
- `export.sh`: exports both at game detail, packs them with `house-next/tools/round7/slim.py`,
  and embeds them into the standalone (`couch-solo/src/cast_glb.ts`). Paths inside are for a working copy
  at /home/user/art and /home/user/cs; change them to where you are working.
- `dbg.mjs <who>`: prints each part's triangle count.
- A picture: `node studio/studio_run.mjs '[{"who":"dad","out":"out/dad.png","stageOnly":true,"wait":900,"cam":[0.7,1.05,3.3],"look":[0,0.9,0]}]'`
  (add `"detail":"full"` for full detail).

Dad (round 16, look flag `r16`): about 1.71 m, trucker hat (navy, cream foam front, curved bill, stitched orange patch with a pine tree), short brown hair, sleepy lids, rosy nose, groomed beard and moustache, red woven check shirt with rolled sleeves over a grey tee, jeans rolled above wheat work boots, grey wool socks with red rings.
Mom: about 1.63 m, long brunette hair, mustard dress with a belt, flats.

Dad's old look (rounds 13 to 15) is kept, in case Luke wants him back (Luke 2026-12-03, "keep the old look just in case"):
- `dad-round15.glb` here is the exact model that shipped before round 16. To switch back: copy it over `public/cast/dad.glb`
  and rebuild (`VITE_SOLO=1 npm run build`). The boots, socks and rolled sleeves code in the game is harmless without them.
- In the studio the same look is `dadClassic` (LOOKS in characters.js), so it can be tweaked and re-exported like any other.

Luke 2026-12-03 (after seeing round 16): "Let's keep the old one". The game ships dad-round15.glb again. The round 16 Dad is kept as
`dad-round16.glb` (studio look `dad`, flag r16); copy it over public/cast/dad.glb to try him again.
