# Luke's 24 fps clip sets (10 clips each, cut by cut-video.py into <dir>/<clip>/NNN.png) -> one 16 x 17 sheet of 240 px cells
# for road.ts SprKind.graph. Loops every other frame (extracted at 12 fps), moves all 12 frames. Faint grey floor shadow is dropped.
# python3 pack24.py <cutdir> <out.webp>
import sys, numpy as np
from PIL import Image
order=['flying-idle-loop','flutter-loop','sitting-loop','dizzy-loop','fly-to-brace','brace-to-fly','fly-to-dizzy','dizzy-to-fly','landing','takeoff']
cnt={'flying-idle-loop':53,'flutter-loop':36,'sitting-loop':53,'dizzy-loop':53}
fr=[]
for n in order:
    for i in range(1,cnt.get(n,12)+1):
        a=np.array(Image.open(f'{sys.argv[1]}/{n}/{i:03d}.png')).astype(np.int16)
        sat=a[...,:3].max(2)-a[...,:3].min(2)
        a[...,3][(a[...,3]<90)&(sat<40)]=0          # the soft grey shadow under him (wings sit at 107+, so they stay)
        a[:4,:,3]=0; a[-4:,:,3]=0; a[:,:4,3]=0; a[:,-4:,3]=0
        fr.append(Image.fromarray(a.astype(np.uint8)))
NC,NR,S=16,17,240; at=Image.new('RGBA',(NC*S,NR*S),(0,0,0,0))
for i,im in enumerate(fr): at.paste(im.resize((S,S),Image.LANCZOS),((i%NC)*S,(i//NC)*S))
at.save(sys.argv[2],quality=80,method=6); print(len(fr))
