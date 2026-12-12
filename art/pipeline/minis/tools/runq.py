# runq.py preview names... | refine name[:texkey]... : submit, poll, download to ../meshy/<name>[r].glb (+png thumbnail)
import json,sys,subprocess,os,time
here=os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.join(here,'..','meshy')); sys.path.insert(0,here)
from prompts import P,TP
mode=sys.argv[1]; names=sys.argv[2:]; API='https://api.meshy.ai/openapi/v2/text-to-3d'; suf='' if mode=='preview' else 'r'
def curl(*a): return subprocess.run(['curl','-s',*a],capture_output=True,text=True).stdout
live={}
for n in names:
  if os.path.exists(n+suf+'.glb'): continue
  if os.path.exists(n+suf+'.task'): live[n]=open(n+suf+'.task').read().strip(); continue
  if mode=='preview': body={'mode':'preview','ai_model':'meshy-6','prompt':P[n],'should_remesh':True,'target_polycount':12000,'topology':'triangle'}
  else: body={'mode':'refine','preview_task_id':open(n+'.task').read().strip(),'texture_prompt':TP[n.rstrip('ABCDEFGH0123456789')],'enable_pbr':False}
  d=json.loads(curl('-X','POST',API,'-H','Content-Type: application/json','-H','Authorization: Bearer dummy','-d',json.dumps(body)))
  print('sent',n,d,flush=True)
  if d.get('result'): open(n+suf+'.task','w').write(d['result']); live[n]=d['result']
while live:
  time.sleep(15)
  for n,t in list(live.items()):
    d=json.loads(curl('-H','Authorization: Bearer dummy',API+'/'+t)); s=d.get('status')
    if s=='SUCCEEDED':
      json.dump(d,open(n+suf+'.json','w')); curl('-o',n+suf+'.glb',d['model_urls']['glb'])
      if d.get('thumbnail_url'): curl('-o',n+suf+'.png',d['thumbnail_url'])
      del live[n]; print('done',n+suf,flush=True)
    elif s in('FAILED','CANCELED','EXPIRED'): del live[n]; print('FAIL',n,json.dumps(d.get('task_error')),flush=True)
print('ALL DONE',flush=True)
