# Luke's 24 fps clip sets (10 clips each, cut by cut-video.py into <dir>/<clip>/NNN.png) -> one 16 x 17 sheet of 240 px cells
# for road.ts SprKind.graph. Loops every other frame (extracted at 12 fps), moves all 12 frames. Faint grey floor shadow is dropped.
# python3 pack24.py <cutdir> <out.webp>
import sys, numpy as np
from PIL import Image
SETS={'fly':(['flying-idle-loop','flutter-loop','sitting-loop','dizzy-loop','fly-to-brace','brace-to-fly','fly-to-dizzy','dizzy-to-fly','landing','takeoff'],{'flying-idle-loop':53,'flutter-loop':36,'sitting-loop':53,'dizzy-loop':53}),
      'walk':(['idle-loop','crackle-loop','crouch-loop','dizzy-loop','stand-to-brace','brace-to-stand','stand-to-dizzy','dizzy-to-stand','crouch-down','stand-up'],{'idle-loop':51,'crackle-loop':34,'crouch-loop':51,'dizzy-loop':51})}
order,cnt=SETS[sys.argv[3] if len(sys.argv)>3 else 'fly']   # python3 pack24.py <cutdir> <out.webp> [fly|walk]
import glob, json
fr=[]; lay={}
for n in order:
    k=min(cnt.get(n,12), len(glob.glob(f'{sys.argv[1]}/{n}/*.png'))); lay[n]=[len(fr),k]
    for i in range(1,k+1):
        a=np.array(Image.open(f'{sys.argv[1]}/{n}/{i:03d}.png')).astype(np.int16)
        sat=a[...,:3].max(2)-a[...,:3].min(2)
        a[...,3][(a[...,3]<90)&(sat<40)]=0          # the soft grey shadow under him (wings sit at 107+, so they stay)
        a[:4,:,3]=0; a[-4:,:,3]=0; a[:,:4,3]=0; a[:,-4:,3]=0
        fr.append(Image.fromarray(a.astype(np.uint8)))
NC,NR,S=16,17,240; at=Image.new('RGBA',(NC*S,NR*S),(0,0,0,0))
for i,im in enumerate(fr): at.paste(im.resize((S,S),Image.LANCZOS),((i%NC)*S,(i//NC)*S))
at.save(sys.argv[2],quality=80,method=6); print(len(fr), json.dumps(lay))   # the [first, count] of each clip: copy into road.ts SPRS
