#!/bin/bash
# views.sh name : back/left/right views + Tripo multiview + turn
n=$1; cd /home/user/story/gen
V="Same exact toy figure, same T-pose with arms straight out to the sides, same proportions, colours, framing, scale and plain light grey background."
AR=3:2 python3 nb.py c-$n-back.png "$V Show it from directly BEHIND (back view): back of the head and hair, back of the clothes." c-$n.png &
AR=3:2 python3 nb.py c-$n-left.png "$V Show it in exact side profile, the figure FACING LEFT (nose pointing to the left of the picture). The near arm points straight at the camera." c-$n.png &
AR=3:2 python3 nb.py c-$n-right.png "$V Show it in exact side profile, the figure FACING RIGHT (nose pointing to the right of the picture). The near arm points straight at the camera." c-$n.png &
wait
python3 - $n <<'PY'
import sys, json, base64, io
from PIL import Image
n = sys.argv[1]
def uri(p):
    im = Image.open(p).convert('RGB'); im.thumbnail((1536, 1536)); b = io.BytesIO(); im.save(b, 'JPEG', quality=92); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
json.dump({'image_urls': [uri(f'c-{n}.png'), uri(f'c-{n}-left.png'), uri(f'c-{n}-back.png'), uri(f'c-{n}-right.png')], 'texture': True, 'pbr': True, 'texture_quality': 'detailed', 'geometry_quality': 'detailed', 'texture_alignment': 'original_image', 'face_limit': 40000}, open(f'{n}-tripo-req.json', 'w'))
PY
python3 fal.py tripo3d/h3.5/multiview-to-3d @$n-tripo-req.json $n-tripo.json || exit 1
u=$(python3 -c "import json;r=json.load(open('$n-tripo.json'));m=r.get('model_mesh') or r.get('pbr_model') or r.get('base_model');print(m['url'])")
curl -s -m 600 "$u" -o $n-tripo.glb; ls -la $n-tripo.glb
