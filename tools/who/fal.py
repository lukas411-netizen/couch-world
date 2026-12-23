#!/usr/bin/env python3
# fal.py endpoint '<json input>' out.json   (file paths prefixed with @ inside "image"-like values are not handled; pass data URIs or urls)
import sys, json, time, urllib.request
ep, body, out = sys.argv[1], json.loads(sys.argv[2]) if not sys.argv[2].startswith('@') else json.load(open(sys.argv[2][1:])), sys.argv[3]
H = {'Authorization': 'Key dummy', 'Content-Type': 'application/json'}
def call(url, data=None):
    for k in range(6):
        try:
            r = urllib.request.Request(url, data=json.dumps(data).encode() if data else None, headers=H)
            return json.loads(urllib.request.urlopen(r, timeout=180).read())
        except Exception as e:
            err = getattr(e, 'read', lambda: b'')()[:500]; print('retry', e, err, file=sys.stderr)
            if b'detail' in err and k > 0: sys.exit('failed ' + err.decode(errors='replace'))
            time.sleep(5 + 5 * k)
    sys.exit('failed')
q = call('https://queue.fal.run/' + ep, body)
t0 = time.time()
while True:
    s = call(q['status_url'])
    if s['status'] == 'COMPLETED': break
    if s['status'] not in ('IN_QUEUE', 'IN_PROGRESS'): sys.exit(str(s))
    if time.time() - t0 > 1500: sys.exit('timeout')
    time.sleep(5)
r = call(q['response_url']); json.dump(r, open(out, 'w'), indent=1); print(json.dumps(r)[:600])
