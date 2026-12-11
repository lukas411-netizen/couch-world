# img3d.py <name> <picture.png> ["texture prompt"] : Meshy image-to-3D with paint -> ../meshy/<name>r.glb (+png). ~30 credits.
import json,sys,subprocess,os,time,base64
here=os.path.dirname(os.path.abspath(__file__)); name,pic=sys.argv[1],os.path.abspath(sys.argv[2]); tp=sys.argv[3] if len(sys.argv)>3 else None
os.chdir(os.path.join(here,'..','meshy')); API='https://api.meshy.ai/openapi/v1/image-to-3d'
def curl(*a): return subprocess.run(['curl','-s',*a],capture_output=True,text=True).stdout
if not os.path.exists(name+'r.task'):
    body={'image_url':'data:image/png;base64,'+base64.b64encode(open(pic,'rb').read()).decode(),'ai_model':'meshy-6','should_texture':True,'enable_pbr':False,'should_remesh':True,'target_polycount':12000,'topology':'triangle'}
    if tp: body['texture_prompt']=tp
    body.update(json.loads(os.environ.get('EXTRA','{}')))   # e.g. EXTRA='{"pose_mode":"a-pose","target_polycount":20000}'
    open('/tmp/img3d-'+name+'.json','w').write(json.dumps(body))
    d=json.loads(curl('-X','POST',API,'-H','Content-Type: application/json','-H','Authorization: Bearer dummy','-d','@/tmp/img3d-'+name+'.json')); print('sent',str(d)[:200],flush=True)
    open(name+'r.task','w').write(d['result'])
t=open(name+'r.task').read().strip()
while True:
    time.sleep(15); d=json.loads(curl('-H','Authorization: Bearer dummy',API+'/'+t)); s=d.get('status')
    if s=='SUCCEEDED':
        json.dump(d,open(name+'r.json','w')); curl('-o',name+'r.glb',d['model_urls']['glb']); curl('-o',name+'r.png',d['thumbnail_url']); print('done',flush=True); break
    if s in('FAILED','CANCELED','EXPIRED'): print('FAIL',d.get('task_error')); break
