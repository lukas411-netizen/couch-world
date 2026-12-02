#!/bin/bash
# export Dad and Mom from the studio, pack them (round 7 slim), drop them in the game and embed
set -e
cd /home/user/art
node studio/studio_run.mjs '[{"export":"dad","out":"out/dad.glb","budget":40000},{"export":"mom","out":"out/mom.glb","budget":30000}]' | grep -v "^shot"
for n in dad mom; do python3 "$(dirname "$0")/slim.py" out/$n.glb /home/user/cs/public/cast/$n.glb; done
ls -la /home/user/cs/public/cast/
cd /home/user/cs && node scripts/embed-cast.mjs
