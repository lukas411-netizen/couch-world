# Meshy text-to-3d previews for the small house things (meshy-6-lite: 5 credits each). Task ids in ../meshy/<name>.task
import json,sys,subprocess,os
os.chdir(os.path.join(os.path.dirname(__file__),'..','meshy'))
S=', a single object alone, cozy stylized game prop'
P={
'sneaker':"one children's canvas sneaker shoe, rubber sole, white toe cap, laces tied, side view"+S,
'slipper':"one fuzzy plush house slipper for a child, open heel, soft round toe, a little pom pom on top"+S,
'pillow':"a square floor cushion, plump, soft fabric, piped edges, a tufted button in the middle"+S,
'dogBed':"a small oval dog bed for a pug, low padded velvet rim with a gap at the front, soft round cushion inside, small brass name plate on the front"+S,
'backpack':"a child's school backpack standing upright, front zip pocket, two shoulder straps, top carry loop"+S,
'sock6':"a small red knitted wool sock lying flat, the toe end has six separate rounded little toes like a glove"+S,
'sock':"one ankle sock lying flat, striped knitted cotton, ribbed cuff"+S,
'jam':"a glass jar of plum jam with a gingham cloth cover tied with string over the lid, a handwritten paper label"+S,
'oldBottle':"an old thick glass milk bottle filled with brown earth, short wide neck, no cap"+S,
'oddRoot':"a knobbly gnarled pale root vegetable with one small pale green shoot growing from the top"+S,
'bunTin':"an old metal baking tin for buns with six round cups, dented and bent nearly in half"+S,
'loaf13':"a round dark rye bread loaf with a crackled crust and a scored cross on top"+S,
'loafLast':"a loaf of bread wrapped in brown paper parcel tied with string"+S,
'picnicTin':"a small dented old rectangular tin box with a hinged lid, a letter G painted on the lid"+S,
'flashlight':"an old heavy metal flashlight torch, chunky head with glass lens, ridged grip, a sliding switch"+S,
'feather':"a single soft owl feather lying flat"+S,
'fish':"a small silver lake fish lying on its side, fins and tail"+S,
'tin':"a small round paint tin can with a lid and a wire handle, plain label band"+S,
'squeak':"a small squeaky rubber dog toy shaped like a chubby frog"+S,
'crumbs':"a small brown paper bag with the top rolled down, filled with bread crumbs"+S,
'floorLamp':"a tall standing floor lamp, round weighted brass base, thin straight brass pole, a pleated cream fabric drum lamp shade on top, mid century"+S,
'tableLamp':"a small table lamp, round green glazed ceramic base, a cream fabric empire lamp shade"+S,
}
names=sys.argv[1:] or list(P)
for n in names:
  body={'mode':'preview','ai_model':'meshy-6-lite','prompt':P[n],'should_remesh':True,'target_polycount':6000 if 'Lamp' in n or n in('dogBed','backpack') else 3000,'topology':'triangle'}
  r=subprocess.run(['curl','-s','-X','POST','https://api.meshy.ai/openapi/v2/text-to-3d','-H','Content-Type: application/json','-d',json.dumps(body)],capture_output=True,text=True).stdout
  d=json.loads(r); print(n,d.get('result'),d.get('consumed_credits'),d.get('message','')); 
  if d.get('result'): open(n+'.task','w').write(d['result'])
