# img3d2.py <name> <picture.png> : Meshy v2 image-to-3D, top detail (meshy-7.5, 4k geometry, meshy-7 texture 4k, no remesh) -> ../meshy/<name>r.glb
# EXTRA='{"remove_lighting":false}' merges into the body. ~55 credits.
import json,sys,subprocess,os,time,base64
here=os.path.dirname(os.path.abspath(__file__)); name,pic=sys.argv[1],os.path.abspath(sys.argv[2])
os.chdir(os.path.join(here,'..','meshy')); API='https://api.meshy.ai/openapi/v2/image-to-3d'
def curl(*a): return subprocess.run(['curl','-s',*a],capture_output=True,text=True).stdout
if not os.path.exists(name+'r.task'):
    body={'image_url':'data:image/png;base64,'+base64.b64encode(open(pic,'rb').read()).decode(),'ai_model':'meshy-7.5','geometry_resolution':'4k',
          'texture_model':'meshy-7','texture_resolution':'4k','should_remesh':False,'enable_pbr':True,'image_enhancement':False,'multi_view_thumbnails':True,'thumbnail_resolution':1024}
    body.update(json.loads(os.environ.get('EXTRA','{}')))
    open('/tmp/img3d2-%s.json'%name,'w').write(json.dumps(body))
    r=curl('-X','POST',API,'-H','Content-Type: application/json','-H','Authorization: Bearer dummy','-d','@/tmp/img3d2-%s.json'%name); print('sent',r[:300],flush=True)
    j=json.loads(r); open(name+'r.task','w').write(j.get('result') or j['id'])
t=open(name+'r.task').read().strip()
while True:
    time.sleep(15); d=json.loads(curl('-H','Authorization: Bearer dummy','https://api.meshy.ai/openapi/v2/tasks/'+t)); s=d.get('status')
    if s=='SUCCEEDED':
        json.dump(d,open(name+'r.json','w')); o=d.get('output') or d
        curl('-o',name+'r.glb',o['model_urls']['glb']); curl('-o',name+'r.png',o['thumbnail_url']); print('done',d.get('consumed_credits'),flush=True); break
    if s in('FAILED','CANCELED','EXPIRED'): print('FAIL',d.get('task_error')); break
