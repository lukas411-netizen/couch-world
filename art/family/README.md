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

Dad: about 1.76 m, beard, trucker hat (navy, cream front, orange patch), red check shirt, jeans, grey work socks.
Mom: about 1.63 m, long brunette hair, mustard dress with a belt, flats.
