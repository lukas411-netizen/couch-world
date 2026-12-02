# refine.py name=texture prompt ... : start a Meshy refine (texture) for each named preview, task id in <name>r.task
import json,subprocess,sys
TP={
'couch':"plain woven upholstery fabric in one even warm oatmeal colour all over, fine soft fabric weave, gentle shading in the creases, no pattern, no print",
'armchair':"upholstered in plain warm oatmeal woven fabric with a fine soft weave, no pattern, four tapered walnut brown wooden legs",
'fridge':"retro refrigerator in soft pale mint green enamel paint, chrome door handle, small chrome badge, dark grey vent grille at the bottom, clean and well kept",
'piano':"polished dark walnut wood with warm reddish brown grain, ivory white keys and black keys, brass pedals, brass hinges, well kept antique",
'bench':"dark polished walnut wood frame and legs, deep wine red velvet seat cushion",
'ktable':"warm honey oak wood with soft visible grain, satin finish, all wood",
'stool':"warm honey oak wood with soft visible grain, satin finish, all wood",
'dentable':"rich dark walnut wood with warm grain, 1970s satin finish, all wood",
}
for a in sys.argv[1:]:
  n,_,tp=a.partition('='); src=n.rstrip('0123456789') if n not in TP else n
  tp=tp or TP[src]
  pid=open(n+'.task').read().strip()
  body={'mode':'refine','preview_task_id':pid,'texture_prompt':tp,'enable_pbr':False}
  r=subprocess.run(['curl','-s','-X','POST','https://api.meshy.ai/openapi/v2/text-to-3d','-H','Content-Type: application/json','-d',json.dumps(body)],capture_output=True,text=True).stdout
  open(n+'r.task','w').write(json.loads(r)['result']); print(n,'refine',json.loads(r)['result'])
