n=$1; cd /home/user/couch-world
node tools/who/turn.mjs /home/user/uni/$n-tripo.glb /home/user/uni/$n-turned.glb || exit 1
cd /home/user/uni
python3 - $n <<'PY'
import sys, json, base64
n = sys.argv[1]
json.dump({'model_url': 'data:model/gltf-binary;base64,' + base64.b64encode(open(f'{n}-turned.glb', 'rb').read()).decode(), 'height_meters': 1.5}, open(f'{n}-rig-req.json', 'w'))
PY
python3 fal.py fal-ai/meshy/rigging @$n-rig-req.json $n-rig.json || exit 1
u=$(python3 -c "import json;print(json.load(open('$n-rig.json'))['rigged_character_glb']['url'])")
curl -s -m 300 "$u" -o /home/user/couch-world/art/pipeline/one/$n/rig.glb; ls -la /home/user/couch-world/art/pipeline/one/$n/rig.glb
