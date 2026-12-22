#!/usr/bin/env python3
# cut.py in.png out.png  -> background removed by fal birefnet
import sys, urllib.request, base64, io
sys.path.insert(0,'/tmp/gs/tools'); from gen import run
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); im.thumbnail((2048,2048)); b=io.BytesIO(); im.save(b,'PNG')
res=run('fal-ai/birefnet/v2',{'image_url':'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode(),'model':'General Use (Heavy)','operating_resolution':'2048x2048','output_format':'png','refine_foreground':True})
try: u=res['image']['url']
except Exception: raise SystemExit(sys.argv[1]+' FAILED '+str(res)[:400])
urllib.request.urlretrieve(u, sys.argv[2]); print(sys.argv[2], Image.open(sys.argv[2]).size)
