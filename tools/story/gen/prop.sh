#!/bin/bash
# prop.sh name "what" : toy picture -> Tripo image-to-3d -> p-name.glb
n=$1; cd /home/user/story/gen
if [ ! -f p-$n.png ]; then AR=1:1 python3 nb.py p-$n.png "Image 1 is only the STYLE reference: a glossy vivid vinyl toy with chunky rounded shapes on a plain light grey background. Make ONE new toy playset piece in exactly the same glossy vinyl toy finish and chunky rounded style, vivid cheerful colours, no ink outlines, on the same plain light grey background, seen from a three-quarter front view slightly from above, the whole object in frame with space around it, no people, no text, no floor shadow clutter. The object: $2" ${REF:-dad-tpose.jpg} || exit 1; fi
python3 - $n <<'PY'
import sys, json, base64, io
from PIL import Image
n = sys.argv[1]
im = Image.open(f'p-{n}.png').convert('RGB'); im.thumbnail((1536, 1536)); b = io.BytesIO(); im.save(b, 'JPEG', quality=92)
json.dump({'image_url': 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode(), 'texture': True, 'pbr': True, 'texture_quality': 'detailed', 'face_limit': 20000}, open(f'p-{n}-req.json', 'w'))
PY
python3 fal.py tripo3d/h3.5/image-to-3d @p-$n-req.json p-$n.json || exit 1
u=$(python3 -c "import json;r=json.load(open('p-$n.json'));m=r.get('model_mesh') or r.get('pbr_model') or r.get('base_model');print(m['url'])")
curl -s -m 600 "$u" -o p-$n.glb; ls -la p-$n.glb
