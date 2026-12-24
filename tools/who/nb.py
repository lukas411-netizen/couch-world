#!/usr/bin/env python3
# nb.py out.png "prompt" img1 [img2...]  : fal nano-banana-pro edit (or text-only when no images)
import sys, json, base64, time, urllib.request, os, io
from PIL import Image
out, prompt, imgs = sys.argv[1], sys.argv[2], sys.argv[3:]
ar = os.environ.get('AR'); res = os.environ.get('RES', '2K')
def uri(p):
    im = Image.open(p).convert('RGB'); im.thumbnail((2048, 2048)); b = io.BytesIO(); im.save(b, 'JPEG', quality=92)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
body = {'prompt': prompt, 'num_images': 1, 'resolution': res, 'output_format': 'png'}
if ar: body['aspect_ratio'] = ar
ep = 'fal-ai/nano-banana-pro' + ('/edit' if imgs else '')
if imgs: body['image_urls'] = [uri(p) for p in imgs]
H = {'Authorization': 'Key dummy', 'Content-Type': 'application/json'}
def call(url, data=None):
    for k in range(5):
        try:
            r = urllib.request.Request(url, data=json.dumps(data).encode() if data else None, headers=H)
            return json.loads(urllib.request.urlopen(r, timeout=120).read())
        except Exception as e:
            err = getattr(e, 'read', lambda: b'')()[:300]; print('retry', e, err, file=sys.stderr); time.sleep(4 + 4 * k)
    sys.exit('failed')
q = call('https://queue.fal.run/' + ep, body)
while True:
    s = call(q['status_url'])
    if s['status'] == 'COMPLETED': break
    if s['status'] not in ('IN_QUEUE', 'IN_PROGRESS'): sys.exit(str(s))
    time.sleep(3)
r = call(q['response_url'])
u = r['images'][0]['url']
for k in range(5):
    try: open(out, 'wb').write(urllib.request.urlopen(u, timeout=120).read()); break
    except Exception as e: time.sleep(5)
print(out)
