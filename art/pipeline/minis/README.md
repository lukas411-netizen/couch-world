# Level 2 mini bosses through Meshy + Blender (2026-12-05)
Olive, pepperoni nib, dill pickle. NOT in the game yet: Luke picks from pictures first (/mnt/project-files/levels/8-*.png).
Needs a cloud environment with api.meshy.ai (key is added by the proxy) and `pip install bpy` (5.3).
1. tools/prompts.py: shape prompts (P) and paint prompts (TP). tools/runq.py preview|refine names: meshy-6 preview 20 credits, refine 10.
   Kept: oliveB, nibA, pickleC (painted: meshy/*r.glb). First paint tries were wrong (red-faced olive, polka-dot nib) -> meshy/rejected thumbnails.
   Lesson: say "the whole body and face are one uniform colour" and what NOT to paint. Shapes come out tall; fix proportions in Blender.
2. tools/finish.py olive|nib|pickle -> out/<name>.glb (feet at 0, 1 unit tall, 12k tris, 1024 JPEG, roughness 0.28).
   nib: lower body squashed to a stub, round top sliced on a slant and capped with a cut-salami face, red graded darker, fat flecks.
3. Pictures: vite on 5174, `node tools/levels/shot.cjs out.png "await window.meshy(1.7, turn)" 1200 520 2` (tools/levels/view.ts).
Credits: about 220 used here on 2026-12-05; another thread used ~50 the same day. 9 left. Resets 29 Dec 2026.
Olive (Luke 2026-12-05): he KEEPS out/olive2.glb as of commit 387739d (fat olive, pimento, pick, Meshy's heavy brow, eyes and tummy).
The no-brow / one-colour / new-eyes rebuilds "looked deformed"; they are in git history only (cc75e66, 23b9d1d). Don't rework Meshy's face parts.
BEST ROUTE (2026-12-05, found on Don and the onion): text -> picture -> 3D. Meshy text-to-image (or image-to-image from a flat card
drawing) with ai_model nano-banana-pro, ~9 credits, prompt "product photo of a glossy vinyl designer toy ... plain grey background";
look at the picture; then tools/img3d.py <name> <picture> (image-to-3D with paint, ~30). Shape and colours come out right first time,
where text-to-3D took 8 failed tries on Don. Flat cartoons or rough mock-ups straight into image-to-3D copy the flaws literally.
Luke's picks: olive2, nib, pickle, chad locked. Cheese Ball -> sweet white onion (onion.glb). Don = donIr (don.glb).
Luke's rule: Blender only optimises (finish.py thins to 6k tris, sizes, exports). Wrong shape or paint = redo in Meshy.
