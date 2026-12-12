"""img2img.py <name> "<prompt>" ref1.png [ref2.png]  -> ../meshy/<name>-ref.png  (Meshy image-to-image, nano-banana-pro, ~9 credits)"""
import sys,json,base64,time,urllib.request,os
H={'Authorization':'Bearer dummy','Content-Type':'application/json'}
M=os.path.join(os.path.dirname(__file__),'..','meshy')
def call(url,body=None):
    r=urllib.request.Request(url,data=json.dumps(body).encode() if body else None,headers=H)
    return json.load(urllib.request.urlopen(r))
name,prompt,refs=sys.argv[1],sys.argv[2],sys.argv[3:]
uris=['data:image/png;base64,'+base64.b64encode(open(p,'rb').read()).decode() for p in refs]
body={'ai_model':'nano-banana-pro','prompt':prompt,'reference_image_urls':uris}
body.update(json.loads(os.environ.get('EXTRA','{}')))
t=call('https://api.meshy.ai/openapi/v1/image-to-image',body)['result']
while True:
    time.sleep(6); d=call('https://api.meshy.ai/openapi/v1/image-to-image/'+t)
    if d['status'] in('SUCCEEDED','FAILED','CANCELED'): break
print(d['status'],d.get('task_error'))
u=d.get('image_urls') or d.get('result',{}).get('image_urls')
urllib.request.urlretrieve(u[0],os.path.join(M,name+'-ref.png')); print('ok')
