"""i2i.py <name> <ref.png> "<prompt>" [aspect]  -> src/<name>.png   (Meshy image-to-image, nano-banana-pro: keeps the ref's framing)"""
import sys, json, time, urllib.request, os, base64
H = {'Authorization': 'Bearer dummy', 'Content-Type': 'application/json'}
def call(url, body=None):
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers=H)
    return json.load(urllib.request.urlopen(r))
name, ref, prompt = sys.argv[1], sys.argv[2], sys.argv[3]
uri = 'data:image/png;base64,' + base64.b64encode(open(ref, 'rb').read()).decode()
body = {'ai_model': 'nano-banana-pro', 'prompt': prompt, 'reference_image_urls': [uri] + (['data:image/png;base64,' + base64.b64encode(open(os.environ['REF2'], 'rb').read()).decode()] if os.environ.get('REF2') else [])}
if len(sys.argv) > 4: body['aspect_ratio'] = sys.argv[4]
if os.environ.get('NOBG'): body['remove_background'] = True
t = call('https://api.meshy.ai/openapi/v1/image-to-image', body)['result']
while True:
    time.sleep(6); d = call('https://api.meshy.ai/openapi/v1/image-to-image/' + t)
    if d['status'] in ('SUCCEEDED', 'FAILED', 'CANCELED'): break
print(name, d['status'], d.get('task_error'), d.get('consumed_credits'))
u = d.get('image_urls') or d.get('result', {}).get('image_urls')
urllib.request.urlretrieve(u[0], os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', name + '.png'))
