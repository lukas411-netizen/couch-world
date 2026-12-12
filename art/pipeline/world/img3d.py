"""img3d.py <name> [polycount]: Meshy image-to-3D with paint from src/<name>.png -> meshy/<name>.glb (+ thumbnail). ~30 credits."""
import json, sys, subprocess, os, time, base64
here = os.path.dirname(os.path.abspath(__file__)); name = sys.argv[1]; poly = int(sys.argv[2]) if len(sys.argv) > 2 else 8000
os.chdir(os.path.join(here, 'meshy')); API = 'https://api.meshy.ai/openapi/v1/image-to-3d'
def curl(*a): return subprocess.run(['curl', '-s', *a], capture_output=True, text=True).stdout
if not os.path.exists(name + '.task'):
    body = {'image_url': 'data:image/png;base64,' + base64.b64encode(open(os.path.join(here, 'src', name + '.png'), 'rb').read()).decode(), 'ai_model': 'meshy-6', 'should_texture': True, 'enable_pbr': False, 'should_remesh': True, 'target_polycount': poly, 'topology': 'triangle'}
    body.update(json.loads(os.environ.get('EXTRA', '{}')))
    open('/tmp/w3d-' + name + '.json', 'w').write(json.dumps(body))
    d = json.loads(curl('-X', 'POST', API, '-H', 'Content-Type: application/json', '-H', 'Authorization: Bearer dummy', '-d', '@/tmp/w3d-' + name + '.json')); print('sent', str(d)[:200], flush=True)
    open(name + '.task', 'w').write(d['result'])
t = open(name + '.task').read().strip()
while True:
    time.sleep(15); d = json.loads(curl('-H', 'Authorization: Bearer dummy', API + '/' + t)); s = d.get('status')
    if s == 'SUCCEEDED':
        json.dump(d, open(name + '.json', 'w')); curl('-o', name + '.glb', d['model_urls']['glb']); curl('-o', name + '.png', d['thumbnail_url']); print('done', d.get('consumed_credits'), flush=True); break
    if s in ('FAILED', 'CANCELED', 'EXPIRED'): print('FAIL', d.get('task_error')); break
