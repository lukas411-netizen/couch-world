import numpy as np, sys
from PIL import Image, ImageFilter
OUT='/home/user/couch-world/public/plunge/haz/'
import os; os.makedirs(OUT,exist_ok=True)
def key(name, cropb, w):
    im=Image.open(f'raw/{name}.png').convert('RGB'); W,H=im.size; im=im.crop((0,0,W,int(H*(1-cropb))))
    a=np.asarray(im).astype(np.int16); r,g,b=a[...,0],a[...,1],a[...,2]
    # magenta-ness: how far r and b sit above g
    m=np.minimum(r,b)-g
    al=np.clip((110-m)/70.0,0,1)
    # anything with junk leftover along the bottom rows that is not magenta but belongs to the ref strip is already cropped
    # despill: pull r,b toward g where partly magenta
    spill=np.clip(m,0,255)*(al<1)
    r2=np.clip(r-spill*0.9,0,255); b2=np.clip(b-spill*0.9,0,255)
    out=np.dstack([r2,g,b2,al*255]).astype(np.uint8)
    o=Image.fromarray(out,'RGBA')
    A=o.getchannel('A').filter(ImageFilter.MinFilter(3)); o.putalpha(A)
    bb=o.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); o=o.crop(bb)
    o.thumbnail((w,w)); o.save(OUT+name+'.webp',quality=88,method=4); print(name,o.size)
key('semi',0.19,1024); key('bird',0.30,640); key('branch',0.22,1100); key('mud',0.0,640); key('birdsplat',0.31,420)
f=Image.open('raw/frost.png').convert('L'); f.thumbnail((512,512)); a=np.asarray(f).astype(np.float32)/255; a=np.clip((a-0.04)*1.25,0,1)
o=np.dstack([np.full_like(a,236),np.full_like(a,246),np.full_like(a,255),a*255]).astype(np.uint8); Image.fromarray(o,'RGBA').save(OUT+'frost.webp',quality=85); print('frost')
# check sheet on mid grey
names=['semi','bird','branch','mud','birdsplat','frost']; sh=Image.new('RGB',(1500,700),(90,120,150)); x=0;y=0
for i,n in enumerate(names):
    im=Image.open(OUT+n+'.webp').convert('RGBA'); im.thumbnail((480,330)); sh.paste(im,((i%3)*500+10,(i//3)*350+10),im)
sh.save('raw/keyed.jpg',quality=85)
