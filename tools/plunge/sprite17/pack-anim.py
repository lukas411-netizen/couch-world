# Luke's animated Doug sheets (8 x N cells of 384 px, transparent) -> one 14 x 15 sheet of 256 px cells for road.ts SPR.
# python3 pack-anim.py idle.png pre.png hit.png spin.png  (frame counts 53, 37, 54, 53)
import sys
from PIL import Image
C=384; frames=[]
for f,n in zip(sys.argv[1:5],[53,37,54,53]):
    im=Image.open(f).convert('RGBA')
    for i in range(n): r,c=divmod(i,8); frames.append(im.crop((c*C,r*C,(c+1)*C,(r+1)*C)))
NC,NR,S=14,15,256; at=Image.new('RGBA',(NC*S,NR*S),(0,0,0,0))
for k,im in enumerate(frames): at.paste(im.resize((S,S),Image.LANCZOS),((k%NC)*S,(k//NC)*S))
at.save('public/plunge/raw/dougsprite.webp',quality=82,method=6)
