# Bug character recipe (locked by Luke, 2026-12-13)

Every new bug in the Road Trip game is made this way. No exceptions.

## The rule
A new bug is ALWAYS drawn with Meshy image-to-image using one of our finished bugs as the
style reference. Never from words alone (text-to-image drifts off style: the glow-worm Lou
looked nothing like the set and was thrown out).

## 1. Draw (Meshy image-to-image, 9 credits a try)
    OUT=art/pipeline/minis/ref/out python3 art/pipeline/minis/tools/i2i.py <name> art/pipeline/minis/ref/style-stan.png "<prompt>"
- Reference: `ref/style-stan.png` (Stan, the set's anchor). `ref/style-wally.png` is the second anchor.
  Never use a bug with an odd body (June, a long bug) as the ref: Meshy copies the body shape.
- Prompt template: "Same 3D cartoon toy style, same lighting, same light grey background and
  framing as this reference bug. A NEW bug character: <species>, <body shape>, <colours>.
  Round chunky body, glossy see-through goo belly, big friendly eyes, small mouth, short legs,
  soft Pixar look. No clothes, no hat, no base, no text."
- Make 3 takes (A/B/C) and show Luke a sheet NEXT TO an existing bug (e.g. Wally A) so he can
  judge whether it fits the set. He picks before any 3D.
- Wording that Meshy refuses: "praying mantis", "smacked". Use "mantis bug toy", "dizzy".

## 2. Look-alike check before showing
Put the take beside Stan and Wally. Same: round compact body, goo belly, eye size, toy
plastic finish, grey studio light. Different: colour and one strong silhouette idea.
Big characters never wear clothes. No stand or base under the feet.

## 3. 3D (image-to-3D, ~30 credits)
    python3 art/pipeline/minis/tools/img3d.py bob<key> <picked.png>   -> meshy/bob<key>r.glb

## 4. Finish
    npx gltf-transform resize meshy/bob<key>r.glb /tmp/a.glb --width 768 --height 768
    npx gltf-transform webp /tmp/a.glb public/plunge/bob/<key>.glb

## 5. Eyes (every bug gets the big code eyes)
- vite dev on 4173 (`npm run embed` once), then `node tools/plunge/lmshot.cjs bob/<key>` -> front shot.
- Pick eye centres + mouth in pixels, run `node tools/plunge/lmshot.cjs bob/<key> '[[x,y],...]'`
  -> 3D points. Eye radius = pixels x unit (~0.0032). Add FACE_BOB entry in src/road.ts.

## 6. Wire in
CRIT + PERS + GOO (src/road.ts), PAINTED if it has no crack overlay, ID row (src/bugfx.ts),
BOB + KIND (src/bugeyes.ts), NAMES row epic/pet/meet (src/bugnames.ts), stop roster.

## 7. Check in game
    SOLO=<ci> AT=3000 DPR=1 OUT=/tmp/b9 node tools/plunge/solo9.cjs
Look at the shot next to the other bugs before sending. Scale with the model scale line if
it reads too big.
