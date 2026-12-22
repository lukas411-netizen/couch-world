#!/usr/bin/env python3
# gen.py out.png "prompt" aspect [ref1 ref2 ...]   -> nano-banana-pro (edit if refs)
import sys, json, base64, io, time, urllib.request
from PIL import Image
H={'Authorization':'Key dummy','Content-Type':'application/json'}
def call(url, body=None):
    for a in range(5):
        try:
            r=urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, headers=H)
            return json.load(urllib.request.urlopen(r, timeout=120))
        except Exception as e:
            err=e; time.sleep(3*(a+1))
    raise err
def uri(p, mx=1280):
    im=Image.open(p).convert('RGB'); im.thumbnail((mx,mx)); b=io.BytesIO(); im.save(b,'JPEG',quality=92)
    return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
def run(ep, body, tries=100):
    r=call('https://queue.fal.run/'+ep, body)
    if 'status_url' not in r: raise SystemExit(str(r)[:500])
    for i in range(tries):
        s=call(r['status_url'])
        if s.get('status')=='COMPLETED': break
        time.sleep(3)
    return call(r['response_url'])
if __name__=='__main__':
    out, prompt, ar = sys.argv[1:4]; refs=sys.argv[4:]
    body={'prompt':prompt,'num_images':1,'aspect_ratio':ar,'resolution':'2K'}
    ep='fal-ai/nano-banana-pro'
    if refs: body['image_urls']=[uri(p) for p in refs]; ep+='/edit'
    res=run(ep, body)
    try: u=res['images'][0]['url']
    except Exception: raise SystemExit(out+' FAILED '+str(res)[:400])
    urllib.request.urlretrieve(u, out); print(out, Image.open(out).size)
