# Bobblehead Dad (plunger game, ?dad=bob)

Luke 2026-12-13: "i agree with bobblehead dad". The toy Dad that fits the bugs: big head, tired eyes, bold checks, long arms
(they have to arch round his head to reach the plunger handle).

1. `tpose.png` = the design picture, T-pose, fists. Made with Meshy image-to-image from the approved mock-up
   (`/mnt/project-files/plunge/art-fit/src/dadA2.png`), then the arms cut to length in the picture (each arm about 0.55 of his height).
2. Sculpt: `EXTRA='{"target_polycount":40000}' python3 art/pipeline/minis/tools/img3d.py dadbob3 art/pipeline/dadbob/tpose.png` (30 credits).
   Do not use pose_mode t-pose: it opens his fists.
3. Rig: Meshy `/openapi/v1/rigging` with the sculpt's task id, height 1.5 (5 credits) -> `art/pipeline/minis/meshy/dadbob3-rig.glb`.
4. Game skeleton (vite on 5174): `MESH=/art/pipeline/minis/meshy/dadbob3-rig.glb node tools/plunge/bobrig14.cjs art/pipeline/dadbob/bob-b.glb '{"hip":0.88,"rough":0.42}'`
   (bones renamed to the game's, arms down, every bone at rotation zero; hip = how tall he stands).
5. Slim: `gltf-transform resize --width 1024 --height 1024`, then `gltf-transform webp --quality 88` -> `public/plunge/dadbob.glb`.

In the game: `src/plunger_main.ts` loads him for `?dad=bob` (joint limits off: he is a toy), `src/plunge.ts` HANG has his own arm pose.
Look at him: `node tools/dadrig/shot.cjs out.png /art/pipeline/dadbob/bob-b.glb "<pose js>"`, moving: `tools/plunge/close14.cjs`.
