# runq.py preview|refine names... : submit as Meshy's queue frees (10 pending max), poll, download glb (+png) to ../meshy/<name>[r].glb
import json,sys,subprocess,os,time
here=os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.join(here,'..','meshy'))
sys.path.insert(0,here)
mode=sys.argv[1]; names=sys.argv[2:]
API='https://api.meshy.ai/openapi/v2/text-to-3d'
def curl(*a): return subprocess.run(['curl','-s',*a],capture_output=True,text=True).stdout
def submit(n):
  if mode=='preview':
    import make_previews as M  # noqa (P only)
  return None
from make_previews_p import P
from refine_p import TP
suf='' if mode=='preview' else 'r'
todo=[n for n in names if not os.path.exists(n+suf+'.glb')]
live={}
for n in todo:
  if os.path.exists(n+suf+'.task'): live[n]=open(n+suf+'.task').read().strip()
queue=[n for n in todo if n not in live]
while queue or live:
  while queue and len(live)<9:
    n=queue[0]
    if mode=='preview': body={'mode':'preview','ai_model':'meshy-6-lite','prompt':P[n],'should_remesh':True,'target_polycount':6000 if 'Lamp' in n or n in('dogBed','backpack') else 3000,'topology':'triangle'}
    else: body={'mode':'refine','preview_task_id':open(n+'.task').read().strip(),'texture_prompt':TP[n],'enable_pbr':False}
    d=json.loads(curl('-X','POST',API,'-H','Content-Type: application/json','-d',json.dumps(body)))
    if not d.get('result'): print('wait',n,d.get('message','')[:60],flush=True); break
    open(n+suf+'.task','w').write(d['result']); live[n]=d['result']; queue.pop(0); print('sent',n,d.get('consumed_credits'),flush=True)
  time.sleep(15)
  for n,t in list(live.items()):
    d=json.loads(curl(API+'/'+t)); s=d.get('status')
    if s=='SUCCEEDED':
      json.dump(d,open(n+suf+'.json','w')); curl('-o',n+suf+'.glb',d['model_urls']['glb'])
      if d.get('thumbnail_url'): curl('-o',n+suf+'.png',d['thumbnail_url'])
      del live[n]; print('done',n+suf,flush=True)
    elif s in('FAILED','CANCELED','EXPIRED'): del live[n]; print('FAIL',n,json.dumps(d.get('task_error')),flush=True)
print('ALL DONE',flush=True)
