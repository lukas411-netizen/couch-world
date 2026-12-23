#!/bin/bash
# rig.sh name : wait for the Tripo sculpt, turn it to face +Z, Meshy rig + moves on fal, pack into the game
n=$1; cd /home/user/story/gen
while [ ! -s $n-tripo.glb ]; do sleep 10; done; sleep 3
(cd /home/user/couch-world && node tools/who/turn.mjs /home/user/story/gen/$n-tripo.glb /home/user/story/gen/$n-turned.glb) || exit 1
python3 - $n <<'PY'
import sys, json, base64
n = sys.argv[1]
json.dump({'model_url': 'data:model/gltf-binary;base64,' + base64.b64encode(open(f'{n}-turned.glb', 'rb').read()).decode(), 'height_meters': 1.5, 'animation_action_ids': [int(x) for x in __import__('os').environ.get('ACTS', '0,118,313,59').split(',')]}, open(f'{n}-anim-req.json', 'w'))
PY
python3 fal.py fal-ai/meshy/rigging/multi-animation @$n-anim-req.json $n-anim.json || exit 1
cd /home/user/couch-world && node tools/story/packchar.mjs $n /home/user/story/gen/$n-anim.json
