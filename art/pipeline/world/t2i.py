"""t2i.py <name> "<prompt>" [aspect] [nobg]  -> src/<name>.png   (Meshy text-to-image, nano-banana-pro, ~9 credits)"""
import sys, json, time, urllib.request, os
H = {'Authorization': 'Bearer dummy', 'Content-Type': 'application/json'}
def call(url, body=None):
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers=H)
    return json.load(urllib.request.urlopen(r))
name, prompt = sys.argv[1], sys.argv[2]
body = {'ai_model': 'nano-banana-pro', 'prompt': prompt}
if len(sys.argv) > 3 and sys.argv[3] != '-': body['aspect_ratio'] = sys.argv[3]
if len(sys.argv) > 4: body['remove_background'] = True
t = call('https://api.meshy.ai/openapi/v1/text-to-image', body)['result']
while True:
    time.sleep(6); d = call('https://api.meshy.ai/openapi/v1/text-to-image/' + t)
    if d['status'] in ('SUCCEEDED', 'FAILED', 'CANCELED'): break
print(name, d['status'], d.get('task_error'), d.get('consumed_credits'))
u = d.get('image_urls') or d.get('result', {}).get('image_urls')
urllib.request.urlretrieve(u[0], os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', name + '.png'))
